import type { SQLiteBindValue, SQLiteDatabase } from 'expo-sqlite';
import type { Slug } from 'react-native-body-highlighter';

import {
  DEFAULT_CATEGORY_ORDERS,
  DEFAULT_TAB_ORDER,
  MUSCLES,
  MUSCLE_IDS,
  type ActiveDraft,
  type AnatomyModel,
  type BenchTick,
  type CategoryOrders,
  type DraftSet,
  type EquipmentConfig,
  type Exercise,
  type MuscleId,
  type NavPosition,
  type PRKind,
  type PRRecord,
  type Split,
  type SplitDay,
  type SplitExercise,
  type TabId,
  type ThemeAccent,
  type Unit,
  type UserProfile,
} from './schema';
import { seedDatabase, toDateString } from './seed';

export { toDateString };

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

let writeQueue: Promise<unknown> = Promise.resolve();

/**
 * Runs every write one at a time, each in its own transaction. All queries share one connection,
 * so without the queue a draft auto-save could start inside another write's transaction.
 * Never call an exported write helper from inside `task`: it would wait for itself.
 */
function write<T>(db: SQLiteDatabase, task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(async () => {
    let result!: T;
    await db.withTransactionAsync(async () => {
      result = await task();
    });
    return result;
  });
  writeQueue = run.catch(() => undefined);
  return run;
}

// ---------------------------------------------------------------------------
// Dates. Always local `YYYY-MM-DD` strings, which also sort correctly.
// ---------------------------------------------------------------------------

const DAY_MS = 86_400_000;

/** Midday avoids daylight saving shifts when adding days. */
export function parseDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

export function addDays(date: string, days: number): string {
  const result = parseDate(date);
  result.setDate(result.getDate() + days);
  return toDateString(result);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / DAY_MS);
}

/** The Monday of the week `date` is in. */
export function startOfWeek(date: string): string {
  return addDays(date, -((parseDate(date).getDay() + 6) % 7));
}

function daysInYear(year: number): number {
  return daysBetween(`${year}-01-01`, `${year + 1}-01-01`);
}

// ---------------------------------------------------------------------------
// Weights. Stored in kilograms, converted only for display and typing.
// ---------------------------------------------------------------------------

const KG_PER_LB = 0.45359237;
/** Two weights closer than this are the same dumbbell. Allows for unit conversion. */
const WEIGHT_EPSILON = 0.01;

export const WEIGHT_STEPS: Record<Unit, number[]> = { kg: [1, 2.5, 5], lbs: [2.5, 5, 10] };
export const MAX_WEIGHT: Record<Unit, number> = { kg: 100, lbs: 250 };

/** A stored weight in the display unit, rounded to one decimal. */
export function fromKg(weightKg: number, unit: Unit): number {
  return Math.round((unit === 'kg' ? weightKg : weightKg / KG_PER_LB) * 10) / 10;
}

export function toKg(weight: number, unit: Unit): number {
  return unit === 'kg' ? weight : weight * KG_PER_LB;
}

export function formatWeight(weightKg: number, unit: Unit): string {
  return `${fromKg(weightKg, unit).toLocaleString('en-US')} ${unit}`;
}

/** Weight Throttle: moves by `step`, given in the display unit, and stays within the limits. */
export function stepWeight(weightKg: number, step: number, unit: Unit): number {
  const next = fromKg(weightKg, unit) + step;
  return toKg(Math.min(MAX_WEIGHT[unit], Math.max(0, next)), unit);
}

/** Weight Throttle with "My DBs" on: the next dumbbell up or down, or the same one at either end. */
export function stepToDumbbell(weightKg: number, direction: 1 | -1, dumbbellsKg: number[]): number {
  const options = dumbbellsKg.filter((kg) => (kg - weightKg) * direction > WEIGHT_EPSILON);
  if (options.length === 0) return weightKg;
  return direction === 1 ? Math.min(...options) : Math.max(...options);
}

export function nearestDumbbell(weightKg: number, dumbbellsKg: number[]): number {
  return dumbbellsKg.reduce(
    (best, kg) => (Math.abs(kg - weightKg) < Math.abs(best - weightKg) ? kg : best),
    dumbbellsKg[0] ?? weightKg,
  );
}

/** "Beat Last Set": add a rep until 12, then take the next dumbbell up and go back to 8. */
export function beatLastSet(
  last: { weightKg: number; reps: number },
  exercise: Pick<Exercise, 'equipment' | 'tracking'>,
  dumbbellsKg: number[],
): { weightKg: number; reps: number } {
  if (exercise.tracking === 'seconds') return { weightKg: last.weightKg, reps: last.reps + 5 };
  if (exercise.equipment === 'dumbbell' && last.reps >= 12) {
    const heavier = stepToDumbbell(last.weightKg, 1, dumbbellsKg);
    if (heavier > last.weightKg) return { weightKg: heavier, reps: 8 };
  }
  return { weightKg: last.weightKg, reps: last.reps + 1 };
}

// ---------------------------------------------------------------------------
// User preferences
// ---------------------------------------------------------------------------

interface ProfileRow {
  name: string;
  start_date: string;
  height_cm: number | null;
  weight_kg: number | null;
  onboarded: number;
  active_split_id: number | null;
  split_anchor_date: string;
  session_override: string | null;
  theme_accent: ThemeAccent;
  nav_position: NavPosition;
  anatomy_model: AnatomyModel;
  tab_order: string;
  category_orders: string;
  primary_targets: string;
  secondary_targets: string;
  tracking_year: number;
  rest_seconds: number;
  yearly_day_offsets: string;
}

/** Keeps the saved order, drops unknown ids and adds ids that a later app version introduced. */
function mergeOrder<T extends string>(saved: string[] | undefined, defaults: readonly T[]): T[] {
  const known = [...new Set(saved ?? [])].filter((id): id is T => defaults.includes(id as T));
  return [...known, ...defaults.filter((id) => !known.includes(id))];
}

function mergeCategoryOrders(saved: Partial<CategoryOrders>): CategoryOrders {
  return {
    home: mergeOrder(saved.home, DEFAULT_CATEGORY_ORDERS.home),
    history: mergeOrder(saved.history, DEFAULT_CATEGORY_ORDERS.history),
    profile: mergeOrder(saved.profile, DEFAULT_CATEGORY_ORDERS.profile),
  };
}

export async function getProfile(db: SQLiteDatabase): Promise<UserProfile> {
  const row = await db.getFirstAsync<ProfileRow>('SELECT * FROM user_profile WHERE id = 1');
  if (!row) throw new Error('The database has not been seeded.');
  return {
    name: row.name,
    startDate: row.start_date,
    heightCm: row.height_cm,
    weightKg: row.weight_kg,
    onboarded: row.onboarded === 1,
    activeSplitId: row.active_split_id,
    splitAnchorDate: row.split_anchor_date,
    sessionOverride: row.session_override ? JSON.parse(row.session_override) : null,
    themeAccent: row.theme_accent,
    navPosition: row.nav_position,
    anatomyModel: row.anatomy_model,
    tabOrder: mergeOrder<TabId>(JSON.parse(row.tab_order), DEFAULT_TAB_ORDER),
    categoryOrders: mergeCategoryOrders(JSON.parse(row.category_orders)),
    primaryTargets: JSON.parse(row.primary_targets),
    secondaryTargets: JSON.parse(row.secondary_targets),
    trackingYear: row.tracking_year,
    restSeconds: row.rest_seconds,
    yearlyDayOffsets: JSON.parse(row.yearly_day_offsets),
  };
}

/** The split, session swap and day count have their own helpers because they have rules. */
export type ProfilePatch = Partial<
  Omit<
    UserProfile,
    'activeSplitId' | 'splitAnchorDate' | 'sessionOverride' | 'yearlyDayOffsets' | 'categoryOrders'
  >
> & { categoryOrders?: Partial<CategoryOrders> };

async function applyProfilePatch(db: SQLiteDatabase, patch: ProfilePatch): Promise<void> {
  const columns: Record<string, SQLiteBindValue | undefined> = {
    name: patch.name?.trim(),
    start_date: patch.startDate,
    height_cm: patch.heightCm,
    weight_kg: patch.weightKg,
    onboarded: patch.onboarded === undefined ? undefined : Number(patch.onboarded),
    theme_accent: patch.themeAccent,
    nav_position: patch.navPosition,
    anatomy_model: patch.anatomyModel,
    tab_order: patch.tabOrder && JSON.stringify(mergeOrder(patch.tabOrder, DEFAULT_TAB_ORDER)),
    primary_targets: patch.primaryTargets && JSON.stringify(patch.primaryTargets),
    secondary_targets: patch.secondaryTargets && JSON.stringify(patch.secondaryTargets),
    tracking_year: patch.trackingYear,
    rest_seconds: patch.restSeconds,
  };
  if (patch.categoryOrders) {
    const { categoryOrders } = await getProfile(db);
    columns.category_orders = JSON.stringify(
      mergeCategoryOrders({ ...categoryOrders, ...patch.categoryOrders }),
    );
  }

  const changes = Object.entries(columns).filter(
    (entry): entry is [string, SQLiteBindValue] => entry[1] !== undefined,
  );
  if (changes.length === 0) return;
  await db.runAsync(
    `UPDATE user_profile SET ${changes.map(([column]) => `${column} = ?`).join(', ')} WHERE id = 1`,
    changes.map(([, value]) => value),
  );
}

export function updateProfile(db: SQLiteDatabase, patch: ProfilePatch): Promise<void> {
  return write(db, () => applyProfilePatch(db, patch));
}

/** Saves the "Log Your Profile" screen. The chosen split starts today. */
export function completeOnboarding(
  db: SQLiteDatabase,
  input: Pick<UserProfile, 'name' | 'startDate' | 'heightCm' | 'weightKg'> & {
    unit: Unit;
    splitId: number;
  },
  today = toDateString(),
): Promise<void> {
  const { unit, splitId, ...profile } = input;
  return write(db, async () => {
    await applyProfilePatch(db, {
      ...profile,
      onboarded: true,
      trackingYear: Number(today.slice(0, 4)),
    });
    await db.runAsync('UPDATE equipment_config SET unit = ? WHERE id = 1', unit);
    await activateSplit(db, splitId, today);
  });
}

