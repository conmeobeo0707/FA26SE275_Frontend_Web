import { Component, type ErrorInfo, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";

interface ErrorBoundaryProps {
  children: ReactNode;
  /** When this value changes (e.g. the route), a caught error is cleared and children re-render. */
  resetKey?: unknown;
  /** Replaces the full-page message, for small areas such as a header widget. */
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Catches render errors below it so one broken page shows a recoverable message
 * instead of blanking the whole app. Async/API errors are not caught here —
 * pages handle those with their own error states.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Lỗi hiển thị trang:", error, info.componentStack);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  private reset = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      return this.props.fallback !== undefined ? this.props.fallback : <ErrorFallback onRetry={this.reset} />;
    }
    return this.props.children;
  }
}

function ErrorFallback({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="flex size-16 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
        <TriangleAlert className="size-8" aria-hidden="true" />
      </span>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Trang gặp sự cố</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Đã có lỗi khi hiển thị nội dung này. Bạn hãy thử lại, nếu vẫn lỗi hãy tải lại trang.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={onRetry}>Thử lại</Button>
        <Button variant="outline" asChild>
          <Link to={ROUTES.home}>Về trang chủ</Link>
        </Button>
      </div>
    </div>
  );
}

/** ErrorBoundary that clears itself when the user navigates to another route. */
export function RouteErrorBoundary({ children, fallback }: Omit<ErrorBoundaryProps, "resetKey">) {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary resetKey={pathname} fallback={fallback}>
      {children}
    </ErrorBoundary>
  );
}
