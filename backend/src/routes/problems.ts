import { Router } from 'express';
import { toPublicProblem } from '../data/problems.js';
import { dataStore } from '../services/firestore.js';
import { optionalAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';

export const problemsRouter = Router();

problemsRouter.get('/', optionalAuth, async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty.trim() : '';
    const topic = typeof req.query.topic === 'string' ? req.query.topic.trim() : '';

    const all = await dataStore.listProblems();

    let solvedSet = new Set<string>();
    let bookmarkedSet = new Set<string>();
    if (req.user) {
      const profile = await dataStore.getOrCreateUserProfile(req.user);
      solvedSet = new Set(Array.isArray(profile.solvedProblemSlugs) ? profile.solvedProblemSlugs : []);
      bookmarkedSet = new Set(
        Array.isArray(profile.bookmarkedProblemSlugs) ? profile.bookmarkedProblemSlugs : [],
      );
    }

    const filtered = all.filter((p) => {
      if (difficulty && difficulty !== 'All' && p.difficulty !== difficulty) return false;
      if (topic && topic !== 'All' && p.topic !== topic) return false;
      if (search) {
        const hay = `${p.number} ${p.title} ${p.topic} ${p.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    res.json({
      total: filtered.length,
      problems: filtered.map((p) => ({
        id: p.id,
        number: p.number,
        slug: p.slug,
        title: p.title,
        difficulty: p.difficulty,
        topic: p.topic,
        tags: p.tags,
        points: p.points,
        acceptanceRate: p.acceptanceRate,
        solved: solvedSet.has(p.slug),
        bookmarked: bookmarkedSet.has(p.slug),
      })),
    });
  } catch (err) {
    next(err);
  }
});

problemsRouter.get('/:slug', optionalAuth, async (req, res, next) => {
  try {
    const slug = String(req.params.slug ?? '').trim();
    const problem = await dataStore.getProblemBySlug(slug);
    if (!problem) {
      throw new HttpError(404, `Problem "${slug}" not found.`);
    }

    let solved = false;
    let bookmarked = false;
    if (req.user) {
      const profile = await dataStore.getOrCreateUserProfile(req.user);
      const solvedSlugs = Array.isArray(profile.solvedProblemSlugs)
        ? profile.solvedProblemSlugs
        : [];
      const bookmarkedSlugs = Array.isArray(profile.bookmarkedProblemSlugs)
        ? profile.bookmarkedProblemSlugs
        : [];
      solved = solvedSlugs.includes(problem.slug);
      bookmarked = bookmarkedSlugs.includes(problem.slug);
    }

    // Never leak hidden test cases to frontend!
    res.json({
      problem: {
        ...toPublicProblem(problem),
        solved,
        bookmarked,
      },
    });
  } catch (err) {
    next(err);
  }
});
