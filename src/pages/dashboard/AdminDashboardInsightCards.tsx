import { Activity, ImageIcon, ShoppingBag, Sparkles, UserCheck, Video } from "lucide-react"

import { StatCard } from "@/components/common/StatCard"
import { StatCardSkeleton } from "@/components/ui/skeleton-patterns"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { compareWithPrevious, formatRate } from "@/lib/dashboardRange"
import { formatNumber } from "@/lib/format"
import { roleDashboardService } from "@/services/roleDashboardService"
import type { AiConversion, AiReliability, DashboardStat } from "@/types"

const UNAVAILABLE = "Không tải được số liệu"

type Range = { from: string; to: string }
type AiFeature = AiReliability["features"][number]["feature"]

const featureOf = (data: AiReliability | undefined, feature: AiFeature) =>
  data?.features.find((item) => item.feature === feature)

function conversionDescription({ aiCustomers, purchasedCustomers, windowDays }: AiConversion): string {
  // Uses from the last `windowDays` days are not counted yet, so a short period has nobody to judge.
  if (aiCustomers === 0) return `Chỉ tính lượt dùng AI đã qua ${windowDays} ngày, kỳ này chưa có`
  return `${formatNumber(purchasedCustomers)}/${formatNumber(aiCustomers)} khách mua trong ${windowDays} ngày sau khi dùng AI`
}

/** Period numbers of the ADMIN dashboard, against the period before. All rates come from the BE. */
export function AdminDashboardInsightCards({ range, previous }: { range: Range; previous: Range }) {
  const activity = useDashboardQuery(["customer-activity", range], () => roleDashboardService.customerActivity(range))
  const activityBefore = useDashboardQuery(["customer-activity", previous], () =>
    roleDashboardService.customerActivity(previous),
  )
  const usage = useDashboardQuery(["ai-usage", range], () => roleDashboardService.aiUsage(range))
  const usageBefore = useDashboardQuery(["ai-usage", previous], () => roleDashboardService.aiUsage(previous))
  const reliability = useDashboardQuery(["ai-reliability", range], () => roleDashboardService.aiReliability(range))
  const reliabilityBefore = useDashboardQuery(["ai-reliability", previous], () =>
    roleDashboardService.aiReliability(previous),
  )
  const conversion = useDashboardQuery(["ai-conversion", range], () => roleDashboardService.aiConversion(range))
  const conversionBefore = useDashboardQuery(["ai-conversion", previous], () =>
    roleDashboardService.aiConversion(previous),
  )

  const customers = activity.data?.totals
  const customersBefore = activityBefore.data?.totals
  const ai = usage.data?.totals

  // The BE has no success rate over both features, so each one gets its own card.
  const reliabilityCard = (feature: AiFeature, label: string, icon: DashboardStat["icon"]) => {
    const current = featureOf(reliability.data, feature)
    return {
      isPending: reliability.isPending,
      label,
      icon,
      value: current ? formatRate(current.successRate) : "—",
      description: current
        ? `${formatNumber(current.succeeded)}/${formatNumber(current.succeeded + current.failed)} lượt`
        : UNAVAILABLE,
      trend: compareWithPrevious(current?.successRate, featureOf(reliabilityBefore.data, feature)?.successRate, {
        unit: "points",
      }),
    }
  }

  const cards: (DashboardStat & { isPending: boolean })[] = [
    {
      isPending: activity.isPending,
      label: "Khách mới đã xác minh",
      icon: UserCheck,
      value: customers ? formatNumber(customers.newVerifiedCustomers) : "—",
      description: customers ? `Trong ${formatNumber(customers.newCustomers)} khách đăng ký` : UNAVAILABLE,
      trend: compareWithPrevious(customers?.newVerifiedCustomers, customersBefore?.newVerifiedCustomers),
    },
    {
      isPending: activity.isPending,
      label: "Khách hoạt động",
      icon: Activity,
      value: customers ? formatNumber(customers.activeCustomers) : "—",
      description: customers ? "Mỗi khách chỉ đếm một lần trong kỳ" : UNAVAILABLE,
      trend: compareWithPrevious(customers?.activeCustomers, customersBefore?.activeCustomers),
    },
    {
      isPending: usage.isPending,
      label: "Tỷ lệ dùng AI",
      icon: Sparkles,
      value: ai ? formatRate(ai.adoptionRate) : "—",
      description: ai
        ? `${formatNumber(ai.aiCustomers)}/${formatNumber(ai.activeCustomers)} khách hoạt động`
        : UNAVAILABLE,
      trend: compareWithPrevious(ai?.adoptionRate, usageBefore.data?.totals.adoptionRate, { unit: "points" }),
    },
    reliabilityCard("RECIPE_VIDEO", "Trích video thành công", Video),
    reliabilityCard("INGREDIENT_IMAGE", "Nhận diện ảnh thành công", ImageIcon),
    {
      isPending: conversion.isPending,
      label: "Mua hàng sau khi dùng AI",
      icon: ShoppingBag,
      value: conversion.data ? formatRate(conversion.data.conversionRate) : "—",
      description: conversion.data ? conversionDescription(conversion.data) : UNAVAILABLE,
      trend: compareWithPrevious(conversion.data?.conversionRate, conversionBefore.data?.conversionRate, {
        unit: "points",
      }),
    },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map(({ isPending, ...card }) =>
        isPending ? <StatCardSkeleton key={card.label} /> : <StatCard key={card.label} {...card} />,
      )}
    </div>
  )
}
