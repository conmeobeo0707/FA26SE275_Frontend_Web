import { ImagePlus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";

/**
 * UI shell only — submission, image/video upload, and AI step summarization
 * will be wired up once the recipe API and AI services are available.
 */
export default function CreateRecipe() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Create Recipe" description="Share a recipe with the community." />

      <form
        className="flex flex-col gap-6"
        onSubmit={(event) => event.preventDefault()}
      >
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Basic information</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="title">Recipe title</Label>
              <Input id="title" placeholder="e.g. Classic Sourdough Bread" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select>
                <SelectTrigger id="category" className="w-full">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bread">Bread</SelectItem>
                  <SelectItem value="cookies">Cookies</SelectItem>
                  <SelectItem value="cake">Cake</SelectItem>
                  <SelectItem value="pastry">Pastry</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="difficulty">Difficulty</Label>
              <Select>
                <SelectTrigger id="difficulty" className="w-full">
                  <SelectValue placeholder="Select difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">Easy</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" rows={3} placeholder="A short description of your recipe…" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="ingredients">Ingredients</Label>
              <Textarea id="ingredients" rows={4} placeholder="One ingredient per line…" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ImagePlus className="h-4.5 w-4.5" />
              Media
            </CardTitle>
            <CardDescription>Upload step-by-step photos or a video. AI video step-summarization coming soon.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-10 text-center text-sm text-muted-foreground">
              <ImagePlus className="h-6 w-6" />
              Drag and drop images or video, or click to browse.
            </div>
          </CardContent>
        </Card>

        <Card className="border-dashed">
          <CardContent className="flex items-center gap-3 py-4">
            <Sparkles className="h-5 w-5 shrink-0 text-primary" />
            <p className="text-sm text-muted-foreground">
              AI ingredient recognition and dish verification will automatically check your recipe once connected.
            </p>
          </CardContent>
        </Card>

        <CardFooter className="justify-end gap-2 px-0">
          <Button type="button" variant="outline">
            Save as draft
          </Button>
          <Button type="submit">Publish recipe</Button>
        </CardFooter>
      </form>
    </div>
  );
}
