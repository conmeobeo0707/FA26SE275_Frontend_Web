import { useEffect, useRef } from "react";

/**
 * Jumps back to the first page when the client-side filter/sort key changes. Does nothing on
 * mount, so a `?page=3` deep link survives.
 */
export function useResetPage(key: string, setPage: (page: number) => void) {
  const previous = useRef(key);
  useEffect(() => {
    if (previous.current === key) return;
    previous.current = key;
    setPage(0);
  }, [key, setPage]);
}
