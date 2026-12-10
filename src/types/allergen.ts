/** BE `AllergenResponse` — `/api/v1/admin/allergens`, `/api/v1/allergens`, and nested in ingredient/recipe responses. */
export interface Allergen {
  id: string;
  name: string;
  /** `null` when unset. */
  description: string | null;
  active: boolean;
}

/** BE `SaveAllergenRequest`: name @NotBlank @Size(max = 100), unique (case-insensitive); description @Size(max = 255). PUT replaces both. */
export interface SaveAllergenRequest {
  name: string;
  description?: string;
}

export interface UpdateAllergenActiveRequest {
  active: boolean;
}
