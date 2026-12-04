import { AppRouter } from "@/routes/AppRouter";
import { Toaster } from "@/components/ui/sonner";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";

function App() {
  return (
    <>
      {/* Last-resort boundary for errors outside a layout's own boundary (e.g. in a layout itself). */}
      <ErrorBoundary>
        <AppRouter />
      </ErrorBoundary>
      <Toaster />
    </>
  );
}

export default App;
