import { Component, type ReactNode } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { downloadText } from "./settings";
import { STORAGE_KEY } from "./storage";

function savedData() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}
function CrashScreen() {
  const saved = savedData();
  return (
    <main className="prototype-section">
      <h1>Coś poszło nie tak</h1>
      <div role="alert" className="my-5 space-y-3">
        <p>Nie udało się wyświetlić tej strony. Zapisane zmiany nadal są w tej przeglądarce.</p>
        <p>
          Odśwież stronę. Jeśli to nie pomoże, pobierz dane i zresetuj scenariusz w ustawieniach.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => window.location.reload()}>Odśwież stronę</Button>
        {["Strona główna", "Ustawienia danych"].map((label, index) => (
          <a
            key={label}
            className={buttonVariants({ variant: "outline" })}
            href={index === 0 ? "#/" : "#/app/settings"}
            // The crashed tree is gone, so a hash change alone would not render anything.
            onClick={() => setTimeout(() => window.location.reload())}
          >
            {label}
          </a>
        ))}
        {saved !== null && (
          <Button
            variant="outline"
            onClick={() => downloadText("doroboty-zapis-do-odzyskania.txt", saved, "text/plain")}
          >
            Pobierz dane
          </Button>
        )}
      </div>
    </main>
  );
}
/** Replaces a blank page after an unexpected render failure. React reports the error itself. */
export class CrashBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <CrashScreen /> : this.props.children;
  }
}
