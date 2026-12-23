import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getCliArg(name) {
  const flag = `--${name}`;
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  const prefix = `${flag}=`;
  const eqArg = process.argv.find((arg) => arg.startsWith(prefix));
  return eqArg ? eqArg.slice(prefix.length) : undefined;
}

const app = express();
const PORT = Number(getCliArg('port') || process.env.PORT) || 3000;
const HOST = getCliArg('host') || process.env.HOST || '0.0.0.0';
const IMAGE_NAME_RE = /^[a-zA-Z0-9._-]+\.(?:jpe?g|png|webp)$/i;
const IS_PROD = process.env.NODE_ENV === 'production';

// Canonical mapping from organized ASSETS/TEXTURES/<category>/<filename>
// back to the preserved original root JPEG files (zero duplication, zero overwrite).
const TEXTURE_CATEGORIES = new Set([
  '01_ARCHITECTURE',
  '02_GROUND',
  '03_METALS',
  '04_WOOD_INTERIORS',
  '05_ENVIRONMENT',
  '06_SPECIALIZED',
]);

app.get('/api/assets', async (_req, res) => {
  try {
    const entries = await fs.readdir(__dirname, { withFileTypes: true });
    const files = entries
      .filter((entry) => entry.isFile() && IMAGE_NAME_RE.test(entry.name))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b));

    const assets = await Promise.all(
      files.map(async (name) => {
        const stat = await fs.stat(path.join(__dirname, name));
        return { name, size: stat.size, url: `/${name}` };
      })
    );

    res.json({ assets, count: assets.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to list repository assets' });
  }
});

// Static Stage 02 map packages (/MAPS/MAP_PROMZONA/*)
app.use(
  '/MAPS',
  express.static(path.join(__dirname, 'MAPS'), {
    maxAge: IS_PROD ? '1d' : '0',
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.glb')) {
        res.setHeader('Content-Type', 'model/gltf-binary');
      }
    },
  })
);

// Alias route: /ASSETS/TEXTURES/<category>/<filename>.jpg -> preserved root JPEG
app.get('/ASSETS/TEXTURES/:category/:filename', (req, res) => {
  const { category, filename } = req.params;
  const safeName = path.basename(filename);
  if (!TEXTURE_CATEGORIES.has(category) || safeName !== filename || !IMAGE_NAME_RE.test(safeName)) {
    res.status(404).end();
    return;
  }
  const filePath = path.join(__dirname, safeName);
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) {
      res.status(404).end();
    }
  });
});

// Direct root texture route: /<filename>.jpg
app.get('/:filename', (req, res, next) => {
  const safeName = path.basename(req.params.filename);
  if (safeName !== req.params.filename || !IMAGE_NAME_RE.test(safeName)) {
    next();
    return;
  }
  const filePath = path.join(__dirname, safeName);
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(filePath, (err) => {
    if (err && !res.headersSent) {
      next();
    }
  });
});

if (!IS_PROD) {
  const vitePromise = import('vite')
    .then(({ createServer: createViteServer }) =>
      createViteServer({
        optimizeDeps: {
          entries: ['index.html', 'UI/main.tsx'],
        },
        server: {
          middlewareMode: true,
          hmr: false,
          ws: false,
          watch: {
            ignored: ['**/*.jpg', '**/dist/**', '**/MAPS/**', '**/scripts/**', '**/DOCUMENTATION/**', '**/.aistudio/**'],
          },
        },
        appType: 'spa',
      })
    )
    .catch((err) => {
      console.error('Failed to initialize Vite dev middleware:', err);
      process.exit(1);
    });

  app.use((req, res, next) => {
    vitePromise
      .then((vite) => vite.middlewares(req, res, next))
      .catch(next);
  });
} else {
  const distDir = path.join(__dirname, 'dist');
  app.use(express.static(distDir));
  app.use((_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, HOST, () => {
  console.log(`RUBEZH server listening on http://${HOST}:${PORT} (${IS_PROD ? 'production' : 'development'})`);
});
