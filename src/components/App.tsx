import { useState } from 'react';
import type { View, SelectionRecord, DrawMode, Member, PairSelectionRecord } from '../types';
import { useMembers } from '../hooks/useMembers';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useSharedState } from '../hooks/useSharedState';
import { STORAGE_KEYS, getNextMonday, recentRouletteWinnerIds } from '../utils/constants';
import { Header } from './Header';
import { RouletteView } from './RouletteView';
import { SlotArcadeView } from './SlotArcadeView';
import { LightRouletteView } from './LightRouletteView';
import { MemberManager } from './MemberManager';
import { HistoryPanel } from './HistoryPanel';
import { SyncStatusBadge } from './SyncStatusBadge';

const DRAW_MODES: { mode: DrawMode; label: string }[] = [
  { mode: 'drum', label: 'ドラム' },
  { mode: 'slot', label: 'スロット' },
  { mode: 'roulette', label: 'ルーレット' },
];

export default function App() {
  const [view, setView] = useState<View>('roulette');
  const [excludeLast, setExcludeLast] = useSharedState(STORAGE_KEYS.excludeLast, true);
  const [drawMode, setDrawMode] = useLocalStorage<DrawMode>(
    STORAGE_KEYS.drawMode,
    'drum',
  );
  const {
    members,
    lastWinner,
    lastWinnerId,
    setLastWinnerId,
    addMember,
    removeMember,
    updateMember,
    getEligibleMembers,
  } = useMembers();

  const [history, setHistory] = useSharedState<SelectionRecord[]>(
    STORAGE_KEYS.history,
    [],
  );

  const handleAddHistory = (record: SelectionRecord) => {
    setHistory((prev) => [...prev, record]);
  };

  // 直近の当選者ID（index 0 = 前回 ... 4 = 5週前）。重み付き抽選で確率を下げるために使用。
  // RECENT_WINNER_WEIGHTS の長さ（5週分）に合わせて直近5件を参照する。
  const recentWinnerIds = history
    .slice(-5)
    .reverse()
    .map((r) => r.memberId);

  // ルーレット (2名抽選) はドラム/スロットとは別の履歴を持つ。
  // 重み減衰・前回除外もルーレット履歴だけを見る
  const [rouletteHistory, setRouletteHistory] = useSharedState<PairSelectionRecord[]>(
    STORAGE_KEYS.rouletteHistory,
    [],
  );
  const lastRouletteIds = rouletteHistory.at(-1)?.members.map((m) => m.memberId) ?? [];
  const handleConfirmRoulette = (winners: Member[]) => {
    setRouletteHistory((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        members: winners.map((w) => ({ memberId: w.id, memberName: w.name })),
        weekOf: getNextMonday(),
        selectedAt: new Date().toISOString(),
      },
    ]);
  };

  // ドラム / スロットの抽選画面に共通で渡す props
  const drawViewProps = {
    members,
    lastWinner,
    excludeLast,
    recentWinnerIds,
    getEligibleMembers,
    onWin: (member: Member) => setLastWinnerId(member.id),
    onAddHistory: handleAddHistory,
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 to-slate-900 px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <Header
          currentView={view}
          onViewChange={setView}
          excludeLast={excludeLast}
          onToggleExclude={() => setExcludeLast((v) => !v)}
        />

        <div className={view === 'roulette' ? '' : 'hidden'}>
          {/* 抽選モードトグル: ドラム / スロット / ルーレット */}
          <div className="mb-6 flex justify-center">
            <div className="inline-flex rounded-lg bg-slate-800/60 p-1">
              {DRAW_MODES.map(({ mode, label }) => (
                <button
                  key={mode}
                  onClick={() => setDrawMode(mode)}
                  className={`rounded-md px-5 py-1.5 text-sm font-bold transition ${
                    drawMode === mode
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {drawMode === 'slot' ? (
            <SlotArcadeView {...drawViewProps} />
          ) : drawMode === 'roulette' ? (
            <LightRouletteView
              members={members}
              lastWinners={members.filter((m) => lastRouletteIds.includes(m.id))}
              excludeLast={excludeLast}
              recentWinnerIds={recentRouletteWinnerIds(rouletteHistory)}
              getEligibleMembers={(exclude) =>
                exclude ? members.filter((m) => !lastRouletteIds.includes(m.id)) : members
              }
              onConfirm={handleConfirmRoulette}
            />
          ) : (
            <RouletteView {...drawViewProps} />
          )}
        </div>

        <div className={view === 'members' ? '' : 'hidden'}>
          <MemberManager
            members={members}
            lastWinnerId={lastWinnerId}
            onAdd={addMember}
            onUpdate={updateMember}
            onRemove={removeMember}
          />
        </div>

        <div className={view === 'history' ? '' : 'hidden'}>
          <HistoryPanel history={history} rouletteHistory={rouletteHistory} />
        </div>

        <SyncStatusBadge />
      </div>
    </div>
  );
}
