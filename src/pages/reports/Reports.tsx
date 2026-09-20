import { Flag } from "lucide-react";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export default function Reports() {
  return (
    <PlaceholderPage
      title="My Reports"
      description="Recipes, comments, or stores you've reported, and their review status."
      icon={Flag}
    />
  );
}
