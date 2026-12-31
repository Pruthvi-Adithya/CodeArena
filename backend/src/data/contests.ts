import type { ContestRecord } from '../types/index.js';

export const CONTESTS: ContestRecord[] = [
  {
    id: 'contest-weekly-42',
    title: 'CodeArena Weekly Round #42',
    description: 'Four algorithmic problems covering hash maps, sliding windows, and dynamic programming.',
    startTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    durationMinutes: 90,
    difficulty: 'Intermediate',
    problemSlugs: ['two-sum', 'longest-substring-without-repeating-characters', 'coin-change', 'edit-distance'],
    participantsCount: 1284,
    status: 'upcoming',
  },
  {
    id: 'contest-starter-sprint',
    title: 'Algorithms Starter Sprint',
    description: 'Beginner-friendly timed practice set focused on arrays, strings, and binary search.',
    startTime: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    durationMinutes: 60,
    difficulty: 'Beginner',
    problemSlugs: ['contains-duplicate', 'valid-anagram', 'binary-search', 'climbing-stairs'],
    participantsCount: 842,
    status: 'live',
  },
  {
    id: 'contest-math-dp-open',
    title: 'Math & DP Open Qualifier',
    description: 'Test your number theory, modular arithmetic, and state-transition mastery.',
    startTime: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    durationMinutes: 120,
    difficulty: 'Advanced',
    problemSlugs: ['count-primes', 'fast-exponentiation', 'house-robber', 'minimum-window-substring'],
    participantsCount: 2150,
    status: 'completed',
  },
];
