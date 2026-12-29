import type { SQLiteDatabase } from 'expo-sqlite';

import {
  DEFAULT_CATEGORY_ORDERS,
  DEFAULT_TAB_ORDER,
  DEFAULT_THEME,
  migrateDatabase,
  type BenchTick,
  type Exercise,
  type MuscleId,
  type SplitDay,
} from './schema';

export const DEFAULT_DUMBBELLS_KG = [
  2, 3, 4, 5, 6, 7.5, 8, 10, 12, 12.5, 14, 15, 16, 17.5, 18, 20, 22, 22.5, 24, 25, 27.5, 30, 32.5,
  35, 37.5, 40, 45, 50,
];

export const DEFAULT_BENCH_TICKS: BenchTick[] = [
  { id: 'flat', label: 'Flat', degrees: 0 },
  { id: 'low-incline', label: 'Low Incline', degrees: 15 },
  { id: 'incline', label: 'Incline', degrees: 30 },
  { id: 'high-incline', label: 'High Incline', degrees: 45 },
  { id: 'upright', label: 'Upright', degrees: 85 },
];

export const DEFAULT_PRIMARY_TARGETS: MuscleId[] = ['chest', 'lats'];
export const DEFAULT_SECONDARY_TARGETS: MuscleId[] = ['front_delts', 'upper_back'];

type SeedExercise = Pick<Exercise, 'name' | 'primaryMuscles' | 'secondaryMuscles'> &
  Partial<Omit<Exercise, 'id' | 'isCustom'>>;

