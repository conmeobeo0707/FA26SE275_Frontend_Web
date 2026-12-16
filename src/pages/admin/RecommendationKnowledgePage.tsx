import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Carrot, Cpu, Heart, RefreshCw, Sparkles, Tags } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { LinesSkeleton, ListItemCardSkeleton, StatCardSkeleton } from "@/components/ui/skeleton-patterns";
import { IconCircle } from "@/components/common/IconCircle";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { ROUTES } from "@/config/routes";
import { cn } from "@/lib/utils";
import { recommendationApiService } from "@/services/recommendationApiService";
import type { KnowledgeResponse, RecommendationWeights, SkillFitEntry } from "@/types";

const WEIGHT_LABELS: Record<keyof RecommendationWeights, { label: string; hint: string }> = {
  content: { label: "Nội dung", hint: "Nguyên liệu, loại bánh giống món đã thích" },
  skill: { label: "Trình độ", hint: "Độ khó hợp với trình độ người dùng" },
  hobby: { label: "Sở thích", hint: "Khớp sở thích đã khai báo" },
  collaborative: { label: "Cộng tác", hint: "Người dùng tương tự cũng thích" },
  quality: { label: "Chất lượng", hint: "Điểm đánh giá và độ phổ biến" },
};

const SKILL_LEVELS = [
  { key: "BEGINNER", label: "Cơ bản" },
  { key: "INTERMEDIATE", label: "Trung cấp" },
  { key: "ADVANCED", label: "Nâng cao" },
] as const;

const DIFFICULTIES = [
  { key: "EASY", label: "Dễ" },
  { key: "MEDIUM", label: "Trung bình" },
  { key: "HARD", label: "Khó" },
] as const;

function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

function formatNumber(value: number): string {
  return value.toLocaleString("vi-VN");
}

