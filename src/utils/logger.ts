/**
 * Minimal, safe structured logger.
 *
 * - Single-line JSON to stdout (info/warn) or stderr (error).
 * - Values of sensitive-looking keys (secret, password, token, cookie,
 *   authorization, api key, webhook) are redacted before writing.
 * - Depth-limited so cyclic or deeply nested objects can never crash
 *   the process or flood the logs.
 */

type LogMeta = Record<string, unknown>;

const SENSITIVE_KEY_PATTERN = /(secret|password|passwd|token|authorization|cookie|api[-_]?key|webhook)/i;
const MAX_DEPTH = 4;
const MAX_ARRAY_ITEMS = 20;

function sanitize(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;

  const type = typeof value;
  if (type === "bigint") return value.toString();
  if (type !== "object") return type === "function" ? "[Function]" : value;

  if (depth >= MAX_DEPTH) return "[Depth limit]";
  if (value instanceof Error) return { name: value.name, message: value.message };
  if (Array.isArray(value)) return value.slice(0, MAX_ARRAY_ITEMS).map((item) => sanitize(item, depth + 1));

  const source = value as Record<string, unknown>;
  const result: LogMeta = {};
  for (const key of Object.keys(source)) {
    result[key] = SENSITIVE_KEY_PATTERN.test(key) ? "[REDACTED]" : sanitize(source[key], depth + 1);
  }
  return result;
}

function write(level: "info" | "warn" | "error", message: string, meta?: LogMeta): void {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(meta ? { meta: sanitize(meta) } : {}),
  };

  let line: string;
  try {
    line = JSON.stringify(entry);
  } catch {
    line = JSON.stringify({ timestamp: entry.timestamp, level, message, meta: "[Unserialisable]" });
  }

  const stream = level === "error" ? process.stderr : process.stdout;
  stream.write(`${line}\n`);
}

export const logger = {
  info: (message: string, meta?: LogMeta): void => write("info", message, meta),
  warn: (message: string, meta?: LogMeta): void => write("warn", message, meta),
  error: (message: string, meta?: LogMeta): void => write("error", message, meta),
};
