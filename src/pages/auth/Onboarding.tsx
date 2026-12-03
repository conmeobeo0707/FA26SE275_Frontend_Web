import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { TFunction } from "i18next";
import { Navigate, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AvatarUpload } from "@/components/common/AvatarUpload";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { ROUTES, dashboardPathForRole } from "@/config/routes";

const EXPERIENCE_LEVELS = ["beginner", "intermediate", "advanced", "professional"] as const;
const INTEREST_OPTIONS = ["bread", "pastry", "cakes", "cookies", "sourdough", "chocolate", "glutenFree", "vegan"] as const;
const MAX_AVATAR_BYTES = 1024 * 1024;

const createOnboardingSchema = (t: TFunction<"onboarding">) =>
  z.object({
    name: z.string().min(2, t("validation.nameTooShort")),
    experience: z.enum(EXPERIENCE_LEVELS, { message: t("validation.experienceRequired") }),
    interests: z.array(z.string()),
  });

type OnboardingFormValues = z.infer<ReturnType<typeof createOnboardingSchema>>;

export default function Onboarding() {
  const { t } = useTranslation("onboarding");
  const { user, completeOnboarding } = useAuth();
  const navigate = useNavigate();
  const [avatar, setAvatar] = useState<string | undefined>(user?.avatar);
  const [formError, setFormError] = useState<string | null>(null);

  const schema = useMemo(() => createOnboardingSchema(t), [t]);

  const form = useForm<OnboardingFormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: { name: user?.name ?? "", interests: [] },
  });

  if (!user || user.onboardingCompleted !== false) {
    return <Navigate to={user ? dashboardPathForRole(user.role) : ROUTES.dashboard} replace />;
  }

  function handleAvatarSelect(file: File) {
    setFormError(null);
    const reader = new FileReader();
    reader.onload = () => setAvatar(typeof reader.result === "string" ? reader.result : undefined);
    reader.readAsDataURL(file);
  }

  function handleAvatarError() {
    setFormError("avatarTooLarge");
  }

  async function finish(payload: Parameters<typeof completeOnboarding>[0]) {
    setFormError(null);
    try {
      const updatedUser = await completeOnboarding(payload);
      navigate(dashboardPathForRole(updatedUser.role), { replace: true });
    } catch {
      setFormError("errors.saveFailed");
    }
  }

  const onSubmit = (values: OnboardingFormValues) => finish({ ...values, avatar });
  const onSkip = () => finish({ name: user?.name ?? "" });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <AvatarUpload
              src={avatar}
              name={form.watch("name") || user.name}
              onFileSelect={handleAvatarSelect}
              onRemove={avatar ? () => setAvatar(undefined) : undefined}
              onError={handleAvatarError}
              maxSizeBytes={MAX_AVATAR_BYTES}
              uploadLabel={t("avatarUpload")}
              changeLabel={t("avatarChange")}
              removeLabel={t("avatarRemove")}
            />

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("name")}</FormLabel>
                  <FormControl>
                    <Input placeholder={t("namePlaceholder")} autoComplete="nickname" className="placeholder:text-muted-foreground/70" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="experience"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("experience")}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={t("experiencePlaceholder")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {EXPERIENCE_LEVELS.map((level) => (
                        <SelectItem key={level} value={level}>
                          {t(`experienceLevels.${level}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="interests"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("interests")}</FormLabel>
                  <div className="flex flex-wrap gap-2">
                    {INTEREST_OPTIONS.map((interest) => {
                      const selected = field.value.includes(interest);
                      return (
                        <button
                          key={interest}
                          type="button"
                          aria-pressed={selected}
                          onClick={() =>
                            field.onChange(selected ? field.value.filter((item) => item !== interest) : [...field.value, interest])
                          }
                          className={cn(
                            "rounded-full border px-3 py-1 text-sm transition-colors",
                            selected
                              ? "border-primary bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {t(`interestOptions.${interest}`)}
                        </button>
                      );
                    })}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {formError && (
              <p className="text-sm text-destructive">
                {formError === "avatarTooLarge" ? t("avatarTooLarge") : t("errors.saveFailed")}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? t("submitting") : t("submit")}
            </Button>
            <Button type="button" variant="ghost" className="w-full" onClick={onSkip} disabled={form.formState.isSubmitting}>
              {t("skip")}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
