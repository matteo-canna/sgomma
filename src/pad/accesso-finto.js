// Solo per lo sviluppo, finché non arriva accesso.js: un giocatore finto, che resta su questo browser e non chiede il PIN.
const KEY = 'sgomma.finto', read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } }, write = (d) => localStorage.setItem(KEY, JSON.stringify(d));
export async function openRegister({ customize }) { const name = 'Prova', made = await customize({ name }); if (!made) return null; write({ profile: { id: 'finto', name, ...made }, inside: false }); return true; }
export async function openLogin() { const d = read(); if (!d.profile) return null; write({ ...d, inside: true }); return d.profile; }
export async function current() { const d = read(); return d.inside ? d.profile : null; }
export async function save(made) { const d = read(); d.profile = { ...d.profile, ...made }; write(d); return d.profile; }
export async function logout() { write({ ...read(), inside: false }); }
