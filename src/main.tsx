import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./features/prototype/app";
import { CrashBoundary } from "./features/prototype/crash-screen";
import { startAnalytics } from "./features/analytics/analytics";
import "./app/globals.css";
void startAnalytics();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CrashBoundary>
      <App />
    </CrashBoundary>
  </StrictMode>,
);
