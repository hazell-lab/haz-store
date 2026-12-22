import { type SetStateAction, useCallback, useEffect, useState } from "react";

// read json from local storage (storage can be blocked, e.g. in some private windows)
function readStorage<T>(key: string, fallback: T): T {
  try {
    const saved = window.localStorage.getItem(key);
    return saved === null ? fallback : JSON.parse(saved);
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage is full or blocked, the app still works without saving
  }
}

// state that is saved to local storage and stays in sync between tabs.
// what is read back is only assumed to be a T: StoreContext cleans it before use
export function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState(() => readStorage(key, initialValue));
  // the fallback is fixed on the first render
  const [fallback] = useState(initialValue);

  useEffect(() => {
    writeStorage(key, value);
  }, [key, value]);

  // another tab changed the same key, or cleared all of storage (key is null then)
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === key || event.key === null) {
        setValue(readStorage(key, fallback));
      }
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [key, fallback]);

  const update = useCallback((next: SetStateAction<T>) => setValue(next), []);
  return [value, update] as const;
}
