import { fileURLToPath } from 'node:url';
import { lanAddress, startServer } from './local.js';

const root = fileURLToPath(new URL('../app-web', import.meta.url));
const { port } = await startServer({ root, port: Number(process.env.PORT) || 4747 });
console.log(`Gioco:    http://localhost:${port}/?app=1\nTelefoni: http://${lanAddress()}:${port}/pad`);
