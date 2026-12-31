import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { dataStore } from '../services/firestore.js';

export const usersRouter = Router();

usersRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const profile = await dataStore.getOrCreateUserProfile(req.user!);
    res.json({ profile });
  } catch (err) {
    next(err);
  }
});

const updateProfileSchema = z.object({
  displayName: z.string().min(2).max(50).optional(),
  bio: z.string().max(240).optional(),
  country: z.string().max(40).optional(),
  github: z.string().max(80).optional(),
});

usersRouter.put('/me', requireAuth, async (req, res, next) => {
  try {
    const body = updateProfileSchema.parse(req.body);
    const profile = await dataStore.getOrCreateUserProfile(req.user!);
    const updated = await dataStore.saveUserProfile({
      ...profile,
      ...body,
    });
    res.json({ profile: updated });
  } catch (err) {
    next(err);
  }
});

const bookmarkSchema = z.object({
  problemSlug: z.string().min(1).max(120),
});

usersRouter.post('/me/bookmarks', requireAuth, async (req, res, next) => {
  try {
    const { problemSlug } = bookmarkSchema.parse(req.body);
    const profile = await dataStore.getOrCreateUserProfile(req.user!);
    const currentBookmarks = Array.isArray(profile.bookmarkedProblemSlugs)
      ? profile.bookmarkedProblemSlugs
      : [];
    const exists = currentBookmarks.includes(problemSlug);
    const nextBookmarks = exists
      ? currentBookmarks.filter((s) => s !== problemSlug)
      : [...currentBookmarks, problemSlug];

    const updated = await dataStore.saveUserProfile({
      ...profile,
      bookmarkedProblemSlugs: nextBookmarks,
    });

    res.json({
      bookmarked: !exists,
      bookmarkedProblemSlugs: updated.bookmarkedProblemSlugs,
    });
  } catch (err) {
    next(err);
  }
});
