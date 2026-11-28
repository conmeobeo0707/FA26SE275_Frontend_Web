import { useEffect } from "react";
import { create } from "zustand";

/**
 * Dynamic breadcrumb labels keyed by full path (e.g. `/bakerstaff/recipes/<id>` → the recipe title), for
 * crumbs the URL alone can't name. Pages register a label for data they have ALREADY loaded — never fetch
 * just for a crumb (e.g. `GET /recipes/{id}` would also bump the recipe's viewCount).
 */
interface BreadcrumbState {
  labels: Record<string, string>;
  setLabel: (path: string, label: string) => void;
  clearLabel: (path: string) => void;
}

export const useBreadcrumbStore = create<BreadcrumbState>((set) => ({
  labels: {},
  setLabel: (path, label) => set((state) => (state.labels[path] === label ? state : { labels: { ...state.labels, [path]: label } })),
  clearLabel: (path) =>
    set((state) => {
      if (!(path in state.labels)) return state;
      const labels = { ...state.labels };
      delete labels[path];
      return { labels };
    }),
}));

/** Shows `label` for the crumb at `path` while the calling page is mounted. No-op while `label` is empty. */
export function useBreadcrumbLabel(path: string | undefined, label: string | undefined | null) {
  const setLabel = useBreadcrumbStore((state) => state.setLabel);
  const clearLabel = useBreadcrumbStore((state) => state.clearLabel);
  useEffect(() => {
    const trimmed = label?.trim();
    if (!path || !trimmed) return;
    setLabel(path, trimmed);
    return () => clearLabel(path);
  }, [path, label, setLabel, clearLabel]);
}
