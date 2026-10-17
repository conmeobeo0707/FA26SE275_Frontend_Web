import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { CheckCircle2, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { OtpInput } from "@/components/common/OtpInput";
import { authService } from "@/services/authService";
import { ROUTES } from "@/config/routes";

const OTP_LENGTH = 6;
const SUCCESS_REDIRECT_MS = 1200;

const resetPasswordSchema = z
  .object({
    newPassword: z.string().min(6, "Password must be at least 6 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

/**
 * Guards itself with `getPendingPasswordReset()`, the same way VerifyEmail.tsx
 * guards with `getPendingVerification()` — there's nothing to reset against
 * without a prior ForgotPassword submission in this session.
 */
export default function ResetPassword() {
  const navigate = useNavigate();
  const [pending] = useState(authService.getPendingPasswordReset);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  if (!pending) {
    return <Navigate to={ROUTES.forgotPassword} replace />;
  }

  if (isSuccess) {
    return (
      <Card>
        <CardHeader className="items-center text-center">
          <CheckCircle2 className="mb-2 h-10 w-10 text-primary" />
          <CardTitle>Password reset</CardTitle>
          <CardDescription>Your password has been changed. Redirecting to login…</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  async function onSubmit(values: ResetPasswordValues) {
    if (!pending || code.length !== OTP_LENGTH) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    setError(null);
    try {
      await authService.resetPassword(pending.email, code, values.newPassword);
      setIsSuccess(true);
      setTimeout(() => navigate(ROUTES.login, { replace: true }), SUCCESS_REDIRECT_MS);
    } catch {
      setError("Invalid or expired code. Please try again.");
      setCode("");
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
          <KeyRound className="h-5 w-5" />
        </div>
        <CardTitle>Reset your password</CardTitle>
        <CardDescription>Enter the code we sent to {pending.email} and choose a new password.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <OtpInput
              value={code}
              onChange={(next) => {
                setCode(next);
                setError(null);
              }}
              length={OTP_LENGTH}
              invalid={error !== null}
              disabled={form.formState.isSubmitting}
              autoFocus
              ariaLabel="Reset code"
            />
            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm new password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {error && <p className="text-center text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Resetting…" : "Reset password"}
            </Button>
          </form>
        </Form>
        <p className="text-center text-sm">
          <Link to={ROUTES.login} className="text-primary hover:underline">
            Back to login
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
