import { Router } from 'express';
import { isFirebaseAdminConfigured, isJudge0Configured } from '../config/env.js';
import { dataStore } from '../services/firestore.js';
import { getLanguageAvailabilities } from '../validation/engine.js';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  const judge0Ready = isJudge0Configured();
  const firebaseReady = isFirebaseAdminConfigured() && dataStore.isFirestoreConnected();
  const languages = getLanguageAvailabilities();

  res.json({
    status: 'ok',
    service: 'CodeArena API',
    timestamp: new Date().toISOString(),
    integrations: {
      judge0: {
        configured: judge0Ready,
        mode: judge0Ready ? 'live' : 'simulated',
        languages,
      },
      validation: {
        mode: judge0Ready ? 'isolated-judge0' : 'python-ast-simulated',
        pythonAstParser: true,
        isolatedExecution: judge0Ready,
        languages,
      },
      firestore: {
        configured: firebaseReady,
        mode: firebaseReady ? 'firestore' : 'memory',
      },
    },
  });
});
