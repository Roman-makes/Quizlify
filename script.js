(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  root.classList.add('js');

  /* theme */
  const tbtn = $('#theme');
  function setTheme(t, save) {
    root.dataset.theme = t;
    tbtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    if (save) { try { localStorage.setItem('quizlify-theme', t); } catch (e) {} }
  }
  setTheme(root.dataset.theme || 'light');
  tbtn.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true));

  /* "Coming soon" message */
  const toast = $('#toast');
  let tt;
  function soon(name) {
    toast.textContent = (name ? name + ': ' : '') + 'Coming soon.';
    toast.classList.add('show');
    clearTimeout(tt);
    tt = setTimeout(() => toast.classList.remove('show'), 2400);
  }

  /* hamburger */
  const hb = $('#hb'), menu = $('#menu');
  function setMenu(open) {
    menu.classList.toggle('open', open);
    hb.setAttribute('aria-expanded', open);
  }
  hb.addEventListener('click', () => { closeAll(); setMenu(!menu.classList.contains('open')); });

  /* dropdowns */
  const dds = $$('.dd');
  const canHover = () => matchMedia('(hover:hover) and (min-width:861px)').matches;
  function setDD(dd, open) {
    dd.classList.toggle('open', open);
    $('.dd-btn', dd).setAttribute('aria-expanded', open);
  }
  const pw = $('#pwrap'), profBtn = $('#profBtn');
  function setPanel(open) {
    pw.classList.toggle('open', open);
    profBtn.setAttribute('aria-expanded', open);
  }
  // one dropdown or panel at a time; `except` stays as it is
  function closeAll(except) {
    dds.forEach(d => { if (d !== except) setDD(d, false); });
    if (except !== pw) setPanel(false);
  }

  dds.forEach(dd => {
    const btn = $('.dd-btn', dd);
    const items = $$('.dd-menu a', dd);
    btn.addEventListener('click', e => {
      if (canHover() && e.detail > 0) { closeAll(dd); setDD(dd, true); return; }
      const open = !dd.classList.contains('open');
      closeAll(dd);
      setDD(dd, open);
    });
    dd.addEventListener('mouseenter', () => { if (canHover()) { closeAll(dd); setDD(dd, true); } });
    dd.addEventListener('mouseleave', () => { if (canHover()) setDD(dd, false); });
    dd.addEventListener('focusout', e => { if (!dd.contains(e.relatedTarget) && e.relatedTarget) setDD(dd, false); });
    dd.addEventListener('keydown', e => {
      const i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setDD(dd, true);
        items[i < 0 ? 0 : (i + 1) % items.length].focus();
      } else if (e.key === 'ArrowUp' && i > -1) {
        e.preventDefault();
        items[(i - 1 + items.length) % items.length].focus();
      }
    });
  });

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (pw.classList.contains('open')) {
      const had = pw.contains(document.activeElement);
      setPanel(false);
      if (had) profBtn.focus();
      return;
    }
    const open = dds.find(d => d.classList.contains('open'));
    if (open) {
      const had = open.contains(document.activeElement);
      closeAll();
      if (had) $('.dd-btn', open).focus();
    } else if (menu.classList.contains('open')) {
      setMenu(false);
      hb.focus();
    }
  });

  // composedPath is taken when the click starts, so it still works after a list is redrawn
  document.addEventListener('click', e => {
    const path = e.composedPath();
    const inside = sel => path.some(n => n.matches && n.matches(sel));
    const soonEl = e.target.closest('[data-soon]');
    if (soonEl) {
      e.preventDefault();
      soon(soonEl.dataset.soon);
      closeAll();
      if (soonEl.closest('.menu')) setMenu(false);
      return;
    }
    if (!inside('.dd')) dds.forEach(d => setDD(d, false));
    if (!inside('.pwrap')) setPanel(false);
    if (!inside('.nav')) setMenu(false);
  });

  /* profile panel */
  profBtn.addEventListener('click', () => {
    const open = !pw.classList.contains('open');
    closeAll(pw);
    setPanel(open);
  });
  pw.addEventListener('focusout', e => { if (e.relatedTarget && !pw.contains(e.relatedTarget)) setPanel(false); });

  /* accounts: front-end demo only, stored in localStorage, never a password */
  const KEY = 'quizlify-accounts';
  const demo = () => ({ a: [{ n: 'Demo User', e: 'demo@example.com' }], i: 0 });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(acct)); } catch (e) {} };
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw === null) return demo();
      const d = JSON.parse(raw);
      if (d && Array.isArray(d.a) && d.a.every(x => x && typeof x.n === 'string' && typeof x.e === 'string')) {
        d.i = d.a.length ? Math.min(Math.max(+d.i || 0, 0), d.a.length - 1) : -1;
        return d;
      }
    } catch (e) {}
    return demo();
  }
  let acct = load();
  const initial = s => (Array.from(s.trim())[0] || '?').toUpperCase();
  const make = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  };
  const addBtn = $('#addBtn'), form = $('#addForm');

  function render(refocus) {
    const cur = acct.a[acct.i];
    $('#av').textContent = cur ? initial(cur.n) : 'G';
    $('#un').textContent = cur ? cur.n : 'Guest';
    $('#em').textContent = cur ? cur.e : 'Not signed in';
    $('#outBtn').hidden = !cur;
    $('#noAcc').hidden = acct.a.length > 0;
    $('#accList').replaceChildren(...acct.a.map((x, k) => {
      const li = make('li'), b = make('button', 'pi ai');
      b.type = 'button';
      const at = make('span', 'at');
      at.append(make('span', 'un', x.n), make('span', 'em', x.e));
      b.append(make('span', 'av', initial(x.n)), at);
      if (k === acct.i) { b.setAttribute('aria-current', 'true'); b.append(make('span', 'tag', 'Active')); }
      b.addEventListener('click', () => { acct.i = k; save(); render(true); });
      li.append(b);
      return li;
    }));
    // the redraw removes the focused button, so put focus back inside the panel
    if (refocus) ($('#accList [aria-current]') || addBtn).focus();
  }

  function toggleForm(open) {
    form.hidden = !open;
    addBtn.setAttribute('aria-expanded', open);
    if (open) $('#fn').focus(); else { form.reset(); $('#err').textContent = ''; }
  }
  addBtn.addEventListener('click', () => toggleForm(form.hidden));
  $('#cancel').addEventListener('click', () => { toggleForm(false); addBtn.focus(); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const n = $('#fn').value.trim().replace(/\s+/g, ' '), m = $('#fe').value.trim();
    let msg = '', bad = null;
    if (n.length < 2 || n.length > 30) { msg = 'Enter a username of 2 to 30 characters.'; bad = $('#fn'); }
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)) { msg = 'Enter a valid email, like name@gmail.com.'; bad = $('#fe'); }
    else if (acct.a.some(x => x.e.toLowerCase() === m.toLowerCase())) { msg = 'That account is already added.'; bad = $('#fe'); }
    $('#err').textContent = msg;
    if (bad) { bad.focus(); return; }
    acct.a.push({ n, e: m });
    acct.i = acct.a.length - 1;
    save();
    toggleForm(false);
    render(true);
  });

  $('#outBtn').addEventListener('click', () => {
    acct.a.splice(acct.i, 1);
    acct.i = acct.a.length ? acct.i % acct.a.length : -1;
    save();
    render(true);
  });

  const setBtn = $('#setBtn');
  setBtn.addEventListener('click', () => {
    const box = $('#setBox'), open = box.hidden;
    box.hidden = !open;
    setBtn.setAttribute('aria-expanded', open);
  });

  /* colour theme */
  const ACCENTS = ['orange', 'purple', 'blue', 'red', 'yellow', 'green'];
  function setAccent(c, saveIt) {
    if (!ACCENTS.includes(c)) c = 'orange';
    root.dataset.accent = c;
    $$('.swb').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === c));
    if (saveIt) { try { localStorage.setItem('quizlify-accent', c); } catch (e) {} }
  }
  $$('.swb').forEach(b => b.addEventListener('click', () => setAccent(b.dataset.c, true)));
  setAccent(root.dataset.accent);
  render(false);

  /* gentle reveal on scroll */
  const rv = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !calm.matches) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: 0.12 });
    rv.forEach(el => io.observe(el));
  } else {
    rv.forEach(el => el.classList.add('in'));
  }

  /* sample quiz */
  const QUESTIONS = [
    { q: 'Which planet is closest to the Sun?', a: ['Mercury', 'Venus', 'Mars', 'Jupiter'], c: 0 },
    { q: 'What is 7 \u00d7 8?', a: ['54', '56', '63', '48'], c: 1 },
    { q: 'Which gas do plants take in to make food?', a: ['Oxygen', 'Nitrogen', 'Carbon dioxide', 'Helium'], c: 2 }
  ];
  const shuffle = arr => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const ui = {
    box: $('#qbox'), res: $('#res'), count: $('#count'), qt: $('#qt'), opts: $('#opts'),
    fb: $('#fb'), next: $('#next'), bar: $('#bar'), prog: $('#prog'),
    score: $('#score'), msg: $('#msg'), retry: $('#retry')
  };
  let order, idx, score, answered;

  function progress(n) {
    ui.bar.style.width = (n / order.length * 100) + '%';
    ui.prog.setAttribute('aria-valuenow', n);
  }

  function start() {
    order = shuffle(QUESTIONS).map(x => ({
      q: x.q,
      a: shuffle(x.a.map((t, k) => ({ t, ok: k === x.c })))
    }));
    idx = 0;
    score = 0;
    ui.res.hidden = true;
    ui.box.hidden = false;
    show();
  }

  function show() {
    answered = false;
    const x = order[idx];
    ui.count.textContent = 'Question ' + (idx + 1) + ' of ' + order.length;
    ui.qt.textContent = x.q;
    ui.fb.textContent = '';
    ui.fb.className = 'fb';
    ui.next.hidden = true;
    progress(idx);
    ui.opts.replaceChildren(...x.a.map((o, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt';
      const l = document.createElement('span');
      l.className = 'ltr';
      l.textContent = 'ABCD'[k];
      const t = document.createElement('span');
      t.textContent = o.t;
      b.append(l, t);
      b.addEventListener('click', () => pick(b, o));
      return b;
    }));
  }

  function pick(btn, opt) {
    if (answered) return;
    answered = true;
    const x = order[idx];
    $$('.opt', ui.opts).forEach((b, k) => {
      b.disabled = true;
      if (x.a[k].ok) b.classList.add('ok');
    });
    if (opt.ok) {
      score++;
      ui.fb.textContent = '\u2713 Correct.';
      ui.fb.className = 'fb ok';
    } else {
      btn.classList.add('bad');
      ui.fb.textContent = '\u2717 Not quite. The answer is ' + x.a.find(o => o.ok).t + '.';
      ui.fb.className = 'fb bad';
    }
    progress(idx + 1);
    ui.next.textContent = idx < order.length - 1 ? 'Next question' : 'See my score';
    ui.next.hidden = false;
  }

  ui.next.addEventListener('click', () => {
    if (idx < order.length - 1) {
      idx++;
      show();
      ui.qt.focus({ preventScroll: true });
    } else {
      ui.box.hidden = true;
      ui.res.hidden = false;
      ui.score.textContent = score + ' / ' + order.length;
      ui.msg.textContent = [
        'No marks this time. Have another go.',
        'One right. Try again for more.',
        'Nearly there. One more try?',
        'Full marks.'
      ][score];
      ui.score.focus({ preventScroll: true });
    }
  });
  ui.retry.addEventListener('click', () => { start(); ui.qt.focus({ preventScroll: true }); });

  start();
})();
