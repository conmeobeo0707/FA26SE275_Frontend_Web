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
import { TREND_TONE_CLASS } from "@/lib/statusStyles";
import { cn } from "@/lib/utils";
import { recommendationApiService } from "@/services/recommendationApiService";
import type { RecommendationEvalMetrics, TrainingResponse } from "@/types";

const METRIC_ROWS: { key: keyof RecommendationEvalMetrics; label: string }[] = [
  { key: "hitRate", label: "Hit rate" },
  { key: "mrr", label: "MRR" },
  { key: "coverage", label: "Coverage" },
];

const K_MIN = 1;
const K_MAX = 20;

function getTrainErrorMessage(err: unknown): string {
  if (!isAxiosError(err)) return "Huấn luyện model thất bại. Vui lòng thử lại.";
  const status = err.response?.status;
  const code: string | undefined = err.response?.data?.code;
  const message: string | undefined = err.response?.data?.message;
  if (code === "NOT_ENOUGH_TRAINING_DATA") return message || "Chưa đủ dữ liệu để huấn luyện model.";
  if (code === "INVALID_K") return `Top-k phải nằm trong khoảng ${K_MIN}–${K_MAX}.`;
  if (code === "TRAINING_FAILED" || status === 422) {
    return "Huấn luyện không ra kết quả, hệ thống giữ trọng số hiện tại.";
  }
  if (err.code === "ECONNABORTED") return "Huấn luyện quá lâu, đã hết thời gian chờ. Vui lòng thử lại sau.";
  if (status === 403) return "Bạn không có quyền huấn luyện model.";
  return "Huấn luyện model thất bại. Vui lòng thử lại.";
}

export default function RecommendationModelTraining() {
  const [k, setK] = useState(10);
  const [isTraining, setIsTraining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrainingResponse | null>(null);

  const isKValid = Number.isInteger(k) && k >= K_MIN && k <= K_MAX;

  async function handleTrain() {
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
      setError(getTrainErrorMessage(err));
    } finally {
      setIsTraining(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Huấn luyện model gợi ý"
        description="Học lại trọng số 5 đặc trưng (content, skill, hobby, collaborative, quality) từ lượt bookmark/đánh giá 4-5★ thật. Model mới chỉ được kích hoạt nếu tốt hơn trọng số mặc định."
      />

      <Card>
        <CardContent className="flex items-end gap-4 py-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="train-k">Top-k đánh giá</Label>
            <Input
              id="train-k"
              type="number"
              min={K_MIN}
              max={K_MAX}
              value={k}
              onChange={(event) => setK(Number(event.target.value))}
              className="w-24"
            />
          </div>
          <Button onClick={handleTrain} disabled={isTraining || !isKValid}>
            {isTraining ? "Đang huấn luyện..." : "Huấn luyện"}
          </Button>
        </CardContent>
        {!isKValid && (
          <p className="px-6 pb-4 text-sm text-destructive">Top-k phải là số nguyên từ {K_MIN} đến {K_MAX}.</p>
        )}
      </Card>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {result && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="py-4">
                <p className="text-sm text-muted-foreground">Trạng thái</p>
                <Badge variant={result.active ? "default" : "secondary"} className="mt-1">
                  {result.active ? `Đã kích hoạt model v${result.modelVersion}` : "Chưa kích hoạt"}
                </Badge>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4">
                <p className="text-sm text-muted-foreground">Phiên bản model</p>
                <p className="text-2xl font-semibold">v{result.modelVersion}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4">
                <p className="text-sm text-muted-foreground">Mẫu huấn luyện</p>
                <p className="text-2xl font-semibold">
                  {result.positiveSamples}/{result.trainingSamples}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4">
                <p className="text-sm text-muted-foreground">Customer kiểm tra</p>
                <p className="text-2xl font-semibold">{result.testCustomers}</p>
              </CardContent>
            </Card>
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

          <Card>
            <CardHeader>
              <CardTitle className="text-base">So sánh với baseline (k={result.k})</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Chỉ số</TableHead>
                    <TableHead className="text-right">Baseline</TableHead>
                    <TableHead className="text-right">Trọng số mặc định</TableHead>
                    <TableHead className="text-right">Vừa học</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {METRIC_ROWS.map(({ key, label }) => (
                    <TableRow key={key}>
                      <TableCell className="font-medium">{label}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{result.baseline[key].toFixed(3)}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{result.defaultWeights[key].toFixed(3)}</TableCell>
                      <TableCell className="text-right font-medium">{result.trained[key].toFixed(3)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {result.note &&
            (result.active ? (
              <p className="text-sm text-muted-foreground">{result.note}</p>
            ) : (
              <p className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
                {result.note}
              </p>
            ))}
        </>
      )}
    </div>
  );
}
