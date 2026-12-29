/**
 * Returns the old value when the new one holds the same data, so screens that already show it
 * don't draw again. Only for plain data: a Map or a Set would always look the same.
 */
export function keep<T>(old: T, next: T): T {
  return JSON.stringify(old) === JSON.stringify(next) ? old : next;
}
