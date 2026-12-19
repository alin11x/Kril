import type { KvNamespaceLike } from './env';

interface MemoryBucket {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, MemoryBucket>();

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetEpochSeconds: number;
}

export async function checkIpRateLimit(params: {
  ip: string;
  bucketKey: string;
  maxRequests?: number;
  windowSeconds?: number;
  kv?: KvNamespaceLike;
  nowMs?: number;
}): Promise<RateLimitResult> {
  const limit = params.maxRequests ?? 20;
  const windowSeconds = params.windowSeconds ?? 60;
  const nowMs = params.nowMs ?? Date.now();
  const windowId = Math.floor(nowMs / (windowSeconds * 1000));
  const resetEpochSeconds = (windowId + 1) * windowSeconds;
  const key = `rl:${params.bucketKey}:${params.ip}:${windowId}`;

  if (params.kv) {
    try {
      const existingRaw = await params.kv.get(key);
      const current = existingRaw ? Number.parseInt(existingRaw, 10) || 0 : 0;
      const next = current + 1;
      if (next > limit) {
        return {
          allowed: false,
          limit,
          remaining: 0,
          resetEpochSeconds,
        };
      }
      await params.kv.put(key, String(next), {
        expirationTtl: windowSeconds + 10,
      });
      return {
        allowed: true,
        limit,
        remaining: Math.max(0, limit - next),
        resetEpochSeconds,
      };
    } catch {
      // Fall through to in-memory fallback if KV fails transiently
    }
  }

  // Prune expired buckets opportunistically when map grows
  if (memoryBuckets.size > 500) {
    for (const [entryKey, bucket] of memoryBuckets.entries()) {
      if (bucket.resetAt <= nowMs) {
        memoryBuckets.delete(entryKey);
      }
    }
  }

  const existing = memoryBuckets.get(key);
  if (!existing || existing.resetAt <= nowMs) {
    const resetAt = resetEpochSeconds * 1000;
    memoryBuckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      limit,
      remaining: Math.max(0, limit - 1),
      resetEpochSeconds,
    };
  }

  existing.count += 1;
  if (existing.count > limit) {
    return {
      allowed: false,
      limit,
      remaining: 0,
      resetEpochSeconds,
    };
  }

  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - existing.count),
    resetEpochSeconds,
  };
}

export function resetMemoryRateLimiter(): void {
  memoryBuckets.clear();
}
