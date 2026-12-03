import { useCallback, useEffect, useRef } from "react";
import { useSearchParams, type SetURLSearchParams } from "react-router-dom";

type Updater<T> = T | ((prev: T) => T);

/**
 * Writes one query param while keeping the others. Reads the live `window.location.search`
 * (not the render-time params) so several setters called in the same handler — e.g.
 * `setStatus(x); setPage(0)` — each see the previous one's change instead of overwriting it.
 * Uses `replace` so filter changes don't pile up browser history entries.
 */
function useParamWriter() {
  const [, setSearchParams] = useSearchParams();
  const setRef = useRef<SetURLSearchParams>(setSearchParams);
  useEffect(() => {
    setRef.current = setSearchParams;
  }, [setSearchParams]);

  return useCallback((key: string, value: string | null) => {
    const params = new URLSearchParams(window.location.search);
    if (value === null) params.delete(key);
    else params.set(key, value);
    setRef.current(params, { replace: true, preventScrollReset: true });
  }, []);
}

/**
 * `useState` for a string kept in the URL query (`?key=value`), so a filter, tab or selected
 * item survives reload, Back/Forward and shared links. The default value is left out of the URL.
 * Pass `allowed` to fall back to the default when the URL holds an unknown value.
 */
export function useUrlState<T extends string = string>(
  key: string,
  // NoInfer: a literal default like "" must not narrow T to "" — T comes from `allowed`
  // or an explicit type argument, otherwise it is plain `string`.
  defaultValue: NoInfer<T>,
  allowed?: readonly T[],
): [T, (next: Updater<T>) => void] {
  const [searchParams] = useSearchParams();
  const write = useParamWriter();

  const parse = useCallback(
    (raw: string | null): T => {
      if (raw === null || raw === "") return defaultValue;
      if (allowed && !allowed.includes(raw as T)) return defaultValue;
      return raw as T;
    },
    // `allowed` is usually an inline/const array; its contents, not identity, matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [defaultValue, allowed?.join("|")],
  );

  const value = parse(searchParams.get(key));

  const setValue = useCallback(
    (next: Updater<T>) => {
      const prev = parse(new URLSearchParams(window.location.search).get(key));
      const resolved = typeof next === "function" ? next(prev) : next;
      write(key, resolved === defaultValue || resolved === "" ? null : resolved);
    },
    [key, defaultValue, parse, write],
  );

  return [value, setValue];
}

/** Like {@link useUrlState} but `null` means "not set" — for an optional selected id. */
export function useUrlOptionalState(key: string): [string | null, (next: string | null) => void] {
  const [searchParams] = useSearchParams();
  const write = useParamWriter();
  const value = searchParams.get(key) || null;
  const setValue = useCallback((next: string | null) => write(key, next || null), [key, write]);
  return [value, setValue];
}

/** An integer in the URL, e.g. a month or year. Non-numeric values fall back to the default. */
export function useUrlNumberState(key: string, defaultValue: number): [number, (next: Updater<number>) => void] {
  const [searchParams] = useSearchParams();
  const write = useParamWriter();

  const parse = useCallback(
    (raw: string | null) => {
      const n = raw === null ? NaN : Number(raw);
      return Number.isInteger(n) ? n : defaultValue;
    },
    [defaultValue],
  );

  const value = parse(searchParams.get(key));

  const setValue = useCallback(
    (next: Updater<number>) => {
      const prev = parse(new URLSearchParams(window.location.search).get(key));
      const resolved = typeof next === "function" ? next(prev) : next;
      write(key, resolved === defaultValue ? null : String(resolved));
    },
    [key, defaultValue, parse, write],
  );

  return [value, setValue];
}

/**
 * A 0-based page index (what the BE and our pagers use) shown 1-based in the URL (`?page=2`
 * is the second page). Missing or invalid values mean the first page.
 */
export function useUrlPage(key = "page"): [number, (next: Updater<number>) => void] {
  const [searchParams] = useSearchParams();
  const write = useParamWriter();

  const parse = useCallback((raw: string | null) => {
    const n = raw === null ? NaN : Number(raw);
    return Number.isInteger(n) && n >= 1 ? n - 1 : 0;
  }, []);

  const page = parse(searchParams.get(key));

  const setPage = useCallback(
    (next: Updater<number>) => {
      const prev = parse(new URLSearchParams(window.location.search).get(key));
      const resolved = Math.max(0, typeof next === "function" ? next(prev) : next);
      write(key, resolved === 0 ? null : String(resolved + 1));
    },
    [key, parse, write],
  );

  return [page, setPage];
}
