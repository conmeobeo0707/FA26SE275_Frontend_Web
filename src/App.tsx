import { AppRouter } from "@/routes/AppRouter";
import { Toaster } from "@/components/ui/sonner";
// import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";

function App() {
  return (
    <>
      <AppRouter />
      <Toaster />
      {/* Single fixed instance shared by every page; out of flow so it never affects layouts. */}
      {/* Temporarily hidden */}
      {/* <LanguageSwitcher className="fixed bottom-4 right-4 z-50 bg-background shadow-md" /> */}
    </>
  );
}

export default App;
