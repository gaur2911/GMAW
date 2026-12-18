/**
 * Gamification rules in one readable place (pure data and functions, no database access).
 *
 * Design notes (see DECISIONS.md):
 *  - Points reward effort and improvement. They NEVER unlock content: only quiz mastery does.
 *  - Streaks are gentle: missing a day just resets the counter, with no penalty or message.
 *  - Badges reward mastery, improvement, safety discipline, curiosity and steady practice.
 */

export interface Level {
  level: number;
  name: string;
  minPoints: number;
}

export const LEVELS: Level[] = [
  { level: 1, name: "Apprentice", minPoints: 0 },
  { level: 2, name: "Trainee", minPoints: 100 },
  { level: 3, name: "Operator", minPoints: 250 },
  { level: 4, name: "Skilled Operator", minPoints: 500 },
  { level: 5, name: "Technician", minPoints: 900 },
  { level: 6, name: "Specialist", minPoints: 1400 },
  { level: 7, name: "Expert", minPoints: 2000 },
  { level: 8, name: "Master", minPoints: 2800 },
];

export function levelFor(points: number): { current: Level; next: Level | null; progressPercent: number } {
  let current = LEVELS[0];
  for (const l of LEVELS) if (points >= l.minPoints) current = l;
  const next = LEVELS.find((l) => l.minPoints > current.minPoints) ?? null;
  const progressPercent = next ? Math.round(((points - current.minPoints) / (next.minPoints - current.minPoints)) * 100) : 100;
  return { current, next, progressPercent };
}

export const POINTS = {
  quizCompleted: 10,
  quizMastery: 50, // first time a unit quiz reaches the mastery threshold
  quizPerfect: 20,
  checklist: 5,
  submissionConfirmed: 10,
  improvement: 20, // beat the previous attempt
  personalBest: 30, // beat every earlier attempt
  dailyPractice: 5,
  curiosity: 2, // a thoughtful question to the tutor (apply, analyse, evaluate, create)
  curiosityDailyCap: 5,
  testCompleted: 20,
  survey: 10,
} as const;

export interface Stats {
  total_units: number;
  units_mastered: number;
  units_done: number;
  quizzes_finished: number;
  perfect_quizzes: number;
  checklists: number;
  submissions: number;
  improvements: number;
  personal_bests: number;
  passes: number;
  streak_days: number;
  tutor_questions: number;
  deep_questions: number;
  pre_done: boolean;
  post_done: boolean;
  post_improved: boolean;
  surveys: number;
}

export type BadgeCategory = "mastery" | "improvement" | "safety" | "curiosity" | "consistency";

export interface BadgeDef {
  key: string;
  name: string;
  description: string;
  category: BadgeCategory;
  earned: (s: Stats) => boolean;
}

export const BADGES: BadgeDef[] = [
  { key: "first_steps", name: "First Steps", description: "Completed the pre-test.", category: "mastery", earned: (s) => s.pre_done },
  { key: "safety_first", name: "Safety First", description: "Finished a pre-exercise safety checklist.", category: "safety", earned: (s) => s.checklists >= 1 },
  { key: "safety_habit", name: "Safety Habit", description: "Finished 5 safety checklists.", category: "safety", earned: (s) => s.checklists >= 5 },
  { key: "safety_champion", name: "Safety Champion", description: "Finished 10 safety checklists.", category: "safety", earned: (s) => s.checklists >= 10 },
  { key: "quiz_mastery", name: "Unit Mastered", description: "Reached the mastery mark on a unit quiz.", category: "mastery", earned: (s) => s.units_mastered >= 1 },
  { key: "sharp_mind", name: "Sharp Mind", description: "Scored 100 percent on a quiz.", category: "mastery", earned: (s) => s.perfect_quizzes >= 1 },
  { key: "halfway", name: "Halfway There", description: "Mastered half of the units.", category: "mastery", earned: (s) => s.total_units > 0 && s.units_mastered * 2 >= s.total_units },
  { key: "course_complete", name: "Course Complete", description: "Mastered every unit.", category: "mastery", earned: (s) => s.total_units > 0 && s.units_mastered >= s.total_units },
  { key: "first_upload", name: "First Result", description: "Saved your first simulator result.", category: "improvement", earned: (s) => s.submissions >= 1 },
  { key: "getting_better", name: "Getting Better", description: "Beat your previous attempt 3 times.", category: "improvement", earned: (s) => s.improvements >= 3 },
  { key: "personal_best", name: "Personal Best", description: "Beat every one of your earlier attempts.", category: "improvement", earned: (s) => s.personal_bests >= 1 },
  { key: "pass_mark", name: "Pass Mark", description: "Reached the passing score on an exercise.", category: "improvement", earned: (s) => s.passes >= 1 },
  { key: "steady_hand", name: "Steady Hand", description: "Saved 5 simulator results.", category: "improvement", earned: (s) => s.submissions >= 5 },
  { key: "curious", name: "Curious", description: "Asked the tutor 3 questions.", category: "curiosity", earned: (s) => s.tutor_questions >= 3 },
  { key: "deep_thinker", name: "Deep Thinker", description: "Asked 5 questions that apply or analyse an idea.", category: "curiosity", earned: (s) => s.deep_questions >= 5 },
  { key: "consistent", name: "Consistent", description: "Practised 3 days in a row.", category: "consistency", earned: (s) => s.streak_days >= 3 },
  { key: "week_streak", name: "Week Streak", description: "Practised 7 days in a row.", category: "consistency", earned: (s) => s.streak_days >= 7 },
  { key: "reflective", name: "Reflective Learner", description: "Improved from the pre-test to the post-test.", category: "mastery", earned: (s) => s.post_done && s.post_improved },
  { key: "voice_heard", name: "Voice Heard", description: "Completed a survey.", category: "curiosity", earned: (s) => s.surveys >= 1 },
];

export const BADGE_BY_KEY = new Map(BADGES.map((b) => [b.key, b]));

/** Consecutive-day streak ending today or yesterday. `days` are YYYY-MM-DD strings. */
export function currentStreak(days: string[], today: string): number {
  const set = new Set(days);
  const dayBefore = (d: string) => {
    const t = new Date(`${d}T00:00:00Z`);
    t.setUTCDate(t.getUTCDate() - 1);
    return t.toISOString().slice(0, 10);
  };
  let cursor = set.has(today) ? today : dayBefore(today);
  let n = 0;
  while (set.has(cursor)) {
    n++;
    cursor = dayBefore(cursor);
  }
  return n;
}

/** Local calendar day in India (UTC+5:30), as YYYY-MM-DD. */
export function dayKey(d: Date = new Date()): string {
  return new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
}
