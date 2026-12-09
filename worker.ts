import { httpServerHandler } from 'cloudflare:node';

// server.ts creates the Express listener on port 3000.
// The Worker adapter exposes that listener to the Workers fetch runtime.
import './server.ts';

export default httpServerHandler({ port: 3000 });
