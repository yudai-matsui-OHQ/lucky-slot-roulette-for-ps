export interface Member {
  id: string;
  name: string;
  color: string;
}

export interface SelectionRecord {
  id: string;
  memberId: string;
  memberName: string;
  weekOf: string;
  selectedAt: string;
}

/** ルーレット(2名抽選)の確定結果。ドラム/スロットの履歴とは別リストで保存する */
export interface PairSelectionRecord {
  id: string;
  members: { memberId: string; memberName: string }[];
  weekOf: string;
  selectedAt: string;
}

export type View = 'roulette' | 'members' | 'history';

export type DrawMode = 'drum' | 'slot' | 'roulette';

export type RoulettePhase =
  | 'idle'
  | 'spinning'
  | 'landed'
  | 'celebrating';
