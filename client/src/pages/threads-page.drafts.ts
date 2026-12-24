import { useCallback, useState, type SetStateAction } from "react";

// Kept in memory for the life of the threads page. A delayed send can only
// clear the draft it captured, even after the user switches conversations.
export function useDraftField<T>(key: string, empty: T) {
  const [values, setValues] = useState(() => new Map<string,T>());
  const set = useCallback((change: SetStateAction<T>) => {
    setValues(previous => {
      const value = previous.get(key) ?? empty;
      const next = typeof change === "function" ? (change as (old:T)=>T)(value) : change;
      if (Object.is(value,next)) return previous;
      const copy = new Map(previous);
      if (!next || (Array.isArray(next) && next.length === 0)) copy.delete(key);
      else copy.set(key,next);
      return copy;
    });
  }, [key,empty]);
  return [values.get(key) ?? empty,set] as const;
}

export function delivered<T extends {id:string;createdAt:string}>(items:T[], item:T) {
  const index = items.findIndex(current => current.id === item.id);
  if (index < 0) return [...items,item].sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt));
  return items.map(current=>current.id===item.id ? item : current);
}
