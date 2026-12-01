/** Message levels, lowest first; `silent` prints nothing. */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';
type MessageLevel = Exclude<LogLevel, 'silent'>;

const ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 };

/** Scoped logger returned by `createLogger`. */
export interface Logger {
  debug(message: string, ...details: unknown[]): void;
  info(message: string, ...details: unknown[]): void;
  warn(message: string, ...details: unknown[]): void;
  error(message: string, ...details: unknown[]): void;
  /** A logger for a sub-area, e.g. `log.child('api')` prints `[tests:api]`. */
  child(scope: string): Logger;
}

/** Options for `createLogger`. */
export interface LoggerOptions {
  /** Minimum level printed. Defaults to `LOG_LEVEL`, then `info`. */
  level?: LogLevel;
  /** Where lines go. Defaults to the matching `console` method. */
  sink?: (level: MessageLevel, line: string, details: unknown[]) => void;
}

const consoleSink: NonNullable<LoggerOptions['sink']> = (level, line, details) => {
  console[level](line, ...details);
};

/** Small, dependency-free logger: `createLogger('checkout').info('Paid')` prints `INFO  [checkout] Paid`. */
export function createLogger(scope: string, options: LoggerOptions = {}): Logger {
  const level = options.level ?? parseLevel(process.env.LOG_LEVEL) ?? 'info';
  const sink = options.sink ?? consoleSink;

  const write =
    (messageLevel: MessageLevel) =>
    (message: string, ...details: unknown[]): void => {
      if (ORDER[messageLevel] < ORDER[level]) return;
      sink(messageLevel, `${messageLevel.toUpperCase().padEnd(5)} [${scope}] ${message}`, details);
    };

  return {
    debug: write('debug'),
    info: write('info'),
    warn: write('warn'),
    error: write('error'),
    child: (child) => createLogger(`${scope}:${child}`, { level, sink }),
  };
}

function parseLevel(value: string | undefined): LogLevel | undefined {
  const normalized = value?.trim().toLowerCase();
  return normalized !== undefined && Object.hasOwn(ORDER, normalized) ? (normalized as LogLevel) : undefined;
}
