// 改訂の根拠の確かめ (ADR-0013 決定 4)。承認されていない改訂を、別の改訂の PR でまとめて承認済みにしない。

import type { DecisionDoc } from '#decision/core';
import { createGitCommitReader, git } from '#decision/core';
import { ExitCode } from '#core/ExitCode.js';
import type { Confirmed } from './confirm.js';
import { findCommitWithBody, readMergedPull } from './confirm.js';
import type { Context, Step } from './types.js';
import { cannotCheck, proceed, refuse } from './types.js';

const RETRY = '承認時の本文に戻して `awaiting` を消す PR を入れ、別の PR で改訂を squash merge か merge commit でやり直す (戻す PR とやり直す PR は 1 つにまとめない)';

/**
 * 改訂の根拠: PR の commit が 1 つも載っていない時点の本文が最後の承認・改訂の本文 (sealedFingerprint) で、PR の取り込みが今の本文にしたこと。
 * その時点は、取り込んだ commit の第 1 親。第 1 親も同じ PR の commit なら (2 つ以上の commit の rebase merge)、その時点ではないので拒否する。
 */
export async function confirmAmendment(context: Context, doc: DecisionDoc, sealedFingerprint: string): Promise<Step<Confirmed>> {
  const { by, evidence = '', root, today } = context.request;
  const merged = await readMergedPull(context, by, evidence);
  if (!merged.ok) return merged;
  const { number, pull } = merged.value;
  if (pull.mergeCommit === undefined) return cannotCheck(`GitHub が PR #${number} を取り込んだ commit を返さない`);
  const found = findCommitWithBody(context, doc, [pull.mergeCommit]);
  if (!found.ok) return found.exitCode === ExitCode.Violation ? refuse(`${found.reason}。${RETRY}`) : found;
  const parent = git(root, ['rev-parse', `${pull.mergeCommit}^`]);
  if (!parent.ok) return cannotCheck(parent.reason);
  const before = await confirmOutsidePull(context, number, { mergeCommit: pull.mergeCommit, parent: parent.value.trim() });
  if (!before.ok) return before;
  const sealed = confirmSealedAt(context, doc, { commit: before.value, sealedFingerprint });
  if (!sealed.ok) return sealed;
  return proceed({ ...found.value, date: pull.mergedAt ?? today, url: evidence });
}

/** commit の時点の本文が、最後の承認・改訂の本文と同じか */
function confirmSealedAt(context: Context, doc: DecisionDoc, args: { readonly commit: string; readonly sealedFingerprint: string }): Step<string> {
  const reader = createGitCommitReader(context.request.root);
  try {
    const before = reader.fingerprintAt(args.commit, doc.id);
    if (before.status === 'unverifiable') return cannotCheck(before.reason);
    if (before.status === 'found' && before.fingerprint === args.sealedFingerprint) return proceed(args.commit);
    return refuse(`根拠の PR の前の本文が、最後の承認・改訂の本文と違う (承認されていない改訂が混ざっている)。${RETRY}`);
  } finally {
    reader.dispose();
  }
}

/** 第 1 親が、この PR の commit でないか。GitHub が取り込んだ commit 自身をこの PR の物と答えない間は、答えを使わない */
async function confirmOutsidePull(context: Context, number: number, args: { readonly mergeCommit: string; readonly parent: string }): Promise<Step<string>> {
  const { port } = context.request;
  const own = await port.commitPulls(context.slug, args.mergeCommit);
  if (!own.ok) return cannotCheck(own.reason);
  if (!own.value.includes(number)) return cannotCheck(`GitHub が ${args.mergeCommit.slice(0, 12)} を PR #${number} の commit と答えない`);
  const before = await port.commitPulls(context.slug, args.parent);
  if (!before.ok) return cannotCheck(before.reason);
  if (before.value.includes(number)) return refuse(`PR #${number} は 2 つ以上の commit を rebase merge で入れたので、PR の前の本文を確かめられない。${RETRY}`);
  return proceed(args.parent);
}
