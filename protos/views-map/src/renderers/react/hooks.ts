// PROTOTYPE - throwaway. React over observable objects: re-render on `onUpdate`.

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Observable, ViewClient, ViewObject } from "../../views/index.ts";

export function useObserved(o: Observable | undefined): void {
  const [, setTick] = useState(0);
  useEffect(() => o?.onUpdate(() => setTick((t) => t + 1)), [o]);
}

export function useObjects(client: ViewClient): ViewObject[] {
  return useSyncExternalStore(client.onObjects, client.getObjects);
}
