import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { dataStore } from '../services/firestore.js';

export const submissionsRouter = Router();

submissionsRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const problemSlug =
      typeof req.query.problemSlug === 'string' ? req.query.problemSlug.trim() : '';

    let submissions = await dataStore.listUserSubmissions(req.user!.uid, limit);
    if (problemSlug) {
      submissions = submissions.filter((s) => s.problemSlug === problemSlug);
    }

    res.json({ submissions });
  } catch (err) {
    next(err);
  }
});

submissionsRouter.get('/stats', requireAuth, async (req, res, next) => {
  try {
    const profile = await dataStore.getOrCreateUserProfile(req.user!);
    const submissions = await dataStore.listUserSubmissions(req.user!.uid, 200);
    const allProblems = await dataStore.listProblems();

    const totalsByDifficulty = {
      Easy: allProblems.filter((p) => p.difficulty === 'Easy').length,
      Medium: allProblems.filter((p) => p.difficulty === 'Medium').length,
      Hard: allProblems.filter((p) => p.difficulty === 'Hard').length,
    };

    const solvedSlugs = Array.isArray(profile.solvedProblemSlugs) ? profile.solvedProblemSlugs : [];
    const topicMap = new Map<string, { topic: string; total: number; solved: number }>();
    for (const p of allProblems) {
      const entry = topicMap.get(p.topic) ?? { topic: p.topic, total: 0, solved: 0 };
      entry.total += 1;
      if (solvedSlugs.includes(p.slug)) {
        entry.solved += 1;
      }
      topicMap.set(p.topic, entry);
    }

    // Build last 14 days activity series
    const activityCounts = new Map<string, number>();
    for (const sub of submissions) {
      const day = sub.createdAt.slice(0, 10);
      activityCounts.set(day, (activityCounts.get(day) ?? 0) + 1);
    }

    const dailyActivity: Array<{ date: string; label: string; submissions: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      dailyActivity.push({
        date: key,
        label,
        submissions: activityCounts.get(key) ?? 0,
      });
    }

    res.json({
      profile,
      totalsByDifficulty,
      totalProblems: allProblems.length,
      topicBreakdown: Array.from(topicMap.values()),
      dailyActivity,
      recentSubmissions: submissions.slice(0, 8),
    });
  } catch (err) {
    next(err);
  }
});
