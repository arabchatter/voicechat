'use strict';
const root = document.getElementById('tool');
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== 'list' ? e[k] = v : e.setAttribute(k, v); e.append(...kids.flat().filter(x => x != null && x !== false)); return e; };
const num = v => { const n = Number(String(v).trim().replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace('−', '-') || 0); return Number.isInteger(n) ? n : NaN; };
const sum = a => a.reduce((x, y) => x + y, 0);
const field = (label, input) => h('label', { className: 'field' }, h('span', {}, label), input);
const number = (value = '') => h('input', { type: 'text', inputMode: 'numeric', autocomplete: 'off', value });
const select = (options, value) => { const s = h('select', {}, options.map(([v, t]) => h('option', { value: v }, t))); if (value != null) s.value = value; return s; };
const check = label => { const box = h('input', { type: 'checkbox' }); return [box, h('label', { className: 'check' }, box, label)]; };
const fail = m => { throw new Error(m); };
const need = (v, m, min = 0) => Number.isNaN(v) || v < min ? fail(m) : v;
const load = k => { try { return JSON.parse(localStorage.getItem('voicechat-' + k)); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem('voicechat-' + k, JSON.stringify(v)); } catch { /* التصفح الخاص */ } };

// ===== قواعد الحساب (دوال صافية يفحصها test.mjs) =====
const rules = {
  // raw: أبناط الفريق غير المشتري. projects: نقاط المشاريع [لنا، لهم]
  baloot({ sun, buyer, raw, projects, factor, kaboot }) {
    const total = sun ? 26 : 16, other = 1 - buyer, s = [0, 0];
    if (kaboot >= 0) { s[kaboot] = (sun ? 44 : 25) + projects[kaboot]; s[kaboot] *= factor; return s; }
    const points = sun ? Math.round(raw / 5) : Math.floor(raw / 10) + (raw % 10 >= 6 ? 1 : 0);
    s[other] = points + projects[other]; s[buyer] = total - points + projects[buyer];
    // عند التعادل يخسر صاحب آخر مضاعفة، وبلا مضاعفة يخسر المشتري
    const tieLoser = factor === 2 || factor === 4 ? other : buyer;
    const winner = s[buyer] === s[other] ? 1 - tieLoser : s[buyer] > s[other] ? buyer : other;
    if (factor === 1 && winner === buyer) return s;
    const all = sum(s) * factor; return winner === 0 ? [all, 0] : [0, all];
  },
  hand: (players, full) => players.map(p => (p.state === 'out' ? -30 : p.state === 'none' ? 100 : p.left) * (full ? 2 : 1)),
  sbeet: (hearts, queen, ten) => hearts.map((x, i) => x + (i === queen ? 13 : 0) + (i === ten ? 10 : 0)),
  okey: (players, out, flags) => { const f = out < 0 ? 1 : Math.min(4, 2 ** flags); return players.map((p, i) => p.penalties * 101 + (i === out ? -101 * f : p.state === 'none' ? 202 * f : p.left * (p.state === 'pairs' ? 2 : 1) * f + p.jokers * 101)); },
  // المملكة الحالية وما لُعب فيها
  trixState(rounds) { let kingdom = 0, done = new Set(); for (const { k } of rounds) { (k === 'complex' ? ['king', 'queens', 'diamonds', 'tricks'] : [k]).forEach(x => done.add(x)); if (done.size === 5) { kingdom++; done = new Set(); } } return { kingdom, done }; },
  // دوري كامل بطريقة الدائرة: كل جولة أزواج [أبيض، أسود]
  league(n) {
    const a = [...Array(n + n % 2).keys()], m = a.length, res = [];
    for (let r = 0; r < m - 1; r++) { const g = []; for (let i = 0; i < m / 2; i++) { let p = [a[i], a[m - 1 - i]]; if (i ? i % 2 : r % 2) p.reverse(); if (Math.max(...p) < n) g.push(p); } res.push(g); a.splice(1, 0, a.pop()); }
    return res;
  },
};
globalThis.scoreRules = rules;

