import type { SQLiteDatabase } from 'expo-sqlite';
import type { Slug } from 'react-native-body-highlighter';

export const DATABASE_NAME = 'copper-blue.db';
const SCHEMA_VERSION = 3;

// ---------------------------------------------------------------------------
// Muscles
// ---------------------------------------------------------------------------

/**
 * The muscles the app tracks, and where each one is drawn on the body diagram.
 * The diagram has fewer regions than the app has muscles, so several share a slug:
 * lats are part of `upper-back`, and all three delts are `deltoids`.
 */
export const MUSCLES = {
  chest: { label: 'Chest', slug: 'chest', view: 'front' },
  lats: { label: 'Lats', slug: 'upper-back', view: 'back' },
  upper_back: { label: 'Upper Back', slug: 'upper-back', view: 'back' },
  traps: { label: 'Traps', slug: 'trapezius', view: 'back' },
  lower_back: { label: 'Lower Back', slug: 'lower-back', view: 'back' },
  front_delts: { label: 'Front Delts', slug: 'deltoids', view: 'front' },
  side_delts: { label: 'Side Delts', slug: 'deltoids', view: 'front' },
  rear_delts: { label: 'Rear Delts', slug: 'deltoids', view: 'back' },
  biceps: { label: 'Biceps', slug: 'biceps', view: 'front' },
  triceps: { label: 'Triceps', slug: 'triceps', view: 'back' },
  forearms: { label: 'Forearms', slug: 'forearm', view: 'front' },
  abs: { label: 'Abs', slug: 'abs', view: 'front' },
  obliques: { label: 'Obliques', slug: 'obliques', view: 'front' },
  quads: { label: 'Quads', slug: 'quadriceps', view: 'front' },
  hamstrings: { label: 'Hamstrings', slug: 'hamstring', view: 'back' },
  glutes: { label: 'Glutes', slug: 'gluteal', view: 'back' },
  calves: { label: 'Calves', slug: 'calves', view: 'back' },
} as const satisfies Record<string, { label: string; slug: Slug; view: 'front' | 'back' }>;

export type MuscleId = keyof typeof MUSCLES;
export const MUSCLE_IDS = Object.keys(MUSCLES) as MuscleId[];

// ---------------------------------------------------------------------------
// Preferences
// ---------------------------------------------------------------------------

export type Unit = 'kg' | 'lbs';
export type NavPosition = 'bottom' | 'top';
export type AnatomyModel = 'male' | 'female';
export type ThemeAccent =
  | 'violet-glow'
  | 'copper-blue'
  | 'seafoam-copper'
  | 'indigo-teal'
  | 'emerald-amber';
export const DEFAULT_THEME: ThemeAccent = 'violet-glow';

export const DEFAULT_TAB_ORDER = ['home', 'log', 'muscle', 'history', 'profile'] as const;
export type TabId = (typeof DEFAULT_TAB_ORDER)[number];

/** Default card order for each screen whose cards can be rearranged. */
export const DEFAULT_CATEGORY_ORDERS = {
  home: ['today-split', 'week-strip', 'stats', 'days-worked'],
  history: ['consistency', 'summary', 'upcoming', 'analytics', 'ai-export'],
  profile: ['hero', 'statistics', 'ai-export', 'settings'],
};
export type CategoryOrders = Record<keyof typeof DEFAULT_CATEGORY_ORDERS, string[]>;

export interface UserProfile {
  name: string;
  /** Local date, `YYYY-MM-DD`. */
  startDate: string;
  heightCm: number | null;
  weightKg: number | null;
  onboarded: boolean;
  activeSplitId: number | null;
  /** The date on which the active split's first day falls. */
  splitAnchorDate: string;
  /** A one-day swap made with "Switch Today's Session". */
  sessionOverride: { date: string; dayId: string } | null;
  themeAccent: ThemeAccent;
  navPosition: NavPosition;
  anatomyModel: AnatomyModel;
  tabOrder: TabId[];
  categoryOrders: CategoryOrders;
  primaryTargets: MuscleId[];
  secondaryTargets: MuscleId[];
  trackingYear: number;
  /** Rest timer between sets. 0 turns it off. */
  restSeconds: number;
  /** Manual corrections to the yearly day count, keyed by year. Logs are never touched. */
  yearlyDayOffsets: Record<string, number>;
}

