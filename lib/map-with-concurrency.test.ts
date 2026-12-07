import { describe, expect, it } from 'vitest';
import { mapWithConcurrency } from './map-with-concurrency';

describe('mapWithConcurrency', () => {
  it('keeps input order and never runs more than the limit at once', async () => {
    let running = 0;
    let peak = 0;
    const results = await mapWithConcurrency({
      items: [5, 1, 4, 2, 3, 0],
      limit: 2,
      run: async (ms) => {
        running++;
        peak = Math.max(peak, running);
        await new Promise((resolve) => setTimeout(resolve, ms));
        running--;
        return ms * 10;
      },
    });
    expect(results).toEqual([50, 10, 40, 20, 30, 0]);
    expect(peak).toBe(2);
  });

  it('rejects when one item fails', async () => {
    await expect(
      mapWithConcurrency({
        items: [1, 2],
        limit: 4,
        run: async (n) => {
          if (n === 2) throw new Error('boom');
          return n;
        },
      }),
    ).rejects.toThrow('boom');
  });

  it('answers an empty list for no items', async () => {
    expect(await mapWithConcurrency({ items: [], limit: 3, run: async (n: number) => n })).toEqual([]);
  });
});
