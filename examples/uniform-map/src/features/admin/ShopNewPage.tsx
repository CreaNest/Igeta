import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Prefecture, Team } from '../../../shared/types';
import { Field } from '../../Field';
import { api, ApiError } from '../../api';
import { FieldError } from '../reviews/ReviewNewPage';
import { BackToMenu } from './MenuPage';

type Form = { name: string; prefCode: string; address: string; lat: string; lng: string; hours: string; phone: string; teamIds: string[] };
const EMPTY: Form = { name: '', prefCode: '', address: '', lat: '', lng: '', hours: '', phone: '', teamIds: [] };

/** SCR-FN4-05 店舗登録 */
export function ShopNewPage() {
  const navigate = useNavigate();
  const [prefectures, setPrefectures] = useState<Prefecture[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    void api<Prefecture[]>('/prefectures').then(setPrefectures);
    void api<Team[]>('/teams').then(setTeams);
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      const { id } = await api<{ id: string }>('/admin/shops', { method: 'POST', body: { ...form, prefCode: Number(form.prefCode) } });
      navigate(`/shops/${id}`, { state: { flash: '店舗を登録しました' } });
    } catch (e) {
      setErrors(e instanceof ApiError ? e.errors : { form: '登録できませんでした。時間をおいて再度お試しください' });
    }
  }

  const set = (key: keyof Omit<Form, 'teamIds'>) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const toggleTeam = (id: string) =>
    setForm((f) => ({ ...f, teamIds: f.teamIds.includes(id) ? f.teamIds.filter((t) => t !== id) : [...f.teamIds, id] }));

  return (
    <div className="admin-page">
      <h1>店舗登録</h1>
      <form className="admin-form" onSubmit={submit} noValidate>
        {errors.form && (
          <p className="error-box" role="alert">
            {errors.form}
          </p>
        )}
        <label>
          店舗名
          <input value={form.name} onChange={set('name')} />
        </label>
        <FieldError message={errors.name} />
        <Field label="都道府県">
          {(id) => (
            <select id={id} value={form.prefCode} onChange={set('prefCode')}>
              <option value="">選択してください</option>
              {prefectures.map((p) => (
                <option key={p.code} value={String(p.code)}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <FieldError message={errors.prefCode} />
        <label>
          住所
          <input value={form.address} onChange={set('address')} />
        </label>
        <FieldError message={errors.address} />
        <div className="row">
          <label>
            緯度
            <input value={form.lat} onChange={set('lat')} inputMode="decimal" />
          </label>
          <label>
            経度
            <input value={form.lng} onChange={set('lng')} inputMode="decimal" />
          </label>
        </div>
        <FieldError message={errors.location} />
        <label>
          営業時間
          <input value={form.hours} onChange={set('hours')} />
        </label>
        <FieldError message={errors.hours} />
        <label>
          電話番号
          <input value={form.phone} onChange={set('phone')} inputMode="tel" />
        </label>
        <FieldError message={errors.phone} />
        <fieldset>
          <legend>取扱チーム</legend>
          <div className="checks">
            {teams.map((t) => (
              <label key={t.id} className="inline">
                <input type="checkbox" checked={form.teamIds.includes(t.id)} onChange={() => toggleTeam(t.id)} />
                {t.name}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit">登録する</button>
      </form>
      <BackToMenu />
    </div>
  );
}
