/**
 * Minimal concurrency-limited task pool (no external dependency).
 * Runs `items` through `worker` with at most `limit` in flight at once.
 */
export async function runWithConcurrency<T>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<void>,
): Promise<void> {
  let cursor = 0;
  const poolSize = Math.max(1, Math.min(limit, items.length || 1));

  async function runNext(): Promise<void> {
    while (cursor < items.length) {
      const index = cursor++;
      await worker(items[index], index);
    }
  }

  await Promise.all(Array.from({ length: poolSize }, () => runNext()));
}
