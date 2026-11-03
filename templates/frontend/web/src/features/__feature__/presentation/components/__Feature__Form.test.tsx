// 登録の入力欄のテスト: 空の名称は送らずに誤りを出す・通れば値を onSubmit に渡す・送信中は押せない・送っても入力は残る。

import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { __Feature__Form } from '@/features/__feature__/presentation/components/__Feature__Form';

describe('__Feature__Form', () => {
  it('空の名称は送らず、誤りを出す', async () => {
    const onSubmit = vi.fn();
    render(<__Feature__Form saving={false} onSubmit={onSubmit} onCancel={() => undefined} />);
    await userEvent.click(screen.getByRole('button', { name: '登録' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(await screen.findByText('入力に誤りがあります。保存していません')).toBeTruthy();
    expect(screen.getByText('名称は 1〜40 文字で入れてください')).toBeTruthy();
  });

  it('通れば、前後の空白を除いた名称を onSubmit に渡す', async () => {
    const onSubmit = vi.fn();
    render(<__Feature__Form saving={false} onSubmit={onSubmit} onCancel={() => undefined} />);
    fireEvent.change(screen.getByLabelText('名称'), { target: { value: ' 見本 ' } });
    await userEvent.click(screen.getByRole('button', { name: '登録' }));
    expect(onSubmit).toHaveBeenCalledWith({ name: '見本' });
  });

  it('送っても入力は残る (失敗したときに直せるように)', async () => {
    render(<__Feature__Form saving={false} onSubmit={() => undefined} onCancel={() => undefined} />);
    const field = screen.getByLabelText('名称') as HTMLInputElement;
    fireEvent.change(field, { target: { value: '見本' } });
    await userEvent.click(screen.getByRole('button', { name: '登録' }));
    expect(field.value).toBe('見本');
  });

  it('送信中は登録もやめるも押せない', () => {
    render(<__Feature__Form saving onSubmit={() => undefined} onCancel={() => undefined} />);
    expect((screen.getByRole('button', { name: '登録' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'やめる' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('やめるを押すと onCancel を呼ぶ', async () => {
    const onCancel = vi.fn();
    render(<__Feature__Form saving={false} onSubmit={() => undefined} onCancel={onCancel} />);
    await userEvent.click(screen.getByRole('button', { name: 'やめる' }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
