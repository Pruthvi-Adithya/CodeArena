export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type Topic =
  | 'Arrays'
  | 'Strings'
  | 'Sorting'
  | 'Searching'
  | 'Mathematics'
  | 'Dynamic Programming';

export type LanguageKey = 'python' | 'java' | 'cpp';

export type Verdict =
  | 'Accepted'
  | 'Wrong Answer'
  | 'Compilation Error'
  | 'Runtime Error'
  | 'Time Limit Exceeded'
  | 'Validation Unavailable'
  | 'Validation Inconclusive'
  | 'Internal Error'
  | 'Pending';

export type ExecutionMode = 'judge0' | 'simulated' | 'unavailable';

export interface LanguageAvailability {
  id: LanguageKey;
  label: string;
  monacoLang: string;
  fileName: string;
  available: boolean;
  mode: ExecutionMode;
  statusLabel: string;
  note: string;
  judge0LanguageId: number;
}

export interface ProblemSummary {
  id: string;
  number: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
  topic: Topic;
  tags: string[];
  points: number;
  acceptanceRate: number;
  solved: boolean;
  bookmarked: boolean;
}

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface ProblemDetail extends ProblemSummary {
  timeLimitMs: number;
  memoryLimitMb: number;
  description: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  examples: ProblemExample[];
  starterCode: Record<LanguageKey, string>;
  sampleTestCases: Array<{
    id: string;
    input: string;
    expectedOutput: string;
  }>;
  hiddenTestCount: number;
}

export interface TestCaseResult {
  id: string;
  isHidden: boolean;
  passed: boolean;
  status: Verdict;
  input?: string;
  expectedOutput?: string;
  actualOutput?: string;
  stderr?: string;
  compileOutput?: string;
  executionTimeMs: number | null;
  memoryKb: number | null;
}

export interface ExecutionSummary {
  submissionId: string;
  problemSlug: string;
  problemTitle: string;
  language: LanguageKey;
  verdict: Verdict;
  passedCount: number;
  failedCount: number;
  totalCount: number;
  executionTimeMs: number | null;
  memoryKb: number | null;
  stdout: string;
  stderr: string;
  compileOutput: string;
  results: TestCaseResult[];
  judge0Token?: string;
  isDemo: boolean;
  isSimulated: boolean;
  syntaxVerified?: boolean;
  executionMode: ExecutionMode;
  demoNotice?: string;
  validationMessage?: string;
  pointsAwarded: number;
  newlySolved: boolean;
  savedToHistory: boolean;
  createdAt: string;
}

export interface SubmissionRecord {
  id: string;
  userId: string;
  userName: string;
  problemId: string;
  problemSlug: string;
  problemTitle: string;
  difficulty: Difficulty;
  topic: Topic;
  language: LanguageKey;
  code: string;
  verdict: Verdict;
  passedCount: number;
  failedCount: number;
  totalCount: number;
  executionTimeMs: number | null;
  memoryKb: number | null;
  pointsAwarded: number;
  isDemo: boolean;
  isSimulated: boolean;
  executionMode: ExecutionMode;
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  bio?: string;
  country?: string;
  github?: string;
  points: number;
  solvedProblemSlugs: string[];
  bookmarkedProblemSlugs: string[];
  streak: number;
  longestStreak: number;
  lastSolvedDate: string | null;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  totalSubmissions: number;
  acceptedSubmissions: number;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardStatsResponse {
  profile: UserProfile;
  totalsByDifficulty: Record<Difficulty, number>;
  totalProblems: number;
  topicBreakdown: Array<{ topic: string; total: number; solved: number }>;
  dailyActivity: Array<{ date: string; label: string; submissions: number }>;
  recentSubmissions: SubmissionRecord[];
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  country: string;
  solvedCount: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
  points: number;
  streak: number;
  acceptanceRate: number;
  isDemoProfile?: boolean;
}

export interface ContestItem {
  id: string;
  title: string;
  description: string;
  startTime: string;
  durationMinutes: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  problemSlugs: string[];
  participantsCount: number;
  status: 'upcoming' | 'live' | 'completed';
}

export interface HealthResponse {
  status: string;
  service: string;
  integrations: {
    judge0: {
      configured: boolean;
      mode: 'live' | 'simulated' | 'demo';
      languages: LanguageAvailability[];
    };
    validation?: {
      mode: 'isolated-judge0' | 'python-ast-simulated';
      pythonAstParser: boolean;
      isolatedExecution: boolean;
      languages: LanguageAvailability[];
    };
    firestore: {
      configured: boolean;
      mode: 'firestore' | 'memory';
    };
  };
}
