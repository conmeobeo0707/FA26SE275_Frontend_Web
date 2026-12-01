import { useState } from "react";
import { isAxiosError } from "axios";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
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
    if (!isKValid) return;
    setIsTraining(true);
    setError(null);
    try {
      const response = await recommendationApiService.trainModel(k);
      setResult(response);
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

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Trọng số đã học</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {Object.entries(result.weights).map(([key, value]) => (
                  <Badge key={key} variant="outline">
                    {key}: {value.toFixed(2)}
                  </Badge>
                ))}
              </div>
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
