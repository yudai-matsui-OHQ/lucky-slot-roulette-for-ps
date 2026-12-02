import { useState, useCallback, useRef, useEffect } from 'react';
import type { Member } from '../types';
import { selectWinnerIndex } from '../utils/random';

export type LightPhase = 'idle' | 'spinning' | 'celebrating';

/* ── Tuning knobs ────────────────────────────────── */
const MIN_STEPS = 24; // 人数が少なくても最低これだけは光が回る
const MIN_CYCLES = 3; // 最低周回数
const FAST_MS = 45; // 開始直後の1コマの間隔
const SLOW_MS = 420; // 停止直前の1コマの間隔
const BETWEEN_ROUNDS_MS = 1400; // 1人目が止まってから2人目を回し始めるまで
const CELEBRATE_DELAY_MS = 500; // 最後の人が止まってから当選表示に移るまで

/**
 * 光を何コマ進めるか。start から数えて最後のコマがちょうど winnerIdx に止まる。
 */
export function lightStepCount(count: number, startIdx: number, winnerIdx: number): number {
  const cycles = Math.max(MIN_CYCLES, Math.ceil(MIN_STEPS / count));
  return cycles * count + ((winnerIdx - startIdx + count) % count);
}

/**
 * 各コマの待ち時間(ms)。最初は速く、終盤ほど遅くなる (3次のイーズアウト)。
 */
export function lightDelays(steps: number): number[] {
  return Array.from({ length: steps }, (_, k) => {
    const t = steps === 1 ? 1 : k / (steps - 1);
    return Math.round(FAST_MS + (SLOW_MS - FAST_MS) * t ** 3);
  });
}

/**
 * 1回の抽選で選ぶ当選者を、重複なしで順番に決める。
 * 各回は「まだ選ばれていない人」から selectWinnerIndex (直近当選者の重み減衰つき) で選ぶ。
 * 返り値は eligible 内のインデックス。
 */
export function pickWinnerIndexes(
  eligible: Member[],
  recentWinnerIds: string[],
  rounds: number,
): number[] {
  const picked: number[] = [];
  for (let r = 0; r < Math.min(rounds, eligible.length); r++) {
    const candidates = eligible.map((_, i) => i).filter((i) => !picked.includes(i));
    const idx = selectWinnerIndex(
      candidates.map((i) => eligible[i].id),
      recentWinnerIds,
    );
    picked.push(candidates[idx]);
  }
  return picked;
}

/**
 * メンバーを順番に光らせ、減速して当選者で止める抽選の状態管理。
 * rounds 人を続けて選ぶ。2回目以降は、すでに選ばれた人を飛ばして光が回る。
 */
export function useLightRoulette() {
  const [phase, setPhase] = useState<LightPhase>('idle');
  const [litIndex, setLitIndex] = useState<number | null>(null);
  const [winners, setWinners] = useState<Member[]>([]);
  const [spinMembers, setSpinMembers] = useState<Member[] | null>(null);
  const timerRef = useRef(0);

  const cancel = () => clearTimeout(timerRef.current);
  useEffect(() => cancel, []);

  const spin = useCallback(
    (eligible: Member[], recentWinnerIds: string[] = [], rounds = 1) => {
      if (eligible.length < 2) return;
      cancel();

      const winnerIndexes = pickWinnerIndexes(eligible, recentWinnerIds, rounds);

      setWinners([]);
      setSpinMembers(eligible);
      setPhase('spinning');
      setLitIndex(0);

      const runRound = (round: number) => {
        // この回で光が通るのは、まだ選ばれていない人だけ
        const decided = winnerIndexes.slice(0, round);
        const candidates = eligible.map((_, i) => i).filter((i) => !decided.includes(i));
        const n = candidates.length;
        const winnerPos = candidates.indexOf(winnerIndexes[round]);
        const delays = lightDelays(lightStepCount(n, 0, winnerPos));

        setLitIndex(candidates[0]);
        let step = 0;
        const tick = () => {
          step += 1;
          setLitIndex(candidates[step % n]);
          if (step < delays.length) {
            timerRef.current = window.setTimeout(tick, delays[step - 1]);
            return;
          }
          setWinners(winnerIndexes.slice(0, round + 1).map((i) => eligible[i]));
          if (round + 1 < winnerIndexes.length) {
            timerRef.current = window.setTimeout(() => runRound(round + 1), BETWEEN_ROUNDS_MS);
          } else {
            timerRef.current = window.setTimeout(
              () => setPhase('celebrating'),
              CELEBRATE_DELAY_MS,
            );
          }
        };
        timerRef.current = window.setTimeout(tick, delays[0]);
      };
      runRound(0);
    },
    [],
  );

  const reset = useCallback(() => {
    cancel();
    setPhase('idle');
    setWinners([]);
    setSpinMembers(null);
    setLitIndex(null);
  }, []);

  return { phase, litIndex, winners, spinMembers, spin, reset };
}
