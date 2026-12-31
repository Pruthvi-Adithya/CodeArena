import { Router } from 'express';
import { dataStore } from '../services/firestore.js';

export const leaderboardRouter = Router();

leaderboardRouter.get('/', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const { entries, isSampleData } = await dataStore.getLeaderboard(limit);

    const filtered = search
      ? entries.filter(
          (e) =>
            e.displayName.toLowerCase().includes(search) ||
            e.country.toLowerCase().includes(search),
        )
      : entries;

    res.json({
      entries: filtered,
      isSampleData,
    });
  } catch (err) {
    next(err);
  }
});
