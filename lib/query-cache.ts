const cache = new Map<string, { data: unknown; ts: number }>()
const TTL = 30_000

export async function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.ts < TTL) return hit.data as T
  const data = await fn()
  cache.set(key, { data, ts: Date.now() })
  return data
}

export function invalidate(key: string) { cache.delete(key) }
