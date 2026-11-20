import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { recommendationApiService } from "@/services/recommendationApiService";
import type { KnowledgeResponse } from "@/types";

function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="py-4">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}

export default function RecommendationKnowledge() {
  const [knowledge, setKnowledge] = useState<KnowledgeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Kho tri thức gợi ý"
        description="Tri thức đã lưu sẵn và tự học được mà hệ thống dùng để gợi ý công thức. Dữ liệu có thể trễ tối đa 5 phút."
      />

      {isLoading && <p className="py-12 text-center text-sm text-muted-foreground">Đang tải...</p>}
      {error && <p className="py-4 text-center text-sm text-destructive">{error}</p>}

      {!isLoading && !error && knowledge && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Nguyên liệu trong danh mục" value={knowledge.activeCatalogIngredients} />
            <StatCard label="Tên gọi khác (alias)" value={knowledge.ingredientAliases} />
            <StatCard label="Tỉ lệ nguyên liệu đã nối" value={formatPercent(knowledge.linkedIngredientRatio)} />
            <StatCard label="Công thức đã publish" value={knowledge.publishedRecipes} />
            <StatCard label="Lượt thích (bookmark + 4-5★)" value={knowledge.likes} />
            <StatCard
              label="Model đang dùng"
              value={knowledge.activeModelVersion === null ? "Trọng số mặc định" : `v${knowledge.activeModelVersion}`}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Trọng số đang dùng</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {Object.entries(knowledge.weightsInUse).map(([key, value]) => (
                  <Badge key={key} variant="outline">
                    {key}: {value.toFixed(2)}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Độ hợp trình độ – độ khó (skill fit)</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Trình độ</TableHead>
                    <TableHead>Độ khó</TableHead>
                    <TableHead className="text-right">Độ hợp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {knowledge.skillFit.map((entry, index) => (
                    <TableRow key={`${entry.skillLevel}-${entry.difficulty}-${index}`}>
                      <TableCell className="font-medium">{entry.skillLevel}</TableCell>
                      <TableCell>{entry.difficulty}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{formatPercent(entry.fit)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Sở thích đã học được</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {knowledge.learnedHobbies.length === 0 && (
                <p className="text-sm text-muted-foreground">Chưa có sở thích nào đủ dữ liệu để học (cần ≥5 lượt thích).</p>
              )}
              {knowledge.learnedHobbies.map((hobby) => (
                <div key={hobby.hobby} className="rounded-md border p-3">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{hobby.hobby}</p>
                    <span className="text-xs text-muted-foreground">{hobby.likes} lượt thích</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {hobby.categories.map((category) => (
                      <Badge key={category.category} variant="secondary">
                        {category.category} · x{category.lift.toFixed(1)} · {formatPercent(category.score)}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
