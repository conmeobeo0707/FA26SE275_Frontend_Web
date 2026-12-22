import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  Database,
  Heart,
  Library,
  Loader2,
  Play,
  Users,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { LinesSkeleton, StatCardSkeleton, TableRowsSkeleton } from "@/components/ui/skeleton-patterns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IconCircle } from "@/components/common/IconCircle";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { ROUTES } from "@/config/routes";
import { logUnmappedApiError } from "@/lib/apiError";
import { TREND_TONE_CLASS } from "@/lib/statusStyles";
import { cn } from "@/lib/utils";
import { recommendationApiService } from "@/services/recommendationApiService";
import type { KnowledgeResponse, RecommendationEvalMetrics, RecommendationWeights, TrainingResponse } from "@/types";

const K_MIN = 1;
const K_MAX = 20;

const WEIGHT_LABELS: Record<keyof RecommendationWeights, string> = {
  content: "Nội dung",
  skill: "Trình độ",
  hobby: "Sở thích",
  collaborative: "Cộng tác",
  quality: "Chất lượng",
};
const WEIGHT_KEYS = Object.keys(WEIGHT_LABELS) as (keyof RecommendationWeights)[];

const METRIC_ROWS: { key: keyof RecommendationEvalMetrics; label: (k: number) => string; hint: string }[] = [
  { key: "hitRate", label: (k) => `Hit@${k}`, hint: "Tỉ lệ người dùng có món đã thích nằm trong top-k" },
  { key: "mrr", label: () => "MRR", hint: "Món đã thích xếp càng cao càng tốt" },
  { key: "coverage", label: () => "Coverage", hint: "Tỉ lệ công thức từng được gợi ý" },
];

function getMetricColumns(result: TrainingResponse) {
  const columns = [
    { label: "Baseline", metrics: result.baseline },
    { label: "Mặc định", metrics: result.defaultWeights },
  ];
  // Không có comparedWithVersion nghĩa là đang so với trọng số mặc định, đã có cột riêng.
  if (result.current && result.comparedWithVersion != null) {
    const prefix = result.active ? "Model trước" : "Đang dùng";
    columns.push({ label: `${prefix} (v${result.comparedWithVersion})`, metrics: result.current });
  }
  columns.push({ label: "Model mới", metrics: result.trained });
  return columns;
}

function formatPercent(ratio: number, digits = 1): string {
  return `${(ratio * 100).toFixed(digits)}%`;
}

/** The BE only gives the counts inside its English message: "need 20 customers … (have 5) and 100 liked … (have 40)". */
function notEnoughDataMessage(message: string | undefined): string {
  const counts = message?.match(/need (\d+) customers.*?\(have (\d+)\) and (\d+) liked.*?\(have (\d+)\)/);
  if (!counts) return "Chưa đủ dữ liệu để huấn luyện model.";
  const [, needCustomers, customers, needLikes, likes] = counts;
  return `Chưa đủ dữ liệu để huấn luyện: cần ${needCustomers} khách có từ 3 công thức yêu thích trở lên (hiện có ${customers}) và ${needLikes} lượt yêu thích để học (hiện có ${likes}).`;
}

function getTrainErrorMessage(err: unknown): string {
  if (!isAxiosError(err)) return "Huấn luyện model thất bại. Vui lòng thử lại.";
  const status = err.response?.status;
  const code: string | undefined = err.response?.data?.code;
  const message: string | undefined = err.response?.data?.message;
  if (code === "NOT_ENOUGH_TRAINING_DATA") return notEnoughDataMessage(message);
  if (code === "INVALID_K") return `Top-k phải nằm trong khoảng ${K_MIN}–${K_MAX}.`;
  if (code === "TRAINING_FAILED" || status === 422) {
    return "Huấn luyện không ra kết quả, hệ thống giữ trọng số hiện tại.";
  }
  if (err.code === "ECONNABORTED") return "Huấn luyện quá lâu, đã hết thời gian chờ. Vui lòng thử lại sau.";
  if (status === 403) return "Bạn không có quyền huấn luyện model.";
  logUnmappedApiError(err);
  return "Huấn luyện model thất bại. Vui lòng thử lại.";
}

