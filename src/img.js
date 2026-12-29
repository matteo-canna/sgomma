// Immagini piccole: piste, oggetti 3D (Blender), icone e coppa.
const files = (() => { try { return import.meta.glob('./img/*.webp', { eager: true, query: '?url', import: 'default' }); } catch { return {}; } })();
export const img = (id) => files[`./img/${id}.webp`] ?? '';
