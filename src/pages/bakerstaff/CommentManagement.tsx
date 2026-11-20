import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { recipeApiService } from "@/services/recipeApiService";
import { recipeCommentService } from "@/services/recipeCommentService";
import { fetchAllPages } from "@/services/pageParams";
import type { ApiRecipe, ApiRecipeComment } from "@/types";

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

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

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
        setComments(topLevel);
        setRepliesByParentId(replies);
      })
      .catch(() => {
        if (!cancelled) setError("Không thể tải bình luận. Vui lòng thử lại.");
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  async function handleReply(comment: ApiRecipeComment) {
    const content = drafts[comment.id];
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
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-col gap-4">
        {comments.length === 0 && <p className="text-sm text-muted-foreground">Chưa có bình luận nào.</p>}
        {comments.map((comment) => {
          const recipe = recipes.find((item) => item.id === comment.recipeId);
          const reply = repliesByParentId[comment.id];
          return (
            <Card key={comment.id}>
              <CardContent className="space-y-3 p-4">
                <div>
                  <p className="text-xs text-muted-foreground">{recipe?.title}</p>
                  <p className="text-sm font-medium">{comment.user?.full_name ?? `Người dùng ${comment.userId}`}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{comment.content}</p>
                </div>
                {reply ? (
                  <div className="rounded-lg bg-muted p-3 text-sm">
                    <p className="font-medium">Phản hồi của bạn</p>
                    <p className="mt-1 text-muted-foreground">{reply.content}</p>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Viết phản hồi..."
                      value={drafts[comment.id] ?? ""}
                      onChange={(event) => setDrafts((current) => ({ ...current, [comment.id]: event.target.value }))}
                    />
                    <Button size="sm" disabled={isSubmitting[comment.id]} onClick={() => handleReply(comment)}>
                      Phản hồi
                    </Button>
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