function WeightsPanel({ knowledge }: { knowledge: KnowledgeResponse }) {
  const entries = (Object.keys(WEIGHT_LABELS) as (keyof RecommendationWeights)[]).map((key) => ({
    key,
    value: knowledge.weightsInUse[key] ?? 0,
  }));
  const max = Math.max(...entries.map((e) => e.value), 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base">Trọng số đang dùng</CardTitle>
            <CardDescription>Mức ảnh hưởng của từng yếu tố khi xếp hạng công thức gợi ý</CardDescription>
          </div>
          <Badge variant={knowledge.activeModelVersion === null ? "secondary" : "default"}>
            {knowledge.activeModelVersion === null ? "Mặc định" : `Model v${knowledge.activeModelVersion}`}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {entries.map(({ key, value }) => (
          <div key={key} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <div className="min-w-0">
                <span className={cn("text-sm font-medium", value === max && max > 0 && "text-primary")}>
                  {WEIGHT_LABELS[key].label}
                </span>
                <span className="ml-2 hidden text-xs text-muted-foreground sm:inline">{WEIGHT_LABELS[key].hint}</span>
              </div>
              <span className="text-sm font-semibold tabular-nums">{formatPercent(value)}</span>
            </div>
            <Progress value={value * 100} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function SkillFitMatrix({ skillFit }: { skillFit: SkillFitEntry[] }) {
  const lookup = new Map(skillFit.map((e) => [`${e.skillLevel}|${e.difficulty}`, e.fit]));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Độ hợp trình độ – độ khó</CardTitle>
        <CardDescription>Màu càng đậm, công thức ở độ khó đó càng hợp với người dùng ở trình độ đó</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-[auto_repeat(3,minmax(0,1fr))] gap-2">
          <span />
          {DIFFICULTIES.map((d) => (
            <span key={d.key} className="text-center text-xs font-medium text-muted-foreground">
              {d.label}
            </span>
          ))}
          {SKILL_LEVELS.map((level) => (
            <div key={level.key} className="contents">
              <span className="self-center pr-2 text-sm font-medium">{level.label}</span>
              {DIFFICULTIES.map((d) => {
                const fit = lookup.get(`${level.key}|${d.key}`);
                if (fit === undefined) {
                  return (
                    <div
                      key={d.key}
                      className="flex h-14 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground"
                    >
                      –
                    </div>
                  );
                }
                const strength = Math.min(Math.max(fit, 0), 1);
                return (
                  <div
                    key={d.key}
                    className={cn(
                      "flex h-14 items-center justify-center rounded-lg border text-sm font-semibold tabular-nums transition-colors",
                      strength >= 0.55 ? "text-primary-foreground" : "text-foreground",
                    )}
                    style={{
                      backgroundColor: `color-mix(in oklch, var(--primary) ${Math.round(8 + strength * 92)}%, transparent)`,
                    }}
                    title={`${level.label} × ${d.label}: ${formatPercent(fit)}`}
                  >
                    {formatPercent(fit)}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function LearnedHobbiesPanel({ knowledge }: { knowledge: KnowledgeResponse }) {
  const hobbies = knowledge.learnedHobbies;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Sở thích đã học được</CardTitle>
        <CardDescription>
          Loại bánh người dùng mỗi sở thích hay thích hơn mức trung bình. "×1.8" nghĩa là thích nhiều gấp 1,8 lần.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {hobbies.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <IconCircle icon={Sparkles} size="lg" />
            <p className="text-sm text-muted-foreground">Chưa có sở thích nào đủ dữ liệu để học (cần ≥5 lượt thích).</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {hobbies.map((hobby) => (
              <div key={hobby.hobby} className="flex flex-col gap-3 rounded-lg border p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-medium">{hobby.hobby}</p>
                  <Badge variant="outline" className="shrink-0 gap-1">
                    <Heart className="h-3 w-3" />
                    {formatNumber(hobby.likes)}
                  </Badge>
                </div>
                {hobby.categories.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Chưa đủ dữ liệu để học (cần ≥5 lượt thích).</p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {hobby.categories.map((category, index) => (
                      <li key={category.category ?? `unknown-${index}`} className="flex flex-col gap-1.5">
                        <div className="flex items-baseline justify-between gap-2 text-sm">
                          <span className={cn("truncate", category.category === null && "italic text-muted-foreground")}>
                            {category.category ?? "(Danh mục không xác định)"}
                          </span>
                          <span className="shrink-0 tabular-nums text-muted-foreground">
                            <span className="font-medium text-foreground">×{category.lift.toFixed(1)}</span> ·{" "}
                            {formatPercent(category.score)}
                          </span>
                        </div>
                        <Progress value={category.score * 100} className="h-1.5" />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function KnowledgeLoadingState() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <LinesSkeleton lines={2} className="h-4 w-48" />
          </CardHeader>
          <CardContent>
            <LinesSkeleton lines={5} className="h-8 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <LinesSkeleton lines={2} className="h-4 w-48" />
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-2">
            {Array.from({ length: 9 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-lg" />
            ))}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <LinesSkeleton lines={2} className="h-4 w-56" />
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <ListItemCardSkeleton key={i} items={3} />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export default function RecommendationKnowledgePage() {
  const [knowledge, setKnowledge] = useState<KnowledgeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    recommendationApiService
      .getKnowledge()
      .then((data) => {
        if (!cancelled) setKnowledge(data);
      })
      .catch(() => {
        if (!cancelled) setError("Không thể tải kho tri thức gợi ý. Vui lòng thử lại.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const reload = () => setReloadKey((k) => k + 1);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Kho tri thức gợi ý"
        description="Tri thức đã lưu sẵn và tự học được mà hệ thống dùng để gợi ý công thức. Dữ liệu có thể trễ tối đa 5 phút."
        actions={
          <>
            <Button variant="outline" onClick={reload} disabled={isLoading}>
              <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
              Làm mới
            </Button>
            <Button asChild>
              <Link to={ROUTES.ADMIN.recommendationTraining}>
                <Cpu className="h-4 w-4" />
                Huấn luyện model
              </Link>
            </Button>
          </>
        }
      />

      {isLoading && <KnowledgeLoadingState />}

      {!isLoading && error && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" onClick={reload}>
              <RefreshCw className="h-4 w-4" />
              Thử lại
            </Button>
          </CardContent>
        </Card>
      )}

      {!isLoading && !error && knowledge && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            <StatCard
              label="Nguyên liệu"
              value={formatNumber(knowledge.ingredients)}
              icon={Carrot}
              description="Trong các công thức đã publish"
            />
            <StatCard
              label="Tên gọi khác"
              value={formatNumber(knowledge.ingredientAliases)}
              icon={Tags}
              description="Alias giúp nhận diện nguyên liệu"
            />
            <StatCard label="Công thức đã publish" value={formatNumber(knowledge.publishedRecipes)} icon={BookOpen} />
            <StatCard
              label="Lượt thích"
              value={formatNumber(knowledge.likes)}
              icon={Heart}
              description="Bookmark + đánh giá 4–5★"
            />
            <StatCard
              label="Model đang dùng"
              value={knowledge.activeModelVersion === null ? "Mặc định" : `v${knowledge.activeModelVersion}`}
              icon={Cpu}
              description={knowledge.activeModelVersion === null ? "Chưa có model huấn luyện" : "Model đã huấn luyện"}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <WeightsPanel knowledge={knowledge} />
            <SkillFitMatrix skillFit={knowledge.skillFit} />
          </div>

          <LearnedHobbiesPanel knowledge={knowledge} />
        </>
      )}
    </div>
  );
}
