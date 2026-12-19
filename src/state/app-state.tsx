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
  /** Goes up after every change, which makes `useQuery` read again. */
  version: number;
  reload: () => Promise<void>;
  /**
   * Runs a database change and reloads the app's data. If it fails, the reason is shown in a
   * message and the result is undefined.
   */
  run: <T>(task: (db: SQLiteDatabase) => Promise<T>) => Promise<T | undefined>;
  message: string | null;
  showMessage: (message: string) => void;
}

const AppContext = createContext<AppStore | null>(null);
const MESSAGE_MS = 3500;

async function loadAppData(db: SQLiteDatabase): Promise<AppData> {
  return {
    profile: await getProfile(db),
    equipment: await getEquipment(db),
    exercises: await getExercises(db),
    splits: await getSplits(db),
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [data, setData] = useState<AppData | null>(null);
  const [version, setVersion] = useState(0);
  const [today, setToday] = useState(() => toDateString());
  const [message, setMessage] = useState<string | null>(null);
  const messageTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function reload() {
    setData(await loadAppData(db));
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
    <AppContext value={{ ...data, db, theme, today, version, reload, run, message, showMessage }}>
      {children}
    </AppContext>
  );
}

export function useApp(): AppStore {
  const state = use(AppContext);
  if (!state) throw new Error('useApp needs an AppProvider above it.');
  return state;
}

export function useTheme(): Theme {
  return useApp().theme;
}

/**
 * Reads from the database while the screen is in front: again whenever `key`, the date or any
 * saved data changes. The last result stays up while a new one loads.
 */
export function useQuery<T>(
  key: string,
  query: (db: SQLiteDatabase, today: string) => Promise<T>,
): T | undefined {
  const { db, version, today } = useApp();
  const isFocused = useIsFocused();
  const [result, setResult] = useState<T>();
  const read = useEffectEvent(() => query(db, today));

  useEffect(() => {
    if (!isFocused) return;
    let isCurrent = true;
    read().then((value) => {
      if (isCurrent) setResult(() => value);
    });
    return () => {
      isCurrent = false;
    };
  }, [key, version, today, isFocused]);

  return result;
}
