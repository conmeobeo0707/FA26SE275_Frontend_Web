import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { authService } from "@/services/authService";
import { getAuthErrorMessage } from "@/lib/authErrors";
import { ROUTES } from "@/config/routes";

const forgotPasswordSchema = z.object({
  email: z.string().email("Vui lòng nhập địa chỉ email hợp lệ."),
});

type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: "onTouched",
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordValues) {
    setFormError(null);
    try {
      await authService.requestPasswordReset(values.email);
      setSubmitted(true);
    } catch (error) {
      setFormError(getAuthErrorMessage(error, "Không thể gửi mã đặt lại mật khẩu."));
    }
  }

  if (submitted) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
          <CheckCircle2 className="h-10 w-10 text-primary" />
          <div>
            <p className="font-medium">Kiểm tra hộp thư của bạn</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Nếu tồn tại tài khoản với email này, mã đặt lại mật khẩu đã được gửi đi.
            </p>
          </div>
          <Button className="mt-2 w-full" onClick={() => navigate(ROUTES.resetPassword)}>
            Nhập mã
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link to={ROUTES.login}>Về trang đăng nhập</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quên mật khẩu</CardTitle>
        <CardDescription>Nhập email của bạn và chúng tôi sẽ gửi cho bạn liên kết đặt lại mật khẩu.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="ban@vidu.com" autoComplete="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
            <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Đang gửi…" : "Gửi liên kết đặt lại"}
            </Button>
          </form>
        </Form>
        <p className="text-center text-sm text-muted-foreground">
          <Link to={ROUTES.login} className="text-primary hover:underline">
            Về trang đăng nhập
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
