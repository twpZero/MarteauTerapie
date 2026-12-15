/**
 * A tiny simulated shell for practice labs: a read-only file system, a few standard
 * commands with pipes, and scripted commands (network tools, process control) whose
 * output can depend on what the learner already did.
 */

export interface ScriptedCommand {
  /** Regular expression matched against one command of a pipeline (spaces collapsed). */
  match: string;
  output: string;
  /** Recorded when the command runs, for objectives the range checks. */
  effect?: string;
  /** Only matches once this effect was recorded… */
  requires?: string;
  /** …or only while it was not. */
  unless?: string;
}

export interface Machine {
  hostname: string;
  user: string;
  home: string;
  motd?: string;
  /** Absolute path -> content. Directories are implied by the paths. */
  files: Record<string, string>;
  commands: ScriptedCommand[];
}

export interface ShellState {
  cwd: string;
  effects: string[];
  history: string[];
}

export interface ShellResult {
  output: string;
  state: ShellState;
  /** The learner asked to clear the screen. */
  clear?: boolean;
}

export const initialShell = (m: Machine): ShellState => ({ cwd: m.home, effects: [], history: [] });

const HELP = `Available commands:
  ls [-a] [path]      list files          cd [path]         change directory
  cat <file>...       print files         pwd               current directory
  grep [-i] [-v] [-c] <pattern> [file]... search text      head/tail [-n N] [file]
  wc [-l] [file]      count lines         sort [-r] / uniq [-c]
  whoami, hostname, echo, history, clear
Commands can be chained with |. Network and system tools of the scenario work too.`;

/** Split a command into words, honouring single and double quotes. */
export function tokenize(line: string): string[] {
  const words: string[] = [];
  let word = '';
  let quote: string | undefined;
  let has = false;
  for (const ch of line) {
    if (quote) {
      if (ch === quote) quote = undefined;
      else word += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      has = true;
    } else if (/\s/.test(ch)) {
      if (has || word) words.push(word);
      word = '';
      has = false;
    } else {
      word += ch;
    }
  }
  if (has || word) words.push(word);
  return words;
}

/** Split a line on pipes that are not inside quotes. */
function splitPipes(line: string): string[] {
  const parts: string[] = [];
  let part = '';
  let quote: string | undefined;
  for (const ch of line) {
    if (quote) {
      if (ch === quote) quote = undefined;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '|') {
      parts.push(part.trim());
      part = '';
      continue;
    }
    part += ch;
  }
  parts.push(part.trim());
  return parts;
}

export function resolvePath(m: Machine, cwd: string, path = '.'): string {
  const raw = path === '~' || path.startsWith('~/') ? m.home + path.slice(1) : path;
  const parts = (raw.startsWith('/') ? raw : `${cwd}/${raw}`).split('/');
  const out: string[] = [];
  for (const p of parts) {
    if (!p || p === '.') continue;
    if (p === '..') out.pop();
    else out.push(p);
  }
  return `/${out.join('/')}`;
}

const isDir = (m: Machine, path: string) =>
  path === '/' || Object.keys(m.files).some((f) => f.startsWith(`${path}/`));
const isFile = (m: Machine, path: string) => path in m.files;

function children(m: Machine, dir: string): string[] {
  const prefix = dir === '/' ? '/' : `${dir}/`;
  const names = new Set<string>();
  for (const f of Object.keys(m.files)) {
    if (!f.startsWith(prefix)) continue;
    const rest = f.slice(prefix.length);
    const [first, ...more] = rest.split('/');
    names.add(more.length ? `${first}/` : first!);
  }
  return [...names].sort();
}

const lines = (text: string) => (text === '' ? [] : text.replace(/\n$/, '').split('\n'));
const join = (ls: string[]) => ls.join('\n');

/** Leading flags ("-i", "-n 5", "-5") and the remaining arguments. */
function options(args: string[], withValue: string[] = []) {
  const flags = new Map<string, string | true>();
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (rest.length === 0 && /^-\d+$/.test(a)) flags.set('n', a.slice(1));
    else if (rest.length === 0 && a.startsWith('-') && a.length > 1) {
      for (const f of a.slice(1)) {
        if (withValue.includes(f)) flags.set(f, args[++i] ?? '');
        else flags.set(f, true);
      }
    } else rest.push(a);
  }
  return { flags, rest };
}

type Run = { out: string; error?: boolean };

function readInputs(m: Machine, s: ShellState, cmd: string, files: string[], stdin?: string) {
  if (files.length === 0) return { texts: [stdin ?? ''], errors: [] as string[] };
  const texts: string[] = [];
  const errors: string[] = [];
  for (const f of files) {
    const p = resolvePath(m, s.cwd, f);
    if (isFile(m, p)) texts.push(m.files[p]!);
    else
      errors.push(`${cmd}: ${f}: ${isDir(m, p) ? 'Is a directory' : 'No such file or directory'}`);
  }
  return { texts, errors };
}