/** Fields left out fall back to a two-dumbbell isolation exercise counted in reps. */
const EXERCISES: SeedExercise[] = [
  // Chest
  { name: 'Flat DB Press', primaryMuscles: ['chest'], secondaryMuscles: ['front_delts', 'triceps'], isCompound: true, defaultBenchTickId: 'flat', defaultWeightKg: 20 },
  { name: 'Incline DB Press', primaryMuscles: ['chest', 'front_delts'], secondaryMuscles: ['triceps'], isCompound: true, defaultBenchTickId: 'incline', defaultWeightKg: 17.5 },
  { name: 'Flat DB Fly', primaryMuscles: ['chest'], secondaryMuscles: ['front_delts'], defaultBenchTickId: 'flat', defaultWeightKg: 10 },
  { name: 'Incline DB Fly', primaryMuscles: ['chest'], secondaryMuscles: ['front_delts'], defaultBenchTickId: 'low-incline', defaultWeightKg: 10 },
  { name: 'Push-Up', equipment: 'bodyweight', primaryMuscles: ['chest'], secondaryMuscles: ['front_delts', 'triceps', 'abs'], isCompound: true, setup: 'Bodyweight' },
  { name: 'Dip', equipment: 'bodyweight', primaryMuscles: ['chest', 'triceps'], secondaryMuscles: ['front_delts'], isCompound: true, setup: 'Bodyweight' },

  // Back
  { name: 'Chest-Supported Row', primaryMuscles: ['lats', 'upper_back'], secondaryMuscles: ['rear_delts', 'biceps'], isCompound: true, defaultBenchTickId: 'incline', defaultWeightKg: 17.5 },
  { name: 'Single-Arm DB Row', primaryMuscles: ['lats'], secondaryMuscles: ['upper_back', 'biceps'], isCompound: true, dumbbellCount: 1, defaultBenchTickId: 'flat', defaultWeightKg: 22.5 },
  { name: 'Bent-Over DB Row', primaryMuscles: ['upper_back', 'lats'], secondaryMuscles: ['biceps', 'lower_back'], isCompound: true, setup: 'Standing', defaultWeightKg: 17.5 },
  { name: 'DB Pullover', primaryMuscles: ['lats'], secondaryMuscles: ['chest', 'triceps'], dumbbellCount: 1, defaultBenchTickId: 'flat', defaultWeightKg: 15 },
  { name: 'Pull-Up', equipment: 'bodyweight', primaryMuscles: ['lats'], secondaryMuscles: ['upper_back', 'biceps', 'forearms'], isCompound: true, setup: 'Bodyweight' },
  { name: 'Chin-Up', equipment: 'bodyweight', primaryMuscles: ['lats', 'biceps'], secondaryMuscles: ['upper_back'], isCompound: true, setup: 'Bodyweight' },
  { name: 'Heavy DB Shrug', primaryMuscles: ['traps'], secondaryMuscles: ['forearms'], setup: 'Standing', defaultWeightKg: 25 },
  { name: 'Superman Hold', equipment: 'bodyweight', tracking: 'seconds', primaryMuscles: ['lower_back'], secondaryMuscles: ['glutes'], setup: 'Floor' },

  // Shoulders
  { name: 'Seated DB Shoulder Press', primaryMuscles: ['front_delts'], secondaryMuscles: ['side_delts', 'triceps'], isCompound: true, defaultBenchTickId: 'upright', defaultWeightKg: 15 },
  { name: 'Arnold Press', primaryMuscles: ['front_delts', 'side_delts'], secondaryMuscles: ['triceps'], isCompound: true, defaultBenchTickId: 'upright', defaultWeightKg: 12.5 },
  { name: 'DB Lateral Raise', primaryMuscles: ['side_delts'], secondaryMuscles: ['traps'], setup: 'Standing', defaultWeightKg: 7.5 },
  { name: 'DB Front Raise', primaryMuscles: ['front_delts'], secondaryMuscles: ['side_delts'], setup: 'Standing', defaultWeightKg: 7.5 },
  { name: 'Rear Delt Fly', primaryMuscles: ['rear_delts'], secondaryMuscles: ['upper_back'], defaultBenchTickId: 'incline', defaultWeightKg: 7.5 },
  { name: 'Pike Push-Up', equipment: 'bodyweight', primaryMuscles: ['front_delts'], secondaryMuscles: ['triceps', 'side_delts'], isCompound: true, setup: 'Bodyweight' },

  // Arms
  { name: 'DB Biceps Curl', primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'], setup: 'Standing', defaultWeightKg: 10 },
  { name: 'Incline DB Curl', primaryMuscles: ['biceps'], secondaryMuscles: ['forearms'], defaultBenchTickId: 'high-incline', defaultWeightKg: 10 },
  { name: 'Hammer Curl', primaryMuscles: ['biceps', 'forearms'], secondaryMuscles: [], setup: 'Standing', defaultWeightKg: 12.5 },
  { name: 'Overhead DB Extension', primaryMuscles: ['triceps'], secondaryMuscles: [], dumbbellCount: 1, defaultBenchTickId: 'upright', defaultWeightKg: 15 },
  { name: 'DB Skull Crusher', primaryMuscles: ['triceps'], secondaryMuscles: [], defaultBenchTickId: 'flat', defaultWeightKg: 10 },
  { name: 'DB Triceps Kickback', primaryMuscles: ['triceps'], secondaryMuscles: ['rear_delts'], setup: 'Standing', defaultWeightKg: 6 },
  { name: 'DB Wrist Curl', primaryMuscles: ['forearms'], secondaryMuscles: [], setup: 'Seated', defaultWeightKg: 10 },

  // Legs
  { name: 'Goblet Squat', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['abs'], isCompound: true, dumbbellCount: 1, setup: 'Standing', defaultWeightKg: 22.5 },
  { name: 'DB Front Squat', primaryMuscles: ['quads'], secondaryMuscles: ['glutes', 'abs'], isCompound: true, setup: 'Standing', defaultWeightKg: 17.5 },
  { name: 'Bulgarian Split Squat', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings'], isCompound: true, setup: 'Flat Bench', defaultWeightKg: 12.5 },
  { name: 'DB Walking Lunge', primaryMuscles: ['quads', 'glutes'], secondaryMuscles: ['hamstrings', 'calves'], isCompound: true, setup: 'Standing', defaultWeightKg: 12.5 },
  { name: 'DB Romanian Deadlift', primaryMuscles: ['hamstrings', 'glutes'], secondaryMuscles: ['lower_back', 'forearms'], isCompound: true, setup: 'Standing', defaultWeightKg: 22.5 },
  { name: 'DB Hip Thrust', primaryMuscles: ['glutes'], secondaryMuscles: ['hamstrings'], isCompound: true, dumbbellCount: 1, setup: 'Flat Bench', defaultWeightKg: 30 },
  { name: 'DB Leg Curl', primaryMuscles: ['hamstrings'], secondaryMuscles: ['calves'], dumbbellCount: 1, setup: 'Flat Bench', defaultWeightKg: 10 },
  { name: 'Standing Calf Raise', primaryMuscles: ['calves'], secondaryMuscles: [], setup: 'Step Block', defaultWeightKg: 20 },

  // Core
  { name: 'Plank', equipment: 'bodyweight', tracking: 'seconds', primaryMuscles: ['abs'], secondaryMuscles: ['obliques', 'lower_back'], setup: 'Floor' },
  { name: 'Side Plank', equipment: 'bodyweight', tracking: 'seconds', primaryMuscles: ['obliques'], secondaryMuscles: ['abs'], setup: 'Floor' },
  { name: 'Lying Leg Raise', equipment: 'bodyweight', primaryMuscles: ['abs'], secondaryMuscles: ['obliques'], setup: 'Floor' },
  { name: 'DB Russian Twist', primaryMuscles: ['obliques'], secondaryMuscles: ['abs'], dumbbellCount: 1, setup: 'Floor', defaultWeightKg: 8 },
];

type SeedDay = { name: string; exercises: [name: string, sets: number, reps: number][] };
const REST: SeedDay = { name: 'Rest Day', exercises: [] };

const UPPER_A: SeedDay = {
  name: 'Upper Body A',
  exercises: [
    ['Incline DB Press', 4, 10],
    ['Chest-Supported Row', 4, 12],
    ['Seated DB Shoulder Press', 3, 10],
    ['DB Lateral Raise', 3, 15],
    ['DB Biceps Curl', 3, 12],
    ['Overhead DB Extension', 3, 12],
  ],
};
const LOWER_A: SeedDay = {
  name: 'Lower Body A',
  exercises: [
    ['Bulgarian Split Squat', 3, 10],
    ['DB Romanian Deadlift', 4, 10],
    ['DB Hip Thrust', 3, 12],
    ['Standing Calf Raise', 4, 15],
    ['Plank', 3, 45],
  ],
};

const SPLITS: { name: string; description: string; days: SeedDay[] }[] = [
  {
    name: 'UL (Upper/Lower)',
    description: '4 days / week • Balanced strength & recovery',
    days: [
      UPPER_A,
      LOWER_A,
      REST,
      {
        name: 'Upper Body B',
        exercises: [
          ['Flat DB Press', 4, 8],
          ['Single-Arm DB Row', 4, 10],
          ['Arnold Press', 3, 10],
          ['Rear Delt Fly', 3, 15],
          ['Heavy DB Shrug', 3, 12],
          ['Hammer Curl', 3, 12],
        ],
      },
      {
        name: 'Lower Body B',
        exercises: [
          ['Goblet Squat', 4, 10],
          ['DB Walking Lunge', 3, 12],
          ['DB Leg Curl', 3, 12],
          ['Standing Calf Raise', 4, 15],
          ['Lying Leg Raise', 3, 15],
        ],
      },
      REST,
      REST,
    ],
  },
  {
    name: 'PPL × UL',
    description: '5 days / week • Push, Pull, Legs, Upper, Lower',
    days: [
      {
        name: 'Push',
        exercises: [
          ['Flat DB Press', 4, 8],
          ['Seated DB Shoulder Press', 3, 10],
          ['Incline DB Fly', 3, 12],
          ['DB Lateral Raise', 3, 15],
          ['DB Skull Crusher', 3, 12],
        ],
      },
      {
        name: 'Pull',
        exercises: [
          ['Pull-Up', 3, 8],
          ['Chest-Supported Row', 4, 10],
          ['Rear Delt Fly', 3, 15],
          ['Heavy DB Shrug', 3, 12],
          ['Incline DB Curl', 3, 12],
        ],
      },
      {
        name: 'Legs',
        exercises: [
          ['Goblet Squat', 4, 10],
          ['DB Romanian Deadlift', 4, 10],
          ['DB Walking Lunge', 3, 12],
          ['Standing Calf Raise', 4, 15],
        ],
      },
      REST,
      UPPER_A,
      LOWER_A,
      REST,
    ],
  },
  {
    name: 'A/P',
    description: '4 days / week • Anterior and posterior chains',
    days: [
      {
        name: 'Anterior A',
        exercises: [
          ['Flat DB Press', 4, 8],
          ['Goblet Squat', 4, 10],
          ['Seated DB Shoulder Press', 3, 10],
          ['DB Biceps Curl', 3, 12],
          ['Plank', 3, 45],
        ],
      },
      {
        name: 'Posterior A',
        exercises: [
          ['DB Romanian Deadlift', 4, 10],
          ['Chest-Supported Row', 4, 10],
          ['Rear Delt Fly', 3, 15],
          ['Overhead DB Extension', 3, 12],
          ['Standing Calf Raise', 4, 15],
        ],
      },
      REST,
      {
        name: 'Anterior B',
        exercises: [
          ['Incline DB Press', 4, 10],
          ['Bulgarian Split Squat', 3, 10],
          ['DB Lateral Raise', 3, 15],
          ['Hammer Curl', 3, 12],
          ['Lying Leg Raise', 3, 15],
        ],
      },
      {
        name: 'Posterior B',
        exercises: [
          ['DB Hip Thrust', 4, 12],
          ['Single-Arm DB Row', 4, 10],
          ['DB Leg Curl', 3, 12],
          ['Heavy DB Shrug', 3, 12],
          ['DB Triceps Kickback', 3, 15],
        ],
      },
      REST,
      REST,
    ],
  },
  {
    name: 'Arnold Bro Split',
    description: '6 days / week • Chest/Back, Shoulders/Arms, Legs',
    days: [
      {
        name: 'Chest & Back A',
        exercises: [
          ['Flat DB Press', 4, 8],
          ['Bent-Over DB Row', 4, 10],
          ['Incline DB Fly', 3, 12],
          ['Pull-Up', 3, 8],
          ['DB Pullover', 3, 12],
        ],
      },
      {
        name: 'Shoulders & Arms A',
        exercises: [
          ['Arnold Press', 4, 10],
          ['DB Lateral Raise', 4, 15],
          ['DB Biceps Curl', 3, 12],
          ['DB Skull Crusher', 3, 12],
          ['DB Wrist Curl', 3, 15],
        ],
      },
      {
        name: 'Legs A',
        exercises: [
          ['Goblet Squat', 4, 10],
          ['DB Romanian Deadlift', 4, 10],
          ['DB Walking Lunge', 3, 12],
          ['Standing Calf Raise', 4, 15],
        ],
      },
      {
        name: 'Chest & Back B',
        exercises: [
          ['Incline DB Press', 4, 10],
          ['Chest-Supported Row', 4, 10],
          ['Dip', 3, 10],
          ['Chin-Up', 3, 8],
          ['Flat DB Fly', 3, 12],
        ],
      },
      {
        name: 'Shoulders & Arms B',
        exercises: [
          ['Seated DB Shoulder Press', 4, 10],
          ['Rear Delt Fly', 4, 15],
          ['Incline DB Curl', 3, 12],
          ['Overhead DB Extension', 3, 12],
          ['Hammer Curl', 3, 12],
        ],
      },
      {
        name: 'Legs B',
        exercises: [
          ['Bulgarian Split Squat', 4, 10],
          ['DB Hip Thrust', 4, 12],
          ['DB Leg Curl', 3, 12],
          ['Standing Calf Raise', 4, 15],
          ['Lying Leg Raise', 3, 15],
        ],
      },
      REST,
    ],
  },
  {
    name: 'FB EOD',
    description: '3–4 days / week • Full body every other day',
    days: [
      {
        name: 'Full Body A',
        exercises: [
          ['Goblet Squat', 3, 10],
          ['Flat DB Press', 3, 8],
          ['Chest-Supported Row', 3, 10],
          ['DB Lateral Raise', 3, 15],
          ['DB Biceps Curl', 2, 12],
          ['Plank', 3, 45],
        ],
      },
      REST,
      {
        name: 'Full Body B',
        exercises: [
          ['DB Romanian Deadlift', 3, 10],
          ['Seated DB Shoulder Press', 3, 10],
          ['Single-Arm DB Row', 3, 10],
          ['DB Walking Lunge', 3, 12],
          ['Overhead DB Extension', 2, 12],
          ['Lying Leg Raise', 3, 15],
        ],
      },
      REST,
    ],
  },
];

async function isEmpty(db: SQLiteDatabase, table: string): Promise<boolean> {
  return (await db.getFirstAsync(`SELECT 1 FROM ${table} LIMIT 1`)) === null;
}

/**
 * Fills each table that is still empty and leaves the rest alone.
 * Call it inside a transaction. `today` is a local date, `YYYY-MM-DD`.
 */
export async function seedDatabase(db: SQLiteDatabase, today: string): Promise<void> {
  if (await isEmpty(db, 'equipment_config')) {
    await db.runAsync(
      'INSERT INTO equipment_config (id, dumbbells_kg, bench_ticks) VALUES (1, ?, ?)',
      JSON.stringify(DEFAULT_DUMBBELLS_KG),
      JSON.stringify(DEFAULT_BENCH_TICKS),
    );
  }

  if (await isEmpty(db, 'exercises')) {
    for (const exercise of EXERCISES) {
      const equipment = exercise.equipment ?? 'dumbbell';
      await db.runAsync(
        `INSERT INTO exercises (name, equipment, tracking, primary_muscles, secondary_muscles,
           is_compound, dumbbell_count, default_bench_tick_id, setup, default_weight_kg)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        exercise.name,
        equipment,
        exercise.tracking ?? 'reps',
        JSON.stringify(exercise.primaryMuscles),
        JSON.stringify(exercise.secondaryMuscles),
        exercise.isCompound ? 1 : 0,
        exercise.dumbbellCount ?? (equipment === 'dumbbell' ? 2 : 0),
        exercise.defaultBenchTickId ?? null,
        exercise.setup ?? null,
        exercise.defaultWeightKg ?? 0,
      );
    }
  }

  if (await isEmpty(db, 'splits')) {
    const rows = await db.getAllAsync<{ id: number; name: string }>(
      'SELECT id, name FROM exercises WHERE is_custom = 0',
    );
    const idByName = new Map(rows.map((row) => [row.name, row.id]));

    for (const split of SPLITS) {
      const days: SplitDay[] = split.days.map((day, index) => ({
        id: `day-${index + 1}`,
        name: day.name,
        isRest: day === REST,
        exercises: day.exercises.map(([name, sets, reps]) => {
          const exerciseId = idByName.get(name);
          if (exerciseId === undefined) throw new Error(`Seed split uses unknown exercise: ${name}`);
          return { exerciseId, sets, reps };
        }),
      }));
      await db.runAsync(
        'INSERT INTO splits (name, description, days) VALUES (?, ?, ?)',
        split.name,
        split.description,
        JSON.stringify(days),
      );
    }
  }

  if (await isEmpty(db, 'user_profile')) {
    const first = await db.getFirstAsync<{ id: number }>('SELECT id FROM splits ORDER BY id LIMIT 1');
    await db.runAsync(
      `INSERT INTO user_profile (id, start_date, active_split_id, split_anchor_date, tab_order,
         category_orders, primary_targets, secondary_targets, tracking_year, theme_accent)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      today,
      first?.id ?? null,
      today,
      JSON.stringify(DEFAULT_TAB_ORDER),
      JSON.stringify(DEFAULT_CATEGORY_ORDERS),
      JSON.stringify(DEFAULT_PRIMARY_TARGETS),
      JSON.stringify(DEFAULT_SECONDARY_TARGETS),
      Number(today.slice(0, 4)),
      DEFAULT_THEME,
    );
  }
}

/** Opens the app's data: creates or upgrades the tables, then seeds whatever is empty. */
export async function initDatabase(db: SQLiteDatabase, today = toDateString()): Promise<void> {
  await migrateDatabase(db);
  await db.withTransactionAsync(() => seedDatabase(db, today));
}

/** A date in the phone's own time zone, as `YYYY-MM-DD`. */
export function toDateString(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
