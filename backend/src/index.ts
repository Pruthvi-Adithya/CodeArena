import { app } from './app.js';
import { env, isFirebaseAdminConfigured, isJudge0Configured } from './config/env.js';

app.listen(env.port, () => {
  console.log(`\n🚀 CodeArena API running at http://localhost:${env.port}`);
  console.log(
    `   • Validation Engine: ${isJudge0Configured() ? 'ISOLATED JUDGE0 (' + env.judge0ApiUrl + ')' : 'SELF-CONTAINED (Python AST + Simulated; Java/C++ Unavailable)'}`,
  );
  console.log(
    `   • Firestore Admin  : ${isFirebaseAdminConfigured() ? 'CONFIGURED' : 'MEMORY FALLBACK (set FIREBASE_* in backend/.env)'}\n`,
  );
});
