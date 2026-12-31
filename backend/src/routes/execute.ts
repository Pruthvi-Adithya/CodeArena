import { Router } from 'express';
import { z } from 'zod';
import { isJudge0Configured } from '../config/env.js';
import { optionalAuth } from '../middleware/auth.js';
import { HttpError } from '../middleware/errorHandler.js';
import { dataStore } from '../services/firestore.js';
import { fetchJudge0SubmissionByToken, mapJudge0StatusToVerdict } from '../services/judge0.js';
import { getLanguageAvailabilities } from '../validation/engine.js';
import { handleRunRequest, handleSubmitRequest } from '../validation/submissionHandler.js';

export const executeRouter = Router();

const executeSchema = z.object({
  problemSlug: z.string().min(1, 'Problem slug is required.').max(120),
  language: z.enum(['python', 'java', 'cpp'], {
    errorMap: () => ({
      message: 'Unsupported language. Allowed languages: python, java, cpp.',
    }),
  }),
  code: z
    .string()
    .max(65536, 'Code exceeds maximum allowed size (64 KB).')
    .refine((value) => value.trim().length > 0, 'Code cannot be empty.'),
  customInput: z.string().max(16384).optional(),
});

executeRouter.get('/languages', (_req, res) => {
  res.json({
    languages: getLanguageAvailabilities(),
    isolatedRuntimeConfigured: isJudge0Configured(),
  });
});

executeRouter.post('/run', optionalAuth, async (req, res, next) => {
  try {
    const parsed = executeSchema.parse(req.body);
    const problem = await dataStore.getProblemBySlug(parsed.problemSlug);
    if (!problem) {
      throw new HttpError(404, `Problem "${parsed.problemSlug}" not found.`);
    }

    const summary = await handleRunRequest({
      problem,
      language: parsed.language,
      code: parsed.code,
      customInput: parsed.customInput,
    });

    res.json(summary);
  } catch (err) {
    next(err);
  }
});

executeRouter.post('/submit', optionalAuth, async (req, res, next) => {
  try {
    const parsed = executeSchema.parse(req.body);
    const problem = await dataStore.getProblemBySlug(parsed.problemSlug);
    if (!problem) {
      throw new HttpError(404, `Problem "${parsed.problemSlug}" not found.`);
    }

    const summary = await handleSubmitRequest({
      problem,
      language: parsed.language,
      code: parsed.code,
      user: req.user,
    });

    res.json(summary);
  } catch (err) {
    next(err);
  }
});

executeRouter.get('/status/:token', async (req, res, next) => {
  try {
    const token = String(req.params.token ?? '').trim();
    if (!token) {
      throw new HttpError(400, 'Submission token is required.');
    }
    if (!isJudge0Configured()) {
      res.status(503).json({
        error: 'Validation Unavailable',
        message: 'No isolated Judge0 runtime is configured to poll submission tokens.',
      });
      return;
    }

    const data = await fetchJudge0SubmissionByToken(token);
    res.json({
      token,
      verdict: mapJudge0StatusToVerdict(data.status?.id),
      rawStatus: data.status,
      time: data.time,
      memory: data.memory,
    });
  } catch (err) {
    next(err);
  }
});
