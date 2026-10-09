import { useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { PlusCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { ROUTES } from "@/config/routes";
import { useAuth } from "@/hooks/useAuth";
import { bakerstaffService } from "@/services/bakerstaffService";
import type { RecipeDifficulty, RecipeStep } from "@/types";

interface DraftStep extends RecipeStep {
  key: string;
}

function emptyStep(order: number): DraftStep {
  return { key: `step-${Date.now()}-${order}`, order, title: "", description: "" };
}

export default function RecipeUpload() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState<RecipeDifficulty>("easy");
  const [steps, setSteps] = useState<DraftStep[]>([emptyStep(1)]);
  const [submitting, setSubmitting] = useState(false);

  function addStep() {
    setSteps((current) => [...current, emptyStep(current.length + 1)]);
  }

  function removeStep(key: string) {
    setSteps((current) => current.filter((step) => step.key !== key).map((step, index) => ({ ...step, order: index + 1 })));
  }

  function updateStep(key: string, changes: Partial<DraftStep>) {
    setSteps((current) => current.map((step) => (step.key === key ? { ...step, ...changes } : step)));
  }

  function handleImageChange(key: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateStep(key, { imageUrl: typeof reader.result === "string" ? reader.result : undefined });
    reader.readAsDataURL(file);
  }

  function handleVideoChange(key: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    updateStep(key, { videoUrl: URL.createObjectURL(file) });
  }

  async function handleSubmit() {
    if (!user) return;
    setSubmitting(true);
    try {
      const recipe = await bakerstaffService.createRecipe({
        title,
        description,
        imageUrl: steps[0]?.imageUrl ?? "",
        authorId: user.id,
        authorName: user.name,
        category,
        difficulty,
        status: "draft",
        durationMinutes: 0,
        ingredients: [],
        steps: steps.map(({ key: _key, ...step }) => {
          void _key;
          return step;
        }),
      });
      navigate(ROUTES.BAKERSTAFF.recipeEdit(recipe.id));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Upload Recipe" description="Add your recipe step by step — each step can include an image and an optional video." />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recipe details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Input placeholder="Recipe title" value={title} onChange={(event) => setTitle(event.target.value)} />
          <Input placeholder="Category" value={category} onChange={(event) => setCategory(event.target.value)} />
          <Textarea className="sm:col-span-2" placeholder="Description" value={description} onChange={(event) => setDescription(event.target.value)} />
          <select
            className="h-9 rounded-md border bg-transparent px-3 text-sm"
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value as RecipeDifficulty)}
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </CardContent>
      </Card>

      {steps.map((step, index) => (
        <Card key={step.key}>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Step {index + 1}</CardTitle>
            {steps.length > 1 && (
              <Button variant="ghost" size="sm" onClick={() => removeStep(step.key)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            <Input placeholder="Step title" value={step.title} onChange={(event) => updateStep(step.key, { title: event.target.value })} />
            <Textarea
              placeholder="Instruction text"
              value={step.description}
              onChange={(event) => updateStep(step.key, { description: event.target.value })}
            />
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <label className="flex items-center gap-2">
                Image:
                <input type="file" accept="image/*" onChange={(event) => handleImageChange(step.key, event)} />
              </label>
              <label className="flex items-center gap-2">
                Video (optional):
                <input type="file" accept="video/*" onChange={(event) => handleVideoChange(step.key, event)} />
              </label>
              {step.imageUrl && <img src={step.imageUrl} alt="" className="h-12 w-12 rounded object-cover" />}
            </div>
          </CardContent>
        </Card>
      ))}

      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={addStep}>
          <PlusCircle className="h-4 w-4" />
          Add step
        </Button>
        <Button onClick={handleSubmit} disabled={submitting || !title}>
          {submitting ? "Saving..." : "Save recipe"}
        </Button>
      </div>
    </div>
  );
}
