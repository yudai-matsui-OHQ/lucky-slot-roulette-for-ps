import { useEffect } from 'react';
import { motion } from 'framer-motion';
import type { Member } from '../types';
import { useLightRoulette } from '../hooks/useLightRoulette';
import { useLeaveConfirmation } from '../hooks/useLeaveConfirmation';
import { NotEnoughMembers } from './NotEnoughMembers';
import { fireConfetti } from '../utils/confetti';
import { ROULETTE_PICKS } from '../utils/constants';

interface Props {
  /** ルーレットの抽選対象として選ばれているメンバー */
  members: Member[];
  /** 前回のルーレット抽選で選ばれた人たち (除外表示用) */
  lastWinners: Member[];
  excludeLast: boolean;
  recentWinnerIds: string[];
  getEligibleMembers: (excludeLast: boolean) => Member[];
  onConfirm: (winners: Member[]) => void;
  /** 抽選中・確定前かどうかが変わったときに呼ばれる */
  onBusyChange?: (busy: boolean) => void;
}

const WHEEL_SIZE = 300; // 円の外接正方形(px)
const MAX_ITEM = 64; // メンバー1人分の円の最大直径(px)

/**
 * ルーレット式の抽選画面。メンバーを円形に並べ、光が順番に移動しながら減速し、
 * 止まったメンバーが当選者になる。1人目が決まると続けて2人目を抽選する。
 */
