import { useLayoutEffect, useState } from 'react';

// `any`, because each handler takes its own arguments.
type Handlers = Record<string, (...args: any[]) => unknown>;

function createStable<T extends Handlers>(first: T) {
  let latest = first;
  const handlers = Object.fromEntries(
    Object.keys(first).map((name) => [name, (...args: unknown[]) => latest[name](...args)]),
  ) as T;
  return {
    handlers,
    update: (next: T) => {
      latest = next;
    },
  };
}

/**
 * The same functions on every render, each calling the newest version of itself. Lets a `memo`
 * component skip a render when only its handlers are new. For event handlers, not for rendering.
 */
export function useStable<T extends Handlers>(handlers: T): T {
  const [stable] = useState(() => createStable(handlers));
  useLayoutEffect(() => stable.update(handlers));
  return stable.handlers;
}
