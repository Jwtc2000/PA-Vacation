/** The age question: what counts as a date, how years are counted on the day itself, and how long a no lasts. */
import assert from 'node:assert/strict';
import { answer, real, secret, setAnswer, years } from '../src/social/me';

export function yearsTurnOverOnTheBirthday() { const n = new Date(2026, 11, 24); assert.equal(years(2008, 12, 24, n), 18); assert.equal(years(2008, 12, 25, n), 17); assert.equal(years(2009, 1, 1, n), 17); }
export function onlyRealDatesAreTaken() { const n = new Date(2026, 11, 24); assert.ok(real(2000, 2, 29, n)); assert.ok(!real(2001, 2, 29, n)); assert.ok(!real(2027, 1, 1, n)); assert.ok(!real(1850, 1, 1, n)); assert.ok(!real(2000, 13, 1, n)); }
export function aNoLastsAYearAndAYesForGood() { assert.equal(answer(), ''); setAnswer(false, 1000); assert.equal(answer(1000 + 364 * 86400000), 'no'); assert.equal(answer(1000 + 366 * 86400000), ''); setAnswer(true); assert.equal(answer(9e15), 'yes'); }
export function theSecretStaysTheSame() { const a = secret(); assert.match(a, /^[A-Za-z0-9_-]{32}$/); assert.equal(secret(), a); }
