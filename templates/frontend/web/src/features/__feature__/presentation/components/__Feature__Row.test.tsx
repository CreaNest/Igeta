// 一覧の 1 行のテスト: 名称を文字として出す (HTML として差し込まない)・状態の語・開いているものは終了を押せる・閉じ済みは押せない (disabled)。

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { __Feature__Row } from '@/features/__feature__/presentation/components/__Feature__Row';
import { modelFixture } from '@/features/__feature__/test-support/__feature__.fixtures';

const OPEN = modelFixture({ name: '<b>見本</b>' });
const CLOSED = modelFixture({ id: 'b-2', name: '見本B', status: 'closed' });

const renderRow = (props: Partial<Parameters<typeof __Feature__Row>[0]> & { item: Parameters<typeof __Feature__Row>[0]['item'] }) =>
  render(
    <table>
      <tbody>
        <__Feature__Row onClose={() => undefined} {...props} />
      </tbody>
    </table>,
  );

describe('__Feature__Row', () => {
  it('名称を文字として出す (HTML として差し込まない)', () => {
    renderRow({ item: OPEN });
    expect(screen.getByText('<b>見本</b>')).toBeTruthy();
  });

  it('状態の語を出す', () => {
    renderRow({ item: OPEN });
    expect(screen.getByText('開いている')).toBeTruthy();
  });

  it('開いているものは終了を押せ、押すとその行を onClose に渡す', async () => {
    const onClose = vi.fn();
    renderRow({ item: OPEN, onClose });
    await userEvent.click(screen.getByRole('button', { name: '終了' }));
    expect(onClose).toHaveBeenCalledWith(OPEN);
  });

  it('閉じ済みは終了に disabled の印が付く', () => {
    renderRow({ item: CLOSED });
    expect((screen.getByRole('button', { name: '終了' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('送信中は開いているものでも disabled', () => {
    renderRow({ item: OPEN, disabled: true });
    expect((screen.getByRole('button', { name: '終了' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
