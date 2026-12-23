import type { ComponentType } from "react";
import { cn } from "@/lib/utils";

const SIZE_CLASS = {
  sm: "h-9 w-9",
  md: "h-10 w-10",
  lg: "h-12 w-12",
  xl: "h-16 w-16",
} as const;

const ICON_SIZE_CLASS = {
  sm: "h-4 w-4",
  md: "h-5 w-5",
  lg: "h-6 w-6",
  xl: "h-8 w-8",
} as const;

const TONE_CLASS = {
  muted: "bg-muted text-muted-foreground",
  mutedPrimary: "bg-muted text-primary",
  primary: "bg-primary/10 text-primary",
  danger: "bg-destructive/10 text-destructive",
} as const;

interface IconCircleProps {
  icon: ComponentType<{ className?: string }>;
  size?: keyof typeof SIZE_CLASS;
  tone?: keyof typeof TONE_CLASS;
  className?: string;
}

/** Decorative circular icon badge used above card titles, empty states and full-page messages (`xl`). Not for avatars or step numbers. */
export function IconCircle({ icon: Icon, size = "md", tone = "muted", className }: IconCircleProps) {
  return (
    <span className={cn("flex shrink-0 items-center justify-center rounded-full", SIZE_CLASS[size], TONE_CLASS[tone], className)}>
      <Icon className={ICON_SIZE_CLASS[size]} />
    </span>
  );
}