/** Puts a muscle in one target list, or in neither. A muscle is never in both. */
export function setMuscleTarget(
  db: SQLiteDatabase,
  muscle: MuscleId,
  target: 'primary' | 'secondary' | 'off',
): Promise<void> {
  return write(db, async () => {
    const profile = await getProfile(db);
    const primaryTargets = profile.primaryTargets.filter((id) => id !== muscle);
    const secondaryTargets = profile.secondaryTargets.filter((id) => id !== muscle);
    if (target === 'primary') primaryTargets.push(muscle);
    if (target === 'secondary') secondaryTargets.push(muscle);
    await applyProfilePatch(db, { primaryTargets, secondaryTargets });
  });
}

/** Sets the day count shown for a year. Only the difference from the real logs is stored. */
export function setYearlyDayCount(db: SQLiteDatabase, year: number, count: number): Promise<void> {
  return write(db, async () => {
    const target = Math.min(daysInYear(year), Math.max(0, Math.round(count)));
    const { yearlyDayOffsets } = await getProfile(db);
    yearlyDayOffsets[year] = target - (await countLoggedDays(db, year));
    await saveDayOffsets(db, yearlyDayOffsets);
  });
}

/** "Restore": goes back to the count from the real logs. */
export function clearYearlyDayOffset(db: SQLiteDatabase, year: number): Promise<void> {
  return write(db, async () => {
    const { yearlyDayOffsets } = await getProfile(db);
    delete yearlyDayOffsets[year];
    await saveDayOffsets(db, yearlyDayOffsets);
  });
}

async function saveDayOffsets(db: SQLiteDatabase, offsets: Record<string, number>): Promise<void> {
  await db.runAsync(
    'UPDATE user_profile SET yearly_day_offsets = ? WHERE id = 1',
    JSON.stringify(offsets),
  );
}

async function countLoggedDays(db: SQLiteDatabase, year: number): Promise<number> {
  const row = await db.getFirstAsync<{ days: number }>(
    'SELECT COUNT(DISTINCT date) AS days FROM workout_logs WHERE date BETWEEN ? AND ?',
    `${year}-01-01`,
    `${year}-12-31`,
  );
  return row?.days ?? 0;
}

/** Erases everything and puts the defaults back. This can't be undone. */
export function resetAppData(db: SQLiteDatabase, today = toDateString()): Promise<void> {
  return write(db, async () => {
    // Children before parents, so foreign keys hold throughout.
    await db.execAsync(`
      DELETE FROM active_draft;
      DELETE FROM pr_records;
      DELETE FROM log_entries;
      DELETE FROM workout_logs;
      DELETE FROM user_profile;
      DELETE FROM splits;
      DELETE FROM exercises;
      DELETE FROM equipment_config;
    `);
    await seedDatabase(db, today);
  });
}

// ---------------------------------------------------------------------------
// Equipment
// ---------------------------------------------------------------------------

export async function getEquipment(db: SQLiteDatabase): Promise<EquipmentConfig> {
  const row = await db.getFirstAsync<{ unit: Unit; dumbbells_kg: string; bench_ticks: string }>(
    'SELECT * FROM equipment_config WHERE id = 1',
  );
  if (!row) throw new Error('The database has not been seeded.');
  return {
    unit: row.unit,
    dumbbellsKg: JSON.parse(row.dumbbells_kg),
    benchTicks: JSON.parse(row.bench_ticks),
  };
}

export function setUnit(db: SQLiteDatabase, unit: Unit): Promise<void> {
  return write(db, async () => {
    await db.runAsync('UPDATE equipment_config SET unit = ? WHERE id = 1', unit);
  });
}

async function saveDumbbells(db: SQLiteDatabase, weightsKg: number[]): Promise<number[]> {
  const sorted = [...weightsKg].sort((a, b) => a - b);
  const unique = sorted.filter((kg, i) => i === 0 || kg - sorted[i - 1] > WEIGHT_EPSILON);
  await db.runAsync(
    'UPDATE equipment_config SET dumbbells_kg = ? WHERE id = 1',
    JSON.stringify(unique),
  );
  return unique;
}

/** Adds a pair and returns the new list, sorted and without duplicates. */
export function addDumbbell(db: SQLiteDatabase, weightKg: number): Promise<number[]> {
  return write(db, async () => {
    const { unit, dumbbellsKg } = await getEquipment(db);
    if (!(weightKg > 0) || fromKg(weightKg, unit) > MAX_WEIGHT[unit]) {
      throw new Error(`Enter a dumbbell weight between 0 and ${MAX_WEIGHT[unit]} ${unit}.`);
    }
    return saveDumbbells(db, [...dumbbellsKg, weightKg]);
  });
}

export function removeDumbbell(db: SQLiteDatabase, weightKg: number): Promise<number[]> {
  return write(db, async () => {
    const { dumbbellsKg } = await getEquipment(db);
    return saveDumbbells(
      db,
      dumbbellsKg.filter((kg) => Math.abs(kg - weightKg) > WEIGHT_EPSILON),
    );
  });
}

/** Ticks are kept in angle order, because the tick number is the position on the bench. */
async function saveBenchTicks(db: SQLiteDatabase, ticks: BenchTick[]): Promise<BenchTick[]> {
  for (const tick of ticks) {
    if (!tick.label) throw new Error('Give the bench angle a label.');
    if (!(tick.degrees >= -15 && tick.degrees <= 90)) {
      throw new Error('Bench angles go from -15° to 90°.');
    }
  }
  const sorted = [...ticks].sort((a, b) => a.degrees - b.degrees);
  await db.runAsync(
    'UPDATE equipment_config SET bench_ticks = ? WHERE id = 1',
    JSON.stringify(sorted),
  );
  return sorted;
}

export function addBenchTick(
  db: SQLiteDatabase,
  input: Omit<BenchTick, 'id'>,
): Promise<BenchTick[]> {
  return write(db, async () => {
    const { benchTicks } = await getEquipment(db);
    return saveBenchTicks(db, [
      ...benchTicks,
      { id: createId('tick'), label: input.label.trim(), degrees: input.degrees },
    ]);
  });
}

export function updateBenchTick(
  db: SQLiteDatabase,
  id: string,
  patch: Partial<Omit<BenchTick, 'id'>>,
): Promise<BenchTick[]> {
  return write(db, async () => {
    const { benchTicks } = await getEquipment(db);
    return saveBenchTicks(
      db,
      benchTicks.map((tick) =>
        tick.id === id
          ? {
              id,
              label: (patch.label ?? tick.label).trim(),
              degrees: patch.degrees ?? tick.degrees,
            }
          : tick,
      ),
    );
  });
}

/** Exercises that started on this tick fall back to having no bench angle. */
export function removeBenchTick(db: SQLiteDatabase, id: string): Promise<BenchTick[]> {
  return write(db, async () => {
    const { benchTicks } = await getEquipment(db);
    await db.runAsync(
      'UPDATE exercises SET default_bench_tick_id = NULL WHERE default_bench_tick_id = ?',
      id,
    );
    return saveBenchTicks(
      db,
      benchTicks.filter((tick) => tick.id !== id),
    );
  });
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// ---------------------------------------------------------------------------
// Exercises
// ---------------------------------------------------------------------------

interface ExerciseRow {
  id: number;
  name: string;
  equipment: Exercise['equipment'];
  tracking: Exercise['tracking'];
  primary_muscles: string;
  secondary_muscles: string;
  is_compound: number;
  dumbbell_count: 0 | 1 | 2;
  default_bench_tick_id: string | null;
  setup: string | null;
  default_weight_kg: number;
  is_custom: number;
}

function toExercise(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    name: row.name,
    equipment: row.equipment,
    tracking: row.tracking,
    primaryMuscles: JSON.parse(row.primary_muscles),
    secondaryMuscles: JSON.parse(row.secondary_muscles),
    isCompound: row.is_compound === 1,
    dumbbellCount: row.dumbbell_count,
    defaultBenchTickId: row.default_bench_tick_id,
    setup: row.setup,
    defaultWeightKg: row.default_weight_kg,
    isCustom: row.is_custom === 1,
  };
}

/** The library: custom exercises first, then by name. Deleted exercises are left out. */
export async function getExercises(db: SQLiteDatabase): Promise<Exercise[]> {
  const rows = await db.getAllAsync<ExerciseRow>(
    'SELECT * FROM exercises WHERE is_archived = 0 ORDER BY is_custom DESC, name',
  );
  return rows.map(toExercise);
}

/** Includes deleted exercises, which past workouts still point to. */
async function getExerciseMap(db: SQLiteDatabase): Promise<Map<number, Exercise>> {
  const rows = await db.getAllAsync<ExerciseRow>('SELECT * FROM exercises');
  return new Map(rows.map((row) => [row.id, toExercise(row)]));
}

async function requireExercise(db: SQLiteDatabase, id: number): Promise<Exercise> {
  const row = await db.getFirstAsync<ExerciseRow>('SELECT * FROM exercises WHERE id = ?', id);
  if (!row) throw new Error('That exercise no longer exists.');
  return toExercise(row);
}

export type ExerciseInput = Pick<Exercise, 'name'> & Partial<Omit<Exercise, 'id' | 'isCustom'>>;

async function exerciseValues(
  db: SQLiteDatabase,
  input: ExerciseInput,
  id: number | null,
): Promise<SQLiteBindValue[]> {
  const name = input.name.trim();
  if (!name) throw new Error('Give the exercise a name.');
  const duplicate = await db.getFirstAsync(
    'SELECT 1 FROM exercises WHERE name = ? AND is_archived = 0 AND id IS NOT ?',
    name,
    id,
  );
  if (duplicate) throw new Error(`"${name}" is already in your library.`);

  const equipment = input.equipment ?? 'dumbbell';
  const isDumbbell = equipment === 'dumbbell';
  return [
    name,
    equipment,
    input.tracking ?? 'reps',
    JSON.stringify(input.primaryMuscles ?? []),
    JSON.stringify(input.secondaryMuscles ?? []),
    input.isCompound ? 1 : 0,
    isDumbbell ? input.dumbbellCount || 2 : 0,
    input.defaultBenchTickId ?? null,
    input.setup ?? null,
    isDumbbell ? (input.defaultWeightKg ?? 15) : 0,
  ];
}

