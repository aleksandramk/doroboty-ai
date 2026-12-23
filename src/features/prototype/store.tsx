import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { initialState, transition, type Action, type State } from "./model";
import {
  adoptSaved,
  parseState,
  readState,
  saveState,
  STORAGE_KEY,
  UNREADABLE_SAVE,
  type StoragePort,
} from "./storage";
function browserStorage(): StoragePort | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function useStore() {
  const [loaded] = useState(() => readState(browserStorage()));
  const [state, setState] = useState(loaded.state);
  const [issue, setIssue] = useState(loaded.issue);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(loaded.blocked);
  const [original, setOriginal] = useState(loaded.original);
  const latest = useRef(state);
  /** The stored save is unreadable: keep it untouched until an explicit import or reset. */
  const protectedSave = useRef(loaded.blocked);
  /** Memory holds changes that failed to save, so storage must not replace it. */
  const unsaved = useRef(false);
  function commit(next: State, replace = false) {
    latest.current = next;
    setState(next);
    setError("");
    if (protectedSave.current && !replace) return;
    try {
      saveState(browserStorage(), next);
      unsaved.current = false;
      setIssue("");
      if (replace) {
        protectedSave.current = false;
        setBlocked(false);
      }
    } catch (e) {
      unsaved.current = true;
      setIssue((e as Error).message);
    }
  }
  /** Starts every change from the newest save, so another tab's changes are never overwritten. */
  function newestState() {
    if (protectedSave.current || unsaved.current) return latest.current;
    let raw: string | null = null;
    try {
      raw = browserStorage()?.getItem(STORAGE_KEY) ?? null;
    } catch {
      return latest.current;
    }
    if (raw === null) return latest.current;
    try {
      return adoptSaved(raw, latest.current);
    } catch {
      protectedSave.current = true;
      setBlocked(true);
      setOriginal(raw);
      setIssue(UNREADABLE_SAVE);
      return latest.current;
    }
  }
  function run(action: Action) {
    try {
      commit(transition(newestState(), action));
      return true;
    } catch (e) {
      setError(
        e instanceof Error && e.name !== "ZodError"
          ? e.message
          : "Sprawdź poprawność i długość wprowadzonych danych.",
      );
      return false;
    }
  }
  function importState(raw: string) {
    try {
      const next = parseState(raw);
      commit(next, true);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  }
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== STORAGE_KEY || event.newValue === null) return;
      if (protectedSave.current || unsaved.current) return;
      try {
        latest.current = adoptSaved(event.newValue, latest.current);
        setState(latest.current);
      } catch {
        // Unreadable saves are protected and reported on the next change.
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => {
    document.documentElement.classList.remove("dark");
  }, []);
  return {
    state,
    issue,
    error,
    blocked,
    original,
    run,
    importState,
    clearError: () => setError(""),
    reset: () => commit(initialState(), true),
  };
}
type Store = ReturnType<typeof useStore>;
const Context = createContext<Store | null>(null);
export function PrototypeProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function usePrototype() {
  const store = useContext(Context);
  if (!store) throw new Error("PrototypeProvider is required");
  return store;
}
