import { useSyncExternalStore } from 'react';

/** Tiny observable value, readable from React with useStore. */
export class Store<T> {
  private listeners = new Set<() => void>();
  constructor(private value: T) {}
  get = () => this.value;
  set = (next: T | ((prev: T) => T)) => {
    this.value = typeof next === 'function' ? (next as (p: T) => T)(this.value) : next;
    this.listeners.forEach((l) => l());
  };
  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