export interface BenchTick {
  /** Stays the same when ticks are renamed or reordered. The number shown is the list position. */
  id: string;
  label: string;
  degrees: number;
}

export interface EquipmentConfig {
  /** Display unit only. Every stored weight is in kilograms. */
  unit: Unit;
  dumbbellsKg: number[];
  benchTicks: BenchTick[];
}

// ---------------------------------------------------------------------------
// Training data
// ---------------------------------------------------------------------------

export interface Exercise {
  id: number;
  name: string;
  equipment: 'dumbbell' | 'bodyweight';
  /** `seconds` is for timed holds such as planks. The value still lives in `reps`. */
  tracking: 'reps' | 'seconds';
  /** Empty means the exercise counts as full body. */
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
  isCompound: boolean;
  /** Dumbbells held at once. Used for the strength to body weight ratio. */
  dumbbellCount: 0 | 1 | 2;
  /** Bench angle the exercise starts on, or null if the bench angle doesn't matter. */
  defaultBenchTickId: string | null;
  /** Badge shown when there is no bench tick, such as "Standing". */
  setup: string | null;
  defaultWeightKg: number;
  isCustom: boolean;
}

export interface SplitExercise {
  exerciseId: number;
  sets: number;
  reps: number;
}

export interface SplitDay {
  id: string;
  name: string;
  isRest: boolean;
  exercises: SplitExercise[];
}

export interface Split {
  id: number;
  name: string;
  /** Short schedule or focus text, such as "4 days / week". */
  description: string;
  isCustom: boolean;
  /** One full cycle in order, rest days included. It repeats from the anchor date. */
  days: SplitDay[];
}

export interface DraftSet {
  /** Row in `log_entries` once the set has been checked off. */
  entryId: number | null;
  weightKg: number;
  reps: number;
  locked: boolean;
}

/** What Session Recovery needs to rebuild the Log screen. */
export interface ActiveDraft {
  date: string;
  title: string;
  splitId: number | null;
  startedAt: number;
  exercises: { exerciseId: number; benchTickId: string | null; sets: DraftSet[] }[];
}

export type PRKind = 'weight' | 'reps';

export interface PRRecord {
  id: number;
  exerciseId: number;
  logEntryId: number;
  kind: PRKind;
  weightKg: number;
  reps: number;
  /** How far the old best was beaten: kilograms for `weight`, reps or seconds for `reps`. */
  improvement: number;
  achievedOn: string;
}

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

