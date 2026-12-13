import { useEffect, useRef, type DependencyList } from "react";

/**
 * `useEffect` that waits until `deps` have stopped changing for `delay` ms — for search boxes.
 * It debounces the effect rather than the value so a search can set its keyword and go back to the
 * first page in one render, i.e. one request instead of two. Like `useEffect`, the effect may
 * return a cleanup; it runs on the next change or on unmount.
 */
export function useDebouncedEffect(effect: () => void | (() => void), deps: DependencyList, delay: number) {
  const effectRef = useRef(effect);
  useEffect(() => {
    effectRef.current = effect;
  });

  useEffect(() => {
    let cleanup: void | (() => void);
    const timer = setTimeout(() => {
      cleanup = effectRef.current();
    }, delay);
    return () => {
      clearTimeout(timer);
      cleanup?.();
    };
    // The caller's deps decide when to re-run, as with `useEffect`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, delay]);
}
