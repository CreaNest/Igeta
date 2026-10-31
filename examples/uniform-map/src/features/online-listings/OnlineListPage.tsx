import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { LEAGUES, UNIFORM_KINDS, KIND_LABEL, type ListingView, type Page, type Team } from '../../../shared/types';
import { parseListingFilter } from '../../../server/domain/listings';
import { Field } from '../../Field';
import { api, query } from '../../api';
import { ListingCard } from './ListingCard';

type Form = { league: string; team: string; kind: string; min: string; max: string; sort: string };
const EMPTY: Form = { league: '', team: '', kind: '', min: '', max: '', sort: 'new' };

type State = { status: 'loading' } | { status: 'error' } | { status: 'ok'; items: ListingView[]; total: number };

/** SCR-FN3-01 ネット販売一覧。価格の検証はサーバーと同じ規則 (server/domain/listings.ts) を使う */
export function OnlineListPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [form, setForm] = useState<Form>(EMPTY);
  const [applied, setApplied] = useState<Form>(EMPTY);
  const [error, setError] = useState('');
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    void api<Team[]>('/teams').then(setTeams).catch(() => undefined);
  }, []);

  const fetchPage = useCallback((filter: Form, offset: number) => api<Page<ListingView>>(`/listings${query({ ...filter, offset })}`), []);

  useEffect(() => {
    setState({ status: 'loading' });
    fetchPage(applied, 0)
      .then((page) => setState({ status: 'ok', ...page }))
      .catch(() => setState({ status: 'error' }));
  }, [applied, fetchPage]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = parseListingFilter(form);
    if (!result.ok) {
      setError(Object.values(result.errors)[0] ?? '');
      return;
    }
    setError('');
    setApplied({ ...form });
  }

  function clear() {
    setForm(EMPTY);
    setError('');
    setApplied(EMPTY);
  }

  async function more() {
    if (state.status !== 'ok') return;
    const page = await fetchPage(applied, state.items.length);
    setState({ status: 'ok', items: [...state.items, ...page.items], total: page.total });
  }

  const set = (key: keyof Form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="online-page">
      <h1>ネットで買えるユニフォーム</h1>
      <form className="search" onSubmit={submit} noValidate>
        <Field label="リーグ">
          {(id) => (
            <select id={id} value={form.league} onChange={set('league')}>
              <option value="">すべてのリーグ</option>
              {LEAGUES.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="チーム">
          {(id) => (
            <select id={id} value={form.team} onChange={set('team')}>
              <option value="">すべてのチーム</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="種別">
          {(id) => (
            <select id={id} value={form.kind} onChange={set('kind')}>
              <option value="">すべての種別</option>
              {UNIFORM_KINDS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABEL[k]}
                </option>
              ))}
            </select>
          )}
        </Field>
        <label>
          価格（下限）
          <input inputMode="numeric" value={form.min} onChange={set('min')} />
        </label>
        <label>
          価格（上限）
          <input inputMode="numeric" value={form.max} onChange={set('max')} />
        </label>
        <Field label="並び順">
          {(id) => (
            <select id={id} value={form.sort} onChange={set('sort')}>
              <option value="new">新着順</option>
              <option value="price_asc">価格の安い順</option>
              <option value="price_desc">価格の高い順</option>
            </select>
          )}
        </Field>
        <div className="actions">
          <button type="submit">絞り込む</button>
          <button type="button" className="secondary" onClick={clear}>
            条件をクリア
          </button>
        </div>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </form>

      {state.status === 'loading' && <p role="status">読み込み中…</p>}
      {state.status === 'error' && <p role="alert">ユニフォーム情報を取得できませんでした。時間をおいて再度お試しください</p>}
      {state.status === 'ok' && (
        <>
          <p className="count">{state.total}件のユニフォーム</p>
          {state.items.length === 0 && <p className="empty">条件に合うユニフォームが見つかりません</p>}
          <div className="cards">
            {state.items.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
          {state.items.length < state.total && (
            <button type="button" className="secondary" onClick={() => void more()}>
              もっと見る
            </button>
          )}
        </>
      )}
    </div>
  );
}
