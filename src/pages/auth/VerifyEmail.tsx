import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { CheckCircle2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { IconCircle } from "@/components/common/IconCircle";
import { OtpInput } from "@/components/common/OtpInput";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/config/routes";
import { getAuthErrorMessage } from "@/lib/authErrors";

const OTP_LENGTH = 6;
const SUCCESS_REDIRECT_MS = 1200;

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  return `${local.slice(0, 1)}***@${domain}`;
}

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function VerifyEmail() {
  const navigate = useNavigate();
  const { verifyEmail, resendVerificationCode, cancelRegistration, getPendingVerification } = useAuth();

  // Snapshot on mount: verifying clears the stored sign-up, and the success
  // screen must not bounce back to /register while it is showing.
  const [pending, setPending] = useState(getPendingVerification);
  const [code, setCode] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!isSuccess) return;
    const id = setTimeout(() => navigate(ROUTES.login, { replace: true }), SUCCESS_REDIRECT_MS);
    return () => clearTimeout(id);
  }, [isSuccess, navigate]);

  if (!pending && !isSuccess) {
    return <Navigate to={ROUTES.register} replace />;
  }

  if (isSuccess) {
    return (
      <Card>
        <CardHeader className="items-center text-center">
          <CheckCircle2 className="mb-2 size-12 justify-self-center text-primary" aria-hidden="true" />
          <CardTitle>Đã xác minh email!</CardTitle>
          <CardDescription>Tài khoản của bạn đã sẵn sàng. Vui lòng đăng nhập để tiếp tục…</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const secondsUntilResend = pending ? Math.max(0, Math.ceil((pending.resendAvailableAt - now) / 1000)) : 0;
  const canVerify = code.length === OTP_LENGTH && !isVerifying;

  async function handleVerify(event: React.FormEvent) {
    event.preventDefault();
    if (!canVerify) return;
    setErrorMessage(null);
    setResent(false);
    setIsVerifying(true);
    try {
      await verifyEmail(code);
      setIsSuccess(true);
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error, "Không thể xác minh email."));
      setCode("");
    } finally {
      setIsVerifying(false);
    }
  }

  async function handleResend() {
    setErrorMessage(null);
    setResent(false);
    setIsResending(true);
    try {
      setPending(await resendVerificationCode());
      setCode("");
      setNow(Date.now());
      setResent(true);
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error, "Không thể xác minh email."));
    } finally {
      setIsResending(false);
    }
  }

  function handleChangeEmail() {
    cancelRegistration();
    navigate(ROUTES.register, { replace: true });
  }

  return (
    <Card>
      <CardHeader className="items-center text-center">
        <IconCircle icon={Mail} size="lg" tone="mutedPrimary" className="mb-2 justify-self-center" />
        <CardTitle>Xác minh email của bạn</CardTitle>
        <CardDescription>Chúng tôi đã gửi mã gồm 6 chữ số tới {maskEmail(pending?.email ?? "")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleVerify} className="space-y-4">
          <OtpInput
            value={code}
            onChange={(next) => {
              setCode(next);
              setErrorMessage(null);
            }}
            length={OTP_LENGTH}
            invalid={errorMessage !== null}
            disabled={isVerifying}
            autoFocus
            ariaLabel="Mã xác minh"
          />

          <div className="min-h-5 text-center text-sm" aria-live="polite">
            {errorMessage && <p className="text-destructive">{errorMessage}</p>}
            {!errorMessage && resent && <p className="text-muted-foreground">Đã gửi mã mới.</p>}
          </div>

          <Button type="submit" className="w-full" disabled={!canVerify}>
            {isVerifying ? "Đang xác minh…" : "Xác minh email"}
          </Button>
        </form>

        <div className="mt-4 flex flex-col items-center gap-1 text-sm">
          {secondsUntilResend > 0 ? (
            <span className="text-muted-foreground">
              Gửi lại mã sau {formatCountdown(secondsUntilResend)}
            </span>
          ) : (
            <Button type="button" variant="link" className="h-auto p-0" onClick={handleResend} disabled={isResending}>
              {isResending ? "Đang gửi…" : "Gửi lại mã"}
            </Button>
          )}
          <Button
            type="button"
            variant="link"
            className="h-auto p-0 text-muted-foreground"
            onClick={handleChangeEmail}
          >
            Đổi email
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
