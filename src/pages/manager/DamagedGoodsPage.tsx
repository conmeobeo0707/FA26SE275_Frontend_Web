import { DamagedGoodsView } from "@/components/damaged-goods/DamagedGoodsView"

// Manager can create, view, approve and reject vouchers (see DamagedGoodsView).
export default function DamagedGoodsPage() {
  return <DamagedGoodsView canApprove />
}
