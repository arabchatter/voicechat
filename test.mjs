// يفحص قواعد الحساب بالأمثلة المكتوبة في الصفحات: node test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.document = { getElementById: () => null };
(0, eval)(readFileSync(new URL('./public/app.js', import.meta.url), 'utf8'));
const r = globalThis.scoreRules, b = o => r.baloot({ sun: false, buyer: 0, raw: 0, projects: [0, 0], factor: 1, kaboot: -1, ...o }), eq = assert.deepEqual;
eq(b({ sun: true, raw: 45 }), [17, 9]); eq(b({ raw: 57 }), [10, 6]); eq(b({ raw: 86 }), [0, 16]);
eq(b({ raw: 65 }), [10, 6]); eq(b({ raw: 66 }), [9, 7]); eq(b({ raw: 81 }), [0, 16]); // تعادل 8-8: يخسر المشتري
eq(b({ raw: 81, factor: 2 }), [32, 0]); eq(b({ raw: 57, factor: 2 }), [32, 0]); eq(b({ buyer: 1, raw: 57, projects: [0, 5] }), [6, 15]);
eq(b({ sun: true, kaboot: 1, projects: [0, 10] }), [0, 54]);
for (let x = 0; x <= 162; x++) assert.equal(b({ raw: x }).reduce((a, c) => a + c), 16);
for (let x = 0; x <= 130; x++) assert.equal(b({ sun: true, raw: x }).reduce((a, c) => a + c), 26);
const P = (state, left = 0) => ({ state, left });
eq(r.hand([P('out'), P('left', 30), P('none'), P('left', 7)], false), [-30, 30, 100, 7]); eq(r.hand([P('out'), P('none'), P('none'), P('none')], true), [-60, 200, 200, 200]);
eq(r.sbeet([4, 9, 0, 0], 0, 1), [17, 19, 0, 0]);
const o = (state, left = 0, jokers = 0, penalties = 0) => ({ state, left, jokers, penalties });
eq(r.okey([o('open'), o('none'), o('open', 26), o('open', 0, 1, 1)], 0, 0), [-101, 202, 26, 202]); eq(r.okey([o('open'), o('none'), o('pairs', 10), o('open', 10)], 0, 1), [-202, 404, 40, 20]);
eq(r.okey([o('open'), o('none'), o('open'), o('open')], 0, 3)[0], -404); eq(r.okey([o('open', 5), o('none'), o('open'), o('open')], -1, 2), [5, 202, 0, 0]);
assert.equal(r.trixState(Array(8).fill().map((_, i) => ({ k: i % 2 ? 'trix' : 'complex' }))).kingdom, 4);
for (let n = 3; n <= 10; n++) { const m = r.league(n).flat(), w = Array(n).fill(0); m.forEach(([a]) => w[a]++); assert.equal(m.length, n * (n - 1) / 2); assert.equal(new Set(m.map(p => [...p].sort().join())).size, m.length); assert.ok(Math.max(...w) - Math.min(...w) <= 2, `الأبيض ${n}: ${w}`); }
console.log('كل قواعد الحساب سليمة');
