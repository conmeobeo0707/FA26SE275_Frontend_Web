import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Tailwind needs the full class names, so the supported line counts are listed. */
const CLAMP_CLASS = { 1: "line-clamp-1", 2: "line-clamp-2", 3: "line-clamp-3", 4: "line-clamp-4" } as const;

interface ExpandableTextProps {
  text: string;
  /** Lines shown before "Xem thêm". */
  lines?: keyof typeof CLAMP_CLASS;
  className?: string;
}

/**
 * Long text cut to `lines` lines with "… Xem thêm" at the end of the last line, like a long Facebook comment.
 * The link only appears when the text really overflows; once expanded, "Ẩn bớt" cuts it back.
 */
export function ExpandableText({ text, lines = 2, className }: ExpandableTextProps) {
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);

  // Skipped while expanded: `overflowing` keeps its last value, which is what shows "Ẩn bớt".
  // Re-measured on resize: a narrower card can make the same text overflow.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || expanded) return;
    const measure = () => setOverflowing(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, expanded]);

  return (
    <div className={cn("relative", className)}>
      <p ref={ref} className={cn("break-words whitespace-pre-wrap", !expanded && CLAMP_CLASS[lines])}>
        {text}
      </p>
      {!expanded && overflowing && (
        <button
          type="button"
          className="absolute right-0 bottom-0 bg-gradient-to-r from-transparent via-card via-30% to-card pl-8 font-semibold text-foreground hover:underline"
          onClick={() => setExpanded(true)}
        >
          … Xem thêm
        </button>
      )}
      {expanded && overflowing && (
        <button type="button" className="mt-1 font-semibold text-foreground hover:underline" onClick={() => setExpanded(false)}>
          Ẩn bớt
        </button>
      )}
    </div>
  );
}
