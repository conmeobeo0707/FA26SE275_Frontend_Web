import { Link } from "react-router-dom";
import { ChefHat, Sparkles, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/config/routes";

const highlights = [
  {
    icon: Search,
    title: "Ingredient-based search",
    description: "Find recipes you can actually make from what's already in your pantry.",
  },
  {
    icon: Sparkles,
    title: "AI recommendations",
    description: "Get personalized recipe and ingredient suggestions as you bake more.",
  },
  {
    icon: Users,
    title: "A baking community",
    description: "Share your own recipes, get feedback, and follow fellow bakers.",
  },
];

export default function Home() {
  const { isAuthenticated } = useAuth();

  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <ChefHat className="h-8 w-8" />
        </div>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          The AI-driven recipe & ingredient marketplace for bakers
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-balance text-muted-foreground sm:text-lg">
          Discover recipes tailored to your ingredients, get AI-assisted guidance while you bake, and connect with
          stores that supply exactly what your next bake needs.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" asChild>
<<<<<<< Updated upstream
            <Link to={isAuthenticated ? ROUTES.dashboard : ROUTES.register}>Get started</Link>
=======
            <Link to={isAuthenticated ? ROUTES.dashboard : ROUTES.register}>Create manager account</Link>
>>>>>>> Stashed changes
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link to={ROUTES.recipes}>Browse recipes</Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {highlights.map((item) => (
            <Card key={item.title}>
              <CardHeader>
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <item.icon className="h-5 w-5" />
                </span>
                <CardTitle className="mt-3 text-base">{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{item.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
