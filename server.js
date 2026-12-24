import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getCliArg(name) {
  const flag = `--${name}`;
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) return process.argv[idx + 1];
  const prefix = `${flag}=`;
  const eqArg = process.argv.find((arg) => arg.startsWith(prefix));
  return eqArg ? eqArg.slice(prefix.length) : undefined;
}

const app = express();
const PORT = Number(getCliArg('port') || process.env.PORT) || 3000;
const HOST = getCliArg('host') || process.env.HOST || '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production';

if (!IS_PROD) {
  const vitePromise = import('vite')
    .then(({ createServer }) =>
      createServer({
        server: {
          middlewareMode: true,
          hmr: false,
          ws: false,
        },
        appType: 'spa',
      })
    )
    .catch((err) => {
      console.error('Failed to start Vite middleware:', err);
      process.exit(1);
    });

  app.use((req, res, next) => {
    vitePromise.then((vite) => vite.middlewares(req, res, next)).catch(next);
  });
} else {
  const distDir = path.join(__dirname, 'dist');
  app.use(express.static(distDir, { maxAge: '1h' }));
  app.use((_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, HOST, () => {
  console.log(`RUBEZH listening on http://${HOST}:${PORT} (${IS_PROD ? 'prod' : 'dev'})`);
});
