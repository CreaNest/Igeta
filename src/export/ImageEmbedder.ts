// ブラウザ側の通信制限を緩めずに画像だけを出すため、manifest 内の実ファイルだけを読んで data URI にする。

import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, extname, isAbsolute, resolve } from 'node:path';
import type { Token } from 'markdown-it';
import { isPathWithinRealDir } from './Manifest.js';

const URI_SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i;

const MIME_BY_EXTENSION: ReadonlyMap<string, string> = new Map([
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'],
  ['.webp', 'image/webp'],
  ['.svg', 'image/svg+xml'],
]);

type ImageResolution =
  | { readonly kind: 'embed'; readonly dataUri: string }
  | { readonly kind: 'skip'; readonly reason: string };

function decodePercent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function isExternalUrl(rawSrc: string, decodedSrc: string): boolean {
  return (
    URI_SCHEME_RE.test(rawSrc) ||
    URI_SCHEME_RE.test(decodedSrc) ||
    rawSrc.startsWith('//') ||
    decodedSrc.startsWith('//')
  );
}

function resolveImage(chapterAbsPath: string, src: string, realManifestDir: string): ImageResolution {
  const decodedSrc = decodePercent(src);
  if (isExternalUrl(src, decodedSrc)) {
    return { kind: 'skip', reason: '外部 URL のため' };
  }
  if (isAbsolute(decodedSrc)) {
    return { kind: 'skip', reason: '絶対パスのため' };
  }

  const imagePath = resolve(dirname(chapterAbsPath), decodedSrc);
  let withinManifest = false;
  try {
    withinManifest = isPathWithinRealDir(realManifestDir, imagePath);
  } catch {
    withinManifest = false;
  }
  if (!withinManifest) {
    return { kind: 'skip', reason: 'manifest の外を指しているため' };
  }

  const mime = MIME_BY_EXTENSION.get(extname(decodedSrc).toLowerCase());
  if (mime === undefined) {
    return { kind: 'skip', reason: '対応しない形式のため' };
  }

  try {
    if (!existsSync(imagePath)) {
      return { kind: 'skip', reason: '参照先が存在しないため' };
    }
    if (!statSync(imagePath).isFile()) {
      return { kind: 'skip', reason: '通常ファイルではないため' };
    }
    const data = readFileSync(imagePath).toString('base64');
    return { kind: 'embed', dataUri: `data:${mime};base64,${data}` };
  } catch {
    return { kind: 'skip', reason: '画像を読めないため' };
  }
}

function listImageTokens(tokens: readonly Token[]): Token[] {
  const images: Token[] = [];
  for (const token of tokens) {
    if (token.type !== 'inline' || token.children === null) continue;
    for (const child of token.children) {
      if (child.type === 'image') images.push(child);
    }
  }
  return images;
}

function warning(chapterRelPath: string, src: string, reason: string): string {
  return `画像を埋め込めない (${chapterRelPath}): ${src} — ${reason}`;
}

/**
 * tokens 中の画像 src を、読めるものだけ data URI に書き換える。
 * 読めない画像は src を残したまま警告だけ返す (1 枚の不備で export 全体を止めないため)。
 */
export function embedImagesInTokens(
  tokens: readonly Token[],
  chapterAbsPath: string,
  chapterRelPath: string,
  manifestDir: string,
): string[] {
  const images = listImageTokens(tokens);
  if (images.length === 0) return [];

  let realManifestDir: string;
  try {
    realManifestDir = realpathSync(manifestDir);
  } catch {
    return images.map((image) =>
      warning(chapterRelPath, String(image.attrGet('src') ?? ''), 'manifest の実体を確かめられないため'),
    );
  }

  const warnings: string[] = [];
  for (const image of images) {
    const src = String(image.attrGet('src') ?? '');
    // 既に埋め込み済みの値を二重に扱わないため。
    if (/^data:image\//i.test(src)) continue;
    const resolution = resolveImage(chapterAbsPath, src, realManifestDir);
    if (resolution.kind === 'embed') {
      image.attrSet('src', resolution.dataUri);
    } else {
      warnings.push(warning(chapterRelPath, src, resolution.reason));
    }
  }
  return warnings;
}
