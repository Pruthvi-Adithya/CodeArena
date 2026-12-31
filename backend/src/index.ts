import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env, isFirebaseAdminConfigured, isJudge0Configured } from './config/env.js';
import { healthRouter } from './routes/health.js';
import { problemsRouter } from './routes/problems.js';
import { executeRouter } from './routes/execute.js';
import { submissionsRouter } from './routes/submissions.js';
import { leaderboardRouter } from './routes/leaderboard.js';
import { contestsRouter } from './routes/contests.js';
import { usersRouter } from './routes/users.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: env.corsOrigins,
    credentials: true,
  }),
);
app.use(express.json({ limit: '256kb' }));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too Many Requests', message: 'Please slow down and try again shortly.' },
});

const executeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Rate Limit Reached',
    message: 'Execution limit reached (30/min). Please wait before submitting again.',
  },
});

app.use('/api', apiLimiter);
app.use('/api/health', healthRouter);
app.use('/api/problems', problemsRouter);
app.use('/api/execute', executeLimiter, executeRouter);
app.use('/api/submissions', submissionsRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/contests', contestsRouter);
app.use('/api/users', usersRouter);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`\n🚀 CodeArena API running at http://localhost:${env.port}`);
  console.log(
    `   • Validation Engine: ${isJudge0Configured() ? 'ISOLATED JUDGE0 (' + env.judge0ApiUrl + ')' : 'SELF-CONTAINED (Python AST + Simulated; Java/C++ Unavailable)'}`,
  );
  console.log(
    `   • Firestore Admin  : ${isFirebaseAdminConfigured() ? 'CONFIGURED' : 'MEMORY FALLBACK (set FIREBASE_* in backend/.env)'}\n`,
  );
});
