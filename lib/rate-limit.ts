// In-memory sliding-window rate limiter for login attempts.
// Suitable for a single-process deployment (PM2 single instance).

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

const attempts = new Map<string, number[]>();

function prune(now: number) {
  for (const [key, times] of attempts) {
    const recent = times.filter((t) => now - t < WINDOW_MS);
    if (recent.length === 0) attempts.delete(key);
    else attempts.set(key, recent);
  }
}

export function isRateLimited(key: string): boolean {
  const now = Date.now();
  if (attempts.size > 10_000) prune(now);
  const recent = (attempts.get(key) || []).filter((t) => now - t < WINDOW_MS);
  attempts.set(key, recent);
  return recent.length >= MAX_ATTEMPTS;
}

export function recordFailedAttempt(key: string) {
  const now = Date.now();
  const recent = (attempts.get(key) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  attempts.set(key, recent);
}

export function clearAttempts(key: string) {
  attempts.delete(key);
}

export function retryAfterMinutes(key: string): number {
  const times = attempts.get(key);
  if (!times || times.length === 0) return 0;
  const oldest = Math.min(...times);
  return Math.max(1, Math.ceil((WINDOW_MS - (Date.now() - oldest)) / 60000));
}
