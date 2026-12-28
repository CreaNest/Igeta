// init が書く置き先を、書き始める前に全部確かめる。
// 途中で書けない形に当たると一部だけが残り、利用者は中途半端な repo を手で直すことになるため。

import { lstatSync, statSync } from 'node:fs';
import type { Stats } from 'node:fs';
import { join, resolve } from 'node:path';

type EntryKind = 'missing' | 'directory' | 'file' | 'broken-link' | 'other';

function errno(error: unknown): string | undefined {
  return (error as NodeJS.ErrnoException).code;
}

function lstatOrNull(path: string): Stats | null {
  try {
    return lstatSync(path);
  } catch (error) {
    if (errno(error) === 'ENOENT' || errno(error) === 'ENOTDIR') return null;
    throw error;
  }
}

function statOrNull(path: string): Stats | null {
  try {
    return statSync(path);
  } catch (error) {
    if (errno(error) === 'ENOENT' || errno(error) === 'ENOTDIR' || errno(error) === 'ELOOP') return null;
    throw error;
  }
}

function entryKind(path: string): EntryKind {
  const linked = lstatOrNull(path);
  if (linked === null) return 'missing';
  const resolved = statOrNull(path);
  if (resolved === null) return linked.isSymbolicLink() ? 'broken-link' : 'missing';
  if (resolved.isDirectory()) return 'directory';
  if (resolved.isFile()) return 'file';
  return 'other';
}

function ancestorMessage(path: string, kind: EntryKind, destination: string): string {
  if (kind === 'broken-link') return `${path} がリンク切れ。${destination} を置けない`;
  return `${path} がフォルダでない。${destination} を置けない`;
}

function destinationMessage(path: string, kind: EntryKind): string {
  if (kind === 'broken-link') return `${path} がリンク切れ`;
  return `${path} がファイルでない`;
}

function once(reported: Set<string>, key: string, message: string): string | null {
  if (reported.has(key)) return null;
  reported.add(key);
  return message;
}

function inspectOne(root: string, relPath: string, reported: Set<string>): string | null {
  const parts = relPath.split(/[\\/]/).filter((part) => part !== '' && part !== '.');
  if (parts.length === 0) return null;
  const destination = parts.join('/');
  const rootKind = entryKind(root);
  if (rootKind === 'missing') return null;
  if (rootKind !== 'directory') return once(reported, root, ancestorMessage(root, rootKind, destination));

  let current = root;
  for (const [index, part] of parts.entries()) {
    current = join(current, part);
    const path = parts.slice(0, index + 1).join('/');
    const kind = entryKind(current);
    if (kind === 'missing') return null;
    const last = index === parts.length - 1;
    if (!last && kind !== 'directory') return once(reported, path, ancestorMessage(path, kind, destination));
    if (last && kind !== 'file') return once(reported, path, destinationMessage(path, kind));
  }
  return null;
}

/** 一部だけ書いて止まらないよう、駄目な所を全部集めてから呼び出し側に返す */
export function blockedDestinations(root: string, relPaths: readonly string[]): readonly string[] {
  const reported = new Set<string>();
  const blocked: string[] = [];
  for (const relPath of relPaths) {
    const message = inspectOne(resolve(root), relPath, reported);
    if (message !== null) blocked.push(message);
  }
  return blocked;
}
