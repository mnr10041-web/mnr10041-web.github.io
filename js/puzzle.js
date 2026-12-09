/* 🧩 뿌요&테트리스 2S — 네온 아케이드
   · 《뿌요뿌요 테트리스 2S》 설정: 링고·아르르·아미티·티·에스·마르·스퀘어스,
     20층 스토리(스즈란 중학교→프림프 타운→테트 호 함교→차원 융합 공간),
     VS·스왑·스킬 배틀·파티 4가지 룰, 층별 만담 컷신과 배경
   · AI 트레이너 배틀(실시간 상대 보드) / 1인 기록 갱신 모드 + 난이도 3단계
   · 색깔별 고정 포켓몬 얼굴 뿌요(표정: 평온·두근두근·신남·당황)
   · 문제 정답 → 스킬 컷인·피버, 연쇄/줄 지우기 → 상대에게 방해 블록 */
(function () {
  'use strict';
  const S = window.STORE, UI = window.UI, P = window.POKE, Q = window.QUIZ;
  const rnd = function (n) { return Math.floor(Math.random() * n); };
  const esc = UI.esc;
  const $ = function (s) { return document.querySelector(s); };

  const COLS = 6, ROWS = 12;
  // 색깔별 고정 포켓몬 — 뿌요 5색 + 테트리스 전용 2색(하늘·주황)
  const COLORS = ['#FF5F6D', '#4EA8FF', '#4FD97D', '#FFC93C', '#B477FF', '#5FD8F0', '#FF9A3C'];
  const DARK = ['#B32C3C', '#2266C4', '#1E9B4D', '#C08A00', '#7A3FD6', '#2E9CB8', '#C06418'];
  const GARBAGE = '#6E7488';
  // box = 얼굴만 잘라 쓰는 영역(0~1). svg:1 은 art.js 벡터 그림(정면 얼굴이 가운데)
  // fx,fy = 얼굴(두 눈) 가운데 좌표, zoom = 얼굴을 얼마나 당겨 그릴지 (이미지 대비 정사각 비율)
  const FACE = [
    { id: 'magikarp', name: '잉어킹', fx: .50, fy: .40, zoom: .52 },
    { id: 'squirtle', name: '꼬부기', fx: .30, fy: .30, zoom: .46 },
    { id: 'naoha', name: '나오하', fx: .48, fy: .30, zoom: .46 },
    { id: 'psyduck', name: '고라파덕', fx: .50, fy: .34, zoom: .50 },
    { id: 'gastly', name: '고오스', fx: .52, fy: .34, zoom: .60 },
    { id: 'lapras', name: '라프라스', fx: .35, fy: .18, zoom: .34 },
    { id: 'growlithe', name: '가디', fx: .50, fy: .30, zoom: .46 }
  ];
  const GARBAGE_FACE = { id: 'geodude', name: '꼬마돌', fx: .50, fy: .30, zoom: .46 };
  const FSRC = {}, IMGS = {};
  const SHAPES = {
    I: { c: 1, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
    O: { c: 3, cells: [[1, 0], [2, 0], [1, 1], [2, 1]] },
    T: { c: 4, cells: [[0, 1], [1, 1], [2, 1], [1, 0]] },
    S: { c: 2, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
    Z: { c: 0, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
    J: { c: 1, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
    L: { c: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] }
  };
  const SHAPE_KEYS = Object.keys(SHAPES);
  const T2 = window.PT2S || null;
  const CHARA = (T2 && T2.CHARS) || [];
  const RULES = (T2 && T2.RULES) || [{ id: 'vs', name: 'VS', full: 'VS 대전', desc: '방해 블록을 주고받아요' }];
  function charaOf(id) { return (T2 && T2.byId(id)) || CHARA[0] || { id: 'ringo', name: '링고', cutins: ['사인!'], skills: [] }; }
  function picOf(id) { return (T2 && T2.pic(id)) || ''; }
  /* 만담 컷신은 전신 일러스트를 쓴다 */
  function picFullOf(id) { return (T2 && T2.picFull ? T2.picFull(id) : picOf(id)) || ''; }
  function bgOf(tier) { return (T2 && T2.bg(tier)) || ''; }
  function tierOf(floor) { return (T2 && T2.tierOf(floor)) || { id: 'school', name: '스즈란 중학교', tone: '#FFC98A', ink: '#5A3A20' }; }
  const SKILL_NAME = { naoha: '매지컬리프', twater: '불꽃세례', kuwass: '물대포' };
  /* 보드 캔버스 해상도 — 기기(고해상도 폰·태블릿·PC·저사양)에 맞춰 2배까지 쓰되
     약한 기기에서는 낮춰 프레임을 지킨다. 퍼즐은 2D라 3D보다 조금 더 선명하게 간다. */
  let BOARD_DPR = 0;
  function boardDpr() {
    if (BOARD_DPR) return BOARD_DPR;
    const dpr = window.devicePixelRatio || 1;
    let cap = 2;
    try {
      const prof = (window.E3D && E3D.deviceProfile) ? E3D.deviceProfile() : null;
      if (prof) {
        if (prof.cls === 'low') cap = 1;
        else if (prof.cls === 'phone-hi') cap = 1.75;
        else if (prof.cls === 'tablet' || prof.cls === 'pc') cap = 2;
        else cap = 1.5;
      }
    } catch (e) { }
    BOARD_DPR = Math.max(1, Math.min(cap, dpr));
    return BOARD_DPR;
  }
  const REC_KEY = 'pokestudy.pzbest.v1';
  const PREF_KEY = 'pokestudy.pzpref.v1';
  /* '저장하고 나가기'로 남긴 판 — 다시 뿌요&테트리스를 열면 이어할 수 있다 */
  const RESUME_KEY = 'pokestudy.pzresume.v1';
  function readResume() {
    try {
      const o = JSON.parse(localStorage.getItem(RESUME_KEY) || 'null');
      if (!o || !o.st || !o.at) return null;
      if (Date.now() - o.at > 7 * 24 * 3600 * 1000) { localStorage.removeItem(RESUME_KEY); return null; }
      return o;
    } catch (e) { return null; }
  }
  function writeResume(snap) {
    try { if (snap) localStorage.setItem(RESUME_KEY, JSON.stringify(snap)); else localStorage.removeItem(RESUME_KEY); } catch (e) { }
  }
  function openPuzzleSettings() {
    const d = document.createElement('div');
    d.className = 'p3-dialog pz-dialog'; d.id = 'pz-settings';
    const SND = window.SND;
    d.innerHTML = '<div class="dlg-card"><h3>⚙️ 설정</h3>' +
      '<div class="dlg-body">퍼즐 진행을 저장하거나 처음 상태로 되돌릴 수 있어요.</div>' +
      /* 24차 — 뿌요&테트리스 설정: 배경음(BGM)·효과음(SFX) 따로 */
      '<div class="dlg-body" style="margin-top:10px"><b>🔊 소리 (뿌요&amp;테트리스)</b></div>' +
      '<div class="dlg-acts">' +
      '<button id="pzBgmBtn">🎵 배경음 ' + (SND.gameOn('pz', 'bgm') ? '🔊 켜짐' : '🔇 꺼짐') + '</button>' +
      '<button id="pzSfxBtn">🔔 효과음 ' + (SND.gameOn('pz', 'sfx') ? '🔊 켜짐' : '🔇 꺼짐') + '</button>' +
      '</div>' +
      '<div class="dlg-acts">' +
      '<button id="pzExitBtn">💾 저장하고 나가기</button>' +
      '<button id="pzSaveBtn">🗒️ 저장</button>' +
      '<button id="pzResetBtn">🔄 초기화</button>' +
      '<button id="pzCloseBtn">닫기</button>' +
      '</div></div>';
    document.body.appendChild(d);
    d.querySelector('#pzCloseBtn').addEventListener('click', function () { d.remove(); });
    ['bgm', 'sfx'].forEach(function (key) {
      const b = d.querySelector('#pz' + (key === 'bgm' ? 'Bgm' : 'Sfx') + 'Btn');
      if (!b) return;
      b.addEventListener('click', function () {
        const v = SND.setGameSound('pz', key, !SND.gameOn('pz', key));
        b.textContent = (key === 'bgm' ? '🎵 배경음 ' : '🔔 효과음 ') + (v ? '🔊 켜짐' : '🔇 꺼짐');
        if (window.UI && UI.toast) UI.toast((key === 'bgm' ? '🎵 배경음' : '🔔 효과음') + (v ? ' 켬' : ' 끔'));
      });
    });
    d.querySelector('#pzExitBtn').addEventListener('click', function () {
      window.PUZZLE.saveNow(); d.remove();
      if (window.UI) UI.toast('💾 저장했어요 — 게임 선택 화면으로 돌아갑니다');
      /* 저장하고 나가기: 진행을 저장한 뒤 3가지 게임 선택 화면으로 (하위 '나가기'는 게임 메인) */
      setTimeout(function () {
        if (window.NAV && NAV.home) NAV.home();
        else window.PUZZLE.quit();
      }, 200);
    });
    d.querySelector('#pzSaveBtn').addEventListener('click', function () { window.PUZZLE.saveNow(); d.remove(); });
    d.querySelector('#pzResetBtn').addEventListener('click', function () {
      window.PUZZLE.resetAll(); d.remove();
    });
  }
  const DIFFS = [
    /* 낙하 간격(ms) — 아래 학습문제를 읽고 풀 수 있도록 예전보다 30~40% 느리게 잡았다 */
    /* 26차 — 전체 난이도를 한 단계씩 완만하게: 예전 '쉬움'=지금 '보통',
       새 '쉬움'은 더 느리게, '어려움'은 예전 '보통' 속도로 내렸다. */
    { id: 0, name: '쉬움', drop: 1750, ai: 2100, garbage: 1, desc: '아주 느린 낙하 · AI 실수 많음' },
    { id: 1, name: '보통', drop: 1250, ai: 1500, garbage: 2, desc: '느긋한 낙하 · AI 견제' },
    { id: 2, name: '어려움', drop: 900, ai: 1000, garbage: 3, desc: '기본 속도 · AI 맹공' }
  ];
  /* 플레이 종류 — 뿌요뿌요만 / 테트리스만 / 섞어서 */
  const KINDS = [
    { id: 'puyo', name: '🔴 뿌요뿌요', desc: '같은 색 4개를 붙여 터뜨려요' },
    { id: 'tetro', name: '🟦 테트리스', desc: '한 줄을 가득 채워 지워요' },
    { id: 'mix', name: '🔀 믹스', desc: '뿌요와 테트로미노가 번갈아 나와요' }
  ];
  /* 20층 토너먼트 — 《2S》 스토리(4개 세계 · 층별 룰과 만담)를 그대로 쓴다 */
  const STORY = (T2 && T2.STORY) || [];
  const STORY_KEY = 'pokestudy.pzstory.v2';
  const STORY_KEY_OLD = 'pokestudy.pzstory.v1';
  function readStory() {
    try {
      const raw = localStorage.getItem(STORY_KEY);
      if (raw) return Object.assign({ round: 0, cleared: false, beaten: [] }, JSON.parse(raw));
      /* 예전 포켓몬 트레이너 대진표 진행도를 20층 스토리로 이어받는다 */
      const old = JSON.parse(localStorage.getItem(STORY_KEY_OLD) || 'null');
      if (old && typeof old.round === 'number') {
        const out = { round: Math.max(0, Math.min(STORY.length, old.round)), cleared: !!old.cleared, beaten: [] };
        for (let i = 0; i < out.round && i < STORY.length; i++) out.beaten.push(STORY[i].opp);
        return out;
      }
      return { round: 0, cleared: false, beaten: [] };
    } catch (e) { return { round: 0, cleared: false, beaten: [] }; }
  }
  function writeStory(o) { try { localStorage.setItem(STORY_KEY, JSON.stringify(o)); } catch (e) { } }
  function charName(id) { return (window.CHARS && window.CHARS.name(id)) || id; }
  function charArt(id) { return (window.CHARS && window.CHARS.art(id)) || ''; }

  function readBest() {
    try {
      const o = JSON.parse(localStorage.getItem(REC_KEY) || '{}');
      return { score: o.score || 0, chain: o.chain || 0, wins: o.wins || 0, games: o.games || 0, aiWins: o.aiWins || 0 };
    } catch (e) { return { score: 0, chain: 0, wins: 0, games: 0, aiWins: 0 }; }
  }
  function writeBest(o) { try { localStorage.setItem(REC_KEY, JSON.stringify(o)); } catch (e) {} }
  function readPref() {
    try { return JSON.parse(localStorage.getItem(PREF_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function writePref(o) { try { localStorage.setItem(PREF_KEY, JSON.stringify(o)); } catch (e) {} }

  function cellColor(v) {
    if (v < 0) return null;
    if (v === 5) return GARBAGE;
    if (v >= 20) return COLORS[(v - 20) % COLORS.length];
    return COLORS[v % COLORS.length];
  }

  const PUZ = {
    st: null,
    timer: null,
    aiTimer: null,
    cutT: null,
    sid: null,
    setup: { mode: 'ai', diff: 1, opp: null },

    /* ══════════════════════════════════════════════════════
       시작 · 설정 화면
       ══════════════════════════════════════════════════════ */
    start: function (sid) {
      if (!S.gateUnlocked()) { UI.showGate(); return; }   // 입장 코드 게이트
      if (S.timeUp()) { UI.showLocked(); return; }
      this._bankTried = false;
      this.sid = sid;
      const pref = readPref();
      this.setup = {
        mode: pref.mode === 'solo' ? 'solo' : pref.mode === 'story' ? 'story' : 'ai',
        diff: typeof pref.diff === 'number' ? pref.diff : 1,
        opp: pref.opp || null,
        kind: ['puyo', 'tetro', 'mix'].indexOf(pref.kind) >= 0 ? pref.kind : 'mix',
        rule: RULES.map(function (r) { return r.id; }).indexOf(pref.rule) >= 0 ? pref.rule : 'vs',
        chara: CHARA.map(function (c) { return c.id; }).indexOf(pref.chara) >= 0 ? pref.chara : 'ringo',
        storyRound: typeof pref.storyRound === 'number' ? pref.storyRound : readStory().round,
        storyOpp: pref.storyOpp || null
      };
      if (!this.setup.opp || !charaOf(this.setup.opp).id || this.setup.opp === this.setup.chara) {
        const pick = CHARA.filter(function (c) { return c.id !== PUZ.setup.chara; })[0];
        this.setup.opp = pick ? pick.id : 'amitie';
      }
      this.st = null;
      this.stopAll();
      UI.go('puzzle');
      this.renderSetup();
      if (window.TK) TK.start();
      if (S.state.sound.bgm) SND.startBgm();
    },

    /* ⚙️ 설정 — 저장 / 초기화 */
    /* '저장하고 나가기' — 저장 기록(최고 점수·설정·스토리)과 함께 하던 판도 남긴다 */
    saveNow: function () {
      if (window.STORE) STORE.save();
      try { const s = this.snapshot ? this.snapshot() : null; if (s) writeResume(s); } catch (e) { }
      if (window.UI) UI.toast('저장되었습니다!');
      return true;
    },
    /* 20차: 메인 설정의 전체 초기화 — 키를 다시 쓰지 않고 지우기만 한다 */
    hardReset: function () {
      /* 22차 — 기록·설정·스토리와 함께 '저장한 판(이어하기)'까지 지운다 */
      try {
        localStorage.removeItem(PREF_KEY);
        localStorage.removeItem(REC_KEY);
        localStorage.removeItem(STORY_KEY);
        localStorage.removeItem(STORY_KEY_OLD);
        localStorage.removeItem(RESUME_KEY);
      } catch (e) { }
      this.st = null; this.stopAll && this.stopAll();
      this.setup = { mode: 'ai', diff: 1, opp: null };
      return true;
    },
    resetAll: function () {
      /* 뿌요&테트리스 안의 초기화 — 이 게임 데이터만 지운다(다른 게임·학습 기록은 그대로).
         22차 — 저장한 판(이어하기)까지 지우고, 빈 파일을 다시 만들지 않는다. */
      try {
        localStorage.removeItem(PREF_KEY);
        localStorage.removeItem(REC_KEY);
        localStorage.removeItem(STORY_KEY);
        localStorage.removeItem(STORY_KEY_OLD);
        localStorage.removeItem(RESUME_KEY);
      } catch (e) { }
      this.st = null; try { this.stopAll && this.stopAll(); } catch (e) { }
      this.setup = { mode: 'ai', diff: 1, opp: null };
      if (window.UI) UI.toast('뿌요&테트리스를 초기화했습니다');
    },

    renderSetup: function () {
      const best = readBest();
      const cfg = this.setup;
      const story = readStory();
      const me = charaOf(cfg.chara);
      const charBtns = CHARA.map(function (c) {
        const side = c.side === 'tetro' ? '테트리스' : c.side === 'dim' ? '차원' : '뿌요뿌요';
        return '<button class="pz-chara' + (cfg.chara === c.id ? ' on' : '') + '" data-chara="' + c.id + '" style="--cc:' + c.accent + '">' +
          '<span class="pic" style="background-image:url(\'' + picOf(c.id) + '\')"></span>' +
          '<b>' + esc(c.name) + '</b><small>' + side + '</small></button>';
      }).join('');
      const ruleBtns = RULES.map(function (r) {
        return '<button class="pz-rule' + (cfg.rule === r.id ? ' on' : '') + '" data-rule="' + r.id + '">' +
          '<b>' + esc(r.name) + '</b><small>' + esc(r.desc) + '</small></button>';
      }).join('');
      const diffs = DIFFS.map(function (d) {
        return '<button class="pz-diff ' + (cfg.diff === d.id ? 'on' : '') + '" data-diff="' + d.id + '">' +
          '<b>' + d.name + '</b><small>' + d.desc + '</small></button>';
      }).join('');
      const kinds = KINDS.map(function (k) {
        return '<button class="pz-diff ' + (cfg.kind === k.id ? 'on' : '') + '" data-kind="' + k.id + '">' +
          '<b>' + k.name + '</b><small>' + k.desc + '</small></button>';
      }).join('');
      const oppBtns = CHARA.filter(function (c) { return c.id !== cfg.chara; }).map(function (c) {
        return '<button class="pz-opp ' + (cfg.opp === c.id ? 'on' : '') + '" data-opp="' + c.id + '">' +
          '<span class="pic" style="background-image:url(\'' + picOf(c.id) + '\')"></span><span>' + esc(c.name) + '</span></button>';
      }).join('');
      /* 20층 스토리 — 4개 세계별로 묶어서 보여 준다 */
      const tiers = (T2 && T2.TIERS) || [];
      const storyHtml = tiers.map(function (t) {
        const rows = STORY.filter(function (s) { return s.tier === t.id; }).map(function (s) {
          const idx = s.no - 1;
          const cleared = story.round > idx;
          const locked = idx > story.round;
          const rule = (T2 && T2.ruleById(s.rule)) || { name: s.rule };
          const oc = charaOf(s.opp);
          return '<button class="pz-floor' + (cfg.mode === 'story' && cfg.storyRound === idx ? ' on' : '') +
            (cleared ? ' done' : '') + (locked ? ' locked' : '') + (idx === story.round ? ' now' : '') + '" data-sround="' + idx + '"' + (locked ? ' disabled' : '') + '>' +
            '<span class="no">' + s.no + '</span>' +
            '<span class="face" style="background-image:url(\'' + picOf(oc.id) + '\')"></span>' +
            '<span class="nm"><b>' + esc(oc.name) + '</b><small>' + esc(rule.name) + '</small></span>' +
            (cleared ? '<i class="ok">✓</i>' : '<i class="ar">›</i>') + '</button>';
        }).join('');
        return '<div class="pz-tier">' +
          '<div class="pz-tier-h"><b style="color:' + t.tone + '">' + esc(t.name) + '</b><small>' + esc(t.sub) + '</small></div>' +
          '<div class="pz-floors">' + rows + '</div></div>';
      }).join('');
      const storySel = STORY[Math.max(0, Math.min(STORY.length - 1, cfg.storyRound || 0))] || STORY[0];
      const resumeSnap = readResume();
      const storyRule = storySel ? ((T2 && T2.ruleById(storySel.rule)) || { full: 'VS' }).full : 'VS';

      $('#scr-puzzle').innerHTML =
        '<div class="pz2-wrap pz2-setup-wrap" style="--tone:' + (T2 ? tierOf(cfg.mode === 'story' ? (storySel ? storySel.no : 1) : 1).tone : '#8FD8FF') + '">' +
        '<div class="pz2-top">' +
        '<button class="pz2-back" id="pzQuit">‹</button>' +
        '<button class="pz2-back" id="pzSet" style="margin-left:6px">⚙️</button>' +
        '<div class="pz2-title"><b>PUYO &amp; TETRIS 2S</b><small>' + esc(S.subject(this.sid).name) + ' · 20층 스토리 어드벤처</small></div>' +
        '<div class="pz2-score">' + best.score + '<small>BEST</small></div>' +
        '</div>' +
        '<div class="pz-setup">' +
        '<div class="pz-setup-title">게임 모드</div>' +
        '<div class="pz-modes">' +
        '<button class="pz-mode ' + (cfg.mode === 'ai' ? 'on' : '') + '" id="pzModeAi"><b>⚔️ 자유 대전</b><small>고른 캐릭터와 실시간 방해 블록 공방</small></button>' +
        '<button class="pz-mode ' + (cfg.mode === 'solo' ? 'on' : '') + '" id="pzModeSolo"><b>🏆 1인 기록</b><small>최고 점수·최고 연쇄에 도전</small></button>' +
        '<button class="pz-mode ' + (cfg.mode === 'story' ? 'on' : '') + '" id="pzModeStory"><b>🎖️ 20층 스토리</b><small>4개 세계 · 층마다 다른 룰과 만담</small></button>' +
        '</div>' +
        '<div class="pz-setup-title">캐릭터 <span style="color:#9FB0D0;font-weight:800">— ' + esc(me.title || '') + '</span></div>' +
        '<div class="pz-charas">' + charBtns + '</div>' +
        (cfg.mode === 'story'
          ? '<div class="pz-story-info">🎬 <b>' + esc(storySel ? storySel.name : '1층') + ' · ' + esc(storySel ? charaOf(storySel.opp).name : '') +
            '</b><span>이 층의 룰: <b>' + esc(storyRule) + '</b> · 시작 전·클리어 후 만담 컷신이 나와요</span></div>'
          : '<div class="pz-setup-title">배틀 룰</div><div class="pz-rules">' + ruleBtns + '</div>') +
        (cfg.mode === 'ai' ? '<div class="pz-setup-title">상대 캐릭터</div><div class="pz-opps">' + oppBtns + '</div>' : '') +
        ((cfg.mode === 'puyo' || cfg.mode === 'solo' || cfg.mode === 'ai')
          ? '<div class="pz-setup-title">플레이 종류</div><div class="pz-diffs pz-kinds">' + kinds + '</div>' : '') +
        '<div class="pz-setup-title">난이도</div>' +
        '<div class="pz-diffs">' + diffs + '</div>' +
        (cfg.mode === 'story' ? '<div class="pz-story-wrap"><div class="pz-setup-title">🏆 20층 스토리 대진표' +
          (story.cleared ? ' — <b style="color:#FFD44F">우승!</b>' : ' (진행 ' + Math.min(story.round + 1, STORY.length) + '/' + STORY.length + ')') +
          '</div><div class="pz-story">' + storyHtml + '</div></div>' : '') +
        '<div class="pz-records">' +
        '<span>🏆 최고 점수 <b>' + best.score + '</b></span>' +
        '<span>🔗 최고 연쇄 <b>' + best.chain + '</b></span>' +
        '<span>⚔️ 배틀 승리 <b>' + best.wins + '</b></span>' +
        '</div>' +
        '<button class="pz-go" id="pzGo">' + (cfg.mode === 'story'
          ? '▶ ' + (storySel ? storySel.name : '1층') + ' — ' + (storySel ? charaOf(storySel.opp).name : '') + ' 도전!'
          : '▶ 게임 시작') + '</button>' +
        (resumeSnap ? '<button class="pz-go" id="pzResume" style="margin-top:8px;background:linear-gradient(135deg,#4A6BFF,#21B7D6)">💾 저장한 판 이어하기 · ' + Math.round(resumeSnap.st.score || 0) + '점</button>' : '') +
        '<div class="pz-setup-foot">문제를 맞히면 피버·MP가 차요. 연쇄를 만들면 상대에게 방해 블록이 날아가요.</div>' +
        '</div>' +
        '</div>';

      const self = this;
      $('#pzQuit').addEventListener('click', function () { self.quit(); });
      const pr = $('#pzResume');
      if (pr) pr.addEventListener('click', function () {
        SND.tap();
        const s = readResume();
        if (!s) { UI.toast('저장한 판이 없어요'); self.renderSetup(); return; }
        writeResume(null);
        if (!self.resumeRound(s)) { UI.toast('저장한 판을 불러오지 못했어요'); self.renderSetup(); }
      });
      $('#pzSet').addEventListener('click', function () { SND.tap(); openPuzzleSettings(); });
      $('#pzModeAi').addEventListener('click', function () { SND.tap(); self.setup.mode = 'ai'; self.renderSetup(); });
      $('#pzModeSolo').addEventListener('click', function () { SND.tap(); self.setup.mode = 'solo'; self.renderSetup(); });
      $('#pzModeStory').addEventListener('click', function () {
        SND.tap(); self.setup.mode = 'story';
        const s = readStory();
        self.setup.storyRound = Math.min(s.round, STORY.length - 1);
        self.setup.storyOpp = null;
        self.renderSetup();
      });
      document.querySelectorAll('[data-chara]').forEach(function (b) {
        b.addEventListener('click', function () { SND.tap(); self.setup.chara = b.dataset.chara; self.renderSetup(); });
      });
      document.querySelectorAll('[data-rule]').forEach(function (b) {
        b.addEventListener('click', function () { SND.tap(); self.setup.rule = b.dataset.rule; self.renderSetup(); });
      });
      document.querySelectorAll('[data-kind]').forEach(function (b) {
        b.addEventListener('click', function () { SND.tap(); self.setup.kind = b.dataset.kind; self.renderSetup(); });
      });
      document.querySelectorAll('[data-diff]').forEach(function (b) {
        b.addEventListener('click', function () { SND.tap(); self.setup.diff = parseInt(b.dataset.diff, 10); self.renderSetup(); });
      });
      document.querySelectorAll('[data-opp]').forEach(function (b) {
        b.addEventListener('click', function () { SND.tap(); self.setup.opp = b.dataset.opp; self.renderSetup(); });
      });
      document.querySelectorAll('[data-sround]').forEach(function (b) {
        b.addEventListener('click', function () {
          SND.tap();
          self.setup.mode = 'story';
          self.setup.storyRound = parseInt(b.dataset.sround, 10);
          self.setup.storyOpp = STORY[self.setup.storyRound].opp;
          self.renderSetup();
        });
      });
      $('#pzGo').addEventListener('click', function () {
        SND.tap();
        self.begin();
      });
      if (window.TK) TK.render();
    },

    begin: function (sid) {
      const subject = sid || this.sid;
      /* 그 학년·과목 문제 은행이 아직이면 먼저 받아 두고 시작한다
         (예전에는 즉시 옛 내장 문제로 40문항을 채워 다른 학년 문제가 섞였다) */
      if (window.QUIZ && QUIZ.readyFor && !QUIZ.readyFor(subject) && !this._bankTried) {
        const self0 = this;
        this._bankTried = true;
        if (UI && UI.toast) UI.toast('문제 은행 불러오는 중…');
        QUIZ.ensureFor(subject).then(function () { self0.begin(subject); });
        return;
      }
      const cfg = this.setup;
      const tier = S.playTier() == null ? 1 : S.playTier();
      const tiers = (S.playTiers && S.playTiers()) || [tier];
      const isStory = cfg.mode === 'story';
      const isPvp = false;      /* 1:1 대전 제거 — 대전은 '자유 대전'(AI)만 */
      const storyRound = Math.max(0, Math.min(STORY.length - 1, typeof cfg.storyRound === 'number' ? cfg.storyRound : 0));
      const storySel = STORY[storyRound] || { opp: cfg.opp, rule: cfg.rule, tier: 'school' };
      const kind = ['puyo', 'tetro', 'mix'].indexOf(cfg.kind) >= 0 ? cfg.kind : 'mix';
      const charaId = charaOf(cfg.chara).id;
      const oppId = isStory ? (storySel.opp || cfg.opp || 'amitie')
        : (cfg.opp && cfg.opp !== charaId ? cfg.opp : (CHARA.filter(function (c) { return c.id !== charaId; })[0] || { id: 'amitie' }).id);
      const rule = isStory ? (storySel.rule || 'vs') : (cfg.rule || 'vs');
      const floorNo = isStory ? (storySel.no || 1) : 1;
      const tierInfo = tierOf(floorNo);
      this.sid = subject;
      this.stopAll();
      writeResume(null);   /* 새 판을 시작하면 저장해 둔 판은 지운다 */
      this.best = readBest();
      writePref({ mode: cfg.mode, diff: cfg.diff, opp: cfg.opp, kind: kind, rule: rule, chara: charaId, storyRound: storyRound, storyOpp: cfg.storyOpp || null });
      this.st = {
        subject: subject, tier: tier, hard: S.diff() === 'hard',
        mode: (isStory || isPvp) ? 'ai' : cfg.mode, kind: kind, story: isStory, storyRound: storyRound, storyOpp: oppId, pvp: isPvp,
        rule: rule, chara: charaId, oppChara: oppId,
        tierId: tierInfo.id, tierName: tierInfo.name, floor: floorNo,
        diff: cfg.diff, oppKey: oppId, storyLv: isStory ? (storySel.lv || floorNo) : 1,
        atkMul: isStory ? (storySel.atk || 1) : 1,
        speedMul: isStory ? (storySel.speed || 1) : 1,
        oppName: charaOf(oppId).name,
        board: new Array(COLS * ROWS).fill(-1),
        piece: null, next: null, next2: null, hold: null, canHold: true,
        score: 0, chain: 0, maxChain: 0, lines: 0, pieces: 0,
        charge: 0, fever: 0, running: true, over: false, wave: 'puyo',
        item: null, answered: false, quizDone: 0, quizCorrect: 0, fx: null,
        /* 스킬 배틀: HP·MP(스킬 게이지) / 스왑: 위상·남은 시간 / 파티: 아이템 */
        hp: 100, maxHp: 100, aiHp: 100 + (isStory ? storyRound * 5 : 0), aiMaxHp: 100 + (isStory ? storyRound * 5 : 0),
        smp: 0, smpMax: 100, shield: 0, aiShield: 0,
        swapPhase: 'puyo', swapLeft: 25000, swapEvery: 25000, swapFx: 0,
        partyLeft: 7000, partyFx: 0, partyLog: '',
        msg: isStory ? storySel.name + ' — ' + charaOf(oppId).name + '와 대결!'
          : rule === 'skill' ? '스킬 배틀! 문제를 맞히고 스킬로 상대 HP를 깎아요.'
            : rule === 'swap' ? '스왑! 25초마다 뿌요 판 ↔ 테트리스 판이 바뀌어요.'
              : rule === 'party' ? '파티! 아이템 블록을 터뜨려 효과를 써요.' : '문제를 맞히면 피버! 연쇄로 상대를 공격해요.',
        exprTimer: 0, shake: 0, attackFx: 0, ended: false,
        ai: {
          board: new Array(COLS * ROWS).fill(-1), piece: null, pieces: 0,
          garbage: 99, alive: true, chain: 0, score: 0, exprTimer: 0, shake: 0,
          think: 0, running: true
        },
        pending: 0
      };
      /* 1:1 대전을 없앴으므로 친구 방이 열려 있어도 혼자(AI) 플레이한다. */
      this.st.items = Q.many(subject, 40, { tier: tier, tiers: tiers, hard: this.st.hard, hanjaLevel: S.state.hanjaLevel, gameId: 'puzzle' });
      this.st.next = this.makePiece(1);
      this.st.next2 = this.makePiece(2);
      this.nextItem();
      this.spawn();
      UI.go('puzzle');
      this.render();
      const self = this;
      /* 스토리: 층 시작 전 만담 컷신 → (건너뛰기 가능) → 배틀 */
      if (isStory && storySel.pre && storySel.pre.length) {
        this.showCutscene(storySel.pre, function () { self.startBattle(); });
      } else {
        this.startBattle();
      }
    },

    startBattle: function () {
      if (!this.st) return;
      this.loop();
      if (window.TK) TK.start();
    },

    stopAll: function () {
      this.stopRepeat();
      if (this.mpTimer) { clearInterval(this.mpTimer); this.mpTimer = null; }
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      if (this.aiTimer) { clearInterval(this.aiTimer); this.aiTimer = null; }
      if (this.cutT) { clearTimeout(this.cutT); this.cutT = null; }
      if (this.st) this.st.running = false;
    },

    stop: function () { this.stopAll(); },

    /* 새로고침해도 하던 판으로 — 판·점수·다음 블록·문제 진행을 그대로 담는다 */
    snapshot: function () {
      const st = this.st;
      if (!st || st.over) return null;
      const copy = {};
      Object.keys(st).forEach(function (k) {
        if (k === 'item' || typeof st[k] === 'function') return;
        try { copy[k] = JSON.parse(JSON.stringify(st[k])); } catch (e) { }
      });
      return { sid: this.sid, cfg: this.setup, st: copy, at: Date.now() };
    },
    resumeRound: function (snap) {
      if (!snap || !snap.st) return false;
      this.sid = snap.sid || this.sid;
      this.setup = Object.assign({}, this.setup || {}, snap.cfg || {});
      this.best = readBest();
      const st = snap.st;
      st.running = true; st.over = false; st.ended = false;
      st.mp = false; st.fx = null; st.cutPending = false; st.cutShow = null;
      if (!st.items || !st.items.length) return false;
      this.st = st;
      this.nextItem();
      UI.go('puzzle');
      this.render();
      this.loop();
      return true;
    },

    loop: function () {
      const st = this.st;
      if (!st) return;
      this.stopAll();
      st.running = true;
      const self = this;
      const drop = DIFFS[st.diff].drop;
      this.timer = setInterval(function () { self.tick(); }, drop);
      if (st.mode === 'ai' && !st.mp) {
        const aiMs = DIFFS[st.diff].ai;
        this.aiTimer = setInterval(function () { self.aiStep(); }, aiMs);
      }
      if (st.mp) {
        /* 친구 보드 높이를 주기적으로 알려 준다 */
        const self2 = this;
        this.mpTimer = setInterval(function () {
          if (!window.MP || !MP.isOn() || !self2.st) return;
          const hs = [];
          for (let x = 0; x < COLS; x++) { let hh = 0; for (let y = 0; y < ROWS; y++) if (self2.st.board[y * COLS + x] >= 0) { hh = ROWS - y; break; } hs.push(hh); }
          MP.send({ t: 'board', h: hs });
        }, 700);
      }
    },

    nextItem: function () {
      const st = this.st;
      st.item = st.items[st.quizDone % st.items.length];
      st.answered = false;
    },

    cell: function (x, y) { return this.st.board[y * COLS + x]; },
    set: function (x, y, v) { this.st.board[y * COLS + x] = v; },

    makePiece: function (n) {
      const kind = this.activeKind();
      let isTetro;
      if (kind === 'tetro') isTetro = true;
      else if (kind === 'puyo') isTetro = false;
      else isTetro = n % 4 === 3;
      if (isTetro) {
        const key = SHAPE_KEYS[rnd(SHAPE_KEYS.length)];
        // 테트리스는 7색(하늘 라프라스·주황 이브이 포함)을 골고루
        return { kind: 'tetro', shape: key, tc: rnd(COLORS.length), rot: 0 };
      }
      return { kind: 'puyo', a: rnd(5), b: rnd(5), rot: 0 };
    },

    /* 지금 조각이 나오는 판 — 스왑은 25초마다 뿌요↔테트리스로 바뀐다 */
    activeKind: function () {
      const st = this.st;
      if (st && st.rule === 'swap') return st.swapPhase;
      return (st && st.kind) || (this.setup && this.setup.kind) || 'mix';
    },

    spawn: function () {
      const st = this.st;
      const nx = st.next || this.makePiece(st.pieces + 1);
      st.piece = { kind: nx.kind, a: nx.a, b: nx.b, shape: nx.shape, tc: nx.tc, rot: 0,
        x: nx.kind === 'tetro' ? 1 : 2, y: nx.kind === 'tetro' ? 0 : 1 };
      st.wave = nx.kind;
      st.pieces++;
      st.next = st.next2 || this.makePiece(st.pieces + 1);
      st.next2 = this.makePiece(st.pieces + 2);
      st.chain = 0;
      st.canHold = true;
      if (this.blocked(st.piece)) this.gameOver('me');
    },

    rotateCells: function (shape, rot) {
      let cells = SHAPES[shape].cells.map(function (c) { return [c[0], c[1]]; });
      for (let k = 0; k < rot; k++) cells = cells.map(function (c) { return [3 - c[1], c[0]]; });
      return cells;
    },

    pieceCells: function (p) {
      if (!p) return [];
      if (p.kind === 'tetro') {
        return this.rotateCells(p.shape, p.rot).map(function (c) {
          return { x: p.x + c[0], y: p.y + c[1], v: 20 + p.tc };
        });
      }
      const out = [{ x: p.x, y: p.y, v: p.rainbow ? 99 : p.a }];
      const off = [[0, -1], [1, 0], [0, 1], [-1, 0]][p.rot % 4];
      out.push({ x: p.x + off[0], y: p.y + off[1], v: p.rainbow ? 99 : p.b });
      return out;
    },

    blocked: function (p, board) {
      const b = board || this.st.board;
      return this.pieceCells(p).some(function (c) {
        return c.x < 0 || c.x >= COLS || c.y >= ROWS || (c.y >= 0 && b[c.y * COLS + c.x] >= 0);
      });
    },

    move: function (dx) {
      const p = this.st.piece;
      if (!p || this.st.over) return;
      this._mvTry = (this._mvTry || 0) + 1;
      const np = Object.assign({}, p, { x: p.x + dx });
      if (!this.blocked(np)) { this.st.piece = np; this._mvN = (this._mvN || 0) + 1; SND.tap(); this.render(); return; }
      /* 37차 — 틈새(tuck): 옆이 막혀도 한두 칸 아래에 빈틈이 있으면 그쪽으로 미끄러져 들어간다.
         (벽·블록에 붙은 채 옆으로 밀면 빈칸으로 스르륵 들어가고, 중간 칸도 모두 비어 있어야 한다) */
      for (let d = 1; d <= 2; d++) {
        let okStep = true;
        for (let s = 1; s <= d && okStep; s++) {
          if (this.blocked(Object.assign({}, p, { x: p.x + dx, y: p.y + s }))) okStep = false;
        }
        if (!okStep) continue;
        const tuck = Object.assign({}, p, { x: p.x + dx, y: p.y + d });
        this.st.piece = tuck; this._mvN = (this._mvN || 0) + 1; SND.tap(); this.render(); return;
      }
    },

    rotate: function () {
      const p = this.st.piece;
      if (!p || this.st.over) return;
      const np = Object.assign({}, p, { rot: (p.rot + 1) % 4 });
      if (!this.blocked(np)) { this.st.piece = np; this._rotN = (this._rotN || 0) + 1; SND.tap(); this.render(); return; }
      /* 월 킥 — 벽·바닥에 붙어 있어도 회전이 되도록 좌우·위로 밀어 본다
         (±1 → ±2 → 한 칸 위 → 위+좌우) */
      const KICKS = [[-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1], [-1, -1], [1, -1]];
      for (let i = 0; i < KICKS.length; i++) {
        const kick = Object.assign({}, np, { x: np.x + KICKS[i][0], y: np.y + KICKS[i][1] });
        if (!this.blocked(kick)) { this.st.piece = kick; this._rotN = (this._rotN || 0) + 1; SND.tap(); this.render(); return; }
      }
    },

    down: function (hard) {
      const st = this.st;
      if (!st.piece || st.over) return;
      let guard = 0;
      while (guard++ < ROWS) {
        const np = Object.assign({}, st.piece, { y: st.piece.y + 1 });
        if (this.blocked(np)) break;
        st.piece = np;
        if (!hard) break;
      }
      if (this.blocked(Object.assign({}, st.piece, { y: st.piece.y + 1 }))) this.lock();
      this.render();
    },

    holdPiece: function () {
      const st = this.st;
      if (!st || st.over || !st.canHold || !st.piece) return;
      const cur = { kind: st.piece.kind, a: st.piece.a, b: st.piece.b, shape: st.piece.shape, tc: st.piece.tc };
      const prev = st.hold;
      st.hold = cur;
      if (prev) {
        st.piece = { kind: prev.kind, a: prev.a, b: prev.b, shape: prev.shape, tc: prev.tc, rot: 0,
          x: prev.kind === 'tetro' ? 1 : 2, y: prev.kind === 'tetro' ? 0 : 1 };
      } else {
        st.piece = null;
        this.spawn();
      }
      st.canHold = false;
      if (st.piece && this.blocked(st.piece)) this.gameOver('me');
      SND.tap();
      this.render();
    },

    lock: function () {
      const st = this.st;
      const cells = this.pieceCells(st.piece);
      cells.forEach(function (c) { if (c.y >= 0) st.board[c.y * COLS + c.x] = c.v; });
      st.piece = null;
      this.resolve();
      this.spawn();
      this.render();
    },

    /* ── 공용 보드 판정 (내 보드 / AI 보드) ─────────── */
    resolveBoard: function (board, fever, puyoOn) {
      if (puyoOn == null) puyoOn = this.activeKind() !== 'tetro';
      let total = 0, chain = 0, rows = 0, guard = 0, items = [];
      const cell = function (x, y) { return board[y * COLS + x]; };
      while (guard++ < 30) {
        let cleared = [];
        for (let y = 0; y < ROWS; y++) {
          let full = true;
          for (let x = 0; x < COLS; x++) if (cell(x, y) < 0) { full = false; break; }
          if (full) { rows++; for (let x = 0; x < COLS; x++) cleared.push(y * COLS + x); }
        }
        const seen = {};
        const connected = function (x, y, color) {
          const out = [], stack = [[x, y]];
          while (stack.length) {
            const q2 = stack.pop(); const cx = q2[0], cy = q2[1];
            const k = cy * COLS + cx;
            if (cx < 0 || cx >= COLS || cy < 0 || cy >= ROWS || seen[k]) continue;
            if (cell(cx, cy) !== color) continue;
            seen[k] = true; out.push(k);
            stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
          }
          return out;
        };
        if (puyoOn) for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
          const c = cell(x, y);
          if (c < 0 || c >= 5 || seen[y * COLS + x]) continue;
          const grp = connected(x, y, c);
          if (grp.length >= 3) cleared = cleared.concat(grp);
        }
        cleared = cleared.filter(function (v, i, a) { return a.indexOf(v) === i; });
        /* 파티 아이템(200~203): 지워진 칸에 닿으면 같이 터진다 */
        if (cleared.length) {
          const hit = {};
          cleared.forEach(function (k) { hit[k] = 1; });
          const near = [];
          for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
            const v = board[y * COLS + x];
            if (v < 200) continue;
            let touch = !!hit[y * COLS + x];
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
              const nx = x + d[0], ny = y + d[1];
              if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS && hit[ny * COLS + nx]) touch = true;
            });
            if (touch) near.push({ k: y * COLS + x, type: v });
          }
          near.forEach(function (it) { items.push({ type: it.type, k: it.k }); cleared.push(it.k); });
        }
        if (!cleared.length) break;
        chain++;
        total += cleared.length * 40 * chain * (fever > 0 ? 2 : 1);
        cleared.forEach(function (k) { board[k] = -1; });
        for (let x = 0; x < COLS; x++) {
          const col = [];
          for (let y = ROWS - 1; y >= 0; y--) if (cell(x, y) >= 0) col.push(cell(x, y));
          for (let y = ROWS - 1, i = 0; y >= 0; y--, i++) board[y * COLS + x] = i < col.length ? col[i] : -1;
        }
      }
      return { chain: chain, gain: total, rows: rows, items: items };
    },

    /* 3개 이상 연결 그룹 (터지기 직전 표정) */
    groupIndex: function (board) {
      const out = {};
      const seen = {};
      const cell = function (x, y) { return board[y * COLS + x]; };
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const c = cell(x, y);
        if (c < 0 || c >= 5 || seen[y * COLS + x]) continue;
        const grp = [];
        const stack = [[x, y]];
        while (stack.length) {
          const q2 = stack.pop(); const cx = q2[0], cy = q2[1];
          const k = cy * COLS + cx;
          if (cx < 0 || cx >= COLS || cy < 0 || cy >= ROWS || seen[k]) continue;
          if (cell(cx, cy) !== c) continue;
          seen[k] = true; grp.push(k);
          stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
        }
        if (grp.length >= 3) grp.forEach(function (k) { out[k] = grp.length; });
      }
      return out;
    },

    resolve: function () {
      const st = this.st;
      const r = this.resolveBoard(st.board, st.fever);
      if (r.chain > 0) {
        const me = charaOf(st.chara);
        const words = me.cutins || ['연쇄!'];
        st.fx = { chain: r.chain, gain: r.gain, word: r.chain > 1 ? words[Math.min(words.length - 1, r.chain - 2)] : '' };
        st.score += r.gain;
        st.maxChain = Math.max(st.maxChain, r.chain);
        st.exprTimer = 1600;
        st.msg = r.chain > 1 ? r.chain + ' 연쇄! +' + r.gain + '점' : '블록을 지웠어요! +' + r.gain + '점';
        if (r.chain > 1) SND.combo(r.chain);
        else SND.correct();
        st.smp = Math.min(st.smpMax, (st.smp || 0) + 8 * r.chain);
        S.addCoins(Math.max(1, Math.round(r.gain / 60)));
        S.addExp(Math.max(1, Math.round(r.gain / 80)));
        if (r.items && r.items.length) this.partyEffect(r.items);
        if (st.mode === 'ai') {
          const rows = Math.max(1, (r.chain - 1) + r.rows);
          if (r.chain > 1 || r.rows > 0) {
            if (st.rule === 'skill') this.skillHit(rows, false);
            this.attackAI(rows);
          }
        }
      }
    },

    /* 파티 아이템 효과: ⭐보너스 · 💣폭발 · 🪞반사 · ⏩가속 */
    partyEffect: function (list) {
      const st = this.st;
      if (!st) return;
      let bonus = 0, log = [];
      const self = this;
      list.forEach(function (it) {
        const v = it.type;
        if (v === 200) { bonus += 250; log.push('⭐+250'); }
        else if (v === 201) {
          const cx = it.k % COLS, cy = Math.floor(it.k / COLS);
          for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) {
            if (x >= 0 && x < COLS && y >= 0 && y < ROWS) st.board[y * COLS + x] = -1;
          }
          self.compact(st.board);
          bonus += 120; log.push('💣폭발');
        } else if (v === 202) { st.shield = Math.min(3, (st.shield || 0) + 1); log.push('🪞반사'); }
        else if (v === 203) { st.attackFx = 700; log.push('⏩가속'); st.pendingBoost = (st.pendingBoost || 0) + 1; }
      });
      if (st.pendingBoost) { st.pending = (st.pending || 0) + st.pendingBoost; st.pendingBoost = 0; }
      st.score += bonus;
      st.partyLog = log.join(' ');
      st.partyFx = 1500;
      if (log.length) SND.correct();
    },

    compact: function (board) {
      for (let x = 0; x < COLS; x++) {
        const col = [];
        for (let y = ROWS - 1; y >= 0; y--) if (board[y * COLS + x] >= 0) col.push(board[y * COLS + x]);
        for (let y = ROWS - 1, i = 0; y >= 0; y--, i++) board[y * COLS + x] = i < col.length ? col[i] : -1;
      }
    },

    /* 스킬 배틀 — HP를 깎는 공격 */
    skillHit: function (n, toPlayer) {
      const st = this.st;
      if (!st || st.rule !== 'skill' || st.over) return;
      const dmg = Math.min(34, 6 + n * 6);
      if (toPlayer) {
        if (st.shield > 0) { st.shield--; st.msg = '🪞 실드가 공격을 막았어요!'; return; }
        st.hp = Math.max(0, st.hp - dmg);
        st.shake = 500; st.attackFx = 800;
        st.msg = st.oppName + '의 공격! HP −' + dmg;
      } else {
        if (st.aiShield > 0) { st.aiShield--; st.msg = st.oppName + '의 실드가 공격을 막았어요'; return; }
        st.aiHp = Math.max(0, st.aiHp - dmg);
        st.attackFx = 800;
        st.msg = '명중! ' + st.oppName + ' HP −' + dmg;
      }
      if (st.aiHp <= 0) { this.gameOver('win'); return; }
      if (st.hp <= 0) { this.gameOver('lose'); return; }
    },

    /* 캐릭터 고유 스킬 발동 */
    useSkill: function (i) {
      const st = this.st;
      if (!st || st.over) return;
      const me = charaOf(st.chara);
      const k = (me.skills || [])[i];
      if (!k) return;
      if (st.smp < k.cost) { UI.toast('MP가 부족해요 — 문제를 맞히거나 연쇄로 모아요'); return; }
      st.smp -= k.cost;
      st.skillFx = { name: k.name, at: Date.now() };
      st.cutPending = true;
      SND.ok && SND.ok();
      const b = st.board;
      const self = this;
      const attack = function (rows) {
        if (st.mode === 'ai') { if (st.rule === 'skill') self.skillHit(rows, false); self.attackAI(rows); }
      };
      switch (k.id) {
        case 'sin': {
          const cnt = [0, 0, 0, 0, 0];
          for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const v = b[y * COLS + x]; if (v >= 0 && v < 5) cnt[v]++; }
          let top = 0; cnt.forEach(function (c, idx) { if (c > cnt[top]) top = idx; });
          for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (b[y * COLS + x] === top) b[y * COLS + x] = -1;
          self.compact(b);
          st.msg = '사인! ' + cnt[top] + '개의 뿌요를 한꺼번에 정리!'; attack(1);
          break;
        }
        case 'cos':
          for (let x = 0; x < COLS; x++) { b[(ROWS - 1) * COLS + x] = -1; b[(ROWS - 2) * COLS + x] = -1; }
          st.msg = '코사인! 아래 두 줄을 지웠어요!'; attack(1);
          break;
        case 'bayo': st.msg = '바요엔! 카방클의 마법!'; attack(3); break;
        case 'ice':
          for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (b[y * COLS + x] === 5) b[y * COLS + x] = -1;
          self.compact(b);
          st.msg = '아이스 스톰! 방해 블록을 모두 얼려 없앴어요!'; attack(1);
          break;
        case 'fairy':
          for (let y = 0; y < ROWS / 2; y++) for (let x = 0; x < COLS; x++) b[y * COLS + x] = -1;
          st.msg = '페어리 파이어! 위쪽을 정리했어요!'; attack(1);
          break;
        case 'bomb': {
          const cy = Math.floor(ROWS / 2), cx = Math.floor(COLS / 2);
          for (let y = cy - 2; y <= cy + 1; y++) for (let x = cx - 2; x <= cx + 1; x++) {
            if (x >= 0 && x < COLS && y >= 0 && y < ROWS) b[y * COLS + x] = -1;
          }
          self.compact(b);
          st.msg = '발파레! 가운데를 통째로 터뜨렸어요!'; attack(2);
          break;
        }
        case 'tetris': {
          const y = Math.floor(ROWS / 2);
          for (let x = 0; x < COLS; x++) b[y * COLS + x] = -1;
          self.compact(b);
          st.msg = '테트리스! 한 줄을 통째로 지웠어요!'; attack(1);
          break;
        }
        case 'tetro': st.aiShield = (st.aiShield || 0) + 1; st.shield = (st.shield || 0) + 1; st.msg = '테트로미노! 공격과 실드, 둘 다!'; attack(2); break;
        case 'lockon':
          for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (b[y * COLS + x] === 5) b[y * COLS + x] = -1;
          self.compact(b);
          st.msg = '록온! 방해 블록을 조준 삭제!'; attack(1);
          break;
        case 'delta': st.shield = (st.shield || 0) + 2; st.msg = '델타! 실드 두 겹 — 다음 공격을 막아요'; break;
        case 'fusion': {
          const map = {};
          for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
            const v = b[y * COLS + x];
            if (v < 5 && v >= 0) { if (map[v] == null) map[v] = v; b[y * COLS + x] = 0; }
          }
          st.msg = '차원 융합! 보드의 색을 하나로 모았어요!'; attack(1);
          break;
        }
        case 'rift': st.msg = '차원 균열! 상대에게 3줄!'; attack(3); break;
        case 'square': {
          let n = 0;
          for (let x = 0; x < COLS; x++) {
            let top = ROWS - 1;
            while (top >= 0 && b[top * COLS + x] < 0) top--;
            if (top > 0 && b[top * COLS + x] !== 5) { b[(top - 1) * COLS + x] = 20 + (n % 5); n++; }
          }
          st.msg = '네모네모! 빈 칸을 네모로 채웠어요!'; break;
        }
        case 'guard': st.shield = (st.shield || 0) + 2; st.msg = '네모 실드! 방해를 두 번 막아요'; break;
        default: st.msg = k.name + ' 발동!'; attack(1);
      }
      this.render();
    },

    garbage: function (n) {
      const st = this.st;
      let rows = n || 1;
      /* 실드(네모 실드·델타)가 먼저 막는다 */
      if (st.shield > 0 && rows > 0) {
        const blocked = Math.min(st.shield, rows);
        st.shield -= blocked; rows -= blocked;
        st.msg = '🪞 실드가 방해 ' + blocked + '줄을 막았어요!';
      }
      if (rows <= 0) { this.render(); return; }
      for (let k = 0; k < rows; k++) {
        for (let y = 0; y < ROWS - 1; y++) for (let x = 0; x < COLS; x++) st.board[y * COLS + x] = st.board[(y + 1) * COLS + x];
        const hole = rnd(COLS);
        for (let x = 0; x < COLS; x++) st.board[(ROWS - 1) * COLS + x] = x === hole ? -1 : 5;
      }
      if (st.rule === 'skill') st.hp = Math.max(0, st.hp - rows * 8);
      st.msg = '방해 블록 ' + rows + '줄이 올라왔어요! 문제를 맞혀 없애요.';
      st.shake = 500;
      if (navigator.vibrate) { try { navigator.vibrate(30); } catch (e) {} }
      if (st.rule === 'skill' && st.hp <= 0) { this.gameOver('lose'); return; }
      this.render();
    },

    /* 스왑 — 25초마다 뿌요 판 ↔ 테트리스 판 교대 */
    swapNow: function () {
      const st = this.st;
      if (!st) return;
      st.swapPhase = st.swapPhase === 'tetro' ? 'puyo' : 'tetro';
      st.swapLeft = st.swapEvery;
      st.swapFx = 1800;
      st.msg = st.swapPhase === 'tetro' ? '🔁 판 교대! 이제 테트리스 판이에요' : '🔁 판 교대! 이제 뿌요 판이에요';
      if (window.SND) SND.ok && SND.ok();
      this.render();
    },
    spawnPartyItem: function () {
      const st = this.st;
      if (!st) return;
      const type = 200 + rnd(4);
      const spots = [];
      for (let y = 1; y < ROWS - 4; y++) for (let x = 0; x < COLS; x++) if (st.board[y * COLS + x] < 0) spots.push(y * COLS + x);
      if (!spots.length) return;
      st.board[spots[rnd(spots.length)]] = type;
      st.partyFx = 1200;
    },

    attackAI: function (rows) {
      const st = this.st;
      if (!st || st.mode !== 'ai' || !st.ai.alive) return;
      const ai = st.ai;
      if (st.mp) {
        st.attackFx = 900;
        st.msg = '공격! ' + st.oppName + '에게 방해 블록 ' + rows + '줄!';
        if (window.MP && MP.isOn()) MP.send({ t: 'atk', n: rows });
        ai.pending = (ai.pending || 0) + rows;
        return;
      }
      ai.pending = (ai.pending || 0) + rows;
      st.attackFx = 900;
      st.msg = '공격! ' + st.oppName + '에게 방해 블록 ' + rows + '줄!';
    },

    /* ── 친구 초대 ──
       뿌요&테트리스는 1:1 대전을 없앴다. 친구가 방에 들어와도 대전으로 바뀌지 않고
       각자 자기 판을 혼자(AI) 플레이한다. 초대는 포코피아·바이올렛에서만 함께 논다. */
    mpJoin: function (info) {
      const st = this.st;
      if (!st) return;
      st.msg = '👥 ' + (info.name || '친구') + ' 님이 접속했어요 — 뿌요&테트리스는 각자 혼자 플레이해요';
      this.render();
      if (window.SND) SND.ok && SND.ok();
    },
    mpLeave: function () {
      const st = this.st;
      if (!st) return;
      if (this.mpTimer) { clearInterval(this.mpTimer); this.mpTimer = null; }
      if (st.mp) { st.mp = false; st.msg = '친구 연결이 끊겼어요 — 혼자 계속할 수 있어요.'; this.render(); }
    },
    mpAttack: function (n) {
      const st = this.st;
      if (!st || st.over) return;
      const rows = Math.max(1, Math.min(6, n | 0));
      st.pending = (st.pending || 0) + rows;
      st.attackFx = 900;
      st.shake = 500;
      st.msg = st.oppName + '의 공격! 방해 블록 ' + rows + '줄이 온다!';
      if (window.SND) SND.wrong && SND.wrong();
    },
    mpOver: function (win) {
      const st = this.st;
      if (!st || st.over) return;
      this.gameOver(win ? 'win' : 'lose');
    },
    mpSay: function (text, who) {
      const st = this.st;
      if (!st) return;
      st.msg = (who ? who + ': ' : '') + String(text).slice(0, 30);
      this.render();
    },
    applyGarbageToAI: function () {
      const st = this.st, ai = st.ai;
      const rows = ai.pending || 0;
      if (!rows) return;
      ai.pending = 0;
      ai.garbage = Math.max(0, ai.garbage - rows * 18);
      for (let k = 0; k < rows; k++) {
        for (let y = 0; y < ROWS - 1; y++) for (let x = 0; x < COLS; x++) ai.board[y * COLS + x] = ai.board[(y + 1) * COLS + x];
        const hole = rnd(COLS);
        for (let x = 0; x < COLS; x++) ai.board[(ROWS - 1) * COLS + x] = x === hole ? -1 : 5;
      }
      if (ai.board.slice(0, COLS).some(function (v) { return v >= 0; })) this.gameOver('me');
    },

    /* ── AI 시뮬레이션 ───────────────────────────────── */
    aiStep: function () {
      const st = this.st;
      if (!st || st.mode !== 'ai' || st.over || !st.ai.running) return;
      const ai = st.ai;
      if (!ai.alive) return;
      this.applyGarbageToAI();
      if (st.over) return;
      let piece = this.makePiece(ai.pieces + 1);
      ai.pieces++;
      if (ai.piece) { /* 이전 조각은 이미 정착 */ }
      // 놓을 열 고르기
      const heights = [];
      for (let x = 0; x < COLS; x++) {
        let h = 0;
        for (let y = 0; y < ROWS; y++) if (ai.board[y * COLS + x] >= 0) { h = ROWS - y; break; }
        heights.push(h);
      }
      let bestX = 2, bestScore = -1e9;
      const smart = DIFFS[st.diff].id;
      for (let x = 0; x < COLS - (piece.kind === 'tetro' ? 2 : 0); x++) {
        let sc = -heights[x] * 1.2 + Math.random() * (smart === 0 ? 5 : smart === 1 ? 2 : .4);
        // 같은 색 이웃 보너스
        if (piece.kind === 'puyo') {
          const bx = x, by = Math.min(ROWS - 1, heights[x] ? ROWS - heights[x] - 1 : ROWS - 1);
          [[1, 0], [-1, 0], [0, 1]].forEach(function (d) {
            const nx = bx + d[0], ny = by + d[1] + (d[1] === 0 && heights[x] ? 0 : 0);
            if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) {
              const v = ai.board[ny * COLS + nx];
              if (v === piece.a || v === piece.b) sc += 1.6;
            }
          });
        }
        if (sc > bestScore) { bestScore = sc; bestX = x; }
      }
      piece.x = bestX; piece.y = piece.kind === 'tetro' ? 0 : 0;
      let g = 0;
      while (g++ < ROWS * 2) {
        const np = Object.assign({}, piece, { y: piece.y + 1 });
        if (this.blocked(np, ai.board)) break;
        piece = np;
      }
      this.pieceCells(piece).forEach(function (c) {
        if (c.y >= 0) ai.board[c.y * COLS + c.x] = c.v;
      });
      const r = this.resolveBoard(ai.board, 0);
      ai.chain = r.chain;
      if (r.chain > 0) {
        ai.score += r.gain;
        ai.exprTimer = 1200;
        ai.shake = 300;
        const rowsToSend = Math.max(1, (r.chain - 1) + r.rows) * (st.diff === 2 ? 2 : 1);
        if (r.chain > 1 || r.rows > 0) {
          if (st.rule === 'skill') this.skillHit(rowsToSend, true);
          else {
            st.pending = (st.pending || 0) + rowsToSend;
            st.attackFx = 900;
            st.msg = st.oppName + '의 공격! 방해 블록 ' + rowsToSend + '줄이 온다!';
            st.shake = 500;
          }
        }
      }
      if (st.over) return;
      if (ai.board.slice(0, COLS).some(function (v) { return v >= 0; })) {
        ai.alive = false;
        this.gameOver('win');
        return;
      }
      // AI 게이지 (표시용)
      ai.garbage = Math.min(100, Math.max(0, ai.garbage - 6));
      if (ai.garbage <= 0) { ai.garbage = 100 - Math.min(90, ai.pieces); }
      this.renderAiBoard();
      this.renderHud();
    },

    tick: function () {
      const st = this.st;
      if (!st || !st.running || st.over) return;
      const step = DIFFS[st.diff].drop;
      if (st.pending) { this.garbage(st.pending); st.pending = 0; }
      if (st.over) return;
      this.down(false);
      if (st.fever > 0) st.fever--;
      if (st.exprTimer > 0) st.exprTimer -= step;
      if (st.shake > 0) st.shake = Math.max(0, st.shake - step);
      if (st.attackFx > 0) st.attackFx = Math.max(0, st.attackFx - step);
      if (st.swapFx > 0) st.swapFx = Math.max(0, st.swapFx - step);
      if (st.partyFx > 0) st.partyFx = Math.max(0, st.partyFx - step);
      if (st.rule === 'swap') {
        st.swapLeft -= step;
        if (st.swapLeft <= 0) { this.swapNow(); return; }
      }
      if (st.rule === 'party') {
        st.partyLeft -= step;
        if (st.partyLeft <= 0) { st.partyLeft = 8000; this.spawnPartyItem(); }
      }
      st.smp = Math.min(st.smpMax, (st.smp || 0) + (st.rule === 'skill' ? 0.35 : 0));
      this.render();
    },

    gameOver: function (who) {
      const st = this.st;
      if (!st || st.over) return;
      st.over = true;
      st.ended = true;
      st.result = who;
      writeResume(null);   /* 끝난 판은 저장해 둔 판에서 지운다 */
      if (st.mp && window.MP && MP.isOn()) MP.send({ t: 'over', win: who !== 'win' });
      this.stopAll();
      const best = readBest();
      const win = who === 'win';
      if (st.score > best.score) best.score = st.score;
      if (st.maxChain > best.chain) best.chain = st.maxChain;
      best.games = (best.games || 0) + 1;
      if ((st.mode === 'ai' || st.story) && win) best.wins = (best.wins || 0) + 1;
      writeBest(best);
      this.best = best;
      /* 스토리 토너먼트 진행 */
      if (st.story && win) {
        const prog = readStory();
        if (prog.beaten.indexOf(st.storyOpp) < 0) prog.beaten.push(st.storyOpp);
        prog.round = Math.max(prog.round, st.storyRound + 1);
        if (prog.round >= STORY.length) prog.cleared = true;
        writeStory(prog);
        st.storyCleared = true;
      }
      const bonus = st.story && win ? 60 + st.storyRound * 40 : 0;
      S.addCoins(10 + st.quizCorrect * 3 + (win ? 30 : 0) + bonus);
      S.addExp(20 + st.quizCorrect * 5 + (win ? 20 : 0) + (bonus ? 30 : 0));
      S.record(st.subject, 'm2', st.score);
      S.save();
      if (win) SND.fanfare(); else SND.wrong();
      this.render();
      /* 스토리: 클리어 후 만담 컷신 (스킵 가능) */
      if (st.story && win) {
        const sel = STORY[st.storyRound];
        if (sel && sel.post && sel.post.length) {
          if (st.cutT) clearTimeout(st.cutT);
          st.cutT = setTimeout(function () {
            if (PUZ.st === st) PUZ.showCutscene(sel.post, function () { PUZ.render(); });
          }, 650);
        }
      }
    },

    /* ══════════════════════════════════════════════════════
       문제 답
       ══════════════════════════════════════════════════════ */
    answer: function (i, btn) {
      const st = this.st;
      if (!st || st.answered || st.over) return;
      const it = st.item;
      st.answered = true;
      st.quizDone++;
      const good = i === it.a;
      if (good) {
        st.quizCorrect++;
        st.charge++;
        st.score += 30;
        SND.correct();
        if (btn) btn.classList.add('ok');
        if (st.charge >= 3) {
          st.charge = 0;
          st.fever = 2;
          st.msg = '🔥 피버! 아래 두 줄을 지우고 다음 조각이 무지개가 돼요!';
          for (let x = 0; x < COLS; x++) { st.board[(ROWS - 1) * COLS + x] = -1; st.board[(ROWS - 2) * COLS + x] = -1; }
          st.score += 300;
          const ff = document.createElement('div'); ff.className = 'fever-flash'; document.body.appendChild(ff);
          setTimeout(function () { ff.remove(); }, 700);
        } else {
          st.msg = '스킬 발동! 피버 게이지 ' + st.charge + '/3';
        }
        st.cutPending = true;
        if (st.mode === 'ai') this.attackAI(1);
      } else {
        st.charge = Math.max(0, st.charge - 1);
        st.msg = '아쉬워요… 방해 줄이 올라왔어요.';
        SND.wrong();
        if (btn) btn.classList.add('bad');
        const opts = document.querySelectorAll('#pzOpts .bq-opt');
        if (opts[it.a]) opts[it.a].classList.add('ok');
        S.addWrong(st.subject, { q: it.q, why: it.why }, '');
        this.garbage(1);
      }
      S.addDailyExp(good ? 4 : 0);
      S.addExp(good ? 4 : 0);
      this.render();
      const self = this;
      setTimeout(function () { if (!self.st) return; self.nextItem(); self.render(); }, 760);
    },

    skillCut: function () {
      const wrap = document.querySelector('.pz2-wrap');
      if (!wrap || !this.st) return;
      const st = this.st;
      const me = charaOf(st.chara);
      const words = me.cutins || [];
      const sk = (st.skillFx && st.skillFx.name) || words[Math.min(words.length - 1, Math.max(0, (st.maxChain || 1) - 1))] || '스킬!';
      st.skillFx = null;
      /* 다음 render 에서도 살아남도록 상태로 들고 있는다(방해 공격이 곧바로 render 를 다시 부른다) */
      st.cutShow = { id: me.id, name: me.name, word: sk, rule: st.rule,
        sub: st.rule === 'skill' ? '상대 HP를 깎았어요!' : st.maxChain > 1 ? st.maxChain + '연쇄 찬스!' : '상대에게 방해 블록!',
        until: Date.now() + 1500 };
      const self = this;
      if (this.cutT) clearTimeout(this.cutT);
      this.cutT = setTimeout(function () { if (self.st) { if (self.st.cutShow) self.st.cutShow = null; self.render(); } }, 1520);
      this.render();
    },

    /* ══════════════════════════════════════════════════════
       만담 컷신 — 층 시작 전·클리어 후 (건너뛰기 가능)
       ══════════════════════════════════════════════════════ */
    showCutscene: function (lines, done) {
      const st = this.st || {};
      const old = document.querySelector('.pz2-cine');
      if (old) old.remove();
      const me = charaOf(st.chara || (this.setup && this.setup.chara) || 'ringo');
      const tier = tierOf(st.floor || 1);
      const otherId = (function () {
        for (let i = 0; i < lines.length; i++) {
          const w = lines[i][0];
          if (w && w !== 'me' && w !== 'narr') return w;
        }
        return st.oppChara || 'amitie';
      })();
      const other = charaOf(otherId);
      const node = document.createElement('div');
      node.className = 'pz2-cine';
      node.innerHTML =
        '<div class="cine-bg" style="background-image:url(\'' + bgOf(tier.id) + '\')"></div>' +
        '<div class="cine-shade"></div>' +
        '<div class="cine-top"><span class="tag" style="background:' + tier.tone + ';color:' + tier.ink + '">🎬 ' + esc(tier.name) + ' · ' + (st.floor || 1) + '층</span>' +
        '<button class="skip" id="cineSkip">건너뛰기 ▶</button></div>' +
        '<div class="cine-cast">' +
        '<div class="who me" data-who="' + me.id + '"><span class="pic" style="background-image:url(\'' + picFullOf(me.id) + '\')"></span><b>' + esc(me.name) + '</b></div>' +
        '<div class="who foe" data-who="' + other.id + '"><span class="pic" style="background-image:url(\'' + picFullOf(other.id) + '\')"></span><b>' + esc(other.name) + '</b></div>' +
        '</div>' +
        '<div class="cine-box"><b class="nm"></b><p class="tx"></p>' +
        '<span class="hint"><span class="pg"></span> · 화면을 누르면 계속 <b>▸</b></span></div>';
      const host = document.querySelector('.pz2-wrap') || document.body;
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      host.appendChild(node);
      let idx = 0;
      const self = this;
      function paint() {
        const ln = lines[idx] || ['narr', ''];
        const w = ln[0];
        const sp = (!w || w === 'me') ? me : (w === 'narr' ? null : charaOf(w));
        const nm = node.querySelector('.cine-box .nm');
        const tx = node.querySelector('.cine-box .tx');
        nm.textContent = sp ? sp.name : '나레이션';
        nm.style.background = sp ? sp.accent : '#8FA6CC';
        tx.textContent = ln[1];
        node.querySelector('.cine-box .pg').textContent = (idx + 1) + ' / ' + lines.length;
        node.querySelectorAll('.cine-cast .who').forEach(function (el) {
          el.classList.toggle('on', !!sp && el.dataset.who === sp.id);
          el.classList.toggle('dim', !!sp && el.dataset.who !== sp.id);
        });
      }
      function finish() {
        node.classList.add('out');
        setTimeout(function () { node.remove(); }, 220);
        if (done) done();
      }
      function next() {
        idx++;
        if (idx >= lines.length) { finish(); return; }
        paint();
        if (window.SND) SND.tap && SND.tap();
      }
      node.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('#cineSkip')) { finish(); return; }
        next();
      });
      paint();
      if (window.SND) SND.ok && SND.ok();
    },

    /* 친구와 룰·캐릭터 맞추기 */
    mpCfg: function (m) {
      const st = this.st;
      if (!st || !m) return;
      if (m.rule) st.rule = m.rule;
      if (m.chara) st.oppChara = m.chara;
      if (m.kind) st.kind = m.kind;
      st.msg = '친구와 같은 룰(' + ((T2 && T2.ruleById(st.rule)) || { name: st.rule }).name + ')로 맞췄어요';
      this.render();
    },

    /* ══════════════════════════════════════════════════════
       화면
       ══════════════════════════════════════════════════════ */
    /* 보드 한 칸 크기 — 폰은 예전 그대로, 태블릿·PC는 화면에 꽉 차게.
       무대(.pz2-stage)가 이미 그려져 있으면 실제 남는 공간을 재고,
       첫 렌더(무대가 아직 없을 때)에는 화면 크기로 어림한다. */
    cellPx: function () {
      const wide = window.matchMedia('(min-width: 600px)').matches;
      const stage = document.querySelector('.pz2-stage');
      if (wide && stage && stage.clientHeight > 160) {
        const cs = getComputedStyle(stage);
        const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
        const padY = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
        const gap = parseFloat(cs.columnGap || cs.gap) || 0;
        const side = stage.querySelector('.pz2-side');
        const sideW = side ? (side.getBoundingClientRect().width || 0) : 0;
        const availW = stage.clientWidth - padX - sideW - gap;
        const availH = stage.clientHeight - padY - 18;
        const c = Math.floor(Math.min(availW / COLS, availH / ROWS));
        if (c >= 18) return Math.min(96, c);
      }
      if (wide) {
        /* 첫 렌더 어림 — top/chips/bottom 이 차지하는 높이를 대충 빼 둔다 */
        const land = window.innerWidth > window.innerHeight;
        const sideW = Math.min(220, Math.max(160, Math.round(window.innerWidth * 0.22)));
        const bottom = land ? 0 : 250;
        const col2 = land && window.innerWidth >= 820 ? 360 : 0;
        const availH = window.innerHeight - 130 - bottom;
        const availW = window.innerWidth - col2 - sideW - 64;
        const c = Math.floor(Math.min(availW / COLS, availH / ROWS));
        if (c >= 18) return Math.min(96, c);
      }
      const vw = Math.min(window.innerWidth || 390, 430);
      const side = 104;
      return Math.max(18, Math.min(38, Math.floor((vw - side - 26) / COLS)));
    },

    render: function () {
      const st = this.st;
      if (!st) return;
      const cell = this.cellPx();
      const it = st.item;
      const isAi = st.mode === 'ai';
      const best = this.best || readBest();
      const me = charaOf(st.chara), foe = charaOf(st.oppChara);
      const ruleInfo = (T2 && T2.ruleById(st.rule)) || { name: st.rule, full: st.rule };
      const showSkills = st.rule === 'skill';
      const faceCss = function (idx) {
        const f = FACE[idx % FACE.length];
        const src = faceSrc(f.id);
        return src ? 'background-image:url(' + src + ');background-size:250%;background-position:50% 14%;' : faceCssOf(idx);
      };
      /* 작은 미리보기 칸에서도 얼굴이 또렷하게 (단순 얼굴 그림) */
      const faceMini = function (idx) { return faceCssOf(idx); };
      const preview = function (p) {
        if (!p) return '<span style="font-size:9px;color:#5A6A90">—</span>';
        if (p.kind === 'tetro') {
          const cells = PUZ.rotateCells(p.shape, 0);
          return '<div style="display:grid;grid-template-columns:repeat(4,9px);grid-template-rows:repeat(2,9px);gap:1px">' +
            Array.from({ length: 8 }).map(function (_, i) {
              const x = i % 4, y = Math.floor(i / 4);
              const on = cells.some(function (c) { return c[0] === x && c[1] === y; });
              return '<i style="display:block;border-radius:2px;' + (on ? faceMini(p.tc || 0) : 'background:transparent') + '"></i>';
            }).join('') + '</div>';
        }
        return '<div class="mini"><span class="pyd" style="' + faceMini(p.b) + '"></span><span class="pyd" style="' + faceMini(p.a) + '"></span></div>';
      };
      const holdHtml = st.hold ? (st.hold.kind === 'tetro'
        ? '<div class="mini row">' + PUZ.rotateCells(st.hold.shape, 0).map(function () { return '<i class="tqd" style="' + faceMini(st.hold.tc || 0) + '"></i>'; }).join('') + '</div>'
        : '<div class="mini"><span class="pyd" style="' + faceMini(st.hold.b) + '"></span><span class="pyd" style="' + faceMini(st.hold.a) + '"></span></div>')
        : '<span style="font-size:9px;color:#5A6A90">—</span>';
      const mePic = picOf(me.id);
      const oppPic = picOf(foe.id);
      const modeLabel = st.story ? STORY[st.storyRound].name : isAi ? '자유 대전' : '1인 기록';
      const hpPct = Math.max(0, Math.min(100, st.hp / st.maxHp * 100));
      const aiHpPct = Math.max(0, Math.min(100, st.aiHp / (st.aiMaxHp || 100) * 100));
      const swapLeft = Math.ceil(Math.max(0, st.swapLeft) / 1000);
      const skillsHtml = (me.skills || []).map(function (k, i) {
        const can = st.smp >= k.cost && !st.over;
        return '<button class="pz-skill' + (can ? '' : ' off') + '" data-skill="' + i + '">' +
          '<b>' + esc(k.name) + '</b><small>MP ' + k.cost + '</small></button>';
      }).join('');

      $('#scr-puzzle').innerHTML =
        '<div class="pz2-wrap pz2-t-' + st.tierId + (st.fever > 0 ? ' fever' : '') + (st.shake > 0 ? ' shake' : '') + '">' +
        '<div class="pz2-bg" style="background-image:url(\'' + bgOf(st.tierId) + '\')"></div>' +
        '<div class="pz2-tint"></div>' +
        '<div class="pz2-top">' +
        '<button class="pz2-back" id="pzQuit" aria-label="나가기">‹</button>' +
        '<button class="pz2-back" id="pzSaveExit" aria-label="저장하고 나가기" title="저장하고 나가기">💾</button>' +
        '<div class="pz2-title"><b>PUYO &amp; TETRIS 2S</b><small>' + esc(st.tierName) + ' · ' + esc(modeLabel) +
        ' · ' + (isAi ? 'vs ' + esc(st.oppName) : '1인 기록') + ' · ' + DIFFS[st.diff].name + '</small></div>' +
        '<div class="pz2-score">' + st.score + '<small>' + (isAi ? 'SCORE' : 'BEST ' + best.score) + '</small></div>' +
        '</div>' +
        '<div class="pz2-chips">' +
        '<span class="pz-chip rule-' + st.rule + '">' + esc(ruleInfo.full || ruleInfo.name) + '</span>' +
        (st.rule === 'swap' ? '<span class="pz-chip sw">' + (st.swapPhase === 'tetro' ? '◆ 테트리스 판' : '● 뿌요 판') + ' · ' + swapLeft + '초</span>' : '') +
        (st.rule === 'skill' ? '<span class="pz-chip">🛡️ 실드 ' + (st.shield || 0) + '</span>' : '') +
        (st.rule === 'party' ? '<span class="pz-chip">⭐ 보너스 · 💣 폭발 · 🪞 반사 · ⏩ 가속</span>' : '') +
        '</div>' +
        (st.rule === 'skill' ?
          '<div class="pz2-hpbars">' +
          '<div class="hp me"><span>' + esc(me.name) + '</span><i style="width:' + hpPct + '%"></i><b>' + Math.round(st.hp) + '</b></div>' +
          '<div class="hp foe"><span>' + esc(foe.name) + '</span><i style="width:' + aiHpPct + '%"></i><b>' + Math.round(st.aiHp) + '</b></div>' +
          '</div>' : '') +
        '<div class="pz2-stage pz2-stage-duo' + (st.attackFx > 0 ? ' attack' : '') + '">' +
        '<div class="pz2-me"><span class="pic" style="background-image:url(\'' + mePic + '\')"></span><b>' + esc(me.name) + '</b></div>' +
        '<div class="pz2-boardbox"><div class="pz2-frameglow"></div><div class="pz2-frame"></div>' +
        '<canvas id="pzCv"></canvas>' +
        '<span class="pz2-wave">' + (st.wave === 'tetro' ? '◆ TETROMINO' : '● PUYO') + '</span>' +
        (st.fx ? '<div class="pz2-pop"><b>' + (st.fx.chain > 1 ? st.fx.chain + ' 연쇄!' : '클리어!') + '</b>' +
          (st.fx.word ? '<em>' + esc(st.fx.word) + '</em>' : '') + '<span>+' + st.fx.gain + '</span></div>' : '') +
        (st.swapFx > 0 ? '<div class="pz2-swapfx">' + (st.swapPhase === 'tetro' ? '◆ 테트리스 판!' : '● 뿌요 판!') + '</div>' : '') +
        '<div class="pz2-name">' + esc(me.name) + '</div>' +
        '</div>' +
        '<div class="pz2-side">' +
        '<div class="pz2-box"><div class="lbl">HOLD</div>' + holdHtml + '</div>' +
        '<div class="pz2-box"><div class="lbl">NEXT</div>' + preview(st.next) + '<div class="lbl" style="margin-top:2px">NEXT</div>' + preview(st.next2) + '</div>' +
        '<div class="pz2-stat"><span>CHAIN <b>' + st.maxChain + '</b></span><span>FEVER <b>' + (st.fever > 0 ? 'MAX' : st.charge + '/3') + '</b></span>' +
        '<div class="pz2-fever"><i style="width:' + (st.fever > 0 ? 100 : st.charge / 3 * 100) + '%"></i></div></div>' +
        (isAi ?
          '<div class="pz2-ai">' +
          '<div class="ai-head"><span class="pic" style="background-image:url(\'' + oppPic + '\')"></span>' +
          '<div class="ai-nm">VS ' + esc(st.oppName) + '</div>' +
          '<div class="ai-hp"><i style="width:' + Math.max(0, Math.min(100, st.ai.garbage)) + '%"></i></div></div>' +
          '<canvas id="pzAiCv"></canvas>' +
          '<div class="ai-foot">' + (st.ai.alive ? (st.rule === 'skill' ? 'HP ' + Math.round(st.aiHp) : 'AI 보드') : 'K.O.') + '</div>' +
          '</div>' : '<div class="pz2-solo">🏆<br>BEST<br><b>' + best.score + '</b></div>') +
        '</div>' +
        '</div>' +
        (st.cutShow && st.cutShow.until > Date.now()
          ? '<div class="pz2-cut char-' + st.cutShow.id + '"><div class="pic" style="background-image:url(\'' + picOf(st.cutShow.id) + '\')"></div>' +
            '<div class="tx"><b>' + esc(st.cutShow.name) + '</b><span>' + esc(st.cutShow.word) + ' · ' + esc(st.cutShow.sub) + '</span></div></div>' : '') +
        '<div class="pz2-bottom">' +
        (showSkills && skillsHtml ? '<div class="pz2-skills">' + skillsHtml + '</div>' : '') +
        (st.partyFx > 0 && st.partyLog ? '<div class="pz2-partylog">' + esc(st.partyLog) + '</div>' : '') +
        '<div class="pz2-ctrls">' +
        '<button data-pz="left">◀</button><button data-pz="down">▼</button><button data-pz="right">▶</button>' +
        '<button class="drop" data-pz="drop">⤓</button><button data-pz="rot">↻</button><button data-pz="hold">▣</button>' +
        '</div>' +
        (it && !st.over ? '<div class="pz2-quiz">' +
          '<div class="qh"><b>' + esc(st.subject === 'mix' ? (it.subjectName || '전과목') : '문제') + '</b><span>' + esc(it.q) + '</span></div>' +
          '<div class="bq-opts" id="pzOpts">' + it.opts.map(function (o, i) {
            return '<button class="bq-opt" data-i="' + i + '">' + esc(o) + '</button>';
          }).join('') + '</div></div>' : '') +
        '</div>' +
        (st.over ? this.endOverlay(best) : '') +
        '</div>';

      /* 화면에 그려진 뒤의 실제 무대 크기로 다시 계산해 보드를 꽉 채운다 */
      this.drawBoard(this.cellPx() || cell);
      if (isAi) this.renderAiBoard();
      this.bindGame();
      if (st.cutPending) { st.cutPending = false; this.skillCut(); }
      if (st.fx) setTimeout(function () { if (PUZ.st) { PUZ.st.fx = null; PUZ.render(); } }, 820);
      if (window.TK) TK.render();
    },

    endOverlay: function (best) {
      const st = this.st;
      const win = st.result === 'win';
      if (st.story) {
        const prog = readStory();
        const nextRound = Math.min(st.storyRound + 1, STORY.length - 1);
        const isFinal = st.storyRound >= STORY.length - 1;
        const title = win ? (isFinal && prog.cleared ? '🏆 우승!' : 'WIN!') : 'LOSE…';
        const sub = win
          ? (isFinal && prog.cleared ? '스토리 토너먼트 전승 우승! 모든 관장과 사천왕을 이겼어요'
            : STORY[st.storyRound].name + ' 돌파! ' + st.oppName + '을(를) 이겼다!')
          : st.oppName + '에게 졌다… 다시 도전해 봐요';
        const btns = (win && !isFinal)
          ? '<button id="pzNextRound">다음 라운드 — ' + STORY[nextRound].name + '</button><button class="alt" id="pzRetry">다시 도전</button><button class="alt" id="pzQuit2">나가기</button>'
          : '<button id="pzRetry">다시 도전</button><button class="alt" id="pzQuit2">나가기</button>';
        return '<div class="pz2-over"><b>' + title + '</b><span>' + sub + '</span>' +
          '<span style="font-size:11px;color:#9FE8FF">진행 ' + Math.min(prog.round, STORY.length) + '/' + STORY.length + ' · 최고 점수 ' + best.score + ' · 승리 ' + (best.wins || 0) + '</span>' +
          '<div class="btns">' + btns + '</div></div>';
      }
      const title = st.mode === 'solo' ? 'RECORD' : (win ? 'WIN!' : 'LOSE…');
      const sub = st.mode === 'solo'
        ? '점수 ' + st.score + '점 · 최고 연쇄 ' + st.maxChain
        : (win ? st.oppName + '을(를) 이겼다!' : st.oppName + '에게 졌다…');
      return '<div class="pz2-over"><b>' + title + '</b><span>' + sub + '</span>' +
        '<span style="font-size:11px;color:#9FE8FF">최고 점수 ' + best.score + ' · 최고 연쇄 ' + best.chain + ' · 승리 ' + (best.wins || 0) + '</span>' +
        '<div class="btns"><button id="pzRetry">다시 도전</button><button class="alt" id="pzQuit2">나가기</button></div></div>';
    },

    bindGame: function () {
      const st = this.st;
      const self = this;
      $('#pzQuit').addEventListener('click', function () { self.quit(); });
      const pse = $('#pzSaveExit');
      if (pse) pse.addEventListener('click', function () {
        SND.tap();
        window.PUZZLE.saveNow();
        if (window.UI) UI.toast('💾 저장했어요 — 게임 선택 화면으로 돌아갑니다');
        setTimeout(function () {
          if (window.NAV && NAV.home) NAV.home(); else window.PUZZLE.quit();
        }, 200);
      });
      if ($('#pzQuit2')) $('#pzQuit2').addEventListener('click', function () { self.quit(); });
      if ($('#pzRetry')) $('#pzRetry').addEventListener('click', function () {
        SND.tap();
        if (st.story) self.setup = Object.assign({}, self.setup, { mode: 'story', diff: st.diff, storyRound: st.storyRound, storyOpp: st.storyOpp });
        else if (st.mode === 'ai') self.setup = { mode: 'ai', diff: st.diff, opp: st.oppKey, kind: st.kind };
        else self.setup = { mode: 'solo', diff: st.diff, opp: st.oppKey, kind: st.kind };
        self.begin();
      });
      if ($('#pzNextRound')) $('#pzNextRound').addEventListener('click', function () {
        SND.tap();
        const nr = Math.min(st.storyRound + 1, STORY.length - 1);
        self.setup = Object.assign({}, self.setup, { mode: 'story', diff: st.diff, storyRound: nr, storyOpp: STORY[nr].opps[0] });
        self.begin();
      });
      /* 화면 버튼 — 좌우·아래는 누르고 있으면 계속, 회전·드롭·홀드는 한 번 누를 때마다
         document 위임 처리로만 동작한다(두 번 처리 방지). touch-action:none 으로
         더블탭 확대·스크롤·고스트 클릭을 막는다. */
      if (!this._holdBound) {
        this._holdBound = true;
        const self2 = this;
        let lastAct = { a: '', t: 0 };
        const doAct = function (a, b) {
          if (!self2.st || !self2.st.running || self2.st.over) return false;
          if (a === 'left') { self2.holdMove(-1); self2.startRepeat(-1); }
          else if (a === 'right') { self2.holdMove(1); self2.startRepeat(1); }
          else if (a === 'down') { self2.holdMove(2); self2.startRepeat(2); }
          else if (a === 'rot') { self2.rotate(); self2.startRotRepeat(); }
          else if (a === 'drop') { self2.stopRepeat(); self2.down(true); }
          else if (a === 'hold') { self2.stopRepeat(); self2.holdPiece(); }
          else return false;
          return true;
        };
        document.addEventListener('pointerdown', function (e) {
          const b = e.target && e.target.closest ? e.target.closest('[data-pz]') : null;
          if (!b) return;
          const a = b.dataset.pz;
          e.preventDefault(); e.stopPropagation();
          if (b.setPointerCapture) { try { b.setPointerCapture(e.pointerId); } catch (err) { } }
          lastAct = { a: a, t: performance.now() };
          doAct(a, b);
        }, true);
        /* 마우스 클릭만 오는 환경(포인터 이벤트가 없는 브라우저) 대비 — 바로 앞 pointerdown 은 건너뛴다 */
        document.addEventListener('click', function (e) {
          const b = e.target && e.target.closest ? e.target.closest('[data-pz]') : null;
          if (!b) return;
          const a = b.dataset.pz;
          if (lastAct.a === a && performance.now() - lastAct.t < 400) return;
          e.preventDefault(); e.stopPropagation();
          doAct(a, b);
        }, true);
        ['pointerup', 'pointercancel', 'pointerout', 'pointerleave'].forEach(function (ev) {
          document.addEventListener(ev, function () { self2.stopRepeat(); }, true);
        });
        /* 터치 스크롤·줌 방지 */
        document.addEventListener('touchstart', function (e) {
          const b = e.target && e.target.closest ? e.target.closest('[data-pz]') : null;
          if (b) e.preventDefault();
        }, { passive: false, capture: true });
        document.addEventListener('contextmenu', function (e) {
          if (e.target && e.target.closest && e.target.closest('[data-pz]')) e.preventDefault();
        }, true);
        window.addEventListener('blur', function () { self2.stopRepeat(); });
      }
      if (st.item && !st.over) document.querySelectorAll('#pzOpts .bq-opt').forEach(function (b) {
        b.addEventListener('click', function () { self.answer(parseInt(b.dataset.i, 10), b); });
      });
      document.querySelectorAll('[data-skill]').forEach(function (b) {
        b.addEventListener('click', function () { self.useSkill(parseInt(b.dataset.skill, 10)); });
      });
    },

    renderHud: function () {
      if (!this.st || !this.st.running) return;
      const score = document.querySelector('.pz2-score');
      if (score) score.innerHTML = this.st.score + '<small>' + (this.st.mode === 'ai' ? 'SCORE' : 'BEST ' + (this.best || readBest()).score) + '</small>';
      const chain = document.querySelector('.pz2-col .pz2-box:nth-child(3) div[style*="font-size:14px"]');
      if (chain) chain.textContent = this.st.maxChain;
      const aiHp = document.querySelector('.ai-hp i');
      if (aiHp) aiHp.style.width = (this.st.rule === 'skill'
        ? Math.max(0, Math.min(100, this.st.aiHp / (this.st.aiMaxHp || 100) * 100))
        : Math.max(0, Math.min(100, this.st.ai.garbage))) + '%';
    },

    /* ── 내 보드 ─────────────────────────────────────── */
    drawBoard: function (cell) {
      const st = this.st;
      const cv = $('#pzCv');
      if (!cv) return;
      const dpr = boardDpr();
      const W = COLS * cell, H = ROWS * cell;
      /* 같은 크기면 캔버스를 다시 만들지 않는다(매 틱 메모리 재할당 방지) */
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      }
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.paintBoard(ctx, st.board, cell, { active: true });
    },

    renderAiBoard: function () {
      const st = this.st;
      const cv = $('#pzAiCv');
      if (!cv || !st || !st.ai) return;
      const aiMax = window.matchMedia('(min-width: 600px)').matches ? 22 : 12;
      const cell = Math.max(7, Math.min(aiMax, Math.round((cv.parentNode.clientWidth - 10) / COLS)));
      const dpr = boardDpr();
      const W = COLS * cell, H = ROWS * cell;
      if (cv.width !== Math.round(W * dpr)) {
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        cv.style.width = W + 'px'; cv.style.height = H + 'px';
      }
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.paintBoard(ctx, st.ai.board, cell, { active: false, ai: true });
    },

    paintBoard: function (ctx, board, cell, opt) {
      const st = this.st;
      const W = COLS * cell, H = ROWS * cell;
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0B1236'); bg.addColorStop(1, '#131A3E');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(120, 200, 255, .10)'; ctx.lineWidth = 1;
      for (let x = 1; x < COLS; x++) { ctx.beginPath(); ctx.moveTo(x * cell, 0); ctx.lineTo(x * cell, H); ctx.stroke(); }
      for (let y = 1; y < ROWS; y++) { ctx.beginPath(); ctx.moveTo(0, y * cell); ctx.lineTo(W, y * cell); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255, 80, 120, .10)';
      ctx.fillRect(0, (ROWS - 2) * cell, W, cell * 2);

      // 위험 상태 판정
      let maxH = 0;
      for (let x = 0; x < COLS; x++) {
        for (let y = 0; y < ROWS; y++) if (board[y * COLS + x] >= 0) { maxH = Math.max(maxH, ROWS - y); break; }
      }
      const danger = maxH >= 9;
      const groups = this.groupIndex(board);
      const comboOn = (st && st.exprTimer > 0) || (st && st.chain > 1);
      const feverOn = !!(st && st.fever > 0);
      // 한 줄이 한 칸만 남았을 때도 기대 표정
      let nearRow = false;
      for (let y = 0; y < ROWS; y++) {
        let n = 0;
        for (let x = 0; x < COLS; x++) if (board[y * COLS + x] >= 0) n++;
        if (n === COLS - 1) { nearRow = true; break; }
      }
      const mood = danger ? 'panic' : (feverOn || comboOn) ? 'happy' : nearRow ? 'excited' : 'normal';

      if (opt.active && st && st.piece && !st.over) {
        let ghost = Object.assign({}, st.piece);
        let guard = 0;
        while (guard++ < ROWS) {
          const np = Object.assign({}, ghost, { y: ghost.y + 1 });
          if (this.blocked(np, board)) break;
          ghost = np;
        }
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(255, 255, 255, .38)'; ctx.lineWidth = 1.5;
        this.pieceCells(ghost).forEach(function (c) {
          if (c.y < 0) return;
          ctx.strokeRect(c.x * cell + 2.5, c.y * cell + 2.5, cell - 5, cell - 5);
        });
        ctx.restore();
      }

      this.drawLinks(ctx, board, cell);
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const v = board[y * COLS + x];
          if (v < 0) continue;
          const expr = v === 5 ? 'grumble' : (danger || feverOn || comboOn || nearRow) ? mood : (groups[y * COLS + x] ? 'excited' : 'normal');
          this.drawCell(ctx, x, y, cell, v, false, expr, opt.ai);
        }
      }
      if (opt.active && st && st.piece && !st.over) {
        const self = this;
        this.pieceCells(st.piece).forEach(function (c) {
          if (c.y < 0) return;
          const v = st.piece.rainbow ? 99 : c.v;
          self.drawCell(ctx, c.x, c.y, cell, v, true, danger ? 'panic' : feverOn ? 'happy' : 'normal', false);
        });
      }
      ctx.fillStyle = 'rgba(255,255,255,.035)';
      for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);
    },

    drawLinks: function (ctx, board, cell) {
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const v = board[y * COLS + x];
          if (v < 0 || v >= 5) continue;
          const col = COLORS[v];
          [1, 0].forEach(function (d) {
            const nx = x + (d === 0 ? 1 : 0), ny = y + (d === 1 ? 1 : 0);
            if (nx >= COLS || ny >= ROWS) return;
            if (board[ny * COLS + nx] !== v) return;
            ctx.fillStyle = col;
            const cx = (x + .5) * cell, cy = (y + .5) * cell;
            const r = cell * .36;
            if (d === 0) ctx.fillRect(cx + r * .4, cy - r * .55, cell * .2, r * 1.1);
            else ctx.fillRect(cx - r * .55, cy + r * .4, r * 1.1, cell * .2);
          });
        }
      }
    },

    faceImg: function (idx) {
      const f = FACE[idx % FACE.length];
      return IMGS[f.id] || null;
    },

    /* 얼굴 그림 한 장을 원/사각형에 꽉 차게 그린다 (얼굴 중심 기준) */
    paintHead: function (ctx, im, f, dx, dy, dw, dh) {
      const iw = im.width, ih = im.height;
      const s = Math.max(8, f.zoom * Math.min(iw, ih));
      let sx = f.fx * iw - s / 2, sy = f.fy * ih - s / 2;
      sx = Math.min(Math.max(0, sx), Math.max(0, iw - s));
      sy = Math.min(Math.max(0, sy), Math.max(0, ih - s));
      ctx.drawImage(im, sx, sy, Math.min(s, iw), Math.min(s, ih), dx, dy, dw, dh);
    },

    /* 표정 글리프 — 눈 모양만 바꿔 끼우고, 작은 기호로 감정을 더한다.
       (입은 원래 그림의 미소를 살려 두어 얼굴이 망가지지 않게) */
    exprGlyph: function (ctx, cx, cy, r, expr) {
      if (!expr || expr === 'normal') return;
      const INK = '#2A1236', HALO = 'rgba(255,255,255,.97)';
      const eyeY = cy + r * .02, ex = r * .32;
      const lw = Math.max(1.8, r * .13);
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const line = function (x1, y1, x2, y2, w) {
        ctx.lineWidth = (w || lw) + 2.8; ctx.strokeStyle = HALO;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.lineWidth = (w || lw); ctx.strokeStyle = INK;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      };
      const star = function (x, y, rad) {
        for (let pass = 0; pass < 2; pass++) {
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + i * Math.PI / 5;
            const rr = i % 2 ? rad * .44 : rad * (pass ? 1 : 1.16);
            const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
            if (!i) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          if (!pass) { ctx.fillStyle = HALO; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = HALO; ctx.stroke(); }
          else { ctx.fillStyle = '#FFE45C'; ctx.fill(); ctx.lineWidth = Math.max(1.1, r * .07); ctx.strokeStyle = '#8A5B00'; ctx.stroke(); }
        }
      };
      const drop = function (x, y, s) {
        ctx.beginPath();
        ctx.moveTo(x, y - s);
        ctx.quadraticCurveTo(x + s * .62, y, x, y + s * .38);
        ctx.quadraticCurveTo(x - s * .62, y, x, y - s);
        ctx.fillStyle = '#8FE3FF'; ctx.fill();
        ctx.lineWidth = Math.max(.9, r * .05); ctx.strokeStyle = '#2E7FA8'; ctx.stroke();
      };

      if (expr === 'excited') {
        star(cx - ex, eyeY, r * .22);
        star(cx + ex, eyeY, r * .22);
        ctx.fillStyle = '#FFE066'; ctx.strokeStyle = HALO; ctx.lineWidth = 2.2;
        [[-.66, -.36], [.66, -.36], [0, -.62]].forEach(function (p, i) {
          ctx.beginPath(); ctx.arc(cx + r * p[0], cy + r * p[1], r * (i === 2 ? .06 : .085), 0, 6.3); ctx.stroke();
        });
      } else if (expr === 'happy') {
        [-1, 1].forEach(function (s) {
          line(cx + s * ex - r * .15, eyeY + r * .08, cx + s * ex, eyeY - r * .14);
          line(cx + s * ex, eyeY - r * .14, cx + s * ex + r * .15, eyeY + r * .08);
        });
        ctx.fillStyle = 'rgba(255,110,150,.45)';
        ctx.beginPath(); ctx.arc(cx - r * .58, cy + r * .24, r * .12, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + r * .58, cy + r * .24, r * .12, 0, 6.3); ctx.fill();
        ctx.font = '900 ' + Math.max(9, r * .60) + 'px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 3; ctx.strokeStyle = HALO;
        ctx.strokeText('♪', cx + r * .58, cy - r * .58);
        ctx.fillStyle = '#FFD84D';
        ctx.fillText('♪', cx + r * .58, cy - r * .58);
      } else if (expr === 'panic') {
        [-1, 1].forEach(function (s) {
          line(cx + s * ex - r * .17, eyeY - r * .12, cx + s * ex + r * .12, eyeY + r * .02, Math.max(1.8, lw * .85));
          line(cx + s * ex + r * .12, eyeY + r * .02, cx + s * ex - r * .17, eyeY + r * .16, Math.max(1.8, lw * .85));
        });
        drop(cx + r * .56, cy - r * .44, r * .19);
        drop(cx - r * .62, cy - r * .22, r * .12);
        ctx.fillStyle = 'rgba(150,210,255,.16)';
        ctx.beginPath(); ctx.arc(cx, cy, r * .86, 0, 6.3); ctx.fill();
      } else if (expr === 'grumble') {
        [-1, 1].forEach(function (s) {
          line(cx + s * ex - r * .18, eyeY - r * .17, cx + s * ex + r * .13, eyeY - r * .01, lw * .9);
          line(cx + s * ex - r * .13, eyeY + r * .13, cx + s * ex + r * .13, eyeY + r * .13, lw * .7);
        });
        ctx.strokeStyle = '#E8463C'; ctx.lineWidth = Math.max(1.8, r * .12);
        [0, 1, 2].forEach(function (i) {
          const a = i * Math.PI / 2 + .4;
          ctx.beginPath();
          ctx.moveTo(cx + r * .52 + Math.cos(a) * r * .06, cy - r * .48 + Math.sin(a) * r * .06);
          ctx.lineTo(cx + r * .52 + Math.cos(a) * r * .16, cy - r * .48 + Math.sin(a) * r * .16);
          ctx.stroke();
        });
      }
      ctx.restore();
    },

    /* 그림이 없을 때도 얼굴을 그린다 (모든 블록에 포켓몬 얼굴 보장) */
    drawFallbackFace: function (ctx, cx, cy, r, idx, baseOv, darkOv) {
      const i = ((idx % COLORS.length) + COLORS.length) % COLORS.length;
      const base = baseOv || COLORS[i], dk = darkOv || DARK[i];
      const longEar = i === 3, fin = (i === 1 || i === 5);
      ctx.save();
      ctx.fillStyle = dk;
      const ex = r * .52, earY = cy - r * .62;
      if (longEar) {
        ctx.beginPath(); ctx.ellipse(cx - ex, earY - r * .18, r * .16, r * .30, -.35, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx + ex, earY - r * .18, r * .16, r * .30, .35, 0, 6.3); ctx.fill();
      } else if (fin) {
        ctx.beginPath(); ctx.moveTo(cx - ex, cy - r * .55); ctx.lineTo(cx - ex - r * .26, cy - r * .98); ctx.lineTo(cx - ex + r * .18, cy - r * .80); ctx.fill();
        ctx.beginPath(); ctx.moveTo(cx + ex, cy - r * .55); ctx.lineTo(cx + ex + r * .26, cy - r * .98); ctx.lineTo(cx + ex - r * .18, cy - r * .80); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(cx - ex, earY, r * .26, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + ex, earY, r * .26, 0, 6.3); ctx.fill();
      }
      // 눈
      const eyeY = cy - r * .08, ey = r * .30;
      ctx.fillStyle = '#fff';
      [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.ellipse(cx + s * ey, eyeY, r * .19, r * .24, 0, 0, 6.3); ctx.fill(); });
      ctx.fillStyle = '#2A1236';
      [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.arc(cx + s * ey, eyeY + r * .02, r * .10, 0, 6.3); ctx.fill(); });
      ctx.fillStyle = '#fff';
      [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.arc(cx + s * ey - r * .04, eyeY - r * .06, Math.max(.7, r * .04), 0, 6.3); ctx.fill(); });
      // 볼·입
      ctx.fillStyle = 'rgba(255,140,160,.55)';
      [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.ellipse(cx + s * r * .44, cy + r * .18, r * .10, r * .07, 0, 0, 6.3); ctx.fill(); });
      ctx.strokeStyle = '#7A2A38'; ctx.lineWidth = Math.max(1, r * .07); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy + r * .16, r * .16, .25 * Math.PI, .75 * Math.PI); ctx.stroke();
      ctx.restore();
    },

    drawCell: function (ctx, x, y, cell, v, active, expr, mini) {
      const cx = x * cell + cell / 2;
      const cy = y * cell + cell / 2;
      const r = cell * 0.46;
      /* 파티 아이템 블록 (200~203) */
      if (v >= 200 && v <= 203) {
        const t = v - 200;
        const cols = [['#FFD84D', '#FF9A3C', '⭐'], ['#FF8A7A', '#C8324A', '💣'], ['#B8E8FF', '#3E8AE0', '🪞'], ['#A8F7C8', '#2EA86A', '⏩']];
        const c = cols[t] || cols[0];
        const s = cell - 2, px = x * cell + 1, py = y * cell + 1;
        const g = ctx.createLinearGradient(px, py, px + s, py + s);
        g.addColorStop(0, c[0]); g.addColorStop(1, c[1]);
        ctx.save();
        if (!mini) { ctx.shadowColor = c[0]; ctx.shadowBlur = 10; }
        ctx.fillStyle = g;
        this.rr(ctx, px, py, s, s, cell * .22); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.6;
        this.rr(ctx, px + 1, py + 1, s - 2, s - 2, cell * .2); ctx.stroke();
        ctx.font = Math.max(8, Math.round(cell * .55)) + 'px system-ui, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1A0E2A';
        ctx.fillText(c[2], cx, cy + cell * .04);
        return;
      }
      if (v === 5) {
        // 방해 블록 — 꼬마돌이 찡그린 얼굴
        const s = cell - 2, px = x * cell + 1, py = y * cell + 1;
        const g = ctx.createLinearGradient(px, py, px, py + s);
        g.addColorStop(0, '#B9BECC'); g.addColorStop(.5, '#8A90A4'); g.addColorStop(1, '#565C70');
        ctx.fillStyle = g;
        this.rr(ctx, px, py, s, s, cell * .18); ctx.fill();
        ctx.save();
        this.rr(ctx, px, py, s, s, cell * .18); ctx.clip();
        const gim = IMGS[GARBAGE_FACE.id];
        if (gim) { ctx.globalAlpha = .92; this.paintHead(ctx, gim, GARBAGE_FACE, px, py, s, s); ctx.globalAlpha = 1; }
        else this.drawFallbackFace(ctx, cx, cy, r * .92, 4, '#A8AEBE', '#6A7084');
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.lineWidth = 1.3;
        this.rr(ctx, px + .7, py + .7, s - 1.4, s - 1.4, cell * .16); ctx.stroke();
        if (!mini) this.exprGlyph(ctx, cx, cy, r * .92, 'grumble');
        return;
      }
      if (v >= 20 || v === 99) {
        // 테트리스 블록 — 같은 색 포켓몬 얼굴이 새겨진 사각 타일
        const idx = v === 99 ? 3 : (v - 20) % COLORS.length;
        const base = COLORS[idx], dk = DARK[idx];
        const s = cell - 2, px = x * cell + 1, py = y * cell + 1;
        const g = ctx.createLinearGradient(px, py, px, py + s);
        g.addColorStop(0, base); g.addColorStop(.55, base); g.addColorStop(1, dk);
        ctx.save();
        if (active) { ctx.shadowColor = base; ctx.shadowBlur = 12; }
        ctx.fillStyle = g;
        this.rr(ctx, px, py, s, s, cell * .16); ctx.fill();
        ctx.restore();
        const im = IMGS[FACE[v === 99 ? 3 : idx].id];
        if (im) {
          ctx.save();
          this.rr(ctx, px + 1, py + 1, s - 2, s - 2, cell * .14); ctx.clip();
          ctx.globalAlpha = .97;
          this.paintHead(ctx, im, FACE[v === 99 ? 3 : idx], px + 1, py + 1, s - 2, s - 2);
          ctx.globalAlpha = 1;
          ctx.restore();
        } else {
          ctx.save();
          this.rr(ctx, px + 1, py + 1, s - 2, s - 2, cell * .14); ctx.clip();
          this.drawFallbackFace(ctx, cx, cy, s * .40, idx);
          ctx.restore();
        }
        ctx.strokeStyle = 'rgba(255,255,255,.62)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(px + 2, py + s - 3); ctx.lineTo(px + 2, py + 2); ctx.lineTo(px + s - 3, py + 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,.32)';
        ctx.beginPath(); ctx.moveTo(px + s - 1.6, py + 3); ctx.lineTo(px + s - 1.6, py + s - 1.6); ctx.lineTo(px + 3, py + s - 1.6); ctx.stroke();
        if (v === 99) {
          ctx.save();
          ctx.globalCompositeOperation = 'overlay';
          const rg = ctx.createLinearGradient(px, py, px + s, py + s);
          ['#FF5F6D', '#4EA8FF', '#4FD97D', '#FFC93C', '#B477FF'].forEach(function (c, i) { rg.addColorStop(i / 4, c); });
          ctx.fillStyle = rg; this.rr(ctx, px + 1, py + 1, s - 2, s - 2, cell * .14); ctx.fill();
          ctx.restore();
        }
        if (!mini) this.exprGlyph(ctx, cx, cy, r * .94, expr || 'normal');
        return;
      }

      const idx = (v === 99 ? 3 : v) % COLORS.length;
      const base = COLORS[idx], dk = DARK[idx];
      const g = ctx.createRadialGradient(cx - r * .35, cy - r * .45, r * .1, cx, cy, r * 1.05);
      g.addColorStop(0, base); g.addColorStop(.72, base); g.addColorStop(1, dk);
      ctx.save();
      if (active) { ctx.shadowColor = base; ctx.shadowBlur = 12; }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.3); ctx.fill();
      ctx.restore();
      // 포켓몬 얼굴 (원 안에 꽉 차게)
      const im = IMGS[FACE[idx].id];
      if (im) {
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, r * .99, 0, 6.3); ctx.clip();
        ctx.globalAlpha = .99;
        this.paintHead(ctx, im, FACE[idx], cx - r, cy - r, r * 2, r * 2);
        ctx.globalAlpha = 1;
        ctx.restore();
      } else {
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, r * .99, 0, 6.3); ctx.clip();
        this.drawFallbackFace(ctx, cx, cy, r * .92, idx);
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.3); ctx.stroke();
      // 광택 (얼굴을 가리지 않게 위쪽 가장자리에만)
      ctx.fillStyle = 'rgba(255,255,255,.42)';
      ctx.beginPath(); ctx.ellipse(cx - r * .30, cy - r * .72, r * .26, r * .10, -.5, 0, 6.3); ctx.fill();
      if (mini) {
        ctx.fillStyle = 'rgba(255,255,255,.75)';
        ctx.beginPath(); ctx.arc(cx - r * .26, cy + r * .02, Math.max(.9, r * .13), 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + r * .26, cy + r * .02, Math.max(.9, r * .13), 0, 6.3); ctx.fill();
        return;
      }
      this.exprGlyph(ctx, cx, cy, r, expr || 'normal');
    },

    rr: function (ctx, x, y, w, h, r) {
      ctx.beginPath();
      if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    },

    /* ── 방향키·버튼을 계속 누르고 있으면 그 방향으로 쭉 이동 (DAS/ARR) ── */
    repeat: { dir: 0, t0: 0, last: 0, timer: null, delay: 130, rate: 40, rotTimer: null, rotRate: 500 },
    holdMove: function (dir) {
      if (!this.st || !this.st.running || this.st.over) return;
      if (dir === -1) this.move(-1);
      else if (dir === 1) this.move(1);
      else if (dir === 2) this.down(false);
    },
    startRepeat: function (dir) {
      /* 37차 — 같은 방향을 다시 눌러도 DAS 타이머를 되돌리지 않는다(연타·홀드가 이어진다) */
      if (this.repeat.dir === dir && this.repeat.timer) return;
      this.stopRepeat();
      const self = this;
      this.repeat.dir = dir;
      this.repeat.t0 = performance.now();
      this.repeat.last = this.repeat.t0;
      this.repeat.timer = setInterval(function () {
        if (!self.st || !self.st.running || self.st.over || !self.repeat.dir) { self.stopRepeat(); return; }
        const now = performance.now();
        if (now - self.repeat.t0 < self.repeat.delay) return;
        if (now - self.repeat.last < self.repeat.rate) return;
        self.repeat.last = now;
        self.holdMove(self.repeat.dir);
      }, 16);
    },
    /* 변환(회전)키를 누르고 있으면 0.5초마다 계속 방향을 바꿔 준다
       (누른 순간 1회 + 0.5초 간격 — 떼면 즉시 멈춘다) */
    startRotRepeat: function () {
      this.stopRotRepeat();
      const self = this;
      this.repeat.rotTimer = setInterval(function () {
        if (!self.st || !self.st.running || self.st.over) { self.stopRotRepeat(); return; }
        self.rotate();
      }, this.repeat.rotRate);
    },
    stopRotRepeat: function () {
      if (this.repeat.rotTimer) clearInterval(this.repeat.rotTimer);
      this.repeat.rotTimer = null;
    },
    stopRepeat: function () {
      if (this.repeat.timer) clearInterval(this.repeat.timer);
      this.repeat.timer = null;
      this.repeat.dir = 0;
      this.stopRotRepeat();
    },

    keys: function (e) {
      if (!this.st || !this.st.running) return;
      /* 입력창·모달에 포커스가 있을 때는 게임 키를 받지 않는다(포커스 유실 방지) */
      const tg = e.target;
      if (tg && /INPUT|TEXTAREA|SELECT/.test(tg.tagName)) return;
      const k = e.key;
      const L = k === 'ArrowLeft' || k === 'a' || k === 'A';
      const R = k === 'ArrowRight' || k === 'd' || k === 'D';
      const D = k === 'ArrowDown' || k === 's' || k === 'S';
      if (L || R || D) {
        e.preventDefault();
        if (e.repeat) return;                 // 브라우저 반복 키는 무시하고 직접 반복한다
        if (L) { this.holdMove(-1); this.startRepeat(-1); }
        else if (R) { this.holdMove(1); this.startRepeat(1); }
        else { this.holdMove(2); this.startRepeat(2); }
      }
      else if (k === 'ArrowUp' || k === 'w' || k === 'W') {
        e.preventDefault();
        if (e.repeat) return;                 // 누르고 있는 동안 2초마다 직접 돌린다
        this.rotate(); this.startRotRepeat();
      }
      else if (k === ' ') { this.down(true); e.preventDefault(); }
      else if (k === 'c' || k === 'C') { this.holdPiece(); e.preventDefault(); }
    },
    keyUp: function (e) {
      const k = e.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'a', 'A', 'd', 'D', 's', 'S'].indexOf(k) >= 0) this.stopRepeat();
      else if (['ArrowUp', 'w', 'W'].indexOf(k) >= 0) this.stopRotRepeat();
    },

    debug: {
      inputCounts: function () { return { mv: PUZ._mvN || 0, mvTry: PUZ._mvTry || 0, rot: PUZ._rotN || 0 }; },
      resetInput: function () { PUZ._mvN = 0; PUZ._rotN = 0; PUZ._mvTry = 0; return true; },
      faces: function () {
        return {
          faceIds: FACE.map(function (f) { return f.id; }),
          srcs: FACE.map(function (f) { return !!faceSrc(f.id); }),
          loaded: FACE.map(function (f) { return !!IMGS[f.id]; }),
          board: (PUZ.st && PUZ.st.board) ? PUZ.st.board.slice() : null,
          kind: PUZ.st ? PUZ.st.kind : null
        };
      },
      fill: function (mode) {
        const st = PUZ.st; if (!st) return;
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) st.board[y * COLS + x] = -1;
        for (let y = 4; y < 10; y++) for (let x = 0; x < 4; x++) {
          st.board[y * COLS + x] = mode === 'tetro' ? 20 + ((x + y) % 7) : ((x + y) % 7);
        }
        PUZ.render();
      },
      /* 37차 — 틈새 tuck 검증: 왼쪽 위 칸만 막고, 한 칸 아래는 비워 둔 뒤 move(-1) */
      tuckTest: function () {
        const st = PUZ.st; if (!st) return { err: 'no st' };
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) st.board[y * COLS + x] = -1;
        st.piece = { kind: 'tetro', shape: 'O', tc: 1, rot: 0, x: 3, y: 5 };
        st.board[5 * COLS + 3] = 20;          /* 같은 높이 왼쪽 칸은 막힘 */
        const before = { x: st.piece.x, y: st.piece.y };
        PUZ._mvN = 0;
        PUZ.move(-1);
        return { before: before, after: { x: st.piece.x, y: st.piece.y }, moved: PUZ._mvN };
      },
      piece: function () {
        const st = PUZ.st;
        return st && st.piece ? { x: st.piece.x, y: st.piece.y, kind: st.piece.kind, shape: st.piece.shape } : null;
      },
      setPiece: function (x, y) { if (PUZ.st && PUZ.st.piece) { PUZ.st.piece.x = x; PUZ.st.piece.y = y; PUZ.render(); } return this.piece(); },
      clearBoard: function () {
        const st = PUZ.st; if (!st) return false;
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) st.board[y * COLS + x] = -1;
        PUZ.render(); return true;
      }
    },

    quit: function () {
      /* 22차 — 이미 뿌요&테트리스 자체 메인(모드 선택)이면 '‹'·뒤로가기는 3게임 선택으로 나간다 */
      if (this.atSetup && this.atSetup()) {
        if (window.NAV && NAV.quitToModes) { NAV.quitToModes(); return; }
        if (window.UI) { UI.go('modes'); return; }
      }
      this.stopAll();
      this.st = null;
      this._paused = false;
      const ov = document.getElementById('pz-pause'); if (ov) ov.remove();
      const cine = document.querySelector('.pz2-cine');
      if (cine) cine.remove();
      if (window.TK) TK.stop();
      /* 25차: 진행 중 '나가기'는 게임 선택·앱 홈이 아니라
         뿌요&테트리스 자체 메인 화면(모드/룰 선택)으로 돌아간다. */
      try { if (window.NAV) { NAV.views.length = 0; history.replaceState({ nav: 0, app: 'game', mode: 'puzzle' }, ''); } } catch (e) { }
      UI.go('puzzle');
      this.renderSetup();
    },
    /* 뿌요&테트리스 메인(진행 중인 판이 없는 상태)인지 — 뒤로가기로 3게임 선택에 나갈지 판단 */
    atSetup: function () {
      if (this.st && !this.st.over) return false;
      return !!(document.querySelector('#scr-puzzle.on'));
    },
  };

  function faceSrc(id) {
    if (FSRC[id] !== undefined) return FSRC[id];
    let src = window.ARTIMG && window.ARTIMG[id];
    if (!src && P.byId[id]) {
      const html = P.art(id);
      const m = html && html.match(/src="([^"]+)"/);
      if (m) src = m[1];
      else if (html && html.indexOf('<svg') === 0) {
        const svg = html.replace('<svg ', '<svg width="120" height="120" ');
        src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      }
    }
    FSRC[id] = src || null;
    return FSRC[id];
  }

  /* 그림이 없거나 아직 로딩 전인 블록도 얼굴이 보이도록 — 색에 맞는 간단 얼굴(SVG) */
  function faceSvg(idx) {
    const i = ((idx % COLORS.length) + COLORS.length) % COLORS.length;
    const base = COLORS[i], dk = DARK[i];
    const longEar = i === 3, fin = (i === 1 || i === 5);
    const ears = longEar
      ? '<ellipse cx="16" cy="12" rx="5" ry="9" fill="' + dk + '" transform="rotate(-14 16 12)"/><ellipse cx="48" cy="12" rx="5" ry="9" fill="' + dk + '" transform="rotate(14 48 12)"/>'
      : fin
        ? '<path d="M12 22 L6 8 L22 16 Z" fill="' + dk + '"/><path d="M52 22 L58 8 L42 16 Z" fill="' + dk + '"/>'
        : '<circle cx="15" cy="16" r="8" fill="' + dk + '"/><circle cx="49" cy="16" r="8" fill="' + dk + '"/>';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
      '<rect width="64" height="64" rx="10" fill="' + base + '"/>' + ears +
      '<ellipse cx="22" cy="34" rx="7" ry="9" fill="#fff"/><ellipse cx="42" cy="34" rx="7" ry="9" fill="#fff"/>' +
      '<circle cx="23" cy="35" r="4" fill="#2A1236"/><circle cx="43" cy="35" r="4" fill="#2A1236"/>' +
      '<circle cx="21.5" cy="33" r="1.6" fill="#fff"/><circle cx="41.5" cy="33" r="1.6" fill="#fff"/>' +
      '<ellipse cx="13" cy="46" rx="4.5" ry="3" fill="rgba(255,140,160,.6)"/><ellipse cx="51" cy="46" rx="4.5" ry="3" fill="rgba(255,140,160,.6)"/>' +
      '<path d="M27 46 q5 6 10 0" stroke="#7A2A38" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function faceCssOf(idx) {
    return "background-image:url('" + faceSvg(idx) + "');background-size:cover;background-position:center;";
  }

  function preloadFaces() {
    FACE.concat([GARBAGE_FACE]).forEach(function (f) {
      if (IMGS[f.id]) return;
      const src = faceSrc(f.id);
      if (!src) { IMGS[f.id] = null; return; }
      const im = new Image();
      im.onload = function () {
        IMGS[f.id] = im;
        if (PUZ.st && !PUZ.st.over) {
          if (PUZ._faceT) clearTimeout(PUZ._faceT);
          PUZ._faceT = setTimeout(function () { if (PUZ.st) PUZ.render(); }, 40);
        }
      };
      im.onerror = function () { IMGS[f.id] = null; };
      im.src = src;
    });
  }
  preloadFaces();

  document.addEventListener('keydown', function (e) { PUZ.keys(e); });
  document.addEventListener('keyup', function (e) { PUZ.keyUp(e); });
  window.addEventListener('blur', function () { PUZ.stopRepeat(); });
  /* 화면 회전·창 크기 변경 — 보드 칸을 다시 계산해 화면에 꽉 맞춘다 */
  let _rzTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(_rzTimer);
    _rzTimer = setTimeout(function () {
      if (PUZ.st && PUZ.st.running && !PUZ.st.over) {
        try { PUZ.render(); } catch (e) { }
      }
    }, 220);
  });
  window.PUZZLE = PUZ;
  PUZ.closeTop = function () {
    const d = document.getElementById('pz-settings');
    if (d) { d.remove(); return true; }
    return false;
  };
})();