// ===== أوراق الجولات =====
const four = ['لاعب 1', 'لاعب 2', 'لاعب 3', 'لاعب 4'];
const who = (names, none) => [...(none ? [['-1', none]] : []), ...names.map((n, i) => [String(i), n])];
const perPlayer = (names, make) => { const items = names.map(() => null), box = h('div', { className: 'people' }, names.map((n, i) => { const [value, els] = make(i); items[i] = value; return h('fieldset', {}, h('legend', {}, n), els); })); return [items, box]; };
const sheets = {
  baloot: {
    names: ['لنا', 'لهم'], high: true, limit: [152, [[152, '152'], [102, '102'], [52, '52']]], limitLabel: 'الصكة إلى',
    form(names) {
      const a = names.map(() => number()), direct = h('div', { className: 'people two' }, names.map((n, i) => field(n, a[i])));
      const mode = select([['hokm', 'حكم'], ['sun', 'صن']]), buyer = select(who(names)), raw = number(), kaboot = select(who(names, 'لا يوجد')), factor = select([['1', 'بلا'], ['2', 'دبل ×2'], ['3', 'ثري ×3'], ['4', 'فور ×4']]), hundred = select([['20', 'المية في الصن 20'], ['10', 'المية في الصن 10']]);
      const kinds = [['سرا', 2, 4], ['خمسين', 5, 10], ['مية', 10, 0], ['أربعمية', 0, 40], ['بلوت', 2, 0]], counts = names.map(() => kinds.map(() => 0)), rawLabel = h('span'), rawField = h('label', { className: 'field' }, rawLabel, raw), pbox = h('div', { className: 'people two' });
      const value = k => { const sun = mode.value === 'sun'; return k === 2 && sun ? +hundred.value : kinds[k][sun ? 2 : 1]; };
      const points = i => sum(counts[i].map((c, k) => c * value(k)));
      const draw = () => {
        rawLabel.textContent = `أبناط ${names[1 - buyer.value]} (غير المشتري)`; rawField.hidden = kaboot.value !== '-1';
        hundred.hidden = mode.value !== 'sun';
        pbox.replaceChildren(...names.map((n, i) => h('fieldset', {}, h('legend', {}, `مشاريع ${n}: ${points(i)}`), h('div', { className: 'chips' }, kinds.map(([t], k) => value(k) ? h('button', { type: 'button', onclick: () => { counts[i][k]++; draw(); } }, counts[i][k] ? `${t} ×${counts[i][k]}` : t) : null), h('button', { type: 'button', className: 'plain', onclick: () => { counts[i].fill(0); draw(); } }, 'مسح')))));
      };
      for (const s of [mode, buyer, kaboot, hundred]) s.onchange = draw; draw();
      const calc = h('div', { hidden: true }, h('div', { className: 'grid' }, field('نوع الجولة', mode), field('المشتري', buyer), rawField, field('كبوت', kaboot), field('الدبل', factor)), hundred, pbox);
      const tabs = ['النقاط مباشرة', 'احسبها من الأبناط'].map((t, i) => h('button', { type: 'button', ariaPressed: String(!i), onclick: () => { direct.hidden = !!i; calc.hidden = !i; tabs.forEach((b, j) => b.ariaPressed = String(j === i)); } }, t));
      return { el: h('div', {}, h('div', { className: 'chips tabs' }, tabs), direct, calc), read() {
        if (calc.hidden) { const s = a.map(x => need(num(x.value), 'اكتب أرقاماً صحيحة')); if (!sum(s)) fail('اكتب نقاط الجولة'); return { s }; }
        const sun = mode.value === 'sun', max = sun ? 130 : 162, r = num(raw.value);
        if (kaboot.value === '-1' && (raw.value.trim() === '' || need(r, `الأبناط بين 0 و${max}`) > max)) fail(`اكتب الأبناط بين 0 و${max}`);
        return { s: rules.baloot({ sun, buyer: +buyer.value, raw: r, projects: [points(0), points(1)], factor: +factor.value, kaboot: +kaboot.value }), n: sun ? 'صن' : 'حكم' };
      } };
    },
  },
  hand: {
    names: four, rounds: [5, [[3, '3'], [5, '5'], [7, '7'], [10, '10']]],
    form(names) {
      const [items, box] = perPlayer(names, () => { const state = select([['left', 'نزل وبقي معه'], ['none', 'لم ينزل'], ['out', 'خلّص']]), left = number(), f = field('مجموع الباقي', left); state.onchange = () => f.hidden = state.value !== 'left'; return [{ state, left }, [state, f]]; });
      const [full, label] = check('الجولة «هاند»، النقاط مضاعفة');
      return { el: h('div', {}, box, label), read() {
        if (items.filter(p => p.state.value === 'out').length !== 1) fail('اختر لاعباً واحداً خلّص أوراقه');
        items.forEach((p, i) => p.state.value === 'left' && (p.left.value.trim() === '' || Number.isNaN(num(p.left.value))) && fail(`اكتب مجموع ما بقي مع ${names[i]}`));
        return { s: rules.hand(items.map(p => ({ state: p.state.value, left: num(p.left.value) })), full.checked), n: full.checked ? 'هاند' : '' };
      } };
    },
  },
  'bent-sbeet': {
    names: four, pairs: true, limit: [151, [[151, '151'], [101, '101'], [201, '201']]], limitLabel: 'تنتهي عند',
    form(names) {
      const hearts = names.map(() => number('0')), queen = select(who(names)), ten = select(who(names));
      return { el: h('div', {}, h('div', { className: 'people' }, names.map((n, i) => field(`هاص ${n}`, hearts[i]))), h('div', { className: 'grid' }, field('من أكل بنت السبيت؟', queen), field('من أخذ عشرة الديمن؟', ten))), read() {
        const s = hearts.map(x => need(num(x.value), 'عدد أوراق الهاص أرقام صحيحة')); if (sum(s) !== 13) fail(`مجموع أوراق الهاص يجب أن يكون 13، وهو الآن ${sum(s)}`);
        return { s: rules.sbeet(s, +queen.value, +ten.value) };
      } };
    },
  },
  'okey-101': {
    names: four, rounds: [3, [[1, '1'], [3, '3'], [5, '5']]],
    form(names) {
      const out = select(who(names, 'لم يخلّص أحد'), '0');
      const [items, box] = perPlayer(names, i => { const state = select([['open', 'نزل بالمجموعات'], ['pairs', 'نزل بالأزواج'], ['none', 'لم ينزل']]), left = number('0'), jokers = number('0'), penalties = number('0'), a = field('مجموع الأحجار', left), b = field('جوكر باقٍ', jokers); const draw = () => { const w = +out.value === i; state.hidden = w; a.hidden = b.hidden = w || state.value === 'none'; }; state.onchange = draw; draw(); return [{ state, left, jokers, penalties, draw }, [state, a, b, field('عقوبات', penalties)]]; });
      const flags = ['خلّص بالأزواج', 'أنزل كل شيء في دور واحد', 'أنهى برمي الجوكر'].map(check), fbox = h('div', { className: 'checks' }, flags.map(f => f[1]));
      out.onchange = () => { items.forEach(p => p.draw()); fbox.hidden = out.value === '-1'; };
      return { el: h('div', {}, field('من خلّص أحجاره؟', out), box, fbox), read() {
        const p = items.map(x => ({ state: x.state.value, left: need(num(x.left.value), 'اكتب أرقاماً صحيحة'), jokers: need(num(x.jokers.value), 'اكتب أرقاماً صحيحة'), penalties: need(num(x.penalties.value), 'اكتب أرقاماً صحيحة') }));
        if (sum(p.map((x, i) => i === +out.value || x.state === 'none' ? 0 : x.jokers)) > 4) fail('عدد الجواكر الباقية أكثر من الممكن');
        const f = flags.filter(x => x[0].checked).length; return { s: rules.okey(p, +out.value, f), n: +out.value >= 0 && f ? `×${Math.min(4, 2 ** f)}` : '' };
      } };
    },
  },
  trix: {
    names: four, high: true, pairs: true, ended: r => rules.trixState(r).kingdom >= 4,
    status: (r, names) => { const { kingdom } = rules.trixState(r); return kingdom < 4 ? `المملكة ${kingdom + 1} من 4: ${names[kingdom]}` : ''; },
    form(names, rounds) {
      const { done } = rules.trixState(rounds), all = [['king', 'شايب الهاص'], ['queens', 'البنات'], ['diamonds', 'الديناري'], ['tricks', 'اللطوش'], ['trix', 'التركس']], open = all.filter(([k]) => !done.has(k));
      if (![...done].some(k => k !== 'trix')) open.push(['complex', 'كمبلكس (الأربع معاً)']);
      const kind = select(open), parts = { king: select(who(names)), queens: names.map(() => number('0')), diamonds: names.map(() => number('0')), tricks: names.map(() => number('0')), trix: ['الأول', 'الثاني', 'الثالث', 'الرابع'].map((_, i) => select(who(names), String(i))) }, fix = names.map(() => number('0'));
      const row = (title, inputs, labels = names) => h('fieldset', {}, h('legend', {}, title), h('div', { className: 'people' }, inputs.map((x, i) => field(labels[i], x))));
      const boxes = { king: field('من أكل شايب الهاص؟', parts.king), queens: row('عدد البنات', parts.queens), diamonds: row('أوراق الديناري', parts.diamonds), tricks: row('عدد الأكلات', parts.tricks), trix: row('ترتيب الانتهاء', parts.trix, ['الأول', 'الثاني', 'الثالث', 'الرابع']) };
      const draw = () => { for (const k in boxes) boxes[k].hidden = !(kind.value === k || (kind.value === 'complex' && k !== 'trix')); }; kind.onchange = draw; draw();
      return { el: h('div', {}, field('اللعبة', kind), Object.values(boxes), h('details', {}, h('summary', {}, 'تعديل الدبل'), row('زيادة أو نقصان لكل لاعب', fix))), read() {
        const s = [0, 0, 0, 0], on = k => kind.value === k || kind.value === 'complex';
        if (on('king')) s[+parts.king.value] -= 75;
        for (const [k, total, each, label] of [['queens', 4, 25, 'البنات'], ['diamonds', 13, 10, 'أوراق الديناري'], ['tricks', 13, 15, 'الأكلات']]) if (on(k)) { const v = parts[k].map(x => need(num(x.value), 'اكتب أرقاماً صحيحة')); if (sum(v) !== total) fail(`مجموع ${label} يجب أن يكون ${total}، وهو الآن ${sum(v)}`); v.forEach((x, i) => s[i] -= x * each); }
        if (kind.value === 'trix') { const o = parts.trix.map(x => +x.value); if (new Set(o).size !== 4) fail('لكل لاعب مركز واحد في التركس'); o.forEach((p, i) => s[p] += 200 - 50 * i); }
        fix.forEach((x, i) => s[i] += need(num(x.value), 'التعديل رقم صحيح', -Infinity));
        return { s, k: kind.value, n: kind.selectedOptions[0].textContent.split(' (')[0] };
      } };
    },
  },
  ludo: {
    names: four, high: true, optional: 2, rounds: [5, [[3, '3'], [5, '5'], [7, '7'], [10, '10']]], unit: 'مباراة',
    form(names) {
      const on = names.map((n, i) => n ? i : -1).filter(i => i >= 0), ranks = ['الأول', 'الثاني', 'الثالث', 'الرابع'].slice(0, on.length).map((t, i) => [String(i), t]), a = on.map((_, i) => select(ranks, String(i)));
      return { el: h('div', { className: 'people' }, on.map((p, i) => field(names[p], a[i]))), read() { const r = a.map(x => +x.value); if (new Set(r).size !== r.length) fail('لكل لاعب مركز مختلف'); const s = names.map(() => 0); on.forEach((p, i) => s[p] = [3, 2, 1, 0][r[i]]); return { s }; } };
    },
  },
};
function runSheet(id) {
  const c = sheets[id], def = () => ({ names: [...c.names], rounds: [], max: (c.limit ?? c.rounds ?? [0])[0] });
  let st = load(id); if (!Array.isArray(st?.rounds) || st.names?.length !== c.names.length) st = def();
  const board = h('div', { className: 'scroll' }), status = h('p', { className: 'status', role: 'status' }), error = h('p', { className: 'error', role: 'alert' }), formBox = h('div'); let form;
  const totals = () => st.names.map((_, i) => sum(st.rounds.map(r => r.s[i])));
  const active = () => st.names.map((n, i) => n || !c.optional ? i : -1).filter(i => i >= 0);
  const outcome = () => {
    const t = totals(), on = active(), v = on.map(i => t[i]), best = c.high ? Math.max(...v) : Math.min(...v), lead = on.filter(i => t[i] === best), reached = c.ended ? c.ended(st.rounds) : c.limit ? v.some(x => x >= st.max) : st.rounds.length >= st.max;
    return { t, lead: st.rounds.length ? lead : [], reached, over: reached && (lead.length === 1 || !!c.ended) };
  };
  const label = i => st.names[i].trim() || c.names[i];
  const rebuild = () => { form = c.form(st.names.map((n, i) => c.optional ? n.trim() : label(i)), st.rounds); formBox.replaceChildren(form.el); };
  const draw = () => {
    save(id, st); const o = outcome();
    board.replaceChildren(h('table', { className: 'score' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col', className: 'no' }, h('span', { className: 'sr' }, 'الجولة')), st.names.map((n, i) => h('th', { scope: 'col' }, h('input', { value: n, maxLength: 14, ariaLabel: `اسم ${c.names[i]}`, onchange: e => { const v = e.target.value.trim(); if (!v && c.optional && active().length <= c.optional) { e.target.value = st.names[i]; return; } st.names[i] = v || (c.optional ? '' : c.names[i]); rebuild(); draw(); } }))))),
      h('tbody', {}, st.rounds.map((r, k) => h('tr', {}, h('th', { scope: 'row', className: 'no' }, r.n || String(k + 1)), r.s.map(x => h('td', { dir: 'ltr' }, String(x)))))),
      h('tfoot', {}, h('tr', {}, h('th', { scope: 'row', className: 'no' }, 'المجموع'), o.t.map((x, i) => h('td', { dir: 'ltr' }, h('b', { className: o.lead.length === 1 && o.lead[0] === i ? 'lead-total' : '' }, String(x))))))));
    const pair = c.pairs && st.rounds.length ? `\nالشراكة: ${label(0)} و${label(2)} (${o.t[0] + o.t[2]})، ${label(1)} و${label(3)} (${o.t[1] + o.t[3]})` : '';
    status.textContent = (o.over ? `انتهت، والفائز ${o.lead.map(label).join(' و')}` : o.reached ? 'تعادل على الصدارة، أضيفوا جولة حاسمة' : c.status ? c.status(st.rounds, st.names.map((_, i) => label(i))) : c.rounds ? `${c.unit ?? 'جولة'} ${st.rounds.length + 1} من ${st.max}` : st.rounds.length ? `لُعبت ${st.rounds.length} من الجولات` : 'اضغط على أي اسم لتغييره') + pair;
    status.classList.toggle('done', o.over); formBox.hidden = add.hidden = o.over; undo.disabled = !st.rounds.length;
  };
  const add = h('button', { type: 'submit', className: 'btn' }, c.unit ? 'أضف المباراة' : 'أضف الجولة');
  const undo = h('button', { type: 'button', className: 'btn quiet', onclick: () => { st.rounds.pop(); error.textContent = ''; rebuild(); draw(); } }, 'تراجع');
  const max = c.limit ?? c.rounds, pick = max && select(max[1], String(st.max)); if (pick) pick.onchange = () => { st.max = +pick.value; draw(); };
  const summary = () => { const o = outcome(); return `${document.title.split(/[:|]/)[0].trim()}\n${active().map(i => `${label(i)}: ${o.t[i]}`).join('\n')}\n${o.over ? 'الفائز: ' + o.lead.map(label).join(' و') : 'لم تنتهِ بعد'}`; };
  root.append(pick ? h('div', { className: 'top' }, field(c.limitLabel ?? (c.unit ? 'عدد المباريات' : 'عدد الجولات'), pick)) : '', board, status,
    h('form', { onsubmit: e => { e.preventDefault(); try { st.rounds.push(form.read()); error.textContent = ''; rebuild(); draw(); } catch (x) { error.textContent = x.message; } } }, formBox, error, h('div', { className: 'acts' }, add, undo, copyButton(summary), resetButton(() => { st = { ...def(), names: st.names, max: st.max }; error.textContent = ''; rebuild(); draw(); }))));
  rebuild(); draw();
}
const copyButton = text => { const b = h('button', { type: 'button', className: 'btn quiet', onclick: async () => { try { await navigator.clipboard.writeText(text()); b.textContent = 'نُسخت'; } catch { b.textContent = 'تعذّر النسخ'; } setTimeout(() => b.textContent = 'انسخ النتيجة', 1600); } }, 'انسخ النتيجة'); return b; };
// ضغطتان للمسح حتى لا يضيع القيد بالخطأ
const resetButton = go => { let t; const b = h('button', { type: 'button', className: 'btn quiet', onclick: () => { if (t) { clearTimeout(t); t = null; b.textContent = 'ورقة جديدة'; go(); } else { b.textContent = 'اضغط مرة ثانية للمسح'; t = setTimeout(() => { t = null; b.textContent = 'ورقة جديدة'; }, 3000); } } }, 'ورقة جديدة'); return b; };

// ===== سباق الانتصارات =====
function runRace(id) {
  const c = { billiards: { names: ['اللاعب الأول', 'اللاعب الثاني'], max: 5 }, jakaro: { names: ['الفريق الأول', 'الفريق الثاني', 'الفريق الثالث'], max: 3 } }[id];
  let st = load(id); if (!Array.isArray(st?.log)) st = { names: [...c.names], log: [], max: c.max };
  const box = h('div', { className: 'race' }), status = h('p', { className: 'status', role: 'status' }), pick = select([3, 5, 7, 9].map(n => [n, String(n)]), String(st.max)); pick.onchange = () => { st.max = +pick.value; draw(); };
  const undo = h('button', { type: 'button', className: 'btn quiet', onclick: () => { st.log.pop(); draw(); } }, 'تراجع');
  const wins = i => st.log.filter(x => x === i).length, label = i => st.names[i] || c.names[i], on = () => st.names.map((n, i) => n || i < 2 ? i : -1).filter(i => i >= 0);
  const draw = () => {
    save(id, st); const win = on().find(i => wins(i) >= st.max);
    box.replaceChildren(...st.names.map((n, i) => h('div', { className: 'side' + (n || i < 2 ? '' : ' off') }, h('input', { value: n, maxLength: 14, ariaLabel: `اسم ${c.names[i]}`, placeholder: 'غير مشارك', onchange: e => { const v = e.target.value.trim(); st.names[i] = v || (i < 2 ? c.names[i] : ''); if (!st.names[i]) st.log = st.log.filter(x => x !== i); draw(); } }), h('b', { className: win === i ? 'lead-total' : '' }, String(wins(i))), h('button', { type: 'button', className: 'btn', disabled: win != null || !(n || i < 2), ariaLabel: `فوز ${label(i)}`, onclick: () => { st.log.push(i); draw(); } }, 'فاز'))));
    status.textContent = win != null ? `انتهى السباق، والفائز ${label(win)}` : `أول من يصل إلى ${st.max}`; status.classList.toggle('done', win != null); undo.disabled = !st.log.length;
  };
  root.append(h('div', { className: 'top' }, field('السباق إلى', pick)), box, status, h('div', { className: 'acts' }, undo, copyButton(() => on().map(i => `${label(i)}: ${wins(i)}`).join('\n')), resetButton(() => { st.log = []; draw(); }))); draw();
}

// ===== الدوري =====
function runLeague() {
  let st = load('chess'); if (!Array.isArray(st?.names)) st = { names: [], results: {} };
  const area = h('textarea', { rows: 6, value: st.names.join('\n') || 'سارة\nخالد\nنورة\nعمر' }), error = h('p', { className: 'error', role: 'alert' }), out = h('div', { ariaLive: 'polite' });
  const table = () => { const p = st.names.map((n, i) => ({ n, i, g: 0, w: 0, s: 0 })); for (const [k, r] of Object.entries(st.results)) { if (!r) continue; const [a, b] = k.split('-').map(Number); p[a].g++; p[b].g++; if (r === '1') { p[a].w++; p[a].s++; } else if (r === '0') { p[b].w++; p[b].s++; } else { p[a].s += .5; p[b].s += .5; } } return p.sort((a, b) => b.s - a.s || b.w - a.w || a.i - b.i); };
  const standings = h('div', { className: 'scroll' });
  const drawTable = () => { save('chess', st); standings.replaceChildren(h('table', {}, h('thead', {}, h('tr', {}, ['اللاعب', 'لعب', 'فاز', 'النقاط'].map(t => h('th', { scope: 'col' }, t)))), h('tbody', {}, table().map(p => h('tr', {}, h('th', { scope: 'row' }, p.n), [p.g, p.w, p.s].map(x => h('td', {}, String(x)))))))); };
  const draw = () => { if (!st.names.length) { out.replaceChildren(); return; } drawTable(); out.replaceChildren(h('h2', {}, 'الترتيب'), standings, ...rules.league(st.names.length).map((g, r) => h('fieldset', { className: 'round' }, h('legend', {}, `الجولة ${r + 1}`), g.map(([a, b]) => { const k = `${a}-${b}`, s = select([['', 'لم تُلعب'], ['1', `فاز ${st.names[a]}`], ['d', 'تعادل'], ['0', `فاز ${st.names[b]}`]], st.results[k] ?? ''); s.onchange = () => { st.results[k] = s.value; drawTable(); }; return field(`${st.names[a]} (أبيض) ضد ${st.names[b]}`, s); })))); };
  const clear = resetButton(() => { st = { names: [], results: {} }; save('chess', st); draw(); });
  root.append(field('اسم في كل سطر، من 3 إلى 10', area), error, h('div', { className: 'acts' }, h('button', { type: 'button', className: 'btn', onclick: () => {
    const n = area.value.split('\n').map(x => x.trim().slice(0, 20)).filter(Boolean); error.textContent = n.length < 3 || n.length > 10 ? 'اكتب من 3 إلى 10 أسماء' : new Set(n).size !== n.length ? 'يوجد اسم مكرر' : Object.values(st.results).some(Boolean) ? 'يوجد دوري مسجل. اضغط «ورقة جديدة» أولاً' : ''; if (error.textContent) return; st = { names: n, results: {} }; draw();
  } }, 'أنشئ الجدول'), copyButton(() => table().map((p, i) => `${i + 1}. ${p.n}: ${p.s}`).join('\n')), clear), out); draw();
}
if (root) { const id = root.dataset.tool; id in sheets ? runSheet(id) : id === 'chess' ? runLeague() : runRace(id); }