export function LightRouletteView({
  members,
  lastWinners,
  excludeLast,
  recentWinnerIds,
  getEligibleMembers,
  onConfirm,
  onBusyChange,
}: Props) {
  const { phase, litIndex, winners, spinMembers, spin, reset } = useLightRoulette();
  // 回してから「確定」するまでの間は、ページを離れる前に確認する
  useLeaveConfirmation(phase !== 'idle');
  // 抽選中・確定前は、親が抽選対象パネルを変更できないようにする
  useEffect(() => {
    onBusyChange?.(phase !== 'idle');
  }, [phase, onBusyChange]);

  const eligible = getEligibleMembers(excludeLast);

  const handleSpin = () => {
    if (eligible.length < 2) return;
    spin(eligible, recentWinnerIds, ROULETTE_PICKS);
  };

  const handleConfirm = () => {
    if (winners.length === 0) return;
    onConfirm(winners);
    reset();
  };

  if (members.length < 2) {
    return <NotEnoughMembers />;
  }

  const wheel = spinMembers ?? eligible;
  const n = wheel.length;
  // 隣り合う円が重ならない大きさにする
  const item = Math.min(MAX_ITEM, Math.floor(((Math.PI * (WHEEL_SIZE - MAX_ITEM)) / n) * 0.85));
  const radius = (WHEEL_SIZE - item) / 2;
  const stopped = phase === 'celebrating';
  const centerName =
    litIndex !== null ? wheel[litIndex]?.name : eligible.length < 2 ? '人数不足' : 'READY';

  return (
    <div className="flex flex-col items-center">
      {/* 当選後の操作ボタン。確定の押し忘れを防ぐため、画面上部に表示する。
          ボタンが出たときにレイアウトがずれないよう、場所は常に確保しておく */}
      <div className="mb-6 flex h-11 items-center justify-center gap-3">
        {stopped && winners.length > 0 && (
          <>
            <button
              onClick={handleConfirm}
              className="animate-glow-pulse rounded-lg bg-green-600 px-6 py-2 font-bold text-white transition hover:bg-green-500"
            >
              ✓ 確定して履歴に保存
            </button>
            <button
              onClick={handleSpin}
              className="rounded-lg bg-slate-700 px-6 py-2 font-bold text-white transition hover:bg-slate-600"
            >
              やり直す
            </button>
          </>
        )}
      </div>

      {lastWinners.length > 0 && excludeLast && (
        <div className="mb-4 rounded-lg bg-slate-800/50 px-4 py-2 text-sm text-slate-400">
          前回:{' '}
          <span className="text-amber-400">{lastWinners.map((m) => m.name).join('・')}</span>{' '}
          さん（除外中）
        </div>
      )}

      {/* ルーレット盤 */}
      <div
        className="relative rounded-full border-4 border-slate-500/50 bg-slate-900 shadow-[0_0_30px_rgba(59,130,246,0.15),inset_0_2px_20px_rgba(0,0,0,0.5)]"
        style={{ width: WHEEL_SIZE + 24, height: WHEEL_SIZE + 24 }}
      >
        {wheel.map((member, i) => {
          // 12時の位置から時計回りに並べる
          const angle = (2 * Math.PI * i) / n - Math.PI / 2;
          const lit = litIndex === i;
          const order = winners.findIndex((w) => w.id === member.id);
          const chosen = order !== -1;
          return (
            <div
              key={member.id}
              data-testid="roulette-item"
              data-lit={lit}
              className={`absolute flex items-center justify-center rounded-full font-bold text-white transition-[box-shadow,transform,opacity] duration-100 ${
                chosen
                  ? 'z-10 scale-125 shadow-[0_0_24px_8px_rgba(251,191,36,0.85)] ring-4 ring-amber-300'
                  : lit
                    ? 'z-10 scale-125 shadow-[0_0_20px_6px_rgba(255,255,255,0.6)] ring-4 ring-white'
                    : litIndex === null
                      ? 'opacity-90'
                      : 'opacity-40'
              }`}
              style={{
                width: item,
                height: item,
                left: 12 + radius + radius * Math.cos(angle),
                top: 12 + radius + radius * Math.sin(angle),
                backgroundColor: member.color,
                fontSize: item * 0.4,
              }}
              title={member.name}
            >
              {member.name.charAt(0)}
              {chosen && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[11px] font-black text-slate-950">
                  {order + 1}
                </span>
              )}
            </div>
          );
        })}

        {/* 中央: 光っているメンバーの名前 */}
        <div className="absolute inset-0 flex flex-col items-center justify-center px-24 text-center">
          {phase === 'spinning' && litIndex !== null && (
            <span className="text-xs text-slate-500">
              {/* 光が止まった当選者の上では、その人が何人目かを表示する */}
              {(() => {
                const order = winners.findIndex((w) => w.id === wheel[litIndex]?.id);
                return order !== -1 ? order + 1 : Math.min(winners.length + 1, ROULETTE_PICKS);
              })()}
              人目
            </span>
          )}
          <span className="max-w-full truncate text-xl font-bold text-white">{centerName}</span>
        </div>
      </div>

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
          {winners.length > 0
            ? `1人目は ${winners[0].name} さん！ 続けて2人目…`
            : '抽選中...'}
        </div>
      )}

      {stopped && winners.length > 0 && <PairReveal winners={winners} />}

    </div>
  );
}

function PairReveal({ winners }: { winners: Member[] }) {
  const key = winners.map((w) => w.id).join(',');
  useEffect(() => {
    fireConfetti();
  }, [key]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      className="mt-6 px-4 pb-4 text-center"
    >
      <p className="mb-3 text-lg text-amber-400">おめでとう!</p>
      <p className="text-2xl font-bold text-white">今回のラッキーパーソンは</p>
      <div className="mt-4 flex justify-center gap-8">
        {winners.map((w, i) => (
          <div key={w.id} className="flex flex-col items-center">
            <div
              className="flex h-20 w-20 items-center justify-center rounded-full text-3xl font-bold text-white shadow-[0_0_30px_rgba(245,158,11,0.4)]"
              style={{ backgroundColor: w.color }}
            >
              {w.name.charAt(0)}
            </div>
            <p className="mt-2 text-xs text-slate-400">{i + 1}人目</p>
            <p className="text-3xl font-black text-amber-400">{w.name}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-lg text-white">さんです!</p>
    </motion.div>
  );
}
