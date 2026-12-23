import type { ReactNode } from "react"
import { Clock } from "lucide-react"

import { EmptyState } from "@/components/common/EmptyState"
import { RecipeCoverImage } from "@/components/common/RecipeCoverImage"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { formatDateTime } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { ApiRecipe, ApiRecipeComment, ApiRecipeStep } from "@/types"

/*
 * The parts of a recipe page shared by the public recipe page and the baker staff's recipe detail, so both
 * show a recipe the same way. Each page keeps its own cards, headings and actions around them.
 */

/** Name (+ note) on the left, amount on the right. */
export function RecipeIngredientList({ ingredients }: { ingredients: ApiRecipe["ingredients"] }) {
  if (ingredients.length === 0) return <EmptyState compact title="Chưa có nguyên liệu nào." />
  return (
    <ul className="divide-y text-sm">
      {ingredients.map((ingredient) => (
        <li key={ingredient.id} className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0">
          <span className="min-w-0">
            {ingredient.ingredientName}
            {ingredient.note && <span className="block text-xs text-muted-foreground">{ingredient.note}</span>}
          </span>
          <span className="shrink-0 text-right text-muted-foreground tabular-nums">
            {ingredient.quantity} {ingredient.unitName}
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Name (+ note) on the left, "x2" on the right when more than one is needed. */
export function RecipeToolList({ tools }: { tools: ApiRecipe["tools"] }) {
  if (tools.length === 0) return <EmptyState compact title="Chưa có dụng cụ nào." />
  return (
    <ul className="divide-y text-sm">
      {tools.map((tool) => (
        <li key={tool.id} className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0">
          <span className="min-w-0">
            {tool.toolName}
            {tool.note && <span className="block text-xs text-muted-foreground">{tool.note}</span>}
          </span>
          {tool.quantity != null && tool.quantity !== 1 && (
            <span className="shrink-0 text-muted-foreground tabular-nums">x{tool.quantity}</span>
          )}
        </li>
      ))}
    </ul>
  )
}

/** Numbered steps joined by a line: instruction, note, time, the ingredients and tools it uses, and its photo. */
export function RecipeStepList({ steps }: { steps: ApiRecipeStep[] }) {
  if (steps.length === 0) return <EmptyState compact title="Chưa có bước nào." />
  return (
    <ol className="flex flex-col">
      {steps.map((step, index) => {
        const image = step.imageUrls?.[0]
        return (
          <li key={step.id} aria-label={`Bước ${step.stepNumber}`} className="relative flex gap-4 pb-6 last:pb-0">
            {index < steps.length - 1 && (
              <span aria-hidden className="absolute top-8 bottom-0 left-3.5 w-px -translate-x-1/2 bg-border" />
            )}
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
              {step.stepNumber}
            </span>
            <div className={cn("min-w-0 flex-1 gap-3", image ? "grid md:grid-cols-[1fr_200px]" : "flex flex-col")}>
              <div className="flex min-w-0 flex-col gap-2 pt-0.5">
                <p className="text-sm leading-relaxed whitespace-pre-line">{step.instruction}</p>
                {step.notes && (
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium">Ghi chú:</span> {step.notes}
                  </p>
                )}
                {(step.durationMinutes ?? 0) > 0 && (
                  <span className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Clock className="size-3.5" aria-hidden="true" />
                    {step.durationMinutes} phút
                  </span>
                )}
                {(step.ingredients.length > 0 || step.tools.length > 0) && (
                  <ul aria-label="Nguyên liệu và dụng cụ của bước này" className="flex flex-wrap gap-1.5 pt-1">
                    {step.ingredients.map((link) => (
                      <li key={link.id} className="flex">
                        <Badge variant="outline" title={link.note}>
                          {link.ingredientName} {link.quantity} {link.unitName}
                          {link.note ? ` — ${link.note}` : ""}
                        </Badge>
                      </li>
                    ))}
                    {step.tools.map((link) => (
                      <li key={link.id} className="flex">
                        <Badge variant="outline" title={link.note}>
                          {link.toolName}
                          {link.quantity !== 1 ? ` (x${link.quantity})` : ""}
                          {link.note ? ` — ${link.note}` : ""}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {image && (
                <a href={image} target="_blank" rel="noopener noreferrer" title="Xem ảnh gốc" className="block w-full max-w-sm self-start">
                  <RecipeCoverImage
                    src={image}
                    alt={`Ảnh bước ${step.stepNumber}`}
                    label=""
                    className="aspect-4/3 w-full rounded-lg transition-opacity hover:opacity-90"
                  />
                </a>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

interface RecipeCommentItemProps {
  comment: ApiRecipeComment
  /** Shown when BE sends no user (deleted account…). */
  fallbackName?: string
  /** `sm` for a reply nested under a comment. */
  size?: "default" | "sm"
  /** Actions, a reply form or the replies, under the text. */
  children?: ReactNode
}

/** Avatar, name, time and text of one comment (italic grey once deleted). */
export function RecipeCommentItem({ comment, fallbackName = "Người dùng", size = "default", children }: RecipeCommentItemProps) {
  const name = comment.user?.fullName ?? fallbackName
  return (
    <div className={cn("flex items-start", size === "sm" ? "gap-2" : "gap-3")}>
      <Avatar size={size}>
        <AvatarImage src={comment.user?.avatarUrl} alt="" />
        <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-sm font-semibold">{name}</p>
          <span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(comment.createdAt)}</span>
        </div>
        <p className={cn("mt-1 text-sm", comment.deleted ? "text-muted-foreground italic" : "leading-relaxed wrap-break-word")}>
          {comment.content}
        </p>
        {children}
      </div>
    </div>
  )
}
