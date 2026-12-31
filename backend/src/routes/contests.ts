import { Router } from 'express';
import { dataStore } from '../services/firestore.js';

export const contestsRouter = Router();

contestsRouter.get('/', async (_req, res, next) => {
  try {
    const contests = await dataStore.listContests();
    res.json({ contests });
  } catch (err) {
    next(err);
  }
});
