import { AppRouter } from "@/routes/AppRouter";
import { Toaster } from "@/components/ui/sonner";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
// import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";

function App() {
  return (
    <>
      {/* Last-resort boundary for errors outside a layout's own boundary (e.g. in a layout itself). */}
      <ErrorBoundary>
        <AppRouter />
      </ErrorBoundary>
      <Toaster />
      {/* Single fixed instance shared by every page; out of flow so it never affects layouts. */}
      {/* Temporarily hidden */}
      {/* <LanguageSwitcher className="fixed bottom-4 right-4 z-50 bg-background shadow-md" /> */}
    </>
  );
}

export default App;
