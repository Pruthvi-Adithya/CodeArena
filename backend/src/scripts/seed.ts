import { initFirebaseAdmin } from '../services/firestore.js';
import { PROBLEMS, toPublicProblem } from '../data/problems.js';
import { CONTESTS } from '../data/contests.js';

const seed = async (): Promise<void> => {
  const db = initFirebaseAdmin();
  if (!db) {
    console.error(
      '❌ Firestore Admin credentials are not configured.\n' +
        '   Set FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY in backend/.env first.',
    );
    process.exit(1);
  }

  console.log(`Seeding ${PROBLEMS.length} public problems (WITHOUT hidden test cases) to Firestore...`);
  const problemBatch = db.batch();
  for (const problem of PROBLEMS) {
    const publicDoc = toPublicProblem(problem);
    const ref = db.collection('problems').doc(problem.slug);
    problemBatch.set(ref, publicDoc, { merge: true });

    // Store ALL authoritative test cases (including hidden ones) in a locked subcollection
    // protected by `allow read, write: if false;` in firestore.rules
    for (const tc of problem.testCases) {
      const testRef = ref.collection('hiddenTests').doc(tc.id);
      problemBatch.set(testRef, tc, { merge: true });
    }
  }
  await problemBatch.commit();

  console.log(`Seeding ${CONTESTS.length} contests to Firestore...`);
  const contestBatch = db.batch();
  for (const contest of CONTESTS) {
    const ref = db.collection('contests').doc(contest.id);
    contestBatch.set(ref, contest, { merge: true });
  }
  await contestBatch.commit();

  console.log('✅ Firestore seed completed (hidden test cases stored privately in hiddenTests subcollection).');
  process.exit(0);
};

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
