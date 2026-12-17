import express from 'express';
import cors from 'cors';
import { config } from './config/index.js';
import healthRoutes from './routes/healthRoutes.js';
import extractRoutes from './routes/extractRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import keyRoutes from './routes/keyRoutes.js';
import { readUserApiKey } from './middleware/apiKey.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: config.corsOrigins.includes('*') ? true : config.corsOrigins }));
  app.use(express.json({ limit: '3mb' }));

  app.use('/api', readUserApiKey, healthRoutes, extractRoutes, chatRoutes, keyRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
