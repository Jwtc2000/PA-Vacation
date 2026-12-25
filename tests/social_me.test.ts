/** The age question: what counts as a date, how years are counted on the day itself, and how long a no lasts. */
import assert from 'node:assert/strict';
import { RULES } from '../server/rules.js';
import { ABROAD, NOT_HERE, STATES, agree, agreed, answer, offered, open, place, real, secret, setAnswer, setPlace, years } from '../src/social/me';

export function yearsTurnOverOnTheBirthday() { const n = new Date(2026, 11, 24); assert.equal(years(2008, 12, 24, n), 18); assert.equal(years(2008, 12, 25, n), 17); assert.equal(years(2009, 1, 1, n), 17); }
export function onlyRealDatesAreTaken() { const n = new Date(2026, 11, 24); assert.ok(real(2000, 2, 29, n)); assert.ok(!real(2001, 2, 29, n)); assert.ok(!real(2027, 1, 1, n)); assert.ok(!real(1850, 1, 1, n)); assert.ok(!real(2000, 13, 1, n)); }
export function aNoLastsAYearAndAYesForGood() { assert.equal(answer(), ''); setAnswer(false, 1000); assert.equal(answer(1000 + 364 * 86400000), 'no'); assert.equal(answer(1000 + 366 * 86400000), ''); setAnswer(true); assert.equal(answer(9e15), 'yes'); }
export function onlySomeStatesAreOffered() { assert.equal(STATES.length, 56); assert.equal(new Set(STATES).size, 56); assert.deepEqual(STATES, [...STATES].sort()); for (const s of NOT_HERE) assert.ok(STATES.includes(s) && !offered(s)); assert.ok(offered('Washington')); for (const s of [ABROAD, '', 'Narnia']) assert.ok(!offered(s)); }
export function thePlaceIsAskedAgainAfterThreeMonths() { assert.equal(place(), ''); for (const yes of [true, false]) { setPlace(yes, 1000); assert.equal(place(1000 + 89 * 86400000), yes ? 'yes' : 'no'); assert.equal(place(1000 + 91 * 86400000), ''); } }
export function onlinePlayNeedsAllThree() { setAnswer(true); setPlace(true); assert.equal(open(), ''); agree(); assert.equal(agreed(), RULES); assert.equal(open(), 'yes'); setPlace(false); assert.equal(open(), 'no'); setPlace(true); setAnswer(false); assert.equal(open(), 'no'); }
export function theSecretStaysTheSame() { const a = secret(); assert.match(a, /^[A-Za-z0-9_-]{32}$/); assert.equal(secret(), a); }
