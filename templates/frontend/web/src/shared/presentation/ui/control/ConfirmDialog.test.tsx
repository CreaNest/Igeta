// 確認ダイアログのテスト: 確定は true・やめるは false・Esc (cancel) は false。結果は 1 回だけ返す。request が null なら何も出さない。

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog, type ConfirmRequest } from '@/shared/presentation/ui/control/ConfirmDialog';

const REQUEST: ConfirmRequest = { heading: '項目を終了しますか', message: '終了すると操作できなくなります。', confirmLabel: '終了する', tone: 'critical' };

describe('ConfirmDialog', () => {
  it('確定を押すと true を 1 回だけ返す', () => {
    const onResult = vi.fn();
    render(<ConfirmDialog request={REQUEST} onResult={onResult} />);
    fireEvent.click(screen.getByText('終了する'));
    expect(onResult.mock.calls).toEqual([[true]]);
  });

  it('やめるを押すと false を返す', () => {
    const onResult = vi.fn();
    render(<ConfirmDialog request={REQUEST} onResult={onResult} />);
    fireEvent.click(screen.getByText('やめる'));
    expect(onResult.mock.calls).toEqual([[false]]);
  });

  it('Esc (cancel) は false を返し、続けて確定を押しても 2 回目は返さない', () => {
    const onResult = vi.fn();
    const { container } = render(<ConfirmDialog request={REQUEST} onResult={onResult} />);
    fireEvent(container.querySelector('dialog') as HTMLElement, new Event('cancel'));
    fireEvent.click(screen.getByText('終了する'));
    expect(onResult.mock.calls).toEqual([[false]]);
  });

  it('request が null なら何も出さない', () => {
    const { container } = render(<ConfirmDialog request={null} onResult={() => undefined} />);
    expect(container.querySelector('dialog')).toBeNull();
  });
});
