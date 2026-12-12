import express from 'express';
import path from 'path';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';

import { authRouter } from './server/routes/auth';
import { siteContentRouter } from './server/routes/siteContent';
import { mediaRouter } from './server/routes/media';
import { statusRouter } from './server/routes/status';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Habilita detecção correta de proxy reverso (Cloud Run / Nginx) para req.protocol e req.hostname
  app.set('trust proxy', true);

  // Middlewares essenciais
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));
  app.use(cookieParser());

  // API Routes (devem vir SEMPRE antes do middleware do Vite / SPA fallback)
  app.use('/api/status', statusRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/site-content', siteContentRouter);
  app.use('/api/media', mediaRouter);

  // Endpoint de saúde do servidor
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Vite middleware em desenvolvimento ou arquivos estáticos em produção
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Express 5 wildcard routing
    app.get('*all', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Evolution Fitness] Servidor ativo em http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Evolution Fitness] Erro fatal ao iniciar servidor:', err);
  process.exit(1);
});
