import { createSession, execute } from "./index";
export function seedSession(commands: string[]) {
  let session = createSession();
  for (const [i, line] of commands.entries()) {
    const result = execute(session, line, () => Date.UTC(2026, 0, 1, 10, i));
    if (!result.success) throw new Error(result.stderr.join(" "));
    session = result.session;
  }
  return session;
}