function builtin(m: Machine, s: ShellState, words: string[], stdin?: string): Run | undefined {
  const [cmd, ...args] = words;
  switch (cmd) {
    case 'help':
      return { out: HELP };
    case 'pwd':
      return { out: s.cwd };
    case 'whoami':
      return { out: m.user };
    case 'hostname':
      return { out: m.hostname };
    case 'echo':
      return { out: args.join(' ') };
    case 'history':
      return { out: join(s.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`)) };
    case 'cd': {
      const p = resolvePath(m, s.cwd, args[0] ?? '~');
      if (!isDir(m, p)) return { out: `cd: ${args[0]}: No such file or directory`, error: true };
      s.cwd = p;
      return { out: '' };
    }
    case 'ls': {
      const { flags, rest } = options(args);
      const target = resolvePath(m, s.cwd, rest[0] ?? '.');
      if (isFile(m, target)) return { out: rest[0]! };
      if (!isDir(m, target)) {
        return { out: `ls: cannot access '${rest[0]}': No such file or directory`, error: true };
      }
      const all = children(m, target);
      return { out: (flags.has('a') ? all : all.filter((n) => !n.startsWith('.'))).join('  ') };
    }
    case 'cat': {
      const { texts, errors } = readInputs(m, s, 'cat', args, stdin);
      return {
        out: join([...texts.map((t) => t.replace(/\n$/, '')), ...errors]),
        error: !!errors.length,
      };
    }
    case 'grep': {
      const { flags, rest } = options(args);
      const [pattern, ...files] = rest;
      if (pattern === undefined)
        return { out: 'usage: grep [-i] [-v] [-c] pattern [file]...', error: true };
      let re: RegExp;
      try {
        re = new RegExp(pattern, flags.has('i') ? 'i' : '');
      } catch {
        return { out: `grep: invalid pattern '${pattern}'`, error: true };
      }
      const { texts, errors } = readInputs(m, s, 'grep', files, stdin);
      const many = files.length > 1;
      const found = texts.flatMap((text, i) =>
        lines(text)
          .filter((l) => re.test(l) !== flags.has('v'))
          .map((l) => (many ? `${files[i]}:${l}` : l)),
      );
      const out = flags.has('c') ? String(found.length) : join(found);
      return { out: join([out, ...errors].filter(Boolean)) };
    }
    case 'head':
    case 'tail': {
      const { flags, rest } = options(args, ['n']);
      const n = Number(flags.get('n') ?? 10) || 10;
      const { texts, errors } = readInputs(m, s, cmd, rest, stdin);
      const all = texts.flatMap(lines);
      return { out: join([...(cmd === 'head' ? all.slice(0, n) : all.slice(-n)), ...errors]) };
    }
    case 'wc': {
      const { rest } = options(args);
      const { texts, errors } = readInputs(m, s, 'wc', rest, stdin);
      return { out: join([String(texts.flatMap(lines).length), ...errors]) };
    }
    case 'sort': {
      const { flags, rest } = options(args);
      const { texts } = readInputs(m, s, 'sort', rest, stdin);
      const sorted = texts.flatMap(lines).sort();
      const numeric = flags.has('n')
        ? sorted.sort((a, b) => parseFloat(a) - parseFloat(b))
        : sorted;
      return { out: join(flags.has('r') ? numeric.reverse() : numeric) };
    }
    case 'uniq': {
      const { flags, rest } = options(args);
      const { texts } = readInputs(m, s, 'uniq', rest, stdin);
      const runs: [string, number][] = [];
      for (const l of texts.flatMap(lines)) {
        const last = runs[runs.length - 1];
        if (last && last[0] === l) last[1]++;
        else runs.push([l, 1]);
      }
      return {
        out: join(runs.map(([l, n]) => (flags.has('c') ? `${String(n).padStart(7)} ${l}` : l))),
      };
    }
    default:
      return undefined;
  }
}

function scripted(m: Machine, s: ShellState, command: string): Run | undefined {
  const normalized = command.replace(/\s+/g, ' ').trim();
  const found = m.commands.find(
    (c) =>
      new RegExp(`^(?:${c.match})$`).test(normalized) &&
      (!c.requires || s.effects.includes(c.requires)) &&
      (!c.unless || !s.effects.includes(c.unless)),
  );
  if (!found) return undefined;
  if (found.effect && !s.effects.includes(found.effect)) s.effects = [...s.effects, found.effect];
  return { out: found.output.replace(/\n$/, '') };
}

/** Run one line typed by the learner. Pure: returns the next state. */
export function runCommand(m: Machine, state: ShellState, line: string): ShellResult {
  const trimmed = line.trim();
  if (!trimmed) return { output: '', state };
  const s: ShellState = { ...state, history: [...state.history, trimmed] };
  if (trimmed === 'clear') return { output: '', state: s, clear: true };
  let stdin: string | undefined;
  for (const part of splitPipes(trimmed)) {
    const words = tokenize(part);
    if (words.length === 0) return { output: 'syntax error near unexpected token `|`', state: s };
    const run = scripted(m, s, part) ?? builtin(m, s, words, stdin);
    if (!run) return { output: `${words[0]}: command not found`, state: s };
    stdin = run.out;
    if (run.error) break;
  }
  return { output: stdin ?? '', state: s };
}
