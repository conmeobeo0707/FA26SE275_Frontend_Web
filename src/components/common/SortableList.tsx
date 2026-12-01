import type { CSSProperties, HTMLAttributes, ReactNode } from "react"
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type Modifier,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"

import { cn } from "@/lib/utils"

/** Lock dragging to the vertical axis — every list here is a single column. */
const restrictToVertical: Modifier = ({ transform }) => ({ ...transform, x: 0 })

/**
 * Vertical drag-to-reorder list. Rows only start dragging from their `SortableHandle`, so inputs,
 * selects and pickers inside a row keep working normally. Keyboard: focus the handle, Space to
 * pick up, arrow keys to move, Space to drop, Esc to cancel.
 */
export function SortableList<T>({
  items,
  getId,
  onReorder,
  children,
}: {
  items: T[]
  getId: (item: T) => string
  /** called with the new order after a drop that changed position */
  onReorder: (next: T[]) => void
  children: ReactNode
}) {
  const sensors = useSensors(
    // a small distance threshold so a plain click on the handle doesn't start a drag
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const ids = items.map(getId)

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const from = ids.indexOf(String(active.id))
    const to = ids.indexOf(String(over.id))
    if (from < 0 || to < 0) return
    onReorder(arrayMove(items, from, to))
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVertical]} onDragEnd={handleDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  )
}

export type SortableHandleProps = HTMLAttributes<HTMLButtonElement> & { ref: (el: HTMLElement | null) => void }

/** One row of a `SortableList`. `children` receives the props to spread on a `SortableHandle`. */
export function SortableItem({
  id,
  className,
  children,
}: {
  id: string
  className?: string
  children: (handleProps: SortableHandleProps, isDragging: boolean) => ReactNode
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style: CSSProperties = {
    // Translate (not Transform) so rows of different heights don't get scaled while passing each other
    transform: CSS.Translate.toString(transform),
    transition,
  }
  const handleProps = { ...attributes, ...listeners, ref: setActivatorNodeRef } as SortableHandleProps
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(className, isDragging && "relative z-20 rounded-lg bg-background opacity-90 shadow-lg ring-1 ring-primary/30")}
    >
      {children(handleProps, isDragging)}
    </div>
  )
}

export function SortableHandle({
  handleProps,
  label = "Kéo để sắp xếp",
  className,
}: {
  handleProps: SortableHandleProps
  label?: string
  className?: string
}) {
  const { ref, ...rest } = handleProps
  return (
    <button
      type="button"
      ref={ref}
      {...rest}
      title={label}
      aria-label={label}
      className={cn(
        "flex size-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing",
        className,
      )}
    >
      <GripVertical className="size-4" />
    </button>
  )
}
