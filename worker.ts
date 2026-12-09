import { httpServerHandler } from 'cloudflare:node';
import app from './server/app.ts';

// The Express API listener is adapted to the Workers fetch runtime.
app.listen(3000);

export default httpServerHandler({ port: 3000 });
