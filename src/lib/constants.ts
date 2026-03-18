// ─── Supported Languages ───
export const LANGUAGES = [
  "typescript",
  "javascript",
  "python",
  "java",
  "go",
  "rust",
  "c",
  "cpp",
  "csharp",
  "ruby",
  "php",
  "sql",
] as const;

export type Language = (typeof LANGUAGES)[number];

// ─── Code Length Limits ───
export const MAX_CODE_LENGTH = 10_000;
export const MIN_CODE_LENGTH = 10;

// ─── Reputation Thresholds ───
export const REPUTATION_THRESHOLDS = {
  NOVICE: 0,
  REVIEWER: 50,
  SPECIALIST: 200,
  MENTOR: 500,
} as const;

// ─── Rate Limiting ───
export const AI_RATE_LIMIT_PER_HOUR = 20;

// ─── Feed Pagination ───
export const FEED_PAGE_SIZE = 20;
export const FEED_CACHE_TTL_SECONDS = 30;

// ─── Title Validation ───
export const TITLE_MIN_LENGTH = 5;
export const TITLE_MAX_LENGTH = 100;

// ─── Tags ───
export const MAX_TAGS = 5;

// ─── AI Analysis Cache ───
export const AI_CACHE_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

// ─── Cache TTL ───
export const CACHE_TTL_SECONDS = 300; // 5 minutes
