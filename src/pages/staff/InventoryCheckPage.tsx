import { useMemo, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"

// ─── INTERFACES ───
interface CheckItem {
  productId: string
  productName: string
  productImage: string
  expectedQty: number
  actualQty: number
  difference: number
  unit: string
  note: string
}
type SessionStatus = "in_progress" | "completed" | "cancelled"
interface InventoryCheckSession {
  id: string
  sessionCode: string
  status: SessionStatus
  checkedBy: string
  startedAt: string
  completedAt: string | null
  totalDifference: number
  itemCount: number
}

const PLACEHOLDER_IMG = "https://placehold.co/40x40/f5e6d3/8b4513?text=P"
const formatDateTime = (s: string) => new Date(s).toLocaleString("vi-VN")

// ─── MOCK DATA ───
const MOCK_SESSIONS: InventoryCheckSession[] = [
  { id: "1", sessionCode: "KK-001", status: "completed", checkedBy: "Staff A", startedAt: "2026-10-01T08:00:00", completedAt: "2026-10-01T10:30:00", totalDifference: 3, itemCount: 15 },
  { id: "2", sessionCode: "KK-002", status: "in_progress", checkedBy: "Staff B", startedAt: "2026-10-08T09:00:00", completedAt: null, totalDifference: 0, itemCount: 12 },
]
const MOCK_CHECK_ITEMS: CheckItem[] = [
  { productId: "1", productName: "Bột mì số 8", productImage: PLACEHOLDER_IMG, expectedQty: 145, actualQty: 142, difference: -3, unit: "kg", note: "Hao hụt tự nhiên" },
  { productId: "2", productName: "Đường cát trắng", productImage: PLACEHOLDER_IMG, expectedQty: 3, actualQty: 3, difference: 0, unit: "kg", note: "" },
  { productId: "3", productName: "Bơ Anchor 1kg", productImage: PLACEHOLDER_IMG, expectedQty: 0, actualQty: 0, difference: 0, unit: "hộp", note: "" },
]
const MOCK_ALL_PRODUCTS = [
  { id: "1", name: "Bột mì số 8" },
  { id: "2", name: "Đường cát trắng" },
  { id: "3", name: "Bơ Anchor 1kg" },
  { id: "4", name: "Vani liquid 30ml" },
  { id: "5", name: "Khuôn bánh tròn" },
]
// TODO: useQuery(['check-sessions'], ...) | useQuery(['check-items', sessionId], ...)

const STATUS_LABEL: Record<SessionStatus, string> = { in_progress: "Đang kiểm", completed: "Hoàn thành", cancelled: "Đã hủy" }
const STATUS_BADGE_CLASS: Record<SessionStatus, string> = {
  in_progress: STATUS_TONE_CLASS.info,
  completed: STATUS_TONE_CLASS.success,
  cancelled: STATUS_TONE_CLASS.danger,
}

function diffClass(diff: number) {
  if (diff < 0) return "text-destructive font-medium"
  if (diff > 0) return "text-success font-medium"
  return "text-muted-foreground"
}

export default function InventoryCheckPage() {
  const [detailSession, setDetailSession] = useState<InventoryCheckSession | null>(null)
  const [items, setItems] = useState<CheckItem[]>(MOCK_CHECK_ITEMS)
  const [completeTarget, setCompleteTarget] = useState<InventoryCheckSession | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set())

  const discrepancyCount = useMemo(() => items.filter((item) => item.difference !== 0).length, [items])

  function openDetail(session: InventoryCheckSession) {
    setDetailSession(session)
    setItems(MOCK_CHECK_ITEMS)
  }

  function updateActual(productId: string, value: string) {
    setItems((current) =>
      current.map((item) =>
        item.productId === productId
          ? { ...item, actualQty: Number(value) || 0, difference: (Number(value) || 0) - item.expectedQty }
          : item
      )
    )
  }

  function updateNote(productId: string, value: string) {
    setItems((current) => current.map((item) => (item.productId === productId ? { ...item, note: value } : item)))
  }

  function toggleProduct(id: string) {
    setSelectedProducts((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    setSelectedProducts((current) =>
      current.size === MOCK_ALL_PRODUCTS.length ? new Set() : new Set(MOCK_ALL_PRODUCTS.map((p) => p.id))
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Kiểm kê kho</h1>
        <Button onClick={() => { setSelectedProducts(new Set()); setCreateOpen(true) }}>Tạo phiên kiểm kê</Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã phiên</TableHead>
                <TableHead>Người kiểm</TableHead>
                <TableHead>TT</TableHead>
                <TableHead>Số MH</TableHead>
                <TableHead>Tổng chênh lệch</TableHead>
                <TableHead>Bắt đầu</TableHead>
                <TableHead>Hoàn thành</TableHead>
                <TableHead className="text-right">Chi tiết</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_SESSIONS.map((session) => (
                <TableRow key={session.id}>
                  <TableCell className="font-medium">{session.sessionCode}</TableCell>
                  <TableCell>{session.checkedBy}</TableCell>
                  <TableCell>
                    <Badge className={STATUS_BADGE_CLASS[session.status]}>{STATUS_LABEL[session.status]}</Badge>
                  </TableCell>
                  <TableCell>{session.itemCount}</TableCell>
                  <TableCell className={diffClass(session.totalDifference)}>{session.totalDifference}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDateTime(session.startedAt)}</TableCell>
                  <TableCell className="text-muted-foreground">{session.completedAt ? formatDateTime(session.completedAt) : "—"}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => openDetail(session)}>Chi tiết</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Sheet open={!!detailSession} onOpenChange={(open) => !open && setDetailSession(null)}>
        <SheetContent className="sm:max-w-[520px]">
          {detailSession && (
            <>
              <SheetHeader>
                <SheetTitle>{detailSession.sessionCode}</SheetTitle>
                <SheetDescription>
                  {detailSession.checkedBy} · {discrepancyCount} mặt hàng lệch số
                </SheetDescription>
              </SheetHeader>
              <div className="px-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ảnh</TableHead>
                      <TableHead>Tên SP</TableHead>
                      <TableHead>Tồn sổ sách</TableHead>
                      <TableHead>Thực tế</TableHead>
                      <TableHead>Chênh lệch</TableHead>
                      <TableHead>ĐV</TableHead>
                      <TableHead>Ghi chú</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => (
                      <TableRow key={item.productId}>
                        <TableCell><img src={item.productImage} alt={item.productName} className="size-8 rounded object-cover" /></TableCell>
                        <TableCell className="font-medium">{item.productName}</TableCell>
                        <TableCell>{item.expectedQty}</TableCell>
                        <TableCell>
                          {detailSession.status === "in_progress" ? (
                            <Input
                              type="number"
                              className="w-20"
                              value={item.actualQty}
                              onChange={(e) => updateActual(item.productId, e.target.value)}
                            />
                          ) : (
                            item.actualQty
                          )}
                        </TableCell>
                        <TableCell className={diffClass(item.difference)}>{item.difference}</TableCell>
                        <TableCell>{item.unit}</TableCell>
                        <TableCell>
                          {detailSession.status === "in_progress" ? (
                            <Input
                              className="w-36"
                              value={item.note}
                              onChange={(e) => updateNote(item.productId, e.target.value)}
                            />
                          ) : (
                            <span className="text-muted-foreground">{item.note || "—"}</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {detailSession.status === "in_progress" && (
                <SheetFooter className="flex-row justify-end">
                  <Button onClick={() => setCompleteTarget(detailSession)}>Hoàn thành kiểm kê</Button>
                </SheetFooter>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!completeTarget} onOpenChange={(open) => !open && setCompleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hoàn thành phiên kiểm kê {completeTarget?.sessionCode}?</AlertDialogTitle>
            <AlertDialogDescription>Tồn kho sẽ được cập nhật theo số liệu thực tế đã nhập.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={() => setCompleteTarget(null)}>Hoàn thành</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="flex max-h-[85vh] flex-col">
          <DialogHeader>
            <DialogTitle>Tạo phiên kiểm kê</DialogTitle>
            <DialogDescription>Chọn sản phẩm cần kiểm kê.</DialogDescription>
          </DialogHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
            <label className="flex items-center gap-2 border-b pb-2 text-sm font-medium">
              <Checkbox
                checked={selectedProducts.size === MOCK_ALL_PRODUCTS.length}
                onCheckedChange={toggleAll}
              />
              Chọn tất cả
            </label>
            {MOCK_ALL_PRODUCTS.map((product) => (
              <label key={product.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={selectedProducts.has(product.id)}
                  onCheckedChange={() => toggleProduct(product.id)}
                />
                {product.name}
              </label>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Hủy</Button>
            <Button disabled={selectedProducts.size === 0} onClick={() => setCreateOpen(false)}>Bắt đầu kiểm kê</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
