import {
  ensureDir,
  parent,
  resolve,
  type Session,
  type SimulationEvent,
} from "./state";
export function parse(line: string) {
  const args: string[] = [];
  let quote = "",
    word = "",
    started = false,
    pos = -1,
    append = false;
  const flush = () => {
    if (started) args.push(word);
    started = false;
    word = "";
  };
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "\\" && quote !== "'") {
      if (++i === line.length) throw new Error("Incomplete escape");
      word += line[i];
      started = true;
    } else if (quote) {
      if (c === quote) quote = "";
      else word += c;
    } else if (c === '"' || c === "'") {
      quote = c;
      started = true;
    } else if (/\s/.test(c)) flush();
    else if (c === ">") {
      flush();
      if (pos >= 0 || args[0] !== "echo")
        throw new Error("Simulator: only echo supports redirection");
      pos = args.length;
      if (line[i + 1] === ">") {
        append = true;
        i++;
      }
    } else if ("|;&<`".includes(c))
      throw new Error("Simulator: run one command at a time");
    else {
      word += c;
      started = true;
    }
  }
  if (quote) throw new Error("Unterminated quote");
  flush();
  if (pos >= 0) {
    if (args.length !== pos + 1 || !args[pos])
      throw new Error("Expected one output file");
    return { args: args.slice(0, pos), target: args[pos], append };
  }
  return { args };
}
export function usage(ok: unknown, syntax: string) {
  if (!ok) throw new Error("Simulator usage: " + syntax);
}
export function shell(
  s: Session,
  parsed: ReturnType<typeof parse>,
  events: SimulationEvent[],
): string[] {
  const {
    args: [cmd, ...args],
    target,
    append,
  } = parsed;
  const path = (name: string) => resolve(s.cwd, name);
  const write = (p: string, value: string) => {
    if (s.directories.includes(p)) throw new Error(p + ": Is a directory");
    if (!s.directories.includes(parent(p)))
      throw new Error(parent(p) + ": No such directory");
    s.files[p] = value;
    events.push({ type: "FILE_CHANGED", path: p });
  };
  switch (cmd) {
    case undefined:
      return [];
    case "pwd":
      usage(!args.length, "pwd");
      return [s.cwd];
    case "clear":
      usage(!args.length, "clear");
      events.push({ type: "CLEAR" });
      return [];
    case "cd": {
      usage(args.length <= 1, "cd [directory]");
      const p = path(args[0] ?? "/project");
      if (!s.directories.includes(p))
        throw new Error("cd: " + p + ": No such directory");
      s.cwd = p;
      return [];
    }
    case "ls": {
      usage(args.length <= 1 && !args[0]?.startsWith("-"), "ls [path]");
      const p = path(args[0] ?? ".");
      if (p in s.files) return [p.split("/").pop()!];
      if (!s.directories.includes(p))
        throw new Error("ls: " + p + ": No such directory");
      return [...s.directories, ...Object.keys(s.files)]
        .filter((f) => f !== "/" && parent(f) === p)
        .map(
          (f) => f.split("/").pop()! + (s.directories.includes(f) ? "/" : ""),
        )
        .filter((f) => !f.startsWith("."))
        .sort();
    }
    case "mkdir": {
      const recursive = args[0] === "-p";
      if (recursive) args.shift();
      usage(
        args.length && !args.some((a) => a.startsWith("-")),
        "mkdir [-p] directory...",
      );
      for (const a of args) {
        const p = path(a);
        if (!recursive && s.directories.includes(p))
          throw new Error(p + ": File exists");
        if (!recursive && !s.directories.includes(parent(p)))
          throw new Error(parent(p) + ": No such directory");
        ensureDir(s, p);
      }
      return [];
    }
    case "echo": {
      const value = args.join(" ");
      if (!target) return [value];
      const p = path(target);
      write(p, (append ? (s.files[p] ?? "") : "") + value + "\n");
      return [];
    }
    case "touch":
    case "rm":
    case "cat": {
      usage(
        args.length && !args.some((a) => a.startsWith("-")),
        cmd + " file...",
      );
      let output = "";
      for (const a of args) {
        const p = path(a);
        if (cmd === "touch") {
          if (!(p in s.files)) write(p, "");
          continue;
        }
        if (!(p in s.files)) throw new Error(p + ": No such file");
        if (cmd === "cat") output += s.files[p];
        else {
          delete s.files[p];
          events.push({ type: "FILE_CHANGED", path: p });
        }
      }
      return output ? output.replace(/\n$/, "").split("\n") : [];
    }
    default:
      throw new Error("Simulator: unsupported command: " + cmd);
  }
}
