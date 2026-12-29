import { useIsFocused } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import {
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { getEquipment, getExercises, getProfile, getSplits, toDateString } from '@/db/helpers';
import type { EquipmentConfig, Exercise, Split, UserProfile } from '@/db/schema';
import { themes, type Theme } from '@/theme';
import { warn } from '@/utils/haptics';
import { keep } from '@/utils/keep';

interface AppData {
  profile: UserProfile;
  equipment: EquipmentConfig;
  exercises: Exercise[];
  splits: Split[];
}

interface AppStore extends AppData {
  db: SQLiteDatabase;
  theme: Theme;
  /** Local date. Moves on at midnight and when the app comes back to the front. */
  today: string;
  reload: () => Promise<void>;
  /**
   * Runs a database change and reloads the app's data. If it fails, the reason is shown in a
   * message and the result is undefined.
   */
  run: <T>(task: (db: SQLiteDatabase) => Promise<T>) => Promise<T | undefined>;
  showMessage: (message: string) => void;
}

const AppContext = createContext<AppStore | null>(null);
// These are apart from the rest, so a change only draws the parts that use it.
const ThemeContext = createContext<Theme | null>(null);
const MessageContext = createContext<string | null>(null);
/** Goes up after every change, which makes `useQuery` read again. */
const VersionContext = createContext(0);
const MESSAGE_MS = 3500;

async function loadAppData(db: SQLiteDatabase): Promise<AppData> {
  return {
    profile: await getProfile(db),
    equipment: await getEquipment(db),
    exercises: await getExercises(db),
    splits: await getSplits(db),
  };
}

/** Most changes are to the log, which leaves all of this as it was. */
function keepAppData(old: AppData, next: AppData): AppData {
  const data = {
    profile: keep(old.profile, next.profile),
    equipment: keep(old.equipment, next.equipment),
    exercises: keep(old.exercises, next.exercises),
    splits: keep(old.splits, next.splits),
  };
  const isSame = (Object.keys(data) as (keyof AppData)[]).every((key) => data[key] === old[key]);
  return isSame ? old : data;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [data, setData] = useState<AppData | null>(null);
  const [version, setVersion] = useState(0);
  const [today, setToday] = useState(() => toDateString());
  const [message, setMessage] = useState<string | null>(null);
  const messageTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function reload() {
    const next = await loadAppData(db);
    setData((old) => (old ? keepAppData(old, next) : next));
    setVersion((current) => current + 1);
  }

  function showMessage(text: string) {
    clearTimeout(messageTimer.current);
    setMessage(text);
    messageTimer.current = setTimeout(() => setMessage(null), MESSAGE_MS);
  }

  async function run<T>(task: (db: SQLiteDatabase) => Promise<T>): Promise<T | undefined> {
    try {
      const result = await task(db);
      await reload();
      setMessage(null);
      return result;
    } catch (error) {
      warn();
      showMessage(error instanceof Error ? error.message : 'Something went wrong.');
      return undefined;
    }
  }

  useEffect(() => {
    loadAppData(db).then(setData);
  }, [db]);

  useEffect(() => {
    const update = () => setToday(toDateString());
    const timer = setInterval(update, 60_000);
    const subscription = AppState.addEventListener('change', update);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  if (!data) return null;
  const theme = themes[data.profile.themeAccent];
  return (
    <AppContext value={{ ...data, db, theme, today, reload, run, showMessage }}>
      <ThemeContext value={theme}>
        <VersionContext value={version}>
          <MessageContext value={message}>{children}</MessageContext>
        </VersionContext>
      </ThemeContext>
    </AppContext>
  );
}

export function useApp(): AppStore {
  const state = use(AppContext);
  if (!state) throw new Error('useApp needs an AppProvider above it.');
  return state;
}

export function useTheme(): Theme {
  const theme = use(ThemeContext);
  if (!theme) throw new Error('useTheme needs an AppProvider above it.');
  return theme;
}

export function useMessage(): string | null {
  return use(MessageContext);
}

/**
 * Reads from the database while the screen is in front: again whenever `key`, the date or any
 * saved data changes. The last result stays up while a new one loads, and nothing is drawn again
 * if the new one is the same. The result has to be plain data, so no Map or Set.
 */
export function useQuery<T>(
  key: string,
  query: (db: SQLiteDatabase, today: string) => Promise<T>,
): T | undefined {
  const { db, today } = useApp();
  const isFocused = useIsFocused();
  // Screens behind the current one don't follow along. They read again when they come back.
  const version = isFocused ? use(VersionContext) : -1;
  const [result, setResult] = useState<T>();
  const read = useEffectEvent(() => query(db, today));

  useEffect(() => {
    if (!isFocused) return;
    let isCurrent = true;
    read().then((value) => {
      if (isCurrent) setResult((old) => (old === undefined ? value : keep(old, value)));
    });
    return () => {
      isCurrent = false;
    };
  }, [key, version, today, isFocused]);

  return result;
}