/** Returns the new exercise's id. With no muscles given it counts as full body. */
export function createCustomExercise(db: SQLiteDatabase, input: ExerciseInput): Promise<number> {
  return write(db, async () => {
    const result = await db.runAsync(
      `INSERT INTO exercises (name, equipment, tracking, primary_muscles, secondary_muscles,
         is_compound, dumbbell_count, default_bench_tick_id, setup, default_weight_kg, is_custom)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      await exerciseValues(db, input, null),
    );
    return result.lastInsertRowId;
  });
}

export function updateCustomExercise(
  db: SQLiteDatabase,
  id: number,
  patch: Partial<ExerciseInput>,
): Promise<void> {
  return write(db, async () => {
    const current = await requireExercise(db, id);
    if (!current.isCustom) throw new Error('Built-in exercises can’t be edited.');
    await db.runAsync(
      `UPDATE exercises SET name = ?, equipment = ?, tracking = ?, primary_muscles = ?,
         secondary_muscles = ?, is_compound = ?, dumbbell_count = ?, default_bench_tick_id = ?,
         setup = ?, default_weight_kg = ?
       WHERE id = ?`,
      [...(await exerciseValues(db, { ...current, ...patch }, id)), id],
    );
  });
}

/** Removes a custom exercise from the library and every split. Past workouts keep it. */
export function deleteCustomExercise(db: SQLiteDatabase, id: number): Promise<void> {
  return write(db, async () => {
    const result = await db.runAsync(
      'UPDATE exercises SET is_archived = 1 WHERE id = ? AND is_custom = 1',
      id,
    );
    if (result.changes === 0) throw new Error('Only custom exercises can be deleted.');

    for (const split of await getSplits(db)) {
      if (!split.days.some((day) => day.exercises.some((item) => item.exerciseId === id))) continue;
      const days = split.days.map((day) => ({
        ...day,
        exercises: day.exercises.filter((item) => item.exerciseId !== id),
      }));
      await db.runAsync('UPDATE splits SET days = ? WHERE id = ?', JSON.stringify(days), split.id);
    }
  });
}

// ---------------------------------------------------------------------------
// Splits
// ---------------------------------------------------------------------------

interface SplitRow {
  id: number;
  name: string;
  description: string;
  is_custom: number;
  days: string;
}

function toSplit(row: SplitRow): Split {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    isCustom: row.is_custom === 1,
    days: JSON.parse(row.days),
  };
}

export async function getSplits(db: SQLiteDatabase): Promise<Split[]> {
  const rows = await db.getAllAsync<SplitRow>('SELECT * FROM splits ORDER BY is_custom, id');
  return rows.map(toSplit);
}

export async function getSplit(db: SQLiteDatabase, id: number): Promise<Split | null> {
  const row = await db.getFirstAsync<SplitRow>('SELECT * FROM splits WHERE id = ?', id);
  return row && toSplit(row);
}

export type SplitInput = Pick<Split, 'name'> & Partial<Pick<Split, 'description' | 'days'>>;

/** An empty day for the split editor. */
export function createSplitDay(name: string, isRest = false): SplitDay {
  return { id: createId('day'), name, isRest, exercises: [] };
}

function validateSplit(name: string, days: SplitDay[]): void {
  if (!name.trim()) throw new Error('Give the split a name.');
  if (days.some((day) => !day.name.trim())) throw new Error('Give every day a name.');
  if (!days.some((day) => !day.isRest)) throw new Error('A split needs at least one training day.');
  if (new Set(days.map((day) => day.id)).size !== days.length) {
    throw new Error('Two days in this split share the same id.');
  }
}

async function insertCustomSplit(db: SQLiteDatabase, input: SplitInput): Promise<number> {
  const days = input.days ?? [createSplitDay('Day 1'), createSplitDay('Rest Day', true)];
  validateSplit(input.name, days);
  const result = await db.runAsync(
    'INSERT INTO splits (name, description, is_custom, days) VALUES (?, ?, 1, ?)',
    input.name.trim(),
    input.description?.trim() ?? '',
    JSON.stringify(days),
  );
  return result.lastInsertRowId;
}

/** Returns the new split's id. Without days it gets one training day and one rest day. */
export function createCustomSplit(db: SQLiteDatabase, input: SplitInput): Promise<number> {
  return write(db, () => insertCustomSplit(db, input));
}

/** Copies any split, built-in or custom, into a new custom split and returns its id. */
export function duplicateSplit(db: SQLiteDatabase, id: number, name?: string): Promise<number> {
  return write(db, async () => {
    const source = await getSplit(db, id);
    if (!source) throw new Error('That split no longer exists.');
    return insertCustomSplit(db, {
      name: name ?? `${source.name} Copy`,
      description: source.description,
      days: source.days,
    });
  });
}

/**
 * Works on built-in splits too, so "Edit Split" never forces a copy. New days also drop the open
 * draft of that split, so the Log screen picks them up. Sets already checked off stay in the log.
 */
export function updateSplit(
  db: SQLiteDatabase,
  id: number,
  patch: Partial<SplitInput>,
): Promise<void> {
  return write(db, async () => {
    const current = await getSplit(db, id);
    if (!current) throw new Error('That split no longer exists.');
    const next = { ...current, ...patch };
    validateSplit(next.name, next.days);
    await db.runAsync(
      'UPDATE splits SET name = ?, description = ?, days = ? WHERE id = ?',
      next.name.trim(),
      next.description.trim(),
      JSON.stringify(next.days),
      id,
    );
    if (JSON.stringify(next.days) !== JSON.stringify(current.days)) {
      await db.runAsync(
        "DELETE FROM active_draft WHERE json_extract(payload, '$.splitId') = ?",
        id,
      );
    }
  });
}

/** Deletes a custom split. If it was active, the first built-in split takes over from today. */
export function deleteCustomSplit(
  db: SQLiteDatabase,
  id: number,
  today = toDateString(),
): Promise<void> {
  return write(db, async () => {
    const { activeSplitId } = await getProfile(db);
    const result = await db.runAsync('DELETE FROM splits WHERE id = ? AND is_custom = 1', id);
    if (result.changes === 0) throw new Error('Only custom splits can be deleted.');
    if (activeSplitId === id) {
      const [fallback] = await getSplits(db);
      await activateSplit(db, fallback.id, today);
    }
  });
}

async function activateSplit(db: SQLiteDatabase, id: number, today: string): Promise<void> {
  await db.runAsync(
    `UPDATE user_profile SET active_split_id = ?, split_anchor_date = ?, session_override = NULL
     WHERE id = 1`,
    id,
    today,
  );
  await db.runAsync('DELETE FROM active_draft');
}

/**
 * Makes a split active, with its first day falling on today. The open draft is dropped, because it
 * belongs to the old split. Sets that were checked off stay in the log.
 */
export function setActiveSplit(
  db: SQLiteDatabase,
  id: number,
  today = toDateString(),
): Promise<void> {
  return write(db, () => activateSplit(db, id, today));
}

/** "Switch Today's Session": trains another day of the split today only. Null undoes the swap. */
export function switchTodaysSession(
  db: SQLiteDatabase,
  dayId: string | null,
  today = toDateString(),
): Promise<void> {
  return write(db, async () => {
    await db.runAsync(
      'UPDATE user_profile SET session_override = ? WHERE id = 1',
      dayId && JSON.stringify({ date: today, dayId }),
    );
    await db.runAsync('DELETE FROM active_draft');
  });
}

// ---------------------------------------------------------------------------
// Schedule
// ---------------------------------------------------------------------------

/** The split day that falls on a date. The cycle repeats in both directions from the anchor. */
export function getSplitDay(split: Split, anchorDate: string, date: string): SplitDay {
  const length = split.days.length;
  return split.days[((daysBetween(anchorDate, date) % length) + length) % length];
}

async function getActivePlan(db: SQLiteDatabase) {
  const profile = await getProfile(db);
  const split = profile.activeSplitId === null ? null : await getSplit(db, profile.activeSplitId);
  return { profile, split };
}

export interface ScheduledSession {
  date: string;
  daysUntil: number;
  split: Split;
  day: SplitDay;
  primaryMuscles: MuscleId[];
  secondaryMuscles: MuscleId[];
}

function describeSession(
  split: Split,
  day: SplitDay,
  date: string,
  today: string,
  exercises: Map<number, Exercise>,
): ScheduledSession {
  const planned = day.exercises.flatMap((item) => exercises.get(item.exerciseId) ?? []);
  const primary = new Set(planned.flatMap((exercise) => exercise.primaryMuscles));
  const secondary = new Set(planned.flatMap((exercise) => exercise.secondaryMuscles));
  return {
    date,
    daysUntil: daysBetween(today, date),
    split,
    day,
    primaryMuscles: [...primary],
    secondaryMuscles: [...secondary].filter((muscle) => !primary.has(muscle)),
  };
}

/** Today's session, including a swap made with `switchTodaysSession`. Null if no split is active. */
export async function getTodaysSession(
  db: SQLiteDatabase,
  today = toDateString(),
): Promise<ScheduledSession | null> {
  const { profile, split } = await getActivePlan(db);
  if (!split) return null;
  const override = profile.sessionOverride;
  const swapped =
    override?.date === today ? split.days.find((day) => day.id === override.dayId) : undefined;
  const day = swapped ?? getSplitDay(split, profile.splitAnchorDate, today);
  return describeSession(split, day, today, today, await getExerciseMap(db));
}

/** "When Workouts Hit": the next training days, starting today. Rest days are skipped. */
export async function getUpcomingSessions(
  db: SQLiteDatabase,
  count = 4,
  today = toDateString(),
): Promise<ScheduledSession[]> {
  const { profile, split } = await getActivePlan(db);
  const current = await getTodaysSession(db, today);
  if (!split || !current) return [];

  const exercises = await getExerciseMap(db);
  const sessions = current.day.isRest ? [] : [current];
  // Every split has a training day, so each full cycle adds at least one session.
  for (let offset = 1; sessions.length < count; offset++) {
    const date = addDays(today, offset);
    const day = getSplitDay(split, profile.splitAnchorDate, date);
    if (!day.isRest) sessions.push(describeSession(split, day, date, today, exercises));
  }
  return sessions;
}

// ---------------------------------------------------------------------------
// Session Recovery and the Log screen
// ---------------------------------------------------------------------------

/** How long yesterday's draft stays available, so a session can run past midnight. */
const DRAFT_CARRY_OVER_MS = 4 * 3_600_000;

async function storeDraft(db: SQLiteDatabase, draft: ActiveDraft): Promise<void> {
  await db.runAsync(
    `INSERT INTO active_draft (id, payload, updated_at) VALUES (1, ?, ?)
     ON CONFLICT (id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
    JSON.stringify(draft),
    Date.now(),
  );
}

/** Called every 5 seconds while there are unsaved edits on the Log screen. */
export function saveActiveDraft(db: SQLiteDatabase, draft: ActiveDraft): Promise<void> {
  return write(db, () => storeDraft(db, draft));
}

/** The session in progress, or null if there is none or it belongs to an earlier day. */
export async function getActiveDraft(
  db: SQLiteDatabase,
  today = toDateString(),
): Promise<(ActiveDraft & { savedAt: number }) | null> {
  const row = await db.getFirstAsync<{ payload: string; updated_at: number }>(
    'SELECT payload, updated_at FROM active_draft WHERE id = 1',
  );
  if (!row) return null;
  const draft: ActiveDraft = JSON.parse(row.payload);
  const isCurrent = draft.date === today || Date.now() - row.updated_at < DRAFT_CARRY_OVER_MS;
  return isCurrent ? { ...draft, savedAt: row.updated_at } : null;
}

export function clearActiveDraft(db: SQLiteDatabase): Promise<void> {
  return write(db, async () => {
    await db.runAsync('DELETE FROM active_draft');
  });
}

export interface GhostSet {
  date: string;
  weightKg: number;
  reps: number;
  benchTick: number | null;
  benchDegrees: number | null;
}

/** The sets from the last session before `date` that included this exercise, in order. */
export async function getGhostSets(
  db: SQLiteDatabase,
  exerciseId: number,
  date = toDateString(),
): Promise<GhostSet[]> {
  return db.getAllAsync<GhostSet>(
    `SELECT w.date, e.weight_kg AS weightKg, e.reps, e.bench_tick AS benchTick,
       e.bench_degrees AS benchDegrees
     FROM log_entries e JOIN workout_logs w ON w.id = e.workout_log_id
     WHERE e.exercise_id = ? AND w.id = (
       SELECT w2.id FROM workout_logs w2 JOIN log_entries e2 ON e2.workout_log_id = w2.id
       WHERE e2.exercise_id = ? AND w2.date < ?
       ORDER BY w2.date DESC, w2.id DESC LIMIT 1
     )
     ORDER BY e.set_number, e.id`,
    exerciseId,
    exerciseId,
    date,
  );
}

export type DraftExercise = ActiveDraft['exercises'][number];

/**
 * One exercise ready to train: weights and reps from last time where there are any, otherwise
 * the split's reps and the exercise's default weight. Also used by the Quick-Add chips.
 */
export async function createDraftExercise(
  db: SQLiteDatabase,
  plan: SplitExercise,
  date = toDateString(),
): Promise<DraftExercise> {
  const exercise = await requireExercise(db, plan.exerciseId);
  const ghosts = await getGhostSets(db, plan.exerciseId, date);
  const sets: DraftSet[] = Array.from({ length: plan.sets }, (_, index) => {
    const ghost = ghosts[index] ?? ghosts.at(-1);
    return {
      entryId: null,
      weightKg: ghost?.weightKg ?? exercise.defaultWeightKg,
      reps: ghost?.reps ?? plan.reps,
      locked: false,
    };
  });
  return { exerciseId: exercise.id, benchTickId: exercise.defaultBenchTickId, sets };
}

/** A fresh draft for a scheduled session. It isn't saved until `saveActiveDraft`. */
export async function createDraft(
  db: SQLiteDatabase,
  session: Pick<ScheduledSession, 'date' | 'split' | 'day'>,
): Promise<ActiveDraft> {
  const exercises: DraftExercise[] = [];
  for (const plan of session.day.exercises) {
    exercises.push(await createDraftExercise(db, plan, session.date));
  }
  return {
    date: session.date,
    title: session.day.name,
    splitId: session.split.id,
    startedAt: Date.now(),
    exercises,
  };
}

/**
 * What the Log screen opens with when nothing is being recovered: today's plan, with the sets that
 * were already checked off today under the same title filled in and locked.
 */
export async function createTodaysDraft(
  db: SQLiteDatabase,
  session: Pick<ScheduledSession, 'date' | 'split' | 'day'>,
): Promise<ActiveDraft> {
  const draft = await createDraft(db, session);
  const workouts = await getWorkouts(db, session.date, session.date);
  const logged = workouts.find((workout) => workout.title === draft.title);
  const exercises = [...draft.exercises];
  for (const { exercise, sets } of logged?.exercises ?? []) {
    const done = sets.map(
      ({ id, weightKg, reps }): DraftSet => ({ entryId: id, weightKg, reps, locked: true }),
    );
    const index = exercises.findIndex((item) => item.exerciseId === exercise.id);
    if (index === -1) {
      exercises.push({
        exerciseId: exercise.id,
        benchTickId: exercise.defaultBenchTickId,
        sets: done,
      });
    } else {
      const open = exercises[index].sets.slice(done.length);
      exercises[index] = { ...exercises[index], sets: [...done, ...open] };
    }
  }
  return { ...draft, exercises };
}

/** What the Log tab shows right now: the session in progress, or else today's plan. */
export async function getCurrentDraft(
  db: SQLiteDatabase,
  today = toDateString(),
): Promise<ActiveDraft | null> {
  const saved = await getActiveDraft(db, today);
  if (saved) {
    const { savedAt, ...draft } = saved;
    return draft;
  }
  const session = await getTodaysSession(db, today);
  return session && createTodaysDraft(db, session);
}

export interface SetProgress {
  done: number;
  total: number;
}

export function countSets(exercises: DraftExercise[]): SetProgress {
  const sets = exercises.flatMap((item) => item.sets);
  return { done: sets.filter((set) => set.locked).length, total: sets.length };
}

/** Null stands for full body exercises, which have no primary muscles of their own. */
export function trainsMuscle(exercise: Exercise | undefined, muscle: MuscleId | null): boolean {
  if (!exercise) return false;
  return muscle === null
    ? exercise.primaryMuscles.length === 0
    : exercise.primaryMuscles.includes(muscle);
}

/** Set counts for each primary muscle in a draft, in the order they come up. */
export function getMuscleProgress(
  draft: ActiveDraft,
  exercises: Exercise[],
): (SetProgress & { muscle: MuscleId | null })[] {
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const muscles = new Set<MuscleId | null>();
  for (const { exerciseId } of draft.exercises) {
    const primary = byId.get(exerciseId)?.primaryMuscles;
    if (primary?.length === 0) muscles.add(null);
    primary?.forEach((muscle) => muscles.add(muscle));
  }
  return [...muscles].map((muscle) => ({
    muscle,
    ...countSets(
      draft.exercises.filter((item) => trainsMuscle(byId.get(item.exerciseId), muscle)),
    ),
  }));
}

/** "Repeat This Workout": a draft for today with the same sets as a past workout. */
export async function createDraftFromWorkout(
  db: SQLiteDatabase,
  workoutId: number,
  today = toDateString(),
): Promise<ActiveDraft> {
  const workout = await getWorkout(db, workoutId);
  if (!workout) throw new Error('That workout no longer exists.');
  const { benchTicks } = await getEquipment(db);
  return {
    date: today,
    title: workout.title,
    splitId: workout.splitId,
    startedAt: Date.now(),
    exercises: workout.exercises.map(({ exercise, sets }) => ({
      exerciseId: exercise.id,
      benchTickId:
        benchTicks.find((tick) => tick.degrees === sets[0].benchDegrees)?.id ??
        exercise.defaultBenchTickId,
      sets: sets.map(({ weightKg, reps }) => ({ entryId: null, weightKg, reps, locked: false })),
    })),
  };
}

function replaceSet(
  draft: ActiveDraft,
  exerciseIndex: number,
  setIndex: number,
  patch: Partial<DraftSet>,
): ActiveDraft {
  const exercises = draft.exercises.map((item, i) => {
    if (i !== exerciseIndex) return item;
    return { ...item, sets: item.sets.map((set, j) => (j === setIndex ? { ...set, ...patch } : set)) };
  });
  return { ...draft, exercises };
}

/** Finds or adds the workout a draft logs to, and gives back its id. For use inside `write`. */
async function openWorkout(db: SQLiteDatabase, draft: ActiveDraft, now: number): Promise<number> {
  // Opening the Log tab long before the first set shouldn't count as training time.
  const startedAt = Math.max(draft.startedAt, now - 10 * 60_000);
  // The subquery drops the link if the split was deleted in the meantime.
  await db.runAsync(
    `INSERT INTO workout_logs (date, title, split_id, started_at, ended_at)
     VALUES (?, ?, (SELECT id FROM splits WHERE id = ?), ?, ?)
     ON CONFLICT (date, title) DO UPDATE SET ended_at = MAX(ended_at, excluded.ended_at)`,
    draft.date,
    draft.title,
    draft.splitId,
    startedAt,
    now,
  );
  const workout = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM workout_logs WHERE date = ? AND title = ?',
    draft.date,
    draft.title,
  );
  return workout!.id;
}

/** Logs one set and looks for a PR. For use inside `write`. */
async function logSet(
  db: SQLiteDatabase,
  workoutId: number,
  benchTicks: BenchTick[],
  draft: ActiveDraft,
  exerciseIndex: number,
  setIndex: number,
  now: number,
): Promise<{ entryId: number; pr: PRRecord | null }> {
  const item = draft.exercises[exerciseIndex];
  const set = item.sets[setIndex];
  const reps = Math.round(set.reps);
  if (set.entryId !== null) throw new Error('This set is already logged.');
  if (!(reps > 0)) {
    // The set can be out of sight when many are logged at once, so say which one it is.
    const { name } = await requireExercise(db, item.exerciseId);
    throw new Error(`${name}, set ${setIndex + 1}: enter at least 1 rep.`);
  }

  const tickIndex = benchTicks.findIndex((tick) => tick.id === item.benchTickId);

  const result = await db.runAsync(
    `INSERT INTO log_entries (workout_log_id, exercise_id, set_number, weight_kg, reps,
       bench_tick, bench_degrees, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    workoutId,
    item.exerciseId,
    setIndex + 1,
    set.weightKg,
    reps,
    tickIndex === -1 ? null : tickIndex,
    benchTicks[tickIndex]?.degrees ?? null,
    now,
  );
  const entryId = result.lastInsertRowId;
  return { entryId, pr: await recordPR(db, entryId) };
}

/**
 * Checks off one set: logs it, looks for a PR and saves the draft with the set locked, all or
 * nothing. The caller then puts `entryId` and `locked` on the set in its own state.
 */
export function completeSet(
  db: SQLiteDatabase,
  draft: ActiveDraft,
  exerciseIndex: number,
  setIndex: number,
  now = Date.now(),
): Promise<{ entryId: number; pr: PRRecord | null }> {
  return write(db, async () => {
    const { benchTicks } = await getEquipment(db);
    const workoutId = await openWorkout(db, draft, now);
    const logged = await logSet(db, workoutId, benchTicks, draft, exerciseIndex, setIndex, now);
    const { entryId } = logged;
    await storeDraft(db, replaceSet(draft, exerciseIndex, setIndex, { entryId, locked: true }));
    return logged;
  });
}

/** Which of a draft's exercises to log at once. */
export type ExerciseFilter = (exerciseId: number, exerciseIndex: number) => boolean;

export interface BulkLog {
  /** The draft with the newly logged sets locked. */
  draft: ActiveDraft;
  /** The new rows, which `reopenSets` takes to undo this. */
  entryIds: number[];
  prs: number;
}

/** For use inside `write`. */
async function logOpenSets(
  db: SQLiteDatabase,
  draft: ActiveDraft,
  filter: ExerciseFilter,
): Promise<BulkLog> {
  const now = Date.now();
  const result: BulkLog = { draft, entryIds: [], prs: 0 };
  const isOpen = draft.exercises.some(
    (item, i) => filter(item.exerciseId, i) && item.sets.some((set) => !set.locked),
  );
  if (!isOpen) return result;

  const { benchTicks } = await getEquipment(db);
  const workoutId = await openWorkout(db, draft, now);
  for (const [exerciseIndex, item] of draft.exercises.entries()) {
    if (!filter(item.exerciseId, exerciseIndex)) continue;
    for (const [setIndex, set] of item.sets.entries()) {
      if (set.locked) continue;
      const { entryId, pr } = await logSet(
        db,
        workoutId,
        benchTicks,
        draft,
        exerciseIndex,
        setIndex,
        now,
      );
      result.draft = replaceSet(result.draft, exerciseIndex, setIndex, {
        entryId,
        locked: true,
        reps: Math.round(set.reps),
      });
      result.entryIds.push(entryId);
      if (pr) result.prs++;
    }
  }
  if (result.entryIds.length > 0) await storeDraft(db, result.draft);
  return result;
}

/** Checks off every open set of the chosen exercises, all or nothing. */
export function completeSets(
  db: SQLiteDatabase,
  draft: ActiveDraft,
  filter: ExerciseFilter = () => true,
): Promise<BulkLog> {
  return write(db, () => logOpenSets(db, draft, filter));
}

/** `completeSets` for screens that don't hold the draft themselves, such as Home. */
export function completeTodaysSets(
  db: SQLiteDatabase,
  today = toDateString(),
  filter: ExerciseFilter = () => true,
): Promise<BulkLog | null> {
  return write(db, async () => {
    const draft = await getCurrentDraft(db, today);
    return draft && logOpenSets(db, draft, filter);
  });
}

/**
 * Unlocks a logged set for editing by taking it out of the log, then works out that exercise's
 * PRs again. Checking the set off again logs the new numbers.
 */
export function reopenSet(
  db: SQLiteDatabase,
  draft: ActiveDraft,
  exerciseIndex: number,
  setIndex: number,
): Promise<void> {
  return write(db, async () => {
    const { entryId } = draft.exercises[exerciseIndex].sets[setIndex];
    if (entryId !== null) await unlogEntries(db, [entryId]);
    await storeDraft(
      db,
      replaceSet(draft, exerciseIndex, setIndex, { entryId: null, locked: false }),
    );
  });
}

/** The log rows of the chosen exercises' finished sets, which `reopenSets` takes. */
export function getLoggedIds(draft: ActiveDraft, filter: ExerciseFilter): number[] {
  return draft.exercises
    .filter((item, i) => filter(item.exerciseId, i))
    .flatMap((item) => item.sets.map(({ entryId }) => entryId))
    .filter((entryId) => entryId !== null);
}

/** Undoes `completeSets` and `completeTodaysSets`: the sets go back to being open. */
export function reopenSets(
  db: SQLiteDatabase,
  entryIds: number[],
  today = toDateString(),
): Promise<void> {
  return write(db, async () => {
    const draft = await getCurrentDraft(db, today);
    await unlogEntries(db, entryIds);
    if (draft) await storeDraft(db, reopenInDraft(draft, entryIds));
  });
}

/** The draft with these logged sets open again. */
export function reopenInDraft(draft: ActiveDraft, entryIds: number[]): ActiveDraft {
  return {
    ...draft,
    exercises: draft.exercises.map((item) => {
      const isIn = (set: DraftSet) => set.entryId !== null && entryIds.includes(set.entryId);
      if (!item.sets.some(isIn)) return item;
      return {
        ...item,
        sets: item.sets.map((set) => (isIn(set) ? { ...set, entryId: null, locked: false } : set)),
      };
    }),
  };
}

/** Takes sets out of the log, with their workout if it ends up empty. For use inside `write`. */
async function unlogEntries(db: SQLiteDatabase, entryIds: number[]): Promise<void> {
  const workoutIds = new Set<number>();
  const exerciseIds = new Set<number>();
  for (const entryId of entryIds) {
    const entry = await db.getFirstAsync<{ workoutId: number; exerciseId: number }>(
      `SELECT workout_log_id AS workoutId, exercise_id AS exerciseId
       FROM log_entries WHERE id = ?`,
      entryId,
    );
    if (!entry) continue;
    await db.runAsync('DELETE FROM log_entries WHERE id = ?', entryId);
    workoutIds.add(entry.workoutId);
    exerciseIds.add(entry.exerciseId);
  }
  for (const workoutId of workoutIds) {
    const left = await db.getFirstAsync<{ endedAt: number | null }>(
      'SELECT MAX(completed_at) AS endedAt FROM log_entries WHERE workout_log_id = ?',
      workoutId,
    );
    if (left?.endedAt) {
      await db.runAsync('UPDATE workout_logs SET ended_at = ? WHERE id = ?', left.endedAt, workoutId);
    } else {
      await db.runAsync('DELETE FROM workout_logs WHERE id = ?', workoutId);
    }
  }
  for (const exerciseId of exerciseIds) await rebuildPRs(db, exerciseId);
}

/**
 * Removes a workout and works out the PRs of its exercises again. A draft from the same day is
 * dropped too, because its locked sets no longer exist.
 */
export function deleteWorkout(db: SQLiteDatabase, workoutId: number): Promise<void> {
  return write(db, async () => {
    const rows = await db.getAllAsync<{ exerciseId: number }>(
      'SELECT DISTINCT exercise_id AS exerciseId FROM log_entries WHERE workout_log_id = ?',
      workoutId,
    );
    await db.runAsync(
      `DELETE FROM active_draft
       WHERE json_extract(payload, '$.date') = (SELECT date FROM workout_logs WHERE id = ?)`,
      workoutId,
    );
    await db.runAsync('DELETE FROM workout_logs WHERE id = ?', workoutId);
    for (const { exerciseId } of rows) await rebuildPRs(db, exerciseId);
  });
}

// ---------------------------------------------------------------------------
// PRs
// ---------------------------------------------------------------------------

const SELECT_PRS = `SELECT id, exercise_id AS exerciseId, log_entry_id AS logEntryId, kind,
  weight_kg AS weightKg, reps, improvement, achieved_on AS achievedOn FROM pr_records`;

interface PRCandidate {
  id: number;
  exerciseId: number;
  weightKg: number;
  reps: number;
  date: string;
}

/**
 * A set is a PR if it is the heaviest yet, or has the most reps at a weight used before. The first
 * set of an exercise only sets the baseline. Lighter weights never tried before don't count,
 * because more reps with less weight isn't progress.
 */
function detectPR(
  previous: PRCandidate[],
  set: PRCandidate,
): { kind: PRKind; improvement: number } | null {
  if (previous.length === 0) return null;
  const heaviest = Math.max(...previous.map((other) => other.weightKg));
  if (set.weightKg > heaviest + WEIGHT_EPSILON) {
    return { kind: 'weight', improvement: set.weightKg - heaviest };
  }
  const usedBefore = previous.some((p) => Math.abs(p.weightKg - set.weightKg) <= WEIGHT_EPSILON);
  if (!usedBefore) return null;
  const atLeastAsHeavy = previous.filter((p) => p.weightKg >= set.weightKg - WEIGHT_EPSILON);
  const mostReps = Math.max(...atLeastAsHeavy.map((other) => other.reps));
  return set.reps > mostReps ? { kind: 'reps', improvement: set.reps - mostReps } : null;
}

function getPRCandidates(db: SQLiteDatabase, exerciseId: number): Promise<PRCandidate[]> {
  return db.getAllAsync<PRCandidate>(
    `SELECT e.id, e.exercise_id AS exerciseId, e.weight_kg AS weightKg, e.reps, w.date
     FROM log_entries e JOIN workout_logs w ON w.id = e.workout_log_id
     WHERE e.exercise_id = ? ORDER BY e.completed_at, e.id`,
    exerciseId,
  );
}

async function storePR(
  db: SQLiteDatabase,
  set: PRCandidate,
  { kind, improvement }: { kind: PRKind; improvement: number },
): Promise<PRRecord> {
  const result = await db.runAsync(
    `INSERT INTO pr_records (exercise_id, log_entry_id, kind, weight_kg, reps, improvement,
       achieved_on) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    set.exerciseId,
    set.id,
    kind,
    set.weightKg,
    set.reps,
    improvement,
    set.date,
  );
  await db.runAsync('UPDATE log_entries SET is_pr = 1 WHERE id = ?', set.id);
  return {
    id: result.lastInsertRowId,
    exerciseId: set.exerciseId,
    logEntryId: set.id,
    kind,
    weightKg: set.weightKg,
    reps: set.reps,
    improvement,
    achievedOn: set.date,
  };
}

async function recordPR(db: SQLiteDatabase, logEntryId: number): Promise<PRRecord | null> {
  const existing = await db.getFirstAsync<PRRecord>(
    `${SELECT_PRS} WHERE log_entry_id = ?`,
    logEntryId,
  );
  if (existing) return existing;
  const entry = await db.getFirstAsync<{ exerciseId: number }>(
    'SELECT exercise_id AS exerciseId FROM log_entries WHERE id = ?',
    logEntryId,
  );
  if (!entry) return null;
  const sets = await getPRCandidates(db, entry.exerciseId);
  const index = sets.findIndex((set) => set.id === logEntryId);
  const pr = detectPR(sets.slice(0, index), sets[index]);
  return pr && storePR(db, sets[index], pr);
}

/** Live PR Detection for one logged set. `completeSet` already does this for every set. */
export function checkAndRecordPR(db: SQLiteDatabase, logEntryId: number): Promise<PRRecord | null> {
  return write(db, () => recordPR(db, logEntryId));
}

async function rebuildPRs(db: SQLiteDatabase, exerciseId: number): Promise<void> {
  await db.runAsync('DELETE FROM pr_records WHERE exercise_id = ?', exerciseId);
  await db.runAsync('UPDATE log_entries SET is_pr = 0 WHERE exercise_id = ?', exerciseId);
  const sets = await getPRCandidates(db, exerciseId);
  for (let i = 1; i < sets.length; i++) {
    const pr = detectPR(sets.slice(0, i), sets[i]);
    if (pr) await storePR(db, sets[i], pr);
  }
}

/** The PRs set on one date, keyed by log entry. */
export async function getPRsByEntry(
  db: SQLiteDatabase,
  date: string,
): Promise<Map<number, PRRecord>> {
  const records = await db.getAllAsync<PRRecord>(`${SELECT_PRS} WHERE achieved_on = ?`, date);
  return new Map(records.map((record) => [record.logEntryId, record]));
}

/** Newest first. */
export async function getRecentPRs(
  db: SQLiteDatabase,
  limit = 5,
): Promise<(PRRecord & { exercise: Exercise })[]> {
  const records = await db.getAllAsync<PRRecord>(
    `${SELECT_PRS} ORDER BY achieved_on DESC, log_entry_id DESC LIMIT ?`,
    limit,
  );
  const exercises = await getExerciseMap(db);
  return records.map((record) => ({ ...record, exercise: exercises.get(record.exerciseId)! }));
}

export interface Trophy {
  exercise: Exercise;
  weightKg: number;
  reps: number;
  achievedOn: string;
  estimatedMaxKg: number;
}

/** PR Trophy Shelf: the best set of each exercise, big lifts first, then heaviest. */
export async function getTrophyShelf(db: SQLiteDatabase, limit = 4): Promise<Trophy[]> {
  const best = new Map<number, Trophy>();
  for (const { exercise, weightKg, reps, date } of await loadSets(db)) {
    const current = best.get(exercise.id);
    const gain = current ? weightKg - current.weightKg : Infinity;
    const isBetter =
      gain > WEIGHT_EPSILON || (gain >= -WEIGHT_EPSILON && reps > (current?.reps ?? 0));
    if (!isBetter) continue;
    const estimatedMaxKg = estimateMax(weightKg, reps);
    best.set(exercise.id, { exercise, weightKg, reps, achievedOn: date, estimatedMaxKg });
  }
  return [...best.values()]
    .sort(
      (a, b) =>
        Number(b.exercise.isCompound) - Number(a.exercise.isCompound) ||
        b.weightKg - a.weightKg ||
        b.reps - a.reps,
    )
    .slice(0, limit);
}

/** Epley one-rep max estimate, per dumbbell. */
function estimateMax(weightKg: number, reps: number): number {
  return reps <= 1 ? weightKg : weightKg * (1 + reps / 30);
}

// ---------------------------------------------------------------------------
// Logged sets: every statistic below is built from these
// ---------------------------------------------------------------------------

export interface LoggedSet {
  id: number;
  workoutId: number;
  date: string;
  exercise: Exercise;
  setNumber: number;
  weightKg: number;
  reps: number;
  benchTick: number | null;
  benchDegrees: number | null;
  isPR: boolean;
  completedAt: number;
}

async function loadSets(
  db: SQLiteDatabase,
  from = '0000-01-01',
  to = '9999-12-31',
): Promise<LoggedSet[]> {
  const exercises = await getExerciseMap(db);
  const rows = await db.getAllAsync<
    Omit<LoggedSet, 'exercise' | 'isPR'> & { exerciseId: number; isPR: number }
  >(
    `SELECT e.id, e.workout_log_id AS workoutId, w.date, e.exercise_id AS exerciseId,
       e.set_number AS setNumber, e.weight_kg AS weightKg, e.reps, e.bench_tick AS benchTick,
       e.bench_degrees AS benchDegrees, e.is_pr AS isPR, e.completed_at AS completedAt
     FROM log_entries e JOIN workout_logs w ON w.id = e.workout_log_id
     WHERE w.date BETWEEN ? AND ?
     ORDER BY w.date, w.id, e.completed_at, e.id`,
    from,
    to,
  );
  return rows.map(({ exerciseId, isPR, ...row }) => ({
    ...row,
    exercise: exercises.get(exerciseId)!,
    isPR: isPR === 1,
  }));
}

/** Volume uses the weight of one dumbbell, as shown on the set. Timed holds have none. */
function volumeOf(set: LoggedSet): number {
  return set.exercise.tracking === 'reps' ? set.weightKg * set.reps : 0;
}

/** An exercise with no muscles listed is a full body exercise. */
function primaryMusclesOf(exercise: Exercise): MuscleId[] {
  return exercise.primaryMuscles.length > 0 ? exercise.primaryMuscles : MUSCLE_IDS;
}

export interface Totals {
  daysWorked: number;
  workouts: number;
  sets: number;
  /** Seconds held in timed exercises are not counted as reps. */
  reps: number;
  volumeKg: number;
  prs: number;
}

function sumSets(sets: LoggedSet[]): Totals {
  return {
    daysWorked: new Set(sets.map((set) => set.date)).size,
    workouts: new Set(sets.map((set) => set.workoutId)).size,
    sets: sets.length,
    reps: sets.reduce((sum, set) => sum + (set.exercise.tracking === 'reps' ? set.reps : 0), 0),
    volumeKg: sets.reduce((sum, set) => sum + volumeOf(set), 0),
    prs: sets.filter((set) => set.isPR).length,
  };
}

// ---------------------------------------------------------------------------
// Statistics
// ---------------------------------------------------------------------------

export interface MuscleShare {
  muscle: MuscleId;
  /** Share of all training in percent. Based on sets, so bodyweight exercises count too. */
  percent: number;
}

export interface VolumeSplit {
  primaryKg: number;
  secondaryKg: number;
  primaryPercent: number;
  secondaryPercent: number;
}

export interface YearlyStats extends Totals {
  year: number;
  /** `daysWorked` includes the manual correction. `loggedDays` is the real count. */
  loggedDays: number;
  dayOffset: number;
  daysInYear: number;
  percentOfYear: number;
  /** Workouts compared with the same stretch of the year before. */
  workoutsVsLastYear: number;
  /** Streaks run across years, so they don't depend on `year`. */
  currentStreak: number;
  bestStreak: number;
  /** January to December. */
  months: Totals[];
  muscleSplit: MuscleShare[];
  volumeSplit: VolumeSplit;
}

/** Counts a set as 1 for each primary muscle and 0.5 for each secondary muscle. */
function getMuscleSplit(sets: LoggedSet[]): MuscleShare[] {
  const work = new Map<MuscleId, number>();
  const add = (muscle: MuscleId, amount: number) =>
    work.set(muscle, (work.get(muscle) ?? 0) + amount);
  for (const { exercise } of sets) {
    primaryMusclesOf(exercise).forEach((muscle) => add(muscle, 1));
    exercise.secondaryMuscles.forEach((muscle) => add(muscle, 0.5));
  }
  const total = [...work.values()].reduce((sum, amount) => sum + amount, 0);
  return [...work]
    .map(([muscle, amount]) => ({ muscle, percent: (amount / total) * 100 }))
    .sort((a, b) => b.percent - a.percent);
}

/** Divides each set's volume between its muscles with the same weights, so the two add up. */
function getVolumeSplit(sets: LoggedSet[]): VolumeSplit {
  let primaryKg = 0;
  let secondaryKg = 0;
  for (const set of sets) {
    const primary = primaryMusclesOf(set.exercise).length;
    const secondary = set.exercise.secondaryMuscles.length * 0.5;
    const volume = volumeOf(set);
    primaryKg += (volume * primary) / (primary + secondary);
    secondaryKg += (volume * secondary) / (primary + secondary);
  }
  const total = primaryKg + secondaryKg;
  const primaryPercent = total > 0 ? Math.round((primaryKg / total) * 100) : 0;
  return {
    primaryKg,
    secondaryKg,
    primaryPercent,
    secondaryPercent: total > 0 ? 100 - primaryPercent : 0,
  };
}

/** The most rest days in a row that the split plans, counting across the end of the cycle. */
function longestPlannedRest(split: Split | null): number {
  let longest = 1;
  let run = 0;
  for (const day of split ? [...split.days, ...split.days] : []) {
    run = day.isRest ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  return longest;
}

/**
 * A streak is the number of days from its first workout to its last. Rest days don't break it as
 * long as there are no more of them in a row than the active split plans.
 */
function getStreaks(
  dates: string[],
  allowedRest: number,
  today: string,
): { current: number; best: number } {
  let start = dates[0];
  let length = 0;
  let best = 0;
  dates.forEach((date, i) => {
    if (i > 0 && daysBetween(dates[i - 1], date) > allowedRest + 1) start = date;
    length = daysBetween(start, date) + 1;
    best = Math.max(best, length);
  });
  const last = dates.at(-1);
  const isAlive = last !== undefined && daysBetween(last, today) <= allowedRest + 1;
  return { current: isAlive ? length : 0, best };
}

export async function getYearlyStats(
  db: SQLiteDatabase,
  year: number,
  today = toDateString(),
): Promise<YearlyStats> {
  const { profile, split } = await getActivePlan(db);
  const sets = await loadSets(db, `${year}-01-01`, `${year}-12-31`);
  const totals = sumSets(sets);

  const isCurrentYear = year === Number(today.slice(0, 4));
  // Dates compare as text, so 29 February is fine in a year that doesn't have one.
  const previous = await db.getFirstAsync<{ workouts: number }>(
    'SELECT COUNT(*) AS workouts FROM workout_logs WHERE date BETWEEN ? AND ?',
    `${year - 1}-01-01`,
    `${year - 1}${isCurrentYear ? today.slice(4) : '-12-31'}`,
  );
  const dates = await db.getAllAsync<{ date: string }>(
    'SELECT DISTINCT date FROM workout_logs WHERE date <= ? ORDER BY date',
    today,
  );
  const streaks = getStreaks(
    dates.map((row) => row.date),
    longestPlannedRest(split),
    today,
  );

  const yearLength = daysInYear(year);
  const dayOffset = profile.yearlyDayOffsets[year] ?? 0;
  const daysWorked = Math.min(yearLength, Math.max(0, totals.daysWorked + dayOffset));
  return {
    ...totals,
    year,
    daysWorked,
    loggedDays: totals.daysWorked,
    dayOffset,
    daysInYear: yearLength,
    percentOfYear: (daysWorked / yearLength) * 100,
    workoutsVsLastYear: totals.workouts - (previous?.workouts ?? 0),
    currentStreak: streaks.current,
    bestStreak: streaks.best,
    months: Array.from({ length: 12 }, (_, month) =>
      sumSets(sets.filter((set) => Number(set.date.slice(5, 7)) === month + 1)),
    ),
    muscleSplit: getMuscleSplit(sets),
    volumeSplit: getVolumeSplit(sets),
  };
}

export interface WeekSummary {
  days: {
    date: string;
    isWorked: boolean;
    isRest: boolean;
    isToday: boolean;
    volumeKg: number;
  }[];
  workedDays: number;
  plannedDays: number;
  volumeKg: number;
  /** Compared with last week up to the same weekday. Null if nothing was lifted then. */
  volumeChangePercent: number | null;
}

/** The Monday to Sunday strip and the Weekly Volume card. */
export async function getWeekSummary(
  db: SQLiteDatabase,
  today = toDateString(),
): Promise<WeekSummary> {
  const { profile, split } = await getActivePlan(db);
  const monday = startOfWeek(today);
  const sets = await loadSets(db, monday, addDays(monday, 6));
  const { volumeKg } = sumSets(sets);
  const lastWeek = sumSets(await loadSets(db, addDays(monday, -7), addDays(today, -7)));
  const worked = new Set(sets.map((set) => set.date));
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    return {
      date,
      isWorked: worked.has(date),
      isRest: split ? getSplitDay(split, profile.splitAnchorDate, date).isRest : false,
      isToday: date === today,
      volumeKg: sumSets(sets.filter((set) => set.date === date)).volumeKg,
    };
  });
  return {
    days,
    workedDays: worked.size,
    plannedDays: split ? days.filter((day) => !day.isRest).length : 0,
    volumeKg,
    volumeChangePercent:
      lastWeek.volumeKg > 0 ? (volumeKg / lastWeek.volumeKg - 1) * 100 : null,
  };
}

// ---------------------------------------------------------------------------
// Muscle tab
// ---------------------------------------------------------------------------

export interface MuscleStatus {
  muscle: MuscleId;
  /** Trained as a primary muscle today, or since Monday. These drive the diagram colors. */
  workedToday: boolean;
  workedThisWeek: boolean;
  lastTrained: string | null;
  /** This week's volume from exercises where this is a primary or a secondary muscle. */
  primaryVolumeKg: number;
  secondaryVolumeKg: number;
  weeklySets: number;
  /** An estimate from 0 to 100. See `getRecovery`. */
  recoveryPercent: number;
  /** The last 7 days, oldest first and ending now. */
  recoveryTrend: number[];
  /** Exercises that hit this muscle in the last 7 days. */
  recentExercises: { name: string; benchTick: number | null }[];
}

/**
 * A rough recovery guide, not a measurement: every set takes off 10 points (5 as a secondary
 * muscle) and half of the remaining fatigue is gone after each 24 hours.
 */
function getRecovery(work: { at: number; load: number }[], time: number): number {
  const fatigue = work
    .filter(({ at }) => at <= time)
    .reduce((sum, { at, load }) => sum + load * 10 * 0.5 ** ((time - at) / DAY_MS), 0);
  return Math.round(Math.max(0, 100 - fatigue));
}

export async function getMuscleStatuses(
  db: SQLiteDatabase,
  now = new Date(),
): Promise<MuscleStatus[]> {
  const today = toDateString(now);
  const monday = startOfWeek(today);
  const weekAgo = addDays(today, -6);
  const recent = await loadSets(db, addDays(today, -20), today);

  const exercises = await getExerciseMap(db);
  const lastDates = await db.getAllAsync<{ exerciseId: number; date: string }>(
    `SELECT e.exercise_id AS exerciseId, MAX(w.date) AS date
     FROM log_entries e JOIN workout_logs w ON w.id = e.workout_log_id GROUP BY e.exercise_id`,
  );
  const lastTrained = new Map<MuscleId, string>();
  for (const { exerciseId, date } of lastDates) {
    for (const muscle of primaryMusclesOf(exercises.get(exerciseId)!)) {
      if (date > (lastTrained.get(muscle) ?? '')) lastTrained.set(muscle, date);
    }
  }

  // Midnight at the end of each of the last 6 days, then right now.
  const trendTimes = Array.from({ length: 7 }, (_, i) =>
    i === 6 ? now.getTime() : parseDate(addDays(today, i - 6)).getTime() + DAY_MS / 2,
  );

  return MUSCLE_IDS.map((muscle) => {
    const primary = recent.filter((set) => primaryMusclesOf(set.exercise).includes(muscle));
    const secondary = recent.filter((set) => set.exercise.secondaryMuscles.includes(muscle));
    const primaryThisWeek = primary.filter((set) => set.date >= monday);
    const secondaryThisWeek = secondary.filter((set) => set.date >= monday);
    const work = [
      ...primary.map((set) => ({ at: set.completedAt, load: 1 })),
      ...secondary.map((set) => ({ at: set.completedAt, load: 0.5 })),
    ];
    const recoveryTrend = trendTimes.map((time) => getRecovery(work, time));
    const recentExercises = new Map(
      [...primary, ...secondary]
        .filter((set) => set.date >= weekAgo)
        .map(({ exercise, benchTick }) => [exercise.id, { name: exercise.name, benchTick }]),
    );
    return {
      muscle,
      workedToday: primary.some((set) => set.date === today),
      workedThisWeek: primaryThisWeek.length > 0,
      lastTrained: lastTrained.get(muscle) ?? null,
      primaryVolumeKg: sumSets(primaryThisWeek).volumeKg,
      secondaryVolumeKg: sumSets(secondaryThisWeek).volumeKg,
      weeklySets: primaryThisWeek.length,
      recoveryPercent: recoveryTrend[6],
      recoveryTrend,
      recentExercises: [...recentExercises.values()],
    };
  });
}

/** The muscles behind a region of the diagram. Front and rear delts only count on their own side. */
export function getMusclesForSlug(slug: Slug, side: 'front' | 'back'): MuscleId[] {
  const hidden: MuscleId = side === 'front' ? 'rear_delts' : 'front_delts';
  return MUSCLE_IDS.filter((muscle) => MUSCLES[muscle].slug === slug && muscle !== hidden);
}

export interface DiagramRegion {
  slug: Slug;
  status: 'today' | 'week';
}

/** Which regions to color on one side of the diagram. Today wins over earlier this week. */
export function getDiagramRegions(
  statuses: MuscleStatus[],
  side: 'front' | 'back',
): DiagramRegion[] {
  const slugs = [...new Set(MUSCLE_IDS.map((muscle): Slug => MUSCLES[muscle].slug))];
  return slugs.flatMap((slug): DiagramRegion[] => {
    const muscles = getMusclesForSlug(slug, side);
    const matches = statuses.filter((status) => muscles.includes(status.muscle));
    if (matches.some((status) => status.workedToday)) return [{ slug, status: 'today' }];
    if (matches.some((status) => status.workedThisWeek)) return [{ slug, status: 'week' }];
    return [];
  });
}

// ---------------------------------------------------------------------------
// History tab
// ---------------------------------------------------------------------------

export interface WorkoutDetail {
  id: number;
  date: string;
  title: string;
  splitId: number | null;
  durationMinutes: number;
  totals: Totals;
  muscles: MuscleId[];
  exercises: { exercise: Exercise; sets: LoggedSet[] }[];
}

/** All workouts in a date range, oldest first. Pass the same date twice for a single day. */
export async function getWorkouts(
  db: SQLiteDatabase,
  from: string,
  to: string,
): Promise<WorkoutDetail[]> {
  const rows = await db.getAllAsync<{
    id: number;
    date: string;
    title: string;
    splitId: number | null;
    startedAt: number;
    endedAt: number;
  }>(
    `SELECT id, date, title, split_id AS splitId, started_at AS startedAt, ended_at AS endedAt
     FROM workout_logs WHERE date BETWEEN ? AND ? ORDER BY date, id`,
    from,
    to,
  );
  const setsByWorkout = new Map<number, LoggedSet[]>(rows.map((row) => [row.id, []]));
  for (const set of await loadSets(db, from, to)) setsByWorkout.get(set.workoutId)?.push(set);

  return rows.map(({ startedAt, endedAt, ...row }) => {
    const own = setsByWorkout.get(row.id)!;
    const byExercise = new Map<number, { exercise: Exercise; sets: LoggedSet[] }>();
    for (const set of own) {
      const group = byExercise.get(set.exercise.id) ?? { exercise: set.exercise, sets: [] };
      group.sets.push(set);
      byExercise.set(set.exercise.id, group);
    }
    // Sets can be checked off in any order, so put them back in the order of the Log screen.
    for (const { sets } of byExercise.values()) {
      sets.sort((a, b) => a.setNumber - b.setNumber || a.id - b.id);
    }
    return {
      ...row,
      durationMinutes: Math.max(1, Math.round((endedAt - startedAt) / 60_000)),
      totals: sumSets(own),
      muscles: [...new Set(own.flatMap((set) => primaryMusclesOf(set.exercise)))],
      exercises: [...byExercise.values()],
    };
  });
}

export async function getWorkout(db: SQLiteDatabase, id: number): Promise<WorkoutDetail | null> {
  const row = await db.getFirstAsync<{ date: string }>(
    'SELECT date FROM workout_logs WHERE id = ?',
    id,
  );
  if (!row) return null;
  const workouts = await getWorkouts(db, row.date, row.date);
  return workouts.find((workout) => workout.id === id) ?? null;
}

export interface CalendarDay extends Totals {
  date: string;
  /** `missed` days were planned but not trained. `open` is today, not trained yet. */
  status: 'worked' | 'rest' | 'missed' | 'open' | 'upcoming' | 'before-start';
}

/** One entry per day for the heatmap. Days without a workout are read from the active split. */
export async function getCalendar(
  db: SQLiteDatabase,
  from: string,
  to: string,
  today = toDateString(),
): Promise<CalendarDay[]> {
  const { profile, split } = await getActivePlan(db);
  const setsByDate = new Map<string, LoggedSet[]>();
  for (const set of await loadSets(db, from, to)) {
    const list = setsByDate.get(set.date);
    if (list) list.push(set);
    else setsByDate.set(set.date, [set]);
  }

  const getStatus = (date: string): CalendarDay['status'] => {
    if (setsByDate.has(date)) return 'worked';
    if (date < profile.startDate) return 'before-start';
    if (!split || getSplitDay(split, profile.splitAnchorDate, date).isRest) return 'rest';
    if (date === today) return 'open';
    return date > today ? 'upcoming' : 'missed';
  };
  return Array.from({ length: daysBetween(from, to) + 1 }, (_, i) => {
    const date = addDays(from, i);
    return { ...sumSets(setsByDate.get(date) ?? []), date, status: getStatus(date) };
  });
}

export type Period = 'day' | 'month' | 'year';

export function getPeriodRange(period: Period, date: string): { from: string; to: string } {
  if (period === 'day') return { from: date, to: date };
  const year = date.slice(0, 4);
  if (period === 'year') return { from: `${year}-01-01`, to: `${year}-12-31` };
  const from = `${date.slice(0, 7)}-01`;
  const nextMonth = addDays(from, 31).slice(0, 7);
  return { from, to: addDays(`${nextMonth}-01`, -1) };
}

export interface PeriodStats extends Totals {
  /** Days trained out of the days planned so far, capped at 100. Null if none were planned. */
  consistencyPercent: number | null;
}

/** The numbers behind the Day / Month / Year switch. */
export async function getPeriodStats(
  db: SQLiteDatabase,
  period: Period,
  date: string,
  today = toDateString(),
): Promise<PeriodStats> {
  const { from, to } = getPeriodRange(period, date);
  const { profile, split } = await getActivePlan(db);
  const totals = sumSets(await loadSets(db, from, to));

  const firstDay = from > profile.startDate ? from : profile.startDate;
  const lastDay = to < today ? to : today;
  let planned = 0;
  for (let day = firstDay; split && day <= lastDay; day = addDays(day, 1)) {
    if (!getSplitDay(split, profile.splitAnchorDate, day).isRest) planned++;
  }
  return {
    ...totals,
    consistencyPercent:
      planned > 0 ? Math.min(100, Math.round((totals.daysWorked / planned) * 100)) : null,
  };
}

// ---------------------------------------------------------------------------
// Real Analytics
// ---------------------------------------------------------------------------

export interface StrengthAnalytics {
  /** Median estimated max of the compound dumbbell lifts, divided by body weight. */
  strengthRatio: number | null;
  /** Change in that ratio compared with 30 days ago. */
  strengthRatioChange: number | null;
  /** Change in estimated max: the last 7 days against the 28 days before. */
  trendPercent: number | null;
  /** Based on how many exercises the trend covers. */
  trendConfidence: 'low' | 'medium' | 'high' | null;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** The best estimated max of each weighted exercise, counting both dumbbells where two are used. */
function bestMaxes(sets: LoggedSet[]): Map<number, number> {
  const best = new Map<number, number>();
  for (const { exercise, weightKg, reps } of sets) {
    if (exercise.equipment !== 'dumbbell' || exercise.tracking !== 'reps') continue;
    const max = estimateMax(weightKg, reps) * exercise.dumbbellCount;
    if (max > (best.get(exercise.id) ?? 0)) best.set(exercise.id, max);
  }
  return best;
}

/** The ratio uses each lift's best set from the last 90 days. */
export async function getStrengthAnalytics(
  db: SQLiteDatabase,
  today = toDateString(),
): Promise<StrengthAnalytics> {
  const { weightKg } = await getProfile(db);
  const sets = await loadSets(db, addDays(today, -119), today);
  /** Sets from a window of days, counted back from today. Today is day 0. */
  const window = (oldest: number, newest: number) =>
    sets.filter((set) => set.date >= addDays(today, -oldest) && set.date <= addDays(today, -newest));

  const ratioOf = (windowSets: LoggedSet[]): number | null => {
    const compound = windowSets.filter((set) => set.exercise.isCompound);
    const max = median([...bestMaxes(compound).values()]);
    return max !== null && weightKg ? max / weightKg : null;
  };
  const strengthRatio = ratioOf(window(89, 0));
  const earlierRatio = ratioOf(window(119, 30));

  const before = bestMaxes(window(34, 7));
  const changes = [...bestMaxes(window(6, 0))].flatMap(([id, max]) => {
    const previous = before.get(id);
    return previous ? [(max / previous - 1) * 100] : [];
  });
  const count = changes.length;
  return {
    strengthRatio,
    strengthRatioChange:
      strengthRatio !== null && earlierRatio !== null ? strengthRatio - earlierRatio : null,
    trendPercent: count > 0 ? changes.reduce((sum, change) => sum + change, 0) / count : null,
    trendConfidence: count === 0 ? null : count >= 6 ? 'high' : count >= 3 ? 'medium' : 'low',
  };
}

// ---------------------------------------------------------------------------
// AI Coaching Export
// ---------------------------------------------------------------------------

/** "4×10 @ 25 kg", with a new part whenever the weight or reps change. */
export function summarizeSets(
  exercise: Pick<Exercise, 'tracking'>,
  sets: { weightKg: number; reps: number }[],
  unit: Unit,
): string {
  const groups: { count: number; reps: number; weightKg: number }[] = [];
  for (const { weightKg, reps } of sets) {
    const last = groups.at(-1);
    if (last && last.reps === reps && last.weightKg === weightKg) last.count++;
    else groups.push({ count: 1, reps, weightKg });
  }
  const suffix = exercise.tracking === 'seconds' ? 's' : '';
  return groups
    .map(({ count, reps, weightKg }) => {
      const load = weightKg > 0 ? ` @ ${formatWeight(weightKg, unit)}` : '';
      return `${count}×${reps}${suffix}${load}`;
    })
    .join(', ');
}

export interface AIExport {
  /** One line for the preview card. */
  summary: string;
  json: string;
  /** Instructions plus the JSON, ready for the clipboard. */
  prompt: string;
}

/** Builds the coaching prompt from the last 28 days. The user's name is left out on purpose. */
export async function exportAIPrompt(db: SQLiteDatabase, now = new Date()): Promise<AIExport> {
  const today = toDateString(now);
  const { profile, split } = await getActivePlan(db);
  const { unit, dumbbellsKg, benchTicks } = await getEquipment(db);
  const stats = await getYearlyStats(db, Number(today.slice(0, 4)), today);
  const strength = await getStrengthAnalytics(db, today);
  const statuses = await getMuscleStatuses(db, now);
  const workouts = await getWorkouts(db, addDays(today, -27), today);
  const trophies = await getTrophyShelf(db, 10);
  const exercises = await getExerciseMap(db);
  // Once today's session has been logged, the advice should be for the one after it.
  const upcoming = await getUpcomingSessions(db, 2, today);
  const next = upcoming.find(
    ({ date, day }) => !workouts.some((log) => log.date === date && log.title === day.name),
  );
  const round = (value: number) => Math.round(value * 100) / 100;
  const label = (muscle: MuscleId) => MUSCLES[muscle].label;

  const data = {
    exportedOn: today,
    unit,
    weightsArePerDumbbell: true,
    athlete: {
      trainingSince: profile.startDate,
      heightCm: profile.heightCm,
      bodyWeight: profile.weightKg && fromKg(profile.weightKg, unit),
      primaryTargets: profile.primaryTargets.map(label),
      secondaryTargets: profile.secondaryTargets.map(label),
    },
    equipment: {
      dumbbellPairs: dumbbellsKg.map((kg) => fromKg(kg, unit)),
      benchAngles: benchTicks.map((tick, i) => `Tick ${i}: ${tick.label} ${tick.degrees}°`),
    },
    thisYear: {
      daysWorked: stats.daysWorked,
      workouts: stats.workouts,
      sets: stats.sets,
      reps: stats.reps,
      volume: fromKg(stats.volumeKg, unit),
      currentStreakDays: stats.currentStreak,
      bestStreakDays: stats.bestStreak,
      muscleSplitPercent: Object.fromEntries(
        stats.muscleSplit.map(({ muscle, percent }) => [label(muscle), round(percent)]),
      ),
    },
    strength: {
      compoundMedianToBodyWeight: strength.strengthRatio && round(strength.strengthRatio),
      sevenDayTrendPercent: strength.trendPercent && round(strength.trendPercent),
    },
    recoveryEstimatePercent: Object.fromEntries(
      statuses.map(({ muscle, recoveryPercent }) => [label(muscle), recoveryPercent]),
    ),
    bestSets: trophies.map(({ exercise, weightKg, reps, achievedOn }) => ({
      exercise: exercise.name,
      set: summarizeSets(exercise, [{ weightKg, reps }], unit),
      date: achievedOn,
    })),
    split: split && { name: split.name, cycle: split.days.map((day) => day.name) },
    nextSession: next && {
      name: next.day.name,
      date: next.date,
      plan: next.day.exercises.flatMap(({ exerciseId, sets, reps }) => {
        const exercise = exercises.get(exerciseId);
        if (!exercise) return [];
        return `${exercise.name} ${sets}×${reps}${exercise.tracking === 'seconds' ? 's' : ''}`;
      }),
    },
    last28Days: workouts.map((workout) => ({
      date: workout.date,
      session: workout.title,
      minutes: workout.durationMinutes,
      exercises: workout.exercises.map(({ exercise, sets }) => ({
        name: exercise.name,
        sets: summarizeSets(exercise, sets, unit),
        benchDegrees: sets[0].benchDegrees ?? undefined,
        pr: sets.some((set) => set.isPR) || undefined,
      })),
    })),
  };

  const volume =
    unit === 'kg' && stats.volumeKg >= 1000
      ? `${Math.round(stats.volumeKg / 100) / 10}t`
      : formatWeight(stats.volumeKg, unit);
  const ratio =
    strength.strengthRatio === null ? '' : `, ${strength.strengthRatio.toFixed(2)}× BW median`;
  const request = next
    ? `Recommend next progression for ${next.day.name}.`
    : 'Recommend my next progression.';
  const summary = `Analyze ${stats.workouts} Copper Blue sessions (${volume} total${ratio}). ${request}`;

  const json = JSON.stringify(data, null, 2);
  const prompt = `You are my strength coach. I train at home with dumbbells, an adjustable bench and my body weight.

${summary}

Please give me:
1. Weight, reps and bench angle for every exercise in my next session. Only use dumbbells I own.
2. Any muscle that is undertrained, overworked or not recovered, judged against my targets.
3. One change to my split or volume for the next 4 weeks, and why.

Base everything on the data below and say so when there is too little of it.

\`\`\`json
${json}
\`\`\``;

  return { summary, json, prompt };
}
