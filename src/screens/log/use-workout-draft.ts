import { useIsFocused } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  completeSet,
  createDraftExercise,
  createTodaysDraft,
  getActiveDraft,
  getPRsByEntry,
  getTodaysSession,
  reopenSet,
  saveActiveDraft,
  switchTodaysSession,
} from '@/db/helpers';
import type { ActiveDraft, DraftSet, Exercise, PRRecord } from '@/db/schema';
import { useApp } from '@/state/app-state';
import { celebrate, thud, warn } from '@/utils/haptics';

const AUTOSAVE_MS = 5000;

export type SaveStatus = 'ready' | 'unsaved' | 'saved' | 'locked' | 'editing' | 'failed';

function patchSet(
  draft: ActiveDraft,
  exerciseIndex: number,
  setIndex: number,
  patch: Partial<DraftSet>,
): ActiveDraft {
  return {
    ...draft,
    exercises: draft.exercises.map((item, i) =>
      i === exerciseIndex
        ? {
            ...item,
            sets: item.sets.map((set, j) => (j === setIndex ? { ...set, ...patch } : set)),
          }
        : item,
    ),
  };
}

/**
 * The workout on the Log screen. Edits are kept in memory and saved every 5 seconds, when leaving
 * the screen and when the app goes to the background. Checked-off sets are logged right away.
 */
export function useWorkoutDraft() {
  const { db, today, reload, showMessage } = useApp();
  const isFocused = useIsFocused();
  const [draft, setDraft] = useState<ActiveDraft | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [prs, setPRs] = useState<Map<number, PRRecord>>(new Map());
  const [status, setStatus] = useState<SaveStatus>('ready');

  /** Always the newest draft, for work that finishes after the next render. */
  const latest = useRef<ActiveDraft | null>(null);
  const hasEdits = useRef(false);
  const queue = useRef<Promise<void>>(Promise.resolve());

  function show(next: ActiveDraft | null) {
    latest.current = next;
    setDraft(next);
  }

  function edit(change: (draft: ActiveDraft) => ActiveDraft) {
    if (!latest.current) return;
    show(change(latest.current));
    hasEdits.current = true;
    setStatus('unsaved');
  }

  /** One at a time, so quick taps on several sets each start from the result of the one before. */
  function enqueue(task: () => Promise<void>): Promise<void> {
    queue.current = queue.current.then(task).catch((error: unknown) => {
      warn();
      setStatus('failed');
      showMessage(error instanceof Error ? error.message : 'That couldn’t be saved.');
    });
    return queue.current;
  }

  function save() {
    if (!hasEdits.current) return;
    enqueue(async () => {
      if (!hasEdits.current || !latest.current) return;
      hasEdits.current = false;
      try {
        await saveActiveDraft(db, latest.current);
      } catch (error) {
        hasEdits.current = true;
        throw error;
      }
      setStatus('saved');
    });
  }

  async function load() {
    const saved = await getActiveDraft(db, today);
    if (saved) {
      const { savedAt, ...recovered } = saved;
      show(recovered);
    } else {
      const session = await getTodaysSession(db, today);
      show(session && (await createTodaysDraft(db, session)));
    }
    hasEdits.current = false;
    setPRs(await getPRsByEntry(db, latest.current?.date ?? today));
    setStatus('ready');
    setIsLoaded(true);
  }

  const onFocus = useEffectEvent(() => enqueue(load));
  const onSave = useEffectEvent(save);

  // Other screens can change the split, the bench or the log, so start from the database each time.
  useEffect(() => {
    if (!isFocused) return;
    onFocus();
    const timer = setInterval(() => onSave(), AUTOSAVE_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') onSave();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [isFocused, today]);

  useEffect(() => {
    if (!isFocused) onSave();
  }, [isFocused]);

  return {
    draft,
    isLoaded,
    prs,
    status,

    updateSet: (exerciseIndex: number, setIndex: number, patch: Partial<DraftSet>) =>
      edit((current) => patchSet(current, exerciseIndex, setIndex, patch)),

    setBenchTick: (exerciseIndex: number, benchTickId: string) =>
      edit((current) => ({
        ...current,
        exercises: current.exercises.map((item, i) =>
          i === exerciseIndex ? { ...item, benchTickId } : item,
        ),
      })),

    addSet: (exerciseIndex: number) =>
      edit((current) => ({
        ...current,
        exercises: current.exercises.map((item, i) => {
          const last = item.sets.at(-1);
          if (i !== exerciseIndex || !last) return item;
          return { ...item, sets: [...item.sets, { ...last, entryId: null, locked: false }] };
        }),
      })),

    /** Deleting the last set takes the exercise out of today's workout. */
    deleteSet: (exerciseIndex: number, setIndex: number) =>
      enqueue(async () => {
        if (latest.current?.exercises[exerciseIndex]?.sets[setIndex]?.locked !== false) return;
        edit((current) => ({
          ...current,
          exercises: current.exercises
            .map((item, i) =>
              i === exerciseIndex
                ? { ...item, sets: item.sets.filter((_, j) => j !== setIndex) }
                : item,
            )
            .filter((item) => item.sets.length > 0),
        }));
      }),

    addExercise: (exercise: Exercise) =>
      enqueue(async () => {
        const reps = exercise.tracking === 'seconds' ? 30 : 10;
        const item = await createDraftExercise(
          db,
          { exerciseId: exercise.id, sets: 3, reps },
          latest.current?.date ?? today,
        );
        edit((current) => ({ ...current, exercises: [...current.exercises, item] }));
      }),

    complete: (exerciseIndex: number, setIndex: number) =>
      enqueue(async () => {
        const current = latest.current;
        const set = current?.exercises[exerciseIndex]?.sets[setIndex];
        if (!current || !set || set.locked) return;
        const { entryId, pr } = await completeSet(db, current, exerciseIndex, setIndex);
        // The logged numbers win over anything typed while the set was being saved.
        edit((newest) =>
          patchSet(newest, exerciseIndex, setIndex, {
            entryId,
            locked: true,
            weightKg: set.weightKg,
            reps: Math.round(set.reps),
          }),
        );
        if (pr) celebrate();
        else thud();
        setPRs(await getPRsByEntry(db, current.date));
        setStatus('locked');
        await reload();
      }),

    reopen: (exerciseIndex: number, setIndex: number) =>
      enqueue(async () => {
        const current = latest.current;
        if (!current?.exercises[exerciseIndex]?.sets[setIndex]?.locked) return;
        await reopenSet(db, current, exerciseIndex, setIndex);
        edit((newest) =>
          patchSet(newest, exerciseIndex, setIndex, { entryId: null, locked: false }),
        );
        setPRs(await getPRsByEntry(db, current.date));
        setStatus('editing');
        await reload();
      }),

    switchSession: (dayId: string) =>
      enqueue(async () => {
        hasEdits.current = false;
        await switchTodaysSession(db, dayId, today);
        await reload();
        await load();
      }),
  };
}
