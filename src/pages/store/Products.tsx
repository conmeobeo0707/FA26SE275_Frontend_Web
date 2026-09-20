import { Package, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlaceholderPage } from "@/components/common/PlaceholderPage";

export default function Products() {
  return (
    <PlaceholderPage
      title="Products / Ingredients"
      description="Manage the ingredients and products your store sells."
      icon={Package}
      actions={
        <Button>
          <PlusCircle className="h-4 w-4" />
          Add product
        </Button>
      }
    />
  );
}