function WeightBars({ weights, previous }: { weights: RecommendationWeights; previous?: RecommendationWeights }) {
  return (
    <div className="flex flex-col gap-4">
      {WEIGHT_KEYS.map((key) => {
        const value = weights[key] ?? 0;
        const before = previous?.[key];
        const delta = before === undefined ? null : value - before;
        return (
          <div key={key} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium">{WEIGHT_LABELS[key]}</span>
              <span className="tabular-nums">
                <span className="font-semibold">{formatPercent(value, 0)}</span>
                {delta !== null && Math.abs(delta) >= 0.005 && (
                  <span className={cn("ml-2 text-xs", delta > 0 ? TREND_TONE_CLASS.up : "text-muted-foreground")}>
                    {delta > 0 ? "+" : "−"}
                    {formatPercent(Math.abs(delta), 0)}
                  </span>
                )}
              </span>
            </div>
            <Progress value={value * 100} />
          </div>
        );
      })}
    </div>
  );
}

function CurrentModelCard({ knowledge, isLoading }: { knowledge: KnowledgeResponse | null; isLoading: boolean }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base">Model đang dùng</CardTitle>
            <CardDescription>Trọng số hệ thống đang dùng để xếp hạng gợi ý</CardDescription>
          </div>
          {isLoading ? (
            <Skeleton className="h-5 w-20 rounded-full" />
          ) : (
            knowledge && (
              <Badge variant={knowledge.activeModelVersion === null ? "secondary" : "default"}>
                {knowledge.activeModelVersion === null ? "Mặc định" : `Model v${knowledge.activeModelVersion}`}
              </Badge>
            )
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <LinesSkeleton lines={5} className="h-7 w-full" />
        ) : knowledge ? (
          <WeightBars weights={knowledge.weightsInUse} />
        ) : (
          <p className="text-sm text-muted-foreground">Không tải được thông tin model hiện tại.</p>
        )}
      </CardContent>
    </Card>
  );
}

function TrainingResultSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Skeleton className="h-16 w-full rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <LinesSkeleton lines={2} className="h-4 w-48" />
          </CardHeader>
          <CardContent className="p-0">
            <TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} rows={3} />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <LinesSkeleton lines={2} className="h-4 w-40" />
          </CardHeader>
          <CardContent>
            <LinesSkeleton lines={5} className="h-7 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function TrainingResult({ result, previousWeights }: { result: TrainingResponse; previousWeights?: RecommendationWeights }) {
  const columns = getMetricColumns(result);

  return (
    <div className="flex flex-col gap-6">
      <div
        className={cn(
          "flex items-start gap-3 rounded-lg border px-4 py-3",
          result.active ? "border-success/30 bg-success/10 text-success" : "border-warning/30 bg-warning/10 text-warning",
        )}
      >
        {result.active ? (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
        ) : (
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        )}
        <div className="flex flex-col gap-0.5">
          <p className="font-medium">
            {result.active
              ? `Đã kích hoạt model v${result.modelVersion}`
              : `Model v${result.modelVersion} đã được lưu nhưng chưa kích hoạt`}
          </p>
          {result.note && <p className="text-sm opacity-90">{result.note}</p>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Phiên bản"
          value={`v${result.modelVersion}`}
          icon={Cpu}
          description={result.active ? "Đang được sử dụng" : "Không được sử dụng"}
        />
        <StatCard
          label="Mẫu huấn luyện"
          value={result.trainingSamples.toLocaleString("vi-VN")}
          icon={Database}
          description="Gồm cả mẫu thích và không thích"
        />
        <StatCard
          label="Mẫu thích"
          value={result.positiveSamples.toLocaleString("vi-VN")}
          icon={Heart}
          description={
            result.trainingSamples > 0
              ? `${formatPercent(result.positiveSamples / result.trainingSamples, 0)} tổng số mẫu`
              : undefined
          }
        />
        <StatCard
          label="Customer kiểm tra"
          value={result.testCustomers.toLocaleString("vi-VN")}
          icon={Users}
          description={`Loss cuối: ${result.finalLoss.toFixed(4)}`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">So sánh hiệu quả (k = {result.k})</CardTitle>
            <CardDescription>Giá trị tốt nhất mỗi chỉ số được tô đậm</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Chỉ số</TableHead>
                  {columns.map((col) => (
                    <TableHead key={col.label} className="text-right last:pr-6">
                      {col.label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {METRIC_ROWS.map((row) => {
                  const values = columns.map((col) => col.metrics[row.key]);
                  const best = Math.max(...values);
                  return (
                    <TableRow key={row.key}>
                      <TableCell className="pl-6">
                        <p className="font-medium">{row.label(result.k)}</p>
                        <p className="text-xs text-muted-foreground">{row.hint}</p>
                      </TableCell>
                      {values.map((value, i) => (
                        <TableCell
                          key={columns[i].label}
                          className={cn(
                            "text-right tabular-nums last:pr-6",
                            value === best ? "font-semibold text-primary" : "text-muted-foreground",
                          )}
                        >
                          {formatPercent(value)}
                        </TableCell>
                      ))}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Trọng số vừa học</CardTitle>
            <CardDescription>
              {previousWeights ? "Chênh lệch so với trọng số đang dùng trước khi huấn luyện" : "Tổng các trọng số bằng 100%"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WeightBars weights={result.weights} previous={previousWeights} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function RecommendationModelTrainingPage() {
  const [k, setK] = useState(10);
  const [isTraining, setIsTraining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrainingResponse | null>(null);
  const [previousWeights, setPreviousWeights] = useState<RecommendationWeights | undefined>();

  const [knowledge, setKnowledge] = useState<KnowledgeResponse | null>(null);
  const [isKnowledgeLoading, setIsKnowledgeLoading] = useState(true);

  const loadKnowledge = useCallback(async () => {
    setIsKnowledgeLoading(true);
    try {
      setKnowledge(await recommendationApiService.getKnowledge());
    } catch {
      setKnowledge(null);
    } finally {
      setIsKnowledgeLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadKnowledge();
  }, [loadKnowledge]);

  const isKValid = Number.isInteger(k) && k >= K_MIN && k <= K_MAX;

  async function handleTrain() {
    if (!isKValid) return;
    setIsTraining(true);
    setError(null);
    setResult(null);
    setPreviousWeights(knowledge?.weightsInUse);
    try {
      const response = await recommendationApiService.trainModel(k);
      setResult(response);
      if (response.active) {
        toast.success(`Đã kích hoạt model v${response.modelVersion}`);
        void loadKnowledge();
      } else {
        toast.warning(`Model v${response.modelVersion} không tốt hơn, giữ trọng số hiện tại`);
      }
    } catch (err) {
      const message = getTrainErrorMessage(err);
      setError(message);
      toast.error(message);
    } finally {
      setIsTraining(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Huấn luyện model gợi ý"
        description="Học lại trọng số 5 yếu tố gợi ý từ lượt bookmark và đánh giá 4–5★ thật. Model mới chỉ được kích hoạt nếu tốt hơn trọng số đang dùng."
        actions={
          <Button variant="outline" asChild>
            <Link to={ROUTES.ADMIN.recommendationKnowledge}>
              <Library className="h-4 w-4" />
              Xem kho tri thức
            </Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Chạy huấn luyện</CardTitle>
            <CardDescription>
              Cần ít nhất 20 customer, mỗi người ≥3 lượt thích và tổng ≥100 lượt thích. Quá trình có thể mất tới 2 phút.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="train-k">Số món dùng để kiểm tra</Label>
              <Input
                id="train-k"
                type="number"
                min={K_MIN}
                max={K_MAX}
                value={Number.isNaN(k) ? "" : k}
                onChange={(event) => setK(event.target.valueAsNumber)}
                disabled={isTraining}
                aria-invalid={!isKValid}
                className="w-32"
              />
              {isKValid ? (
                <p className="text-xs text-muted-foreground">
                  Kiểm tra món khách thích gần nhất có nằm trong N gợi ý đầu không (1–20, mặc định 10). Không đổi số món khách thấy. (Hit@k)
                </p>
              ) : (
                <p className="text-xs text-destructive">
                  Top-k phải là số nguyên từ {K_MIN} đến {K_MAX}.
                </p>
              )}
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <Button onClick={handleTrain} disabled={isTraining || !isKValid} className="self-start">
              {isTraining ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {isTraining ? "Đang huấn luyện..." : "Huấn luyện"}
            </Button>
          </CardContent>
        </Card>

        <CurrentModelCard knowledge={knowledge} isLoading={isKnowledgeLoading} />
      </div>

      {isTraining && <TrainingResultSkeleton />}

      {!isTraining && result && <TrainingResult result={result} previousWeights={previousWeights} />}

      {!isTraining && !result && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <IconCircle icon={BrainCircuit} size="lg" />
            <p className="font-medium">Chưa có kết quả huấn luyện</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Bấm "Huấn luyện" để học trọng số mới. Kết quả sẽ so sánh model mới với baseline và trọng số mặc định.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
