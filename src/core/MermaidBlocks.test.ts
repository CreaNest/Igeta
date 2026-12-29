// node --test dist/core/MermaidBlocks.test.js
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { extractMermaidBlocks } from './MermaidBlocks.js';

describe('extractMermaidBlocks: 図の境界', () => {
  it('[TST-109] リストの項目の中で 4 つ以上字下げした閉じた図を取り、code から字下げを引く', () => {
    const blocks = extractMermaidBlocks(
      ['1. x', '', '    ```mermaid', '    flowchart TB', '      A --> B', '    ```', '', 'after'],
      0,
    );
    assert.equal(blocks.length, 1);
    const [block] = blocks;
    assert.equal(block?.startLine, 3);
    assert.equal(block?.closed, true);
    assert.equal(block?.type, 'flowchart');
    assert.equal(block?.code, 'flowchart TB\n  A --> B');
  });

  it('[TST-109] info に backtick を持つ行と、4 つの記号のフェンスの中は図でない', () => {
    assert.deepEqual(extractMermaidBlocks(['```mermaid `x`', 'flowchart TB', '  A --> B', '```'], 0), []);
    assert.deepEqual(
      extractMermaidBlocks(['````text', '```mermaid', 'flowchart TB', '  A --> B', '```', '````'], 0),
      [],
    );
  });

  it('[TST-109] リストの中の閉じない図の後ろにある、文書の直下の図を取る', () => {
    const blocks = extractMermaidBlocks(
      ['1. x', '', '    ```mermaid', '    flowchart TB', '```mermaid', 'flowchart LR', '  C --> D', '```'],
      0,
    );
    assert.equal(blocks.length, 2);
    const [unclosed, closed] = blocks;
    assert.equal(unclosed?.startLine, 3);
    assert.equal(unclosed?.closed, false);
    assert.equal(unclosed?.type, null);
    assert.equal(unclosed?.code, undefined);
    assert.equal(closed?.startLine, 5);
    assert.equal(closed?.closed, true);
    assert.equal(closed?.type, 'flowchart');
    assert.equal(closed?.code, 'flowchart LR\n  C --> D');
  });

  it('[TST-109] 引用の中とタブ字下げは図でない', () => {
    assert.deepEqual(extractMermaidBlocks(['> ```mermaid', '> flowchart TB', '>   A --> B', '> ```'], 0), []);
    assert.deepEqual(extractMermaidBlocks(['\t```mermaid', '\tflowchart TB', '\t  A --> B', '\t```'], 0), []);
  });

  it('[TST-109] from を渡した時も startLine は元の行の番号', () => {
    const blocks = extractMermaidBlocks(['---', 'id: x', '---', '```mermaid', 'flowchart TB', '  A --> B', '```'], 3);
    assert.equal(blocks.length, 1);
    assert.equal(blocks[0]?.startLine, 4);
  });

  it('[TST-109] HTML コメントの中の図は今までどおり取れる', () => {
    const blocks = extractMermaidBlocks(['<!--', '```mermaid', 'flowchart TB', '  A --> B', '```', '-->'], 0);
    assert.equal(blocks.length, 1);
    assert.equal(blocks[0]?.startLine, 2);
    assert.equal(blocks[0]?.code, 'flowchart TB\n  A --> B');
  });
});
