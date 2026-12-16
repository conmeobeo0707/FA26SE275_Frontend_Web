import { useEffect, useState } from "react";
import { CornerDownRight, MessageCircle, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { getRecipeErrorMessage } from "@/lib/apiError";
import { formatInstant } from "@/lib/format";
import { recipeApiService } from "@/services/recipeApiService";
import { recipeCommentService } from "@/services/recipeCommentService";
import { fetchAllPages } from "@/services/pageParams";
import { COMMENT_MAX_LENGTH, type ApiRecipeComment, type ApiRecipeSummary } from "@/types";

function formatCommentTime(value?: string) {
  if (!value) return "";
  try {
    return formatInstant(value);
  } catch {
    // Unparseable timestamp: show nothing rather than crash the comment list.
    return "";
  }
}

export default function CommentManagementPage() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<ApiRecipeSummary[]>([]);
  // Root comments only; the BE models a reply as a second comment with `parentId` set. One reply is
  // shown per root: the baker's own if there is one, otherwise the latest.
  const [comments, setComments] = useState<ApiRecipeComment[]>([]);
  const [repliesByParentId, setRepliesByParentId] = useState<Record<string, ApiRecipeComment>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // Editing/deleting is limited to the baker's own replies (the BE only lets the author or an ADMIN do either).
  const [editingReplyParentId, setEditingReplyParentId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ parentId: string; reply: ApiRecipeComment } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setIsLoading(true);

    fetchAllPages((params) => recipeApiService.search({ userId: user.id, ...params }))
      .then(async (ownRecipes) => {
        if (cancelled) return;
        setRecipes(ownRecipes);
        const threads = await Promise.all(ownRecipes.map((recipe) => recipeCommentService.listThreadsByRecipe(recipe.id)));
        if (cancelled) return;
        const topLevel = threads.flatMap((thread) => thread.roots);
        const replies: Record<string, ApiRecipeComment> = {};
        for (const thread of threads) {
          for (const [parentId, list] of Object.entries(thread.repliesByParentId)) {
            const visible = list.filter((reply) => !reply.deleted);
            const shown = visible.find((reply) => reply.userId === user.id) ?? visible[visible.length - 1];
            if (shown) replies[parentId] = shown;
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
    } catch (err) {
      setError(getRecipeErrorMessage(err, "Không thể gửi phản hồi. Vui lòng thử lại."));
    } finally {
      setIsSubmitting((current) => ({ ...current, [comment.id]: false }));
    }
  }

  function startEdit(parentId: string, reply: ApiRecipeComment) {
    setEditingReplyParentId(parentId);
    setEditDraft(reply.content);
    setError(null);
  }

  async function handleSaveEdit(parentId: string, reply: ApiRecipeComment) {
    const content = editDraft.trim();
    if (!content) return;
    setIsSavingEdit(true);
    setError(null);
    try {
      const updated = await recipeCommentService.update(reply.id, { content });
      setRepliesByParentId((current) => ({ ...current, [parentId]: updated }));
      setEditingReplyParentId(null);
    } catch (err) {
      setError(getRecipeErrorMessage(err, "Không thể cập nhật phản hồi. Vui lòng thử lại."));
    } finally {
      setIsSavingEdit(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError(null);
    try {
      await recipeCommentService.remove(deleteTarget.reply.id);
      setRepliesByParentId((current) => {
        const next = { ...current };
        delete next[deleteTarget.parentId];
        return next;
      });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteTarget(null);
      setError(getRecipeErrorMessage(err, "Không thể xóa phản hồi. Vui lòng thử lại."));
    } finally {
      setIsDeleting(false);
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
                        <span className="text-xs text-muted-foreground">{formatCommentTime(comment.createdAt)}</span>
                        <Badge variant={reply ? "secondary" : "outline"} className="ml-auto">
                          {comment.deleted ? "Đã xóa" : reply ? "Đã phản hồi" : "Chưa phản hồi"}
                        </Badge>
                      </div>
                      {recipe && <p className="mt-0.5 text-xs text-muted-foreground">Công thức: {recipe.title}</p>}
                      <p
                        className={`mt-2 whitespace-pre-wrap wrap-break-word text-sm ${comment.deleted ? "italic text-muted-foreground" : ""}`}
                      >
                        {comment.content}
                      </p>
                    </div>
                  </div>

                  {reply ? (
                    <div className="ml-6 flex gap-2 rounded-lg border-l-2 border-primary bg-muted/60 p-3 text-sm sm:ml-12">
                      <CornerDownRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2">
                          <p className="font-medium">
                            {reply.userId === user?.id ? "Phản hồi của bạn" : reply.user?.fullName ?? "Phản hồi"}
                            <span className="ml-2 text-xs font-normal text-muted-foreground">{formatCommentTime(reply.createdAt)}</span>
                          </p>
                          {reply.userId === user?.id && editingReplyParentId !== comment.id && (
                            <div className="ml-auto flex gap-1">
                              <Button size="sm" variant="ghost" onClick={() => startEdit(comment.id, reply)}>
                                Sửa
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive"
                                onClick={() => setDeleteTarget({ parentId: comment.id, reply })}
                              >
                                Xóa
                              </Button>
                            </div>
                          )}
                        </div>
                        {editingReplyParentId === comment.id ? (
                          <div className="mt-2 flex flex-col gap-2">
                            <Textarea
                              aria-label="Sửa phản hồi"
                              rows={2}
                              maxLength={COMMENT_MAX_LENGTH}
                              value={editDraft}
                              onChange={(event) => setEditDraft(event.target.value)}
                            />
                            <div className="flex justify-end gap-2">
                              <Button size="sm" variant="outline" disabled={isSavingEdit} onClick={() => setEditingReplyParentId(null)}>
                                Hủy
                              </Button>
                              <Button
                                size="sm"
                                disabled={isSavingEdit || !editDraft.trim()}
                                onClick={() => void handleSaveEdit(comment.id, reply)}
                              >
                                {isSavingEdit ? "Đang lưu..." : "Lưu"}
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <p className="mt-1 whitespace-pre-wrap wrap-break-word text-muted-foreground">{reply.content}</p>
                        )}
                      </div>
                    </div>
                  ) : comment.deleted ? null : (
                    // A deleted comment can't be replied to (BE: the parent must not be deleted).
                    <div className="ml-0 flex flex-col gap-2 sm:ml-12">
                      <Textarea
                        aria-label="Viết phản hồi"
                        rows={2}
                        maxLength={COMMENT_MAX_LENGTH}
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

      <ConfirmationDialog
        open={!!deleteTarget}
        title="Xóa phản hồi?"
        description="Phản hồi sẽ bị xóa vĩnh viễn và bình luận sẽ trở về trạng thái chưa phản hồi."
        confirmLabel="Xóa"
        destructive
        isLoading={isDeleting}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
