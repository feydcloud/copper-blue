import { useIsFocused } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  completeSet,
  createDraftExercise,
  completeSets,
  countSets,
  getCurrentDraft,
  getLoggedIds,
  getPRsByEntry,
  reopenInDraft,
  reopenSet,
  reopenSets,
  saveActiveDraft,
  switchTodaysSession,
  type ExerciseFilter,
} from '@/db/helpers';
import type { ActiveDraft, DraftSet, Exercise, PRRecord } from '@/db/schema';
import { useApp } from '@/state/app-state';
import { formatBulkLog, formatBulkUndo } from '@/utils/format';
import { celebrate, thud, warn } from '@/utils/haptics';
import { keep } from '@/utils/keep';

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

/** The old map if nothing in it changed, so the exercise cards aren't drawn again. */
function keepPRs(old: Map<number, PRRecord>, next: Map<number, PRRecord>) {
  const before = [...old];
  return keep(before, [...next]) === before ? old : next;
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
  /** The sets logged by the last bulk action, until it is undone or the screen is left. */
  const [bulkIds, setBulkIds] = useState<number[]>([]);
  /** When the last set was checked off, while there are more to do. Starts the rest timer. */
  const [restStartedAt, setRestStartedAt] = useState<number | null>(null);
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
    const next = await getCurrentDraft(db, today);
    const nextPRs = await getPRsByEntry(db, next?.date ?? today);
    show(keep(latest.current, next));
    hasEdits.current = false;
    setBulkIds([]);
    setPRs((old) => keepPRs(old, nextPRs));
    setStatus('ready');
    setIsLoaded(true);
  }

  /** Takes logged sets back, so they are open again with the same numbers. */
  async function unlog(entryIds: number[]) {
    if (entryIds.length === 0) return;
    await reopenSets(db, entryIds, today);
    const nextPRs = await getPRsByEntry(db, latest.current?.date ?? today);
    edit((newest) => reopenInDraft(newest, entryIds));
    setRestStartedAt(null);
    setPRs((old) => keepPRs(old, nextPRs));
    setStatus('editing');
    await reload();
    showMessage(formatBulkUndo(entryIds.length));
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
    restStartedAt,
    stopRest: () => setRestStartedAt(null),
    canUndo:
      draft?.exercises.some((item) =>
        item.sets.some((set) => set.entryId !== null && bulkIds.includes(set.entryId)),
      ) ?? false,

    updateSet: (exerciseIndex: number, setIndex: number, patch: Partial<DraftSet>) =>
      edit((current) => patchSet(current, exerciseIndex, setIndex, patch)),

    setBenchTick: (exerciseIndex: number, benchTickId: string) =>
      edit((current) => ({
        ...current,
        exercises: current.exercises.map((item, i) =>
          i === exerciseIndex ? { ...item, benchTickId } : item,
        ),
      })),

    /** Gives the open sets after this one the same weight and reps. */
    copyDown: (exerciseIndex: number, setIndex: number) =>
      edit((current) => ({
        ...current,
        exercises: current.exercises.map((item, i) => {
          if (i !== exerciseIndex) return item;
          const { weightKg, reps } = item.sets[setIndex];
          return {
            ...item,
            sets: item.sets.map((set, j) =>
              j > setIndex && !set.locked ? { ...set, weightKg, reps } : set,
            ),
          };
        }),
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
        if (pr) celebrate();
        else thud();
        // Everything on screen changes at once, instead of once for each answer.
        const nextPRs = await getPRsByEntry(db, current.date);
        // The logged numbers win over anything typed while the set was being saved.
        edit((newest) =>
          patchSet(newest, exerciseIndex, setIndex, {
            entryId,
            locked: true,
            weightKg: set.weightKg,
            reps: Math.round(set.reps),
          }),
        );
        const left = countSets(latest.current?.exercises ?? []);
        setRestStartedAt(left.done < left.total ? Date.now() : null);
        setPRs((old) => keepPRs(old, nextPRs));
        setStatus('locked');
        await reload();
      }),

    /** Checks off every open set of the chosen exercises, or of the whole workout. */
    completeAll: (filter?: ExerciseFilter) =>
      enqueue(async () => {
        const current = latest.current;
        if (!current) return;
        const result = await completeSets(db, current, filter);
        if (result.entryIds.length === 0) return;
        if (result.prs > 0) celebrate();
        else thud();
        const nextPRs = await getPRsByEntry(db, current.date);
        const logged = new Set(result.entryIds);
        // As in `complete`, only the sets that were logged change.
        edit((newest) => ({
          ...newest,
          exercises: newest.exercises.map((item, i) => {
            const sets = item.sets.map((set, j) => {
              const saved = result.draft.exercises[i]?.sets[j];
              return saved && saved.entryId !== null && logged.has(saved.entryId) ? saved : set;
            });
            return sets.some((set, j) => set !== item.sets[j]) ? { ...item, sets } : item;
          }),
        }));
        setBulkIds(result.entryIds);
        setRestStartedAt(null);
        setPRs((old) => keepPRs(old, nextPRs));
        setStatus('locked');
        await reload();
        showMessage(formatBulkLog(result));
      }),

    undoAll: () =>
      enqueue(async () => {
        // Some of them may have been taken back one by one since.
        await unlog(
          getLoggedIds(latest.current!, () => true).filter((id) => bulkIds.includes(id)),
        );
        setBulkIds([]);
      }),

    /** Takes back every logged set of the chosen exercises, however it was logged. */
    reopenAll: (filter: ExerciseFilter) =>
      enqueue(async () => {
        if (latest.current) await unlog(getLoggedIds(latest.current, filter));
      }),

    reopen: (exerciseIndex: number, setIndex: number) =>
      enqueue(async () => {
        const current = latest.current;
        if (!current?.exercises[exerciseIndex]?.sets[setIndex]?.locked) return;
        await reopenSet(db, current, exerciseIndex, setIndex);
        const nextPRs = await getPRsByEntry(db, current.date);
        edit((newest) =>
          patchSet(newest, exerciseIndex, setIndex, { entryId: null, locked: false }),
        );
        setPRs((old) => keepPRs(old, nextPRs));
        setStatus('editing');
        await reload();
      }),

    switchSession: (dayId: string) =>
      enqueue(async () => {
        hasEdits.current = false;
        await switchTodaysSession(db, dayId, today);
        setRestStartedAt(null);
        await reload();
        await load();
      }),
  };
}
