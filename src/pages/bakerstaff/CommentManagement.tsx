import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { bakerstaffService } from "@/services/bakerstaffService";
import type { Comment, Recipe } from "@/types";

export default function CommentManagement() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user) return;
    bakerstaffService.listRecipes(user.id).then(async (ownRecipes) => {
      setRecipes(ownRecipes);
      const all = await Promise.all(ownRecipes.map((recipe) => bakerstaffService.listComments(recipe.id)));
      setComments(all.flat());
    });
  }, [user]);

  async function handleReply(id: string) {
    const reply = drafts[id];
    if (!reply) return;
    const updated = await bakerstaffService.replyToComment(id, reply);
    setComments((current) => current.map((comment) => (comment.id === id ? updated : comment)));
    setDrafts((current) => ({ ...current, [id]: "" }));
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Comment Management" description="View and reply to comments left on your recipes." />
      <div className="flex flex-col gap-4">
        {comments.map((comment) => {
          const recipe = recipes.find((item) => item.id === comment.recipeId);
          return (
            <Card key={comment.id}>
              <CardContent className="space-y-3 p-4">
                <div>
                  <p className="text-xs text-muted-foreground">{recipe?.title}</p>
                  <p className="text-sm font-medium">{comment.authorName}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{comment.content}</p>
                </div>
                {comment.reply ? (
                  <div className="rounded-lg bg-muted p-3 text-sm">
                    <p className="font-medium">Your reply</p>
                    <p className="mt-1 text-muted-foreground">{comment.reply}</p>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <Textarea
                      placeholder="Write a reply..."
                      value={drafts[comment.id] ?? ""}
                      onChange={(event) => setDrafts((current) => ({ ...current, [comment.id]: event.target.value }))}
                    />
                    <Button size="sm" onClick={() => handleReply(comment.id)}>
                      Reply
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
