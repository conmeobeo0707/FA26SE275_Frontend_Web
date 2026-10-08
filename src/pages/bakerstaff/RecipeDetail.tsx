import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { bakerstaffService } from "@/services/bakerstaffService";
import type { Recipe } from "@/types";

export default function RecipeDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    bakerstaffService.getRecipe(id).then((result) => setRecipe(result ?? null));
  }, [id]);

  if (!recipe) return null;

  async function handleSave() {
    setSaving(true);
    try {
      const updated = await bakerstaffService.updateRecipe(recipe!.id, {
        title: recipe!.title,
        description: recipe!.description,
        category: recipe!.category,
      });
      setRecipe(updated);
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    const updated = await bakerstaffService.updateRecipe(recipe!.id, { status: "published" });
    setRecipe(updated);
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Edit Recipe" description="Update your recipe content." />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Details</CardTitle>
          <Badge variant={recipe.status === "published" ? "default" : "outline"} className="capitalize">
            {recipe.status}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input value={recipe.title} onChange={(event) => setRecipe({ ...recipe, title: event.target.value })} />
          <Input value={recipe.category} onChange={(event) => setRecipe({ ...recipe, category: event.target.value })} />
          <Textarea value={recipe.description} onChange={(event) => setRecipe({ ...recipe, description: event.target.value })} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Steps</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {recipe.steps.map((step) => (
            <div key={step.order} className="rounded-lg border p-3">
              <p className="text-sm font-medium">
                {step.order}. {step.title}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{step.description}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="flex items-center justify-between">
        <button className="text-sm text-muted-foreground underline" onClick={() => navigate(-1)}>
          Back to recipes
        </button>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
          {recipe.status !== "published" && <Button onClick={handlePublish}>Publish</Button>}
        </div>
      </div>
    </div>
  );
}
