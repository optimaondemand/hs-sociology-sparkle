/* Oxford library classroom: the room that follows the lesson, and the graded checks. Loads BEFORE obl.js. */
(function(){
  var D = document, W = window;
  var CFG = {}; try { CFG = JSON.parse(D.getElementById('ox-config').textContent); } catch(e){}
  function $$(s, r){ return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }

  /* ---------- graded checks: first try full credit, second try half, then the answer is shown ---------- */
  var KEY = 'ox:' + (CFG.lesson || location.pathname) + ':checks', S = {};
  try { S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch(e){ S = {}; }
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }
  var CHECKS = [];
  function paint(c){
    var st = S[c.id] || { tries: [], credit: null }, done = st.credit !== null;
    c.btns.forEach(function(b, i){
      var tried = st.tries.indexOf(i) > -1, ok = b.dataset.ok === '1';
      b.classList.toggle('right', done && ok);
      b.classList.toggle('wrong', tried && !ok);
      b.disabled = done || tried;
    });
    c.fb.className = 'ox-fb' + (done ? (st.credit === 1 ? ' full' : st.credit ? ' half' : ' none') : '');
    c.fb.innerHTML = done ? (st.credit === 1 ? '<b>Correct</b>Full credit.' : st.credit ? '<b>Correct</b>Second try: half credit.' : '<b>Not correct</b>The answer is marked above.')
      : st.tries.length ? 'Not that one. One more try, for half credit.' : '';
    c.el.classList.toggle('done', done);
  }
  function marks(){ if (!(W.OBL && OBL.tracker)) return; var T = OBL.tracker.tally(), f = function(v){ return (Math.round(v * 10) / 10).toString(); };
    $$('[data-ox-marks]').forEach(function(n){ n.innerHTML = '<span>Marks</span><b>' + f(T.total) + '</b><i>/ ' + T.max + '</i>' + (T.graded ? '<small>Completion ' + f(T.comp) + ' / ' + T.cp + ' &middot; Checks ' + f(T.corr) + ' / ' + T.kp + '</small>' : '<small>' + T.done + ' of ' + T.n + ' parts done</small>'); }); }
  function refresh(){ if (W.OBL && OBL.tracker) OBL.tracker.refresh(); marks(); }
  var mt; ['input', 'click', 'tabchange', 'change'].forEach(function(ev){ D.addEventListener(ev, function(){ clearTimeout(mt); mt = setTimeout(marks, 350); }, true); });
  function credit(){ return CHECKS.reduce(function(a, c){ var st = S[c.id]; return a + (st && st.credit ? st.credit : 0); }, 0); }
  function answered(){ return CHECKS.filter(function(c){ var st = S[c.id]; return st && st.credit !== null && st.credit !== undefined; }).length; }
  function scoreLine(){ return answered() + ' of ' + CHECKS.length + ' answered'; }
  function decide(c, i, ok){
    var st = S[c.id] || (S[c.id] = { tries: [], credit: null });
    if (st.credit !== null || st.tries.indexOf(i) > -1) return;
    st.tries.push(i);
    if (ok) st.credit = st.tries.length === 1 ? 1 : 0.5;
    else if (st.tries.length >= 2) st.credit = 0;
    save(); c.paint(c); refresh();
  }
  $$('[data-ox-check]').forEach(function(el){
    var c = { el: el, id: el.getAttribute('data-ox-check'), btns: $$('.ox-opts button', el), fb: el.querySelector('.ox-fb'), q: el.querySelector('.ox-q span').textContent, label: 'Check ' + el.querySelector('.ox-q b').textContent, paint: paint };
    CHECKS.push(c);
    c.btns.forEach(function(b, i){ b.type = 'button'; b.addEventListener('click', function(){ decide(c, i, b.dataset.ok === '1'); }); });
    paint(c);
  });
  /* the lesson's own Try it rows that have one right answer carry marks on the same rule; they stay open for practice afterwards */
  function paintTry(c){
    var st = S[c.id], done = st && st.credit !== null && st.credit !== undefined;
    c.fb.className = 'ox-trymark' + (done ? (st.credit === 1 ? ' full' : '') : '');
    c.fb.textContent = done ? (st.credit === 1 ? 'Marked: full credit' : st.credit ? 'Marked: half credit' : 'Marked: no credit') : (st && st.tries.length ? 'One more try, for half credit' : '');
  }
  $$('.optima-widget .widget-row[data-correct]').forEach(function(row, n){
    var w = row.closest('.optima-widget'), p = row.querySelector('.widget-row-prompt');
    var c = { el: row, id: 'try-' + (n + 1), btns: $$('.widget-options button', row), q: p ? p.textContent : '', label: 'Try it', paint: paintTry };
    c.fb = D.createElement('span'); c.fb.setAttribute('aria-live', 'polite'); row.appendChild(c.fb);
    if (!w.querySelector('.ox-trynote')) { var note = D.createElement('div'); note.className = 'ox-trynote'; note.textContent = 'Marked automatically. First try, full credit; second try, half.'; var q = w.querySelector('.widget-question'); if (q) q.parentNode.insertBefore(note, q.nextSibling); else w.insertBefore(note, w.firstChild); }
    CHECKS.push(c);
    c.btns.forEach(function(b, i){ b.addEventListener('click', function(){ decide(c, i, b.dataset.choice === row.dataset.correct); }); });
    paintTry(c);
  });
  if (CHECKS.length) {
    W.OXCHECKS = {
      n: CHECKS.length, answered: answered,
      frac: function(){ return CHECKS.length ? credit() / CHECKS.length : 0; },
      html: function(){
        var h = '<h2>Checks, marked automatically</h2><table class="ps"><tr><th>Item</th><th>Question</th><th>Answer chosen</th><th>Credit</th></tr>';
        CHECKS.forEach(function(c){
          var st = S[c.id], a = st && st.tries.length ? st.tries.map(function(i){ return c.btns[i].textContent; }).join(' / then: ') : '';
          h += '<tr><td>' + esc(c.label) + '</td><td>' + esc(c.q) + '</td><td>' + (a ? esc(a) : '<span class="missing">(not answered)</span>') + '</td><td>' + (st && st.credit !== null && st.credit !== undefined ? st.credit : 0) + ' / 1</td></tr>';
        });
        return h + '<tr class="sum"><td></td><td>Total</td><td></td><td>' + credit() + ' / ' + CHECKS.length + '</td></tr></table><p class="calc">First try = 1, second try = 0.5.</p>';
      }
    };
  }
  D.addEventListener('obl:ready', function(){ if (W.OXCHECKS && W.OBL) OBL.pdf.add(W.OXCHECKS.html); refresh(); });

  /* ---------- week questions with a choice to make: recorded, never marked right or wrong ---------- */
  var PK = 'ox:' + (CFG.lesson || location.pathname) + ':picks', PS = {};
  try { PS = JSON.parse(localStorage.getItem(PK) || '{}') || {}; } catch(e){ PS = {}; }
  var PICKS = $$('[data-ox-pick]').map(function(el){
    var id = el.getAttribute('data-ox-pick'), bs = $$('.ox-opts button', el), q = el.querySelector('p');
    function show(){ bs.forEach(function(b, i){ b.classList.toggle('on', PS[id] === i); b.setAttribute('aria-pressed', PS[id] === i ? 'true' : 'false'); }); el.classList.toggle('done', PS[id] !== undefined); }
    bs.forEach(function(b, i){ b.type = 'button'; b.addEventListener('click', function(){ PS[id] = i; try { localStorage.setItem(PK, JSON.stringify(PS)); } catch(e){} show(); refresh(); }); });
    show();
    return { q: q ? q.textContent : '', a: function(){ return PS[id] === undefined ? '' : bs[PS[id]].textContent; } };
  });
  function picksHtml(){ return '<h2>Week questions: choices</h2><table class="ps"><tr><th>Question</th><th>Choice</th></tr>' + PICKS.map(function(p){ return '<tr><td>' + esc(p.q) + '</td><td>' + (p.a() ? esc(p.a()) : '<span class="missing">(not answered)</span>') + '</td></tr>'; }).join('') + '</table>'; }
  if (PICKS.length) D.addEventListener('obl:ready', function(){ if (W.OBL) OBL.pdf.add(picksHtml); });

  /* ---------- the journal: typed in this page, word by word ---------- */
  if (CFG.guard) (function(){
    var GK = 'ox:' + CFG.lesson + ':typing', G = { keys: 0, ms: 0, blocked: 0, sessions: 0 };
    try { var g0 = JSON.parse(localStorage.getItem(GK) || 'null'); if (g0) G = g0; } catch(e){}
    G.sessions++;
    function keep(){ try { localStorage.setItem(GK, JSON.stringify(G)); } catch(e){} }
    var tip = D.createElement('div'); tip.className = 'ox-guard'; tip.setAttribute('role', 'status'); D.body.appendChild(tip); var tt;
    function say(m){ tip.textContent = m; tip.classList.add('show'); clearTimeout(tt); tt = setTimeout(function(){ tip.classList.remove('show'); }, 2600); }
    function stop(e){ e.preventDefault(); G.blocked++; keep(); say('Pasting is switched off here. Type your entry.'); }
    var boxes = $$('textarea'), last = 0;
    boxes.forEach(function(t){
      t.setAttribute('autocomplete', 'off'); t.setAttribute('spellcheck', 'true');
      var prev = t.value, composing = false;
      t.addEventListener('paste', stop); t.addEventListener('drop', stop);
      t.addEventListener('beforeinput', function(e){ if (/^insertFrom(Paste|Drop|Yank)$/.test(e.inputType || '')) stop(e); });
      t.addEventListener('compositionstart', function(){ composing = true; }); t.addEventListener('compositionend', function(){ composing = false; prev = t.value; });
      t.addEventListener('focus', function(){ prev = t.value; });
      t.addEventListener('keydown', function(e){ if (e.key && e.key.length === 1 && !e.ctrlKey && !e.metaKey) { G.keys++; var n = Date.now(); if (last && n - last < 15000) G.ms += n - last; last = n; } });
      t.addEventListener('input', function(){
        /* text that arrives many characters at once did not come from the keyboard */
        if (!composing && t.value.length - prev.length > 30) { var at = t.selectionStart; t.value = prev; G.blocked++; say('Text has to be typed here, a word at a time.'); try { t.setSelectionRange(Math.min(at, prev.length), Math.min(at, prev.length)); } catch(e){} }
        prev = t.value; keep(); counts();
      });
    });
    var wc = function(v){ var m = (v || '').trim().match(/\S+/g); return m ? m.length : 0; };
    function counts(){
      $$('[data-ox-count]').forEach(function(n){ var t = D.getElementById(n.getAttribute('data-ox-count')), lo = +n.getAttribute('data-lo') || 0, hi = +n.getAttribute('data-hi') || 0, w = wc(t && t.value); n.textContent = w + ' words' + (lo ? ' \u00b7 aim for ' + lo + ' to ' + hi : ''); n.classList.toggle('ok', !!lo && w >= lo && w <= hi); });
      $$('[data-ox-needs]').forEach(function(t){ var ids = t.getAttribute('data-ox-needs').split(' '), need = +t.getAttribute('data-ox-min') || 20, pad = function(x){ try { return !!(x && W.OBL && OBL.pad && OBL.pad.has('w-' + OBL.boxKey(x))); } catch(e){ return false; } }, have = ids.reduce(function(a, id){ var x = D.getElementById(id); return a + wc(x && x.value) + (pad(x) ? need : 0); }, 0), open = have >= need || wc(t.value) > 0 || pad(t); t.disabled = !open; var l = D.querySelector('[data-ox-lock="' + t.id + '"]'); if (l) l.hidden = open; });
    }
    D.addEventListener('obl:ready', function(){ boxes.forEach(function(t){ t.dispatchEvent(new Event('focus')); }); counts(); setTimeout(counts, 600); if (D.querySelector('[data-ox-needs]')) setInterval(counts, 1500);
      if (W.OBL) OBL.pdf.add(function(){ var total = boxes.reduce(function(a, t){ return a + t.value.length; }, 0);
        return '<h2>Writing record</h2><table class="ps"><tr><th>Typed in the page</th><th>Value</th></tr><tr><td>Characters now in the entry and notes</td><td>' + total + '</td></tr><tr><td>Keys pressed</td><td>' + G.keys + '</td></tr><tr><td>Minutes spent typing</td><td>' + Math.round(G.ms / 60000) + '</td></tr><tr><td>Sittings</td><td>' + G.sessions + '</td></tr><tr><td>Paste or bulk-insert attempts stopped</td><td>' + G.blocked + '</td></tr></table><p class="calc">Keys pressed should be at least the number of characters. A much smaller number means the text did not come from this keyboard.</p>'; }); });
    D.addEventListener('tabchange', function(){ setTimeout(counts, 50); });
  })();

  /* ---------- the room follows the lesson ---------- */
  var room = D.querySelector('[data-ox-room]'); if (!room) return;
  var layer = room.querySelector('.ox-layer'), where = D.querySelector('[data-ox-where]'), toggle = D.querySelector('[data-ox-whole]');
  var ST = CFG.stations || {}, cur = null, whole = false, seen = {};
  function place(){
    var w = room.clientWidth, h = room.clientHeight, lh = w * 9 / 16, st = ST[cur] || { x: .5, y: .55, s: 1 };
    var s = whole ? 1 : (st.s || 1.6), x = whole ? .5 : st.x, y = whole ? .52 : st.y;
    var tx = Math.min(0, Math.max(w - w * s, w / 2 - x * w * s)), ty = Math.min(0, Math.max(h - lh * s, h / 2 - y * lh * s));
    layer.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + s + ')';
    room.classList.toggle('whole', whole);
    if (toggle) toggle.textContent = whole ? 'Back to my place' : 'See the whole room';
  }
  function go(id){
    cur = id; seen[id] = 1; whole = false;
    var st = ST[id];
    if (where && st) where.innerHTML = esc(st.place) + ' &middot; <b>' + esc(st.label) + '</b>';
    $$('.ox-spot', room).forEach(function(b){ var ids = (b.getAttribute('data-ox-tabs') || '').split(' '); b.classList.toggle('here', ids.indexOf(id) > -1); b.classList.toggle('seen', ids.some(function(t){ return seen[t]; })); });
    place();
  }
  D.addEventListener('tabchange', function(e){ go(e.detail); });
  $$('.ox-spot', room).forEach(function(b){ b.addEventListener('click', function(){ var id = b.getAttribute('data-ox-go'), t = D.querySelector('.obl-tab[data-obl-tab="' + id + '"]'); if (t) t.click(); }); });
  if (toggle) toggle.addEventListener('click', function(){ whole = !whole; place(); });
  W.addEventListener('resize', place);
  D.addEventListener('obl:ready', function(){
    var id = (W.OBL && OBL.nav && OBL.nav.current && OBL.nav.current()) || CFG.first;
    cur = id; whole = true; place();
    setTimeout(function(){ go(id); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1300);
  });
})();
