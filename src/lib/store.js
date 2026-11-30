import { useEffect, useReducer } from 'react';
import { initialState, isValidState, reducer } from './reducer.js';

// All persistence lives here. To move to Supabase later, replace load()/save()
// (or replace this hook) and keep the reducer + rules unchanged.
const KEY = 'bgmi-arena-v1';

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidState(parsed)) {
        // fill in fields added after the data was saved (older saves)
        const base = initialState();
        return { ...base, ...parsed, settings: { ...base.settings, ...parsed.settings }, daily: { ...base.daily, ...parsed.daily } };
      }
    }
  } catch {
    /* corrupted or unavailable storage: fall back to seed data */
  }
  return initialState();
}

export function useStore() {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: app still works for this session */
    }
  }, [state]);
  return [state, dispatch];
}
