const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { transformSync } = require('@babel/core');
const React = require('react');
const { act, create } = require('react-test-renderer');
const { rects, defaults, overlap, hit } = require('./layout.mjs');
global.IS_REACT_ACT_ENVIRONMENT = true;
const mock = {
  'expo-crypto': { randomUUID: () => 'abcdefgh' },
  'react-native': {
    AppState: { addEventListener: () => ({ remove() {} }) },
    NativeModules: {},
    StyleSheet: { create: (s) => s },
    Text: 'Text',
    TextInput: 'TextInput',
    View: 'View',
    Pressable: 'Pressable',
    SafeAreaView: 'SafeAreaView',
    ScrollView: 'ScrollView',
    Image: 'Image',
  },
  'expo-keep-awake': { useKeepAwake() {} },
  'expo-camera': { useCameraPermissions: () => [null, null] },
  '@react-native-async-storage/async-storage': { getItem: async () => null, setItem: async () => {} },
  'expo-haptics': { ImpactFeedbackStyle: {}, impactAsync: async () => {} },
};
const code = transformSync(readFileSync(__dirname + '/App.js', 'utf8') + '\nexport {Controls,empty,parse}', {
  configFile: false,
  babelrc: false,
  plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
}).code;
const api = {};
new Function('require', 'exports', code)(
  (k) => mock[k] ?? (['react', './layout.mjs'].includes(k) ? require(k) : {}),
  api,
);

test('Tasti nel perimetro e indipendenti in orizzontale', () => {
  for (const [w, h] of [
    [544, 165],
    [643, 248],
    [726, 280],
    [823, 310],
  ])
    for (const reverse of [true, false]) {
      const boxes = rects(w, h, { ...defaults, reverse });
      assert.equal(overlap(boxes), false);
      for (const [id, r] of Object.entries(boxes)) {
        assert.ok(
          r.width >= 44 &&
            r.height >= 44 &&
            r.top >= 0 &&
            r.left >= 0 &&
            r.top + r.height <= h &&
            r.left + r.width <= w + 0.01,
        );
        assert.equal(hit(boxes, r.left + r.width / 2, r.top + r.height / 2), id);
      }
    }
  assert.ok(overlap(rects(643, 248, { ...defaults, custom: { brake: { x: 0.5, y: 0.5 } } })));
});
test('Stanze locali e codici errati', () => {
  assert.equal(api.parse('http://192.168.1.2:4747/pad?r=ABCDEF&lan=1').code, 'ABCDEF');
  for (const host of ['192.168.1.2:0', '192.168.300.2:1', '8.8.8.8:4747'])
    assert.equal(api.parse('http://' + host + '/pad?r=ABCDEF&lan=1'), null);
});
test('Due dita, rilascio indipendente e annullamento', async () => {
  const input = api.empty();
  let ui;
  await act(async () => {
    ui = create(React.createElement(api.Controls, { overlaps: {}, input, p: defaults, practice: true }));
  });
  const area = () => ui.root.find((n) => n.props.onTouchStart);
  await act(async () => area().props.onLayout({ nativeEvent: { layout: { width: 700, height: 240 } } }));
  const touch = async (event, identifier, locationX, locationY) =>
    act(async () => {
      area().props[event]({ nativeEvent: { changedTouches: [{ identifier, locationX, locationY }] } });
    });
  await touch('onTouchStart', 0, 120, 110);
  await touch('onTouchStart', 1, 620, 50);
  await touch('onTouchMove', 0, 180, 110);
  assert.ok(input.g && input.s > 0.5);
  await touch('onTouchEnd', 0, 180, 110);
  assert.ok(input.g && input.s === 0);
  await touch('onTouchCancel', 1, 620, 50);
  assert.equal(input.g, false);
  await act(async () => ui.unmount());
});
test('Avvio su Home', async () => {
  let app;
  await act(async () => {
    app = create(React.createElement(api.default));
  });
  assert.ok(JSON.stringify(app.toJSON()).includes('Scansiona QR'));
  await act(async () => app.unmount());
});
test('Inserimento manuale, piloti pronti, gara, risultati e chiusura', async (t) => {
  let app, ws;
  const original = global.WebSocket;
  global.WebSocket = class {
    constructor() {
      ws = this;
      this.readyState = 1;
    }
    send() {}
    close() {}
  };
  t.after(async () => {
    if (app) await act(async () => app.unmount());
    global.WebSocket = original;
  });
  await act(async () => {
    app = create(React.createElement(api.default));
  });
  const text = () => JSON.stringify(app.toJSON());
  const press = (label) =>
    act(async () =>
      app.root
        .findAllByType('Pressable')
        .find((b) => b.findAllByType('Text').some((n) => n.children.join('').includes(label)))
        .props.onPress(),
    );
  await press('Trova Mac');
  await act(async () => {
    const fields = app.root.findAllByType('TextInput');
    fields[0].props.onChangeText('192.168.1.1:4747');
    fields[1].props.onChangeText('abcdef');
  });
  await press('Entra');
  const update = (fields) =>
    act(async () =>
      ws.onmessage({
        data: JSON.stringify({
          d: {
            t: 'st',
            you: { name: 'Luca', pos: 2 },
            pad: { track: 'Silverstone', ready: true, id: 'abc' },
            ...fields,
          },
        }),
      }),
    );
  await update({ phase: 'lobby', step: 'pronti', crew: [['rana', 'Luca', 1, 1]] });
  assert.ok(text().includes('Annulla'));
  await update({ phase: 'race' });
  assert.ok(app.root.find((n) => n.props.onTouchStart));
  await update({ phase: 'end', cap: true });
  assert.ok(text().includes('Rivincita'));
  await press('Esci');
  assert.ok(text().includes('Ultima stanza'));
});
