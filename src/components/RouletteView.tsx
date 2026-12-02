import { useEffect } from 'react';
import type { Member, SelectionRecord } from '../types';
import { SlotMachine } from './SlotMachine';
import { WinnerReveal } from './WinnerReveal';
import { useRoulette } from '../hooks/useRoulette';
import { useLeaveConfirmation } from '../hooks/useLeaveConfirmation';
import { NotEnoughMembers } from './NotEnoughMembers';
import { getNextMonday } from '../utils/constants';

interface Props {
  members: Member[];
  lastWinner: Member | null;
  excludeLast: boolean;
  recentWinnerIds: string[];
  getEligibleMembers: (excludeLast: boolean) => Member[];
  onWin: (member: Member) => void;
  onAddHistory: (record: SelectionRecord) => void;
  /** 抽選中・確定前かどうかが変わったときに呼ばれる */
  onBusyChange?: (busy: boolean) => void;
}

export function RouletteView({
  members,
  lastWinner,
  excludeLast,
  recentWinnerIds,
  getEligibleMembers,
  onWin,
  onAddHistory,
  onBusyChange,
}: Props) {
  const { phase, winner, offset, spinMembers, spin, reset } = useRoulette();
  // 回してから「確定」するまでの間は、ページを離れる前に確認する
  useLeaveConfirmation(phase !== 'idle');
  // 抽選中・確定前は、親が抽選対象パネルを変更できないようにする
  useEffect(() => {
    onBusyChange?.(phase !== 'idle');
  }, [phase, onBusyChange]);

  const eligible = getEligibleMembers(excludeLast);

  const handleSpin = () => {
    if (eligible.length < 2) return;
    spin(eligible, recentWinnerIds);
  };

  const handleConfirm = () => {
    if (!winner) return;
    onWin(winner);
    onAddHistory({
      id: crypto.randomUUID(),
      memberId: winner.id,
      memberName: winner.name,
      weekOf: getNextMonday(),
      selectedAt: new Date().toISOString(),
    });
    reset(true);
  };

  const handleReset = () => {
    reset();
    spin(eligible, recentWinnerIds);
  };

  if (members.length < 2) {
    return <NotEnoughMembers />;
  }

  return (
    <div className="flex flex-col items-center">
      {/* 当選後の操作ボタン。確定の押し忘れを防ぐため、画面上部 (スロットの上) に表示する。
          ボタンが出たときにレイアウトがずれないよう、場所は常に確保しておく */}
      <div className="mb-6 flex h-11 items-center justify-center gap-3">
        {phase === 'celebrating' && winner && (
          <>
            <button
              onClick={handleConfirm}
              className="animate-glow-pulse rounded-lg bg-green-600 px-6 py-2 font-bold text-white transition hover:bg-green-500"
            >
              ✓ 確定して履歴に保存
            </button>
            <button
              onClick={handleReset}
              className="rounded-lg bg-slate-700 px-6 py-2 font-bold text-white transition hover:bg-slate-600"
            >
              やり直す
            </button>
          </>
        )}
      </div>

      {/* Last winner info */}
      {lastWinner && excludeLast && (
        <div className="mb-4 rounded-lg bg-slate-800/50 px-4 py-2 text-sm text-slate-400">
          前回: <span className="text-amber-400">{lastWinner.name}</span> さん（除外中）
        </div>
      )}

      {/* Slot machine */}
      <SlotMachine members={spinMembers ?? eligible} phase={phase} offset={offset} />

      {/* Controls */}
      {phase === 'idle' && (
        <button
          onClick={handleSpin}
          disabled={eligible.length < 2}
          className="mt-8 animate-pulse rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 px-12 py-4 text-2xl font-black text-white shadow-[0_0_30px_rgba(245,158,11,0.3)] transition hover:scale-105 hover:shadow-[0_0_40px_rgba(245,158,11,0.5)] active:scale-95 disabled:animate-none disabled:opacity-40"
        >
          SPIN!
        </button>
      )}

      {phase === 'spinning' && (
        <div className="mt-8 text-lg text-blue-400 animate-pulse">
          抽選中...
        </div>
      )}

      {/* Winner reveal */}
      {phase === 'celebrating' && winner && (
        <div className="px-4 pb-4">
          <WinnerReveal winner={winner} />
        </div>
      )}
    </div>
  );
}
