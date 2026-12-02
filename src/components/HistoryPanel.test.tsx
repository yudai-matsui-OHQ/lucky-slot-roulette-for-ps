// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { HistoryPanel } from './HistoryPanel';
import type { PairSelectionRecord, SelectionRecord } from '../types';

afterEach(cleanup);

const drawRecord: SelectionRecord = {
  id: 'h1',
  memberId: 'a',
  memberName: 'Alice',
  weekOf: '2026-12-07',
  selectedAt: '2026-12-03T01:00:00.000Z',
};
const rouletteRecord: PairSelectionRecord = {
  id: 'r1',
  members: [
    { memberId: 'b', memberName: 'Bob' },
    { memberId: 'c', memberName: 'Carol' },
  ],
  weekOf: '2026-12-07',
  selectedAt: '2026-12-03T02:00:00.000Z',
};

describe('HistoryPanel', () => {
  it('最初はドラム・スロットのタブを表示し、ルーレットの履歴は出さない', () => {
    render(<HistoryPanel history={[drawRecord]} rouletteHistory={[rouletteRecord]} />);
    expect(screen.getByRole('tab', { name: 'ドラム・スロット' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Alice')).toBeTruthy();
    expect(screen.queryByText('Bob・Carol')).toBeNull();
  });

  it('ルーレットのタブに切り替えると2名の履歴を表示する', () => {
    render(<HistoryPanel history={[drawRecord]} rouletteHistory={[rouletteRecord]} />);
    fireEvent.click(screen.getByRole('tab', { name: 'ルーレット' }));
    expect(screen.getByText('Bob・Carol')).toBeTruthy();
    expect(screen.queryByText('Alice')).toBeNull();
  });

  it('履歴が空のタブでは案内を表示する', () => {
    render(<HistoryPanel history={[drawRecord]} rouletteHistory={[]} />);
    fireEvent.click(screen.getByRole('tab', { name: 'ルーレット' }));
    expect(screen.getByText('まだ抽選履歴がありません')).toBeTruthy();
  });
});
