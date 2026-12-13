import { SegmentedFilter } from "@/components/dashboard/SegmentedFilter"
import { DASHBOARD_RANGES, type DashboardRange } from "@/lib/dashboardRange"

const OPTIONS = DASHBOARD_RANGES.map((days) => ({ value: days, label: `${days} ngày` }))

interface RangeFilterProps {
  value: DashboardRange
  onChange: (value: DashboardRange) => void
}

export function RangeFilter({ value, onChange }: RangeFilterProps) {
  return <SegmentedFilter label="Khoảng thời gian" options={OPTIONS} value={value} onChange={onChange} />
}
