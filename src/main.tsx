import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "@fontsource-variable/space-grotesk/index.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "./styles/globals.css";
import { Shell } from "./app/Shell";
import { Lesson } from "./pages/Lesson";
import { missions } from "./content/course";
import { useProgress } from "./app/progress";
const Practice = lazy(() => import("./pages/Practice"));
function Resume() {
  const p = useProgress();
  const mission = missions.find((m) => !p.done.includes(m.id));
  return (
    <Navigate replace to={"/learn/lessons/" + (mission?.id ?? "practice")} />
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route
            path="/learn/lessons/practice"
            element={
              <Suspense fallback={<p role="status">Loading exercise…</p>}>
                <Practice />
              </Suspense>
            }
          />
          <Route path="/learn/lessons/:id" element={<Lesson />} />
          <Route path="*" element={<Resume />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
