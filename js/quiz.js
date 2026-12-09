/* 공용 문제 출제기 — 바이올렛 배틀·뿌요테트리스·포코피아가 함께 쓴다 */
(function () {
  'use strict';
  const rnd = function (n) { return Math.floor(Math.random() * n); };
  const shuffle = function (a) {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  };
  const ATTACK = { kor: '노말', math: '에스퍼', eng: '비행', hist: '바위', sci: '전기', soc: '강철', hanja: '강철' };
  const REAL = ['kor', 'math', 'eng', 'soc', 'sci', 'hist'];   /* 26차 전과목 섞기 — 국·영·수·사·과·역사 6과목(한자는 따로) */
  const SNAME = { kor: '국어', math: '수학', eng: '영어', hist: '역사', sci: '과학', soc: '사회', hanja: '한자' };

  function numOpts(ans, spread) {
    const set = [ans];
    let guard = 0;
    while (set.length < 4 && guard++ < 80) {
      const d = 1 + rnd(spread);
      const cand = ans + (Math.random() < 0.5 ? -d : d);
      if (cand !== ans && set.indexOf(cand) < 0) set.push(cand);
    }
    while (set.length < 4) set.push(ans + set.length * (spread + 1));
    return shuffle(set);
  }

  /* 학년별 스피드 연산 — 초1~2는 두 자리 덧셈까지, 초3~4부터 곱셈·나눗셈·분수·소수, 중등 방정식, 고등 함수·삼각·로그 */
  function calc(tier, step) {
    const t = tier;
    const k = (step || 0) % 6;
    let q = '', ans = 0, why = '';
    if (t === 0) {
      if (k === 0) { const a = 11 + rnd(60), b = 11 + rnd(28); q = a + ' + ' + b; ans = a + b; }
      else if (k === 1) { const a = 30 + rnd(60), b = 3 + rnd(20); q = a + ' − ' + b; ans = a - b; }
      else if (k === 2) { const a = 2 + rnd(8), b = 2 + rnd(8); q = a + ' × ' + b; ans = a * b; }
      else if (k === 3) { const a = 2 + rnd(8), b = 2 + rnd(8), c = 1 + rnd(30); q = c + ' + ' + a + ' × ' + b; ans = c + a * b; }
      else if (k === 4) { const b = 2 + rnd(8), c = 2 + rnd(8); q = (b * c) + ' ÷ ' + b; ans = c; }
      else { const a = 100 + rnd(400), b = 10 + rnd(90); q = a + ' − ' + b; ans = a - b; }
      why = q + ' = ' + ans;
    } else if (t === 1) {
      if (k === 0) { const a = 12 + rnd(88), b = 3 + rnd(8); q = a + ' × ' + b; ans = a * b; }
      else if (k === 1) { const b = 3 + rnd(8), c = 12 + rnd(90), a = b * c; q = a + ' ÷ ' + b; ans = c; }
      else if (k === 2) { const a = 100 + rnd(900), b = 100 + rnd(900); q = a + ' + ' + b; ans = a + b; }
      else if (k === 3) { const a = 200 + rnd(800), b = 100 + rnd(190); q = a + ' − ' + b; ans = a - b; }
      else if (k === 4) { const w = 3 + rnd(6), h = 3 + rnd(6); q = '가로 ' + w + 'cm, 세로 ' + h + 'cm 직사각형의 넓이(cm²)'; ans = w * h; why = w + ' × ' + h + ' = ' + ans; }
      else { const a = 12 + rnd(40), x = 2 + rnd(8); q = '□ × ' + x + ' = ' + (a * x) + ' 일 때 □'; ans = a; why = (a * x) + ' ÷ ' + x + ' = ' + a; }
      if (!why) why = q + ' = ' + ans;
    } else if (t === 2) {
      if (k === 0) { const a = 25 + rnd(70), b = 15 + rnd(60); q = a + ' × ' + b; ans = a * b; }
      else if (k === 1) { const a = 3 + rnd(9), b = 10 + rnd(90); q = a + ' × ' + (b * 10) + ' ÷ 10'; ans = a * b; }
      else if (k === 2) { const p = [5, 10, 15, 20, 25, 30, 40][rnd(7)], base = [60, 80, 120, 200, 240, 400][rnd(6)]; q = base + '의 ' + p + '%'; ans = Math.round(base * p / 100); }
      else if (k === 3) { const a = [0.25, 0.4, 0.75, 1.2, 2.5][rnd(5)], b = [0.4, 0.8, 1.6, 2.4][rnd(4)]; q = a + ' × ' + b; ans = Math.round(a * b * 1000) / 1000; }
      else if (k === 4) { const d = [4, 5, 6, 8, 10][rnd(5)]; q = '반지름 ' + d + 'cm 원의 넓이 ÷ 3.14 (cm²)'; ans = d * d; why = 'r² = ' + d + '² = ' + ans; }
      else { const s = 4 + rnd(12), hh = 2 + rnd(9); q = '가로 ' + s + 'm, 세로 ' + hh + 'm 밭의 넓이(m²)'; ans = s * hh; }
      if (!why) why = q + ' = ' + ans;
    } else if (t === 3) {
      if (k === 0) { const a = 2 + rnd(8), x = 2 + rnd(12), b = 1 + rnd(24); q = '일차방정식 ' + a + 'x + ' + b + ' = ' + (a * x + b) + ' 의 해'; ans = x; why = a + 'x = ' + (a * x) + ' → x = ' + x; }
      else if (k === 1) { const a = 3 + 2 * rnd(5); q = '2x − ' + a + ' = 7 일 때 x'; ans = (7 + a) / 2; why = '2x = ' + (7 + a) + ' → x = ' + ans; }
      else if (k === 2) { const x = 1 + rnd(9), y = 1 + rnd(9); q = 'x + y = ' + (x + y) + ', x − y = ' + (x - y) + ' 일 때 x'; ans = x; why = '두 식을 더하면 2x = ' + (2 * x); }
      else if (k === 3) { const a = -3 - rnd(4); q = '(' + a + ')² + √16'; ans = a * a + 4; why = a + '² = ' + (a * a) + ', + 4 = ' + ans; }
      else if (k === 4) { const a = 2 + rnd(6), x = 2 + rnd(8), b = 1 + rnd(9); q = '함수 f(x) = ' + a + 'x + ' + b + ' 일 때 f(' + x + ')'; ans = a * x + b; why = a + '×' + x + ' + ' + b + ' = ' + ans; }
      else { const p = [10, 20, 25, 40][rnd(4)], base = [80, 120, 200, 400][rnd(4)]; q = base + '의 ' + p + '%'; ans = base * p / 100; }
      if (!why) why = q + ' = ' + ans;
    } else {
      if (k === 0) { const s = 1 + rnd(6), p = 1 + rnd(6); q = 'x² − ' + (s + p) + 'x + ' + (s * p) + ' = 0 의 두 근의 합'; ans = s + p; }
      else if (k === 1) { const s = 1 + rnd(6), p = 1 + rnd(6); q = 'x² − ' + (s + p) + 'x + ' + (s * p) + ' = 0 의 두 근의 곱'; ans = s * p; }
      else if (k === 2) { const deg = [30, 45, 60][rnd(3)]; if (deg === 30) { q = 'sin 30°'; ans = 0.5; } else if (deg === 45) { q = 'cos 45° × √2'; ans = 1; } else { q = 'tan 60° ÷ √3'; ans = 1; } why = '기본 삼각비 값입니다.'; }
      else if (k === 3) { const base = [2, 3, 2, 5][rnd(4)], e = [2, 3, 4, 5][rnd(4)]; q = 'log' + (base === 2 ? '₂' : base === 3 ? '₃' : '₅') + ' ' + Math.pow(base, e); ans = e; }
      else if (k === 4) { const a = 1 + rnd(3), d = 2 + rnd(5); q = '등차수열 ' + a + ', ' + (a + d) + ', ' + (a + 2 * d) + ', … 의 10번째 항'; ans = a + 9 * d; }
      else { const n = 3 + rnd(3); q = n + '명 중 2명을 뽑는 경우의 수'; ans = n * (n - 1) / 2; }
      if (!why) why = q + ' = ' + ans;
    }
    const opts = numOpts(ans, Math.max(3, Math.round(Math.abs(ans) * 0.3)));
    return { k: 'mc', q: q, a: opts.indexOf(ans), opts: opts.map(String), why: why || (q + ' = ' + ans), calc: true };
  }

  function hanjaPool(levelId) {
    const H = window.DATA.hanja.chars;
    if (levelId === 'all') {
      let all = [];
      Object.keys(H).forEach(function (k) { all = all.concat(H[k]); });
      return all;
    }
    return H[levelId] || H.h8;
  }

  /* 한자 14일 기록 — 공용 문제 은행 기록(QB)을 쓰면 게임 3종·학습앱이 함께 본다.
     QB가 없을 때만 예전 게임별 기록으로 돌아간다. */
  function hanjaSeen(c) {
    if (window.QB && QB.seen) return QB.seen('hanja|' + c[0]);
    return !!histGame('hanja')[h32('hanja|' + c[0])];
  }
  function hanjaLast(c) {
    if (window.QB && QB.history && QB.hash) {
      const h = QB.history();
      return Number((h.items || {})[QB.hash('hanja|' + c[0])]) || 0;
    }
    return histGame('hanja')[h32('hanja|' + c[0])] || 0;
  }
  function hanjaMark(c) {
    if (window.QB && QB.mark) { QB.mark('hanja|' + c[0]); return; }
    histMark('hanja', c[0], 'hanja');
  }

  function hanjaItem(levelId, gameId) {
    let pool = hanjaPool(levelId || 'h8');
    /* 14일 중복 방지: 최근에 낸 한자는 건너뛰고, 다 나왔으면 가장 오래 전 것부터 */
    if (pool.length) {
      const fresh = pool.filter(function (c) { return !hanjaSeen(c); });
      if (fresh.length) pool = fresh;
      else {
        let best = pool[0], bestT = hanjaLast(best);
        for (let i = 1; i < pool.length; i++) {
          const t = hanjaLast(pool[i]);
          if (t < bestT) { bestT = t; best = pool[i]; }
        }
        pool = [best];
      }
    }
    const c = pool[rnd(pool.length)];
    hanjaMark(c);
    /* 35차 — 선지 4개(값이 모두 다른 4개) 보장.
       · 후보가 1개로 줄어든 풀(pool=[best])만 쓰면 보기가 1개가 됐다 → 같은 급 전체에서 뽑는다.
       · 음/뜻은 글자마다 겹칠 수 있어(예: 天·川·泉 모두 '천') 값이 중복된 보기가 나왔다
         → 고른 값(음/뜻/한자) 기준으로 서로 다른 값만 3개 채운다.
       · 모자라면 다른 급 한자까지 끌어와 채운다. */
    const mode = rnd(3);
    const fld = mode === 0 ? 1 : (mode === 1 ? 2 : 0);   /* 0=음, 1=뜻, 2=한자(글자) */
    const full = hanjaPool(levelId || 'h8');
    const H = (window.DATA && DATA.hanja && DATA.hanja.chars) || {};
    const mine = String(c[fld]);
    const usedVals = {}; usedVals[mine] = 1;
    const others = [];
    const takeVals = function (arr) {
      shuffle(arr).forEach(function (x) {
        if (others.length >= 3) return;
        const v = String(x[fld]);
        if (usedVals[v]) return;
        usedVals[v] = 1; others.push(x);
      });
    };
    takeVals(full);                       /* 같은 급 한자에서 먼저 */
    if (others.length < 3) {
      let all = [];
      Object.keys(H).forEach(function (k) { all = all.concat(H[k]); });
      takeVals(all);                      /* 모자라면 전체 한자에서 */
    }
    let opts, q, ans, why;
    if (mode === 0) {
      q = '한자 ‘' + c[0] + '’의 음은?';
      opts = shuffle([mine].concat(others.map(x => String(x[1]))));
      ans = opts.indexOf(mine);
      why = c[0] + ' = ' + c[1] + '(' + c[2] + ')';
    } else if (mode === 1) {
      q = '한자 ‘' + c[0] + '’의 뜻은?';
      opts = shuffle([mine].concat(others.map(x => String(x[2]))));
      ans = opts.indexOf(mine);
      why = c[0] + ' = ' + c[1] + '(' + c[2] + ')';
    } else {
      q = '음이 ‘' + c[1] + '’인 한자는?';
      opts = shuffle([mine].concat(others.map(x => String(x[0]))));
      ans = opts.indexOf(mine);
      why = c[0] + ' = ' + c[1] + '(' + c[2] + ')';
    }
    return { k: 'mc', q: q, opts: opts, a: ans, why: why };
  }

  /* ── 14일 문제 이력 — 게임(바이올렛·포코피아·퍼즐)마다 따로 기록 ──
     localStorage 한 칸에 { games: { violet: { <문제해시>: 낸시각 }, ... } } 로 둔다.
     14일이 지난 기록은 읽을 때 지운다. */
  const HIST_KEY = 'pokestudy.quizHistory.v1';
  const HIST_SPAN = 14 * 24 * 60 * 60 * 1000;
  const GAMES = { violet: 1, poko: 1, puzzle: 1 };
  let HIST = null;

  function h32(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  function histSave() { try { localStorage.setItem(HIST_KEY, JSON.stringify(HIST)); } catch (e) { } }
  function histPrune() {
    const now = Date.now();
    let removed = 0;
    Object.keys(HIST.games).forEach(function (gid) {
      const g = HIST.games[gid];
      if (!g || typeof g !== 'object') { delete HIST.games[gid]; removed++; return; }
      Object.keys(g).forEach(function (k) { if (!(now - g[k] < HIST_SPAN)) { delete g[k]; removed++; } });
      if (!Object.keys(g).length) delete HIST.games[gid];
    });
    if (removed) histSave();
  }
  function histLoad() {
    if (HIST) return HIST;
    let o = null;
    try { o = JSON.parse(localStorage.getItem(HIST_KEY) || 'null'); } catch (e) { o = null; }
    if (!o || typeof o !== 'object' || !o.games || typeof o.games !== 'object') o = { v: 1, games: {} };
    HIST = o;
    histPrune();
    return HIST;
  }
  function histGame(gameId) {
    const H = histLoad();
    histMaybePrune();
    let g = H.games[gameId];
    if (!g || typeof g !== 'object') { g = {}; H.games[gameId] = g; }
    return g;
  }
  let lastPrune = 0;
  function histMaybePrune() {
    if (Date.now() - lastPrune < 60000) return;
    lastPrune = Date.now();
    histPrune();
  }
  function histKey(sid, q) { return h32(sid + '|' + q); }
  function histMark(gameId, q, sid) {
    if (!gameId) return;
    const g = histGame(gameId);
    g[histKey(sid, q)] = Date.now();
    histSave();
  }

  const RECENT = {};

  function pick(p, key, gameId, pAll) {
    const sid = key.split(':')[0];
    let used = RECENT[key];
    if (!used) used = RECENT[key] = new Set();
    // 1) 이번 판에서 이미 낸 문제는 뒤로 (어려운 문제만 고른 경우엔 전체 풀로 되돌아간다)
    let base = p;
    let cand = base.filter(function (x) { return !used.has(x.q); });
    if (!cand.length && pAll && pAll.length) {
      base = pAll;
      cand = base.filter(function (x) { return !used.has(x.q); });
    }
    if (!cand.length) { used.clear(); cand = base.slice(); }
    // 2) 같은 게임에서 14일 안에 낸 문제는 뺀다
    if (gameId && cand.length) {
      const hist = histGame(gameId);
      const fresh = cand.filter(function (x) { return !hist[histKey(sid, x.q)]; });
      if (fresh.length) cand = fresh;
      else {
        // 전부 최근에 냈다면 → 가장 오래 전에 낸 문제로 (게임이 멈추지 않게)
        let best = cand[0], bestT = hist[histKey(sid, best.q)] || 0;
        for (let i = 1; i < cand.length; i++) {
          const t = hist[histKey(sid, cand[i].q)] || 0;
          if (t < bestT) { bestT = t; best = cand[i]; }
        }
        cand = [best];
      }
    }
    const it = cand[rnd(cand.length)];
    used.add(it.q);
    if (used.size > 40) used.delete(used.values().next().value);
    if (gameId) histMark(gameId, it.q, sid);
    return it;
  }

  function pools(sid, tier, hard) {
    const out = [];
    if (sid === 'hanja') return null;
    const B = window.DATA.bank[sid];
    if (!B) return out;
    Object.keys(B).forEach(function (mk) {
      const byT = B[mk];
      if (!byT || typeof byT !== 'object') return;
      const arr = byT[String(tier)];
      if (!Array.isArray(arr)) return;
      arr.forEach(function (it) {
        if (['mc', 'bl', 'ox'].indexOf(it.k) < 0) return;
        if (!it.opts || it.opts.length < 2) return;
        out.push(it);
      });
    });
    if (!out.length) return pools(sid, tier, false);
    return out;
  }

  function normalize(it) {
    if (it.k === 'ox') {
      return { k: 'mc', q: it.q, opts: ['O', 'X'], a: it.a ? 0 : 1, why: it.why };
    }
    return JSON.parse(JSON.stringify(it));
  }

  /* ── 고른 학년 고정 ──
     초1~고3은 그 학년 문제 은행만 쓴다(난이도로 학년이 바뀌지 않는다).
     나이대(a0~a4)는 대표 학년으로, 통합(mix)은 이번 실행에서 고른 한 학년의
     기본·도전·심화를 섞는다. */
  const GRADE_REPS = ['e1', 'e3', 'e5', 'm1', 'h1'];
  let MIX_GID = '';
  function levelOf() { return (window.STORE && STORE.level) ? STORE.level() : null; }
  function curGradeId(fallbackTier) {
    const lvl = levelOf();
    const id = (lvl && lvl.id) ? String(lvl.id) : '';
    if (/^[emh][1-6]$/.test(id)) return id;
    if (/^a[0-4]$/.test(id)) return GRADE_REPS[Number(id.charAt(1))] || 'e1';
    if (id === 'mix') {
      if (!MIX_GID) MIX_GID = GRADE_REPS[rnd(GRADE_REPS.length)];
      return MIX_GID;
    }
    const t = (fallbackTier == null ? 1 : fallbackTier);
    return GRADE_REPS[Math.max(0, Math.min(4, t))] || 'e4';
  }
  /* 과목 id → 은행 과목(역사는 사회 은행의 '역사' 단원) */
  function bankSubject(sid) { return (sid === 'hist' || sid === 'soc') ? 'soc' : sid; }
  function bankUnits(sid) { return sid === 'hist' ? ['역사'] : null; }

  /* 게임을 열면 고른 과목(묶음)의 문제 은행을 미리 받아 둔다(있으면 곧바로 사용) */
  setTimeout(function () {
    try {
      if (!window.QUIZ || !window.STORE) return;
      const sid = (STORE.state && STORE.state.lastSubject) || 'core3';
      if (QUIZ.ensureFor) QUIZ.ensureFor(sid);
    } catch (e) { }
  }, 800);

  const QUIZ = {
    ATTACK: ATTACK,
    calc: calc,
    hanjaItem: hanjaItem,
    attackType: function (sid) { return ATTACK[sid] || '노말'; },

    /* ── 문제 은행 준비 도우미 ──
       게임이 시작될 때 그 과목(묶음)의 그 학년 문제 은행을 먼저 받아 두고,
       아직이면 기다렸다가 첫 문제를 낸다(다른 학년 문제가 섞이지 않게). */
    banksFor: function (sid) {
      const GRP = (window.STORE && STORE.groupSubs) ? STORE.groupSubs(sid) : null;
      const members = sid === 'mix' ? REAL : (GRP || [sid]);
      const out = [];
      const gid = curGradeId(null);
      members.forEach(function (m) {
        if (m === 'hanja') return;
        if (!ATTACK[m] || m === 'hanja') return;
        const bs = bankSubject(m), units = bankUnits(m);
        const dup = out.some(function (x) { return x.gid === gid && x.bs === bs && String(x.units) === String(units); });
        if (!dup) out.push({ gid: gid, bs: bs, units: units });
      });
      return out;
    },
    readyFor: function (sid) {
      if (!window.QB) return true;
      const need = QUIZ.banksFor(sid);
      if (!need.length) return true;
      return need.every(function (n) { return QB.ready(n.gid, n.bs, n.units); });
    },
    ensureFor: function (sid) {
      if (!window.QB) return Promise.resolve([]);
      const need = QUIZ.banksFor(sid);
      return Promise.all(need.map(function (n) { return QB.ensure(n.gid, n.bs, n.units); })).catch(function () { return null; });
    },
    nextAsync: function (sid, opt, gameArg) {
      if (!window.QB || QUIZ.readyFor(sid)) return Promise.resolve(QUIZ.next(sid, opt, gameArg));
      return QUIZ.ensureFor(sid).then(function () { return QUIZ.next(sid, opt, gameArg); });
    },
    manyAsync: function (sid, n, opt) {
      if (!window.QB || QUIZ.readyFor(sid)) return Promise.resolve(QUIZ.many(sid, n, opt));
      return QUIZ.ensureFor(sid).then(function () { return QUIZ.many(sid, n, opt); });
    },

    /* sid, {tier, hard, hanjaLevel} */
    next: function (sid, opt, gameArg) {
      // 예전 호출(QIX.next('kor','quiz'))도 깨지지 않게 문자열 인자를 받아 준다
      if (typeof opt === 'string') opt = { gameId: opt };
      opt = opt || {};
      const gameId = GAMES[opt.gameId] ? opt.gameId : (typeof gameArg === 'string' && GAMES[gameArg] ? gameArg : null);
      const GRP = (window.STORE && STORE.groupSubs) ? STORE.groupSubs(sid) : null;
      if (sid === 'mix' || GRP) {
        const members = sid === 'mix' ? REAL : GRP;
        const real = members[rnd(members.length)];
        const it = QUIZ.next(real, Object.assign({}, opt, { hanjaLevel: opt.hanjaLevel || 'all' }));
        it.subject = real;
        it.subjectName = SNAME[real];
        it.atk = ATTACK[real];
        it.group = sid === 'mix' ? 'mix' : sid;
        return it;
      }
      /* 난이도: 고른 단계 집합(기본·도전·심화 중 1~3개)에서 한 단계를 뽑는다.
         - 단계(tier)는 그 단계의 문제 범위, 값(lv)은 공용 문제 은행의 문항 난이도로 쓴다. */
      const OFF = (window.STORE && STORE.DIFF_OFFSET) || { basic: 0, challenge: 1, deep: 2 };
      const OKD = ['basic', 'challenge', 'deep'];
      let dsel = (Array.isArray(opt.diffs) && opt.diffs.length) ? opt.diffs.slice() : null;
      if (!dsel && window.STORE && STORE.diffs) dsel = STORE.diffs();
      dsel = (dsel || []).filter(function (d, i, a) { return OKD.indexOf(d) >= 0 && a.indexOf(d) === i; });
      if (!dsel.length) dsel = ['basic'];
      const di = rnd(dsel.length);
      const dkey = dsel[di];
      const baseTier = (opt.tier != null) ? opt.tier : ((window.STORE && STORE.tier) ? STORE.tier() : null);
      let tier;
      if (baseTier != null && baseTier !== undefined) {
        tier = Math.max(0, Math.min(4, baseTier + (OFF[dkey] || 0)));
      } else {
        const ts0 = (Array.isArray(opt.tiers) && opt.tiers.length) ? opt.tiers
          : ((window.STORE && STORE.playTiers) ? STORE.playTiers() : null);
        tier = (ts0 && ts0.length) ? ts0[Math.min(di, ts0.length - 1)] : 1;
      }
      const hard = !!opt.hard || dkey !== 'basic';
      const tierForGrade = (baseTier != null && baseTier !== undefined) ? baseTier : tier;
      const gid = curGradeId(tierForGrade);
      const bankLevel = { basic: 'basic', challenge: 'normal', deep: 'advanced' }[dkey] || '';
      /* 공용 문제 은행 — 고른 학년·과목 문항만, 학습앱과 같은 14일 기록을 쓴다 */
      if (sid !== 'hanja' && window.QB) {
        try {
          const bs = bankSubject(sid);
          const units = bankUnits(sid);
          /* 역사는 사회 은행의 '역사' 단원만, 사회는 사회 은행 전체 */
          const qopt = { level: bankLevel };
          if (units) { qopt.units = units; qopt.unitStrict = true; }   /* 27차 — 역사는 역사 단원만 */
          if (QB.ready(gid, bs, units)) {
            const arr = QB.takeGame(gid, bs, 1, qopt);
            /* 보기 검사 — 보기가 모자라거나 같은 보기가 두 번, 정답 번호가 어긋난 문항은 쓰지 않는다 */
            const it0 = arr && arr.length ? arr[0] : null;
            const sane = it0 && Array.isArray(it0.opts) && it0.opts.length >= 2 &&
              it0.a >= 0 && it0.a < it0.opts.length &&
              new Set(it0.opts.map(String)).size === it0.opts.length;
            if (sane) { it0.tier = tier; it0.subject = sid; it0.grade = gid; it0.bank = true; return it0; }
          } else {
            QB.ensure(gid, bs, units);
          }
        } catch (eBank) { }
      }
      if (sid === 'hanja') return hanjaItem(opt.hanjaLevel, gameId);
      if (sid === 'math' && (opt.calc || Math.random() < 0.55)) { const c = calc(tier, rnd(30)); c.tier = tier; return c; }
      /* 사회는 내장 문제가 따로 없다 — 은행을 못 불러왔을 때는 역사 문제로 대신한다(멈추지 않게) */
      let p = pools(sid === 'soc' ? 'hist' : sid, tier, hard);
      if (!p || !p.length) return calc(tier, rnd(30));
      const hardOnes = p.filter(x => x.lv === 2);
      if (dkey === 'deep' && hardOnes.length >= 1) p = hardOnes;
      else if (dkey === 'basic' && hardOnes.length && p.length - hardOnes.length >= 4) p = p.filter(x => x.lv !== 2);
      else if (dkey === 'challenge' && hardOnes.length && Math.random() < 0.5) p = hardOnes;
      else if (hard && hardOnes.length >= 2) p = hardOnes;
      const it = normalize(pick(p, sid + ':' + tier + ':' + (hard ? 'h' : 'n'), gameId, pools(sid, tier, false)));
      /* 35차 — 보기가 2개 미만이거나 정답 번호가 어긋난 문항은 내보내지 않는다(연산 문제로 대신) */
      if (!it || !Array.isArray(it.opts) || it.opts.length < 2 || !(it.a >= 0 && it.a < it.opts.length)) {
        const c2 = calc(tier, rnd(30)); c2.tier = tier; return c2;
      }
      it.tier = tier;
      return it;
    },


    /* 문제에 붙은 도표(figTable)·SVG 그림(fig)을 게임 화면에 그린다. */
    figSvg: function (f) {
      if (!f || !f.t) return '';
      var W = 280, H = 160, pad = 28, i, n, maxv = 1, svg = '';
      var vals = f.v || [], labs = f.l || [];
      vals.forEach(function (v) { if (Number(v) > maxv) maxv = Number(v); });
      var esc2 = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
      var open = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 160" width="280" height="160" role="img" style="max-width:100%;height:auto">';
      var axis = '<line x1="' + pad + '" y1="' + (H - pad) + '" x2="' + (W - 8) + '" y2="' + (H - pad) + '" stroke="#9aa7b8"/><line x1="' + pad + '" y1="10" x2="' + pad + '" y2="' + (H - pad) + '" stroke="#9aa7b8"/>';
      if (f.t === 'bar') {
        n = vals.length; if (!n) return '';
        var bw = (W - pad - 12) / n, bh = H - pad - 28;
        svg = open + axis;
        for (i = 0; i < n; i++) {
          var v = Number(vals[i]) || 0, h = bh * v / maxv, x = pad + i * bw + bw * 0.16, y = H - pad - h;
          svg += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + (bw * 0.68).toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) + '" rx="3" fill="#7c9cf5"/>';
          svg += '<text x="' + (x + bw * 0.34).toFixed(1) + '" y="' + (y - 3).toFixed(1) + '" font-size="9" text-anchor="middle" fill="#44506a">' + esc2(vals[i]) + '</text>';
          if (labs[i] != null) svg += '<text x="' + (x + bw * 0.34).toFixed(1) + '" y="' + (H - pad + 13) + '" font-size="9" text-anchor="middle" fill="#5d6b82">' + esc2(labs[i]) + '</text>';
        }
        return svg + '</svg>';
      }
      if (f.t === 'line') {
        n = vals.length; if (n < 2) return '';
        var step = (W - pad - 16) / (n - 1), bh2 = H - pad - 28, pts = [];
        for (i = 0; i < n; i++) pts.push((pad + i * step).toFixed(1) + ',' + (H - pad - (bh2 * (Number(vals[i]) || 0) / maxv)).toFixed(1));
        svg = open + axis + '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#6c8cf0" stroke-width="2.2"/>';
        for (i = 0; i < n; i++) {
          var x2 = pad + i * step, y2 = H - pad - (bh2 * (Number(vals[i]) || 0) / maxv);
          svg += '<circle cx="' + x2.toFixed(1) + '" cy="' + y2.toFixed(1) + '" r="3" fill="#6c8cf0"/>';
          if (labs[i] != null) svg += '<text x="' + x2.toFixed(1) + '" y="' + (H - pad + 13) + '" font-size="9" text-anchor="middle" fill="#5d6b82">' + esc2(labs[i]) + '</text>';
        }
        return svg + '</svg>';
      }
      if (f.t === 'shape') {
        var sh = f.s || 'rect'; svg = open;
        if (sh === 'circle') {
          var r = Number(f.w) || 10, rr = Math.min(52, 20 + r * 1.2);
          svg += '<circle cx="140" cy="78" r="' + rr.toFixed(1) + '" fill="#e8eefc" stroke="#6c8cf0" stroke-width="2"/>';
          svg += '<line x1="140" y1="78" x2="' + (140 + rr).toFixed(1) + '" y2="78" stroke="#44506a" stroke-dasharray="4 3"/>';
          svg += '<text x="140" y="74" font-size="10" text-anchor="middle" fill="#44506a">r=' + esc2(f.w) + '</text>';
        } else if (sh === 'tri') {
          svg += '<polygon points="60,124 224,124 140,34" fill="#e8eefc" stroke="#6c8cf0" stroke-width="2"/>';
          if (f.w != null) svg += '<text x="142" y="140" font-size="10" text-anchor="middle" fill="#44506a">' + esc2(f.w) + (f.h != null ? ' cm' : '') + '</text>';
          if (f.h != null) svg += '<text x="148" y="82" font-size="10" fill="#44506a">h=' + esc2(f.h) + '</text>';
          svg += '<path d="M140 34 L140 124" stroke="#9aa7b8" stroke-dasharray="3 3"/>';
        } else if (sh === 'box') {
          svg += '<polygon points="70,62 190,62 214,42 94,42" fill="#dbe6fb" stroke="#6c8cf0"/><polygon points="70,62 70,122 190,122 190,62" fill="#eef3fd" stroke="#6c8cf0"/><polygon points="190,62 214,42 214,102 190,122" fill="#d3e0fa" stroke="#6c8cf0"/>';
          if (f.w != null) svg += '<text x="130" y="138" font-size="10" text-anchor="middle" fill="#44506a">' + esc2(f.w) + '</text>';
          if (f.h != null) svg += '<text x="52" y="96" font-size="10" fill="#44506a">' + esc2(f.h) + '</text>';
          if (f.d != null) svg += '<text x="218" y="88" font-size="10" fill="#44506a">' + esc2(f.d) + '</text>';
        } else {
          svg += '<rect x="62" y="48" width="150" height="72" rx="4" fill="#eef3fd" stroke="#6c8cf0" stroke-width="2"/>';
          if (f.w != null) svg += '<text x="137" y="136" font-size="10" text-anchor="middle" fill="#44506a">가로 ' + esc2(f.w) + ' cm</text>';
          if (f.h != null) svg += '<text x="38" y="88" font-size="10" fill="#44506a">세로 ' + esc2(f.h) + '</text>';
        }
        return svg + '</svg>';
      }
      if (f.t === 'numberline') {
        var a = Number(f.a || 0), b = Number(f.b || 10), at = Number(f.x || 5);
        svg = open + '<line x1="24" y1="80" x2="256" y2="80" stroke="#44506a" stroke-width="2"/>';
        for (i = 0; i <= 10; i++) {
          var xx = 24 + 232 * i / 10;
          svg += '<line x1="' + xx.toFixed(1) + '" y1="74" x2="' + xx.toFixed(1) + '" y2="86" stroke="#44506a"/>';
          svg += '<text x="' + xx.toFixed(1) + '" y="102" font-size="9" text-anchor="middle" fill="#5d6b82">' + esc2(Math.round(a + (b - a) * i / 10)) + '</text>';
        }
        var px = 24 + 232 * (at - a) / Math.max(1, (b - a));
        return svg + '<circle cx="' + px.toFixed(1) + '" cy="80" r="4.5" fill="#e46a5a"/></svg>';
      }
      if (f.t === 'clock') {
        var hh = Number(f.h || 3) % 12, mm = Number(f.m || 0);
        var ha = (hh + mm / 60) * 30 * Math.PI / 180, ma = mm * 6 * Math.PI / 180;
        svg = open + '<circle cx="140" cy="80" r="56" fill="#fbfdff" stroke="#44506a" stroke-width="2"/>';
        for (i = 0; i < 12; i++) {
          var ang = i * 30 * Math.PI / 180;
          svg += '<line x1="' + (140 + 48 * Math.sin(ang)).toFixed(1) + '" y1="' + (80 - 48 * Math.cos(ang)).toFixed(1) + '" x2="' + (140 + 54 * Math.sin(ang)).toFixed(1) + '" y2="' + (80 - 54 * Math.cos(ang)).toFixed(1) + '" stroke="#9aa7b8"/>';
        }
        svg += '<line x1="140" y1="80" x2="' + (140 + 30 * Math.sin(ha)).toFixed(1) + '" y2="' + (80 - 30 * Math.cos(ha)).toFixed(1) + '" stroke="#44506a" stroke-width="4" stroke-linecap="round"/>';
        svg += '<line x1="140" y1="80" x2="' + (140 + 46 * Math.sin(ma)).toFixed(1) + '" y2="' + (80 - 46 * Math.cos(ma)).toFixed(1) + '" stroke="#6c8cf0" stroke-width="2.4" stroke-linecap="round"/>';
        return svg + '</svg>';
      }
      if (f.t === 'fraction') {
        var den = Math.max(1, Number(f.d || 4)), num = Math.min(den, Number(f.n || 1)), cw = 200 / den;
        svg = open;
        for (i = 0; i < den; i++) svg += '<rect x="' + (40 + i * cw).toFixed(1) + '" y="52" width="' + cw.toFixed(1) + '" height="58" fill="' + (i < num ? '#7c9cf5' : '#f4f7fd') + '" stroke="#6c8cf0"/>';
        return svg + '<text x="140" y="132" font-size="11" text-anchor="middle" fill="#44506a">' + num + '/' + den + '</text></svg>';
      }
      if (f.t === 'grid') {
        svg = open;
        for (i = 0; i <= 8; i++) {
          svg += '<line x1="' + (24 + i * 28) + '" y1="16" x2="' + (24 + i * 28) + '" y2="140" stroke="#dbe3ee"/>';
          svg += '<line x1="24" y1="' + (16 + i * 15.5) + '" x2="248" y2="' + (16 + i * 15.5) + '" stroke="#dbe3ee"/>';
        }
        if (f.x != null && f.y != null) {
          var gx = 24 + Number(f.x) * 28, gy = 140 - Number(f.y) * 15.5;
          svg += '<circle cx="' + gx + '" cy="' + gy + '" r="5" fill="#e46a5a"/>';
          svg += '<text x="' + (gx + 7) + '" y="' + (gy - 5) + '" font-size="10" fill="#44506a">(' + esc2(f.x) + ', ' + esc2(f.y) + ')</text>';
        }
        return svg + '</svg>';
      }
      return '';
    },
    figHtml: function (q) {
      var esc2 = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
      if (q.figTable) {
        var t = q.figTable;
        return '<div class="qz-fig qz-fig-table"><div class="qz-fig-label">[자료]</div><table><caption>' + esc2(t.cap || '자료') + '</caption><tbody>' +
          (t.r || []).map(function (r) { return '<tr><th>' + esc2(r[0]) + '</th><td>' + esc2(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      }
      if (q.fig) {
        var svg = this.figSvg(q.fig);
        if (svg) return '<div class="qz-fig"><div class="qz-fig-label">[자료]</div>' + svg + '<div class="qz-fig-cap">' + esc2(q.fig.cap || '') + '</div></div>';
      }
      return '';
    },

    /* 문제를 화면에 띄우고 cb(맞혔는지) 를 부른다 — 바이올렛 배틀·맞춤 의상이 쓴다 */
    ask: function (q, cb, title) {
      if (!q || !q.opts || !q.opts.length) { try { cb(true); } catch (e) { } return; }
      const prev = document.getElementById('qz-wrap');
      if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
      const root = document.getElementById('modal-root') || document.body;
      const wrap = document.createElement('div');
      wrap.id = 'qz-wrap'; wrap.className = 'qz-wrap';
      const esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
      /* 35차 — 문제·[자료]·도표는 .qz-scroll 안에서만 스크롤하고,
         선지(.qz-opts)는 카드 아래에 고정해 4개가 언제나 한눈에 보이게 한다.
         (예전에는 카드가 화면보다 커지면 선지가 화면 밖으로 잘려 1~3개만 보였다) */
      wrap.innerHTML = '<div class="qz-card">' +
        '<div class="qz-top"><b>' + esc(title || '문제') + '</b><span>맞히면 위력 2배! 틀려도 계속!</span></div>' +
        '<div class="qz-scroll"><div class="qz-q">' + esc(q.q) + '</div>' + QUIZ.figHtml(q) + '</div>' +
        '<div class="qz-opts"></div><div class="qz-fb"></div></div>';
      root.appendChild(wrap);
      const opts = wrap.querySelector('.qz-opts');
      const fb = wrap.querySelector('.qz-fb');
      let done = false;
      q.opts.forEach(function (o, i) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'qz-opt'; b.textContent = o;
        b.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          if (done) return; done = true;
          const right = i === q.a;
          b.classList.add(right ? 'right' : 'wrong');
          if (!right) { const rb = opts.children[q.a]; if (rb) rb.classList.add('right'); }
          fb.innerHTML = (right ? '⭕ 정답! 위력 2배!' : '❌ 아쉬워요.') + (q.why ? '<small>' + esc(q.why) + '</small>' : '');
          fb.classList.add('on');
          setTimeout(function () {
            if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
            try { cb(right); } catch (err) { console.warn('quiz cb', err); }
          }, right ? 700 : 1500);
        });
        opts.appendChild(b);
      });
    },

    many: function (sid, n, opt) {
      const out = [];
      const seen = {};
      let guard = 0;
      while (out.length < n && guard++ < n * 12) {
        const it = QUIZ.next(sid, opt);
        if (!it || !it.opts) continue;
        if (seen[it.q]) continue;   // 한 판 안에서는 같은 문제를 한 번만
        seen[it.q] = 1;
        out.push(it);
      }
      // 문제 풀이 다 쓴 뒤에는 어쩔 수 없이 다시 채워 넣는다(게임이 멈추지 않게)
      let guard2 = 0;
      while (out.length < n && guard2++ < n * 4) {
        const it = QUIZ.next(sid, opt);
        if (it && it.opts) out.push(it);
      }
      return out;
    },

    /* 14일 이력 조회·초기화 (검증·디버그용) */
    history: {
      span: HIST_SPAN,
      key: HIST_KEY,
      games: GAMES,
      get: function (gameId) {
        const H = histLoad();
        histPrune();
        if (gameId) { const g = H.games[gameId] || {}; return { count: Object.keys(g).length, items: Object.assign({}, g) }; }
        const out = {};
        Object.keys(H.games).forEach(function (gid) { out[gid] = Object.keys(H.games[gid]).length; });
        return out;
      },
      clear: function (gameId) {
        const H = histLoad();
        if (gameId) delete H.games[gameId]; else H.games = {};
        histSave();
      }
    }
  };
  window.QUIZ = QUIZ;
})();
