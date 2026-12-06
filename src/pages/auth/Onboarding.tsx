import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Navigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AvatarUpload } from "@/components/common/AvatarUpload";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { ROUTES, postLoginPath, type RedirectState } from "@/config/routes";

const EXPERIENCE_LEVELS = ["beginner", "intermediate", "advanced", "professional"] as const;
const INTEREST_OPTIONS = ["bread", "pastry", "cakes", "cookies", "sourdough", "chocolate", "glutenFree", "vegan"] as const;
const EXPERIENCE_LABELS: Record<(typeof EXPERIENCE_LEVELS)[number], string> = {
  beginner: "Mới bắt đầu",
  intermediate: "Trung bình",
  advanced: "Nâng cao",
  professional: "Chuyên nghiệp",
};
const INTEREST_LABELS: Record<(typeof INTEREST_OPTIONS)[number], string> = {
  bread: "Bánh mì",
  pastry: "Bánh ngọt",
  cakes: "Bánh kem",
  cookies: "Bánh quy",
  sourdough: "Bánh mì men tự nhiên",
  chocolate: "Sô-cô-la",
  glutenFree: "Không gluten",
  vegan: "Thuần chay",
};
const MAX_AVATAR_BYTES = 1024 * 1024;

const schema = z.object({
  name: z.string().min(2, "Tên quá ngắn."),
  experience: z.enum(EXPERIENCE_LEVELS, { message: "Vui lòng chọn kinh nghiệm làm bánh." }),
  interests: z.array(z.string()),
});

type OnboardingFormValues = z.infer<typeof schema>;

export default function Onboarding() {
  const { user, completeOnboarding } = useAuth();
  const location = useLocation();
  const [avatar, setAvatar] = useState<string | undefined>(user?.avatar);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<OnboardingFormValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: { name: user?.name ?? "", interests: [] },
  });

  if (!user || user.onboardingCompleted !== false) {
    // Also the post-onboarding redirect: once completeOnboarding() flips the flag,
    // this sends the user on to the page they originally asked for (state.from).
    const from = (location.state as RedirectState | null)?.from;
    return <Navigate to={user ? postLoginPath(user.role, from) : ROUTES.dashboard} replace />;
  }

  function handleAvatarSelect(file: File) {
    setFormError(null);
    const reader = new FileReader();
    reader.onload = () => setAvatar(typeof reader.result === "string" ? reader.result : undefined);
    reader.readAsDataURL(file);
  }

  function handleAvatarError() {
    setFormError("Ảnh phải nhỏ hơn 1 MB.");
  }

  async function finish(payload: Parameters<typeof completeOnboarding>[0]) {
    setFormError(null);
    try {
      // No navigate() here: the guard above redirects once the user is updated;
      // navigating too would race it (React Router v7 navigations are transitions).
      await completeOnboarding(payload);
    } catch {
      setFormError("Không thể lưu hồ sơ của bạn.");
    }
  }

  const onSubmit = (values: OnboardingFormValues) => finish({ ...values, avatar });
  const onSkip = () => finish({ name: user?.name ?? "" });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hoàn thiện hồ sơ</CardTitle>
        <CardDescription>Hãy cho chúng tôi biết đôi điều về bạn. Bạn có thể thay đổi sau.</CardDescription>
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
              uploadLabel="Tải ảnh lên"
              changeLabel="Đổi ảnh"
              removeLabel="Xóa ảnh"
            />

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tên hiển thị</FormLabel>
                  <FormControl>
                    <Input placeholder="Chúng tôi nên gọi bạn là gì?" autoComplete="nickname" className="placeholder:text-muted-foreground/70" {...field} />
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
                  <FormLabel>Kinh nghiệm làm bánh</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Chọn trình độ của bạn" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {EXPERIENCE_LEVELS.map((level) => (
                        <SelectItem key={level} value={level}>
                          {EXPERIENCE_LABELS[level]}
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
                  <FormLabel>Sở thích</FormLabel>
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
                          {INTEREST_LABELS[interest]}
                        </button>
                      );
                    })}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {formError && <p className="text-sm text-destructive">{formError}</p>}

            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Đang lưu…" : "Tiếp tục"}
            </Button>
            <Button type="button" variant="ghost" className="w-full" onClick={onSkip} disabled={form.formState.isSubmitting}>
              Bỏ qua
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
