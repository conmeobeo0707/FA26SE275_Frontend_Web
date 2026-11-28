import { useEffect, useState } from "react";
import { CornerDownRight, MessageCircle, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { recipeApiService } from "@/services/recipeApiService";
import { recipeCommentService } from "@/services/recipeCommentService";
import { fetchAllPages } from "@/services/pageParams";
import type { ApiRecipe, ApiRecipeComment } from "@/types";

function formatDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export default function CommentManagement() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<ApiRecipe[]>([]);
  // Top-level comments only; backend models a reply as a second comment
  // with `parentId` set, not a field on the original comment.
  const [comments, setComments] = useState<ApiRecipeComment[]>([]);
  const [repliesByParentId, setRepliesByParentId] = useState<Record<string, ApiRecipeComment>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setIsLoading(true);

    fetchAllPages((params) => recipeApiService.search({ userId: user.id, ...params }))
      .then(async (ownRecipes) => {
        if (cancelled) return;
        setRecipes(ownRecipes);
        const commentLists = await Promise.all(
          ownRecipes.map((recipe) => fetchAllPages((params) => recipeCommentService.listByRecipe(recipe.id, undefined, params))),
        );
        if (cancelled) return;
        const allComments = commentLists.flat();
        const topLevel: ApiRecipeComment[] = [];
        const replies: Record<string, ApiRecipeComment> = {};
        for (const comment of allComments) {
          if (comment.parentId) {
            replies[comment.parentId] = comment;
          } else {
            topLevel.push(comment);
          }
        }
        topLevel.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setComments(topLevel);
        setRepliesByParentId(replies);
      })
      .catch(() => {
        if (!cancelled) setError("Không thể tải bình luận. Vui lòng thử lại.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  async function handleReply(comment: ApiRecipeComment) {
    const content = drafts[comment.id]?.trim();
    if (!content) return;
    setIsSubmitting((current) => ({ ...current, [comment.id]: true }));
    setError(null);
    try {
      const reply = await recipeCommentService.create({ recipeId: comment.recipeId, content, parentId: comment.id });
      setRepliesByParentId((current) => ({ ...current, [comment.id]: reply }));
      setDrafts((current) => ({ ...current, [comment.id]: "" }));
    } catch {
      setError("Không thể gửi phản hồi. Vui lòng thử lại.");
    } finally {
      setIsSubmitting((current) => ({ ...current, [comment.id]: false }));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Quản lý bình luận" description="Xem và phản hồi các bình luận trên công thức của bạn." />
      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-4">
        {isLoading &&
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="flex gap-3 p-4">
                <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              </CardContent>
            </Card>
          ))}

        {!isLoading && comments.length === 0 && !error && (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-16 text-center text-muted-foreground">
            <MessageCircle className="h-8 w-8" />
            <p className="text-sm">Chưa có bình luận nào.</p>
          </div>
        )}

        {!isLoading &&
          comments.map((comment) => {
            const recipe = recipes.find((item) => item.id === comment.recipeId);
            const reply = repliesByParentId[comment.id];
            const name = comment.user?.fullName ?? `Người dùng ${comment.userId}`;
            const draft = drafts[comment.id] ?? "";
            return (
              <Card key={comment.id} className="transition-shadow hover:shadow-md">
                <CardContent className="space-y-4 p-4">
                  <div className="flex gap-3">
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarImage src={comment.user?.avatarUrl} alt={name} />
                      <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-sm font-semibold">{name}</span>
                        <span className="text-xs text-muted-foreground">{formatDate(comment.createdAt)}</span>
                        <Badge variant={reply ? "secondary" : "outline"} className="ml-auto">
                          {reply ? "Đã phản hồi" : "Chưa phản hồi"}
                        </Badge>
                      </div>
                      {recipe && <p className="mt-0.5 text-xs text-muted-foreground">Công thức: {recipe.title}</p>}
                      <p className="mt-2 whitespace-pre-wrap wrap-break-word text-sm">{comment.content}</p>
                    </div>
                  </div>

                  {reply ? (
                    <div className="ml-6 flex gap-2 rounded-lg border-l-2 border-primary bg-muted/60 p-3 text-sm sm:ml-12">
                      <CornerDownRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <p className="font-medium">
                          Phản hồi của bạn
                          <span className="ml-2 text-xs font-normal text-muted-foreground">{formatDate(reply.createdAt)}</span>
                        </p>
                        <p className="mt-1 whitespace-pre-wrap wrap-break-word text-muted-foreground">{reply.content}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="ml-0 flex flex-col gap-2 sm:ml-12">
                      <Textarea
                        rows={2}
                        placeholder="Viết phản hồi..."
                        value={draft}
                        onChange={(event) => setDrafts((current) => ({ ...current, [comment.id]: event.target.value }))}
                      />
                      <div className="flex justify-end">
                        <Button size="sm" disabled={isSubmitting[comment.id] || !draft.trim()} onClick={() => handleReply(comment)}>
                          <Send className="mr-1.5 h-4 w-4" />
                          {isSubmitting[comment.id] ? "Đang gửi..." : "Phản hồi"}
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
      </div>
    </div>
  );
}
