type Meta = Record<string, unknown>;

function write(level: "info" | "error", message: string, meta: Meta = {}) {
  if (process.env.NODE_ENV === "test") return;
  const line = JSON.stringify({ level, time: new Date().toISOString(), message, ...meta });
  (level === "error" ? process.stderr : process.stdout).write(line + "\n");
}

export const logger = {
  info: (message: string, meta?: Meta) => write("info", message, meta),
  error: (message: string, meta?: Meta) => write("error", message, meta),
};
