import { Clock3 } from "lucide-react";
import { missions } from "@/content/course";
export function LessonBanner({ index }: { index: number }) {
  const m = missions[index];
  return (
    <section className={"scene " + (m.world === 1 ? "cafe" : "ridge")}>
      <div className="meta">
        Lesson {String(index + 1).padStart(2, "0")} <span>·</span>
        <Clock3 size={14} />
        {m.minutes} min
      </div>
      <h1>{m.title}</h1>
      <p>{m.brief}</p>
    </section>
  );
}
