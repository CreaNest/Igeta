// 日付欄のテスト: ラベルと値を出し、確定で新しい値を onChange に返す。

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DateField } from '@/shared/presentation/ui/control/DateField';

describe('DateField', () => {
  it('ラベルと値を出す (type=date)', () => {
    render(<DateField label="期日" value="2026-10-18" onChange={() => undefined} />);
    const field = screen.getByLabelText('期日') as HTMLInputElement;
    expect(field.type).toBe('date');
    expect(field.value).toBe('2026-10-18');
  });

  it('確定で新しい値を 1 回 onChange に返す', () => {
    const onChange = vi.fn();
    render(<DateField label="期日" value="2026-10-18" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('期日'), { target: { value: '2026-10-20' } });
    expect(onChange.mock.calls).toEqual([['2026-10-20']]);
  });
});
