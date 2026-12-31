import type { Difficulty, UserProfileRecord } from '../types/index.js';
import { DIFFICULTY_POINTS } from '../data/problems.js';

export const getUtcDateKey = (date = new Date()): string => date.toISOString().slice(0, 10);

const daysBetweenUtc = (earlier: string, later: string): number => {
  const a = Date.parse(`${earlier}T00:00:00Z`);
  const b = Date.parse(`${later}T00:00:00Z`);
  return Math.round((b - a) / (24 * 60 * 60 * 1000));
};

export const calculatePointsForProblem = (difficulty: Difficulty): number =>
  DIFFICULTY_POINTS[difficulty] ?? 100;

export const computeUpdatedStreak = (
  currentStreak: number,
  longestStreak: number,
  lastSolvedDate: string | null,
  todayKey = getUtcDateKey(),
): { streak: number; longestStreak: number; lastSolvedDate: string } => {
  if (!lastSolvedDate) {
    return {
      streak: 1,
      longestStreak: Math.max(longestStreak, 1),
      lastSolvedDate: todayKey,
    };
  }

  const diff = daysBetweenUtc(lastSolvedDate, todayKey);
  if (diff <= 0) {
    return {
      streak: Math.max(currentStreak, 1),
      longestStreak: Math.max(longestStreak, currentStreak, 1),
      lastSolvedDate,
    };
  }

  if (diff === 1) {
    const next = currentStreak + 1;
    return {
      streak: next,
      longestStreak: Math.max(longestStreak, next),
      lastSolvedDate: todayKey,
    };
  }

  return {
    streak: 1,
    longestStreak: Math.max(longestStreak, 1),
    lastSolvedDate: todayKey,
  };
};

export const applyAcceptedSubmissionToProfile = (
  profile: UserProfileRecord,
  problemSlug: string,
  difficulty: Difficulty,
  pointsForProblem: number,
  isDemo: boolean,
): { updated: UserProfileRecord; newlySolved: boolean; pointsAwarded: number } => {
  const nowIso = new Date().toISOString();
  const alreadySolved = profile.solvedProblemSlugs.includes(problemSlug);
  const newlySolved = !alreadySolved;
  const pointsAwarded = newlySolved && !isDemo ? pointsForProblem : newlySolved ? pointsForProblem : 0;

  const solvedProblemSlugs = newlySolved
    ? [...profile.solvedProblemSlugs, problemSlug]
    : profile.solvedProblemSlugs;

  let easySolved = profile.easySolved;
  let mediumSolved = profile.mediumSolved;
  let hardSolved = profile.hardSolved;
  if (newlySolved) {
    if (difficulty === 'Easy') easySolved += 1;
    else if (difficulty === 'Medium') mediumSolved += 1;
    else hardSolved += 1;
  }

  const streakUpdate = computeUpdatedStreak(
    profile.streak,
    profile.longestStreak,
    profile.lastSolvedDate,
  );

  return {
    newlySolved,
    pointsAwarded,
    updated: {
      ...profile,
      points: profile.points + pointsAwarded,
      solvedProblemSlugs,
      easySolved,
      mediumSolved,
      hardSolved,
      streak: streakUpdate.streak,
      longestStreak: streakUpdate.longestStreak,
      lastSolvedDate: streakUpdate.lastSolvedDate,
      totalSubmissions: profile.totalSubmissions + 1,
      acceptedSubmissions: profile.acceptedSubmissions + 1,
      updatedAt: nowIso,
    },
  };
};
