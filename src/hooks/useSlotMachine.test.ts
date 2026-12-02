import { describe, expect, it } from 'vitest';
import { REEL_DURATIONS, STOP_TIMES } from './useSlotMachine';

describe('スロットの停止タイミング', () => {
  it('左のリールから順に止まる', () => {
    expect(STOP_TIMES[0]).toBeLessThan(STOP_TIMES[1]);
    expect(STOP_TIMES[1]).toBeLessThan(STOP_TIMES[2]);
  });

  it('停止判定はリールの回転アニメーションが終わった後に来る', () => {
    // トランジションは spin から 40ms 後に始まる
    REEL_DURATIONS.forEach((d, i) => {
      expect(STOP_TIMES[i]).toBeGreaterThanOrEqual(40 + d * 1000);
    });
  });

  it('以前 (最後のリールが約3秒で停止) よりゆっくり止まる', () => {
    expect(STOP_TIMES[2]).toBeGreaterThan(3000);
  });
});
