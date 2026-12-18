import { useSyncExternalStore } from 'react';
import { bridge } from '../engine/bridge';

/** The engine's current state; the component re-renders when it changes. */
export function useEngine() {
  return useSyncExternalStore(bridge.subscribe, bridge.getState);
}
