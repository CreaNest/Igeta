// node --test dist/checks/GlossaryCheck.match.test.js
// テスト仕様 16 の GL6〜GL8: 識別子とソースの名前の突き合わせ (TST-103・104・111・112・113)。版は違反になる 1.0.0。
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { makeRepo, row, runGlossary, write } from './glossary/tree.test-support.js';

const BACKEND = 'apps/shop/backend/src';

/** rows の用語集と files (相対パス → 中身) の repo の違反の件数 */
function countFor(rows: readonly string[], files: Readonly<Record<string, string>>, contexts: readonly string[] = ['booking', 'billing']): number {
  const root = makeRepo(rows, contexts);
  for (const [rel, body] of Object.entries(files)) write(root, rel, body);
  const result = runGlossary(root);
  return result.violations.length;
}

describe('GlossaryCheck: 識別子 → ソース (GL6・GL7)', () => {
  it('[TST-103] camelCase の reservedAt は、TS の property・rust の項目 reserved_at・.sql の列のどれにだけあっても指摘 0', () => {
    const rows = [row('予約日時', '`reservedAt`')];
    assert.equal(countFor(rows, { [`${BACKEND}/booking.ts`]: 'interface Doc {\n  reservedAt: Date;\n}\n' }), 0);
    assert.equal(countFor(rows, { [`${BACKEND}/booking.rs`]: 'struct Doc {\n    reserved_at: String,\n}\n' }), 0);
    assert.equal(countFor(rows, { [`${BACKEND}/db/schema.sql`]: 'CREATE TABLE bookings (reserved_at timestamptz);\n' }), 0);
  });

  it('[TST-104] まとまり — の Room は billing の module にだけあっても、まとまり stock-item の Location は rust の stock_item/ にあっても指摘 0', () => {
    assert.equal(countFor([row('会議室', '`Room`')], { [`${BACKEND}/modules/billing/domain/room.ts`]: 'export class Room {}\n' }), 0);
    const rust = { [`${BACKEND}/modules/stock_item/domain/location.rs`]: 'pub struct Location {\n}\n' };
    assert.equal(countFor([row('場所', '`Location`', 'stock-item')], rust, ['stock-item']), 0);
  });

  it('[TST-111] Booking (booking) の宣言が無い・別の module にだけ・コメントの行だけ・const だけ・BookingModel だけ・test-support の下にだけ、はどれも 1 件', () => {
    const rows = [row('予約', '`Booking`', 'booking')];
    const inBooking = `${BACKEND}/modules/booking/application/booking.ts`;
    const cases: ReadonlyArray<Readonly<Record<string, string>>> = [
      { [`${BACKEND}/other.ts`]: 'export const other = 1;\n' },
      { [`${BACKEND}/modules/billing/application/booking.ts`]: 'export class Booking {}\n' },
      { [inBooking]: '// export class Booking {}\n' },
      { [inBooking]: 'export const Booking = 1;\n' },
      { [inBooking]: 'export interface BookingModel {}\n' },
      { [`${BACKEND}/modules/booking/test-support/booking.ts`]: 'export class Booking {}\n', [`${BACKEND}/other.ts`]: 'export const other = 1;\n' },
    ];
    for (const files of cases) assert.equal(countFor(rows, files), 1, JSON.stringify(files));
  });

  it('[TST-112] reservedAt がどこにも無い / reservedAtUtc と \'reservedAtX\' にだけある / .sql の `--`・`/* */` の行にだけある、はどれも 1 件', () => {
    const rows = [row('予約日時', '`reservedAt`')];
    assert.equal(countFor(rows, { [`${BACKEND}/a.ts`]: 'const at = 1;\n' }), 1);
    assert.equal(countFor(rows, { [`${BACKEND}/a.ts`]: "const reservedAtUtc = 'reservedAtX';\n" }), 1);
    // .sql の `--` の行と `/* */` の行にしか無い reserved_at は語として数えない。コメントの外の列なら数える
    assert.equal(countFor(rows, { [`${BACKEND}/db/schema.sql`]: '-- reserved_at は予約の確定時刻\n/* reserved_at */\n * reserved_at\nCREATE TABLE bookings (id text);\n' }), 1);
    assert.equal(countFor(rows, { [`${BACKEND}/db/schema.sql`]: '-- 予約\nCREATE TABLE bookings (reserved_at timestamptz);\n' }), 0);
  });
});

describe('GlossaryCheck: ドメインの export → 識別子 (GL8)', () => {
  const domain = `${BACKEND}/modules/booking/domain/reservation.ts`;
  const reservation = 'export class Reservation {}\n';

  it('[TST-113] PaymentMethod (Payment の行無し) / Reservations (Reservation の行だけ) は 1 件ずつ、suffixes に Fee を足した ReservationFee は 0 件', () => {
    const rows = [row('予約', '`Reservation`', 'booking')];
    assert.equal(countFor(rows, { [domain]: `${reservation}export class PaymentMethod {}\n` }), 1);
    assert.equal(countFor(rows, { [domain]: `${reservation}export type Reservations = Reservation[];\n` }), 1);
    const withFee = { [domain]: `${reservation}export type ReservationFee = number;\n`, '.igeta.json': JSON.stringify({ glossary: { suffixes: ['Fee'] } }) };
    assert.equal(countFor(rows, withFee), 0);
    assert.equal(countFor(rows, { [domain]: `${reservation}export type ReservationFee = number;\n` }), 1, 'suffixes に足さなければ Fee は付けられない');
  });
});
