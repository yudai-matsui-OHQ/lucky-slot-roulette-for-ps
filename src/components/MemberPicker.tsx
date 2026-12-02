import type { Member } from '../types';

interface Props {
  /** パネルの見出し (例: 「ルーレットの抽選対象」) */
  title: string;
  allMembers: Member[];
  selected: Member[];
  onChange: (ids: string[]) => void;
  disabled: boolean;
  open: boolean;
  onToggleOpen: () => void;
}

/**
 * 抽選対象メンバーを選ぶパネル。各抽選タブの下に表示する。
 * 選択の保存方法 (含める人のリスト / 外す人のリスト) は呼び出し側が決める。
 */
export function MemberPicker({
  title,
  allMembers,
  selected,
  onChange,
  disabled,
  open,
  onToggleOpen,
}: Props) {
  const selectedIds = selected.map((m) => m.id);

  const toggle = (id: string) =>
    onChange(
      selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id],
    );

  return (
    <section className="mx-auto w-full max-w-lg rounded-xl bg-slate-800/40 p-4">
      <button
        onClick={onToggleOpen}
        className="flex w-full items-center justify-between text-sm font-bold text-slate-300"
        aria-expanded={open}
      >
        <span>
          {title}（{selected.length} / {allMembers.length}人）
        </span>
        <span className="text-slate-500">{open ? '▲ 閉じる' : '▼ 選ぶ'}</span>
      </button>

      {open && (
        <div className="mt-4">
          <div className="mb-3 flex gap-2 text-xs">
            <button
              onClick={() => onChange(allMembers.map((m) => m.id))}
              disabled={disabled}
              className="rounded px-2 py-1 text-slate-400 hover:bg-slate-700 hover:text-white disabled:opacity-40"
            >
              全員選択
            </button>
            <button
              onClick={() => onChange([])}
              disabled={disabled}
              className="rounded px-2 py-1 text-slate-400 hover:bg-slate-700 hover:text-white disabled:opacity-40"
            >
              全て解除
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {allMembers.map((m) => {
              const on = selectedIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  onClick={() => toggle(m.id)}
                  disabled={disabled}
                  aria-pressed={on}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-bold transition disabled:opacity-40 ${
                    on
                      ? 'border-amber-400 bg-amber-400/15 text-white'
                      : 'border-slate-700 text-slate-500 hover:border-slate-500 hover:text-slate-300'
                  }`}
                >
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ backgroundColor: m.color, opacity: on ? 1 : 0.4 }}
                  />
                  {m.name}
                </button>
              );
            })}
          </div>
          {disabled && (
            <p className="mt-3 text-xs text-slate-500">抽選中・確定前は変更できません</p>
          )}
        </div>
      )}
    </section>
  );
}
