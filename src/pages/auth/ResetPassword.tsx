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
    newPassword: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Mật khẩu không khớp.",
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
          <CardTitle>Đặt lại mật khẩu thành công</CardTitle>
          <CardDescription>Mật khẩu của bạn đã được thay đổi. Đang chuyển đến trang đăng nhập…</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  async function onSubmit(values: ResetPasswordValues) {
    if (!pending || code.length !== OTP_LENGTH) {
      setError("Vui lòng nhập mã gồm 6 chữ số từ email của bạn.");
      return;
    }
    setError(null);
    try {
      await authService.resetPassword(pending.email, code, values.newPassword);
      setIsSuccess(true);
      setTimeout(() => navigate(ROUTES.login, { replace: true }), SUCCESS_REDIRECT_MS);
    } catch {
      setError("Mã không đúng hoặc đã hết hạn. Vui lòng thử lại.");
      setCode("");
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
          <KeyRound className="h-5 w-5" />
        </div>
        <CardTitle>Đặt lại mật khẩu của bạn</CardTitle>
        <CardDescription>Nhập mã chúng tôi đã gửi tới {pending.email} và chọn mật khẩu mới.</CardDescription>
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
              ariaLabel="Mã đặt lại mật khẩu"
            />
            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mật khẩu mới</FormLabel>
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
                  <FormLabel>Xác nhận mật khẩu mới</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="••••••••" autoComplete="new-password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {error && <p className="text-center text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Đang đặt lại…" : "Đặt lại mật khẩu"}
            </Button>
          </form>
        </Form>
        <p className="text-center text-sm">
          <Link to={ROUTES.login} className="text-primary hover:underline">
            Về trang đăng nhập
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
