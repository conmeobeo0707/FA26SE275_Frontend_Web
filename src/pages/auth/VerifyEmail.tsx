import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useNavigate } from "react-router-dom";
import { CheckCircle2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { OtpInput } from "@/components/common/OtpInput";
import { useAuth } from "@/hooks/useAuth";
import { MOCK_OTP } from "@/services/authService";
import { ROUTES } from "@/config/routes";

const OTP_LENGTH = 6;
const SUCCESS_REDIRECT_MS = 1200;
const OTP_ERROR_KEYS = ["errors.otpInvalid", "errors.otpExpired", "errors.otpTooManyAttempts"];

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
  const { t } = useTranslation("auth");
  const navigate = useNavigate();
  const { verifyEmail, resendVerificationCode, cancelRegistration, getPendingVerification } = useAuth();

  // Snapshot on mount: verifying clears the stored sign-up, and the success
  // screen must not bounce back to /register while it is showing.
  const [pending, setPending] = useState(getPendingVerification);
  const [code, setCode] = useState("");
  const [errorKey, setErrorKey] = useState<string | null>(null);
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
    const id = setTimeout(() => navigate(ROUTES.onboarding, { replace: true }), SUCCESS_REDIRECT_MS);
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
          <CardTitle>{t("verify.successTitle")}</CardTitle>
          <CardDescription>{t("verify.successDescription")}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const secondsUntilResend = pending ? Math.max(0, Math.ceil((pending.resendAvailableAt - now) / 1000)) : 0;
  const isExpired = pending ? now > pending.otpExpiresAt : false;
  const isLocked = pending ? pending.attemptsLeft === 0 : false;
  const displayedError = errorKey ?? (isLocked ? "errors.otpTooManyAttempts" : isExpired ? "errors.otpExpired" : null);
  const isOtpError = displayedError !== null && OTP_ERROR_KEYS.includes(displayedError);
  const canVerify = code.length === OTP_LENGTH && !isVerifying && !isExpired && !isLocked;

  async function handleVerify(event: React.FormEvent) {
    event.preventDefault();
    if (!canVerify) return;
    setErrorKey(null);
    setResent(false);
    setIsVerifying(true);
    try {
      await verifyEmail(code);
      setIsSuccess(true);
    } catch (error) {
      setErrorKey(error instanceof Error ? error.message : "errors.verifyFailed");
      setPending(getPendingVerification());
      setCode("");
    } finally {
      setIsVerifying(false);
    }
  }

  async function handleResend() {
    setErrorKey(null);
    setResent(false);
    setIsResending(true);
    try {
      setPending(await resendVerificationCode());
      setCode("");
      setNow(Date.now());
      setResent(true);
    } catch (error) {
      setErrorKey(error instanceof Error ? error.message : "errors.verifyFailed");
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
        <div className="mb-2 flex size-12 items-center justify-center justify-self-center rounded-full bg-muted text-primary">
          <Mail className="size-6" aria-hidden="true" />
        </div>
        <CardTitle>{t("verify.title")}</CardTitle>
        <CardDescription>{t("verify.description", { email: maskEmail(pending?.email ?? "") })}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleVerify} className="space-y-4">
          <OtpInput
            value={code}
            onChange={(next) => {
              setCode(next);
              setErrorKey(null);
            }}
            length={OTP_LENGTH}
            invalid={isOtpError}
            disabled={isVerifying || isLocked || isExpired}
            autoFocus
            ariaLabel={t("verify.codeLabel")}
          />

          <div className="min-h-5 text-center text-sm" aria-live="polite">
            {displayedError && <p className="text-destructive">{t(displayedError, { defaultValue: displayedError })}</p>}
            {!displayedError && resent && <p className="text-muted-foreground">{t("verify.resent")}</p>}
          </div>

          <Button type="submit" className="w-full" disabled={!canVerify}>
            {isVerifying ? t("verify.submitting") : t("verify.submit")}
          </Button>
        </form>

        <div className="mt-4 flex flex-col items-center gap-1 text-sm">
          {secondsUntilResend > 0 ? (
            <span className="text-muted-foreground">
              {t("verify.resendIn", { time: formatCountdown(secondsUntilResend) })}
            </span>
          ) : (
            <Button type="button" variant="link" className="h-auto p-0" onClick={handleResend} disabled={isResending}>
              {isResending ? t("verify.resending") : t("verify.resend")}
            </Button>
          )}
          <Button
            type="button"
            variant="link"
            className="h-auto p-0 text-muted-foreground"
            onClick={handleChangeEmail}
          >
            {t("verify.changeEmail")}
          </Button>
        </div>

        <p className="mt-4 rounded-lg border bg-muted/40 p-2 text-center text-xs text-muted-foreground">
          {t("verify.mockHint", { code: MOCK_OTP })}
        </p>
      </CardContent>
    </Card>
  );
}