const CREATE_TABLES = `
CREATE TABLE user_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL,
  height_cm REAL,
  weight_kg REAL,
  onboarded INTEGER NOT NULL DEFAULT 0,
  active_split_id INTEGER REFERENCES splits(id) ON DELETE SET NULL,
  split_anchor_date TEXT NOT NULL,
  session_override TEXT,
  theme_accent TEXT NOT NULL DEFAULT 'copper-blue',
  nav_position TEXT NOT NULL DEFAULT 'bottom' CHECK (nav_position IN ('bottom', 'top')),
  anatomy_model TEXT NOT NULL DEFAULT 'male' CHECK (anatomy_model IN ('male', 'female')),
  tab_order TEXT NOT NULL,
  category_orders TEXT NOT NULL,
  primary_targets TEXT NOT NULL DEFAULT '[]',
  secondary_targets TEXT NOT NULL DEFAULT '[]',
  tracking_year INTEGER NOT NULL,
  yearly_day_offsets TEXT NOT NULL DEFAULT '{}'
);

CREATE TABLE equipment_config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  unit TEXT NOT NULL DEFAULT 'kg' CHECK (unit IN ('kg', 'lbs')),
  dumbbells_kg TEXT NOT NULL,
  bench_ticks TEXT NOT NULL
);

CREATE TABLE exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL COLLATE NOCASE,
  equipment TEXT NOT NULL CHECK (equipment IN ('dumbbell', 'bodyweight')),
  tracking TEXT NOT NULL DEFAULT 'reps' CHECK (tracking IN ('reps', 'seconds')),
  primary_muscles TEXT NOT NULL DEFAULT '[]',
  secondary_muscles TEXT NOT NULL DEFAULT '[]',
  is_compound INTEGER NOT NULL DEFAULT 0,
  dumbbell_count INTEGER NOT NULL DEFAULT 2,
  default_bench_tick_id TEXT,
  setup TEXT,
  default_weight_kg REAL NOT NULL DEFAULT 0,
  is_custom INTEGER NOT NULL DEFAULT 0,
  is_archived INTEGER NOT NULL DEFAULT 0
);
-- Archived exercises keep their history but give up their name.
CREATE UNIQUE INDEX idx_exercises_name ON exercises(name) WHERE is_archived = 0;

CREATE TABLE splits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_custom INTEGER NOT NULL DEFAULT 0,
  days TEXT NOT NULL
);

CREATE TABLE workout_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  title TEXT NOT NULL,
  split_id INTEGER REFERENCES splits(id) ON DELETE SET NULL,
  started_at INTEGER NOT NULL,
  ended_at INTEGER NOT NULL,
  UNIQUE (date, title)
);

CREATE TABLE log_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  workout_log_id INTEGER NOT NULL REFERENCES workout_logs(id) ON DELETE CASCADE,
  exercise_id INTEGER NOT NULL REFERENCES exercises(id),
  set_number INTEGER NOT NULL,
  weight_kg REAL NOT NULL CHECK (weight_kg >= 0),
  reps INTEGER NOT NULL CHECK (reps > 0),
  -- The tick as it was on the day, so later bench edits don't rewrite history.
  bench_tick INTEGER,
  bench_degrees REAL,
  is_pr INTEGER NOT NULL DEFAULT 0,
  completed_at INTEGER NOT NULL
);
CREATE INDEX idx_log_entries_log ON log_entries(workout_log_id);
CREATE INDEX idx_log_entries_exercise ON log_entries(exercise_id);

CREATE TABLE active_draft (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  payload TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE pr_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
  log_entry_id INTEGER NOT NULL UNIQUE REFERENCES log_entries(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('weight', 'reps')),
  weight_kg REAL NOT NULL,
  reps INTEGER NOT NULL,
  improvement REAL NOT NULL,
  achieved_on TEXT NOT NULL
);
CREATE INDEX idx_pr_records_exercise ON pr_records(exercise_id);
`;

/** Creates the tables on first launch, then runs the version steps an older install is missing. */
export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  // Both settings belong to the connection, so they are applied on every launch.
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version >= SCHEMA_VERSION) return;

  await db.withTransactionAsync(async () => {
    if (version < 1) await db.execAsync(CREATE_TABLES);
    // Version 2 is the violet redesign. Everyone starts on it and can switch back in Appearance.
    if (version < 2) await db.runAsync('UPDATE user_profile SET theme_accent = ?', DEFAULT_THEME);
    if (version < 3) {
      await db.execAsync(
        'ALTER TABLE user_profile ADD COLUMN rest_seconds INTEGER NOT NULL DEFAULT 90',
      );
      // Today's workout moves to the top of Home, unless the cards were rearranged by hand.
      await db.runAsync(
        `UPDATE user_profile SET category_orders = json_set(category_orders, '$.home', json(?))
         WHERE json_extract(category_orders, '$.home') = ?`,
        JSON.stringify(DEFAULT_CATEGORY_ORDERS.home),
        JSON.stringify(['days-worked', 'today-split', 'stats', 'week-strip']),
      );
    }
    await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
  });
}
