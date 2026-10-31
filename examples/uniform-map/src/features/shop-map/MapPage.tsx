import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Prefecture, ShopSummary, Team } from '../../../shared/types';
import { Field } from '../../Field';
import { api, query } from '../../api';
import { ShopList } from './ShopList';
import { ShopMap } from './ShopMap';

const KEYWORD_MAX = 50;

type Result = { status: 'loading' } | { status: 'error' } | { status: 'ok'; shops: ShopSummary[] };

/** SCR-FN1-01 店舗マップ。検索条件は URL (?q=&pref=&team=) が正本 */
export function MapPage() {
  const [params, setParams] = useSearchParams();
  const [prefectures, setPrefectures] = useState<Prefecture[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [keyword, setKeyword] = useState(params.get('q') ?? '');
  const [pref, setPref] = useState(validPref(params.get('pref')));
  const [team, setTeam] = useState(params.get('team') ?? '');
  const [keywordError, setKeywordError] = useState('');
  const [result, setResult] = useState<Result>({ status: 'loading' });
  const [reloads, setReloads] = useState(0);

  useEffect(() => {
    void api<Prefecture[]>('/prefectures').then(setPrefectures).catch(() => undefined);
    void api<Team[]>('/teams')
      .then((list) => {
        setTeams(list);
        setTeam((current) => (list.some((t) => t.id === current) ? current : ''));
      })
      .catch(() => undefined);
  }, []);

  const applied = { q: params.get('q') ?? '', pref: params.get('pref') ?? '', team: params.get('team') ?? '' };
  const searchKey = query(applied);
  useEffect(() => {
    let alive = true;
    setResult({ status: 'loading' });
    api<{ items: ShopSummary[] }>(`/shops${searchKey}`)
      .then((body) => alive && setResult({ status: 'ok', shops: body.items }))
      .catch(() => alive && setResult({ status: 'error' }));
    return () => {
      alive = false;
    };
  }, [searchKey, reloads]);

  function search(event: FormEvent) {
    event.preventDefault();
    const q = keyword.trim();
    if ([...q].length > KEYWORD_MAX) {
      setKeywordError('キーワードは50文字以内で入力してください');
      return;
    }
    setKeywordError('');
    const next = new URLSearchParams(query({ q, pref, team }));
    if (next.toString() === params.toString()) setReloads((n) => n + 1);
    else setParams(next);
  }

  function clear() {
    setKeyword('');
    setPref('');
    setTeam('');
    setKeywordError('');
    setParams(new URLSearchParams());
  }

  const filtered = Boolean(applied.q.trim() || validPref(applied.pref) || teams.some((t) => t.id === applied.team));
  const shops = result.status === 'ok' ? result.shops : [];

  return (
    <div className="map-page">
      <h1>ユニフォーム販売店マップ</h1>
      <form className="search" onSubmit={search} role="search">
        <label>
          キーワード
          <input value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="店舗名・住所・チーム名" />
        </label>
        <Field label="都道府県">
          {(id) => (
            <select id={id} value={pref} onChange={(e) => setPref(e.target.value)}>
              <option value="">すべての都道府県</option>
              {prefectures.map((p) => (
                <option key={p.code} value={String(p.code)}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="チーム">
          {(id) => (
            <select id={id} value={team} onChange={(e) => setTeam(e.target.value)}>
              <option value="">すべてのチーム</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <div className="actions">
          <button type="submit">検索</button>
          <button type="button" className="secondary" onClick={clear}>
            条件をクリア
          </button>
        </div>
        {keywordError && (
          <p className="field-error" role="alert">
            {keywordError}
          </p>
        )}
      </form>

      <div className="map-layout">
        <ShopMap shops={shops} />
        <section className="results" aria-label="検索結果">
          {result.status === 'loading' && <p role="status">読み込み中…</p>}
          {result.status === 'error' && (
            <div className="error-box" role="alert">
              <p>店舗情報を取得できませんでした。時間をおいて再度お試しください</p>
              <button type="button" onClick={() => setReloads((n) => n + 1)}>
                再読み込み
              </button>
            </div>
          )}
          {result.status === 'ok' && (
            <>
              <p className="count">{shops.length}件の店舗</p>
              {shops.length === 0 ? (
                <p className="empty">{filtered ? '条件に合う店舗が見つかりません' : '登録されている店舗はありません'}</p>
              ) : (
                <ShopList shops={shops} />
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

/** 1〜47 の外は「すべての都道府県」と扱う */
function validPref(value: string | null): string {
  const code = Number(value);
  return Number.isInteger(code) && code >= 1 && code <= 47 ? String(code) : '';
}
