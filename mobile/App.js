import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  Image,
  NativeModules,
  NativeEventEmitter,
  ScrollView,
  Animated,
  AppState,
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { randomUUID } from 'expo-crypto';
import storage from '@react-native-async-storage/async-storage';
import udp from 'react-native-udp';

import { defaults, rects, hit, overlap, clamp } from './layout.mjs';
const pit = NativeModules.Pit;
const events = pit ? new NativeEventEmitter(pit) : null;
function pulse(n) {
  if (pit) pit.pulse(n);
  else
    Haptics.impactAsync(
      n < 0.5 ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Heavy,
    ).catch(() => {});
}
function parse(url) {
  const match =
    /^http:\/\/((?:10\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+):(\d+)\/pad\?r=([A-HJ-NP-Z2-9]{6})&lan=1$/.exec(
      url,
    );
  if (
    !match ||
    match[1].split('.').some((v) => +v > 255 || String(+v) !== v) ||
    !+match[2] ||
    +match[2] > 65535
  )
    return null;
  return { ip: match[1], port: match[2], code: match[3] };
}
const empty = () => ({ t: 'in', q: 0, s: 0, b: false, e: false, g: false, u: 0, h: 0 });
function session(room, name, id, input, show, status, options) {
  let socket,
    channel,
    ready = false,
    ack = 0,
    config,
    active = true,
    state,
    tick = 0,
    pong = Date.now(),
    lastFx = 0;
  const send = (d) => {
    if (socket?.readyState === 1) socket.send(JSON.stringify(d));
  };
  function stop() {
    send({ t: 'away' });
    const old = socket;
    socket = null;
    old?.close();
    ready = false;
    ack = 0;
    config = null;
    state = null;
    show(null);
    try {
      channel?.close();
    } catch {}
    channel = null;
    Object.assign(input, empty());
  }
  function connect() {
    stop();
    status('Cerco il Mac…');
    pong = Date.now();
    const ws = (socket = new WebSocket(
      'ws://' + room.ip + ':' + room.port + '/ws/' + room.code + '?role=pad&udp=1&pid=' + id,
    ));
    ws.onopen = () => {
      if (socket === ws)
        send({
          t: 'hello',
          name,
          padVersion: 2,
          char: options.current.avatar,
          aid: { gas: false, steer: false },
        });
    };
    ws.onerror = () => {
      if (socket === ws) status('Mac irraggiungibile · controlla il Wi-Fi');
    };
    ws.onclose = (e) => {
      if (socket !== ws) return;
      show(null);
      const reason = {
        4004: 'Stanza scaduta · scansiona il nuovo QR',
        4005: 'Stanza piena',
        4006: 'Sessione sostituita',
      }[e.code];
      if (reason) active = false;
      status(reason || 'Rete interrotta · riprovo');
    };
    ws.onmessage = (e) => {
      if (socket !== ws) return;
      let m;
      try {
        m = JSON.parse(e.data);
      } catch {
        return;
      }
      if (m.t === 'udp' && !channel && /^[a-f0-9]{32}$/.test(m.token)) {
        config = m;
        try {
          const sock = (channel = udp.createSocket({ type: 'udp4' }));
          sock.on('error', () => {
            if (channel === sock) ready = false;
          });
          sock.on('message', (_, peer) => {
            if (channel === sock && peer.address === room.ip && peer.port === m.port) ack = Date.now();
          });
          sock.bind(0, '0.0.0.0', () => {
            if (channel === sock) ready = true;
          });
        } catch {
          ready = false;
        }
      }
      const d = m.d;
      if (d?.t === 'st') {
        if (!state) {
          status('Collegato · ' + room.code);
          if (options.current.feedback && !options.current.eco) pulse(0.55);
        }
        if (d.film || !['race', 'count'].includes(d.phase))
          Object.assign(input, { b: false, g: false, e: false, s: 0 });
        state = d;
        show(d);
      }
      if (d?.t === 'ers' && state && !state.pad) show({ ...state, pad: { km: d.q, ers: d.v * 2 } });
      if (d?.t === 'prova') sample = Date.now() + 3200;
      if (d?.t === 'pong' && Number.isFinite(d.n)) {
        pong = Date.now();
        const ms = Math.max(0, pong - d.n);
        status(
          (pong - ack < 350 ? 'UDP' : 'Wi-Fi') +
            ' · ' +
            ms +
            ' ms · ' +
            (jitter > 30 || ms > 110 ? 'Instabile' : 'Δ ' + Math.round(jitter)),
        );
        jitter += 0.25 * (Math.abs(ms - rtt) - jitter);
        rtt = ms;
      }
      if (d?.t === 'fx' && (!d.n || d.n > lastFx)) {
        lastFx = d.n || 0;
        if (options.current.feedback && !options.current.eco)
          pulse(d.k === 'bordo' ? 0.2 : d.k === 'via' ? 0.75 : d.k === 'hit' ? 1 : 0.45);
      }
    };
  }
  let previousB, previousG, previousU, previousE;
  let rtt = 0,
    jitter = 0,
    sample = 0,
    previous = 0,
    previousAt = 0;
  connect();
  const timer = setInterval(() => {
    if (!active) return;
    const now = Date.now();
    if (now - pong > 4500) {
      connect();
      return;
    }
    if (++tick % (now < sample ? 10 : 30) === 0)
      send({ t: 'ping', n: now, ms: rtt, jitter: Math.round(jitter), udp: now - ack < 350 });
    if (state?.film || !['count', 'race'].includes(state?.phase) || socket?.readyState !== 1) return;
    const limits = state.pad?.config;
    const stride =
      options.current.eco || jitter > 30 || rtt > 120
        ? limits?.slow === 20
          ? 3
          : 2
        : limits?.normal === 30
          ? 2
          : 1;
    if (
      tick % stride &&
      input.b === previousB &&
      input.g === previousG &&
      input.e === previousE &&
      input.u === previousU
    )
      return;
    previousB = input.b;
    previousG = input.g;
    previousU = input.u;
    previousE = input.e;
    const age = now - previousAt;
    const prediction =
      age > 0 && age < 65 && input.s * previous > 0
        ? Math.max(-0.1, Math.min(0.1, ((input.s - previous) * Math.min(45, rtt / 2)) / age))
        : 0;
    previousAt = now;
    previous = input.s;
    input.q++;
    const frame = { ...input, s: Math.min(1, Math.max(-1, input.s + prediction)) };
    if (ready) {
      const raw = config.token + ' ' + JSON.stringify(frame);
      try {
        channel.send(raw, 0, raw.length, config.port, room.ip);
      } catch {
        ready = false;
      }
    }
    if (!ready || now - ack > 350 || tick % 12 === 0) send(frame);
  }, 1000 / 60);
  const listener = AppState.addEventListener('change', (s) => {
    if ((s === 'active') === active) return;
    active = s === 'active';
    if (active) connect();
    else stop();
  });
  return {
    send,
    close() {
      listener.remove();
      clearInterval(timer);
      stop();
    },
  };
}

const accent = '#bafd47',
  ink = '#101519',
  muted = '#a3afbd';
const drivers = {
  volpe: ['🦊', 'Zoe', '#ff793f'],
  orso: ['🐻', 'Bruno', '#ff5555'],
  rana: ['🐸', 'Gigi', '#63df9b'],
  pinguino: ['🐧', 'Ugo', '#6ab3ff'],
};
const names = { gas: 'GAS', brake: 'FRENO', item: 'OGGETTO', boost: 'BOOST', wheel: 'STERZO' };
const flags = { rossa: '#ff544d', gialla: '#ffda42', doppia: '#ffda42', blu: '#519cff', verde: '#6de474' };
function T({ children, big, color = 'white', style }) {
  return (
    <Text maxFontSizeMultiplier={1.35} style={[c.text, big && c.title, { color }, style]}>
      {children}
    </Text>
  );
}
function B({ children, onPress, primary, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        c.button,
        primary && { backgroundColor: accent },
        { opacity: disabled ? 0.4 : pressed ? 0.65 : 1 },
      ]}
    >
      <T color={primary ? ink : 'white'}>{children}</T>
    </Pressable>
  );
}
function Panel({ children }) {
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: 12, paddingVertical: 8, flexGrow: 1, justifyContent: 'center' }}
    >
      {children}
    </ScrollView>
  );
}
function Controls({ overlaps, input, p, change, edit, practice, game }) {
  const [[w, h], measure] = useState([0, 0]),
    touches = useRef(new Map()).current;
  const [visual, paint] = useState({}),
    [selected, select] = useState('gas');
  const custom = w && h ? rects(w, h, p) : {};
  const conflict = overlap(custom);
  overlaps.current = conflict;
  const boxes = conflict && !edit ? rects(w, h, { ...p, custom: {} }) : custom;
  const tilted = p.tilt && !edit && !!events;
  function draw() {
    paint({
      s: input.s,
      g: input.g,
      b: input.b,
      e: input.e,
      u: [...touches.values()].some((t) => t.id === 'item'),
    });
  }
  function clear() {
    touches.clear();
    Object.assign(input, { g: false, b: false, e: false, s: 0 });
  }
  useEffect(() => {
    clear();
    draw();
    const listener = AppState.addEventListener('change', () => {
      clear();
      draw();
    });
    return () => {
      listener.remove();
      clear();
    };
  }, [edit, p.reverse, w, h]);
  useEffect(() => {
    if (!tilted) return;
    let zero;
    const sub = events.addListener('tilt', (a) => {
      zero ??= a;
      input.s = clamp((a - zero) * p.gain * 1.65, -1, 1);
      draw();
    });
    pit.tilt(true);
    return () => {
      pit.tilt(false);
      sub.remove();
      input.s = 0;
    };
  }, [tilted, p.gain]);
  const adjust = (id, patch) => change({ custom: { ...p.custom, [id]: { ...p.custom[id], ...patch } } });
  function handle(e, phase) {
    for (const t of e.nativeEvent.changedTouches) {
      const x = t.locationX,
        y = t.locationY,
        key = t.identifier;
      if (phase === 'start') {
        const id = hit(boxes, x, y);
        if (!id || [...touches.values()].some((v) => v.id === id)) continue;
        touches.set(key, { id, x, y, rect: boxes[id] });
        if (edit) {
          select(id);
          continue;
        }
        if (id === 'item') input.u++;
        if (id !== 'wheel' && p.feedback && !p.eco) pulse(0.25);
      }
      const v = touches.get(key);
      if (!v) continue;
      const end = phase === 'end',
        id = v.id;
      if (end) touches.delete(key);
      if (edit) {
        if (!end && phase === 'move') {
          const center = (v.rect.left + v.rect.width / 2 + x - v.x) / w;
          adjust(id, {
            x: clamp(p.reverse ? 1 - center : center, 0, 1),
            y: clamp((v.rect.top + v.rect.height / 2 + y - v.y) / h, 0, 1),
          });
        }
      } else if (id === 'wheel' && !tilted) {
        const radius = clamp(v.rect.width * 0.32, 38, clamp(Number(game?.pad?.config?.range) || 96, 48, 100));
        input.s = end ? 0 : clamp(((x - v.x) * p.gain) / radius, -1, 1);
      } else if (id !== 'wheel' && id !== 'item') input[{ gas: 'g', brake: 'b', boost: 'e' }[id]] = !end;
    }
    draw();
  }
  const scale = p.custom[selected]?.scale ?? 1;
  const active = { gas: visual.g, brake: visual.b, boost: visual.e, item: visual.u };
  return (
    <>
      {conflict && !edit && practice && <T color={accent}>Tasti sovrapposti · uso lo schema base</T>}
      {edit && (
        <View style={c.row}>
          <T color={conflict ? '#ff8b67' : accent}>
            {conflict ? 'Sovrapposizione' : names[selected]} · {Math.round(scale * 100)}%
          </T>
          <B onPress={() => adjust(selected, { scale: Math.max(0.5, scale - 0.1) })}>−</B>
          <B onPress={() => adjust(selected, { scale: Math.min(1.6, scale + 0.1) })}>+</B>
          <B onPress={() => change({ custom: {} })}>Ripristina</B>
        </View>
      )}
      <View
        style={{ flex: 1, minHeight: 100 }}
        onLayout={(e) => measure([e.nativeEvent.layout.width, e.nativeEvent.layout.height])}
        onTouchStart={(e) => handle(e, 'start')}
        onTouchMove={(e) => handle(e, 'move')}
        onTouchEnd={(e) => handle(e, 'end')}
        onTouchCancel={() => {
          clear();
          draw();
        }}
      >
        {Object.entries(boxes).map(([id, r]) => {
          const tint = { gas: accent, brake: '#ff654b', boost: '#69ceff', item: '#ffce55', wheel: '#e9eef4' }[
            id
          ];
          const down = active[id];
          return (
            <View
              pointerEvents="none"
              key={id}
              style={[
                c.pad,
                r,
                {
                  backgroundColor: down ? tint : '#202931',
                  borderColor: edit && selected === id ? 'white' : down ? tint : '#35424d',
                  borderWidth: edit && selected === id ? 3 : 1,
                },
              ]}
            >
              {id === 'wheel' ? (
                <>
                  <T color={muted}>
                    {tilted ? 'INCLINA' : practice ? 'APPOGGIA E SCORRI' : '‹   STERZO   ›'}
                  </T>
                  <View
                    style={{
                      width: '80%',
                      height: 5,
                      backgroundColor: '#46525d',
                      marginTop: 16,
                      borderRadius: 4,
                    }}
                  >
                    <View
                      style={{
                        position: 'absolute',
                        top: -11,
                        left: 50 + 42 * (visual.s || 0) + '%',
                        marginLeft: -12,
                        width: 24,
                        height: 28,
                        borderRadius: 7,
                        backgroundColor: accent,
                      }}
                    />
                  </View>
                  {r.height > 145 && (
                    <T style={{ marginTop: 20 }} big>
                      {practice ? Math.round((visual.s || 0) * 100) + '%' : (game?.pad?.km ?? '—') + ' km/h'}
                    </T>
                  )}
                </>
              ) : (
                <>
                  <View
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: 6,
                      backgroundColor: tint,
                    }}
                  />
                  <T big={r.height > 78 && r.width > 105} color={down ? ink : tint}>
                    {id === 'item' && game?.you?.item ? String(game.you.item) : names[id]}
                  </T>
                  {id === 'boost' && game?.pad?.ers != null && (
                    <View
                      style={{
                        position: 'absolute',
                        bottom: 6,
                        left: 8,
                        height: 5,
                        width: clamp(game.pad.ers * 0.85, 0, 85) + '%',
                        backgroundColor: down ? ink : tint,
                      }}
                    />
                  )}
                </>
              )}
            </View>
          );
        })}
      </View>
    </>
  );
}
function Circuit({ points }) {
  if (!points?.length) return null;
  return (
    <View style={{ width: 138, height: 80, margin: 6 }}>
      {points.map(([x, y], i) => {
        const [a, b] = points[(i + 1) % points.length],
          dx = (a - x) * 1.3,
          dy = (b - y) * 0.72,
          len = Math.hypot(dx, dy);
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: x * 1.3 + (dx - len) / 2,
              top: y * 0.72 + dy / 2,
              width: len + 2,
              height: 3,
              backgroundColor: i ? accent : 'white',
              transform: [{ rotate: Math.atan2(dy, dx) + 'rad' }],
            }}
          />
        );
      })}
    </View>
  );
}
const initial = {
  name: 'Pilota',
  avatar: 'volpe',
  slot: 0,
  profiles: [defaults, { ...defaults, reverse: true }],
  runs: [],
  last: '',
};
export default function App() {
  useKeepAwake();
  const [data, save] = useState(initial),
    [loaded, load] = useState(false),
    [room, setRoom] = useState(null),
    [game, show] = useState(null);
  const [phasePulse, flash] = useState(false);
  const [page, go] = useState('home'),
    [status, statusText] = useState(''),
    [host, setHost] = useState(''),
    [code, setCode] = useState(''),
    [macs, list] = useState([]);
  const [permission, request] = useCameraPermissions(),
    overlaps = useRef(false),
    conn = useRef(),
    id = useRef(),
    input = useRef(empty()).current,
    options = useRef();
  const p = data.profiles[data.slot],
    practice = page === 'test' || page === 'edit',
    edit = page === 'edit';
  options.current = { ...p, avatar: data.avatar };
  const patch = (v) => save((d) => ({ ...d, ...v }));
  const change = (v) =>
    save((d) => ({ ...d, profiles: d.profiles.map((a, i) => (i === d.slot ? { ...a, ...v } : a)) }));
  useEffect(() => {
    storage
      .getItem('garage2')
      .then((raw) => {
        if (raw) save({ ...initial, ...JSON.parse(raw) });
      })
      .catch(() => {})
      .finally(() => load(true));
  }, []);
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(
      () =>
        storage.setItem('garage2', JSON.stringify(data)).catch(() => statusText('Preferenze non salvate')),
      180,
    );
    return () => clearTimeout(t);
  }, [data, loaded]);
  useEffect(() => {
    if (!room) return;
    id.current ??= randomUUID();
    const s = session(room, data.name.trim() || 'Pilota', id.current, input, show, statusText, options);
    conn.current = s;
    return () => s.close();
  }, [room]);
  useEffect(() => {
    if (page !== 'manual' || !events) return;
    list([]);
    const sub = events.addListener('mac', (ip) => list((old) => [...new Set([...old, ip])].slice(0, 5)));
    pit.scan(true);
    return () => {
      pit.scan(false);
      sub.remove();
    };
  }, [page]);
  useEffect(() => {
    if (room && game && room.url !== data.last) patch({ last: room.url });
  }, [room, !!game]);
  const pad = game?.pad,
    y = game?.you,
    finish = game?.phase === 'end',
    racing = ['race', 'count'].includes(game?.phase) && !game?.film && !game?.full;
  const raceId = pad?.id || game?.gpResult?.id;
  useEffect(() => {
    if (finish && raceId && y?.pos)
      save((d) =>
        d.runs.some((v) => v.id === raceId)
          ? d
          : { ...d, runs: [{ id: raceId, pos: y.pos }, ...d.runs].slice(0, 100) },
      );
  }, [finish, raceId, y?.pos]);
  const send = (d) => conn.current?.send(d);
  function join(url) {
    const next = parse(url);
    if (!next) {
      statusText('Usa IP privato, porta e codice di 6 caratteri del Mac');
      go('manual');
      return;
    }
    go('play');
    setRoom({ ...next, url });
  }
  function leave() {
    go('home');
    setRoom(null);
    show(null);
    statusText('');
    Object.assign(input, empty());
  }
  function back() {
    if (racing)
      return Alert.alert('Abbandonare la gara?', 'Il computer prenderà il controllo.', [
        { text: 'Continua', style: 'cancel' },
        { text: 'Esci', style: 'destructive', onPress: leave },
      ]);
    if (edit && overlaps.current)
      return Alert.alert('Tasti sovrapposti', 'Sposta i tasti separandoli oppure ripristina lo schema.', [
        { text: 'Correggi' },
        {
          text: 'Ripristina',
          onPress: () => {
            change({ custom: {} });
            go('settings');
          },
        },
      ]);
    if (practice) return go('settings');
    leave();
  }
  async function scan() {
    if (permission?.granted || (await request()).granted) {
      statusText('');
      go('scan');
    } else
      Alert.alert('Fotocamera disattivata', 'Consenti la fotocamera o usa il codice della stanza.', [
        { text: 'Codice', onPress: () => go('manual') },
        { text: 'Impostazioni', onPress: () => Linking.openSettings() },
      ]);
  }
  const [avatar, driver, tint] = drivers[y?.char] || drivers[data.avatar];
  const livery = /^#[0-9a-f]{6}$/i.test(pad?.paint) ? pad.paint : tint;
  const ready = pad?.ready ?? game?.crew?.find((a) => a[0] === y?.char)?.[2] === 1;
  const stage = game?.step;
  const warning = game?.ripresa ? 'Riprendi tra ' + game.ripresa + ' s' : game?.flag?.[1];
  useEffect(() => {
    if (game?.phase !== 'race') return;
    flash(true);
    const t = setTimeout(() => flash(false), 450);
    return () => {
      clearTimeout(t);
      flash(false);
    };
  }, [game?.phase]);
  const menu = page === 'home';
  const panel = () => {
    if (!loaded) return <T>Caricamento…</T>;
    if (menu)
      return (
        <Panel>
          <View style={c.row}>
            <T big color={accent}>
              FORMULA FOLLE
            </T>
            <T color={muted}>PAD / {data.runs.length} GARE</T>
          </View>
          <View style={c.row}>
            <B
              onPress={() => {
                const ids = Object.keys(drivers);
                patch({ avatar: ids[(ids.indexOf(data.avatar) + 1) % ids.length] });
              }}
            >
              {avatar} {driver} ›
            </B>
            <TextInput
              autoCorrect={false}
              accessibilityLabel="Nome pilota"
              style={c.input}
              maxLength={12}
              value={data.name}
              onChangeText={(name) => patch({ name })}
              placeholder="Nome pilota"
              placeholderTextColor={muted}
            />
            <B onPress={() => go('settings')}>Comandi</B>
          </View>
          <View style={c.row}>
            <B primary onPress={scan}>
              GIOCA / Scansiona QR
            </B>
            <B onPress={() => go('manual')}>Trova Mac</B>
            {!!data.last && <B onPress={() => join(data.last)}>Ultima stanza</B>}
          </View>
          <T color={muted}>Collegati al Wi-Fi del Mac e scegli Locale sul computer.</T>
        </Panel>
      );
    if (page === 'scan')
      return (
        <View style={{ flex: 1, overflow: 'hidden', borderRadius: 18 }}>
          <CameraView
            style={StyleSheet.absoluteFill}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={(e) => join(e.data)}
          />
          <AnimatedFrame />
        </View>
      );
    if (page === 'manual')
      return (
        <Panel>
          <T big>Stanza locale</T>
          <T color={muted}>Scegli il Mac o scrivi l’indirizzo accanto al QR. Usa lo stesso Wi-Fi.</T>
          <View style={c.row}>
            {macs.map((ip) => (
              <B key={ip} primary={host === ip} onPress={() => setHost(ip)}>
                {ip}
              </B>
            ))}
          </View>
          <View style={c.row}>
            <TextInput
              style={c.input}
              accessibilityLabel="IP e porta"
              placeholder="192.168.1.5:4747"
              placeholderTextColor={muted}
              autoCorrect={false}
              value={host}
              onChangeText={setHost}
            />
            <TextInput
              style={c.input}
              accessibilityLabel="Codice stanza"
              placeholder="Codice"
              autoCapitalize="characters"
              placeholderTextColor={muted}
              value={code}
              onChangeText={(v) => setCode(v.toUpperCase().replace(/\s/g, '').slice(0, 6))}
            />
            <B primary onPress={() => join('http://' + host.trim() + '/pad?r=' + code + '&lan=1')}>
              Entra
            </B>
          </View>
        </Panel>
      );
    if (page === 'settings')
      return (
        <Panel>
          <View style={c.row}>
            {[0, 1].map((i) => (
              <B key={i} primary={i === data.slot} onPress={() => patch({ slot: i })}>
                Profilo {i + 1}
              </B>
            ))}
            <B onPress={() => change(defaults)}>Ripristina</B>
          </View>
          <View style={c.row}>
            <B onPress={() => change({ reverse: !p.reverse })}>
              Sterzo a {p.reverse ? 'destra' : 'sinistra'}
            </B>
            {pit && <B onPress={() => change({ tilt: !p.tilt })}>{p.tilt ? 'Inclinazione' : 'Tocco'}</B>}
            <B onPress={() => change({ gain: p.gain === 1 ? 1.2 : p.gain === 1.2 ? 0.8 : 1 })}>
              Sensibilità {Math.round(p.gain * 100)}%
            </B>
          </View>
          <View style={c.row}>
            <B onPress={() => change({ feedback: !p.feedback })}>Vibrazioni {p.feedback ? 'sì' : 'no'}</B>
            <B onPress={() => change({ eco: !p.eco })}>Risparmio {p.eco ? 'sì' : 'no'}</B>
            <B onPress={() => go('edit')}>Modifica tasti</B>
            <B primary onPress={() => go('test')}>
              Prova
            </B>
          </View>
          <T color={muted}>
            Inclinazione: tieni il telefono comodo quando apri i comandi. Risparmio riduce gli invii e
            disattiva le vibrazioni.
          </T>
        </Panel>
      );
    if (practice || racing)
      return (
        <Controls
          overlaps={overlaps}
          input={input}
          p={p}
          change={change}
          edit={edit}
          practice={practice}
          game={game}
        />
      );
    if (!game)
      return (
        <Panel>
          <T big>{room?.code} / Collegamento</T>
          <T>Controlla il Wi-Fi, il permesso Rete locale e il codice sul Mac.</T>
          <B onPress={leave}>Cambia stanza</B>
        </Panel>
      );
    if (game.film)
      return (
        <Panel>
          <T big>Replay</T>
          <B onPress={() => send({ t: 'skip' })}>Salta</B>
        </Panel>
      );
    if (finish)
      return (
        <Panel>
          <T color={accent}>
            {pad?.track || 'RISULTATI'} / {data.runs.filter((r) => r.pos === 1).length} vittorie nelle ultime{' '}
            {data.runs.length} gare
          </T>
          <T big>
            {y?.pos ? 'P' + y.pos : 'Fine gara'} {y?.name}{' '}
            {pad?.gap > 0 ? '+' + pad.gap.toFixed(2) + ' s' : ''}
          </T>
          <T>
            Giro migliore {game.best?.mine || '—'} Penalità {y?.pen || 0} s Punti {y?.pts ?? '—'}
          </T>
          <T color={muted}>
            {game.best?.top ? 'Giro veloce · ' + game.best.top.n + '   ' + game.best.top.t : ''}{' '}
            {game.honors?.join('  ·  ')}
          </T>
          {game.cap ? (
            <B primary onPress={() => send({ t: 'start' })}>
              Rivincita
            </B>
          ) : (
            <T>Attendi {game.boss} per la prossima gara</T>
          )}
        </Panel>
      );
    return (
      <Panel>
        <View style={c.row}>
          <Circuit points={pad?.map} />
          <View>
            <T big>
              {pad?.track || 'Lobby'} {game.laps} giri
            </T>
            <View style={c.row}>
              <View style={{ backgroundColor: livery, height: 28, width: 8, borderRadius: 4 }} />
              <T>
                {drivers[y?.char] ? avatar : '🏎'} {y?.name} · {pad?.driver || driver} {game.cap ? '★' : ''}
              </T>
            </View>
            <T color={muted}>
              {pad?.vehicle || (game.fine?.moto ? 'Moto' : game.fine ? 'Formula' : 'Kart')} /{' '}
              {pad?.team || 'Scuderia sul Mac'}
            </T>
          </View>
        </View>
        <View style={c.row}>
          {game.crew?.map(([ch, n, r, on], i) => (
            <T key={i} color={!on ? muted : r ? accent : 'white'}>
              {n} {on ? (r === 2 ? '★' : r ? '✓' : '…') : 'offline'}
            </T>
          ))}
        </View>
        {stage === 'pianeti' && (
          <View style={c.row}>
            {['foresta', 'formula', 'moto'].map((k) => (
              <B key={k} primary={game.planets?.mine === k} onPress={() => send({ t: 'planet', k })}>
                {k.toUpperCase()}
              </B>
            ))}
          </View>
        )}
        {game.full ? (
          <T>In attesa di un posto · {game.ahead} davanti</T>
        ) : game.cap ? (
          <B
            primary
            onPress={() =>
              send(
                stage === 'scelta'
                  ? { t: 'kind', k: 'gp' }
                  : stage === 'pianeti'
                    ? { t: 'confirm', k: game.planets?.mine || 'formula' }
                    : { t: 'start' },
              )
            }
          >
            {stage === 'scelta' ? 'Gran Premio' : stage === 'pianeti' ? 'Conferma pianeta' : 'Avvia'}
          </B>
        ) : stage === 'pronti' ? (
          <B primary={!ready} onPress={() => send({ t: 'ready' })}>
            {ready ? '✓ Pronto · Annulla' : 'Sono pronto'}
          </B>
        ) : (
          <T>Attendi {game.boss}</T>
        )}
      </Panel>
    );
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ink }}>
      <View style={c.screen}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46 }}>
          {racing ? (
            <T color={accent}>
              P{y?.pos || '–'}/{pad?.total || '–'} G{y?.lap}/{game.laps}
            </T>
          ) : (
            <Image style={{ width: 40, height: 40, borderRadius: 10 }} source={require('./badge.png')} />
          )}
          <View style={{ flex: 1 }}>
            <T color={warning ? flags[game.flag?.[0]] || accent : muted}>
              {warning ||
                status ||
                (edit
                  ? 'Trascina un tasto o regola la dimensione'
                  : practice
                    ? 'PROVA LIBERA'
                    : page === 'scan'
                      ? 'Inquadra il QR della stanza'
                      : 'FORMULA   /   PAD')}
            </T>
          </View>
          {menu ? (
            <B onPress={() => go('test')}>Prova</B>
          ) : (
            <B onPress={back}>{room ? 'Esci' : 'Indietro'}</B>
          )}
        </View>
        {panel()}
        {racing &&
          ((game.phase === 'count' && pad?.count > 0) || (phasePulse && !game.ripresa && pad?.km === 0)) && (
            <View pointerEvents="none" style={c.count}>
              <T big color={accent}>
                {phasePulse ? 'VIA' : pad.count}
              </T>
            </View>
          )}
      </View>
    </SafeAreaView>
  );
}
function AnimatedFrame() {
  const fade = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    const a = Animated.loop(
      Animated.sequence(
        [1, 0.4].map((toValue) => Animated.timing(fade, { toValue, duration: 800, useNativeDriver: true })),
      ),
    );
    a.start();
    return () => a.stop();
  }, []);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: '10%',
        bottom: '10%',
        aspectRatio: 1,
        alignSelf: 'center',
        borderRadius: 20,
        borderWidth: 4,
        borderColor: accent,
        opacity: fade,
      }}
    />
  );
}
const c = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 12, paddingBottom: 8, gap: 6 },
  text: { fontSize: 15, fontWeight: '700' },
  title: { fontSize: 22, fontWeight: '900', fontStyle: 'italic' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' },
  button: {
    minHeight: 46,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 13,
    backgroundColor: '#303e4b',
  },
  pad: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    overflow: 'hidden',
  },
  input: {
    flexGrow: 1,
    minWidth: 135,
    height: 48,
    color: 'white',
    fontSize: 18,
    paddingHorizontal: 12,
    backgroundColor: '#222e38',
    borderRadius: 10,
  },
  count: {
    position: 'absolute',
    alignSelf: 'center',
    top: '40%',
    padding: 20,
    borderRadius: 22,
    backgroundColor: ink,
  },
});
