import { describe, expect, it } from 'vitest';
import { lightDelays, lightStepCount, pickWinnerIndexes } from './useLightRoulette';

describe('lightStepCount', () => {
  it.each([
    [2, 0, 1],
    [5, 0, 0],
    [5, 3, 1],
    [12, 0, 11],
    [40, 7, 7],
  ])('%i人・開始%i → 最後のコマが当選者 %i に止まる', (count, start, winner) => {
    const steps = lightStepCount(count, start, winner);
    expect((start + steps) % count).toBe(winner);
  });

  it('人数が少なくても最低24コマ・3周以上回る', () => {
    expect(lightStepCount(2, 0, 0)).toBeGreaterThanOrEqual(24);
    expect(lightStepCount(30, 0, 0)).toBeGreaterThanOrEqual(90);
  });
});

describe('lightDelays', () => {
  it('コマ数ぶんの待ち時間を返し、だんだん遅くなる (減速)', () => {
    const delays = lightDelays(30);
    expect(delays).toHaveLength(30);
    for (let i = 1; i < delays.length; i++) {
      expect(delays[i]).toBeGreaterThanOrEqual(delays[i - 1]);
    }
    expect(delays[0]).toBeLessThan(delays[delays.length - 1]);
  });

  it('1コマでも NaN にならない', () => {
    expect(lightDelays(1)).toEqual([expect.any(Number)]);
    expect(Number.isNaN(lightDelays(1)[0])).toBe(false);
  });
});

describe('pickWinnerIndexes', () => {
  const members = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id, color: '#000' }));

  it('指定人数を重複なしで選ぶ', () => {
    for (let i = 0; i < 50; i++) {
      const picked = pickWinnerIndexes(members, [], 2);
      expect(picked).toHaveLength(2);
      expect(new Set(picked).size).toBe(2);
      picked.forEach((idx) => expect(idx).toBeGreaterThanOrEqual(0));
      picked.forEach((idx) => expect(idx).toBeLessThan(members.length));
    }
  });

  it('人数より多くは選ばない (2人なら2人とも選ばれる)', () => {
    const picked = pickWinnerIndexes(members.slice(0, 2), [], 3);
    expect([...picked].sort()).toEqual([0, 1]);
  });
});
