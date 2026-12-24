// Immagini piccole: una veduta per pista, chiamata come il suo id, e la coppa.
const files = import.meta.glob('./img/*.webp', { eager: true, query: '?url', import: 'default' });
export const img = (id) => files[`./img/${id}.webp`] ?? '';
