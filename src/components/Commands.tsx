import { Check, Copy, BookOpen } from "lucide-react";
import { useState } from "react";
import { commands } from "@/content/commands";
import { Button } from "./ui/button";
import { Modal } from "./ui/dialog";
function CommandList() {
  const [filter, setFilter] = useState("");
  const [message, setMessage] = useState("");
  const results = commands.filter((pair) =>
    pair.join(" ").toLowerCase().includes(filter.trim().toLowerCase()),
  );
  async function copy(command: string) {
    try {
      await navigator.clipboard.writeText(command);
      setMessage(command + " copied");
    } catch {
      setMessage("Select the command to copy it manually.");
    }
  }
  return (
    <>
      <input
        aria-label="Search commands"
        className="w-full rounded-lg border p-3"
        placeholder="Search commands…"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />
      <ul className="divide-y">
        {results.map(([command, details]) => (
          <li
            key={command}
            className="flex items-center justify-between gap-1 py-3.5"
          >
            <div>
              <code className="text-sm text-primary break-all">{command}</code>
              <p className="mt-1 text-sm text-muted-foreground">{details}</p>
            </div>
            <Button
              size="icon"
              variant="ghost"
              className="text-muted-foreground"
              aria-label={"Copy " + command}
              onClick={() => copy(command)}
            >
              {message === command + " copied" ? (
                <Check className="text-primary" />
              ) : (
                <Copy />
              )}
            </Button>
          </li>
        ))}
      </ul>
      {!results.length && (
        <p className="mt-4">No matching commands. Try “branch”.</p>
      )}
      <span
        role="status"
        className={message.endsWith(" copied") ? "sr-only" : "text-sm"}
      >
        {message}
      </span>
    </>
  );
}
export function Commands() {
  return (
    <Modal
      title="Command guide"
      description="Replace a name in angle brackets with your file or branch name."
      trigger={
        <button className="guide" aria-label="Command guide">
          <BookOpen size={17} />
          <span>Command guide</span>
        </button>
      }
    >
      <CommandList />
    </Modal>
  );
}
