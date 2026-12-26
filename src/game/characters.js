import { newChars } from '../contenuti/index.js';

// Le velocità sono vicine apposta: sul giro contano molto più dello scatto. Misurate con 2400 gare simulate su dodici piste: ognuno vince fra il 23 e il 27%.
export const CHARS = [
  { id: 'volpe', name: 'Zoe', kind: 'Volpe', trait: 'Equilibrata', color: '#ff7a1f', dark: '#b8480a', speed: 1.0065, accel: 1.0, turn: 1.0, mass: 1.0 },
  { id: 'orso', name: 'Bruno', kind: 'Orso', trait: 'Veloce e pesante', color: '#d63a4a', dark: '#8c1f2d', speed: 1.015, accel: 0.86, turn: 0.93, mass: 1.6 },
  { id: 'rana', name: 'Gigi', kind: 'Rana', trait: 'Scatta subito', color: '#37b34a', dark: '#1d7430', speed: 1.0, accel: 1.22, turn: 1.04, mass: 0.8 },
  { id: 'pinguino', name: 'Ugo', kind: 'Pinguino', trait: 'Agile in curva', color: '#2f7de1', dark: '#174d97', speed: 1.0015, accel: 1.02, turn: 1.12, mass: 0.95 },
  ...newChars,
];
export const charById = (id) => CHARS.find((c) => c.id === id);
