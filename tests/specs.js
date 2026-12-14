/* Runs the book in an iframe and checks its rules, content and main flows.
   The heading ends up as "ALL PASS (n)" or "FAIL x/n"; CI greps for that. */
(async function () {
  const results = [];
  async function it(name, fn) {
    try { await fn(); results.push({ name, ok: true }); }
    catch (e) { results.push({ name, ok: false, err: (e && e.message) || String(e) }); }
  }
  const eq = (a, b, m) => { const A = JSON.stringify(a), B = JSON.stringify(b); if (A !== B) throw new Error((m ? m + ': ' : '') + 'expected ' + B + ', got ' + A); };
  const ok = (c, m) => { if (!c) throw new Error(m || 'expected truthy'); };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  const frame = document.getElementById('book');
  await new Promise(r => frame.contentWindow.LL ? r() : frame.addEventListener('load', r, { once: true }));
  const W = frame.contentWindow, D = W.document, LL = W.LL;
  const backup = localStorage.getItem(LL.KEY), themeBackup = localStorage.getItem('lostlevel.theme');
  const html = await (await fetch('../index.html', { cache: 'no-store' })).text();
  const visibleText = html.replace(/<style[\s\S]*?<\/style>/g, '');

  // ---------- state ----------
  await it('defaults: version 1, 8 sheets, nothing done', () => {
    const d = LL.defaults();
    eq(d.v, 1); eq(d.done.length, 8); ok(d.done.every(x => x === false)); eq(d.builds, 1);
  });
  await it('repair: junk, null and other versions give defaults', () => {
    eq(LL.repair(null), LL.defaults()); eq(LL.repair('x'), LL.defaults()); eq(LL.repair({ v: 2, name: 'A' }), LL.defaults());
  });
  await it('repair: wrong types are dropped, good fields kept', () => {
    const s = LL.repair({ v: 1, name: 'Afnan', done: [true, 'yes', 1, true], ans: { l1: 'hi', l2: 5 }, pin: { x: 3, y: -1 },
      dials: [150, -4], picks: { brand: 'x', content: 7 }, builds: 0, beeps: [null, { doing: 'a', feel: 'b' }] });
    eq(s.name, 'Afnan'); eq(s.done.slice(0, 4), [true, false, false, true]); eq(s.done.length, 8);
    eq(s.ans, { l1: 'hi' }); eq(s.pin, { x: 1, y: 0 }); eq(s.dials, [100, 0]); eq(s.picks, { brand: 'x' }); eq(s.builds, 1);
    eq(s.beeps.length, 1);
  });
  await it('repair: long names are trimmed to 40 characters', () => eq(LL.repair({ v: 1, name: 'x'.repeat(90) }).name.length, 40));

  // ---------- rules ----------
  await it('unlock: sheet 1 always open, others need the previous one', () => {
    const s = LL.defaults(); ok(LL.unlocked(0, s)); ok(!LL.unlocked(1, s)); s.done[0] = true; ok(LL.unlocked(1, s)); ok(!LL.unlocked(2, s));
  });
  await it('map quadrants', () => {
    eq(LL.quadrant(.1, .1), 'fog'); eq(LL.quadrant(.1, .9), 'map'); eq(LL.quadrant(.9, .1), 'browse'); eq(LL.quadrant(.9, .9), 'build');
  });
  await it('flow zones', () => {
    eq(LL.flowZone(50, 50), 'flow'); eq(LL.flowZone(20, 60), 'anxious'); eq(LL.flowZone(80, 30), 'bored'); eq(LL.flowZone(40, 54), 'flow');
  });
  await it('maker types', () => {
    eq(LL.maker(0, 0), 'spectator'); eq(LL.maker(0, 90), 'cog'); eq(LL.maker(90, 0), 'hermit'); eq(LL.maker(90, 90), 'builder');
  });
  await it('stamp is stable for the same words and always valid', () => {
    eq(LL.stampFor('abc'), LL.stampFor('abc'));
    for (const t of ['', 'a', 'drawing', 'zines for nurses', '日本語']) {
      const s = LL.stampFor(t); ok(['circle', 'hex', 'square'].includes(s.shape)); ok(s.tilt >= -10 && s.tilt <= 10); ok(/^#[0-9a-f]{6}$/.test(s.color));
    }
  });
  await it('ticket needs all three circled answers', () => {
    const s = LL.defaults(); eq(LL.ticket(s), null);
    s.picks = { brand: 'a', content: 'b' }; eq(LL.ticket(s), null);
    s.picks.product = 'c'; s.name = ' Sam '; eq(LL.ticket(s), { no: 1, who: 'Sam', brand: 'a', content: 'b', product: 'c' });
  });

  // ---------- content ----------
  await it('8 sheets, 8 tools, 8 builders, each sheet has its own tool', () => {
    eq(LL.LEVELS.length, 8); eq(LL.TOOLS.length, 8); eq(LL.BUILD_COUNT, 8);
    eq(new Set(LL.LEVELS.map(l => l.tool)).size, 8);
  });
  await it('hooks are short (25 words max)', () => {
    for (const l of LL.LEVELS) ok(l.hook.split(/\s+/).length <= 25, l.title);
  });
  await it('every writing prompt has a unique key; 9 quest questions', () => {
    const keys = LL.WRITES.map(w => w[0]); eq(new Set(keys).size, keys.length);
    eq(LL.QUESTIONS.reduce((n, g) => n + g.qs.length, 0), 9);
  });
  await it('every sort card and quiz answer is valid', () => {
    for (const c of LL.SORT) ok(['rest', 'drift'].includes(c[1]), c[0]);
    for (const q of LL.QUIZ) ok(LL.MAKERS[q[1]], q[0]);
    for (const p in LL.PROJECTS) eq(LL.PROJECTS[p].length, 3, p);
  });
  await it('own words: no lines lifted from the source letter', () => {
    const lifted = ['walking corpses', 'stagnation equals death', 'fortune cookie', 'Welcome to the unknown', 'everyone is asleep',
      'most meaningful place to be', 'non-player character', 'There will be no stable career', 'Tutorial hell', 'that’s the starting point of your business',
      'We were sold a lie', 'Chaos is the mind’s natural state', 'The cop-out reaction'];
    for (const l of lifted) ok(!visibleText.toLowerCase().includes(l.toLowerCase()), l);
  });
  await it('credits the inspiration and the author', () => {
    ok(visibleText.includes('Dan Koe')); ok(visibleText.includes('x.com/thedankoe/status/2132159151375876178'));
    ok(visibleText.includes('© Afnan Amirruddin. All rights reserved. Shared for viewing and learning.'));
  });

  // ---------- flows in the real page ----------
  const goto = async hash => { W.location.hash = hash; await wait(80); };
  localStorage.removeItem(LL.KEY); W.location.hash = ''; W.location.reload();
  await new Promise(r => frame.addEventListener('load', r, { once: true }));
  const W2 = frame.contentWindow, D2 = W2.document, L2 = W2.LL;

  await it('bench shows 8 sheets; only sheet 1 open', () => {
    const cards = D2.querySelectorAll('.sheetcard'); eq(cards.length, 8);
    ok(!cards[0].hasAttribute('aria-disabled')); ok(cards[1].getAttribute('aria-disabled') === 'true');
    ok([...D2.querySelectorAll('.btn.warn')].some(x => x.textContent === 'Reset everything'), 'reset is on the bench from the start');
  });
  await it('a locked sheet link falls back to the bench', async () => {
    W2.location.hash = '#/level/5'; await wait(80); ok(D2.querySelector('.sheetcard'), 'bench rendered');
  });
  await it('sheet 1 tower starts wobbling on its own (timers survive opening a sheet)', async () => {
    W2.location.hash = '#/level/1'; await wait(2200);
    ok(D2.querySelectorAll('.block:not(.on)').length > 0, 'a block came loose');
    W2.location.hash = ''; await wait(80);
  });
  await it('sheet 1 opens and its finish button starts disabled', async () => {
    W2.location.hash = '#/level/1'; await wait(80);
    ok(D2.querySelector('#lt').textContent.includes('Nothing holds still')); ok(D2.querySelector('.finish .btn').disabled);
  });
  await it('playing sheet 1 unlocks the hammer and sheet 2', async () => {
    const feed = [...D2.querySelectorAll('.btn')].find(b => b.textContent === 'Tap a block back in');
    for (let k = 0; k < 10; k++) feed.click();
    const fin = D2.querySelector('.finish .btn'); ok(!fin.disabled, 'finish enabled'); fin.click(); await wait(80);
    ok(L2.state().done[0]); ok(L2.unlocked(1, L2.state()));
    eq(JSON.parse(localStorage.getItem(L2.KEY)).done[0], true, 'saved');
  });
  await it('answers are saved as you type', async () => {
    W2.location.hash = '#/level/1'; await wait(80);
    const ta = D2.querySelector('#w-l1'); ta.value = 'a plan'; ta.dispatchEvent(new W2.Event('input'));
    eq(JSON.parse(localStorage.getItem(L2.KEY)).ans.l1, 'a plan');
  });
  await it('light switch flips the theme and remembers it', () => {
    const sw = D2.getElementById('lights'), before = D2.documentElement.dataset.theme; sw.click();
    ok(D2.documentElement.dataset.theme !== before); eq(localStorage.getItem('lostlevel.theme'), D2.documentElement.dataset.theme);
    eq(sw.getAttribute('aria-checked'), String(D2.documentElement.dataset.theme === 'light')); sw.click();
  });
  await it('starting build no. 2 keeps every tool and clears only the ticket', async () => {
    const st = L2.state(); st.done.fill(true); st.picks = { brand: 'a', content: 'b', product: 'c' };
    W2.location.hash = '#/end'; await wait(80);
    [...D2.querySelectorAll('.btn')].find(b => b.textContent.startsWith('Start build')).click(); await wait(80);
    ok(L2.state().done.every(Boolean), 'all tools kept'); eq(L2.state().picks, {}); eq(L2.state().builds, 2);
  });
  await it('colour pairs are readable in both themes (WCAG ratios)', () => {
    const lum = hex => { const c = hex.trim().replace('#', '').match(/../g).map(x => parseInt(x, 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
    const root = D2.documentElement, sw = D2.getElementById('lights');
    for (let pass = 0; pass < 2; pass++) {
      const v = n => getComputedStyle(root).getPropertyValue(n);
      const th = root.dataset.theme;
      ok(ratio(v('--paint'), v('--wall')) >= 4.5, th + ': tool outlines on the tool wall');
      ok(ratio(v('--ink'), v('--wall')) >= 4.5, th + ': tool wall text');
      ok(ratio(v('--ink'), v('--paper')) >= 4.5, th + ': body text');
      ok(ratio(v('--blue'), v('--paper')) >= 4.5, th + ': pencil notes');
      ok(ratio(v('--num'), v('--paper')) >= 4.5, th + ': sheet numbers');
      sw.click();
    }
  });
  await it('fast taps never zoom the page, pinch zoom still allowed', () => {
    const ta = el => getComputedStyle(el).touchAction;
    eq(ta(D2.documentElement), 'manipulation'); eq(ta(D2.getElementById('lights')), 'manipulation');
    ok([...D2.querySelectorAll('button')].every(b => ['manipulation', 'none'].includes(ta(b))), 'every button');
    const vp = D2.querySelector('meta[name=viewport]').content;
    ok(!/user-scalable\s*=\s*no|maximum-scale\s*=\s*1\b/.test(vp), 'pinch zoom not blocked');
  });
  await it('reset asks twice; cancelling either keeps everything', () => {
    let asked = 0; W2.confirm = () => { asked++; return asked === 1; };
    L2.resetAll(); eq(asked, 2); ok(L2.state().done[0], 'kept');
    asked = 0; W2.confirm = () => { asked++; return false; }; L2.resetAll(); eq(asked, 1); ok(L2.state().done[0], 'kept');
  });
  await it('reset after two yeses erases everything', async () => {
    W2.location.hash = ''; await wait(80); ok(localStorage.getItem('lostlevel.theme'), 'lights setting saved before');
    W2.confirm = () => true; [...D2.querySelectorAll('.btn.warn')].find(x => x.textContent === 'Reset everything').click(); await wait(80);
    eq(L2.state(), L2.defaults()); eq(JSON.parse(localStorage.getItem(L2.KEY)), L2.defaults());
    eq(localStorage.getItem('lostlevel.theme'), null, 'lights setting deleted');
  });

  // restore whatever the tester had
  if (backup === null) localStorage.removeItem(LL.KEY); else localStorage.setItem(LL.KEY, backup);
  if (themeBackup === null) localStorage.removeItem('lostlevel.theme'); else localStorage.setItem('lostlevel.theme', themeBackup);

  const fails = results.filter(r => !r.ok);
  document.getElementById('results').innerHTML = '<h1 id="summary">' + (fails.length ? 'FAIL ' + fails.length + '/' + results.length : 'ALL PASS (' + results.length + ')') + '</h1>' +
    results.map(r => '<div style="color:' + (r.ok ? 'green' : 'crimson') + '">' + (r.ok ? '✓ ' : '✗ ') + r.name + (r.ok ? '' : ' · ' + r.err) + '</div>').join('');
})();
