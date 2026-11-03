// 登録の入力欄。送る前に domain の検証を通す。誤りがあれば送らずに全部を出す。通ったら値を onSubmit へ返す (通信は呼び出し元)。
// 入力欄は素の input と onChange で読む。入力は送っても消さない (失敗したときに残すため)。

import { useState } from 'react';
import { FormErrorBanner } from '@/shared/presentation/ui/state/FormErrorBanner';
import type { __Feature__Draft } from '@/features/__feature__/domain/model';
import { NAME_MAX, validate__Feature__Form } from '@/features/__feature__/domain/validation';

export interface __Feature__FormProps {
  readonly saving: boolean;
  readonly onSubmit: (draft: __Feature__Draft) => void;
  readonly onCancel: () => void;
}

export function __Feature__Form({ saving, onSubmit, onCancel }: __Feature__FormProps) {
  const [name, setName] = useState('');
  const [errors, setErrors] = useState<ReadonlyArray<string>>([]);

  function submit(): void {
    const validated = validate__Feature__Form({ name });
    if (!validated.ok) {
      setErrors(validated.errors);
      return;
    }
    setErrors([]);
    onSubmit(validated.value);
  }

  return (
    <section>
      <h2>登録</h2>
      <label>
        名称
        <input value={name} maxLength={NAME_MAX} required onChange={(event) => setName(event.target.value)} />
      </label>
      <FormErrorBanner messages={errors} />
      <div>
        <button type="button" disabled={saving} onClick={submit}>
          登録
        </button>
        <button type="button" disabled={saving} onClick={onCancel}>
          やめる
        </button>
      </div>
    </section>
  );
}
