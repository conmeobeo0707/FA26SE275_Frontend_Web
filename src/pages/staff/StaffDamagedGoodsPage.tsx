import { DamagedGoodsView } from "@/components/damaged-goods/DamagedGoodsView"

// Staff can create and view vouchers; approve/reject is Manager-only (see DamagedGoodsView).
export default function StaffDamagedGoodsPage() {
  return <DamagedGoodsView canApprove={false} />
}
