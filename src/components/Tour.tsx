import { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, CornerDownLeft } from "lucide-react";
import { Button } from "./ui/button";
import { Byte } from "./Byte";
import { tour } from "@/content/tour";
import { playSuccess } from "@/app/sound";

export function Tour({
  finish,
  name,
  rememberName,
}: {
  finish: () => void;
  name: string;
  rememberName: (name: string) => void;
}) {
  const [step, go] = useState(0);
  const [error, setError] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const item = tour[step],
    last = step === tour.length - 1,
    askingName = step === tour.length - 2;
  useLayoutEffect(() => {
    const el = dialog.current!;
    const prev = window.scrollY;
    el.showModal();
    return () => {
      el.close();
      window.scrollTo(0, prev);
    };
  }, []);
  useLayoutEffect(() => {
    const box = panel.current!,
      hole = spot.current!;
    const target = item.target
      ? document.getElementById("tour-" + item.target)
      : null;
    function position() {
      const w = window.innerWidth,
        h = window.visualViewport?.height ?? window.innerHeight;
      const top = window.visualViewport?.offsetTop ?? 0;
      const clamp = (v: number, min: number, max: number) =>
        Math.max(min, Math.min(max, v));
      box.style.maxHeight = h - 24 + "px";
      const gap = 18;
      let left = (w - box.offsetWidth) / 2,
        y = (h - box.offsetHeight) / 2;
      if (target) {
        const available = h - box.offsetHeight - gap * 2;
        const height = Math.min(
          target.offsetHeight,
          Math.max(48, available - 12),
        );
        const above = target.getBoundingClientRect().top > h / 2;
        const desired = above ? h - height - gap : gap;
        if (
          target.getBoundingClientRect().top < top + 8 ||
          target.getBoundingClientRect().bottom > top + h - 8 ||
          (above
            ? target.getBoundingClientRect().top
            : h - target.getBoundingClientRect().bottom) <
            box.offsetHeight + gap + 12
        )
          window.scrollBy(
            0,
            target.getBoundingClientRect().top - desired - top,
          );
        const r = target.getBoundingClientRect();
        const start = clamp(r.top - top, 8, h - height - 8);
        y =
          start + height + gap + box.offsetHeight < h
            ? start + height + gap
            : start - box.offsetHeight - gap;
        if (y < 6 && r.right + gap + box.offsetWidth < w) {
          left = r.right + gap;
          y = start;
        } else
          left = clamp(
            r.left + (r.width - box.offsetWidth) / 2,
            12,
            w - box.offsetWidth - 12,
          );
        Object.assign(hole.style, {
          left: r.left - 5 + "px",
          top: start + top - 5 + "px",
          width: r.width + 10 + "px",
          height: height + 10 + "px",
        });
      }
      Object.assign(box.style, {
        left: left + "px",
        top: top + clamp(y, 10, h - box.offsetHeight - 10) + "px",
      });
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(box);
    if (target) observer.observe(target);
    window.addEventListener("resize", position);
    window.visualViewport?.addEventListener("resize", position);
    (
      field.current ?? box.querySelector<HTMLButtonElement>(".next-tour")
    )?.focus({ preventScroll: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", position);
      window.visualViewport?.removeEventListener("resize", position);
    };
  }, [item]);
  return (
    <dialog
      ref={dialog}
      className="tour"
      aria-labelledby="tourTitle"
      onCancel={(e) => {
        e.preventDefault();
        finish();
      }}
    >
      <div ref={spot} className={"spot " + (!item.target ? "dim" : "")} />
      <div ref={panel} className="tour-panel">
        <div className="flex items-center justify-between gap-4">
          <div className="flex gap-2 items-center">
            <Byte mood={last ? "happy" : error ? "thinking" : "wave"} />
            <strong className="text-primary">Byte</strong>
            {step > 0 && step <= 6 && (
              <code className="text-xs text-muted-foreground">{step} / 6</code>
            )}
          </div>
          {!last && (
            <button className="skip" onClick={finish}>
              Skip tutorial
            </button>
          )}
        </div>
        <div aria-live="polite" key={step}>
          <h2 id="tourTitle" className="wrap-anywhere">
            {item.title}
            {last && (
              <>
                , <bdi className="text-primary">{name}</bdi>!
              </>
            )}
          </h2>
          <p>{item.text}</p>
        </div>
        {askingName ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const value = field.current?.value.trim();
              if (value) {
                rememberName(value);
                setError(false);
                playSuccess();
                go(step + 1);
              } else {
                setError(true);
                field.current?.select();
              }
            }}
          >
            <div className="meta mb-2">Training terminal</div>
            <div className="command-line">
              <span>$</span>
              <input
                ref={field}
                aria-label="Your name"
                defaultValue={name}
                maxLength={48}
                aria-invalid={error}
                onChange={() => setError(false)}
                autoCapitalize="words"
                autoComplete="off"
                spellCheck={false}
                placeholder="Your name"
              />
              <button aria-label="Save name">
                <CornerDownLeft size={19} />
              </button>
            </div>
            {error && (
              <p role="alert" className="text-warning">
                Enter a name or nickname to continue.
              </p>
            )}
          </form>
        ) : (
          <div className="flex items-center justify-between mt-5">
            {step > 0 && !last ? (
              <button className="skip" onClick={() => go(step - 1)}>
                Back
              </button>
            ) : (
              <span />
            )}
            <Button
              size="sm"
              className="next-tour"
              onClick={() => (last ? finish() : go(step + 1))}
            >
              {last ? "Begin adventure" : step ? "Next" : "Let’s go"}
              <ArrowRight />
            </Button>
          </div>
        )}
      </div>
    </dialog>
  );
}
