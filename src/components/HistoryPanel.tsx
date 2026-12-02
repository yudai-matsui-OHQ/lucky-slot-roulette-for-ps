import { useState } from 'react';
import type { PairSelectionRecord, SelectionRecord } from '../types';
import { formatDate } from '../utils/constants';

interface Props {
  history: SelectionRecord[];
  /** ルーレット (2名抽選) の履歴。ドラム/スロットとは別に表示する */
  rouletteHistory: PairSelectionRecord[];
}

type HistoryTab = 'draw' | 'roulette';

const TABS: { tab: HistoryTab; label: string }[] = [
  { tab: 'draw', label: 'ドラム・スロット' },
  { tab: 'roulette', label: 'ルーレット' },
];

export function HistoryPanel({ history, rouletteHistory }: Props) {
  const [tab, setTab] = useState<HistoryTab>('draw');

  return (
    <div className="mx-auto w-full max-w-lg space-y-6">
      <div className="flex justify-center">
        <div className="inline-flex rounded-lg bg-slate-800/60 p-1" role="tablist">
          {TABS.map(({ tab: t, label }) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`rounded-md px-5 py-1.5 text-sm font-bold transition ${
                tab === t ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'draw' ? (
        <HistorySection
          title="抽選履歴（ドラム・スロット）"
          rows={history.map((r) => ({
            id: r.id,
            names: r.memberName,
            weekOf: r.weekOf,
            selectedAt: r.selectedAt,
          }))}
        />
      ) : (
        <HistorySection
          title="ルーレット（2名）の履歴"
          rows={rouletteHistory.map((r) => ({
            id: r.id,
            names: r.members.map((m) => m.memberName).join('・'),
            weekOf: r.weekOf,
            selectedAt: r.selectedAt,
          }))}
        />
      )}
    </div>
  );
}

interface Row {
  id: string;
  names: string;
  weekOf: string;
  selectedAt: string;
}

function HistorySection({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold text-white">{title}</h2>

      {rows.length === 0 ? (
        <p className="rounded-lg bg-slate-800/30 px-4 py-6 text-center text-slate-400">
          まだ抽選履歴がありません
        </p>
      ) : (
        <div className="space-y-2">
          {[...rows].reverse().map((row) => (
            <div
              key={row.id}
              className="flex items-center justify-between rounded-lg bg-slate-800/60 px-4 py-3"
            >
              <div>
                <p className="font-bold text-white">{row.names}</p>
                <p className="text-xs text-slate-500">対象週: {row.weekOf}〜</p>
              </div>
              <p className="text-sm text-slate-500">{formatDate(row.selectedAt)}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
