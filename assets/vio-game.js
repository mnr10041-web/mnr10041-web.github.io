/* ⚡ 팔데아 3D 모험 (바이올렛 스타일) — 오픈월드 · 스토리 · 3D 배틀 · 진화 연출
   · 이음매 없는 지형(초원·사막·설산·산·호수·마을) + 날씨·낮밤
   · 학교·체육관·포켓몬센터·프렌들리숍·스타단 기지·사천왕
   · 문제를 맞히면 기술 발동! 빔·참격·폭발·방패·카메라 흔들림·히트 플래시
   · 레벨·경험치 진화 연출, 야생 포켓몬 포획, 아이템 줍기·합성 */
(function () {
  'use strict';
  const S = window.STORE, UI = window.UI, POKE = window.POKE, E3D = window.E3D;
  const esc = UI.esc;
  function PBY(id) { return (POKE.byId && POKE.byId[id]) || null; }
  /* 's680' 처럼 그림용 별칭으로 들어온 종도 도감 정보를 찾는다 */
  function spOf(id) {
    if (id == null) return null;
    let sp = PBY(id);
    if (!sp) {
      const n = String(id).replace(/^s/i, '');
      sp = PBY(n) || PBY(Number(n)) || null;
    }
    /* 전국도감 번호(또는 s번호)만 있는 종 — 1025 도감 데이터에서 채운다 */
    if (!sp) {
      const no = Number(String(id).replace(/^s/i, ''));
      const f = (window.SPECIES_FULL || [])[no - 1];
      if (f) sp = { id: 's' + f.i, no: f.i, name: f.k, type: f.t };
    }
    return sp;
  }
  function $(s) { return document.querySelector(s); }
  function el(t, c, h) { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function dist(a, b, c, d) { return Math.hypot(a - c, b - d); }
  function hstr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  const SIZE = 1000, SC = 6.25, SEA = 1.6, SAVE = 'violet3d.v2';
  /* SC: 160×160 으로 설계한 팔데아 배치를 1000×1000 으로 늘리는 배율 */
  const T = { WATER: 0, SAND: 1, GRASS: 2, DEEPGRASS: 3, DESERT: 4, SNOW: 5, MOUNTAIN: 6, ROCK: 7, PATH: 8, TOWN: 9, LAKE: 10 };
  const COL = { 0: 0x2f7fb8, 1: 0xeeddaa, 2: 0x6ec24a, 3: 0x3f8a34, 4: 0xdcb86a, 5: 0xeaf4fa, 6: 0x9a9488, 7: 0x8a8478, 8: 0xd8c49a, 9: 0xd6cbb2, 10: 0x3f9ad0 };

  /* ── 상태 ── */
  function defState() {
    return {
      v: 1, name: '리코', chapter: 1, badges: 0, stars: 0, elite: 0,
      protag: '', protagPicked: false,
      level: 1, exp: 0, mon: null, party: [], bag: { '몬스터볼': 8, '슈퍼볼': 3, '하이퍼볼': 1, '상처약': 3 },
      caught: {}, items: [], materials: { '나무열매': 0, '철조각': 0, '별의모래': 0, '불꽃꽃': 0 },
      deck: [], buffs: {}, dishes: {}, picnics: 0,
      story: {}, met: {}, classDone: 0, sub: {}, chSub: { items: 0, trainer: 0, picnic: 0 }, gifts: {}, coins: 1200, steps: 0,
      stats: null, subDay: null,
      craftOwned: [], position: null, weatherDay: '', weather: 'clear', seasonMonth: 0,
      /* 20차: 미라이돈 라이드 — 구출 전에는 바이크를 탈 수 없고, 미션을 풀어야 기능이 열린다 */
      ride: { open: 0, dash: 0, jump: 0, water: 0, climb: 0, dist: 0, jumps: 0, waterT: 0, climbN: 0 },
      /* 81차 — 잠긴 보물상자·테라 레이드·퀴즈 배틀·각성 */
      chests: {}, raid: { try: 0, win: 0, shield: 0 }, duel: { try: 0, win: 0 }, awakeN: 0
    };
  }
  let PS = null;
  /* 22차 — 저장하지 않은 변경이 있는지(localStorage 에는 아직 안 쓴 상태) */
  let DIRTY = false;

  /* ── 세 주인공: 리코 · 로드 · 도트 (js/chars.js 명단을 쓴다) ── */
  const PROTAG = {
    liko: { id: 'liko', name: '리코', icon: '🌿', accent: '#3A7BD5' },
    roy: { id: 'roy', name: '로드', icon: '🔥', accent: '#E4573D' },
    dot: { id: 'dot', name: '도트', icon: '💜', accent: '#7C5CBF' }
  };
  (function () {
    if (!window.CHARS) return;
    ['liko', 'roy', 'dot'].forEach(function (id) {
      const c = window.CHARS.byId(id);
      if (!c) return;
      PROTAG[id].name = c.name; PROTAG[id].icon = c.icon; PROTAG[id].accent = c.accent;
      PROTAG[id].desc = c.desc; PROTAG[id].partner = c.partner;
    });
  })();
  const PROTAG_ORDER = ['liko', 'roy', 'dot'];
  function protagId() { return PROTAG[PS.protag] ? PS.protag : 'liko'; }
  function protag() { return PROTAG[protagId()]; }
  function protagLook() {
    return window.CHARS ? window.CHARS.look(protagId()) : {};
  }
  function load() {
    try { const r = localStorage.getItem(SAVE); if (r) { const o = JSON.parse(r); PS = Object.assign(defState(), o); if (!PS.party || !PS.party.length) PS.party = PS.mon ? [PS.mon] : []; PS.ride = Object.assign({ open: 0, dash: 0, jump: 0, water: 0, climb: 0, dist: 0, jumps: 0, waterT: 0, climbN: 0 }, PS.ride || {}); normalizeMons(); return; } } catch (e) { }
    PS = defState();
    const line = (POKE.LINES[S.state.partner] || POKE.LINES.twater);
    PS.mon = mkMon(line.stages[0], 1);
    PS.party = [PS.mon];
    normalizeMons();
  }

  /* ── 포켓몬 객체 · 5칸 덱 ───────────────────────────────────
     · 모든 포켓몬은 uid 를 가진다(덱은 uid 로 기억한다 — 저장에도 그대로 남는다)
     · 덱(PS.deck)은 최대 5마리. 비어 있으면 파티 순서대로 자동으로 채운다. */
  let UID_SEQ = 1;
  function newUid() {
    let u = 'p' + UID_SEQ++;
    const used = {};
    (PS.party || []).forEach(function (m) { if (m.uid) used[m.uid] = 1; });
    while (used[u]) u = 'p' + UID_SEQ++;
    return u;
  }
  function mkMon(id, lv, opt) {
    opt = opt || {};
    const sp = spOf(id) || { name: '포켓몬', type: ['노말'] };
    lv = Math.max(1, Math.min(MAX_LEVEL, lv || 1));
    const hp = 20 + (lv - 1) * 6;
    const m = {
      uid: newUid(), id: id, name: sp.name, lv: lv, exp: 0, hp: hp, maxHp: hp,
      known: [], moves: [], miraidon: !!opt.miraidon
    };
    m.known = learnsetFor(m).map(function (l) { return [l[0], l[1], l[2]]; });
    m.moves = m.known.filter(function (l) { return l[2] <= lv; }).map(function (l) { return [l[0], l[1]]; }).slice(-4);
    if (!m.moves.length) m.moves = movesFor(id);
    return m;
  }
  function normalizeMons() {
    if (!PS.party) PS.party = PS.mon ? [PS.mon] : [];
    const seen = {};
    PS.party.forEach(function (m) {
      if (!m.uid) m.uid = newUid();
      if (seen[m.uid]) {
        const oldU = m.uid;
        m.uid = newUid();
        /* 31차 — uid 가 겹쳐 새로 발급하면 덱의 참조도 함께 옮긴다(덱에서 사라지지 않게) */
        if (Array.isArray(PS.deck)) {
          const di = PS.deck.indexOf(oldU);
          if (di >= 0 && PS.deck.lastIndexOf(oldU) === di) PS.deck[di] = m.uid;
        }
      }
      seen[m.uid] = 1;
      if (!m.maxHp) m.maxHp = 20 + ((m.lv || 1) - 1) * 6;
      if (m.hp == null) m.hp = m.maxHp;
      if (!m.known || !m.known.length) m.known = learnsetFor(m);
      if (!m.moves || !m.moves.length) m.moves = m.known.slice(-4).map(function (l) { return [l[0], l[1]]; });
      if (!m.name) m.name = (spOf(m.id) || { name: '포켓몬' }).name;
    });
    if (PS.mon) {
      const same = PS.party.find(function (m) { return m.uid === PS.mon.uid; });
      PS.mon = same || PS.party[0] || null;
    }
    if (!PS.deck) PS.deck = [];
    PS.deck = PS.deck.filter(function (u) { return PS.party.some(function (m) { return m.uid === u; }); });
    PS.party.forEach(function (m) { if (PS.deck.length < 5 && PS.deck.indexOf(m.uid) < 0) PS.deck.push(m.uid); });
    if (!PS.deck.length && PS.party.length) PS.deck = PS.party.slice(0, 5).map(function (m) { return m.uid; });
    PS.mon = PS.mon || PS.party[0] || null;
  }
  function deckMons() {
    return (PS.deck || []).map(function (u) {
      return PS.party.find(function (m) { return m.uid === u; }) || null;
    }).filter(Boolean);
  }
  function save() {
    /* 22차 — 💾 저장하기 / 저장하고 나가기를 누르기 전에는 localStorage 에 쓰지 않는다.
       메모리(PS)만 바뀌고, 저장하지 않고 나가면 다음 입장 때 직전 저장본으로 돌아간다. */
    try { if (window.POKEDEX) POKEDEX.pull(false); } catch (ePD4) { }
    syncPos();
    DIRTY = true;
  }
  function syncPos() {
    try {
      const src = (INT.open && INT.outside) ? INT.outside : P.pos;
      if (src) PS.position = { x: Math.round(src.x * 10) / 10, z: Math.round(src.z * 10) / 10, indoor: null };
    } catch (e) { }
  }
  /* 명시적 저장 — 이때만 세이브 파일을 쓴다 */
  function commit() {
    try {
      syncPos();
      localStorage.setItem(SAVE, JSON.stringify(PS));
      DIRTY = false;
    } catch (e) { }
  }

  /* ── 기술·타입 ── */
  const TYPE_COL = { '풀': 0x62c05a, '불꽃': 0xf0703a, '물': 0x4a9ad8, '전기': 0xf2c43c, '노말': 0xb8b0a0, '독': 0xa05ac0, '비행': 0x88b8e8, '벌레': 0x9ac04a, '땅': 0xd0a860, '바위': 0xa89678, '에스퍼': 0xf07aa0, '얼음': 0x8ad8e8, '격투': 0xd06050, '고스트': 0x7a6aa8, '드래곤': 0x7a5ad0, '악': 0x6a5a5a, '강철': 0xa8b0b8, '요정': 0xf0a0c8 };
  const CHART = {
    '불꽃': { '풀': 2, '얼음': 2, '벌레': 2, '물': .5, '불꽃': .5, '바위': .5, '드래곤': .5 },
    '물': { '불꽃': 2, '땅': 2, '바위': 2, '물': .5, '풀': .5, '드래곤': .5 },
    '풀': { '물': 2, '땅': 2, '바위': 2, '불꽃': .5, '풀': .5, '독': .5, '비행': .5, '벌레': .5, '드래곤': .5, '강철': .5 },
    '전기': { '물': 2, '비행': 2, '전기': .5, '풀': .5, '드래곤': .5, '땅': 0 },
    '노말': { '바위': .5, '강철': .5, '고스트': 0 },
    '비행': { '풀': 2, '격투': 2, '벌레': 2, '전기': .5, '바위': .5, '강철': .5 },
    '벌레': { '풀': 2, '에스퍼': 2, '악': 2, '불꽃': .5, '격투': .5, '독': .5, '비행': .5, '고스트': .5, '강철': .5, '요정': .5 },
    '독': { '풀': 2, '요정': 2, '독': .5, '땅': .5, '바위': .5, '고스트': .5, '강철': 0 },
    '땅': { '불꽃': 2, '전기': 2, '독': 2, '바위': 2, '강철': 2, '풀': .5, '벌레': .5, '비행': 0 },
    '바위': { '불꽃': 2, '얼음': 2, '비행': 2, '벌레': 2, '격투': .5, '땅': .5, '강철': .5 },
    '에스퍼': { '격투': 2, '독': 2, '에스퍼': .5, '강철': .5, '악': 0 },
    '얼음': { '풀': 2, '땅': 2, '비행': 2, '드래곤': 2, '불꽃': .5, '물': .5, '얼음': .5, '강철': .5 },
    '격투': { '노말': 2, '얼음': 2, '바위': 2, '악': 2, '강철': 2, '독': .5, '비행': .5, '에스퍼': .5, '벌레': .5, '요정': .5, '고스트': 0 },
    '고스트': { '에스퍼': 2, '고스트': 2, '악': .5, '강철': .5, '노말': 0 },
    '드래곤': { '드래곤': 2, '강철': .5, '요정': 0 },
    '악': { '에스퍼': 2, '고스트': 2, '격투': .5, '악': .5, '요정': .5 },
    '강철': { '얼음': 2, '바위': 2, '요정': 2, '불꽃': .5, '물': .5, '전기': .5, '강철': .5 },
    '요정': { '격투': 2, '드래곤': 2, '악': 2, '불꽃': .5, '독': .5, '강철': .5 }
  };
  const MOVE_POOL = {
    '풀': [['덩굴채찍', 45], ['꽃잎댄스', 70], ['리프블레이드', 90], ['잎사귀폭풍', 60]],
    '불꽃': [['불꽃세례', 40], ['니트로차지', 50], ['플레어드라이브', 92], ['불대문자', 85]],
    '물': [['물대포', 40], ['파도타기', 60], ['하이드로펌프', 95], ['아쿠아제트', 55]],
    '전기': [['전기쇼크', 40], ['스파크', 55], ['10만볼트', 90], ['번개', 95]],
    '노말': [['몸통박치기', 40], ['전광석화', 55], ['기습', 65], ['분노의앞니', 80]],
    '비행': [['날개치기', 45], ['제비반환', 60], ['브레이브버드', 90], ['공중날기', 70]],
    '벌레': [['벌레먹기', 40], ['엉겨붙기', 50], ['시저크로스', 85], ['유턴', 55]],
    '독': [['독침', 35], ['애시드봄', 60], ['오물폭탄', 90], ['독엄니', 55]],
    '땅': [['진흙뿌리기', 40], ['지진', 92], ['땅고르기', 60], ['드릴라이너', 80]],
    '바위': [['돌떨구기', 45], ['스톤샤워', 75], ['스톤에지', 95], ['록커트', 60]],
    '에스퍼': [['염동력', 45], ['사이코커터', 70], ['사이코키네시스', 90], ['명상', 0]],
    '얼음': [['얼음뭉치', 40], ['눈사태', 70], ['냉동빔', 85], ['블리자드', 95]],
    '격투': [['태권당수', 45], ['깨물어부수기', 60], ['인파이트', 95], ['버티기', 0]],
    '고스트': [['핥기', 40], ['섀도볼', 80], ['섀도크루', 95], ['괴상한빛', 65]],
    '드래곤': [['드래곤브레스', 60], ['드래곤크루', 80], ['역린', 100], ['드래곤댄스', 0]],
    '악': [['물기', 50], ['깜짝베기', 70], ['지옥찌르기', 90], ['기습', 60]],
    '강철': [['아이언헤드', 70], ['메탈크로', 60], ['러스터캐논', 95], ['철벽', 0]],
    '요정': [['요정의바람', 45], ['마법의불꽃', 65], ['문포스', 95], ['달빛', 0]]
  };
  /* 44차 — 바이올렛 배틀 울음 억양 변주.
     요청: "배틀시 나오는 포켓몬 소리는 억양을 더 다양화 … 배틀에 졌을때 늘어지고 톤다운
           되는건 빼줘 … 포켓몬에 따라 억양과 높낮이 특징을 살려서 패배·방어 실패시에
           당황하거나 놀라는 듯한 느낌으로"
     · 포켓몬 고유의 타입·체급 목소리(CRY 의 TYPE_VOICE·bodyClass)는 건드리지 않는다.
     · 부를 때마다 변주(variant)와 속도·음정을 조금씩 달리해 같은 포켓몬도 다르게 들린다.
     · 기절·패배·피격은 느린 저음 대신 짧고 다급하며 끝이 살짝 올라가는 '당황한' 소리.
       (예전: mood faint rate -0.22 + tone -0.12 = 재생 0.70배·-24센트의 기괴한 저음) */
  function cryTone(kind) {
    const rnd = function (a, b) { return a + Math.random() * (b - a); };
    const v = function (n) { return (Math.random() * (n || 9)) | 0; };
    if (kind === 'faint') return { mood: 'faint', variant: 2 + v(7), tone: { rate: rnd(0.12, 0.20), vol: rnd(0.95, 1.0), cents: Math.round(rnd(20, 60)) } };
    if (kind === 'hurt') return { mood: 'hurt', variant: v(9), tone: { rate: rnd(0.05, 0.13), vol: rnd(0.95, 1.02) } };
    if (kind === 'crit') return { mood: 'crit', variant: 2 + v(6), tone: { rate: rnd(0.10, 0.18), cents: Math.round(rnd(40, 80)) } };
    if (kind === 'dodge') return { mood: 'dodge', variant: 1 + v(6), tone: { rate: rnd(0.12, 0.20), vol: 0.95 } };
    if (kind === 'battleBoost') return { mood: 'battle', variant: v(9), tone: { rate: rnd(0.07, 0.13), vol: rnd(1.02, 1.08) } };
    return { mood: 'battle', variant: v(9), tone: { rate: rnd(0.02, 0.09), vol: rnd(1.0, 1.06) } };
  }
  function movesFor(id) {
    const sp = spOf(id); if (!sp) return [['몸통박치기', 40]];
    const types = (sp.type || ['노말']).slice();
    const out = [];
    types.forEach(function (t) { const p = MOVE_POOL[t]; if (p) out.push(p[0], p[2]); });
    /* 타입 표에 없는 타입(지역폼·이벤트 종 등)이면 기술이 0개가 된다 — 그대로 두면
       상대 턴에서 기술을 고르다 예외가 나 배틀이 통째로 멈춘다. 기본기를 넣어 막는다. */
    if (!out.length) out.push(['몸통박치기', 40]);
    return out.slice(0, 4);
  }
  /* 종족별 습득 기술표 — 타입 풀의 기술을 레벨에 맞춰 차례로 배운다
     [이름, 위력, 배우는 레벨] · 두 타입이면 6개까지 */
  function learnsetFor(m) {
    const sp = spOf(m && m.id) || { type: ['노말'] };
    const types = (sp.type || ['노말']).slice(0, 2);
    const LV = [[1, 9, 22, 40], [14, 30, 50]];
    let out = [];
    types.forEach(function (t, ti) {
      const pool = MOVE_POOL[t] || MOVE_POOL['노말'];
      pool.forEach(function (mv, i) { if (i < 3) out.push([mv[0], mv[1], LV[ti][i], t]); });
    });
    out.sort(function (a, b) { return a[2] - b[2]; });
    return out.map(function (l) { return [l[0], l[1], l[2]]; });
  }
  /* 레벨업·진화하며 새 기술 습득 — 4칸이 차 있으면 알림만 남기고 덱 화면에서 바꾼다 */
  function learnUpTo(m, lv) {
    const got = [];
    (m.known || []).forEach(function (l) {
      if (l[2] > lv) return;
      if (m.moves.some(function (x) { return x[0] === l[0]; })) return;
      if (m.moves.length < 4) { m.moves.push([l[0], l[1]]); got.push(l[0]); }
      else {
        if (!m.pending) m.pending = [];
        if (m.pending.indexOf(l[0]) < 0) m.pending.push(l[0]);
      }
    });
    return got;
  }
  /* 진화 — 실제 전국도감 진화 트리(js/evodata.js)의 레벨을 쓴다 */
  const ID_BY_NO = {};
  function dexNoOf(id) {
    if (id == null) return 0;
    const key = String(id);
    const direct = (window.ART_NO || {})[key];
    if (direct) return direct;
    const sp = spOf(id);
    if (sp && sp.no) return sp.no;
    const n = Number(key.replace(/^s/i, ''));
    return isFinite(n) ? n : 0;
  }
  function idForNo(no) {
    if (!Object.keys(ID_BY_NO).length) {
      Object.keys(window.ART_NO || {}).forEach(function (k) {
        if (/^s\d+$/.test(k)) return;
        const v = window.ART_NO[k];
        if (v && v <= 1025 && !ID_BY_NO[v]) ID_BY_NO[v] = k;
      });
    }
    return ID_BY_NO[no] || ('s' + no);
  }
  function evoTarget(id, lv) {
    const e = (window.EVO_MAP || {})[String(dexNoOf(id))];
    if (!e) return null;
    return lv >= e[1] ? e[0] : null;
  }
  function typeEff(moveType, defTypes) {
    let m = 1;
    defTypes.forEach(function (t) { const c = CHART[moveType]; if (c && c[t] != null) m *= c[t]; });
    return m;
  }

  /* ── 월드 ── */
  const W = { type: new Uint8Array(SIZE * SIZE), h: new Float32Array(SIZE * SIZE), block: new Uint8Array(SIZE * SIZE), buildings: [], trees: [], rocks: [], flowers: [] };
  W.at = function (x, y) { return (x >= 0 && y >= 0 && x < SIZE && y < SIZE) ? y * SIZE + x : -1; };
  W.typeAt = function (x, y) { const i = W.at(x | 0, y | 0); return i < 0 ? T.WATER : W.type[i]; };
  W.hAt = function (x, y) { const i = W.at(x | 0, y | 0); return i < 0 ? 0 : W.h[i]; };
  W.isWater = function (x, y) { const t = W.typeAt(x, y); return t === T.WATER || t === T.LAKE; };

  let PERM = null;
  function initNoise(seed) {
    let s = seed >>> 0; const arr = []; for (let i = 0; i < 256; i++) arr.push(i);
    for (let i = 255; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = s % (i + 1); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    PERM = new Uint8Array(512); for (let i = 0; i < 512; i++) PERM[i] = arr[i & 255];
  }
  function fade(t) { return t * t * (3 - 2 * t); }
  function grad2(h, x, y) { switch (h & 3) { case 0: return x + y; case 1: return -x + y; case 2: return x - y; default: return -x - y; } }
  function noise2(x, y) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x), yf = y - Math.floor(y), u = fade(xf), v = fade(yf);
    const aa = PERM[PERM[X] + Y], ab = PERM[PERM[X] + Y + 1], ba = PERM[PERM[X + 1] + Y], bb = PERM[PERM[X + 1] + Y + 1];
    const l1 = grad2(aa, xf, yf) * (1 - u) + grad2(ba, xf - 1, yf) * u;
    const l2 = grad2(ab, xf, yf - 1) * (1 - u) + grad2(bb, xf - 1, yf - 1) * u;
    return (l1 * (1 - v) + l2 * v) * 0.7;
  }
  function fbm(x, y, o) { let a = 1, f = 1, s = 0, n = 0; for (let i = 0; i < (o || 4); i++) { s += noise2(x * f, y * f) * a; n += a; a *= .5; f *= 2; } return s / n; }

  const TOWNS = [
    { id: 'town1', name: '마을마을', x: 36, y: 42, r: 13 },
    { id: 'town2', name: '메사고원 마을', x: 118, y: 48, r: 12 },
    { id: 'town3', name: '설원 마을', x: 62, y: 118, r: 12 }
  ];
  const BUILD_PLAN = [
    { id: 'home', name: '우리 집', x: 70, y: 58, w: 5, h: 4, kind: 'home', color: '#F2E2C0', roof: '#C8603E', icon: '🏠' },
    { id: 'academy', name: '오렌지 아카데미', x: 80, y: 58, w: 15, h: 10, kind: 'academy', color: '#F6EDD6', roof: '#E8A03C', icon: '🏫' },
    { id: 'center1', name: '포켓몬센터', x: 30, y: 40, w: 4, h: 3, kind: 'center', color: '#FCE8EC', roof: '#E4573D', icon: '🏥' },
    { id: 'mart1', name: '프렌들리숍', x: 30, y: 47, w: 4, h: 3, kind: 'mart', color: '#E8F4FC', roof: '#3B6FD4', icon: '🛒' },
    { id: 'gym1', name: '체육관 · 풀', x: 42, y: 40, w: 6, h: 5, kind: 'gym1', color: '#E8F4DC', roof: '#4FA86B', icon: '🏟️' },
    { id: 'center2', name: '포켓몬센터', x: 112, y: 46, w: 4, h: 3, kind: 'center', color: '#FCE8EC', roof: '#E4573D', icon: '🏥' },
    { id: 'mart2', name: '프렌들리숍', x: 112, y: 52, w: 4, h: 3, kind: 'mart', color: '#E8F4FC', roof: '#3B6FD4', icon: '🛒' },
    { id: 'gym2', name: '체육관 · 바위', x: 124, y: 44, w: 6, h: 5, kind: 'gym2', color: '#F0E0C8', roof: '#A87A4A', icon: '🏟️' },
    { id: 'center3', name: '포켓몬센터', x: 56, y: 116, w: 4, h: 3, kind: 'center', color: '#FCE8EC', roof: '#E4573D', icon: '🏥' },
    { id: 'mart3', name: '프렌들리숍', x: 56, y: 122, w: 4, h: 3, kind: 'mart', color: '#E8F4FC', roof: '#3B6FD4', icon: '🛒' },
    { id: 'gym3', name: '체육관 · 얼음', x: 68, y: 114, w: 6, h: 5, kind: 'gym3', color: '#E4F0FA', roof: '#5AAAD8', icon: '🏟️' },
    { id: 'star1', name: '스타단 기지 · 불꽃', x: 132, y: 86, w: 7, h: 6, kind: 'star1', color: '#3a3a48', roof: '#E4573D', icon: '⭐' },
    { id: 'star2', name: '스타단 기지 · 독', x: 36, y: 96, w: 7, h: 6, kind: 'star2', color: '#3a3a48', roof: '#A05AC0', icon: '⭐' },
    /* ── 2026-12-19 3단계-B: 체육관 5곳 추가(4~8) · 스타단 기지 3곳 추가(3~5) — 지역별 레벨대에 맞춰 배치 ── */
    { id: 'gym4', name: '체육관 · 물', x: 104, y: 96, w: 6, h: 5, kind: 'gym4', color: '#E4F0FA', roof: '#3C8AB8', icon: '🏟️' },
    { id: 'gym5', name: '체육관 · 고스트', x: 26, y: 102, w: 6, h: 5, kind: 'gym5', color: '#EAE4F6', roof: '#7A5AA8', icon: '🏟️' },
    { id: 'gym6', name: '체육관 · 에스퍼', x: 8, y: 66, w: 6, h: 5, kind: 'gym6', color: '#F4E6F8', roof: '#B85AA8', icon: '🏟️' },
    { id: 'gym7', name: '체육관 · 노말', x: 136, y: 10, w: 6, h: 5, kind: 'gym7', color: '#F6F0E2', roof: '#9A8A6A', icon: '🏟️' },
    { id: 'gym8', name: '체육관 · 전기', x: 124, y: 10, w: 6, h: 5, kind: 'gym8', color: '#FFF6D6', roof: '#E8B83C', icon: '🏟️' },
    { id: 'star3', name: '스타단 기지 · 격투', x: 46, y: 100, w: 7, h: 6, kind: 'star3', color: '#3a3a48', roof: '#C85A3C', icon: '⭐' },
    { id: 'star4', name: '스타단 기지 · 페어리', x: 12, y: 48, w: 7, h: 6, kind: 'star4', color: '#3a3a48', roof: '#E08AB8', icon: '⭐' },
    { id: 'star5', name: '스타단 기지 · 드래곤', x: 148, y: 22, w: 7, h: 6, kind: 'star5', color: '#3a3a48', roof: '#4A6AC8', icon: '⭐' },
    { id: 'elite', name: '사천왕 성', x: 88, y: 24, w: 10, h: 8, kind: 'elite', color: '#2f2f3a', roof: '#D8B44E', icon: '👑' },
    { id: 'lab', name: '연구소', x: 62, y: 66, w: 5, h: 4, kind: 'lab', color: '#E8F4FC', roof: '#5AAAD8', icon: '🔬' },
    /* ── 2026-12-05 추가 동네 시설 ── */
    { id: 'cafe1', name: '오렌지 카페', x: 76, y: 66, w: 4, h: 3, kind: 'cafe', color: '#F7E6D2', roof: '#C86A3C', icon: '☕' },
    { id: 'shop1', name: '잡화 상점', x: 26, y: 34, w: 4, h: 3, kind: 'mart', color: '#EAF6E2', roof: '#5A9A48', icon: '🛍️' },
    { id: 'house1', name: '아카데미 기숙사', x: 90, y: 55, w: 5, h: 4, kind: 'house', color: '#F3E8D2', roof: '#B85A3C', icon: '🛏️' },
    { id: 'house2', name: '마을 주택', x: 34, y: 36, w: 4, h: 3, kind: 'house', color: '#F6EAD8', roof: '#8A6A4A', icon: '🏡' },
    { id: 'house3', name: '낚시꾼의 오두막', x: 98, y: 90, w: 4, h: 3, kind: 'shelter', color: '#EFE2C8', roof: '#5A7A9A', icon: '🛖' },
    { id: 'tower1', name: '팔데아 전망탑', x: 122, y: 118, w: 4, h: 4, kind: 'tower', color: '#EDE6F2', roof: '#7A5AA8', icon: '🗼' },
    { id: 'light1', name: '동부 등대', x: 150, y: 60, w: 3, h: 3, kind: 'lighthouse', color: '#F2F2F0', roof: '#D8402E', icon: '🗼' },
    { id: 'shelter1', name: '협곡 쉼터', x: 40, y: 92, w: 4, h: 3, kind: 'shelter', color: '#F0E6D2', roof: '#9A7A4A', icon: '⛺' },
    { id: 'cafe2', name: '설원 찻집', x: 120, y: 26, w: 4, h: 3, kind: 'cafe', color: '#EAF2F8', roof: '#4A7AA8', icon: '☕' },
    { id: 'house4', name: '사막 상인집', x: 18, y: 56, w: 4, h: 3, kind: 'house', color: '#F2E2B8', roof: '#C89A50', icon: '🏺' },
    { id: 'shop2', name: '해변 상점', x: 134, y: 54, w: 4, h: 3, kind: 'mart', color: '#E8F6FA', roof: '#3C8AB8', icon: '🛍️' },
    { id: 'shelter2', name: '초원 쉼터', x: 118, y: 130, w: 4, h: 3, kind: 'shelter', color: '#EEF6E0', roof: '#5A9A3C', icon: '⛺' },
    /* ── 2026-12-06 20차: 모양이 다른 새 건물들 (돔·원형·원통·하트·별) ── */
    { id: 'music', name: '음악당', x: 73, y: 79, w: 5, h: 5, kind: 'music', shape: 'round', color: '#F3E6F6', roof: '#8A5AB0', icon: '🎵' },
    { id: 'gallery', name: '미술관', x: 93, y: 68, w: 5, h: 5, kind: 'gallery', shape: 'star', color: '#EAF0F8', roof: '#4A6AA8', icon: '🖼️' },
    { id: 'library2', name: '시립 도서관', x: 64, y: 62, w: 5, h: 4, kind: 'library', shape: 'dome', color: '#F2EAD8', roof: '#B8863C', icon: '📚' },
    { id: 'workshop', name: '공방', x: 79, y: 50, w: 4, h: 4, kind: 'workshop', shape: 'cyl', color: '#EFE2CE', roof: '#8A6A4A', icon: '🔨' },
    { id: 'bakery', name: '빵집', x: 89, y: 76, w: 4, h: 4, kind: 'bakery', shape: 'heart', color: '#F8E6D0', roof: '#D8704A', icon: '🥐' },
    { id: 'dojo', name: '격투 도장', x: 106, y: 74, w: 5, h: 5, kind: 'dojo', shape: 'dome', color: '#F2E0D2', roof: '#A0503C', icon: '🥋' },
    { id: 'observatory', name: '천문대', x: 128, y: 34, w: 4, h: 4, kind: 'observatory', shape: 'round', color: '#E6ECF6', roof: '#3A4A8A', icon: '🔭' },
    { id: 'spa', name: '온천관', x: 46, y: 62, w: 4, h: 4, kind: 'spa', shape: 'cyl', color: '#E8F2F0', roof: '#4A8A8A', icon: '♨️' }
  ];

  /* ══════════ 지역(바이옴) — 땅·소품·포켓몬 모습이 지역마다 다르다 ══════════ */
  const REGIONS = [
    { id: 'zero', name: '에리어 제로', form: '에리어제로 폼', tint: 0xE0B8FF, box: [40, 0, 66, 18] },
    { id: 'snow', name: '나페산 설산', form: '설산 폼', tint: 0xC4E6FF, box: [116, 2, 159, 36] },
    { id: 'beach', name: '동부 해변', form: '해변 폼', tint: 0xFFE6A8, box: [124, 40, 159, 68] },
    { id: 'desert', name: '서부 사막', form: '사막 폼', tint: 0xF2CE86, box: [2, 42, 38, 80] },
    { id: 'canyon', name: '바위 협곡', form: '협곡 폼', tint: 0xE0A283, box: [20, 78, 56, 110] },
    { id: 'lake', name: '오야호 호수', form: '호수 폼', tint: 0x9FD6F2, box: [94, 84, 126, 114] },
    { id: 'meadow', name: '남부 초원', form: '초원 폼', tint: 0xC8F0A0, box: [112, 108, 152, 146] }
  ];
  /* 설계 좌표(160) → 월드(1000) 로 확장 */
  (function () {
    REGIONS.forEach(function (r) { r.box = r.box.map(function (v) { return Math.round(v * SC); }); });
    TOWNS.forEach(function (t) { t.x = Math.round(t.x * SC); t.y = Math.round(t.y * SC); t.r = Math.round(t.r * SC * 0.62); t.rx = t.x; t.ry = t.y; });
    BUILD_PLAN.forEach(function (b) {
      b.x = Math.round(b.x * SC); b.y = Math.round(b.y * SC);
      b.w = Math.max(4, Math.round(b.w * 1.3)); b.h = Math.max(3, Math.round(b.h * 1.3));
    });
  })();
  function regionAt(x, z) {
    for (let i = 0; i < REGIONS.length; i++) {
      const b = REGIONS[i].box;
      if (x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3]) return REGIONS[i];
    }
    return null;
  }

  /* ── 건물·마을 대지 고르기 ──
     대지(사각형)와 그 둘레 margin 타일이 모두 물이 아닌 땅인지 보고,
     물에 걸렸으면 가장 가까운 땅자리를 빙 돌며 찾는다. (한 번만 도는 월드 생성용) */
  function plotFits(bx, by, w, h, m) {
    const mg = m == null ? 2 : m;
    for (let y = by - mg; y < by + h + mg; y++) for (let x = bx - mg; x < bx + w + mg; x++) {
      const i = W.at(x, y); if (i < 0) return false;
      const t = W.type[i];
      if (t === T.WATER || t === T.LAKE) return false;
    }
    return true;
  }
  function findLandSpot(bx, by, w, h, m) {
    if (plotFits(bx, by, w, h, m)) return { x: bx, y: by, moved: 0 };
    for (let r = 1; r <= 56; r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = bx + dx, ny = by + dy;
        if (plotFits(nx, ny, w, h, m)) return { x: nx, y: ny, moved: r };
      }
    }
    return null;
  }

  function genWorld() {
    initNoise(777);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const i = y * SIZE + x;
        const u = x / SC, v = y / SC;
        const e = fbm(u * 0.018, v * 0.018, 4) * 0.5 + 0.42 + fbm(u * 0.05 + 20, v * 0.05, 3) * 0.12;
        const moist = fbm(u * 0.014 + 90, v * 0.014 - 60, 3);
        const temp = fbm(u * 0.008 + 300, v * 0.008 - 70, 3);
        let h = Math.max(0.1, e * 9);
        let t;
        const cold = temp > 0.18 && (v < 52 || e > 0.66);
        if (e < 0.30) t = T.WATER;
        else if (e < 0.36) t = T.SAND;
        else if (cold) t = T.SNOW;
        else if (temp > 0.22 && moist < -0.05) t = T.DESERT;
        else if (e > 0.80) t = T.MOUNTAIN;
        else if (e > 0.70) t = T.ROCK;
        else if (moist > 0.2) t = T.DEEPGRASS;
        else t = T.GRASS;
        /* 높이 — 산은 더 높게, 언덕은 완만하게 오를 수 있도록 */
        if (e > 0.80) h += (e - 0.80) * 46;
        if (t === T.GRASS || t === T.DEEPGRASS) {
          const bump = fbm(u * 0.05 + 400, v * 0.05 - 220, 2);
          if (bump > 0.12) h += (bump - 0.12) * 26;
        }
        if (e < 0.30) h = Math.max(0.2, SEA - 0.6 - (0.30 - e) * 8);
        W.type[i] = t; W.h[i] = h;
      }
    }
    /* 곳곳의 웅덩이 */
    const pr = mulberry32(5150);
    for (let k = 0; k < 7; k++) {
      const px = Math.round(8 + pr() * (SIZE - 16)), py = Math.round(8 + pr() * (SIZE - 16));
      const rr = 2 + Math.floor(pr() * 2);
      for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) {
        if (x * x + y * y > rr * rr) continue;
        const i = W.at(px + x, py + y); if (i < 0) continue;
        if (W.h[i] < SEA + 1.2) continue;
        W.type[i] = T.LAKE; W.h[i] = SEA - 0.35 - (1 - Math.sqrt(x * x + y * y) / rr) * 0.9;
      }
    }
    /* 협곡 — 깊게 갈라진 계곡 */
    for (let y = 0; y < SIZE; y++) {
      const bx = 40 * SC + Math.sin(y / SC * 0.031) * 26 * SC + Math.sin(y / SC * 0.009) * 10 * SC;
      for (let w = -7; w <= 7; w++) {
        const i = W.at(Math.round(bx + w), y); if (i < 0) continue;
        if (Math.abs(w) <= 2) { W.type[i] = T.LAKE; W.h[i] = SEA - 1.0; }
        else if (Math.abs(w) <= 4) { W.h[i] = Math.min(W.h[i], SEA + 0.5); W.type[i] = T.ROCK; }
        else if (Math.abs(w) <= 6 && W.h[i] > SEA + 1.5) W.type[i] = T.ROCK;
      }
    }
    // 호수
    [[100, 100, 8], [26, 66, 7], [130, 120, 9]].forEach(function (L0) {
      const L = [Math.round(L0[0] * SC), Math.round(L0[1] * SC), Math.round(L0[2] * SC * 0.8)];
      for (let y = -L[2]; y <= L[2]; y++) for (let x = -L[2]; x <= L[2]; x++) {
        if (x * x + y * y > L[2] * L[2]) continue;
        const i = W.at(L[0] + x, L[1] + y); if (i < 0) continue;
        W.type[i] = T.LAKE; W.h[i] = Math.min(W.h[i], SEA - 0.2);
      }
    });
    // 마을 평탄화·길
    TOWNS.forEach(function (tw) {
      /* (1) 마을 중심이 물 위면 가장 가까운 땅으로 민다 */
      if (W.isWater(tw.x, tw.y)) {
        const s0 = findLandSpot(tw.x - 3, tw.y - 3, 6, 6, 2);
        if (s0) { tw.x = s0.x + 3; tw.y = s0.y + 3; tw.rx = tw.x; tw.ry = tw.y; }
      }
      for (let y = tw.y - tw.r; y <= tw.y + tw.r; y++) for (let x = tw.x - tw.r; x <= tw.x + tw.r; x++) {
        if (dist(x, y, tw.x, tw.y) > tw.r) continue;
        const i = W.at(x, y); if (i < 0) continue;
        if (W.type[i] === T.WATER || W.type[i] === T.LAKE) continue;
        W.type[i] = T.TOWN; W.h[i] = Math.max(W.h[i], 5.2);
      }
    });
    BUILD_PLAN.forEach(function (b) {
      /* (2) 건물 대지가 물(바다·호수·협곡·웅덩이)에 걸렸으면 가장 가까운 땅으로 옮긴다.
         물을 메우지 않고 땅 위에 세우는 것이 목적이다 — 우리 집도 예외가 아니다. */
      const spot = findLandSpot(b.x, b.y, b.w, b.h, 2);
      if (spot && (spot.x !== b.x || spot.y !== b.y)) { b.x = spot.x; b.y = spot.y; b.moved = spot.moved; }
      b.tx = b.x; b.ty = b.y; b.cx = b.x + b.w / 2; b.cy = b.y + b.h / 2;
      /* (3) 대지 높이 — 대지 안의 가장 높은 땅에 맞춰 평평하게 다진다.
         (예전엔 무조건 5.2라 낮은 땅·물가에서는 건물이 땅에 잠겼다) */
      let g = SEA + 0.9;            /* 최소한 물높이 위 */
      for (let y = b.ty; y < b.ty + b.h; y++) for (let x = b.tx; x < b.tx + b.w; x++) {
        const i = W.at(x, y); if (i < 0) continue;
        if (W.type[i] === T.WATER || W.type[i] === T.LAKE) continue;
        g = Math.max(g, W.h[i]);
      }
      g = Math.min(g, 9.5);        /* 산꾸대기까지 올려 땅을 깎지 않도록 */
      b.ground = g;
      for (let y = b.ty - 2; y < b.ty + b.h + 2; y++) for (let x = b.tx - 2; x < b.tx + b.w + 2; x++) {
        const i = W.at(x, y); if (i < 0) continue;
        if (W.type[i] === T.WATER || W.type[i] === T.LAKE) continue;   /* 물은 그대로 둔다 */
        W.type[i] = T.TOWN; W.h[i] = g;
      }
      for (let y = b.ty; y < b.ty + b.h; y++) for (let x = b.tx; x < b.tx + b.w; x++) {
        const i = W.at(x, y); if (i >= 0) W.block[i] = 1;
      }
      W.buildings.push(b);
    });
    // 길 연결
    const hub = { x: Math.round(85 * SC), y: Math.round(62 * SC) };
    TOWNS.forEach(function (t) { path(hub.x, hub.y, t.x, t.y); });
    path(hub.x, hub.y, Math.round(36 * SC), Math.round(96 * SC)); path(hub.x, hub.y, Math.round(132 * SC), Math.round(86 * SC)); path(hub.x, hub.y, Math.round(92 * SC), Math.round(32 * SC));
    // 나무·바위·꽃
    /* 20차 — 나무·바위가 너무 많다는 지적: 기존 밀도의 2/3(1/3 감소)로 낮춘다.
       건물 정문 앞(문 반경 4칸)은 나무·바위·꽃을 모두 비워 입구를 가리지 않게 한다. */
    W.doors = W.buildings.map(function (b) { return { x: b.cx, z: b.ty + b.h + 1.6, r: 4.0 }; });
    /* 2026-12-25 — 1000×1000 타일을 훑으며 문 반경(원)을 매번 hypot 으로 재던 비용(약 0.8초) 제거:
       문 주변 상자를 미리 표시해 두고, 그 상자 안에서만 정확한 원 검사를 한다(결과는 동일한 상위집합 필터). */
    W.doorMask = (function () {
      const m = new Uint8Array(SIZE * SIZE);
      W.doors.forEach(function (d) {
        const R = d.r + 2.2;
        const x0 = Math.max(0, Math.floor(d.x - R)), x1 = Math.min(SIZE - 1, Math.ceil(d.x + R));
        const z0 = Math.max(0, Math.floor(d.z - R)), z1 = Math.min(SIZE - 1, Math.ceil(d.z + R));
        for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) m[z * SIZE + x] = 1;
      });
      return m;
    })();
    W.nearDoor = function (x, z, extra) {
      const R = extra || 0;
      const ix = Math.floor(x), iz = Math.floor(z);
      if (ix >= 0 && iz >= 0 && ix < SIZE && iz < SIZE && !W.doorMask[iz * SIZE + ix]) return false;
      for (let i = 0; i < W.doors.length; i++) {
        const d = W.doors[i];
        if (Math.hypot(x - d.x, z - d.z) < d.r + R) return true;
      }
      return false;
    };
    const r = mulberry32(99);
    for (let y = 2; y < SIZE - 2; y++) for (let x = 2; x < SIZE - 2; x++) {
      const i = y * SIZE + x, t = W.type[i];
      if (W.block[i]) continue;
      const dn = 1 / (SC * SC) * 1.15;
      if (W.nearDoor(x, y)) continue;
      if ((t === T.DEEPGRASS || t === T.GRASS) && r() < (t === T.DEEPGRASS ? 0.10 : 0.035) * dn * 0.667) W.trees.push({ x: x + 0.3 + r() * 0.4, y: y + 0.3 + r() * 0.4 });
      else if (t === T.ROCK && r() < 0.22 * dn * 0.667) W.rocks.push({ x: x + 0.5, y: y + 0.5, s: 0.5 + r() * 0.8 });
      else if (t === T.GRASS && r() < 0.05 * dn) W.flowers.push({ x: x + 0.5, y: y + 0.5, c: r() });
    }
    /* ── 지역별 소품: 눈 덮인 소나무·선인장·갈대·야자수·테라 크리스탈·협곡 바위 ── */
    W.pines = []; W.cacti = []; W.reeds = []; W.palms = []; W.crystals = []; W.boulders = []; W.drifts = [];
    /* 20차 — 풍경 다양화: 산·언덕·동굴·절벽·바위섬을 따로 모아 그린다 */
    W.mountPeaks = []; W.roundHills = []; W.caves = []; W.cliffs = []; W.islets = []; W.valleyRocks = [];
    const rr2 = mulberry32(20261130);
    function dryLand(x, y) {
      const t = W.typeAt(x, y);
      if (W.isWater(x, y) || t === T.TOWN || W.block[W.at(x, y)]) return false;
      if (W.nearDoor(x, y, 0.5)) return false;
      return true;
    }
    REGIONS.forEach(function (reg) {
      const b = reg.box;
      for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) {
        if (!dryLand(x, y)) continue;
        const cx = x + 0.4 + rr2() * 0.2, cy = y + 0.4 + rr2() * 0.2;
        /* 밀도 — 타일마다 소품이 붙지 않도록 0~1 난수를 그대로 비교한다.
           (예전엔 /SC/SC 로 정규화해서 사실상 모든 타일에 소품이 생겼다) */
        const roll = rr2();
        if (reg.id === 'snow') {
          if (roll < 0.021) W.pines.push({ x: cx, y: cy, s: 0.8 + rr2() * 0.7 });
          else if (roll < 0.055) W.drifts.push({ x: cx, y: cy, s: 0.5 + rr2() * 0.8 });
          else if (roll < 0.060) W.crystals.push({ x: cx, y: cy, s: 0.6 + rr2() * 0.7, c: 0xBFE8FF });
        } else if (reg.id === 'desert') {
          if (roll < 0.015) W.cacti.push({ x: cx, y: cy, s: 0.8 + rr2() * 0.6 });
          else if (roll < 0.050) W.drifts.push({ x: cx, y: cy, s: 0.5 + rr2() * 0.8, sand: 1 });
        } else if (reg.id === 'canyon') {
          if (roll < 0.030) W.boulders.push({ x: cx, y: cy, s: 0.6 + rr2() * 1.0 });
          else if (roll < 0.030) W.valleyRocks.push({ x: cx, y: cy, s: 0.4 + rr2() * 0.5 });
        } else if (reg.id === 'beach') {
          if (roll < 0.014) W.palms.push({ x: cx, y: cy, s: 0.85 + rr2() * 0.4 });
          else if (roll < 0.032) W.reeds.push({ x: cx, y: cy, s: 0.8 + rr2() * 0.5 });
        } else if (reg.id === 'lake') {
          if (roll < 0.030) W.reeds.push({ x: cx, y: cy, s: 0.8 + rr2() * 0.6 });
        } else if (reg.id === 'zero') {
          if (roll < 0.018) W.crystals.push({ x: cx, y: cy, s: 0.9 + rr2() * 1.3, c: 0xB98AD8 });
        } else if (reg.id === 'meadow') {
          if (roll < 0.060) W.flowers.push({ x: cx, y: cy, c: rr2() });
        }
      }
    });
    /* ── 20차 풍경 확충 ────────────────────────────────────────────
       나무·바위를 1/3 줄인 자리에 산봉우리·둥근 언덕·동굴 입구·절벽·바다 바위섬을 섞는다. */
    const rs = mulberry32(7772026);
    for (let y = 4; y < SIZE - 4; y += 2) for (let x = 4; x < SIZE - 4; x += 2) {
      const i = W.at(x, y); if (i < 0) continue;
      const t = W.type[i], h = W.h[i];
      if (W.block[i] || W.nearDoor(x, y, 1)) continue;
      const roll = rs();
      if (W.mountPeaks.length < 260 && (t === T.MOUNTAIN || h > 8.6 || (t === T.SNOW && h > 9.5)) && roll < 0.05) {
        W.mountPeaks.push({ x: x + rs() * 0.6, y: y + rs() * 0.6, s: 0.65 + rs() * 0.72, snow: h > 8.2 ? 1 : 0, green: (t === T.GRASS || t === T.DEEPGRASS) ? 1 : 0 });
      } else if (t === T.ROCK && roll < 0.030) {
        W.caves.push({ x: x + 0.5, y: y + 0.5 });
      } else if (t === T.ROCK && roll < 0.085) {
        W.cliffs.push({ x: x + 0.5, y: y + 0.5, s: 0.8 + rs() * 1.1 });
      } else if ((t === T.GRASS || t === T.DEEPGRASS) && W.roundHills.length < 240 && roll < 0.0030) {
        W.roundHills.push({ x: x + 0.5, y: y + 0.5, s: 0.7 + rs() * 0.8 });
      }
    }
    /* 바다 바위섬 — 먼 바다에 작은 섬들을 띄운다(걸어서는 못 가고 보기만 하는 풍경) */
    for (let k = 0; k < 420; k++) {
      const x = 20 + rs() * (SIZE - 40), y = 20 + rs() * (SIZE - 40);
      if (!W.isWater(x, y)) continue;
      if (W.hAt(x, y) > SEA - 0.15) continue;
      if (Math.hypot(x - SIZE / 2, y - SIZE / 2) < 120) continue;
      W.islets.push({ x: x, y: y, s: 0.8 + rs() * 1.6, palm: rs() < 0.45 });
      if (W.islets.length >= 40) break;
    }
  }
  function path(x0, y0, x1, y1) {
    let x = Math.round(x0), y = Math.round(y0), g = 0;
    while ((x !== x1 || y !== y1) && g++ < 900) {
      const i = W.at(x, y);
      if (i >= 0 && W.type[i] !== T.WATER && W.type[i] !== T.LAKE && !W.block[i]) { W.type[i] = T.PATH; W.h[i] = Math.max(W.h[i], 4.6); }
      if (Math.abs(x1 - x) > Math.abs(y1 - y)) x += Math.sign(x1 - x); else y += Math.sign(y1 - y);
    }
  }
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* ── 3D ── */
  let G = null, stage = null, running = false, raf = 0, last = 0, worldRoot = null, terrain = null, water = null;
  let playerObj = null, playerChar = null, npcObjs = [], monObjs = [], itemObjs = [];
  const P = { pos: { x: 72 * 6.25, z: 62 * 6.25 }, y: 5, dir: { x: 0, z: 1 }, mode: 'walk', target: null, vx: 0, vz: 0, sprint: false, ride: false, jumpY: 0, jumpV: 0, glide: false };
  const PLAYER_R = 0.36;   // 몸 반지름 — 건물 벽에 붙는 거리
  const KEYS = {};
  const CAM = { fov: 52 };
  const CAM_HOME = new THREE.Vector3(0, 5.2, 11.5);   /* 배틀 카메라 기준점 — 매 프레임 새로 만들지 않는다 */
  /* 시선(카메라) — yaw 좌우 · pitch 위아래 · dist 화면에 담기는 거리(10×10 맞춤) */
  /* 29차 — 위아래 시야각 상한을 79° → 90°(π/2)로 넓혔다 */
  /* 31차 — yaw 는 360° 자유, pitch 는 하늘까지 넓게(-0.52 ~ 90°) */
  const LOOK = { yaw: 0, pitch: 1.15, dist: 21, minPitch: -0.52, maxPitch: Math.PI / 2 };
  let JOY = null;

  function initStage() {
    stage = $('#v3-stage'); if (!stage) return false;
    stage.innerHTML = '';
    const box = el('div', 'g3d-box'); box.id = 'v3-canvas-box'; stage.appendChild(box);
    G = E3D.create(box, { fov: CAM.fov, fogColor: 0xcfe8ff, fogNear: 55, fogFar: 170, shadow: true });
    if (!G.fallback) {
      E3D.sky(G, {});
      worldRoot = new THREE.Group(); G.scene.add(worldRoot);
      buildTerrain();
      buildWater();
      buildProps();
      buildBuildings();
      buildCraftTables();   /* 29차 — 제작대는 없앴다(빈 함수) */
      buildSolids();
      buildPlayer();
      place(85 * SC, 69 * SC);
      buildNPCs();
      buildStoryNpcs();
      buildWilds();
      buildGroundItems();
    }
    buildHUD();
    bindInput();
    return true;
  }

  const CHUNK = 20;
  let TCOL = null, VH = null;
  function buildVH() {
    VH = new Float32Array((SIZE + 1) * (SIZE + 1));
    for (let y = 0; y <= SIZE; y++) for (let x = 0; x <= SIZE; x++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 0; dy++) for (let dx = -1; dx <= 0; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= SIZE || yy >= SIZE) continue;
        s += W.h[yy * SIZE + xx]; n++;
      }
      VH[y * (SIZE + 1) + x] = n ? s / n : 0;
    }
  }
  function vh(x, y) { return VH[Math.max(0, Math.min(SIZE, y)) * (SIZE + 1) + Math.max(0, Math.min(SIZE, x))]; }
  function monthNow() { return new Date().getMonth() + 1; }
  const SEASON_TINT = { 12: 0xDCEAF8, 1: 0xDCEAF8, 2: 0xD8E8F4, 3: 0xC4ECB4, 4: 0xF6C8D8, 5: 0x96D48E, 6: 0x84D476, 7: 0x74CC66, 8: 0x80CC6E, 9: 0xE8C470, 10: 0xDE9A50, 11: 0xC8A478 };
  function seasonOfNow() { const m = monthNow(); return m >= 3 && m <= 5 ? '봄' : m >= 6 && m <= 8 ? '여름' : m >= 9 && m <= 11 ? '가을' : '겨울'; }
  /* 지면 팔레트 — 타일 색을 매번 Color·HSL 로 계산하면 청크 하나(400타일×4코너×4이웃)
     에 색 연산만 1만 번이 넘어 걷는 동안 프레임이 튄다. 팔레트(11종×rgb)를 달마다
     한 번만 만들어 두고, 타일은 곱셈 한 번으로 끝낸다. */
  const PAL = new Float32Array(11 * 3);
  let PAL_M = -1;
  const CELL_OF = { 0: 'water', 1: 'sand', 2: 'grass', 3: 'deepgrass', 4: 'desert', 5: 'snow', 6: 'mountain', 7: 'rock', 8: 'path', 9: 'town', 10: 'water' };
  function buildPalette(m) {
    if (PAL_M === m) return;
    PAL_M = m;
    const tint = new THREE.Color(SEASON_TINT[m] || 0x8FD08A);
    const winter = new THREE.Color(0xEAF4FF);
    const c = new THREE.Color();
    for (let t = 0; t < 11; t++) {
      c.setHex(COL[t] || 0x76c04e);
      if (t === T.GRASS || t === T.DEEPGRASS) {
        c.lerp(tint, 0.34);
        if (m === 12 || m === 1 || m === 2) c.lerp(winter, 0.42);
      }
      PAL[t * 3] = c.r; PAL[t * 3 + 1] = c.g; PAL[t * 3 + 2] = c.b;
    }
  }
  function tileNoise(i) { return ((Math.imul(i, 2654435761) >>> 0) / 4294967296); }
  /* 지형 — 20×20 청크, 가까운 곳만 만들고 멀어지면 버린다(1000×1000) */
  const VIEW_CH = 3;
  const TCH = new Map();
  let T_MAT = null;
  function makeChunkV(cx, cy) {
    const key = cx + ',' + cy;
    if (TCH.has(key)) return;
    if (cx < 0 || cy < 0 || cx * CHUNK >= SIZE || cy * CHUNK >= SIZE) return;
    const m = monthNow();
    buildPalette(m);
    const x0 = cx * CHUNK, y0 = cy * CHUNK;
    const x1 = Math.min(SIZE - 1, x0 + CHUNK - 1), y1 = Math.min(SIZE - 1, y0 + CHUNK - 1);
    const nT = (x1 - x0 + 1) * (y1 - y0 + 1);
    const pos = new Float32Array(nT * 12), col = new Float32Array(nT * 12), uv = new Float32Array(nT * 8);
    const idx = new Uint16Array(nT * 6);
    let vi = 0, ii = 0;
    /* 코너 색 — 이웃 4타일 평균(팔레트 + 타일별 미세 변화) */
    function ccAt(vx, vy, out) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let dy = -1; dy <= 0; dy++) for (let dx = -1; dx <= 0; dx++) {
        const x = vx + dx, y = vy + dy;
        if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
        const i = y * SIZE + x, t = W.type[i];
        const h = tileNoise(i) - 0.5;
        r += PAL[t * 3] + h * 0.055; g += PAL[t * 3 + 1] + h * 0.05; b += PAL[t * 3 + 2] + h * 0.045;
        n++;
      }
      if (!n) { out[0] = 0.46; out[1] = 0.75; out[2] = 0.31; return out; }
      out[0] = r / n; out[1] = g / n; out[2] = b / n;
      return out;
    }
    const c4 = [0, 0, 0];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * SIZE + x;
      const uvq = E3D.tileUV(CELL_OF[W.type[i]] || 'grass', (i * 2654435761) >> 5);
      /* TL, TR, BR, BL */
      ccAt(x, y, c4); pos[vi * 3] = x; pos[vi * 3 + 1] = vh(x, y); pos[vi * 3 + 2] = y; col[vi * 3] = c4[0]; col[vi * 3 + 1] = c4[1]; col[vi * 3 + 2] = c4[2]; uv[vi * 2] = uvq[0]; uv[vi * 2 + 1] = uvq[1]; vi++;
      ccAt(x + 1, y, c4); pos[vi * 3] = x + 1; pos[vi * 3 + 1] = vh(x + 1, y); pos[vi * 3 + 2] = y; col[vi * 3] = c4[0]; col[vi * 3 + 1] = c4[1]; col[vi * 3 + 2] = c4[2]; uv[vi * 2] = uvq[2]; uv[vi * 2 + 1] = uvq[3]; vi++;
      ccAt(x + 1, y + 1, c4); pos[vi * 3] = x + 1; pos[vi * 3 + 1] = vh(x + 1, y + 1); pos[vi * 3 + 2] = y + 1; col[vi * 3] = c4[0]; col[vi * 3 + 1] = c4[1]; col[vi * 3 + 2] = c4[2]; uv[vi * 2] = uvq[4]; uv[vi * 2 + 1] = uvq[5]; vi++;
      ccAt(x, y + 1, c4); pos[vi * 3] = x; pos[vi * 3 + 1] = vh(x, y + 1); pos[vi * 3 + 2] = y + 1; col[vi * 3] = c4[0]; col[vi * 3 + 1] = c4[1]; col[vi * 3 + 2] = c4[2]; uv[vi * 2] = uvq[6]; uv[vi * 2 + 1] = uvq[7]; vi++;
      const b0 = vi - 4;
      /* 위에서 보는 면이 앞이 되도록(기존과 같은 감김) */
      idx[ii] = b0; idx[ii + 1] = b0 + 2; idx[ii + 2] = b0 + 1;
      idx[ii + 3] = b0; idx[ii + 4] = b0 + 3; idx[ii + 5] = b0 + 2;
      ii += 6;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals(); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, T_MAT);
    mesh.receiveShadow = true;
    terrainObj.add(mesh);
    TCH.set(key, mesh);
  }
  function updateTerrain(px, pz, force) {
    if (!terrainObj) return;
    const cx = Math.floor(px / CHUNK), cy = Math.floor(pz / CHUNK);
    /* 아직 없는 청크를 '가까운 순서'로 모은다 */
    const want = [];
    for (let dz = -VIEW_CH; dz <= VIEW_CH; dz++) for (let dx = -VIEW_CH; dx <= VIEW_CH; dx++) {
      const kx = cx + dx, ky = cy + dz;
      if (TCH.has(kx + ',' + ky)) continue;
      want.push([kx, ky, dx * dx + dz * dz]);
    }
    if (want.length) {
      want.sort(function (a, b) { return a[2] - b[2]; });
      /* 시간 예산 안에서만 만든다 — 기기 속도에 맞춰 한 프레임에 몇 개든 만들고,
         느린 기기에서는 한두 개만 만들어 프레임이 튀지 않는다. */
      const budget = force ? 90 : 5;
      const t0 = (window.performance && performance.now) ? performance.now() : Date.now();
      for (let i = 0; i < want.length; i++) {
        makeChunkV(want[i][0], want[i][1]);
        if (!force && i >= 1) {
          const now = (window.performance && performance.now) ? performance.now() : Date.now();
          if (now - t0 > budget) break;
        }
      }
    }
    /* 멀어진 청크 반환 */
    TCH.forEach(function (mesh, key) {
      const p2 = key.split(',');
      if (Math.max(Math.abs(+p2[0] - cx), Math.abs(+p2[1] - cy)) > VIEW_CH + 1) {
        terrainObj.remove(mesh); mesh.geometry.dispose(); TCH.delete(key);
      }
    });
  }
  let terrainObj = null;
  function buildTerrain() {
    buildVH();
    T_MAT = E3D.groundMat();
    terrainObj = new THREE.Group(); terrainObj.name = 'terrainGroup';
    worldRoot.add(terrainObj);
    updateTerrain(SIZE / 2, SIZE / 2, true);
  }

  function buildWater() {
    const g = new THREE.PlaneGeometry(SIZE + 40, SIZE + 40, 24, 24); g.rotateX(-Math.PI / 2);
    water = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ color: 0x2f8fd0, map: E3D.waterTex(), transparent: true, opacity: 0.78, shininess: 110, specular: 0xbfe8ff }));
    water.position.set(SIZE / 2, SEA, SIZE / 2); worldRoot.add(water);
  }
  function buildProps() {
    const dummy = new THREE.Object3D();
    const m = monthNow();
    let leafCol = 0x3f8a3a;
    if (m >= 3 && m <= 5) leafCol = 0x6FC062;
    else if (m >= 9 && m <= 10) leafCol = 0xD8963A;
    else if (m === 11) leafCol = 0xB07050;
    else if (m === 12 || m <= 2) leafCol = 0xC8E0E8;
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.16, 1.3, 6), new THREE.MeshToonMaterial({ color: 0x6a4a2a }), W.trees.length);
    const leaf = new THREE.InstancedMesh(new THREE.SphereGeometry(0.85, 8, 7), new THREE.MeshToonMaterial({ color: leafCol }), W.trees.length);
    V_OCC.trunk = trunk; V_OCC.leaf = leaf; V_OCC.bases = [];
    W.trees.forEach(function (t, i) {
      const h = W.hAt(t.x, t.y);
      dummy.position.set(t.x, h + 0.65, t.y); dummy.scale.setScalar(1); dummy.updateMatrix(); trunk.setMatrixAt(i, dummy.matrix); const m1 = dummy.matrix.clone();
      dummy.position.set(t.x, h + 1.7, t.y); dummy.scale.set(1, 0.9, 1); dummy.updateMatrix(); leaf.setMatrixAt(i, dummy.matrix); const m2 = dummy.matrix.clone();
      V_OCC.bases.push([m1, m2]);
    });
    trunk.castShadow = leaf.castShadow = true;
    worldRoot.add(trunk); worldRoot.add(leaf);
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), new THREE.MeshToonMaterial({ color: 0x8f8a80 }), W.rocks.length);
    W.rocks.forEach(function (r, i) { dummy.position.set(r.x, W.hAt(r.x, r.y) + r.s * 0.3, r.y); dummy.scale.setScalar(r.s); dummy.rotation.set(i, i, 0); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix); });
    worldRoot.add(rocks);
    buildRegionProps(dummy);
  }
  /* 지역 소품 — 눈 소나무·선인장·갈대·야자수·테라 크리스탈·협곡 바위·모래/눈 언덕 */
  function buildRegionProps(dummy) {
    /* 소품을 64유닛 구역으로 나눠 인스턴스 메시를 만든다.
       한 덩어리로 만들면 화면 밖 소품까지 매 프레임 그려지지만,
       구역별로 나누면 시야 밖 구역은 통째로 컬링된다. */
    const BUCKET = 64;
    function inst(geo, mat, list, yOff, scaleFn, rot, shadow) {
      if (!list || !list.length) return null;
      const buckets = {};
      list.forEach(function (o) {
        const k = (Math.floor(o.x / BUCKET)) + ',' + (Math.floor(o.y / BUCKET));
        (buckets[k] || (buckets[k] = [])).push(o);
      });
      Object.keys(buckets).forEach(function (k) {
        const arr = buckets[k];
        const im = new THREE.InstancedMesh(geo, mat, arr.length);
        arr.forEach(function (o, i) {
          const h = W.hAt(o.x, o.y);
          dummy.position.set(o.x, h + yOff * (o.s || 1), o.y);
          const sc = scaleFn ? scaleFn(o) : (o.s || 1);
          dummy.scale.set(sc.x || sc, sc.y || sc, sc.z || sc);
          dummy.rotation.set(0, rot ? i * 1.7 : 0, 0);
          dummy.updateMatrix();
          im.setMatrixAt(i, dummy.matrix);
        });
        im.instanceMatrix.needsUpdate = true;
        im.castShadow = !!shadow; im.receiveShadow = true;
        im.computeBoundingSphere();
        im.name = 'prop';
        worldRoot.add(im);
      });
      return null;
    }
    /* 눈 덮인 소나무 */
    if (W.pines && W.pines.length) {
      inst(new THREE.CylinderGeometry(0.09, 0.14, 1.0, 5), E3D.toon(0x6A4A32), W.pines, 0.5, function (o) { return { x: o.s, y: o.s, z: o.s }; }, false, true);
      inst(new THREE.ConeGeometry(0.75, 1.2, 7), E3D.toon(0x2E5E46), W.pines, 1.15, function (o) { return { x: o.s, y: o.s * 1.1, z: o.s }; }, false, true);
      inst(new THREE.ConeGeometry(0.55, 0.85, 7), E3D.toon(0x3A7052), W.pines, 1.85, function (o) { return { x: o.s, y: o.s, z: o.s }; }, false, false);
      inst(new THREE.ConeGeometry(0.58, 0.34, 7), new THREE.MeshBasicMaterial({ color: 0xF4FBFF }), W.pines, 2.15, function (o) { return { x: o.s * 0.95, y: o.s, z: o.s * 0.95 }; }, false, false);
    }
    /* 눈더미·모래언덕 */
    if (W.drifts && W.drifts.length) {
      const white = W.drifts.filter(function (o) { return !o.sand; });
      const sand = W.drifts.filter(function (o) { return o.sand; });
      inst(new THREE.SphereGeometry(0.8, 10, 7), new THREE.MeshToonMaterial({ color: 0xF8FEFF }), white, 0.02, function (o) { return { x: o.s * 1.2, y: o.s * 0.55, z: o.s * 1.0 }; });
      inst(new THREE.SphereGeometry(0.8, 10, 7), new THREE.MeshToonMaterial({ color: 0xEFD6A0 }), sand, 0.02, function (o) { return { x: o.s * 1.3, y: o.s * 0.5, z: o.s * 1.05 }; });
    }
    /* 선인장 */
    if (W.cacti && W.cacti.length) {
      inst(new THREE.CylinderGeometry(0.16, 0.2, 1.1, 8), E3D.toon(0x4E9A50), W.cacti, 0.55, function (o) { return { x: o.s, y: o.s, z: o.s }; });
      inst(new THREE.CylinderGeometry(0.09, 0.1, 0.42, 6), E3D.toon(0x4E9A50), W.cacti, 0.75, function (o) { return { x: o.s, y: o.s, z: o.s }; });
    }
    /* 갈대 */
    if (W.reeds && W.reeds.length) {
      inst(new THREE.CylinderGeometry(0.035, 0.05, 0.9, 5), E3D.toon(0x7FA85A), W.reeds, 0.45, function (o) { return { x: o.s, y: o.s, z: o.s }; });
      inst(new THREE.ConeGeometry(0.07, 0.26, 6), E3D.toon(0xB08A4A), W.reeds, 0.95, function (o) { return { x: o.s, y: o.s, z: o.s }; });
    }
    /* 야자수 */
    if (W.palms && W.palms.length) {
      inst(new THREE.CylinderGeometry(0.1, 0.16, 1.7, 7), E3D.toon(0x9A7040), W.palms, 0.85, function (o) { return { x: o.s, y: o.s, z: o.s }; });
      inst(new THREE.ConeGeometry(1.0, 0.36, 7), E3D.toon(0x4FA85A), W.palms, 1.78, function (o) { return { x: o.s * 1.3, y: o.s, z: o.s * 1.3 }; });
      inst(new THREE.SphereGeometry(0.13, 8, 6), E3D.toon(0x8A5A2A), W.palms, 1.66, function (o) { return { x: o.s, y: o.s, z: o.s }; });
    }
    /* 협곡 바위 */
    if (W.boulders && W.boulders.length) {
      inst(new THREE.DodecahedronGeometry(0.7, 0), E3D.toon(0xB4784E), W.boulders, 0.42, function (o) { return { x: o.s * 1.2, y: o.s, z: o.s * 1.1 }; }, true);
    }
    /* ── 20차: 산봉우리 · 둥근 언덕 · 동굴 입구 · 절벽 · 바다 바위섬 ── */
    if (W.mountPeaks && W.mountPeaks.length) {
      /* 두 겹 원뿔 — 바위 산체 + 눈/풀 윗부분. 색을 나눠 회색 덩어리처럼 보이지 않게 */
      const rocky = W.mountPeaks.filter(function (o) { return !o.green; });
      const grassy = W.mountPeaks.filter(function (o) { return o.green; });
      if (rocky.length) inst(new THREE.ConeGeometry(2.1, 4.8, 9), E3D.toon(0x8E8A82), rocky, 2.2, function (o) { return { x: o.s, y: o.s * 1.0, z: o.s }; }, true, true);
      if (grassy.length) inst(new THREE.ConeGeometry(2.1, 4.6, 9), E3D.toon(0x5E9450), grassy, 2.1, function (o) { return { x: o.s, y: o.s * 0.9, z: o.s }; }, true, true);
      const snowy = W.mountPeaks.filter(function (o) { return o.snow; });
      if (snowy.length) {
        inst(new THREE.ConeGeometry(1.28, 2.4, 9), new THREE.MeshToonMaterial({ color: 0xF4FBFF }), snowy, 4.7, function (o) { return { x: o.s, y: o.s * 1.0, z: o.s }; }, false, false);
        inst(new THREE.ConeGeometry(0.66, 1.1, 9), new THREE.MeshToonMaterial({ color: 0xFFFFFF }), snowy, 6.1, function (o) { return { x: o.s, y: o.s * 1.0, z: o.s }; }, false, false);
      } else {
        inst(new THREE.ConeGeometry(1.24, 2.0, 9), E3D.toon(0xA8A49A), W.mountPeaks, 4.6, function (o) { return { x: o.s, y: o.s * 1.0, z: o.s }; }, false, false);
      }
    }
    if (W.roundHills && W.roundHills.length) {
      const grassH = W.roundHills.filter(function (o) { return !o.sand; });
      const sandH = W.roundHills.filter(function (o) { return o.sand; });
      inst(new THREE.SphereGeometry(1.6, 9, 7), E3D.toon(0x5FA84A), grassH, 0.05, function (o) { return { x: o.s * 1.8, y: o.s * 0.34, z: o.s * 1.6 }; }, false, true);
      inst(new THREE.SphereGeometry(1.6, 9, 7), E3D.toon(0xE8D49A), sandH, 0.05, function (o) { return { x: o.s * 1.4, y: o.s * 0.26, z: o.s * 1.2 }; }, false, false);
    }
    if (W.cliffs && W.cliffs.length) {
      inst(new THREE.BoxGeometry(1.6, 5.2, 1.3), E3D.toon(0x9A9084), W.cliffs, 2.4, function (o) { return { x: o.s, y: o.s, z: o.s * 0.8 }; }, true, true);
    }
    if (W.valleyRocks && W.valleyRocks.length) {
      inst(new THREE.DodecahedronGeometry(0.55, 0), E3D.toon(0xB09070), W.valleyRocks, 0.3, function (o) { return { x: o.s, y: o.s * 0.8, z: o.s }; }, true);
    }
    /* 동굴 입구 — 바위 아치 + 어두운 입. 가까이 가면 들어갈 수 있다 */
    if (W.caves && W.caves.length) {
      const cg = new THREE.Group();
      W.caves.forEach(function (c) {
        const g = new THREE.Group();
        const h = W.hAt(c.x, c.y);
        const arch = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.34, 8, 16, Math.PI), E3D.toon(0x8A8478));
        arch.position.y = h + 1.1; arch.rotation.x = 0; g.add(arch);
        const mouth = new THREE.Mesh(new THREE.CircleGeometry(1.05, 16), new THREE.MeshBasicMaterial({ color: 0x14161C }));
        mouth.position.set(0, h + 1.0, -0.1); g.add(mouth);
        const rock1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), E3D.toon(0x9A9488));
        rock1.position.set(-1.5, h + 0.5, 0.2); g.add(rock1);
        const rock2 = rock1.clone(); rock2.position.set(1.5, h + 0.4, 0.1); g.add(rock2);
        g.position.set(c.x - (c.x - 0), 0, c.y); g.position.set(c.x, 0, c.y);
        g.userData.cave = c;
        cg.add(g);
      });
      worldRoot.add(cg);
    }
    /* 바다 바위섬 */
    if (W.islets && W.islets.length) {
      inst(new THREE.DodecahedronGeometry(1.0, 0), E3D.toon(0x8A8278), W.islets, 0.2, function (o) { return { x: o.s * 1.5, y: o.s * 0.9, z: o.s * 1.4 }; });
      const palms = W.islets.filter(function (o) { return o.palm; });
      if (palms.length) {
        inst(new THREE.CylinderGeometry(0.08, 0.12, 1.7, 6), E3D.toon(0x9A7040), palms, 1.2, function (o) { return { x: o.s, y: o.s, z: o.s }; });
        inst(new THREE.ConeGeometry(0.9, 0.34, 7), E3D.toon(0x4FA85A), palms, 2.1, function (o) { return { x: o.s * 1.2, y: o.s, z: o.s * 1.2 }; });
      }
    }
    /* 테라 크리스탈 — 은은하게 빛난다 */
    if (W.crystals && W.crystals.length) {
      const glow = W.crystals.filter(function (o) { return (o.c || 0x9FE8FF) > 0xC00000; });
      const blue = W.crystals.filter(function (o) { return (o.c || 0x9FE8FF) <= 0xC00000; });
      inst(new THREE.OctahedronGeometry(0.4, 0), new THREE.MeshBasicMaterial({ color: 0xBFE8FF }), blue, 0.45, function (o) { return { x: o.s, y: o.s * 1.6, z: o.s }; }, true);
      inst(new THREE.OctahedronGeometry(0.4, 0), new THREE.MeshBasicMaterial({ color: 0xD8A8FF }), glow, 0.45, function (o) { return { x: o.s, y: o.s * 1.6, z: o.s }; }, true);
    }
  }
  function vSign(text, bg, fg) {
    const c = document.createElement('canvas'); c.width = 320; c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = bg || '#FFF8E8'; g.fillRect(0, 0, 320, 96);
    g.strokeStyle = 'rgba(90,70,40,.3)'; g.lineWidth = 6; g.strokeRect(3, 3, 314, 90);
    g.fillStyle = fg || '#4A3A22'; g.font = 'bold 44px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(text).slice(0, 11), 160, 52);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function vAddSign(g, text, y, z, w, bg, fg) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w || 2.4, (w || 2.4) * 0.30), new THREE.MeshBasicMaterial({ map: vSign(text, bg, fg), transparent: true }));
    m.position.set(0, y, z); g.add(m);
    const back = new THREE.Mesh(new THREE.BoxGeometry((w || 2.4) + 0.1, (w || 2.4) * 0.30 + 0.1, 0.06), new THREE.MeshToonMaterial({ color: 0x6A5A4A }));
    back.position.set(0, y, z - 0.04); g.add(back);
  }
  function buildBuildings() {
    W.buildings.forEach(function (b) {
      const grp = new THREE.Group();
      grp.position.set(b.cx, W.hAt(b.cx, b.cy), b.cy);
      const wallCol = new THREE.Color(b.color);
      const roofCol = new THREE.Color(b.roof || '#C8603E');
      const d = b.h * 0.84, w = b.w * 0.84, fh = 2.3;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.98, 0.36, b.h * 0.98), new THREE.MeshToonMaterial({ color: 0xC8C0B0 }));
      plinth.position.y = 0.18; plinth.receiveShadow = true; grp.add(plinth);
      function floors(n, col) {
        const hgt = n * fh;
        const wall = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), new THREE.MeshToonMaterial({ color: col || wallCol }));
        wall.position.y = 0.22 + hgt / 2; wall.castShadow = true; wall.receiveShadow = true; grp.add(wall);
        for (let i = 1; i < n; i++) {
          const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.14, d + 0.06), new THREE.MeshToonMaterial({ color: 0xFFFFFF }));
          band.position.y = 0.22 + i * fh; grp.add(band);
        }
        return hgt;
      }
      function winRow(y, count) {
        const mat = new THREE.MeshBasicMaterial({ color: 0x3A4A5A });
        const faces = [[0, d / 2 + 0.03, 0], [w / 2 + 0.03, 0, Math.PI / 2], [-w / 2 - 0.03, 0, -Math.PI / 2]];
        faces.forEach(function (f) {
          const span = (f[2] === 0) ? w : d;
          for (let i = 0; i < count; i++) {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.56), mat);
            const off = (i - (count - 1) / 2) * (span / (count + 0.4));
            if (f[2] === 0) m.position.set(off, y, f[1]); else m.position.set(f[1], y, off);
            m.rotation.y = f[2]; grp.add(m);
          }
        });
      }
      /* 29차 — 어떤 건물이든 입구와 이름이 정면에서 보이게
         기둥·상인방(이름판 받침)·두 짝 문·등붙·디딤돌을 벽면 밖으로 내민다.
         이름판은 기둥·차양·장식(최대 0.32 돌출)보다 더 앞(z+0.65)에 있어 가려지지 않는다. */
      function entrance(label, frontZ) {
        const fz = frontZ == null ? d / 2 : frontZ;
        const PW = Math.max(1.9, Math.min(3.4, w * 0.52));
        const cream = new THREE.MeshToonMaterial({ color: 0xF6EEDC });
        const darkWood = new THREE.MeshToonMaterial({ color: 0x4A3A2A });
        /* 좌우 기둥 */
        [-1, 1].forEach(function (s) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.62, 0.24), cream);
          p.position.set(s * (PW / 2 + 0.11), 1.31, fz + 0.46); p.castShadow = true; grp.add(p);
        });
        /* 두 짝 문 + 유리창 + 손잡이 */
        [-1, 1].forEach(function (s) {
          const dm = new THREE.Mesh(new THREE.BoxGeometry(PW * 0.42, 2.05, 0.12), darkWood);
          dm.position.set(s * PW * 0.22, 1.05, fz + 0.05); grp.add(dm);
          const glMat7 = new THREE.MeshBasicMaterial({ color: 0xBFE4F5 }); try { VIO_WIN_MATS.push(glMat7); } catch (eW7) { }
          const gl = new THREE.Mesh(new THREE.PlaneGeometry(PW * 0.30, 0.62), glMat7);
          gl.position.set(s * PW * 0.22, 1.52, fz + 0.115); grp.add(gl);
          const kn = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd44f }));
          kn.position.set(s * 0.10, 1.02, fz + 0.12); grp.add(kn);
        });
        const arch = new THREE.Mesh(new THREE.TorusGeometry(PW * 0.30, 0.07, 6, 16, Math.PI), cream);
        arch.position.set(0, 2.04, fz + 0.13); grp.add(arch);
        /* 이름판 — 상인방 앞면에 크게 */
        const bW = Math.min(PW + 0.6, 3.6);
        const beam = new THREE.Mesh(new THREE.BoxGeometry(bW + 0.24, bW * 0.32 + 0.14, 0.26), cream);
        beam.position.set(0, 2.66, fz + 0.52); beam.castShadow = true; grp.add(beam);
        if (label) {
          const back2 = new THREE.Mesh(new THREE.BoxGeometry(bW + 0.08, bW * 0.32 + 0.06, 0.04), new THREE.MeshToonMaterial({ color: 0x6A5A4A }));
          back2.position.set(0, 2.66, fz + 0.635); grp.add(back2);
          const signM = new THREE.Mesh(new THREE.PlaneGeometry(bW, bW * 0.32), new THREE.MeshBasicMaterial({ map: vSign(label, '#FFF8E8', '#3A2A1A'), transparent: true }));
          signM.position.set(0, 2.66, fz + 0.665); grp.add(signM);
        }
        /* 등붙 2개 */
        [-1, 1].forEach(function (s) {
          const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFF2C0 }));
          lamp.position.set(s * (PW / 2 + 0.30), 2.22, fz + 0.34); grp.add(lamp);
        });
        /* 디딤돌 2단 */
        const st1 = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.5, 0.14, 0.74), new THREE.MeshToonMaterial({ color: 0xE0D8C8 }));
        st1.position.set(0, 0.07, fz + 0.30); st1.receiveShadow = true; grp.add(st1);
        const st2 = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.2, 0.14, 0.44), new THREE.MeshToonMaterial({ color: 0xEDE6D6 }));
        st2.position.set(0, 0.20, fz + 0.16); grp.add(st2);
        return fz;
      }
      function door(label, frontZ) {
        const fz = entrance(label, frontZ);
        b.entryFace = fz;
        b.entrySign = fz + 0.665;
        return fz;
      }
      function pyramid(h2, col, yBase) {
        const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(b.w, b.h) * 0.58, h2, 4), new THREE.MeshToonMaterial({ color: col, flatShading: true }));
        const y0 = (yBase != null ? yBase : 0.22 + 0.6);
        roof.position.y = y0 + h2 / 2; roof.rotation.y = Math.PI / 4; roof.castShadow = true; grp.add(roof);
        return roof;
      }
      function columns(k, h2, col) {
        [-1, -0.34, 0.34, 1].slice(0, k).forEach(function (f) {
          const x = w * 0.5 * f;
          const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, h2, 10), new THREE.MeshToonMaterial({ color: new THREE.Color(col || '#F2EEE2') }));
          shaft.position.set(x, h2 / 2, d / 2 + 0.30); shaft.castShadow = true; grp.add(shaft);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), new THREE.MeshToonMaterial({ color: new THREE.Color(col || '#E8E0D0') }));
          cap.position.set(x, h2, d / 2 + 0.30); grp.add(cap);
          const base = cap.clone(); base.position.y = 0.10; grp.add(base);
        });
      }
      function dome(r, y, col) {
        const dr = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.03, 0.7, 22), new THREE.MeshToonMaterial({ color: 0xEDE6D8 }));
        dr.position.y = y; dr.castShadow = true; grp.add(dr);
        const dm = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: col }));
        dm.position.y = y + 0.35; dm.castShadow = true; grp.add(dm);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 8), new THREE.MeshToonMaterial({ color: 0xE8C860 }));
        tip.position.y = y + 0.35 + r + 0.3; grp.add(tip);
      }
      let floorsN = 2;
      if (b.kind === 'academy') floorsN = 4;
      else if (b.kind === 'elite') floorsN = 5;
      else if (/^gym\d$/.test(b.kind || '')) floorsN = 3;
      else if (/^star\d$/.test(b.kind || '')) floorsN = 3;
      else if (b.kind === 'lab') floorsN = 3;
      else if (b.kind === 'center' || b.kind === 'mart') floorsN = 2;
      else if (b.kind === 'home') floorsN = 2;
      let hgt = floors(floorsN);
      /* ── 20차: 네모·세모 외에 돔형·원형·원통형·하트·별 모양 건물 ──
         모양이 있는 건물은 아래의 네모 창문 장식을 건너뛰고 모양에 맞는 몸체를 세운다. */
      let shaped = false;
      if (b.shape) {
        shaped = true;
        const bodyMat = new THREE.MeshToonMaterial({ color: wallCol });
        const H = Math.max(3.2, floorsN * fh * 0.95);
        hgt = H;
        let frontZ = d / 2;            /* 29차 — 몸체 앞면(입구가 붙는 면) */
        if (b.shape === 'round') {
          const rad = Math.min(w, d) * 0.52;
          const body = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.04, H, 26), bodyMat);
          body.position.y = 0.22 + H / 2; body.castShadow = true; body.receiveShadow = true; grp.add(body);
          const rim = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.1, rad * 1.1, 0.22, 28), new THREE.MeshToonMaterial({ color: 0xF6EEDC }));
          rim.position.y = 0.22 + H; grp.add(rim);
          dome(rad * 0.92, 0.22 + H + 0.14, roofCol);
          for (let i = 0; i < 10; i++) {
            const a = i / 10 * Math.PI * 2;
            const win = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.58), new THREE.MeshBasicMaterial({ color: 0x3A4A5A }));
            win.position.set(Math.cos(a) * rad * 1.005, 0.22 + H * 0.62, Math.sin(a) * rad * 1.005);
            win.rotation.y = -a + Math.PI / 2; grp.add(win);
          }
          frontZ = rad * 1.04;
        } else if (b.shape === 'cyl') {
          const rad = Math.min(w, d) * 0.44;
          const body = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.06, H * 1.25, 20), bodyMat);
          body.position.y = 0.22 + H * 0.62; body.castShadow = true; body.receiveShadow = true; grp.add(body);
          for (let i = 0; i < 3; i++) {
            const ring = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.12, rad * 1.12, 0.16, 22), new THREE.MeshToonMaterial({ color: 0xF6EEDC }));
            ring.position.y = 0.22 + H * (0.35 + i * 0.36); grp.add(ring);
          }
          const roof = new THREE.Mesh(new THREE.ConeGeometry(rad * 1.22, 1.6, 20), new THREE.MeshToonMaterial({ color: roofCol }));
          roof.position.y = 0.22 + H * 1.26 + 0.7; roof.castShadow = true; grp.add(roof);
          hgt = H * 1.25;
          frontZ = rad * 1.06;
        } else if (b.shape === 'heart') {
          /* 하트 집 — 원 두 개 + 아래로 모이는 삼각 */
          const r0 = Math.min(w, d) * 0.30;
          [[-r0 * 0.55, 0, 1], [r0 * 0.55, 0, 1]].forEach(function (o) {
            const sp = new THREE.Mesh(new THREE.SphereGeometry(r0, 16, 12), bodyMat);
            sp.position.set(o[0], 0.22 + H * 0.62, 0); sp.castShadow = true; grp.add(sp);
          });
          const tip = new THREE.Mesh(new THREE.ConeGeometry(r0 * 1.25, H * 0.62, 16), bodyMat);
          tip.position.y = 0.22 + H * 0.16; tip.rotation.z = Math.PI; tip.castShadow = true; grp.add(tip);
          const heartRoof = new THREE.Mesh(new THREE.SphereGeometry(r0 * 0.55, 14, 10), new THREE.MeshToonMaterial({ color: roofCol }));
          heartRoof.position.set(0, 0.22 + H * 1.02, 0); heartRoof.scale.set(1.5, 0.7, 1.2); grp.add(heartRoof);
          frontZ = r0;
        } else if (b.shape === 'star') {
          /* 별 모양 — 오각기둥 몸체 + 별빛 지붕 */
          const rad = Math.min(w, d) * 0.55;
          const body = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, H, 5), bodyMat);
          body.position.y = 0.22 + H / 2; body.rotation.y = Math.PI / 10; body.castShadow = true; grp.add(body);
          const starTop = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.05, rad * 1.05, 0.2, 5), new THREE.MeshToonMaterial({ color: 0xE8C860 }));
          starTop.position.y = 0.22 + H; starTop.rotation.y = Math.PI / 10; grp.add(starTop);
          const spike = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.62, 1.5, 5), new THREE.MeshToonMaterial({ color: roofCol }));
          spike.position.y = 0.22 + H + 0.82; spike.rotation.y = Math.PI / 10; grp.add(spike);
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), new THREE.MeshBasicMaterial({ color: 0xFFF2B0 }));
          orb.position.y = 0.22 + H + 1.7; grp.add(orb);
          frontZ = rad * 0.95;
        } else if (b.shape === 'dome') {
          const body = new THREE.Mesh(new THREE.BoxGeometry(w, H * 0.78, d), bodyMat);
          body.position.y = 0.22 + H * 0.39; body.castShadow = true; body.receiveShadow = true; grp.add(body);
          const drum = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, d) * 0.52, Math.min(w, d) * 0.52, 0.7, 24), new THREE.MeshToonMaterial({ color: 0xF6EEDC }));
          drum.position.y = 0.22 + H * 0.78 + 0.35; grp.add(drum);
          dome(Math.min(w, d) * 0.5, 0.22 + H * 0.78 + 0.66, roofCol);
          winRow(0.22 + H * 0.44, 3);
          hgt = H * 0.78;
          frontZ = d / 2;
        }
        door(b.name, frontZ);
        if (b.kind === 'academy') { /* 아카데미는 모양이 아니라 아래 장식을 쓴다 */ }
      }
      /* 지하층(반지하) — 어둡게 꺼진 창이 있는 아래층 */
      if (!shaped && (b.kind === 'elite' || /^star\d$/.test(b.kind) || b.kind === 'academy' || b.kind === 'lab')) {
        const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.9, d + 0.14), new THREE.MeshToonMaterial({ color: 0x5A5A66 }));
        base.position.y = -0.18; base.receiveShadow = true; grp.add(base);
        for (let i = 0; i < 3; i++) {
          const bw = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ color: 0x2A3440 }));
          bw.position.set((i - 1) * 1.1, -0.16, d / 2 + 0.09); grp.add(bw);
        }
        const stair = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, 0.6), new THREE.MeshToonMaterial({ color: 0xB8B0A0 }));
        stair.position.set(w * 0.28, -0.28, d / 2 + 0.5); grp.add(stair);
      }
      if (shaped) { winRow(0.22 + 1.15, 2); }
      if (!shaped) {
      for (let i = 1; i < floorsN; i++) winRow(0.22 + i * fh + 1.0, 2);
      winRow(0.22 + 1.15, b.kind === 'academy' ? 4 : 2);
      if (b.kind === 'academy') {
        /* 20차 — 오리지널 팔데아 아카데미처럼 더 크고 웅장하게:
           넓은 계단, 6기둥 현관, 양쪽 탑, 중앙 돔, 금장 테두리, 큰 간판, 깃발 */
        const matCream = new THREE.MeshToonMaterial({ color: 0xF6EEDC });
        const matGold = new THREE.MeshToonMaterial({ color: 0xE8C860 });
        for (let i = 0; i < 4; i++) {
          const st = new THREE.Mesh(new THREE.BoxGeometry(w * (0.5 + i * 0.12), 0.22, 0.7), matCream);
          st.position.set(0, 0.11 + i * 0.11, d / 2 + 1.6 - i * 0.55); st.receiveShadow = true; grp.add(st);
        }
        columns(6, 3.0, '#F8F2E2');
        const ped = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, 0.6, 0.5), matCream);
        ped.position.set(0, 3.3, d / 2 + 0.26); grp.add(ped);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, 0.16, 0.56), matGold);
        trim.position.set(0, 3.66, d / 2 + 0.26); grp.add(trim);
        /* 51차 — 「오른쪽에 기둥같이 따로 떨어진 구조물」의 원인: 탑을 [1, 2]로 돌려
           두 번째 탑이 몸체 밖(오른쪽 w*1.04)에 홀로 서 있었다.
           이제 [1, -1]로 좌우 대칭으로 세워, 오른쪽에 떨어져 있던 탑이 아카데미 왼쪽으로 와
           몸체와 맞닿아 하나로 합쳐진다(아래 받침 고리·연결 벽으로 이음새를 자연스럽게). */
        [1, -1].forEach(function (side) {
          const tw = b.w * 0.16, th = hgt + 3.2;
          const tx = side * w * 0.52;
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(tw, tw * 1.08, th, 14), matCream);
          tower.position.set(tx, 0.22 + th / 2, 0); tower.castShadow = true; grp.add(tower);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(tw * 1.35, 2.2, 14), new THREE.MeshToonMaterial({ color: roofCol }));
          cap.position.set(tx, 0.22 + th + 1.1, 0); cap.castShadow = true; grp.add(cap);
          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), matGold);
          ball.position.set(tx, 0.22 + th + 2.35, 0); grp.add(ball);
          const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6), new THREE.MeshBasicMaterial({ color: 0xE8A03C, side: THREE.DoubleSide }));
          flag.position.set(tx + 0.55, 0.22 + th + 1.9, 0); grp.add(flag);
          /* 몸체와 닿는 이음새 — 받침 고리 + 연결 벽 + 금장 띠 */
          const collar = new THREE.Mesh(new THREE.CylinderGeometry(tw * 1.12, tw * 1.16, 0.5, 14), matCream);
          collar.position.set(tx, 0.42, 0); collar.castShadow = true; grp.add(collar);
          const bridge = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(tx) - w * 0.5 + 0.5, hgt * 0.7, tw * 1.1), matCream);
          bridge.position.set(side * (w * 0.5 + (Math.abs(tx) - w * 0.5) * 0.25), 0.22 + hgt * 0.35, 0);
          bridge.castShadow = true; grp.add(bridge);
          const band = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(tx) - w * 0.5 + 0.54, 0.14, tw * 1.14), matGold);
          band.position.set(bridge.position.x, 0.22 + hgt * 0.7, 0); grp.add(band);
        });
        dome(Math.min(w, d) * 0.34, 0.22 + hgt + 0.4, roofCol);
        const roof2 = new THREE.Mesh(new THREE.ConeGeometry(w * 0.30, 2.2, 4), new THREE.MeshToonMaterial({ color: roofCol, flatShading: true }));
        roof2.position.y = 0.22 + hgt + 1.6; roof2.rotation.y = Math.PI / 4; roof2.castShadow = true; grp.add(roof2);
        /* 29차 — 이름을 기둥(0.30)보다 앞에 세워 가리지 않게, 한국어 이름 크게 */
        vAddSign(grp, '오렌지 아카데미', 0.22 + hgt * 0.72, d / 2 + 0.42, Math.min(w * 0.9, 6.4), '#FBF3DE', '#7A4A18');
        vAddSign(grp, 'ORANGE ACADEMY', 0.22 + hgt * 0.72 - 0.78, d / 2 + 0.42, Math.min(w * 0.55, 3.6), '#FBF3DE', '#8A5A20');
        door('오렌지 아카데미', d / 2 - 0.10);
      } else if (b.kind === 'elite') {
        columns(4, 3.4, '#C8B070');
        dome(2.1, 0.22 + hgt + 0.5, roofCol);
        door('사천왕 성');
      } else if (b.kind === 'center') {
        dome(1.5, 0.22 + hgt + 0.4, roofCol);
        door('포켓몬센터');
      } else if (b.kind === 'mart') {
        for (let i = 0; i < 6; i++) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(w / 6.2, 0.06, 0.7), new THREE.MeshToonMaterial({ color: i % 2 ? 0xFFFFFF : 0x3B6FD4 }));
          strip.position.set(-w / 2 + w / 6.2 * (i + 0.5), 2.1, d / 2 + 0.32); strip.rotation.x = -0.18; grp.add(strip);
        }
        pyramid(2.0, roofCol, hgt - 1.0);
        door('프렌들리숍');
      } else if (/^gym\d$/.test(b.kind)) {
        pyramid(2.2, roofCol, hgt - 1.1);
        door(b.name);
        const banner = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.6, 0.06), new THREE.MeshToonMaterial({ color: roofCol }));
        banner.position.set(w * 0.36, 1.5, d / 2 + 0.06); grp.add(banner);
      } else if (/^star\d$/.test(b.kind)) {
        // 어두운 기지 + 네온 테두리
        const neon = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.12, d + 0.1), new THREE.MeshBasicMaterial({ color: roofCol }));
        neon.position.y = 0.22 + hgt; grp.add(neon);
        pyramid(1.8, roofCol, hgt - 0.9);
        door(b.name);
      } else if (b.kind === 'lab') {
        const glass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, hgt * 0.7, d * 0.92), new THREE.MeshPhongMaterial({ color: 0x9FD8F0, transparent: true, opacity: 0.55, shininess: 120 }));
        glass.position.y = 0.22 + hgt * 0.42; grp.add(glass);
        pyramid(1.6, roofCol, hgt - 0.8);
        door('연구소');
      } else if (b.kind === 'home') {
        pyramid(2.0, roofCol, hgt - 1.0);
        door('우리 집');
        const chim = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.0, 0.4), new THREE.MeshToonMaterial({ color: 0xB87A5A }));
        chim.position.set(w * 0.3, 0.22 + hgt + 1.2, -d * 0.2); grp.add(chim);
      } else {
        pyramid(2.0, roofCol, hgt - 1.0);
        door(b.name);
      }
      }
      b.obj = grp; worldRoot.add(grp);
    });
  }
  /* ── 제작대 (2026-12-06 26차 → 2026-12-08 29차 폐지) ─────────────
     사용자 요청: "바이올렛은 제작대 없이 재료와 레시피 있으면 학습문제 풀고 제작할 수 있게
     해주고 제작대 없애줘" — 그래서 바이올렛에는 제작대 3D 오브젝트를 두지 않고,
     가방의 '제작' 화면에서 어디서든 문제를 풀고 만들 수 있게 바꿨다.
     (포코피아의 제작대는 그대로 둔다.) */
  W.benches = [];
  function buildCraftTables() { W.benches = []; }

  function nearBenchV(r) {
    const R = r || 2.8;
    for (let i = 0; i < (W.benches || []).length; i++) {
      const b = W.benches[i];
      if (dist(P.pos.x, P.pos.z, b.x, b.z) < R) return b;
    }
    return null;
  }
  /* 뚝딱거리는 불똥 — 짧게 튀어 오르는 작은 빛 조각 */
  function craftSparks(n) {
    if (!worldRoot || !G || G.fallback) return;
    const grp = new THREE.Group();
    const cnt = n || 10;
    for (let i = 0; i < cnt; i++) {
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xFFE8A0 : 0xFFB060 }));
      s2.position.set((Math.random() - 0.5) * 0.6, 0.9 + Math.random() * 0.5, (Math.random() - 0.5) * 0.6);
      s2.userData.v = { x: (Math.random() - 0.5) * 1.6, y: 1.4 + Math.random() * 1.2, z: (Math.random() - 0.5) * 1.6 };
      grp.add(s2);
    }
    grp.position.set(P.pos.x, P.y, P.pos.z);
    worldRoot.add(grp);
    const t0 = performance.now();
    let last = t0;
    (function step() {
      const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
      grp.children.forEach(function (m) {
        const v = m.userData.v;
        v.y -= dt * 6.0;
        m.position.x += v.x * dt; m.position.y += v.y * dt; m.position.z += v.z * dt;
        m.scale.multiplyScalar(1 - dt * 0.6);
      });
      if (now - t0 < 900) requestAnimationFrame(step);
      else { worldRoot.remove(grp); grp.children.forEach(function (m) { m.geometry.dispose(); m.material.dispose(); }); }
    })();
  }

  /* ChatGPT 「테라 리조넌스 주인공 6명 3d 모델 개발」 방의 최종 GLB(리코·로드·도트)를 주인공 3D로 쓴다.
     · 먼저 지금까지의 프로시저럴 캐릭터를 세워 두고, GLB가 도착하면 그 자리에서 바꿔 끼운다(로딩 지연 대비)
     · GLB에는 리깅이 없어서 hero3d.js가 정점을 다리·팔 뼈대로 나눠 걷기·달리기·바이크 자세를 만든다 */
  let heroSeat = 0.33, heroToken = 0;
  function loadHero(id) {
    const token = ++heroToken;
    window.__heroDbg = { id: id, token: token, has: !!window.HERO3D, stage: 1 };
    if (!window.HERO3D) return;
    HERO3D.load('assets/chars3d/' + id + '.glb').then(function (data) {
      window.__heroDbg.stage = 2; window.__heroDbg.parent = !!(playerObj && playerObj.parent); window.__heroDbg.curToken = heroToken;
      if (token !== heroToken || !playerObj || !playerObj.parent) return;
      const hero = HERO3D.build(THREE, E3D.toon, data, { id: id, height: 1.47 });
      if (!hero) return;
      try {
        if (playerChar && playerChar.mesh && playerChar.mesh.geometry) playerChar.mesh.geometry.dispose();
        if (playerChar && playerChar.group && playerChar.group.parent === playerObj) playerObj.remove(playerChar.group);
      } catch (e) { }
      hero.group.position.set(0, 0, 0);
      playerObj.add(hero.group);
      playerChar = hero;
      heroSeat = 0.33 - (hero.hipY - 0.72);      // 안장 높이는 새 모델의 엉덩이 높이에 맞춘다
      window.__heroDbg.stage = 3;
    }).catch(function (e) { window.__heroDbg.err = String(e && e.message || e); try { console.warn('hero glb', e); } catch (x) { } });
  }
  function buildPlayer() {
    const px = P.pos.x, pz = P.pos.z;
    if (playerObj && playerObj.parent) playerObj.parent.remove(playerObj);
    const base = E3D.buildCharacter(protagLook());
    playerChar = base;
    playerObj = new THREE.Group();
    playerObj.add(base.group);
    worldRoot.add(playerObj);
    playerObj.position.set(px, P.y, pz);
    loadHero(protagId());
  }
  /* 고른 주인공을 3D 세계에 바로 반영 */
  function applyProtag(id, quiet) {
    if (PROTAG[id]) PS.protag = id;
    PS.name = protag().name;
    save();
    if (playerObj && worldRoot) buildPlayer();
    updateHUD();
    if (!quiet) toast('주인공을 ' + protag().name + '(으)로 바꿨어요');
  }

  function place(x, z) {
    const sp = freeSpot(x, z);
    P.pos.x = sp.x; P.pos.z = sp.z; P.y = Math.max(W.hAt(sp.x, sp.z), 1);
    if (playerObj) playerObj.position.set(sp.x, P.y, sp.z);
    if (terrainObj) updateTerrain(sp.x, sp.z, true);
  }

  /* 사람 NPC 만들기 — js/chars.js 명단의 모습 그대로 */
  function humanNPC(id, opt) {
    opt = opt || {};
    const cfg = window.CHARS && window.CHARS.byId(id) ? window.CHARS.look(id, opt.look) : (opt.look || {});
    const c = E3D.buildCharacter(cfg);
    const g = c.group;
    if (opt.rot != null) g.rotation.y = opt.rot;
    return { group: g, ch: c };
  }

  /* 사람 NPC는 물에 들어가지 못한다 — 물/막힌 자리면 가장 가까운 육지로 */
  function landSpot(x, z) {
    if (!W.isWater(x, z) && !blocked(x, z) && W.hAt(x, z) > SEA + 0.1) return { x: x, z: z };
    for (let r = 1; r < 14; r++) {
      for (let a = 0; a < 16; a++) {
        const nx = x + Math.cos(a / 16 * Math.PI * 2) * r, nz = z + Math.sin(a / 16 * Math.PI * 2) * r;
        if (nx < 2 || nz < 2 || nx > SIZE - 3 || nz > SIZE - 3) continue;
        if (!W.isWater(nx, nz) && !blocked(nx, nz) && W.hAt(nx, nz) > SEA + 0.1) return { x: nx, z: nz };
      }
    }
    return { x: x, z: z };
  }
  function buildNPCs() {
    const NPC = [
      /* 아카데미 */
      { char: 'clavell', b: 'academy', ox: 0, oz: 5.6, name: '클라벨 교장', action: 'academy' },
      { char: 'jacq', b: 'academy', ox: -3.2, oz: 4.4, name: '지니어 선생님', action: 'academy' },
      { char: 'raifort', b: 'academy', ox: 3.4, oz: 4.6, name: '레홀 선생님', action: 'academy' },
      { char: 'miriam', b: 'academy', ox: -5.0, oz: 2.4, name: '미모사 선생님', action: 'academy' },
      { char: 'saguaro', b: 'academy', ox: 5.2, oz: 2.2, name: '세이지 선생님', action: 'academy' },
      { char: 'tyme', b: 'academy', ox: -1.4, oz: 2.0, name: '타임 선생님', action: 'academy' },
      { char: 'student_f', b: 'academy', ox: 2.0, oz: 6.4, name: '학생 네모' },
      { char: 'student_m', b: 'academy', ox: -2.2, oz: 6.6, name: '학생 아라' },
      /* 마을 */
      { char: 'town_m', b: 'town1', ox: 3, oz: 0, name: '마을 주민 동글' },
      { char: 'town_f', b: 'town1', ox: -4, oz: 2, name: '마을 주민 별이' },
      { char: 'professor', b: 'lab', ox: 0, oz: 3.4, name: '박사님', action: 'lab' },
      /* 체육관 관장 8명 — 3단계-B에서 4~8관 추가 */
      { char: 'katy', b: 'gym1', ox: 0, oz: 4.2, name: '단풍', gym: 1 },
      { char: 'brassius', b: 'gym2', ox: 0, oz: 4.2, name: '콜사', gym: 2 },
      { char: 'grusha', b: 'gym3', ox: 0, oz: 4.2, name: '그루샤', gym: 3 },
      { char: 'kofu', b: 'gym4', ox: 0, oz: 4.2, name: '하이다이', gym: 4 },
      { char: 'ryme', b: 'gym5', ox: 0, oz: 4.2, name: '라임', gym: 5 },
      { char: 'tulip', b: 'gym6', ox: 0, oz: 4.2, name: '립', gym: 6 },
      { char: 'larry', b: 'gym7', ox: 0, oz: 4.2, name: '청목', gym: 7 },
      { char: 'iono', b: 'gym8', ox: 0, oz: 4.2, name: '모야모', gym: 8 },
      /* 스타단 기지 5곳 — 두목 3~5 추가 */
      { char: 'mela', b: 'star1', ox: 0, oz: 5.2, name: '멜라', star: 1 },
      { char: 'atticus', b: 'star2', ox: 0, oz: 5.2, name: '아티쿠스', star: 2 },
      { char: 'student_f', b: 'star3', ox: 0, oz: 5.2, name: '에리', star: 3 },
      { char: 'student_m', b: 'star4', ox: 0, oz: 5.2, name: '오르테가', star: 4 },
      { char: 'town_m', b: 'star5', ox: 0, oz: 5.2, name: '지아코', star: 5 },
      /* 사천왕 */
      { char: 'rika', b: 'elite', ox: -3, oz: 6, name: '칠리', elite: 1 },
      { char: 'poppy', b: 'elite', ox: 0, oz: 6.4, name: '뽀삐', elite: 2 },
      { char: 'larry', b: 'elite', ox: 3, oz: 6, name: '청목', elite: 3 },
      { char: 'hassel', b: 'elite', ox: 0, oz: 8.2, name: '팔자크', elite: 4 },
      /* 포켓몬센터 · 프렌들리숍 */
      { char: 'nurse', b: 'center', ox: 0, oz: 4.0, name: '간호순', action: 'center' },
      { char: 'clerk', b: 'mart', ox: 0, oz: 4.0, name: '프렌들리숍 점원', action: 'mart' }
    ];
    NPC.forEach(function (n, i) {
      const b = W.buildings.find(function (x) { return x.id === n.b; });
      if (!b) return;
      const hp = humanNPC(n.char, {});
      const raw = { x: b.cx + n.ox, z: b.cy + b.h / 2 + n.oz };
      const spot = landSpot(raw.x, raw.z);
      const x = spot.x, z = spot.z;
      hp.group.position.set(x, Math.max(W.hAt(x, z), 1), z);
      hp.group.rotation.y = Math.PI;          // 건물 앞을 보고 서 있다
      worldRoot.add(hp.group);
      npcObjs.push({ n: n, obj: hp.group, ch: hp.ch, home: { x: x, z: z }, target: null, t: 0, face: 0 });
    });
    buildAuxNPCs();
  }
  /* ── 보조 사람 NPC ───────────────────────────────────────────
     마을·광장·아카데미 주변·필드 길목에 역할이 다른 사람들을 세운다.
     역할마다 대사·팁이 다르고, 일부는 서브 미션을 주거나 배틀·회복을 해 준다.
     거리 컬링: 45칸 밖은 숨기고 애니메이션도 멈춘다(updateNPCs). */
  const AUX_NPCS = [
    { char: 'student_f', name: '학생 리나', role: '학생', x: 84, y: 68, quest: 'q_dex10',
      look: { outfit: { topColor: '#E8899B', botColor: '#2F3B52' }, hair: { color: '#4A2C28' } },
      lines: ['오늘 수업은 포켓몬 관찰이야!', '도감을 10종 채우면 선생님이 칭찬해 주셔!', '아카데미 2층 도서관에는 옛날 책이 가득해.'] },
    { char: 'student_m', name: '학생 준', role: '학생', x: 86, y: 70, quest: 'q_catch3',
      look: { outfit: { topColor: '#6FA8DC', botColor: '#3A3A44' }, hair: { color: '#2E2622' } },
      lines: ['몬스터볼은 던질 때가 중요해!', '포켓몬 3마리만 잡으면 나랑 같이 도감 얘기 하자!', '체육관 배지는 모으고 있어?'] },
    { char: 'student_f', name: '아카데미 선배 미아', role: '선배 트레이너', x: 80, y: 64, battle: { id: 'oddish', lv: 6 }, quest: 'q_trainer1',
      look: { outfit: { topColor: '#8CC7F0', botColor: '#2B3A55', sleeves: 'long' }, hair: { color: '#5A3A2A', style: 'ponytail' } },
      lines: ['선배로서 한 수 가르쳐 줄까?', '배틀에서 이기면 코인을 상으로 줄게!', '에리어 제로 쪽은 아직 위험해.'] },
    { char: 'student_m', name: '학생 도현', role: '학생', x: 88, y: 62,
      look: { outfit: { topColor: '#7FB08A', botColor: '#2F3B52' }, hair: { color: '#3A3028' } },
      lines: ['피크닉 요리를 해 보면 버프를 받아!', '나무열매를 모아 두면 요리에 써.', '길을 잃으면 월드맵을 열어 봐!'] },
    { char: 'staff_f', name: '연구원 세라', role: '연구원', x: 66, y: 70, quest: 'q_dex10',
      look: { outfit: { topColor: '#F2F2F4', botColor: '#3A4A5A' }, hair: { color: '#2E2A33', style: 'bun' } },
      lines: ['이 지역 포켓몬의 지역 폼을 연구하고 있어요.', '도감 등록이 늘면 제 연구에도 도움이 돼요!', '테라스탈은 18타입 모두 다르게 빛나요.'] },
    { char: 'staff_m', name: '조수 민규', role: '연구원', x: 64, y: 72,
      look: { outfit: { topColor: '#CFE3F2', botColor: '#3A4A5A' }, hair: { color: '#33302E' } },
      lines: ['박사님이 찾는 표본이 아직 부족해요.', '필드 아이템을 주우면 재료가 돼요!', '호수 쪽엔 물타입이 많아요.'] },
    { char: 'town_f', name: '빵집 주인 하늘', role: '상인', x: 27, y: 36, heal: true,
      look: { outfit: { topColor: '#F2C879', botColor: '#7A5A3A', top: 'apron' }, hair: { color: '#6A4A2A', style: 'bun' } },
      lines: ['갓 구운 빵 냄새 맡아 볼래?', '여기 앉아서 쉬면 포켓몬이 회복돼요.', '이 동네는 참 조용하고 좋아.'] },
    { char: 'town_m', name: '잡화상 베르', role: '상인', x: 29, y: 32, quest: 'q_item10',
      look: { outfit: { topColor: '#8A6AA8', botColor: '#3A3040' }, hair: { color: '#4A3A30' } },
      lines: ['필드에 떨어진 물건을 주워 오면 사 줄게!', '아이템은 빛기둥이 서 있어서 멀리서도 보여.', '10개만 모아 오면 상을 줄게!'] },
    { char: 'town_f', name: '마을 할머니', role: '주민', x: 32, y: 44,
      look: { outfit: { topColor: '#C8A0B8', botColor: '#5A4A5A', top: 'dress' }, hair: { color: '#C8C0C0', style: 'bun' } },
      lines: ['요즘 젊은 사람들은 다 모험을 간다더라.', '밤에는 별이 참 많아.', '코가 막히면 따뜻한 물을 마셔.'] },
    { char: 'town_m', name: '마을 청년 태오', role: '주민', x: 34, y: 46,
      look: { outfit: { topColor: '#5AA07A', botColor: '#2F3B52' }, hair: { color: '#2A2622' } },
      lines: ['아카데미 앞 광장에서 친구를 만나!', '체육관 관장은 생각보다 강해.', '같이 걷기 좋은 날이야.'] },
    { char: 'town_m', name: '채집가 울', role: '채집가', x: 52, y: 60, quest: 'q_berry5',
      look: { outfit: { topColor: '#9A8A5A', botColor: '#4A5A3A', top: 'vest' }, hair: { color: '#4A3424' } },
      lines: ['나무열매를 5개 모아 오면 내 보물을 나눠 줄게.', '흔들리는 나무 근처를 잘 봐.', '숲에서는 달콤한 냄새가 나!'] },
    { char: 'town_f', name: '여행자 노아', role: '여행자', x: 100, y: 78, quest: 'q_step500',
      look: { outfit: { topColor: '#3C8AA8', botColor: '#3A4A5A', top: 'jacket' }, hair: { color: '#3A2A22', style: 'bob' } },
      lines: ['나도 팔데아를 한 바퀴 걸어 봤어.', '500걸음쯤 걸으면 새로운 풍경이 보일걸?', '호수를 지나면 남부 초원이 나와.'] },
    { char: 'town_m', name: '낚시꾼 호수', role: '낚시꾼', x: 94, y: 86, heal: true,
      look: { outfit: { topColor: '#6A8AA8', botColor: '#4A4A5A', top: 'vest' }, hair: { color: '#4A4038' } },
      lines: ['물가에 서면 물타입이 나타나.', '낚시는 기다림이 물고기가 돼.', '쉬어 가면서 해. 조급하게 굴지 말고.'] },
    { char: 'town_f', name: '등산가 미르', role: '등산가', x: 120, y: 30,
      look: { outfit: { topColor: '#D86A4A', botColor: '#3A3050', top: 'jacket' }, hair: { color: '#5A2A22' } },
      lines: ['설산은 준비 없이 올라가면 위험해.', '얼음 체육관은 설원 마을에 있어.', '몸을 충분히 데우고 가.'] },
    { char: 'town_m', name: '사막 상인 카림', role: '상인', x: 20, y: 58, quest: 'q_item10',
      look: { outfit: { topColor: '#E0B86A', botColor: '#5A4A3A', top: 'robe' }, hair: { color: '#3A2A1A' } },
      lines: ['사막은 낮엔 뜨겁고 밤엔 추워.', '물 위에는 아이템이 없어. 안전하게 뭍만 다녀.', '모래가 발에 잔뜩 들어와!'] },
    { char: 'town_f', name: '사진가 하루', role: '사진가', x: 138, y: 52,
      look: { outfit: { topColor: '#7A6A8A', botColor: '#2E2A38', top: 'jacket' }, hair: { color: '#2A2626', style: 'ponytail' } },
      lines: ['이 바다 색이 제일 좋아.', '포켓몬이 우는 순간을 찍으면 예술이야.', '등대에 올라가면 해안이 다 보여!'] },
    { char: 'student_m', name: '트레이너 강우', role: '트레이너', x: 70, y: 56, battle: { id: 'geodude', lv: 8 }, quest: 'q_trainer1',
      look: { outfit: { topColor: '#3A5AA8', botColor: '#2B3A55', top: 'jacket' }, hair: { color: '#1C1A1E', style: 'spiky' } },
      lines: ['실력이 궁금한데, 한 판 붙어 볼래?', '이기면 코인은 내가 줄게!', '배틀 전엔 포켓몬을 회복해 두는 게 좋아.'] },
    { char: 'student_f', name: '트레이너 소은', role: '트레이너', x: 108, y: 66, battle: { id: 'oddish', lv: 7 },
      look: { outfit: { topColor: '#D86A8A', botColor: '#3A3040', top: 'jacket' }, hair: { color: '#4A2A22', style: 'bob' } },
      lines: ['내 파트너는 전기 타입이야!', '한 번 승부해 볼래?', '이 언덕에서 바다가 보여.'] },
    { char: 'town_m', name: '요리사 폰', role: '요리사', x: 78, y: 72, quest: 'q_picnic1',
      look: { outfit: { topColor: '#F2F2F4', botColor: '#3A3A44', top: 'apron' }, hair: { color: '#2E2A26' } },
      lines: ['피크닉에서 요리를 한 번 해 봐!', '재료만 있으면 금방 만들어.', '먹으면 체력이 회복되고 버프도 붙어.'] },
    { char: 'town_f', name: '정원사 달', role: '주민', x: 60, y: 64, quest: 'q_berry5',
      look: { outfit: { topColor: '#8AB86A', botColor: '#4A5A3A', top: 'apron' }, hair: { color: '#3A2A1A', style: 'bun' } },
      lines: ['나무열매는 요리의 기본이야.', '꽃에 물을 주면 기분이 좋아져.', '초원 쪽에 열매가 많이 열려.'] },
    { char: 'town_m', name: '협곡 지기 로크', role: '주민', x: 42, y: 90,
      look: { outfit: { topColor: '#8A7A6A', botColor: '#3A3A3A', top: 'vest' }, hair: { color: '#2A2420' } },
      lines: ['협곡 길은 좁으니 천천히.', '바위 타입은 물에 약해.', '쉼터에서 잠깐 쉬다 가.'] },
    { char: 'town_f', name: '초원 목동 라라', role: '주민', x: 122, y: 124, heal: true,
      look: { outfit: { topColor: '#A8C87A', botColor: '#4A4A3A', top: 'apron' }, hair: { color: '#6A4A2A', style: 'ponytail' } },
      lines: ['양들이 오늘따라 신났어.', '여기서 쉬면 포켓몬이 금방 회복돼.', '남부 초원은 걷기 참 좋아.'] },
    { char: 'staff_f', name: '등대지기 소라', role: '등대지기', x: 148, y: 62,
      look: { outfit: { topColor: '#3A5A7A', botColor: '#2E3440', top: 'coat' }, hair: { color: '#2E2A33', style: 'bob' } },
      lines: ['밤바다를 비추는 게 내 일이야.', '폭풍이 오면 불빛을 세 번 깜빡여.', '바다 건너 외곽섬에도 가 봤어.'] },
    { char: 'student_f', name: '아카데미 도우미 봄', role: '학생', x: 82, y: 58,
      look: { outfit: { topColor: '#F2C86A', botColor: '#2F3B52' }, hair: { color: '#5A3A2A', style: 'bun' } },
      lines: ['처음 왔으면 교장 선생님과 인사해 봐!', '담임 선생님은 1층 강의실에 계셔.', '수업을 들으면 경험치를 받아!'] },
    /* ── 2026-12-06 20차 보조 NPC 8명 ── */
    { char: 'town_m', name: '음악당 지기 피아', role: '음악가', x: 73, y: 82, heal: true,
      look: { outfit: { topColor: '#8A5AB0', botColor: '#2E2A38', top: 'coat' }, hair: { color: '#2A2230', style: 'bob' } },
      lines: ['음악당은 원형 지붕이라 소리가 둥글게 울려.', '피아노 소리를 들으면 포켓몬이 회복돼요.', '저녁에는 작은 연주회를 열어.'] },
    { char: 'staff_f', name: '미술관 큐레이터 하루', role: '큐레이터', x: 93, y: 71, quest: 'q_dex10',
      look: { outfit: { topColor: '#E8EEF8', botColor: '#3A4050', top: 'jacket' }, hair: { color: '#3A2A22', style: 'ponytail' } },
      lines: ['별 모양 미술관에 온 걸 환영해요.', '도감을 채우면 전시할 그림이 늘어나요.', '조각상은 밤에 그림자가 예뻐요.'] },
    { char: 'student_m', name: '도서관 사서 준', role: '사서', x: 64, y: 65,
      look: { outfit: { topColor: '#C8B08A', botColor: '#3A3A44' }, hair: { color: '#2E2622' } },
      lines: ['도서관에는 옛 팔데아 지도가 있어요.', '조용한 곳에서 책을 읽어 보세요.', '은하수 이야기가 담긴 책도 있어요.'] },
    { char: 'town_f', name: '공방 장인 미아', role: '장인', x: 79, y: 47, quest: 'q_item10',
      look: { outfit: { topColor: '#A8865A', botColor: '#4A3A2A', top: 'apron' }, hair: { color: '#4A2C28', style: 'bun' } },
      lines: ['공방에서 도구를 만들 수 있어요.', '원통형 건물이라 불꽃이 잘 빠져요.', '철조각을 모아 오면 반값에 만들어 줄게.'] },
    { char: 'town_m', name: '빵집 주인 도토', role: '제빵사', x: 89, y: 79, heal: true,
      look: { outfit: { topColor: '#F8E0C0', botColor: '#7A5A3A', top: 'apron' }, hair: { color: '#6A4A2A' } },
      lines: ['하트 모양 빵집이에요!', '갓 구운 빵을 먹으면 기운이 나요.', '딸기 빵이 제일 인기야.'] },
    { char: 'student_f', name: '격투 도장 제자 별', role: '제자', x: 106, y: 77, battle: { id: 'mankey', lv: 9 },
      look: { outfit: { topColor: '#F2E0D2', botColor: '#3A3040' }, hair: { color: '#2A2622', style: 'spiky' } },
      lines: ['도장에서 같이 수련할래?', '한 판 겨뤄 보면 서로 배우는 게 있어!', '사부님은 정말 강해.'] },
    { char: 'staff_m', name: '천문대 연구원 하늘', role: '연구원', x: 128, y: 31,
      look: { outfit: { topColor: '#3A4A8A', botColor: '#2A2E3E', top: 'coat' }, hair: { color: '#2E2A33' } },
      lines: ['천문대에서 은하수를 관측했어요.', '밤이 되면 별이 쏟아지는 것 같아요.', '달은 저녁에도 떠 있어요.'] },
    { char: 'town_f', name: '온천 관리인 달', role: '관리인', x: 46, y: 65, heal: true,
      look: { outfit: { topColor: '#DFF6F2', botColor: '#3A5A5A' }, hair: { color: '#4A3A30', style: 'bob' } },
      lines: ['원통형 온천관에서 쉬다 가세요.', '따뜻한 물에 몸을 담그면 회복돼요.', '동굴 크리스탈이 물을 따뜻하게 해 줘요.'] }
  ];
  function buildAuxNPCs() {
    AUX_NPCS.forEach(function (a) {
      const look = (window.CHARS && CHARS.byId(a.char)) ? CHARS.look(a.char, a.look || {}) : (a.look || {});
      const c = E3D.buildCharacter(look);
      const spot = landSpot(a.x * SC, a.y * SC);
      const g = c.group;
      g.position.set(spot.x, Math.max(W.hAt(spot.x, spot.z), 1), spot.z);
      g.rotation.y = Math.random() * Math.PI * 2;
      worldRoot.add(g);
      npcObjs.push({ n: { name: a.name, aux: a, lines: a.lines, quest: a.quest, role: a.role, battle: a.battle, heal: a.heal },
        obj: g, ch: c, home: { x: spot.x, z: spot.z }, target: null, t: Math.random() * 3, face: g.rotation.y, aux: true });
    });
  }
  function pickAuxMon(name) {
    const pool = ['oddish', 'geodude', 'eevee', 'pawmi', 'psyduck', 'magikarp', 'growlithe', 'togepi'];
    return pool[Math.abs(hstr(String(name || ''))) % pool.length];
  }
  /* 27차 — NPC 부탁 = 오늘의 서브 미션 5개 중 아직 안 끝난 것 하나 */
  function pickAuxQuest(name) {
    const list = todaySubs();
    if (!list || !list.length) return null;
    const SDP = subDaySt();
    const n = list.length, start = Math.abs(hstr('q' + String(name || ''))) % n;
    for (let i = 0; i < n; i++) {
      const q = list[(start + i) % n];
      if (!SDP.done[q.id]) return q.id;
    }
    return list[start].id;
  }
  function auxDialog(n) {
    const a = n.aux || {};
    noteMet(n.name);
    const lines = n.lines || ['반가워요!'];
    let body = lines[Math.floor(Math.random() * lines.length)];
    /* 27차 — NPC의 부탁은 고정 id 대신 '오늘의 서브 미션'에서 고른다 */
    const myQ = (function () {
      const qid = pickAuxQuest(n.name);
      return (SUBS || []).find(function (x) { return x.id === qid; }) || null;
    })();
    if (myQ) {
      const SDP0 = subDaySt();
      const v = Math.min(myQ.need, subValue(myQ));
      const done = !!(SDP0 && SDP0.done[myQ.id]);
      body += '<br><small>📜 <b>' + myQ.title + '</b> — ' + v + '/' + myQ.need + (done ? ' · 완료!' : '') + '</small>';
    }
    const acts = [];
    /* 26차 — 체육관 관장이 아닌 NPC도 모두 배틀을 할 수 있다.
       파티 수는 startBattle 이 주인공의 지금 덱 수에 맞춰 준다. */
    const B0 = n.battle || { id: pickAuxMon(n.name), lv: Math.max(4, ((PS.mon || {}).lv || 5)) };
    if (n.battle || true) {
      acts.push({ label: '⚔️ 승부!', run: function () {
        closeDialog();
        const B = B0;
        startBattle({ id: B.id, lv: B.lv, name: (PBY(B.id) || { name: '트레이너' }).name,
          trainer: { name: n.name, onWin: function () {
            bump('trainer');
            PS.coins += 250;
            if (PS.chSub) PS.chSub.trainer = (PS.chSub.trainer || 0) + 1;
            toast('🏆 ' + n.name + '을(를) 이겼어요! +250코인');
            subTick(); save(); updateHUD();
          } } });
      } });
    }
    /* 81차 — 트레이너와 3판 2선승 퀴즈 배틀 챌린지 */
    if (n.battle) acts.push({ label: '🧠 퀴즈 배틀 챌린지 (3판 2선승)', run: function () { closeDialog(); f81StartDuel(n); } });
    if (n.heal) acts.push({ label: '💗 회복 받기', run: function () { healParty(); } });
    /* 27차 — 모든 NPC 가 '오늘의 서브 미션'을 함께 해 준다 */
    if (myQ) {
      const v = Math.min(myQ.need, subValue(myQ));
      const done = !!((subDaySt() || {}).done[myQ.id]);
      acts.push({ label: (done ? '✅ 부탁 완료 ' : '📋 부탁 ') + v + '/' + myQ.need, run: function () {
        if (done) { closeDialog(); toast('이미 들어준 부탁이에요'); return; }
        if (v < myQ.need) { closeDialog(); toast('📋 ' + myQ.title + ' — ' + myQ.need + '까지 ' + (myQ.need - v) + '남았어요'); return; }
        subClaim(myQ);
        gainExp(15); save(); closeDialog(); updateHUD();
        toast('📋 ' + n.name + '의 부탁을 들어줬어요! 보상을 받았어요');
      } });
    }
    acts.push({ label: '닫기', run: closeDialog });
    showDialog(n.name, body, acts);
  }

  /* ══════════ 27차 — 미션 대확장 ══════════
     · 서브 미션: 96종 풀에서 '날짜 시드'로 매일 5개만 뽑힌다.
     · 진행도는 그날 처음 잰 값에서 얼마나 더 했는지로 센다 → 매일 0부터 새로 시작.
     · 보상은 📖 미션 창이나 NPC 대화의 [🎁 받기]로 받는다.
     · 메인 미션과 목표가 겹치지 않도록 서브는 '반복 가능한 생활 미션'만 담는다. */
  const STAT_DEF = {
    catchN: 0, catchLvHi: 0, wild: 0, trainer: 0, tera: 0, balls: 0, items: 0,
    picnic: 0, craft: 0, heal: 0, talks: 0, errands: 0, levelUps: 0, evolve: 0,
    catchType: {}, catchZone: {}, zone: {}, bld: {}, room: {}, teraType: {}
  };
  function ST() {
    if (!PS) return JSON.parse(JSON.stringify(STAT_DEF));
    if (!PS.stats) PS.stats = {};
    const s = PS.stats;
    for (const k in STAT_DEF) {
      if (s[k] == null) s[k] = (typeof STAT_DEF[k] === 'object') ? {} : 0;
    }
    return s;
  }
  function bump(k, n) { if (!PS) return; const s = ST(); s[k] = (s[k] || 0) + (n == null ? 1 : n); }
  function bumpKey(k, key, n) { if (!PS || !key) return; const s = ST(); if (!s[k]) s[k] = {}; s[k][key] = (s[k][key] || 0) + (n == null ? 1 : n); }

  const TYPES18 = ['노말', '불꽃', '물', '풀', '전기', '얼음', '격투', '독', '땅', '비행', '에스퍼', '벌레', '바위', '고스트', '드래곤', '악', '강철', '페어리'];
  const ZONE_KO = { meadow: '남부 초원', forest: '숲', desert: '서부 사막', snow: '나페산 설산', canyon: '바위 협곡', lake: '오야호 호수', beach: '동부 해변', zero: '에리어 제로' };
  const ZONE_8 = ['meadow', 'forest', 'desert', 'snow', 'canyon', 'lake', 'beach', 'zero'];

  const SUBS = (function () {
    const L = [];
    function add(id, cat, title, need, kind, opt, coins, item, itemN) {
      const q = { id: id, cat: cat, title: title, need: need, kind: kind,
        reward: { coins: coins || 0, item: item ? [item, itemN || 1] : null } };
      if (opt) for (const k in opt) q[k] = opt[k];
      L.push(q); return q;
    }
    /* ① 포획 */
    add('q_catch1', 'catch', '포켓몬 1마리 잡기', 1, 'catch', null, 150, '몬스터볼', 1);
    add('q_catch2', 'catch', '포켓몬 2마리 잡기', 2, 'catch', null, 250, '몬스터볼', 2);
    add('q_catch3', 'catch', '포켓몬 3마리 잡기', 3, 'catch', null, 300, '몬스터볼', 3);
    add('q_catch5', 'catch', '포켓몬 5마리 잡기', 5, 'catch', null, 500, '슈퍼볼', 2);
    add('q_catch8', 'catch', '포켓몬 8마리 잡기', 8, 'catch', null, 700, '슈퍼볼', 3);
    add('q_catch10', 'catch', '포켓몬 10마리 잡기', 10, 'catch', null, 900, '하이퍼볼', 1);
    /* ② 타입별 포획 — 18타입 */
    TYPES18.forEach(function (t, i) {
      const n = (t === '노말' || t === '풀' || t === '물' || t === '벌레' || t === '비행') ? 2 : 1;
      add('q_type_' + i, 'type', t + ' 타입 포켓몬 ' + n + '마리 잡기', n, 'catchType', { type: t }, 350, '상처약', 1);
    });
    /* ③ 지역별 포획 */
    ZONE_8.forEach(function (z) {
      const n = z === 'zero' ? 1 : 2;
      add('q_zcatch_' + z, 'zcatch', ZONE_KO[z] + '에서 포켓몬 ' + n + '마리 잡기', n, 'catchZone', { zone: z }, 450, '몬스터볼', 2);
    });
    /* ④ 지역 탐험 */
    ZONE_8.forEach(function (z) {
      const n = (z === 'meadow' || z === 'forest') ? 2 : 1;
      add('q_zone_' + z, 'zone', ZONE_KO[z] + ' 탐험하기', n, 'zone', { zone: z }, 320, '상처약', 1);
    });
    /* ⑤ 야생 배틀 */
    add('q_wild2', 'wild', '야생 포켓몬과 2번 싸워 이기기', 2, 'wild', null, 300, '상처약', 1);
    add('q_wild3', 'wild', '야생 포켓몬과 3번 싸워 이기기', 3, 'wild', null, 420, '상처약', 2);
    add('q_wild5', 'wild', '야생 포켓몬과 5번 싸워 이기기', 5, 'wild', null, 650, '슈퍼볼', 2);
    add('q_wild8', 'wild', '야생 포켓몬과 8번 싸워 이기기', 8, 'wild', null, 900, '하이퍼볼', 1);
    /* ⑥ 트레이너 배틀 */
    add('q_trainer1', 'trainer', '트레이너 1명 이기기', 1, 'trainer', null, 450, '하이퍼볼', 1);
    add('q_trainer2', 'trainer', '트레이너 2명 이기기', 2, 'trainer', null, 700, '슈퍼볼', 2);
    add('q_trainer3', 'trainer', '트레이너 3명 이기기', 3, 'trainer', null, 950, '하이퍼볼', 1);
    /* ⑦ 테라스탈 */
    add('q_tera1', 'tera', '테라스탈 1번 쓰기', 1, 'tera', null, 350, '몬스터볼', 2);
    add('q_tera2', 'tera', '테라스탈 2번 쓰기', 2, 'tera', null, 550, '슈퍼볼', 2);
    add('q_tera3', 'tera', '테라스탈 3번 쓰기', 3, 'tera', null, 750, '슈퍼볼', 3);
    add('q_tera5', 'tera', '테라스탈 5번 쓰기', 5, 'tera', null, 1100, '하이퍼볼', 2);
    /* ⑧ 몬스터볼 던지기 */
    add('q_ball1', 'ball', '몬스터볼 1번 던지기', 1, 'balls', null, 200, '몬스터볼', 2);
    add('q_ball2', 'ball', '몬스터볼 2번 던지기', 2, 'balls', null, 300, '몬스터볼', 3);
    add('q_ball4', 'ball', '몬스터볼 4번 던지기', 4, 'balls', null, 500, '슈퍼볼', 1);
    /* ⑨ 필드 아이템 줍기 */
    add('q_item2', 'items', '필드 아이템 2개 줍기', 2, 'items', null, 200, '몬스터볼', 1);
    add('q_item10', 'items', '필드 아이템 10개 줍기', 10, 'items', null, 500, '몬스터볼', 2);
    add('q_item3', 'items', '필드 아이템 3개 줍기', 3, 'items', null, 280, '상처약', 1);
    add('q_item5', 'items', '필드 아이템 5개 줍기', 5, 'items', null, 380, '상처약', 2);
    /* ⑩ 재료 모으기 */
    [['나무열매', 3, 250], ['나무열매', 5, 380], ['철조각', 2, 300], ['철조각', 4, 480],
     ['별의모래', 1, 320], ['별의모래', 2, 520], ['불꽃꽃', 1, 320], ['불꽃꽃', 2, 520]].forEach(function (m, i) {
      add('q_mat_' + i, 'material', m[0] + ' ' + m[1] + '개 모으기', m[1], 'material', { key: m[0] }, m[2], '상처약', 1);
    });
    /* ⑪ 걷기 */
    add('q_step500', 'steps', '500걸음 걷기', 500, 'steps', null, 200, '상처약', 1);
    add('q_step800', 'steps', '800걸음 걷기', 800, 'steps', null, 300, '상처약', 1);
    add('q_step1500', 'steps', '1,500걸음 걷기', 1500, 'steps', null, 500, '슈퍼볼', 1);
    /* ⑫ NPC 대화 */
    add('q_talk2', 'talks', 'NPC 2명과 대화하기', 2, 'talks', null, 200, '몬스터볼', 1);
    add('q_talk3', 'talks', 'NPC 3명과 대화하기', 3, 'talks', null, 280, '상처약', 1);
    add('q_talk5', 'talks', 'NPC 5명과 대화하기', 5, 'talks', null, 420, '슈퍼볼', 1);
    add('q_talk8', 'talks', 'NPC 8명과 대화하기', 8, 'talks', null, 620, '슈퍼볼', 2);
    /* ⑬ 부탁 해결(보상 받은 일일 미션) */
    add('q_errand1', 'errand', '오늘의 부탁 1건 해결하기', 1, 'errands', null, 300, '몬스터볼', 2);
    add('q_errand2', 'errand', '오늘의 부탁 2건 해결하기', 2, 'errands', null, 500, '슈퍼볼', 2);
    /* ⑭ 피크닉 요리 */
    add('q_picnic1', 'picnic', '피크닉 요리 1번 하기', 1, 'picnic', null, 150, '나무열매', 3);
    add('q_picnic2', 'picnic', '피크닉 요리 2번 하기', 2, 'picnic', null, 280, '나무열매', 4);
    add('q_picnic3', 'picnic', '피크닉 요리 3번 하기', 3, 'picnic', null, 420, '우유', 3);
    /* ⑮ 합성 */
    add('q_craft1', 'craft', '물품 1번 합성하기', 1, 'craft', null, 250, '철조각', 2);
    add('q_craft2', 'craft', '물품 2번 합성하기', 2, 'craft', null, 400, '철조각', 3);
    add('q_craft3', 'craft', '물품 3번 합성하기', 3, 'craft', null, 560, '별의모래', 2);
    /* ⑯ 회복 */
    add('q_heal1', 'heal', '포켓몬센터에서 1번 회복하기', 1, 'heal', null, 180, '상처약', 2);
    add('q_heal2', 'heal', '포켓몬센터에서 2번 회복하기', 2, 'heal', null, 300, '상처약', 3);
    /* ⑰ 레벨업 */
    add('q_lv1', 'level', '포켓몬 1레벨 올리기', 1, 'levelUps', null, 250, '상처약', 1);
    add('q_lv2', 'level', '포켓몬 2레벨 올리기', 2, 'levelUps', null, 430, '상처약', 2);
    /* ⑱ 진화 */
    add('q_evo1', 'evolve', '포켓몬 1번 진화시키기', 1, 'evolve', null, 600, '별의모래', 3);
    add('q_evo2', 'evolve', '포켓몬 2번 진화시키기', 2, 'evolve', null, 900, '진화의돌', 1);
    /* ⑲ 미라이돈 라이드 */
    add('q_ride200', 'ride', '바이크로 200칸 달리기', 200, 'rideDist', null, 350, '슈퍼볼', 1);
    add('q_ridejump', 'ride', '바이크로 3번 점프하기', 3, 'jumps', null, 300, '상처약', 2);
    add('q_ridewater', 'ride', '바이크로 물가에서 1번 막혀 보기', 1, 'waterT', null, 300, '몬스터볼', 2);
    add('q_rideclimb', 'ride', '바이크로 절벽에 1번 부딪히기', 1, 'climbN', null, 300, '몬스터볼', 2);
    /* ⑳ 건물 방문 */
    [['academy', '오렌지 아카데미'], ['center1', '포켓몬센터'], ['mart1', '프렌들리숍'],
     ['gym1', '풀 체육관'], ['star1', '스타단 기지'], ['lab', '연구소']].forEach(function (b) {
      add('q_bld_' + b[0], 'bld', b[1] + ' 방문하기', 1, 'bld', { key: b[0] }, 220, '몬스터볼', 1);
    });
    return L;
  })();

  /* 날짜 시드 — 같은 날이면 같은 5개, 날이 바뀌면 다른 5개 */
  function todayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function subSeedRand(dstr) {
    let h = hstr('v27sub:' + dstr);
    return function () { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
  }
  /* 지금 상태에서 할 수 있는 미션만 후보로 — 못 하는 미션을 받고 헤매지 않게 */
  function subUnlocked(q) {
    if (!PS || !q) return false;
    const r = PS.ride || {};
    if (q.kind === 'rideDist' || q.kind === 'jumps' || q.kind === 'waterT' || q.kind === 'climbN') return !!r.open;
    /* 3단계-B — 에리어 제로(8장 · Lv.81~100)는 체육관 배지 8개 + 7장 관문을 마쳐야 열린다 */
    if ((q.kind === 'catchZone' || q.kind === 'zone') && q.zone === 'zero') return (PS.badges || 0) >= 8 && !!(PS.story && PS.story.chGate7);
    if (q.kind === 'evolve') return ((PS.mon || {}).lv || 1) >= 10;
    return true;
  }
  function subsForDay(dstr) {
    const pool = (SUBS || []).filter(subUnlocked);
    const rand = subSeedRand(dstr || todayKey());
    const arr = pool.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    const out = [], catN = {};
    for (let i = 0; i < arr.length && out.length < 5; i++) {
      const q = arr[i];
      if ((catN[q.cat] || 0) >= 2) continue;      /* 같은 종류는 하루 2개까지 */
      catN[q.cat] = (catN[q.cat] || 0) + 1; out.push(q);
    }
    for (let i = 0; i < arr.length && out.length < 5; i++) if (out.indexOf(arr[i]) < 0) out.push(arr[i]);
    /* 하루에 최소 하나는 금방 끝나는 미션으로 */
    const EASY = { catch: 1, items: 1, steps: 1, talks: 1, zone: 1, material: 1, bld: 1 };
    if (!out.some(function (q) { return EASY[q.cat]; })) {
      const cand = arr.find(function (q) { return EASY[q.cat] && out.indexOf(q) < 0; });
      if (cand) out[4] = cand;
    }
    return out.slice(0, 5);
  }
  function subDaySt() {
    if (!PS) return null;
    const day = todayKey();
    if (PS.subDay && PS.subDay.day === day && PS.subDay.ids && PS.subDay.ids.length) return PS.subDay;
    const list = subsForDay(day);
    const base = {}, ids = [];
    list.forEach(function (q) { ids.push(q.id); base[q.id] = subRaw(q); });
    PS.subDay = { day: day, ids: ids, base: base, ready: {}, done: {} };
    DIRTY = true;
    return PS.subDay;
  }
  function todaySubs() {
    const SDP = subDaySt();
    if (!SDP) return [];
    return SDP.ids.map(function (id) { return SUBS.find(function (q) { return q.id === id; }); }).filter(Boolean);
  }
  function subRaw(q) {
    if (!PS || !q) return 0;
    const s = ST();
    switch (q.kind) {
      case 'catch': return s.catchN || 0;
      case 'catchType': return s.catchType[q.type] || 0;
      case 'catchZone': return s.catchZone[q.zone] || 0;
      case 'zone': return s.zone[q.zone] || 0;
      case 'wild': return s.wild || 0;
      case 'trainer': return s.trainer || 0;
      case 'tera': return s.tera || 0;
      case 'balls': return s.balls || 0;
      case 'items': return s.items || 0;
      case 'material': return (PS.materials && PS.materials[q.key]) || 0;
      case 'steps': return Math.floor(PS.steps || 0);
      case 'talks': return s.talks || 0;
      case 'errands': return s.errands || 0;
      case 'picnic': return s.picnic || 0;
      case 'craft': return s.craft || 0;
      case 'heal': return s.heal || 0;
      case 'levelUps': return s.levelUps || 0;
      case 'evolve': return s.evolve || 0;
      case 'rideDist': return Math.floor(((PS.ride || {}).dist) || 0);
      case 'jumps': return ((PS.ride || {}).jumps) || 0;
      case 'waterT': return ((PS.ride || {}).waterT) || 0;
      case 'climbN': return ((PS.ride || {}).climbN) || 0;
      case 'bld': return s.bld[q.key] || 0;
      default: return 0;
    }
  }
  /* 그날 처음 잰 값에서 얼마나 더 했는지 */
  function subValue(q) {
    const SDP = subDaySt();
    if (!SDP || !q) return 0;
    const b = (SDP.base && SDP.base[q.id]) || 0;
    return Math.max(0, subRaw(q) - b);
  }
  function subRewardText(q) {
    const r = (q && q.reward) || {}, a = [];
    if (r.coins) a.push('🪙' + r.coins);
    if (r.item) a.push(r.item[0] + '×' + r.item[1]);
    return a.join(' ');
  }
  function subClaim(q, quiet) {
    if (!PS || !q) return false;
    const SDP = subDaySt();
    if (SDP.done[q.id]) { if (!quiet) toast('이미 보상을 받았어요'); return false; }
    if (subValue(q) < q.need) {
      if (!quiet) toast('📋 ' + q.title + ' — ' + Math.min(subValue(q), q.need) + '/' + q.need);
      return false;
    }
    SDP.done[q.id] = 1; SDP.ready[q.id] = 1;
    const r = q.reward || {};
    if (r.coins) PS.coins = (PS.coins || 0) + r.coins;
    if (r.item) PS.bag[r.item[0]] = (PS.bag[r.item[0]] || 0) + r.item[1];
    bump('errands');
    save(); updateHUD();
    if (!quiet) toast('🎁 서브 미션 완료: ' + q.title + ' (+' + (r.coins || 0) + '코인)');
    return true;
  }
  /* 지역(존) 방문 — 들어갈 때마다 그 지역 방문 수를 올린다 */
  let LAST_ZONE = '';
  function trackZone() {
    if (!PS) return;
    let zk = '';
    try { zk = zoneKeyAt(P.pos.x, P.pos.z); } catch (e) { return; }
    if (!zk) return;
    if (zk !== LAST_ZONE) { LAST_ZONE = zk; bumpKey('zone', zk); }
  }
  function subTick() {
    if (!PS) return;
    const SDP = subDaySt();
    if (!SDP) return;
    todaySubs().forEach(function (q) {
      if (SDP.done[q.id] || SDP.ready[q.id]) return;
      if (subValue(q) < q.need) return;
      SDP.ready[q.id] = 1;
      toast('🎁 ' + q.title + ' 완료! 📖 미션 창에서 보상을 받으세요');
      save();
    });
  }
  /* 지역(바이옴) → 서식 포켓몬 풀. 전국도감 1025종을 지역 타입에 맞춰 나눈다 */
  const REGION_KEY = { zero: 'zero', snow: 'snow', beach: 'beach', desert: 'desert', canyon: 'canyon', lake: 'lake', meadow: 'meadow' };
  /* 40차 — 야생 스폰 풀도 **3시간 기준**으로 바뀐다.
     (사용자: "스폰되는 포켓몬도 랜덤이지만 3시간 기준으로 변경되게 해줘")
     날짜·3시간 구간을 시드로 지역 풀을 섞어 60%만 쓰고, 구간이 바뀌면 필드의 야생을
     다시 배치한다. 같은 구간이면 같은 조합(저장·재입장해도 동일). */
  let POOL_SLOT = '', POOL_SUB = {}, SLOT_SEEN = '';
  function slot3Key() {
    const d = new Date();
    return todayKey(d) + '-' + Math.floor(d.getHours() / 3);
  }
  function poolForSlot(key) {
    const sk = slot3Key();
    if (POOL_SLOT !== sk) { POOL_SLOT = sk; POOL_SUB = {}; }
    if (POOL_SUB[key]) return POOL_SUB[key];
    const byR = window.SPECIES_FULL_BY_REGION || {};
    const base = byR[key] || window.SPECIES_FULL || [];
    let h = hstr('v40pool:' + sk + ':' + key);
    const rnd = function () { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
    const arr = base.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    const n = Math.max(6, Math.round(arr.length * 0.6));
    POOL_SUB[key] = arr.slice(0, n);
    return POOL_SUB[key];
  }
  function regionPool(key) {
    return poolForSlot(key);
  }
  function zoneKeyAt(x, z) {
    const reg = regionAt(x, z);
    if (reg) return REGION_KEY[reg.id] || 'meadow';
    const t = W.typeAt(x, z);
    if (t === T.DEEPGRASS) return 'forest';
    if (t === T.DESERT) return 'desert';
    if (t === T.SNOW) return 'snow';
    if (t === T.ROCK || t === T.MOUNTAIN) return 'canyon';
    if (t === T.LAKE || t === T.WATER) return 'lake';
    return 'meadow';
  }
  /* 37차 — 필드에 이미 나와 있는 포켓몬의 타입을 세어, 적은 타입이 먼저 뽑히게 한다.
     (모든 종류는 그대로 랜덤이되, 불·물·풀·전기·바위·땅·비행·에스퍼… 가 고르게) */
  function fieldTypeCounts(R) {
    const c = {};
    monObjs.forEach(function (m) {
      if (!m || !m.obj || !m.obj.parent) return;
      if (R && Math.hypot(m.obj.position.x - P.pos.x, m.obj.position.z - P.pos.z) > R) return;
      (m.types || []).forEach(function (t) { c[t] = (c[t] || 0) + 1; });
    });
    return c;
  }
  function pickBalanced(pool) {
    if (!pool || !pool.length) return null;
    const c = fieldTypeCounts(90);
    let best = [], bestScore = -1;
    for (let i = 0; i < pool.length; i++) {
      const ts = pool[i].t || [];
      let sc = 0;
      ts.forEach(function (t) { sc += 1 / (1 + (c[t] || 0)); });
      if (!ts.length) sc = 0.5;
      sc += Math.random() * 0.35;              /* 같은 점수끼리는 무작위 */
      if (sc > bestScore + 1e-6) { bestScore = sc; best = [pool[i]]; }
      else if (Math.abs(sc - bestScore) <= 1e-6) best.push(pool[i]);
    }
    /* 상위 점수 후보 몇 마리 중 무작위 — 매번 같은 종만 나오지 않게 */
    const sorted = pool.slice().sort(function (a, b) {
      const sa = (a.t || []).reduce(function (s, t) { return s + 1 / (1 + (c[t] || 0)); }, 0);
      const sb = (b.t || []).reduce(function (s, t) { return s + 1 / (1 + (c[t] || 0)); }, 0);
      return sb - sa;
    });
    const top = sorted.slice(0, Math.min(6, sorted.length));
    return top[Math.floor(Math.random() * top.length)] || best[0];
  }
  function rollMon(x, z) {
    const key = zoneKeyAt(x, z);
    const pool = regionPool(key).filter(function (s2) { return !s2.lg || Math.random() < 0.06; });
    const p = pool.length ? pickBalanced(pool) : (window.SPECIES_FULL || [{ i: 25, k: '피카츄', t: ['전기'], lo: 3, hi: 7 }])[0];
    const lv = p.lo + Math.floor(Math.random() * Math.max(1, p.hi - p.lo + 1));
    return { no: p.i, name: p.k, types: p.t, lv: lv, zone: key };
  }
  /* 41차 — 게임을 시작하자마자 들리던 정체불명의 포켓몬 소리:
     월드 생성 때 spawnNear 가 8마리를 배치하며 35% 확률로 '주변 울음'을 냈다.
     → 진입 뒤 12초는 주변 울음을 완전히 금지한다. */
  let ambientMuteUntil = Infinity;      /* 42차 — 필드 주변 울음 완전 금지 */
  function ambientCryOk() { return false; }
  function buildWilds() {
    monObjs.forEach(function (m) { if (m.obj.parent) m.obj.parent.remove(m.obj); });
    monObjs = [];
    for (let i = 0; i < 46; i++) {
      let x = 0, z = 0, tries = 0, wet = false;
      do {
        const a = Math.random() * Math.PI * 2, r = 20 + Math.random() * (SIZE * 0.42);
        x = clamp(P.pos.x + Math.cos(a) * r, 3, SIZE - 4);
        z = clamp(P.pos.z + Math.sin(a) * r, 3, SIZE - 4);
        wet = W.isWater(x, z);
      } while (++tries < 30 && (z < 2 || x < 2));
      const mo = rollMon(x, z);
      const sp0 = (window.SPECIES_FULL || [])[mo.no - 1];
      const wantsWater = !!(sp0 && (sp0.t || []).indexOf('물') >= 0);
      /* 39차 — 물 타입만 물에 스폰한다. 물 타입이 아닌데 물 자리가 나오면 땅으로 옮긴다. */
      if (wet && !wantsWater) {
        for (let k = 0; k < 24; k++) {
          const a2 = Math.random() * Math.PI * 2, r2 = 8 + Math.random() * 26;
          const x2 = clamp(x + Math.cos(a2) * r2, 3, SIZE - 4), z2 = clamp(z + Math.sin(a2) * r2, 3, SIZE - 4);
          if (!W.isWater(x2, z2) && !blocked(x2, z2)) { x = x2; z = z2; wet = false; break; }
        }
      }
      const f = regionAt(x, z);
      const obj = E3D.monSprite('s' + mo.no, 1.2 + Math.random() * 0.5, f ? { tint: f.tint } : null);
      /* 도감번호 이미지로 — ART_NO 에 's{번호}' 별칭을 쓴다 */
      obj.position.set(x, wet ? SEA - 0.55 : Math.max(W.hAt(x, z), 1), z);
      const tg = E3D.nameTag('Lv.' + mo.lv + ' ' + mo.name);
      tg.position.y = (obj.userData.h || 1.6) * 0.95 + 0.12; obj.add(tg);
      worldRoot.add(obj);
      monObjs.push({ id: 's' + mo.no, no: mo.no, name: mo.name, types: mo.types, lv: mo.lv, zone: mo.zone,
        obj: obj, home: { x: x, z: z }, target: null, t: Math.random() * 4, water: wet, form: f || null });
    }
    /* 플레이어 주변 — 화면 안에 5~8마리가 보이도록 가까이 배치한다 */
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
      const r = 7 + Math.random() * 7;
      spawnNear(a, r);
    }
  }
  /* 가까이 한 마리 스폰 — 물 포켓몬은 물에, 땅 포켓몬은 땅에 */
  function spawnNear(a, r) {
    for (let tries = 0; tries < 8; tries++) {
      const x = clamp(P.pos.x + Math.cos(a) * r, 3, SIZE - 4), z = clamp(P.pos.z + Math.sin(a) * r, 3, SIZE - 4);
      const wet = W.isWater(x, z);
      const mo = rollMon(x, z);
      const sp = (window.SPECIES_FULL || [])[mo.no - 1];
      const wantsWater = sp && (sp.t || []).indexOf('물') >= 0;
      if (wantsWater !== wet && tries < 7) { r += 2; continue; }
      const obj = E3D.monSprite('s' + mo.no, 1.25 + Math.random() * 0.3, null);
      obj.position.set(x, wet ? SEA - 0.55 : Math.max(W.hAt(x, z), 1), z);
      const tg = E3D.nameTag('Lv.' + mo.lv + ' ' + mo.name);
      tg.position.y = (obj.userData.h || 1.6) * 0.95 + 0.12; obj.add(tg);
      worldRoot.add(obj);
      monObjs.push({ id: 's' + mo.no, no: mo.no, name: mo.name, types: mo.types, lv: mo.lv, zone: mo.zone,
        obj: obj, home: { x: x, z: z }, target: null, t: Math.random() * 4, water: wet, form: null });
      /* 42차 — 필드(오픈월드)에서는 야생 포켓몬이 절대 울지 않는다.
         사용자: "바이올렛도 배틀이나 피크닉시에만 포켓몬 소리나게 해줘 옆에 지나간다고 소리나면 안돼"
         · 스폰될 때(spawnNear) · 가까이 다가갔을 때 · 배회 중 — 어떤 경우에도 무음.
         · 소리는 배틀 시작/기술/피격(4091·4654·4788·5791·5804·5848·6235)과
           피크닉·음식(7686·7841)에서만 난다. */
      return obj;
    }
    return null;
  }
  /* 시야(주변 20m) 안에 야생 포켓몬이 5~8마리 보이게 유지한다 */
  let nearT = 0;
  function ensureNearWilds(dt) {
    nearT -= dt || 0;
    if (nearT > 0) return;
    nearT = 1.6;
    if (INT.open || battle.active) return;
    /* 40차 — 3시간 구간이 바뀌면 야생을 새 스폰 풀로 다시 배치 */
    try {
      const sk = slot3Key();
      if (SLOT_SEEN !== sk) { SLOT_SEEN = sk; buildWilds(); return; }
    } catch (e) { }
    const R = 20;
    let near = 0;
    monObjs.forEach(function (m) {
      if (!m.obj || !m.obj.parent) return;
      const d = Math.hypot(m.obj.position.x - P.pos.x, m.obj.position.z - P.pos.z);
      if (d < R) near++;
    });
    if (near >= 6) {
      /* 너무 많으면 그대로 두고, 아주 먼 야생만 정리한다 */
      if (monObjs.length > 100) {
        monObjs = monObjs.filter(function (m) {
          const d = Math.hypot(m.obj.position.x - P.pos.x, m.obj.position.z - P.pos.z);
          if (d > 70) { if (m.obj.parent) m.obj.parent.remove(m.obj); return false; }
          return true;
        });
      }
      return;
    }
    const need = Math.min(3, 7 - near);
    for (let i = 0; i < need; i++) {
      const a = Math.random() * Math.PI * 2;
      spawnNear(a, 11 + Math.random() * 7);
    }
  }
  /* ── 필드 아이템 ─────────────────────────────────────────────
     · 종류별로 모양과 빛 색을 다르게: 몬스터볼(빨강)·상처약(민트)·나무열매(라임)·
       철조각(은청색)·별의모래(금빛)·불꽃꽃(주홍)
     · 발광 링 + 수직 빛기둥 + 위아래 부유/회전으로 멀리서도 눈에 띄게
     · 플레이어 주변 8~85칸에 넉넉히(기본 52개) 깔고, 줄면 주변에 다시 채운다 */
  const ITEM_SPEC = {
    '몬스터볼': { c: 0xD9322A, glow: 0xFF6B5E, shape: 'ball' },
    '상처약': { c: 0x14996A, glow: 0x63F0C2, shape: 'bottle' },
    '나무열매': { c: 0x6FA81C, glow: 0xC8F56B, shape: 'berry' },
    '철조각': { c: 0x5E7E9E, glow: 0xBBD8F2, shape: 'scrap' },
    '별의모래': { c: 0xE0A400, glow: 0xFFE066, shape: 'star' },
    '불꽃꽃': { c: 0xE8541B, glow: 0xFFA65C, shape: 'flower' }
  };
  const ITEM_KINDS = ['몬스터볼', '상처약', '나무열매', '철조각', '별의모래', '불꽃꽃'];
  const ITEM_NEED = 165;            // 20차: 250 → 165 (조금 줄여 과밀하지 않게)
  const ITEM_REFILL = 80;           // 이보다 줄면 165개까지 보충
  const ITEM_RANGE = 120;            // 플레이어 주변 120칸
  const ITEM_FAR = 62, ITEM_NEAR = 18;
  const ITEM_PROTO = {}, RING_MAT = {}, PILLAR_MAT = {}, CORE_MAT = {};
  function itemProto(kind) {
    if (!ITEM_PROTO[kind]) ITEM_PROTO[kind] = itemShape(kind);
    return ITEM_PROTO[kind];
  }
  function ringMat(kind, glow, inner) {
    const key = kind + (inner ? '_g' : '');
    if (!RING_MAT[key]) {
      const sp = ITEM_SPEC[kind] || ITEM_SPEC['몬스터볼'];
      RING_MAT[key] = new THREE.MeshBasicMaterial({ color: inner ? sp.c : sp.glow, transparent: true, opacity: inner ? 0.92 : 0.55, side: THREE.DoubleSide, depthWrite: false });
    }
    return RING_MAT[key];
  }
  function pillarMat(kind) {
    if (!PILLAR_MAT[kind]) {
      const sp = ITEM_SPEC[kind] || ITEM_SPEC['몬스터볼'];
      PILLAR_MAT[kind] = new THREE.MeshBasicMaterial({ color: sp.c, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
    }
    return PILLAR_MAT[kind];
  }
  function coreMat(kind) {
    if (!CORE_MAT[kind]) {
      const sp = ITEM_SPEC[kind] || ITEM_SPEC['몬스터볼'];
      CORE_MAT[kind] = new THREE.MeshBasicMaterial({ color: sp.glow, transparent: true, opacity: 0.75, depthWrite: false });
    }
    return CORE_MAT[kind];
  }
  /* 20차: 세로 빛기둥을 없애고 아이템 주변 바닥에 은은한 원형 빛을 깐다 — 재질은 종류별 1개 공유 */
  const GLOW_MAT = {};
  function glowMat(kind) {
    if (!GLOW_MAT[kind]) {
      const sp = ITEM_SPEC[kind] || ITEM_SPEC['몬스터볼'];
      GLOW_MAT[kind] = new THREE.MeshBasicMaterial({ color: sp.glow, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    }
    return GLOW_MAT[kind];
  }
  function itemShape(kind) {
    const sp = ITEM_SPEC[kind] || ITEM_SPEC['몬스터볼'];
    const g = new THREE.Group();
    const main = new THREE.MeshToonMaterial({ color: sp.c });
    const white = new THREE.MeshToonMaterial({ color: 0xFFFFFF });
    const dark = new THREE.MeshToonMaterial({ color: 0x2A2A33 });
    if (sp.shape === 'ball') {
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), main);
      const bot = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), white);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.325, 0.075, 22), dark);
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 12), white);
      btn.rotation.x = Math.PI / 2; btn.position.z = 0.31;
      g.add(top, bot, band, btn);
    } else if (sp.shape === 'bottle') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 0.34, 14), main);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.12, 12), white);
      neck.position.y = 0.23;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.08, 12), dark);
      cap.position.y = 0.32;
      const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.06, 0.02), white);
      const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.20, 0.02), white);
      cross1.position.z = 0.18; cross2.position.z = 0.18; cross1.position.y = 0.02; cross2.position.y = 0.02;
      g.add(body, neck, cap, cross1, cross2);
    } else if (sp.shape === 'berry') {
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), main);
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 9), main);
      b2.position.set(0.16, 0.14, 0.05);
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.16, 4), new THREE.MeshToonMaterial({ color: 0x3F8A34 }));
      leaf.position.set(0, 0.24, 0); leaf.rotation.y = 0.6;
      g.add(b1, b2, leaf);
    } else if (sp.shape === 'scrap') {
      const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.26), main);
      const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.2), new THREE.MeshToonMaterial({ color: 0x6E8494 }));
      box2.position.set(0.05, 0.1, -0.02); box2.rotation.y = 0.5;
      g.add(box1, box2);
    } else if (sp.shape === 'star') {
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), main);
      st.rotation.z = 0.3;
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), white);
      g.add(st, core);
    } else {
      const petals = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), main);
        p.position.set(Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17);
        p.scale.set(1, 0.55, 1);
        petals.add(p);
      }
      const cen = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), new THREE.MeshToonMaterial({ color: 0xFFE45C }));
      g.add(petals, cen);
    }
    g.scale.setScalar(0.85);
    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  function itemFreeSpot(x, z) {
    if (x < 4 || z < 4 || x > SIZE - 5 || z > SIZE - 5) return false;
    if (W.isWater(x, z)) return false;
    if (W.hAt(x, z) < SEA + 0.12) return false;
    if (blocked(x, z)) return false;
    for (let i = 0; i < W.buildings.length; i++) {
      const b = W.buildings[i];
      if (x > b.tx - 2 && x < b.tx + b.w + 2 && z > b.ty - 2 && z < b.ty + b.h + 3) return false;
    }
    for (let i = 0; i < PS.items.length; i++) {
      const it = PS.items[i];
      if (it.x != null && Math.hypot(it.x - x, it.z - z) < 3.2) return false;
    }
    return true;
  }
  function itemSpotNear(cx, cz, rmin, rmax) {
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2, r = rmin + Math.random() * (rmax - rmin);
      const x = clamp(cx + Math.cos(a) * r, 4, SIZE - 5), z = clamp(cz + Math.sin(a) * r, 4, SIZE - 5);
      if (itemFreeSpot(x, z)) return { x: x, z: z };
    }
    return null;
  }
  const GEO = {};
  function shareGeo(key, make) { if (!GEO[key]) GEO[key] = make(); return GEO[key]; }
  function placeItem(it) {
    const grp = new THREE.Group();
    const icon = itemProto(it.kind).clone();          // 지오메트리·재질은 종류별로 공유
    icon.position.y = 0.95;
    grp.add(icon);
    const ringGeo = shareGeo('ring', function () { return new THREE.RingGeometry(0.40, 0.60, 20); });
    const ring2Geo = shareGeo('ring2', function () { return new THREE.RingGeometry(0.66, 0.73, 20); });
    const pillarGeo = shareGeo('pillar', function () { return new THREE.CylinderGeometry(0.055, 0.10, 3.2, 6, 1, true); });
    const coreGeo = shareGeo('core', function () { return new THREE.CylinderGeometry(0.022, 0.022, 3.0, 5, 1, true); });
    const ring = new THREE.Mesh(ringGeo, ringMat(it.kind, 0, true));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; grp.add(ring);
    const ring2 = new THREE.Mesh(ring2Geo, ringMat(it.kind, 0, false));
    ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.05; grp.add(ring2);
    /* 20차: 세로 빛기둥(pillar/core)은 없앴다. 대신 아이템 주변 바닥에 원형 빛 두 겹. */
    const discGeo = shareGeo('disc', function () { return new THREE.CircleGeometry(0.70, 24); });
    const disc = new THREE.Mesh(discGeo, glowMat(it.kind));
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.035; grp.add(disc);
    const disc2Geo = shareGeo('disc2', function () { return new THREE.CircleGeometry(0.44, 20); });
    const disc2 = new THREE.Mesh(disc2Geo, ringMat(it.kind, 0, true));
    disc2.rotation.x = -Math.PI / 2; disc2.position.y = 0.045; grp.add(disc2);
    const y = Math.max(W.hAt(it.x, it.z), SEA + 0.1);
    grp.position.set(it.x, y, it.z);
    grp.userData.item = it;
    grp.userData.icon = icon; grp.userData.pillar = null; grp.userData.core = null; grp.userData.ring = ring; grp.userData.ring2 = ring2; grp.userData.disc = disc; grp.userData.disc2 = disc2;
    worldRoot.add(grp);
    itemObjs.push({ obj: grp, it: it });
    return grp;
  }
  function topUpItems(near) {
    /* 실제 필드에 놓인 개수(itemObjs)를 기준으로 채운다 — 저장 목록과 어긋나도 개수는 맞춘다 */
    PS.items = itemObjs.map(function (o) { return o.it; });
    let need = ITEM_NEED - itemObjs.length;
    if (need <= 0) return 0;
    let n = 0;
    for (let i = 0; i < need; i++) {
      const band = Math.random();
      const rmin = near ? 10 : (band < 0.40 ? 10 : band < 0.72 ? 40 : 75);
      const rmax = near ? 70 : (band < 0.40 ? 45 : band < 0.72 ? 85 : ITEM_RANGE);
      const spot = itemSpotNear(P.pos.x, P.pos.z, rmin, rmax);
      if (!spot) continue;
      const it = { x: spot.x, z: spot.z, kind: ITEM_KINDS[Math.floor(Math.random() * ITEM_KINDS.length)], n: 1 };
      PS.items.push(it); try { placeItem(it); n++; } catch (e) { }
    }
    if (n) save();
    return n;
  }
  function buildGroundItems() {
    itemObjs.forEach(function (m) { if (m.obj.parent) m.obj.parent.remove(m.obj); });
    itemObjs = [];
    if (!Array.isArray(PS.items)) PS.items = [];
    /* 물·건물 위로 저장된 아이템은 걷어낸다 */
    PS.items = PS.items.filter(function (it) { return it && it.x != null && !W.isWater(it.x, it.z) && !blocked(it.x, it.z); });
    PS.items.forEach(function (it) { placeItem(it); });
    topUpItems(false);
    save();
  }
  /* 건물 거리 컬링 — 120칸 밖 건물은 그리지 않는다 */
  let bldT = 0;
  function tickBuildings(dt) {
    bldT += dt;
    if (bldT < 0.35) return;
    bldT = 0;
    for (let i = 0; i < W.buildings.length; i++) {
      const b = W.buildings[i];
      if (!b.obj) continue;
      const d = Math.hypot(b.obj.position.x - P.pos.x, b.obj.position.z - P.pos.z);
      const v = d < 120;
      if (b.obj.visible !== v) b.obj.visible = v;
    }
  }
  /* 아이템 부유·회전 + 줄어들면 보충 */
  let itemTickT = (typeof performance !== 'undefined' ? performance.now() : 0), itemCullT = 0;
  function tickItems(dt) {
    const t = performance.now() / 1000;
    const px = P.pos.x, pz = P.pos.z;
    itemCullT += dt;
    const doCull = itemCullT > 0.12; if (doCull) itemCullT = 0;
    for (let i = 0; i < itemObjs.length; i++) {
      const o = itemObjs[i], g = o.obj, u = g.userData;
      if (!u.icon) continue;
      if (doCull) {
        const d = Math.hypot(g.position.x - px, g.position.z - pz);
        if (d > ITEM_FAR) { if (g.visible) g.visible = false; continue; }
        if (!g.visible) g.visible = true;
        /* 원형 빛: 바닥 판은 항상, 테두리 링은 가까울 때만 또렷하게 */
        const nearEnough = d < ITEM_NEAR;
        if (u.ring && u.ring.visible !== nearEnough) { u.ring.visible = nearEnough; u.ring2.visible = nearEnough; }
        if (u.disc && !u.disc.visible) u.disc.visible = true;
        if (u.disc2 && !u.disc2.visible) u.disc2.visible = true;
      }
      if (!g.visible) continue;
      u.icon.position.y = 0.95 + Math.sin(t * 1.8 + i * 0.7) * 0.10;
      u.icon.rotation.y = t * 1.5 + i;
    }
    /* 종류별 공유 재질의 빛은 한꺼번에 깜빡인다(재질 1개로 250개를 그린다) */
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
    for (const k in GLOW_MAT) GLOW_MAT[k].opacity = 0.20 + 0.12 * pulse;
    /* 보충 주기는 실제 시각 기준 — 프레임이 느린 기기에서도 2.5초마다 확인한다 */
    if (window.__noItems) return;
    if (performance.now() - itemTickT > 2500) {
      itemTickT = performance.now();
      if (itemObjs.length < ITEM_REFILL) topUpItems(itemObjs.length < 60);
    }
  }
  /* ── HUD ── */
  function buildHUD() {
    const hud = el('div', 'v3-hud'); hud.id = 'v3-hud';
    hud.innerHTML =
      '<div class="v3-top"><div class="v3-chapter" id="v3-chapter"></div><div class="v3-stat"><span id="v3-who" class="v3-who"></span><span id="v3-badge">🏅 0</span><span id="v3-lv">Lv.5</span><span id="v3-coin">🪙 0</span></div></div>' +
      /* 59차 — 2열 젤리 버튼 */
      '<div class="v3-right">' +
      '<button class="v3-mini" data-g="m" data-v="map" title="지도"><i>🗺️</i><span class="lab">지도</span></button>' +
      '<button class="v3-mini" data-g="m" data-v="dex" title="도감"><i>📕</i><span class="lab">도감</span></button>' +
      '<button class="v3-mini" data-g="y" data-v="story" title="스토리"><i>📖</i><span class="lab">스토리</span></button>' +
      '<button class="v3-mini" data-g="y" id="v3-vsub" title="서브 이야기 12편 · 오늘의 도전"><i>📘</i><span class="lab">이야기</span></button>' +
      '<button class="v3-mini" data-g="y" data-v="bag" title="가방"><i>🎒</i><span class="lab">가방</span></button>' +
      '<button class="v3-mini" data-g="m" data-v="craft" title="합성"><i>⚗️</i><span class="lab">합성</span></button>' +
      '<button class="v3-mini" data-g="m" data-v="party" title="덱"><i>🧬</i><span class="lab">덱</span></button>' +
      '<button class="v3-mini" data-g="p" id="v3-ride" title="미라이돈 라이드"><i>🟣</i><span class="lab">라이드</span></button>' +
      '<button class="v3-mini" data-g="p" id="v3-jump" title="바이크 점프"><i>🦘</i><span class="lab">점프</span></button>' +
      '<button class="v3-mini" data-g="p" id="v3-run" title="달리기"><i>🏃</i><span class="lab">달리기</span></button>' +
      '<button class="v3-mini" data-g="s" id="v3-picnic" title="피크닉"><i>🥪</i><span class="lab">피크닉</span></button>' +
      '<button class="v3-mini" data-g="y" data-v="status" title="상태창"><i>📊</i><span class="lab">상태</span></button>' +
      '<button class="v3-mini" data-g="y" data-v="learn" title="학습 빙고·칭호"><i>🎯</i><span class="lab">빙고</span></button>' +
      '<button class="v3-mini" data-g="s" id="v3-photo" title="사진찍기"><i>📷</i><span class="lab">찰칵</span></button>' +
      '<button class="v3-mini" data-g="c" data-v="settings" title="설정"><i>⚙️</i><span class="lab">설정</span></button>' +
      '</div>' +
      '<button class="v3-act" id="v3-act">⚡<span>조사</span></button>' +
      '<div class="v3-hint" id="v3-hint"></div>';
    stage.appendChild(hud);
    stage.appendChild(el('div', 'p3-toast', '')).id = 'v3-toast';
    JOY = E3D.joystick(hud, { radius: 42 });
    hud.querySelectorAll('[data-v]').forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); openView(b.dataset.v); }); });
    const vsubB = hud.querySelector('#v3-vsub');
    if (vsubB) vsubB.addEventListener('click', function (e) { e.stopPropagation(); try { openV3Sub(); } catch (eS) { console.warn(eS); } });
    const runB = hud.querySelector('#v3-run');
    if (runB) runB.addEventListener('click', function (e) {
      e.stopPropagation(); P.sprint = !P.sprint;
      runB.classList.toggle('on', P.sprint);
      toast(P.sprint ? '🏃 달리기 켜짐 — 빠르게 이동해요' : '🚶 달리기 꺼짐');
    });
    hud.querySelector('#v3-act').addEventListener('click', function (e) { e.stopPropagation(); doAction(); });
    const rb2 = hud.querySelector('#v3-ride');
    if (rb2) rb2.addEventListener('click', function (e) { e.stopPropagation(); toggleRide(); });
    const jb = hud.querySelector('#v3-jump');
    if (jb) jb.addEventListener('click', function (e) { e.stopPropagation(); rideJump(); });
    const pb = hud.querySelector('#v3-picnic');
    if (pb) pb.addEventListener('click', function (e) { e.stopPropagation(); picnic(); });
    const phb = hud.querySelector('#v3-photo');
    if (phb) phb.addEventListener('click', function (e) { e.stopPropagation(); takePhotoV3(); });
    /* 22차 — 오른쪽 위 '레츠고' 미니 버튼은 없앴다(아래 큰 행동 버튼으로만 조사). */
    updateHUD();
  }
  function toast(m, ms, iconName) {
    const t = $('#v3-toast'); if (!t) return;
    if (iconName && window.ITEMART) {
      t.innerHTML = '<span class="ti">' + window.ITEMART.icon(iconName, { size: 19 }) + '</span><span class="tt"></span>';
      t.lastChild.textContent = m;
    } else { t.textContent = m; }
    t.classList.add('on'); clearTimeout(toast.tm);
    toast.tm = setTimeout(function () { t.classList.remove('on'); }, ms || 2200);
  }
  function updateHUD() {
    try { v3Ensure5(); } catch (e5u) { }
    const c = $('#v3-chapter'); if (!c) return;
    /* 3단계-B — 8장 스토리(0~8) · 지금 장의 관문이 남았으면 표시 */
    const CH = ['', MAIN_CH_NAME[1], MAIN_CH_NAME[2], MAIN_CH_NAME[3], MAIN_CH_NAME[4], MAIN_CH_NAME[5], MAIN_CH_NAME[6], MAIN_CH_NAME[7], MAIN_CH_NAME[8]];
    let chTxt = CH[Math.max(1, Math.min(8, PS.chapter || 1))] || '';
    try {
      const mq = (typeof mainQuest === 'function') ? mainQuest() : null;
      const gch = mq ? storyGateOf(mq.c) : 0;
      if (gch && !((PS.story || {})['chGate' + gch])) chTxt += ' · 🚪 ' + gch + '장 관문 대기';
    } catch (eG) { }
    c.textContent = chTxt;
    const who = $('#v3-who');
    if (who) {
      const id = protagId();
      if (who.dataset.k !== id) {
        who.dataset.k = id;
        const p = PROTAG[id], url = portraitFor(id);
        who.innerHTML = (url ? '<img src="' + url + '" alt="">' : p.icon) + '<b>' + p.name + '</b>';
      }
    }
    $('#v3-badge').textContent = '🏅 ' + PS.badges;
    $('#v3-lv').textContent = 'Lv.' + (PS.mon ? PS.mon.lv : PS.level);
    $('#v3-coin').textContent = '🪙 ' + PS.coins;
    try { subTick(); } catch (e) { }
    try { mainTick(); } catch (e) { }
    const a = contextAction();
    const act = $('#v3-act'); if (act) act.querySelector('span').textContent = a.label;
    const hint = $('#v3-hint');
    if (hint) {
      const season = seasonOfNow();
      hint.textContent = (PS.weather === 'rain' ? '🌧️ 비' : PS.weather === 'snow' ? '❄️ 눈' : PS.weather === 'wind' ? '💨 바람' : PS.weather === 'fog' ? '🌫️ 안개' : '☀️ 맑음') + ' · ' + season;
    }
    const rb = $('#v3-run'); if (rb) rb.classList.toggle('on', !!P.sprint);
  }

  /* ── 입력 ── */
  function bindInput() {
    const box = $('#v3-canvas-box');
    if (box) {
      let drag = null;
      box.addEventListener('pointerdown', function (e) {
        if (e.target && e.target.closest && e.target.closest('.g3d-joy')) return;
        drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, id: e.pointerId };
        try { box.setPointerCapture(e.pointerId); } catch (err) { }
      });
      box.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) drag.moved = true;
        if (drag.moved) {
          LOOK.yaw -= (e.clientX - drag.lx) * 0.006;
          LOOK.pitch = clamp(LOOK.pitch + (e.clientY - drag.ly) * 0.004, LOOK.minPitch, LOOK.maxPitch);
          drag.lx = e.clientX; drag.ly = e.clientY;
        }
      });
      box.addEventListener('pointerup', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        const moved = drag.moved; drag = null;
        if (!moved) tap(e.clientX, e.clientY);
      });
      box.addEventListener('pointercancel', function () { drag = null; });
    }
    document.addEventListener('keydown', function (e) {
      if (!running) return;
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') { KEYS.up = 1; e.preventDefault(); }
      else if (k === 'arrowdown' || k === 's') { KEYS.down = 1; e.preventDefault(); }
      else if (k === 'arrowleft' || k === 'a') { KEYS.left = 1; e.preventDefault(); }
      else if (k === 'arrowright' || k === 'd') { KEYS.right = 1; e.preventDefault(); }
      else if (k === 'q') { LOOK.yaw += 0.25; }
      else if (k === 'z') { LOOK.pitch = clamp(LOOK.pitch + 0.12, LOOK.minPitch, LOOK.maxPitch); }
      else if (k === 'x') { LOOK.pitch = clamp(LOOK.pitch - 0.12, LOOK.minPitch, LOOK.maxPitch); }
      else if (k === ' ' || k === 'e') { e.preventDefault(); doAction(); }
      else if (k === 'escape') closeView();
    });
    document.addEventListener('keyup', function (e) {
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') KEYS.up = 0;
      if (k === 'arrowdown' || k === 's') KEYS.down = 0;
      if (k === 'arrowleft' || k === 'a') KEYS.left = 0;
      if (k === 'arrowright' || k === 'd') KEYS.right = 0;
    });
    window.addEventListener('resize', function () { if (G) { E3D.resize(G); fitLater(); } });
    if (window.ResizeObserver) {
      try {
        const ro = new ResizeObserver(function () { if (G) { E3D.resize(G); fitLater(); } });
        if (box) ro.observe(box);
      } catch (e) { }
    }
  }
  function tap(cx, cy) {
    if (!G || G.fallback) return;
    
    const r = G.renderer.domElement.getBoundingClientRect();
    rc.setFromCamera({ x: ((cx - r.left) / r.width) * 2 - 1, y: -((cy - r.top) / r.height) * 2 + 1 }, G.camera);
    const hit = rc.intersectObjects(terrainObj.children, false);
    if (hit.length) { P.target = { x: hit[0].point.x, z: hit[0].point.z }; }
  }

  function blocked(x, z) {
    if (x < 1 || z < 1 || x > SIZE - 2 || z > SIZE - 2) return true;
    /* 좌표가 소수여도 타일을 제대로 찾도록 내림 — 이전에는 소수 인덱스라 늘 통과했다 */
    const ix = Math.floor(x), iz = Math.floor(z);
    if (W.block[W.at(ix, iz)]) return true;
    return !!solidAt(x, z, 0);        // 건물 박스는 그대로(반지름은 wallNear 에서 한 번만)
  }
  /* 건물마다 실제 3D 외벽이 차지하는 사각형(렌더 기준) — 몸 반지름을 더해 막는다 */
  function solidAt(x, z, r) {
    const R = r == null ? PLAYER_R : r;
    const S = W.solids || [];
    for (let i = 0; i < S.length; i++) {
      const s = S[i];
      if (x > s.x0 - R && x < s.x1 + R && z > s.z0 - R && z < s.z1 + R) return s;
    }
    return null;
  }
  function buildSolids() {
    W.solids = [];
    W.buildings.forEach(function (b) {
      let x0 = b.tx, x1 = b.tx + b.w, z0 = b.ty, z1 = b.ty + b.h;
      if (b.obj && window.THREE) {
        try {
          b.obj.updateMatrixWorld(true);
          b.obj.traverse(function (o) {
            if (!o.isMesh || !o.geometry) return;
            const bb = new THREE.Box3().setFromObject(o);
            if (!isFinite(bb.min.x) || !isFinite(bb.max.x)) return;
            if (bb.max.y < 0.3 || bb.min.y > 2.0) return;          // 사람 키 높이에 걸치는 부분만
            if (bb.max.x - bb.min.x > 40 || bb.max.z - bb.min.z > 40) return;  // 지면·하늘 제외
            x0 = Math.min(x0, bb.min.x); x1 = Math.max(x1, bb.max.x);
            z0 = Math.min(z0, bb.min.z); z1 = Math.max(z1, bb.max.z);
          });
        } catch (e) { }
      }
      W.solids.push({ id: b.id, kind: b.kind, x0: x0, x1: x1, z0: z0, z1: z1 });
    });
  }
  /* 몸이 건물·막힌 타일 안에 있으면 가장 가까운 바깥으로 밀어낸다(지도 이동·이어하기 대비) */
  function freeSpot(x, z) {
    if (!wallNear(x, z)) return { x: x, z: z };
    for (let r = 0.5; r <= 12; r += 0.5) {
      for (let a = 0; a < 16; a++) {
        const ang = a / 16 * Math.PI * 2;
        const nx = x + Math.cos(ang) * r, nz = z + Math.sin(ang) * r;
        if (!wallNear(nx, nz)) return { x: nx, z: nz };
      }
    }
    return { x: x, z: z };
  }
  function unstick() {
    if (INT.open) return;
    if (!wallNear(P.pos.x, P.pos.z)) return;
    const s = freeSpot(P.pos.x, P.pos.z);
    P.pos.x = s.x; P.pos.z = s.z; P.vx = 0; P.vz = 0; P.target = null;
  }
  function wallNear(x, z, r) {
    r = r || PLAYER_R;
    return blocked(x - r, z) || blocked(x + r, z) || blocked(x, z - r) || blocked(x, z + r);
  }
  /* 이동 가능 판정 — updatePlayer 와 검증(VIO.canGo)이 같은 함수를 쓴다 */
  function canGoV(x, z) {
    if (INT.open) return inRoomV(x, z);
    /* 물은 육지가 아니다. 걸어서는 들어갈 수 없고, 미라이돈 수상이동 + 바이크일 때만 건넌다. */
    if (W.isWater(x, z)) {
      if (!(P.ride && P.rideMode === 'ride' && rideAbility('water'))) {
        if (P.ride && !rideAbility('water')) rideBump('waterT', 1);
        return false;
      }
      return !wallNear(x, z) && !blocked(x, z);
    }
    if (P.ride && P.rideMode === 'ride') {
      const dh = W.hAt(x, z) - W.hAt(P.pos.x, P.pos.z);
      if (dh > 2.2 && !rideAbility('climb')) { rideBump('climbN', 1); return false; }
    }
    if (P.ride) return !wallNear(x, z) && !blocked(x, z);
    return !wallNear(x, z);
  }
  /* ══════════ 97차 — 바이올렛 포켓몬·NPC 몸 충돌(원형 밀어내기) ══════════
     사용자: "바이올렛은 아직도 포켓몬을 뚫고 지나가는데?"
     · 야생 포켓몬·사람 NPC 몸 안으로 들어가면 바깥으로 밀려나고, 정면이면 멈추고 비스듬히면 미끄러진다.
     · 배틀 판정(nearMon 1.6m)보다 충돌 거리(≈0.9m)가 짧아서 부딪혀도 '배틀!'이 그대로 뜬다.
     · 내가 데리고 다니는 미라이돈(따라오기)은 주인공을 가두지 않는다 — 겹치면 미라이돈이 비켜난다. */
  function vioEntR(obj, fallback) {
    try {
      if (obj) {
        const sp = obj.userData && obj.userData.sprite;
        let w = 0;
        if (sp && sp.scale) w = Math.max(Math.abs(sp.scale.x), Math.abs(sp.scale.y));
        if (!(w > 0.05) && obj.userData && obj.userData.h) w = Math.abs(obj.userData.h);
        if (w > 0.05) return Math.max(0.30, Math.min(1.20, w * 0.30));
      }
    } catch (eVR) { }
    return fallback || 0.42;
  }
  function vioPushFromMons() {
    if (INT.open) return;
    const gap = 0.04;
    for (let i = 0; i < monObjs.length; i++) {
      const m = monObjs[i];
      if (!m || !m.obj || !m.obj.parent || m.obj.visible === false) continue;
      const o = m.obj.position;
      let dx = P.pos.x - o.x, dz = P.pos.z - o.z, d = Math.hypot(dx, dz);
      const md = PLAYER_R + vioEntR(m.obj, 0.46) + gap;
      if (d >= md) continue;
      if (d < 0.0001) { dx = (P.dir.x || 0.01); dz = (P.dir.z || 0); d = Math.hypot(dx, dz) || 1; }
      const ux = dx / d, uz = dz / d;
      const nx = o.x + ux * md, nz = o.z + uz * md;
      if (canGoV(nx, nz)) { P.pos.x = nx; P.pos.z = nz; }
      else if (canGoV(nx, P.pos.z)) { P.pos.x = nx; }
      else if (canGoV(P.pos.x, nz)) { P.pos.z = nz; }
      const vn = P.vx * ux + P.vz * uz;
      if (vn < 0) { P.vx -= vn * ux; P.vz -= vn * uz; }
    }
    for (let j = 0; j < npcObjs.length; j++) {
      const n = npcObjs[j];
      if (!n || !n.obj || !n.obj.parent || n.obj.visible === false) continue;
      const o = n.obj.position;
      const dx = P.pos.x - o.x, dz = P.pos.z - o.z, d = Math.hypot(dx, dz);
      const md = PLAYER_R + 0.42 + gap;
      if (d >= md || d < 0.0001) continue;
      const nx = o.x + dx / d * md, nz = o.z + dz / d * md;
      if (canGoV(nx, nz)) { P.pos.x = nx; P.pos.z = nz; }
      else if (canGoV(nx, P.pos.z)) { P.pos.x = nx; }
      else if (canGoV(P.pos.x, nz)) { P.pos.z = nz; }
    }
    if (followObj && followObj.visible && followObj.parent && P.rideMode === 'follow') {
      const o = followObj.position;
      const dx = o.x - P.pos.x, dz = o.z - P.pos.z, d = Math.hypot(dx, dz);
      const md = PLAYER_R + 0.55 + gap;
      if (d < md) {
        const ux = d < 0.0001 ? -(P.dir.x || 1) : dx / d, uz = d < 0.0001 ? -(P.dir.z || 0) : dz / d;
        const fx = P.pos.x + ux * md, fz = P.pos.z + uz * md;
        if (!wallNear(fx, fz)) { o.x = fx; o.z = fz; }
      }
    }
  }
  function updatePlayer(dt) {
    if (!playerObj) return;
    unstick();
    /* 조이스틱 > 키보드 > 화면 탭 순으로 이동 방향을 정한다(카메라 기준) */
    let jx = JOY ? JOY.x : 0, jy = JOY ? JOY.y : 0;
    const kx = (KEYS.right ? 1 : 0) - (KEYS.left ? 1 : 0);
    const kz = (KEYS.down ? 1 : 0) - (KEYS.up ? 1 : 0);
    if (kx || kz) { jx = kx; jy = kz; }
    let mag = Math.min(1, Math.hypot(jx, jy));
    let dirX = 0, dirZ = 0;
    if (mag > 0.07) {
      P.target = null;
      const yaw = LOOK.yaw;
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      const rx = Math.cos(yaw), rz = -Math.sin(yaw);
      dirX = fx * (-jy) + rx * jx;
      dirZ = fz * (-jy) + rz * jx;
      const l = Math.hypot(dirX, dirZ) || 1; dirX /= l; dirZ /= l;
      if (Math.hypot(jx, jy) > 1) mag = 1;
      else mag = Math.min(1, Math.hypot(jx, jy));
    } else if (P.target) {
      const dx = P.target.x - P.pos.x, dz = P.target.z - P.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.3) { P.target = null; mag = 0; }
      else { dirX = dx / d; dirZ = dz / d; mag = 1; }
    } else mag = 0;
    const base = P.ride ? (P.sprint ? (rideAbility('dash') ? 18.5 : 12.8) : 12.5)
      : (KEYS.shift || P.sprint || Math.hypot(jx, jy) > 0.86) ? 7.6 : 4.8;
    const wantVX = dirX * base * (0.45 + 0.55 * mag) * (mag > 0 ? 1 : 0);
    const wantVZ = dirZ * base * (0.45 + 0.55 * mag) * (mag > 0 ? 1 : 0);
    const k = Math.min(1, dt * (mag > 0 ? 12 : 16));
    P.vx += (wantVX - P.vx) * k;
    P.vz += (wantVZ - P.vz) * k;
    if (!mag && Math.hypot(P.vx, P.vz) < 0.05) { P.vx = 0; P.vz = 0; }
    const canGo = canGoV;
    if (P.vx || P.vz) {
      const nx = P.pos.x + P.vx * dt, nz = P.pos.z + P.vz * dt;
      /* 빠르게 달려도 벽을 건너뛰지 않도록 — 이동을 잘게 나눠 한 걸음씩 검사 */
      const dx = nx - P.pos.x, dz = nz - P.pos.z;
      const dist = Math.hypot(dx, dz);
      const steps = Math.min(12, Math.max(1, Math.ceil(dist / 0.12)));
      for (let i = 0; i < steps; i++) {
        const tx = P.pos.x + dx / steps, tz = P.pos.z + dz / steps;
        if (canGo(tx, tz)) { P.pos.x = tx; P.pos.z = tz; continue; }
        if (canGo(tx, P.pos.z)) { P.pos.x = tx; P.vz = 0; continue; }
        if (canGo(P.pos.x, tz)) { P.pos.z = tz; P.vx = 0; continue; }
        P.vx = 0; P.vz = 0; P.target = null;
        break;
      }
      const moved = Math.hypot(P.vx, P.vz) * dt;
      PS.steps += moved;
      if (P.ride) { const rr = rideSt(); rr.dist = (rr.dist || 0) + moved; }
    }
    /* 97차 — 포켓몬·NPC 몸 밀어내기(벽 판정 뒤에 적용해 벽을 뚫지 않는다) */
    try { vioPushFromMons(); } catch (eVP) { }
    const spd = Math.hypot(P.vx, P.vz);
    P.mode = P.crafting ? 'craft' : spd > 4.3 ? 'run' : spd > 0.25 ? 'walk' : 'idle';
    if (spd > 0.25) { P.dir.x = P.vx / spd; P.dir.z = P.vz / spd; }
    let gh = INT.open ? 0 : Math.max(W.hAt(P.pos.x, P.pos.z), W.isWater(P.pos.x, P.pos.z) ? SEA - (P.ride ? 0.05 : 0.6) : 0.3);
    /* 31차 — 건물 안 계단을 걸어 오르내린다(꼭대기에서 다음 층으로) */
    if (INT.open && INT.stairZone) {
      const sz2 = INT.stairZone;
      if (P.pos.x > sz2.x0 - 0.2 && P.pos.x < sz2.x1 + 0.2 && P.pos.z > sz2.z0 - 0.2) {
        const t = Math.max(0, Math.min(1, (P.pos.z - sz2.z0) / (sz2.z1 - sz2.z0)));
        gh = t * sz2.h;
        if (P.pos.z > sz2.z1 - 0.12 && canFloor(1) && performance.now() > (INT.stairCd || 0)) {
          INT.stairCd = performance.now() + 1600;
          try { changeFloor(1); return; } catch (e) { }
        }
      }
    }
    P.y += (gh - P.y) * Math.min(1, dt * 10);
    /* 라이드 점프·활공 */
    if (P.ride) {
      if (P.jumpY > 0 || P.jumpV > 0) {
        P.jumpV -= dt * 22;
        P.jumpY += P.jumpV * dt;
        if (P.jumpY <= 0) { P.jumpY = 0; P.jumpV = 0; }
      }
      if (P.glide && P.jumpY > 0.2) { P.jumpV = Math.max(P.jumpV, -1.2); }
    } else { P.jumpY = 0; P.jumpV = 0; }
    if (rideObj) {
      const on = !!(P.ride && P.rideMode === 'ride');
      rideObj.visible = on;
      if (on) {
        rideObj.position.set(P.pos.x, P.y + (P.jumpY || 0), P.pos.z);
        rideObj.rotation.y = playerObj.rotation.y;
        /* 바퀴 회전 · 부스터 */
        const sp = Math.hypot(P.vx, P.vz);
        const wf = rideObj.userData.wf, wb = rideObj.userData.wb;
        if (wf) wf.rotation.x -= dt * sp * 3.2;
        if (wb) wb.rotation.x -= dt * sp * 3.2;
        const jet = rideObj.userData.jet;
        if (jet) {
          jet.material.opacity = sp > 0.4 ? (P.sprint ? 0.95 : 0.6) : 0.22;
          jet.scale.setScalar(P.sprint ? 1.35 : 1.0);
          jet.position.z = -0.86 - (P.sprint ? 0.25 : 0) - Math.abs(Math.sin(performance.now() / 90)) * 0.06;
        }
      }
    }
    /* 바이크에 타면 주인공이 시트 위에 올라탄다 */
    /* 바이크 시트(모델 기준 높이 1.0)에 엉덩이가 닿도록 — 캐릭터 엉덩이 관절 0.72.
       안장은 중심보다 살짝 뒤(-z)에 있으므로 캐릭터도 그만큼 뒤로 앉힌다. */
    const onBike = !!(P.ride && P.rideMode === 'ride');
    const seatY = onBike ? heroSeat : 0;
    const seatBack = onBike ? 0.19 : 0;
    playerObj.position.set(P.pos.x - (P.dir.x || 0) * seatBack, P.y + (P.jumpY || 0) + seatY, P.pos.z - (P.dir.z || 0) * seatBack);
    if (playerChar) playerChar.setMode(P.crafting ? 'craft' : (P.ride && P.rideMode === 'ride') ? 'ride' : P.mode);
    /* 옆에서 따라오기 — 살짝 뒤에 붙어 다닌다 */
    if (followObj && !P.ride) {
      if (P.rideMode !== 'follow') followObj.visible = false;
      else {
        followObj.visible = true;
        const tx = P.pos.x - P.dir.x * 1.7, tz = P.pos.z - P.dir.z * 1.7;
        followObj.position.x += (tx - followObj.position.x) * Math.min(1, dt * 3.2);
        followObj.position.z += (tz - followObj.position.z) * Math.min(1, dt * 3.2);
        followObj.position.y = Math.max(W.hAt(followObj.position.x, followObj.position.z), 0.2);
        followObj.rotation.y = Math.atan2(P.dir.x, P.dir.z);
      }
    }
    const tr = Math.atan2(P.dir.x, P.dir.z);
    let d2 = tr - playerObj.rotation.y;
    while (d2 > Math.PI) d2 -= Math.PI * 2;
    while (d2 < -Math.PI) d2 += Math.PI * 2;
    playerObj.rotation.y += d2 * Math.min(1, dt * 12);
    rideTick();
  }
  function buildStoryNpcs() {
    if (!worldRoot) return;
    const byKind = {};
    W.buildings.forEach(function (b) { byKind[b.kind] = b; });
    STORY_NPC.forEach(function (n, i) {
      const b = byKind[n.where] || byKind.academy || W.buildings[0];
      if (!b) return;
      const ang = i * 0.9;
      const x = b.cx + Math.cos(ang) * (b.w / 2 + 1.6), z = b.cy + Math.sin(ang) * (b.h / 2 + 1.6);
      const obj = E3D.monSprite(n.mon, 1.5);
      obj.position.set(x, Math.max(W.hAt(x, z), SEA), z);
      worldRoot.add(obj);
      npcObjs.push({ n: n, def: n, obj: obj, home: { x: x, z: z }, pos: { x: x, z: z }, target: null, t: 1, kind: 'story', name: n.name, mon: n.mon, storyId: n.id, id: 'story_' + n.id });
    });
  }
  /* ══════════ 45차 — 바이올렛도 여럿이 겹칠 때 방향(상·하·좌·우)으로 대상 고르기 ══════════ */
  function vPickList(r) {
    const out = [];
    (monObjs || []).forEach(function (m) {
      if (!m || !m.obj) return;
      out.push({ kind: 'mon', name: m.name || '포켓몬', ref: m, pos: { x: m.obj.position.x, z: m.obj.position.z } });
    });
    (npcObjs || []).forEach(function (n) {
      if (!n || !n.obj || !n.obj.visible) return;
      out.push({ kind: 'npc', name: n.name || 'NPC', ref: n, pos: { x: n.obj.position.x, z: n.obj.position.z } });
    });
    const R = r || 4.2;
    return out.map(function (o) { o.d = Math.hypot(P.pos.x - o.pos.x, P.pos.z - o.pos.z); return o; })
      .filter(function (o) { return o.d < R; })
      .sort(function (a, b) { return a.d - b.d; });
  }
  function vDirBucket(t) {
    const dx = t.pos.x - P.pos.x, dz = t.pos.z - P.pos.z;
    const ca = Math.cos(-LOOK.yaw), sa = Math.sin(-LOOK.yaw);
    const rx = dx * ca - dz * sa, rz = dx * sa + dz * ca;
    if (Math.abs(rz) >= Math.abs(rx)) return rz < 0 ? 'up' : 'down';
    return rx < 0 ? 'left' : 'right';
  }
  const VPICK = { el: null, sig: '', map: null };
  function vPickGo(t) {
    if (!t) return;
    try { closeDialog(true); } catch (e) { }
    if (t.kind === 'npc') { try { auxDialog(t.ref); } catch (e) { } return; }
    try { startWild(t.ref); } catch (e) { }
  }
  /* 48차 — 픽패드는 바이올렛 플레이 화면(#v3-stage) 안에서만 산다.
     stage 가 없거나 숨은 화면(홈·게임 선택·다른 게임·게임 종료)이면 그리지 않고 숨긴다.
     예전에는 document.body 에 position:fixed 로 붙어, 게임을 나온 뒤 첫 화면 위에 그대로 떠 있었다. */
  function vPickHost() {
    if (!stage || !stage.isConnected || !stage.getClientRects().length) return null;
    const scr = document.getElementById('scr-battle');
    if (!scr || !scr.classList.contains('on')) return null;
    return stage;
  }
  function hideVPick() {
    if (VPICK.el) VPICK.el.style.display = 'none';
    VPICK.map = null; VPICK.sig = '';
  }
  function drawVPick() {
    const host = vPickHost();
    if (!host) { hideVPick(); return; }
    if (!VPICK.el || !VPICK.el.isConnected) {
      const box = document.createElement('div');
      box.id = 'v3-pickdir';
      box.style.cssText = 'position:absolute;right:14px;bottom:150px;display:none;grid-template-columns:repeat(3,auto);gap:6px;z-index:60;pointer-events:auto';
      box.innerHTML = '<span></span><button data-dir="up" style="min-width:96px;padding:7px 9px;border-radius:11px;border:1.5px solid #D8D8E2;background:#fff;font:inherit;font-size:11.5px;font-weight:700"></button><span></span>' +
        '<button data-dir="left" style="min-width:96px;padding:7px 9px;border-radius:11px;border:1.5px solid #D8D8E2;background:#fff;font:inherit;font-size:11.5px;font-weight:700"></button>' +
        '<span style="display:flex;align-items:center;justify-content:center;font-size:15px">🎯</span>' +
        '<button data-dir="right" style="min-width:96px;padding:7px 9px;border-radius:11px;border:1.5px solid #D8D8E2;background:#fff;font:inherit;font-size:11.5px;font-weight:700"></button>' +
        '<span></span><button data-dir="down" style="min-width:96px;padding:7px 9px;border-radius:11px;border:1.5px solid #D8D8E2;background:#fff;font:inherit;font-size:11.5px;font-weight:700"></button><span></span>';
      host.appendChild(box);
      box.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function () { const t = VPICK.map && VPICK.map[b.dataset.dir]; if (t) vPickGo(t); });
      });
      VPICK.el = box;
      VPICK.sig = '';
    }
    const list = vPickList(4.2);
    const sig = list.map(function (o) { return o.name + ':' + Math.round(o.d * 10); }).join('|');
    if (list.length < 2) { VPICK.el.style.display = 'none'; VPICK.map = null; VPICK.sig = ''; return; }
    if (sig === VPICK.sig && VPICK.el.style.display !== 'none') return;
    VPICK.sig = sig;
    const map = {};
    list.forEach(function (t) { const k = vDirBucket(t); if (!map[k]) map[k] = t; });
    ['up', 'down', 'left', 'right'].forEach(function (k) {
      if (map[k]) return;
      const rest = list.filter(function (t) { return ['up', 'down', 'left', 'right'].every(function (m2) { return map[m2] !== t; }); });
      if (rest.length) map[k] = rest[0];
    });
    const arrow = { up: '⬆', down: '⬇', left: '⬅', right: '➡' };
    VPICK.el.querySelectorAll('button').forEach(function (b) {
      const t = map[b.dataset.dir];
      b.textContent = t ? (arrow[b.dataset.dir] + ' ' + t.name) : (arrow[b.dataset.dir] + ' —');
      b.style.opacity = t ? '1' : '.45';
    });
    VPICK.map = map;
    VPICK.el.style.display = 'grid';
  }
  function updateNPCs(dt) {
    try { loop.vpT = (loop.vpT || 0) + dt; if (loop.vpT > 0.3) { loop.vpT = 0; if (!battle.active) drawVPick(); } } catch (e) { }
    npcObjs.forEach(function (n, i) {
      if (!n.obj) return;
      /* 카메라에서 먼 NPC(안개 너머)는 뼈대 애니메이션을 돌리지 않는다.
         사람 모델 다수가 있으면 매 프레임 부품 변환이 쌓여 프레임이 떨어진다. */
      const far = Math.abs(n.obj.position.x - P.pos.x) + Math.abs(n.obj.position.z - P.pos.z) > 46;
      /* 보조 NPC 거리 컬링 — 42칸 밖은 그리지도, 움직이지도 않는다 */
      if (n.aux) {
        const d2 = Math.hypot(n.obj.position.x - P.pos.x, n.obj.position.z - P.pos.z);
        const vis = d2 < 42;
        if (n.obj.visible !== vis) n.obj.visible = vis;
        if (!vis) return;
      }
      n.t -= dt;
      if (!n.target && n.t <= 0) {
        const r = mulberry32(hstr(n.n.name + Math.floor(performance.now() / 6000)))();
        const a = r * Math.PI * 2, rad = 1.2 + r * 2;
        const x = n.home.x + Math.cos(a) * rad, z = n.home.z + Math.sin(a) * rad;
        if (!W.isWater(x, z) && !blocked(x, z)) n.target = { x: x, z: z };
        n.t = 3 + r * 4;
      }
      if (n.target) {
        const dx = n.target.x - n.obj.position.x, dz = n.target.z - n.obj.position.z, d = Math.hypot(dx, dz);
        if (d < 0.2) n.target = null;
        else {
          /* 26차 — 다음 한 걸음이 건물·물이면 멈추고 다른 곳으로 (건물 통과 금지) */
          const nx = n.obj.position.x + dx / d * dt * 0.8, nz = n.obj.position.z + dz / d * dt * 0.8;
          if (!W.isWater(nx, nz) && !blocked(nx, nz)) {
            n.obj.position.x = nx; n.obj.position.z = nz;
            n.obj.position.y = Math.max(W.hAt(nx, nz), 1);
            if (n.ch) { n.ch.setMode('walk'); n.obj.rotation.y = Math.atan2(dx, dz); }
          } else { n.target = null; n.t = 0.5 + Math.random(); }
        }
      }
      if (n.ch) { if (!n.target) { n.ch.setMode('idle'); if (n.face != null) n.obj.rotation.y = n.face; } if (!far) n.ch.update(dt); }
    });
    monObjs.forEach(function (m, i) {
      m.t += dt;
      if (!m.target && m.t > 3) {
        const a = Math.random() * Math.PI * 2;
        const x = m.home.x + Math.cos(a) * 2.5, z = m.home.z + Math.sin(a) * 2.5;
        if (m.water ? W.isWater(x, z) : (!W.isWater(x, z) && !blocked(x, z))) m.target = { x: x, z: z };
        m.t = 0;
      }
      if (m.target) {
        const dx = m.target.x - m.obj.position.x, dz = m.target.z - m.obj.position.z, d = Math.hypot(dx, dz);
        if (d < 0.2) m.target = null;
        else {
          const nx = m.obj.position.x + dx / d * dt * 0.7, nz = m.obj.position.z + dz / d * dt * 0.7;
          const okStep = (m.water ? W.isWater(nx, nz) : (!W.isWater(nx, nz) && !blocked(nx, nz))) &&
            Math.hypot(nx - P.pos.x, nz - P.pos.z) >= (PLAYER_R + vioEntR(m.obj, 0.46) + 0.10);   /* 97차 — 주인공 몸 안으로 걸어 들어오지 않는다 */
          if (okStep) {
            m.obj.position.x = nx; m.obj.position.z = nz;
            if (m.water) m.obj.position.y = SEA - 0.55 + Math.sin(m.t * 2) * 0.05;
          } else { m.target = null; m.home = { x: m.obj.position.x, z: m.obj.position.z }; m.t = 0; }
        }
      }
    });
  }
  /* ══════════ 카메라 가림 — 나무·바위·건물 뒤로 가도 주인공이 보이게 ══════════ */
  const V_OCC = { on: {}, trunk: null, leaf: null, bases: [], rocks: null, rockBases: [] };
  const _vSeg = new THREE.Vector3(), _vPt = new THREE.Vector3(), _vObj = new THREE.Vector3();
  const V_ZERO_M = new THREE.Matrix4().makeScale(0, 0, 0);
  function vOccSegHits(camV, tx, ty, tz, ox, oy, oz, r) {
    _vSeg.set(tx - camV.x, ty - camV.y, tz - camV.z);
    const len2 = _vSeg.lengthSq() || 1;
    _vObj.set(ox - camV.x, oy - camV.y, oz - camV.z);
    const t = _vObj.dot(_vSeg) / len2;
    if (t <= 0.015 || t >= 0.965) return false;
    _vPt.copy(_vSeg).multiplyScalar(t).add(camV);
    const dx = _vPt.x - ox, dz = _vPt.z - oz, dy = _vPt.y - oy;
    const rad = r + 0.25;
    return (dx * dx + dz * dz) < rad * rad && Math.abs(dy) < (r * 1.6 + 0.9);
  }
  function vFadeObj(root, on) {
    if (!root) return;
    if (!root.userData.__fadeList) {
      const list = [];
      root.traverse(function (o) {
        if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
        if (o.material.__occCloned) return;
        const m = o.material.clone();
        m.__occCloned = true; m.transparent = true; m.__occOp = o.material.opacity == null ? 1 : o.material.opacity;
        o.material = m; list.push(o);
      });
      root.userData.__fadeList = list;
    }
    const list = root.userData.__fadeList;
    for (let i = 0; i < list.length; i++) {
      const mm = list[i].material;
      const want = on ? 0.3 : mm.__occOp;
      if (mm.opacity !== want) { mm.opacity = want; mm.needsUpdate = true; }
      mm.depthWrite = !on;
    }
  }
  function vOccTree(i, hidden) {
    if (!V_OCC.trunk || !V_OCC.bases[i]) return;
    V_OCC.trunk.setMatrixAt(i, hidden ? V_ZERO_M : V_OCC.bases[i][0]); V_OCC.trunk.instanceMatrix.needsUpdate = true;
    V_OCC.leaf.setMatrixAt(i, hidden ? V_ZERO_M : V_OCC.bases[i][1]); V_OCC.leaf.instanceMatrix.needsUpdate = true;
  }
  function vOccReset() {
    Object.keys(V_OCC.on).forEach(function (k) {
      const rec = V_OCC.on[k];
      if (rec.kind === 'b') vFadeObj(rec.obj, false); else vOccTree(rec.i, false);
      delete V_OCC.on[k];
    });
  }
  function vOccTick() {
    if (!G || G.fallback || !playerObj || battle.active) return;
    const now = performance.now();
    if (now - (vOccTick.last || 0) < 130) return;
    vOccTick.last = now;
    if (INT.open) { vOccReset(); return; }
    const camV = G.camera.position;
    const tx = P.pos.x, tz = P.pos.z, ty = P.y + 0.85;
    const want = {};
    for (let i = 0; i < W.trees.length; i++) {
      const t = W.trees[i];
      const dx = t.x - tx, dz = t.y - tz;
      if (dx * dx + dz * dz > 26 * 26) continue;
      if (vOccSegHits(camV, tx, ty, tz, t.x, W.hAt(t.x, t.y) + 1.5, t.y, 1.1)) want['t:' + i] = { kind: 't', i: i };
    }
    if (V_OCC.rocks) {
      for (let i = 0; i < W.rocks.length; i++) {
        const rk = W.rocks[i];
        const dx = rk.x - tx, dz = rk.y - tz;
        if (dx * dx + dz * dz > 22 * 22) continue;
        if (vOccSegHits(camV, tx, ty, tz, rk.x, W.hAt(rk.x, rk.y) + rk.s * 0.4, rk.y, rk.s * 0.6)) want['r:' + i] = { kind: 'r', i: i };
      }
    }
    (W.buildings || []).forEach(function (b, bi) {
      if (!b.obj) return;
      if (Math.abs((b.cx || 0) - tx) > 42 || Math.abs((b.cy || 0) - tz) > 42) return;
      if (!b._occBox) { try { b._occBox = new THREE.Box3().setFromObject(b.obj); } catch (e) { b._occBox = null; } }
      if (!b._occBox) return;
      const box = b._occBox;
      for (let s = 1; s <= 6; s++) {
        const t = s / 7;
        const x = camV.x + (tx - camV.x) * t, y = camV.y + (ty - camV.y) * t, z = camV.z + (tz - camV.z) * t;
        if (x > box.min.x - 0.2 && x < box.max.x + 0.2 && z > box.min.z - 0.2 && z < box.max.z + 0.2 && y > box.min.y - 0.2 && y < box.max.y + 0.2) {
          want['b:' + bi] = { kind: 'b', obj: b.obj }; break;
        }
      }
    });
    Object.keys(V_OCC.on).forEach(function (k) {
      if (want[k]) return;
      const rec = V_OCC.on[k];
      if (rec.kind === 'b') vFadeObj(rec.obj, false); else vOccTree(rec.i, false);
      delete V_OCC.on[k];
    });
    Object.keys(want).forEach(function (k) {
      const rec = want[k];
      if (V_OCC.on[k]) return;
      if (rec.kind === 'b') vFadeObj(rec.obj, true); else vOccTree(rec.i, true);
      V_OCC.on[k] = rec;
    });
  }

  function vIntCamDist() {
    if (!G || G.fallback) return 12;
    const asp = G.camera.aspect || 1;
    const fovD = G.camera.fov || 52;
    const pitch = Math.max(0.5, Math.min(1.2, LOOK.pitch || 0.8));
    if (V_INT_CAM.dist && V_INT_CAM.aspect === asp && V_INT_CAM.fov === fovD && V_INT_CAM.pitch === pitch) return V_INT_CAM.dist;
    const fov = fovD * Math.PI / 180;
    const tanH = Math.tan(fov / 2) * asp;
    const dh = (ROOM.w / 2 + 0.8) / Math.max(0.08, tanH);
    const dv = (ROOM.d / 2 + 0.8) / Math.max(0.08, Math.tan(fov / 2) * Math.max(0.35, Math.sin(pitch)));
    V_INT_CAM.aspect = asp; V_INT_CAM.fov = fovD; V_INT_CAM.pitch = pitch;
    V_INT_CAM.dist = Math.max(6.5, Math.min(48, Math.max(dh, dv) * 0.82));
    return V_INT_CAM.dist;
  }
  function updateCamera(dt, snap) {
    const k = snap ? 1 : Math.min(1, dt * 5);
    cam.x += (P.pos.x - cam.x) * k; cam.z += (P.pos.z - cam.z) * k;
    if (G && !G.fallback && !battle.active) {
      /* 39차 — 실내는 방 중앙을 비추고 방(해당 층)이 화면을 꽉 채우는 거리로 본다 */
      if (INT.open) {
        const Di = vIntCamDist();
        const pitchI = Math.max(0.5, Math.min(1.2, LOOK.pitch || 0.8));
        const horizI = Math.max(Math.cos(pitchI), 0.035);
        G.camera.position.set(Math.sin(LOOK.yaw) * horizI * Di, Math.sin(pitchI) * Di + 0.4, Math.cos(LOOK.yaw) * horizI * Di);
        G.camera.lookAt(0, 0.8, 0);
        return;
      }
      const D = LOOK.dist;
      /* 90°(바로 위에서 내려다보기)에서도 화면이 뒤집히지 않게 아주 작은 수평 오프셋을 남긴다 */
      const horiz = Math.max(Math.cos(LOOK.pitch), 0.035);
      const cx = cam.x + Math.sin(LOOK.yaw) * horiz * D;
      let cy = P.y + Math.sin(LOOK.pitch) * D;
      const cz = cam.z + Math.cos(LOOK.yaw) * horiz * D;
      /* 31차 — 시선을 아래로 내려 하늘을 볼 때 카메라가 땅 밑으로 들어가지 않게 */
      const groundY = INT.open ? 0 : Math.max(W.hAt(cam.x, cam.z), P.y);
      if (cy < groundY + 0.85) cy = groundY + 0.85;
      G.camera.position.set(cx, cy, cz);
      const upLook = Math.max(0, 0.42 - LOOK.pitch) * 11.0;
      if (INT.open) G.camera.lookAt(cam.x * 0.35, P.y + 0.95 + upLook * 0.4, cam.z - 2.0);
      else G.camera.lookAt(cam.x, P.y + 1.0 + upLook, cam.z);
      if (G.sun) { G.sun.position.set(cam.x - 20, 40, cam.z + 14); G.sun.target.position.set(cam.x, 0, cam.z); G.sun.target.updateMatrixWorld(); }
    }
  }
  /* 화면에 담기는 지면을 약 10×10 타일로 맞춘다 */
  function fitView() {
    if (!G || G.fallback || battle.active || INT.open) return;
    LOOK.dist = E3D.estimateDistance(G, 10.5, 1.0);
    updateCamera(0, true);
  }
  function fitLater() {
    clearTimeout(fitLater.tm); clearTimeout(fitLater.tm2);
    fitLater.tm = setTimeout(fitView, 60);
    fitLater.tm2 = setTimeout(fitView, 700);
  }
  const cam = { x: 72 * 6.25, z: 62 * 6.25 };

  function kickLoop() {
    /* 렌더 루프를 확실히 다시 돌린다.
       cancelAnimationFrame 으로 예약을 지우면 loop.pending 이 1로 남아,
       '!loop.pending' 일 때만 새 프레임을 예약하던 예전 코드는 영영 다시 돌지 않았다
       (바이올렛에서 주인공을 바꾸면 그 자리에서 멈추던 원인). */
    running = true;
    last = performance.now();
    cancelAnimationFrame(raf);
    loop.pending = 1;
    raf = requestAnimationFrame(loop);
  }
  /* ══════════════════════════════════════════════════════════════════════
     7C — 바이올렛 필드 저부하 체감 헬퍼: 반투명 접지 그림자(블롭) + 발밑 먼지/물방울
     1개 드로우콜 인스턴스 메시만 사용한다(폰·태블릿 60fps 유지).
     ══════════════════════════════════════════════════════════════════════ */
  var VIO_FX = { worldRef: null, shadowMesh: null, dustMesh: null, shadowMax: 56, dustMax: 24, dustPool: [], dustIdx: 0, footT: 0, _m4: null, _v3: null, _s3: null, _cc: null, _qFlat: null };
  var VIO_WIN_MATS = [], VIO_WIN_LAST = -1;
  function vioWindowLightTick(hour) {
    if (!VIO_WIN_MATS.length) return;
    const h = ((hour % 24) + 24) % 24;
    const stops = [[0, 0xFFE6A0], [5, 0xFFE6A0], [7, 0xFFE6C8], [10, 0xBFE4F5], [16, 0xCFE9F8], [18.5, 0xFFC88A], [20.5, 0xFFE6A0], [24, 0xFFE6A0]];
    let i0 = stops[0], i1 = stops[stops.length - 1], f = 0;
    for (let i = 0; i < stops.length - 1; i++) if (h >= stops[i][0] && h <= stops[i + 1][0]) { i0 = stops[i]; i1 = stops[i + 1]; f = (h - i0[0]) / Math.max(0.001, i1[0] - i0[0]); break; }
    f = f * f * (3 - 2 * f);
    const A = i0[1], B = i1[1];
    const hex = (Math.round(((A >> 16) & 255) * (1 - f) + ((B >> 16) & 255) * f) << 16) | (Math.round(((A >> 8) & 255) * (1 - f) + ((B >> 8) & 255) * f) << 8) | Math.round((A & 255) * (1 - f) + (B & 255) * f);
    if (hex === VIO_WIN_LAST) return; VIO_WIN_LAST = hex;
    for (let i = 0; i < VIO_WIN_MATS.length; i++) { try { if (VIO_WIN_MATS[i] && VIO_WIN_MATS[i].color) VIO_WIN_MATS[i].color.setHex(hex); } catch (e) { } }
  }
  var VIO_BLOB_TEX = null;
  function vioBlobTex() {
    if (VIO_BLOB_TEX) return VIO_BLOB_TEX;
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(18,26,20,0.60)'); gr.addColorStop(0.55, 'rgba(18,26,20,0.32)'); gr.addColorStop(1, 'rgba(18,26,20,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    VIO_BLOB_TEX = new THREE.CanvasTexture(cv); try { VIO_BLOB_TEX.colorSpace = THREE.SRGBColorSpace; } catch (e) { }
    return VIO_BLOB_TEX;
  }
  function vioFxInit() {
    if (!G || G.fallback || !worldRoot || !window.THREE) return false;
    try {
      VIO_FX.worldRef = worldRoot;
      if (VIO_FX.shadowMesh && VIO_FX.shadowMesh.parent) VIO_FX.shadowMesh.parent.remove(VIO_FX.shadowMesh);
      if (VIO_FX.dustMesh && VIO_FX.dustMesh.parent) VIO_FX.dustMesh.parent.remove(VIO_FX.dustMesh);
      const sg = new THREE.CircleGeometry(1, 16); sg.rotateX(-Math.PI / 2);
      const sm = new THREE.MeshBasicMaterial({ map: vioBlobTex(), transparent: true, opacity: 0.95, depthWrite: false, color: 0xFFFFFF, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const S = new THREE.InstancedMesh(sg, sm, VIO_FX.shadowMax); S.name = 'vio-blobShadows'; S.count = 0; S.frustumCulled = false; S.renderOrder = 1;
      S.instanceMatrix.setUsage(THREE.DynamicDrawUsage); worldRoot.add(S); VIO_FX.shadowMesh = S;
      const dg = new THREE.IcosahedronGeometry(0.5, 0);
      const dm = new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.72, depthWrite: false });
      const D = new THREE.InstancedMesh(dg, dm, VIO_FX.dustMax); D.name = 'vio-footParticles'; D.frustumCulled = false; D.renderOrder = 3;
      D.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const m0 = new THREE.Matrix4(); m0.makeScale(0, 0, 0); const c0 = new THREE.Color(0xFFFFFF);
      VIO_FX.dustPool = [];
      for (let i = 0; i < VIO_FX.dustMax; i++) { D.setMatrixAt(i, m0); D.setColorAt(i, c0); VIO_FX.dustPool.push({ life: 0, max: 0.4, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 0.05 }); }
      D.instanceMatrix.needsUpdate = true; if (D.instanceColor) D.instanceColor.needsUpdate = true;
      worldRoot.add(D); VIO_FX.dustMesh = D; VIO_FX.dustIdx = 0;
      VIO_FX._qFlat = new THREE.Quaternion();
      return true;
    } catch (e) { return false; }
  }
  function vioFxSpawn(x, y, z, col, vx, vy, vz, s0, life) {
    if (!VIO_FX.dustMesh || !VIO_FX.dustPool.length) return;
    const idx = VIO_FX.dustIdx % VIO_FX.dustPool.length; VIO_FX.dustIdx++;
    const p = VIO_FX.dustPool[idx];
    p.life = p.max = life || 0.45; p.x = x; p.y = y; p.z = z; p.vx = vx || 0; p.vy = vy || 0; p.vz = vz || 0; p.s0 = s0 || 0.06;
    const cc = VIO_FX._cc || (VIO_FX._cc = new THREE.Color()); cc.setHex(col || 0xE2D2B4);
    try { VIO_FX.dustMesh.setColorAt(idx, cc); if (VIO_FX.dustMesh.instanceColor) VIO_FX.dustMesh.instanceColor.needsUpdate = true; } catch (e) { }
  }
  function vioFxTick(dt) {
    if (!G || G.fallback || !worldRoot || battle.active || INT.open) return;
    if (VIO_FX.worldRef !== worldRoot || !VIO_FX.shadowMesh) { if (!vioFxInit()) return; }
    const S = VIO_FX.shadowMesh, D = VIO_FX.dustMesh; if (!S || !D) return;
    const m4 = VIO_FX._m4 || (VIO_FX._m4 = new THREE.Matrix4());
    const v3 = VIO_FX._v3 || (VIO_FX._v3 = new THREE.Vector3());
    const s3 = VIO_FX._s3 || (VIO_FX._s3 = new THREE.Vector3());
    const qF = VIO_FX._qFlat || (VIO_FX._qFlat = new THREE.Quaternion());
    let n = 0;
    const addSh = function (x, z, r, yy) {
      if (n >= VIO_FX.shadowMax) return;
      if (Math.abs(x - P.pos.x) > 58 || Math.abs(z - P.pos.z) > 58) return;
      const wd = W.isWater(x, z);
      const base = (wd ? Math.max(SEA, W.hAt(x, z)) : W.hAt(x, z));
      const y = (yy != null ? yy : base + 0.032);
      v3.set(x, y, z); s3.set(r, r, r); m4.compose(v3, qF, s3); S.setMatrixAt(n++, m4);
    };
    if (playerObj && playerObj.visible !== false) addSh(P.pos.x, P.pos.z, P.ride ? 0.75 : 0.6);
    (npcObjs || []).forEach(function (o) { const ob = (o && o.obj) ? o.obj : o; if (!ob || ob.visible === false || !ob.position) return; addSh(ob.position.x, ob.position.z, 0.46); });
    (monObjs || []).forEach(function (m) { if (!m || !m.obj || m.obj.visible === false) return; const h = (m.obj.userData && m.obj.userData.h) || 1.4; addSh(m.obj.position.x, m.obj.position.z, Math.max(0.22, Math.min(0.58, h * 0.26))); });
    try { if (rideObj && rideObj.visible && rideObj.parent) addSh(rideObj.position.x, rideObj.position.z, 0.8); } catch (e) { }
    try { if (followObj && followObj.visible && followObj.parent) addSh(followObj.position.x, followObj.position.z, 0.55); } catch (e2) { }
    S.count = n; S.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < VIO_FX.dustPool.length; i++) {
      const p = VIO_FX.dustPool[i];
      if (p.life > 0) {
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= 0.85 * dt;
        const k = Math.max(0, p.life / p.max); const sc = k > 0 ? p.s0 * (0.65 + (1 - k) * 1.55) * Math.min(1, k * 2.4) : 0;
        v3.set(p.x, p.y, p.z); s3.set(sc, sc, sc); m4.compose(v3, qF, s3);
      } else { v3.set(0, -999, 0); s3.set(0, 0, 0); m4.compose(v3, qF, s3); }
      D.setMatrixAt(i, m4);
    }
    D.instanceMatrix.needsUpdate = true;
    if (playerChar) {
      const spd = Math.hypot(P.vx || 0, P.vz || 0) || ((P.target || P.moving) ? 2.5 : 0);
      if (spd > 1.0 && !P.ride) {
        VIO_FX.footT += dt;
        const onWater = W.isWater(P.pos.x, P.pos.z);
        const step = onWater ? 0.18 : (spd > 5.0 ? 0.11 : 0.155);
        if (VIO_FX.footT >= step) {
          VIO_FX.footT = 0;
          const bx = P.pos.x - (P.dir.x || 0) * 0.26, bz = P.pos.z - (P.dir.z || 0) * 0.26;
          if (onWater) {
            for (let k = 0; k < 3; k++) vioFxSpawn(bx + (Math.random() - 0.5) * 0.24, Math.max(SEA, W.hAt(bx, bz)) + 0.05, bz + (Math.random() - 0.5) * 0.24, k === 0 ? 0xFFFFFF : 0xBDEBFF,
              (Math.random() - 0.5) * 0.8 - (P.dir.x || 0) * 0.4, 0.7 + Math.random() * 0.6, (Math.random() - 0.5) * 0.8 - (P.dir.z || 0) * 0.4, 0.05 + Math.random() * 0.035, 0.42 + Math.random() * 0.2);
          } else {
            for (let k = 0; k < 2; k++) vioFxSpawn(bx + (Math.random() - 0.5) * 0.22, W.hAt(bx, bz) + 0.07, bz + (Math.random() - 0.5) * 0.22, k === 0 ? 0xEDE0C4 : 0xD8C8A8,
              (Math.random() - 0.5) * 0.55 - (P.dir.x || 0) * 0.28, 0.22 + Math.random() * 0.26, (Math.random() - 0.5) * 0.55 - (P.dir.z || 0) * 0.28, 0.055 + Math.random() * 0.04, 0.46 + Math.random() * 0.22);
          }
        }
      } else VIO_FX.footT = 0;
    }
  }

  function loop(ts) {
    loop.pending = 0;
    if (!running) return;
    try { loopStep(ts); }
    catch (e) {
      loop.lastErr = String(e && e.message || e);
      /* 한 프레임에서 예외가 나도 렌더 루프는 절대 죽지 않는다(화면이 통째로 멈추는 것 방지) */
      loop.errs = (loop.errs || 0) + 1;
      if (loop.errs <= 20) { try { console.warn('violet loop', e); } catch (e2) { } }
    } finally {
      /* 이미 다음 프레임이 예약돼 있으면(다른 경로에서 재시작) 중복 예약하지 않는다 */
      if (running && !loop.pending) { loop.pending = 1; raf = requestAnimationFrame(loop); }
    }
  }
  function loopStep(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    if (battle.active) {
      updateBattle(dt);
      try { if (G && !G.fallback) E3D.shadowTick(G, cam.x, cam.z); } catch (eShV) { }
      if (G && !G.fallback) G.renderer.render(G.scene, G.camera);
    }
    else {
      updatePlayer(dt); if (!INT.open) { updateNPCs(dt); trackZone(); } updateCamera(dt); vOccTick();
      if (!INT.open) ensureNearWilds(dt);
      if (!INT.open) {
        if ((loop.chT = (loop.chT || 0) + dt) > 0.2) { loop.chT = 0; updateTerrain(P.pos.x, P.pos.z); }
        if (!loop.chInit) { loop.chInit = 1; updateTerrain(P.pos.x, P.pos.z, true); }
        if (window.E3D && E3D.tickBills) E3D.tickBills(dt, performance.now() / 1000);
      }
      if (G && !G.fallback && !INT.open) {
        if ((loop.sky || 0) > 0.5) {
          /* 게임 안에서 정한 시간(설정·꾸미기)이 있으면 하늘도 그 시간을 따른다 */
          const hh = (PS.timeMode === 'custom' && PS.customHour != null) ? PS.customHour : new Date().getHours();
          E3D.applySky(G, hh, { rain: PS.weather === 'rain', snow: PS.weather === 'snow', fog: PS.weather === 'fog' });
          try { vioWindowLightTick(hh); } catch (eW7b) { }
          loop.sky = 0;
        }
        loop.sky = (loop.sky || 0) + dt;
        if (!loop.fitted && (loop.frames = (loop.frames || 0) + 1) > 12) { loop.fitted = true; fitView(); }
      if ((loop.fitT = (loop.fitT || 0) + dt) > 3) { loop.fitT = 0; if (!INT.open) fitView(); }
      /* 물결은 두 프레임에 한 번만 — 매 프레임 정점 625개를 다시 올릴 필요가 없다 */
      if (water && (loop.wT = (loop.wT || 0) + dt) > 0.033) {
          loop.wT = 0;
          const t = performance.now() / 1000, a = water.geometry.attributes.position.array;
          for (let i = 0; i < a.length; i += 3) a[i + 1] = Math.sin(a[i] * 0.2 + t) * 0.06;
          water.geometry.attributes.position.needsUpdate = true;
          if (water.material.map) { water.material.map.offset.set(t * 0.008, t * 0.006); }
        }
        E3D.updateWeather(G, dt, { x: cam.x, z: cam.z });
        E3D.perfTick(G, dt);
      }
      if (playerChar) playerChar.update(dt);
      tickItems(dt); tickBuildings(dt);
      (INT.chars || []).forEach(function (c) { if (c) c.update(dt); });
      try { vioFxTick(dt); } catch (eVfx) { VIO_FX.lastErr = String(eVfx && eVfx.stack || eVfx); }
      try { if (G && !G.fallback) E3D.shadowTick(G, cam.x, cam.z); } catch (eShV) { }
      if (G && !G.fallback) G.renderer.render(G.scene, G.camera);
      /* 2026-12-25 — 첫 프레임이 실제로 그려진 다음 프레임에서 로딩 오버레이를 부드럽게 걷는다 */
      try { if (window.UI && UI._ld && UI._ld.busy) requestAnimationFrame(function () { try { UI.ldDone(); } catch (eLd1) { } }); } catch (eLd2) { }
      if ((loop.rsT = (loop.rsT || 0) + dt) > 0.6) { loop.rsT = 0; ensureCanvasHome(); }
      if ((loop.hud || 0) > 0.6) { loop.hud = 0; updateHUD(); }
      loop.hud = (loop.hud || 0) + dt;
    }
  }

  /* 현재 화면의 캔버스 박스에 캔버스를 다시 붙이고 크기를 맞춘다 */
  function ensureCanvasHome() {
    if (!G || G.fallback || !G.renderer) return;
    let box = $('#v3-canvas-box');
    if (!box) {
      const st = $('#v3-stage');
      if (!st) return;
      box = el('div', 'g3d-box'); box.id = 'v3-canvas-box';
      st.insertBefore(box, st.firstChild);
    }
    const cv = G.renderer.domElement;
    if (cv.parentElement !== box) { box.appendChild(cv); E3D.resize(G); return; }
    E3D.sizeCheck(G);
  }

  /* ── 액션 ── */
  function contextAction() {
    if (INT.open) return interiorAction();
    /* 20차: 동굴 입구 — 가까이 가면 들어간다 */
    if (W.caves && W.caves.length) {
      for (let i = 0; i < W.caves.length; i++) {
        const c = W.caves[i];
        if (dist(P.pos.x, P.pos.z, c.x, c.y) < 3.0) {
          return { label: '🕳️ 동굴 들어가기', run: function () { enterInterior('cave'); } };
        }
      }
    }
    const b = nearBuilding();
    if (b) {
      const front = P.pos.z > b.ty + b.h - 1.0;
      if (!front) return { label: '입구로 가야 해요', run: function () { toast('건물은 정문 입구로만 들어갈 수 있어요'); } };
      return { label: b.name, run: function () { enterBuilding(b); } };
    }
    /* 81차 — 잠긴 보물상자·거대 보스(테라 레이드)는 대화보다 먼저 보여 준다 */
    try { const f81a = f81FieldAction(); if (f81a) return f81a; } catch (eF81) { }
    const n = nearNPC();
    if (n) return { label: n.n.name + '와 대화', run: function () { talkNPC(n); } };
    const it = nearItem();
    if (it) return { label: '아이템 줍기', run: function () { takeItem(it); } };
    const m = nearMon();
    if (m) return { label: '배틀!', run: function () { startWild(m); } };
    return { label: '조사', run: function () { toast('주변을 둘러보았어요'); } };
  }
  function doAction() { contextAction().run(); }
  function nearBuilding() {
    for (let i = 0; i < W.buildings.length; i++) {
      const b = W.buildings[i];
      if (P.pos.x > b.tx - 1.5 && P.pos.x < b.tx + b.w + 1.5 && P.pos.z > b.ty - 1.5 && P.pos.z < b.ty + b.h + 2) return b;
    }
    return null;
  }
  function nearNPC() { let b = null, bd = 1.6; npcObjs.forEach(function (n) { const d = dist(P.pos.x, P.pos.z, n.obj.position.x, n.obj.position.z); if (d < bd) { bd = d; b = n; } }); return b; }
  function nearItem() { let b = null, bd = 2.3; itemObjs.forEach(function (n) { const d = dist(P.pos.x, P.pos.z, n.obj.position.x, n.obj.position.z); if (d < bd) { bd = d; b = n; } }); return b; }
  function nearMon() { let b = null, bd = 1.6; monObjs.forEach(function (n) { const d = dist(P.pos.x, P.pos.z, n.obj.position.x, n.obj.position.z); if (d < bd) { bd = d; b = n; } }); return b; }
  function takeItem(it) {
    PS.bag[it.it.kind] = (PS.bag[it.it.kind] || 0) + 1;
    if (['나무열매', '철조각', '별의모래', '불꽃꽃'].indexOf(it.it.kind) >= 0) PS.materials[it.it.kind] = (PS.materials[it.it.kind] || 0) + 1;
    PS.items = PS.items.filter(function (x) { return x !== it.it; });
    if (it.obj.parent) it.obj.parent.remove(it.obj);
    itemObjs = itemObjs.filter(function (x) { return x !== it; });
    PS.chSub = PS.chSub || { items: 0, trainer: 0, picnic: 0 };
    PS.chSub.items = (PS.chSub.items || 0) + 1;
    bump('items');
    toast(it.it.kind + '을(를) 주웠어요', 2200, it.it.kind); save(); updateHUD(); subTick();
  }
  function talkNPC(n) { talkTo(n.n); }
  function talkTo(n) {
    bump('talks');
    if (n.kind === 'story') return talkStoryNpc(n.storyId);
    if (n.aux) return auxDialog(n);
    if (n.gym) return gymPanel(n.gym);
    if (n.star) return starPanel(n.star);
    if (n.elite) return elitePanel(n.elite);
    noteMet(n.name);                       // 1장 미션 — 만난 사람을 기록한다
    /* 20차 — 같은 대사만 하지 않도록, 말을 걸 때마다 다음 대사로 넘어간다 */
    showDialog(n.name, rotLine(n.name, NPC_SMALLTALK, (n.action || n.role || '')), [{ label: '닫기', run: closeDialog }]);
  }
  /* 건물·거리 NPC 공용 잡담 — 말을 걸 때마다 한 줄씩 돌려 말한다 */
  const NPC_SMALLTALK = [
    '오늘도 좋은 하루야! 포켓몬과 함께라면 어디든 갈 수 있어.',
    '아카데미 수업은 재미있어? 나는 별을 관찰하는 게 좋아.',
    '체육관에 도전해 봐! 배지를 모으면 더 강해질 수 있어.',
    '스타단이 요즘 시끄러워. 조심하는 게 좋아.',
    '바이크는 미라이돈을 구출해야 탈 수 있다던데, 들어 봤어?',
    '물에는 걸어서 들어갈 수 없어. 다리나 수상이동을 찾아야 해.',
    '밤하늘에 은하수가 보이면 오늘은 맑은 날이야.',
    '요즘 동굴에서 반짝이는 크리스탈이 발견됐대.',
    '필드에 떨어진 아이템은 바닥에 동그랗게 빛나고 있어.',
    '다른 마을에도 새 건물이 생겼다더라 — 음악당도 있다고 해!',
    '건물 앞은 나무를 비워 두어서 들어가기 편해졌어.',
    '사천왕 성의 돔 지붕은 꼭 왕관 같아.'
  ];
  function rotLine(name, lines, salt) {
    PS.talk = PS.talk || {};
    const key = String(name) + '|' + String(salt || '');
    const n = PS.talk[key] || 0;
    PS.talk[key] = n + 1;
    try { save(); } catch (e) { }
    return lines[n % lines.length];
  }

  /* ══════════ 건물 안(실내) ══════════ */
  const ROOM = { w: 12, d: 10 };
  var V_INT_CAM = { dist: 0, aspect: 0, fov: 0, pitch: 0 };
  const INT = { open: false, id: null, root: null, npcs: [], chars: [], outside: null, look: null, floor: 1, stair: null, stairZone: null, stairCd: 0, wantFloor: null };
  const INT_SPEC = {
    home: {
      name: '우리 집', floor: 0xE9CFA6, wall: 0xFFF3DD, light: 0xfff1c8,
      props: ['ceilight:0:-0.8', 'rug:0:0.6', 'bed:-4.2:-3.0', 'table:2:-1', 'chair:2:0.1', 'shelf:4.8:-3.2',
        'shelf:-5.0:-3.2', 'tv:0:-4.0', 'sofa:2.4:2.6', 'plantbig:-5.2:3.2', 'plant:5.3:3.2'],
      npcs: [{ kind: 'human', char: 'town_f', name: '엄마', x: 1.5, z: -2.4, rot: 0, action: 'home',
        lines: ['어서 와! 오늘도 모험 잘 다녀왔니?', '집에서는 푹 쉬어.'] }]
    },
    academy: {
      name: '오렌지 아카데미', floor: 0xDCE8E0, wall: 0xF6FAF2, light: 0xf2f8e8,
      floors: {
        1: {
          name: '오렌지 아카데미 1층 (강의실)',
          props: ['ceilight:0:-0.8', 'rug:0:1.6', 'chalkboard:0:-4.45',
            'teacherdesk:0:-3.0', 'desk:-2.6:-0.4', 'chair:-2.6:0.6', 'desk:0:-0.4', 'chair:0:0.6',
            'desk:2.6:-0.4', 'chair:2.6:0.6', 'desk:-1.4:2.0', 'chair:-1.4:3.0', 'desk:1.4:2.0', 'chair:1.4:3.0',
            'bookshelf:-5.3:-2.6', 'bookshelf:5.3:-2.6', 'globe:-4.4:3.4', 'plantbig:5.2:3.4'],
          npcs: [
            { kind: 'human', char: 'jacq', name: '지니어 선생님', x: -1.2, z: -3.4, rot: 0, action: 'academy', lines: ['오늘 수업도 잘 들었니?', '아카데미 기록을 보여 줄게.'] },
            { kind: 'human', char: 'clavell', name: '클라벨 교장', x: 3.6, z: -3.2, rot: 0, lines: ['어서 오게, 나는 이 아카데미의 교장일세.', '모험도 공부도 균형 있게!'] },
            { kind: 'human', char: 'student_f', name: '학생 네모', x: 4.0, z: -1.9, rot: 0.4, lines: ['같이 체육관에 가 볼래?', '포켓몬 배틀은 언제나 신나!'] }
          ]
        },
        3: {
          name: '오렌지 아카데미 3층 (강당)',
          props: ['ceilight:0:-0.8', 'carpet:0:1.4', 'chalkboard:0:-4.45', 'readingtable:0:0.4',
            'chair:-1.4:1.4', 'chair:0:1.4', 'chair:1.4:1.4', 'desk:-3.2:-1.6', 'desk:3.2:-1.6',
            'trophy:-5.2:-2.2', 'trophy:5.2:-2.2', 'banner_green:-5.2:-4.44', 'banner_green:5.2:-4.44',
            'plantbig:-5.2:3.4', 'plantbig:5.2:3.4', 'lampstand:-4.4:2.0', 'lampstand:4.4:2.0'],
          npcs: [
            { kind: 'human', char: 'raifort', name: '레홀 선생님', x: 0, z: -3.2, rot: 0, action: 'academy', lines: ['3층 강당에서는 역사 수업을 해요.', '옛 팔데아의 기록을 함께 읽어 볼까요?'] },
            { kind: 'human', char: 'student_m', name: '학생 도현', x: 2.6, z: -1.7, rot: 0.3, lines: ['강당 무대에서 발표하는 게 너무 떨려!', '네모 선배는 발표를 정말 잘해.'] }
          ]
        },
        2: {
          name: '오렌지 아카데미 2층 (도서관)',
          props: ['ceilight:0:-0.8', 'rug:0:1.4',
            'bookshelf:-5.2:-3.8', 'bookshelf:-4.2:-3.9', 'bookshelf:-3.2:-4.0',
            'bookshelf:3.2:-4.0', 'bookshelf:4.2:-3.9', 'bookshelf:5.2:-3.8',
            'readingtable:-2.2:0.6', 'chair:-2.2:1.6', 'chair:-2.2:-0.4',
            'readingtable:2.2:0.6', 'chair:2.2:1.6', 'lampstand:-4.6:2.6', 'plantbig:5.2:3.4', 'plant:-5.2:3.4'],
          npcs: [
            { kind: 'human', char: 'student_m', name: '사서 도우미', x: 0, z: -2.2, rot: 0, action: 'academy', lines: ['2층은 도서관이에요.', '조용히 책을 읽고 가세요.'] }
          ]
        }
      },
      npcs: [
        { kind: 'human', char: 'jacq', name: '지니어 선생님', x: -1.2, z: -3.4, rot: 0, action: 'academy', lines: ['오늘 수업도 잘 들었니?', '아카데미 기록을 보여 줄게.'] }
      ]
    },
    center: {
      name: '포켓몬센터', floor: 0xFCE8EC, wall: 0xFFF6F8, light: 0xfff0f4,
      props: ['ceilight:0:-0.8', 'rug:0:1.2', 'counter:0:-2.6', 'healing:0:-2.6',
        'pcterm:-4.6:-2.4', 'poster:-3.0:-4.45', 'poster2:3.0:-4.45',
        'bench2:-3.2:2.2', 'bench2:3.2:2.2', 'plantbig:-5.2:3.2', 'plantbig:5.2:3.2'],
      npcs: [{ kind: 'human', char: 'nurse', name: '간호순', x: 1.95, z: -1.75, rot: 0, action: 'center', bright: 1,
        lines: ['어서 오세요! 포켓몬을 회복해 드릴게요.'] }]
    },
    mart: {
      name: '프렌들리숍', floor: 0xE8F4FC, wall: 0xF8FCFF, light: 0xeaf6ff,
      props: ['ceilight:0:-0.8', 'rug:0:1.4', 'shopcounter:0:-2.2',
        'goodshelf:-4.4:-3.7', 'goodshelf:-2.2:-3.8', 'goodshelf:2.2:-3.8', 'goodshelf:4.4:-3.7',
        'crate:-4.6:1.6', 'crate:4.6:1.6', 'crate:4.6:2.5', 'poster:-3.4:-4.45', 'plantbig:-5.2:3.4'],
      npcs: [{ kind: 'human', char: 'clerk', name: '프렌들리숍 점원', x: 1.6, z: -1.9, rot: 0, action: 'mart', lines: ['어서 오세요! 오늘은 뭘 드릴까요?'] }]
    },
    gym1: {
      name: '체육관 · 풀', floor: 0xD8ECCC, wall: 0xEEF8E4, light: 0xe8f6d8,
      props: ['ring:0:0', 'banner_green:-4.6:-4.45', 'banner_green:4.6:-4.45',
        'pillar:-5.4:-2.6', 'pillar:5.4:-2.6', 'bench2:-4.2:3.0', 'bench2:4.2:3.0',
        'plantbig:-5.2:-4.4', 'plantbig:5.2:-4.4', 'trophy:5.3:1.4'],
      npcs: [{ kind: 'human', char: 'katy', name: '단풍', x: 0, z: -3.0, rot: 0, action: 'gym1', lines: ['풀 체육관에 온 걸 환영해요! 달콤한 승부 어때요?'] }]
    },
    gym2: {
      name: '체육관 · 바위', floor: 0xE8DCC8, wall: 0xF8F2E6, light: 0xf6ecd8,
      props: ['ring_rock:0:0', 'banner_rock:-4.6:-4.45', 'banner_rock:4.6:-4.45',
        'pillar:-5.4:-2.6', 'pillar:5.4:-2.6', 'bench2:-4.2:3.0', 'bench2:4.2:3.0', 'trophy:5.3:1.4'],
      npcs: [{ kind: 'human', char: 'brassius', name: '콜사', x: 0, z: -3.0, rot: 0, action: 'gym2', lines: ['바위처럼 단단한 예술을 보여 주지!'] }]
    },
    gym3: {
      name: '체육관 · 얼음', floor: 0xDCEFFA, wall: 0xF2FAFF, light: 0xe6f6ff,
      props: ['ring_ice:0:0', 'banner_ice:-4.6:-4.45', 'banner_ice:4.6:-4.45',
        'pillar:-5.4:-2.6', 'pillar:5.4:-2.6', 'bench2:-4.2:3.0', 'bench2:4.2:3.0', 'trophy:5.3:1.4'],
      npcs: [{ kind: 'human', char: 'grusha', name: '그루샤', x: 0, z: -3.0, rot: 0, action: 'gym3', lines: ['차가운 얼음의 힘, 보여 줄게.'] }]
    },
    gym4: {
      name: '체육관 · 물', floor: 0xDCEFFA, wall: 0xF2FAFF, light: 0xe6f6ff,
      props: ['ring_ice:0:0', 'banner_ice:-4.6:-4.45', 'banner_ice:4.6:-4.45',
        'pillar:-5.4:-2.6', 'pillar:5.4:-2.6', 'bench2:-4.2:3.0', 'bench2:4.2:3.0', 'trophy:5.3:1.4'],
      npcs: [{ kind: 'human', char: 'kofu', name: '하이다이', x: 0, z: -3.0, rot: 0, action: 'gym4', lines: ['물처럼 유연하게! 하이다이의 물 체육관이야.'] }]
    },
    gym5: {
      name: '체육관 · 고스트', floor: 0xE2DAF2, wall: 0xF4EFFC, light: 0xe8dcff,
      props: ['ring:0:0', 'banner_dark:-4.6:-4.45', 'banner_dark:4.6:-4.45',
        'pillar:-5.4:-2.6', 'pillar:5.4:-2.6', 'bench2:-4.2:3.0', 'bench2:4.2:3.0', 'trophy:5.3:1.4'],
      npcs: [{ kind: 'human', char: 'ryme', name: '라임', x: 0, z: -3.0, rot: 0, action: 'gym5', lines: ['고스트처럼 사라졌다 나타나지! 라임의 고스트 체육관이다.'] }]
    },
    gym6: {
      name: '체육관 · 에스퍼', floor: 0xF2E2F8, wall: 0xFCF2FF, light: 0xf4e0ff,
      props: ['ring:0:0', 'banner_red:-4.6:-4.45', 'banner_red:4.6:-4.45',
        'pillar:-5.4:-2.6', 'pillar:5.4:-2.6', 'bench2:-4.2:3.0', 'bench2:4.2:3.0', 'trophy:5.3:1.4'],
      npcs: [{ kind: 'human', char: 'tulip', name: '립', x: 0, z: -3.0, rot: 0, action: 'gym6', lines: ['마음의 눈으로 보렴 — 립의 에스퍼 체육관이야.'] }]
    },
    gym7: {
      name: '체육관 · 노말', floor: 0xEFE8D8, wall: 0xFAF6EC, light: 0xf8f0e0,
      props: ['ring_rock:0:0', 'banner_rock:-4.6:-4.45', 'banner_rock:4.6:-4.45',
        'pillar:-5.4:-2.6', 'pillar:5.4:-2.6', 'bench2:-4.2:3.0', 'bench2:4.2:3.0', 'trophy:5.3:1.4'],
      npcs: [{ kind: 'human', char: 'larry', name: '청목', x: 0, z: -3.0, rot: 0, action: 'gym7', lines: ['…노말 체육관이다. 정면으로 오겠다고?'] }]
    },
    gym8: {
      name: '체육관 · 전기', floor: 0xFFF6D0, wall: 0xFFFCEA, light: 0xfff2b0,
      props: ['ring:0:0', 'banner_green:-4.6:-4.45', 'banner_green:4.6:-4.45',
        'pillar:-5.4:-2.6', 'pillar:5.4:-2.6', 'bench2:-4.2:3.0', 'bench2:4.2:3.0', 'trophy:5.3:1.4'],
      npcs: [{ kind: 'human', char: 'iono', name: '모야모', x: 0, z: -3.0, rot: 0, action: 'gym8', lines: ['찌릿찌릿! 모야모의 전기 체육관에 온 걸 환영해!'] }]
    },
    star1: {
      name: '스타단 기지 · 불꽃', floor: 0x4A4050, wall: 0x2F2A3A, light: 0xffb070,
      props: ['rug:0:0.6', 'crate:-4.4:-3.4', 'crate:-3.2:-3.6', 'crate:4.4:-3.4', 'drum:-2.0:1.8', 'drum:2.0:1.8',
        'neon:0:-4.45', 'sofa:0:2.8', 'banner_dark:-5.0:-4.45'],
      npcs: [{ kind: 'human', char: 'mela', name: '멜라', x: 0, z: -2.4, rot: 0, action: 'star1', lines: ['여기가 우리 스타단 불꽃 부대 기지다!'] }]
    },
    star2: {
      name: '스타단 기지 · 독', floor: 0x44404E, wall: 0x2B2838, light: 0xd0a0e8,
      props: ['rug:0:0.6', 'crate:-4.4:-3.4', 'crate:4.4:-3.4', 'drum:-2.0:1.8', 'drum:2.0:1.8',
        'neon:0:-4.45', 'sofa:0:2.8', 'banner_dark:5.0:-4.45'],
      npcs: [{ kind: 'human', char: 'atticus', name: '아티쿠스', x: 0, z: -2.4, rot: 0, action: 'star2', lines: ['독안개 속으로 들어온 걸 후회하게 해 주지.'] }]
    },
    star3: {
      name: '스타단 기지 · 격투', floor: 0x4A4048, wall: 0x2E2838, light: 0xffbe90,
      props: ['rug:0:0.6', 'crate:-4.4:-3.4', 'crate:4.4:-3.4', 'drum:-2.0:1.8', 'drum:2.0:1.8',
        'neon:0:-4.45', 'sofa:0:2.8', 'banner_dark:5.0:-4.45'],
      npcs: [{ kind: 'human', char: 'student_f', name: '에리', x: 0, z: -2.4, rot: 0, action: 'star3', lines: ['주먹으로 말하자! 스타단 격투 부대 두목 에리다!'] }]
    },
    star4: {
      name: '스타단 기지 · 페어리', floor: 0x4A4052, wall: 0x30283C, light: 0xffb8e0,
      props: ['rug:0:0.6', 'crate:-4.4:-3.4', 'crate:4.4:-3.4', 'drum:-2.0:1.8', 'drum:2.0:1.8',
        'neon:0:-4.45', 'sofa:0:2.8', 'banner_dark:-5.0:-4.45'],
      npcs: [{ kind: 'human', char: 'student_m', name: '오르테가', x: 0, z: -2.4, rot: 0, action: 'star4', lines: ['반짝이는 게 좋아! 스타단 페어리 부대 두목 오르테가!'] }]
    },
    star5: {
      name: '스타단 기지 · 드래곤', floor: 0x40405A, wall: 0x282A44, light: 0x9ec4ff,
      props: ['rug:0:0.6', 'crate:-4.4:-3.4', 'crate:4.4:-3.4', 'drum:-2.0:1.8', 'drum:2.0:1.8',
        'neon:0:-4.45', 'sofa:0:2.8', 'banner_dark:5.0:-4.45'],
      npcs: [{ kind: 'human', char: 'town_m', name: '지아코', x: 0, z: -2.4, rot: 0, action: 'star5', lines: ['스타단 최후의 드래곤 부대 두목 지아코다!'] }]
    },
    elite: {
      name: '사천왕 성', floor: 0x3A3A48, wall: 0x25252E, light: 0xffe0a0,
      floors: {
        1: {
          name: '사천왕 성 1층 (대연회장)',
          props: ['ceilight:0:-0.8', 'carpet:0:1.6',
            'pillar:-4.6:-3.4', 'pillar:-2.2:-3.4', 'pillar:2.2:-3.4', 'pillar:4.6:-3.4',
            'banner_red:-5.4:-1.2', 'banner_red:5.4:-1.2', 'torch:-5.2:1.6', 'torch:5.2:1.6',
            'throne2:0:-4.0', 'pedestal2:-3.4:2.8', 'pedestal2:3.4:2.8'],
          npcs: [
            { kind: 'human', char: 'rika', name: '칠리', x: -3.1, z: -0.4, rot: 0, action: 'elite1', lines: ['사천왕의 힘을 보여 주지.'] },
            { kind: 'human', char: 'poppy', name: '뽀삐', x: -1.0, z: -1.2, rot: 0, action: 'elite2', lines: ['정면 승부다!'] },
            { kind: 'human', char: 'larry', name: '청목', x: 1.2, z: -1.2, rot: 0, action: 'elite3', lines: ['...하아. 정면으로 오겠다고?'] },
            { kind: 'human', char: 'hassel', name: '팔자크', x: 3.2, z: -0.4, rot: 0, action: 'elite4', lines: ['여기까지 왔구나.'] }
          ]
        },
        2: {
          name: '사천왕 성 2층 (옥좌의 방)',
          props: ['carpet:0:1.6', 'chandelier:0:-1.4',
            'pillar:-4.4:-2.4', 'pillar:4.4:-2.4', 'pillar:-4.4:1.6', 'pillar:4.4:1.6',
            'banner_red:-5.4:-0.6', 'banner_red:5.4:-0.6', 'throne:0:-3.6', 'torch:-5.2:2.6', 'torch:5.2:2.6',
            'trophy:-3.4:3.4', 'trophy:3.4:3.4'],
          npcs: [
            { kind: 'human', char: 'geeta', name: '챔피언', x: 0, z: -1.6, rot: 0, action: 'elite4', lines: ['여기까지 올라온 걸 축하한다.', '이제 마지막 승부다.'] }
          ]
        }
      },
      npcs: [
        { kind: 'human', char: 'rika', name: '칠리', x: -3.1, z: -0.4, rot: 0, action: 'elite1', lines: ['사천왕의 힘을 보여 주지.'] }
      ]
    },
    music: {
      name: '음악당', floor: 0x3A3040, wall: 0x54465E, light: 0xffd8f0,
      props: ['ceilight:0:-0.8', 'carpet:0:1.2', 'piano:0:-3.6', 'bench2:-2.6:1.8', 'bench2:-2.6:3.0',
        'bench2:2.6:1.8', 'bench2:2.6:3.0', 'drum:-4.4:-2.4', 'poster:4.6:-4.44', 'poster2:-4.6:-4.44', 'plantbig:5.2:3.4'],
      npcs: [{ kind: 'human', char: 'town_f', name: '지휘자 아라', x: 0, z: 2.6, rot: Math.PI, action: 'music',
        lines: ['음악당에 온 걸 환영해요!', '피아노 소리를 들어 보실래요?'] }]
    },
    gallery: {
      name: '미술관', floor: 0xEDEAF2, wall: 0xFAF8FF, light: 0xf2f0ff,
      props: ['ceilight:0:-0.8', 'rug:0:1.2', 'easel:-4.2:-2.6', 'easel:0:-3.0', 'easel:4.2:-2.6',
        'statue:-4.4:2.0', 'statue:4.4:2.0', 'poster:-5.2:-4.44', 'poster2:0:-4.44', 'poster:5.2:-4.44', 'plantbig:5.2:3.4'],
      npcs: [{ kind: 'human', char: 'staff_f', name: '큐레이터 하루', x: 0, z: 1.6, rot: Math.PI,
        lines: ['이 미술관에는 팔데아 작가들의 그림이 있어요.', '마음에 드는 작품이 있나요?'] }]
    },
    library: {
      name: '시립 도서관', floor: 0xE8DCC4, wall: 0xF6F0E2, light: 0xfff0d8,
      props: ['ceilight:0:-0.8', 'rug:0:1.0', 'bookshelf:-5.2:-3.6', 'bookshelf:-3.4:-3.6', 'bookshelf:3.4:-3.6', 'bookshelf:5.2:-3.6',
        'bookshelf:-5.2:-1.6', 'bookshelf:5.2:-1.6', 'readingtable:-2.0:1.2', 'chair:-2.0:2.2', 'chair:-2.0:0.2',
        'readingtable:2.0:1.2', 'chair:2.0:2.2', 'globe:-4.6:2.8', 'lampstand:4.6:2.8'],
      npcs: [{ kind: 'human', char: 'student_f', name: '사서 도우미 봄', x: 0, z: -1.8, rot: 0,
        lines: ['조용히 책을 고르세요.', '모험 이야기 책이 인기예요.'] }]
    },
    workshop: {
      name: '공방', floor: 0x8A6A4A, wall: 0xD8C4A8, light: 0xffe8c0,
      props: ['ceilight:0:-0.8', 'anvil:-3.0:-2.4', 'anvil:2.6:-2.4', 'labbench:0:0.4',
        'shelf:-5.2:-4.0', 'shelf:5.2:-4.0', 'crate:-4.6:2.6', 'crate:4.6:2.6', 'board:0:-4.44'],
      npcs: [{ kind: 'human', char: 'town_m', name: '장인 목동', x: 0, z: 2.4, rot: Math.PI,
        lines: ['공방에 잘 왔어! 나무와 돌로 뭐든 만들지.', '가방에서 바로 만들 수 있어 — 문제만 맞히면 돼.'] }]
    },
    bakery: {
      name: '빵집', floor: 0xF2E0C8, wall: 0xFFF6EA, light: 0xfff0d0,
      props: ['ceilight:0:-0.8', 'rug:0:1.2', 'oven:-3.6:-3.2', 'counter:1.4:-2.4', 'goodshelf:5.0:-3.6',
        'table:0:2.2', 'chair:0:3.2', 'plantbig:-5.2:3.4', 'poster:4.6:-4.44'],
      npcs: [{ kind: 'human', char: 'town_f', name: '제빵사 하늘', x: 0, z: -1.2, rot: 0, action: 'bakery',
        lines: ['갓 구운 빵 냄새가 좋지요?', '따뜻한 빵 하나 드실래요?'] }]
    },
    dojo: {
      name: '격투 도장', floor: 0xD8C8A8, wall: 0xF2E8D8, light: 0xffe6c0,
      props: ['mat:0:0.6', 'banner_red:-4.6:-4.44', 'banner_red:4.6:-4.44', 'drum:-5.0:-2.4', 'drum:5.0:-2.4',
        'trophy:0:-4.2', 'bench2:-4.2:3.0', 'bench2:4.2:3.0', 'pillar:-5.4:0.0', 'pillar:5.4:0.0'],
      npcs: [{ kind: 'human', char: 'katy', name: '사부 단풍', x: 0, z: -2.6, rot: 0, action: 'dojo',
        lines: ['마음을 비우고 오는 게 도장의 첫걸음이지.', '한 수 겨뤄 보겠나?'] }]
    },
    observatory: {
      name: '천문대', floor: 0x2E3648, wall: 0x3A4458, light: 0xb8d8ff,
      props: ['ceilight:0:-0.8', 'telescope:0:-3.0', 'board:-4.0:-4.44', 'labbench:3.6:-2.6',
        'shelf:-5.2:-2.0', 'lampstand:-4.4:2.4', 'lampstand:4.4:2.4', 'plant:5.0:3.2'],
      npcs: [{ kind: 'human', char: 'staff_f', name: '천문학자 소라', x: 2.0, z: 1.8, rot: Math.PI,
        lines: ['밤하늘에는 해·달·별과 은하수가 보여요.', '망원경으로 별을 따라가 볼래요?'] }]
    },
    spa: {
      name: '온천관', floor: 0xD8E8E4, wall: 0xEFF8F6, light: 0xd8fff4,
      props: ['bath:0:0.4', 'bath:-4.0:2.4', 'bath:4.0:2.4', 'plantbig:-5.2:-3.4', 'plantbig:5.2:-3.4',
        'bench2:-4.4:-1.6', 'bench2:4.4:-1.6', 'poster:0:-4.44'],
      npcs: [{ kind: 'human', char: 'town_f', name: '온천 관리인 달', x: 0, z: 2.8, rot: Math.PI, action: 'spa',
        lines: ['따뜻한 온천에서 쉬다 가세요.', '피로가 싹 풀린답니다.'] }]
    },
    cave: {
      name: '동굴', floor: 0x3A3A3E, wall: 0x54525A, light: 0x9FC8E0,
      props: ['crystal:-4.2:-2.6', 'crystal:3.6:-3.0', 'crystal:0:2.6', 'machine:-5.0:1.2', 'machine:4.8:1.6',
        'crate:-3.6:2.8', 'crate:2.6:2.8', 'torch:-5.4:-4.2', 'torch:5.4:-4.2'],
      npcs: [{ kind: 'mon', id: 'rockruff', name: '동굴 포켓몬', x: 0, z: -1.0, lines: ['동굴 깊은 곳에서 반짝이는 돌을 주웠어요.', '여기 크리스탈은 밤에 더 빛나요.'] }]
    },
    lab: {
      name: '연구소', floor: 0xE4EEF6, wall: 0xF4FAFF, light: 0xe8f4ff,
      props: ['ceilight:0:-0.8', 'labbench:-2.6:-2.6', 'labbench:2.6:-2.6',
        'machine:-4.8:-2.8', 'machine:4.8:-2.8', 'specimenshelf:-4.6:-4.3', 'specimenshelf:4.6:-4.3',
        'chalkboard:0:-4.45', 'pcterm:2.6:2.6', 'table:0:1.6', 'plantbig:-5.2:3.4'],
      npcs: [{ kind: 'human', char: 'professor', name: '박사님', x: 0, z: 0.4, rot: 0, action: 'lab', lines: ['연구소에 온 걸 환영하네.', '포켓몬과 재료를 보여 주겠나?'] }]
    }
  };
  /* ══════════ 80차 — 바이올렛 건물도 계단을 현관 바꿔 좌·우 바깥 계단실로 ══════════
     · 방 안 공간을 쓰지 않고, 앞벽의 빈 통로로 나가서 계단실 앞에서 층을 오간다.
     · 왼쪽 = 위층, 오른쪽 = 아래층. 월드: 낮은 옆벽(1.35m)이라 카메라가 방 안을 계속 본다. */
  function buildStairPorchVio(root, ax, dir, mat, fmat) {
    const g = new THREE.Group(); g.name = 'porch-' + (dir > 0 ? 'up' : 'down'); root.add(g);
    const box = function (w, h, d, x, y, z, m) {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m || mat);
      o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o;
    };
    const Z0 = ROOM.d / 2, D = 1.55, PAD = D + 0.25;
    const wood = [0xB8A080, 0xC4AE90, 0xA8927A];
    const padD = dir > 0 ? PAD : 0.8;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.3, padD), fmat);
    pad.position.set(ax, -0.15, Z0 + padD / 2); pad.receiveShadow = true; g.add(pad);
    box(0.18, 0.62, PAD, ax - 0.87, 0.31, Z0 + PAD / 2);
    box(0.18, 0.62, PAD, ax + 0.87, 0.31, Z0 + PAD / 2);
    box(1.95, 1.02, 0.18, ax, 0.51, Z0 + PAD - 0.09);
    const N = 6, TREAD = 0.22, RISE = 0.17, SW = 1.42;
    if (dir > 0) {
      for (let i = 0; i < N; i++) {
        box(SW, RISE, TREAD, ax, RISE * (i + 0.5), Z0 + 0.26 + i * TREAD, E3D.toon(wood[i % 3]));
      }
      const dark = new THREE.Mesh(new THREE.PlaneGeometry(SW - 0.10, 0.34), new THREE.MeshBasicMaterial({ color: 0x241F1A, transparent: true, opacity: 0.95, side: THREE.DoubleSide }));
      dark.rotation.x = -Math.PI / 2;
      dark.position.set(ax, N * RISE + 0.015, Z0 + PAD - 0.32); g.add(dark);
    } else {
      for (let i = 0; i < 4; i++) box(SW, 0.06, TREAD, ax, -0.14 - i * RISE, Z0 + 0.82 + i * TREAD, E3D.toon(wood[i % 3]));
      const dark = new THREE.Mesh(new THREE.PlaneGeometry(SW - 0.06, PAD - 0.86), new THREE.MeshBasicMaterial({ color: 0x241F1A, transparent: true, opacity: 0.95, side: THREE.DoubleSide }));
      dark.rotation.x = -Math.PI / 2; dark.position.set(ax, -0.86, Z0 + 0.82 + (PAD - 0.86) / 2); g.add(dark);
      box(SW + 0.16, 0.09, 0.10, ax, 0.02, Z0 + 0.80, E3D.toon(0x8A6A4A));
      box(0.08, 0.60, PAD - 0.72, ax - 0.72, 0.30, Z0 + 1.06, E3D.toon(0x9A7648));
      box(0.08, 0.60, PAD - 0.72, ax + 0.72, 0.30, Z0 + 1.06, E3D.toon(0x9A7648));
    }
    try {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.42),
        new THREE.MeshBasicMaterial({ map: E3D.roundRectTex ? E3D.roundRectTex('#5A3A1A', dir > 0 ? '⬆︎ 계단' : '⬇︎ 계단') : null, transparent: true }));
      sign.position.set(ax + (ax < 0 ? 0.72 : -0.72), 1.62, Z0 + 0.16); g.add(sign);
    } catch (e) { }
    return g;
  }
  /* ══════════ 51차 — 바이올렛 실내 계단 구조(바닥 시작 단·옆널·난간·받침·개구부) ══════════ */
  function buildStairsVio(root) {
    const sx = -ROOM.w / 2 + 1.7, sz = -ROOM.d / 2 + 1.6;
    const N = 9, SW = 2.4, TREAD = 0.36, RISE = 0.20, H = N * RISE, RUN = N * TREAD;
    const M = function (c) { return E3D.toon(c); };
    const sg = new THREE.Group();
    const put = function (w, h, d, c, x, y, z) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c));
      m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; sg.add(m); return m;
    };
    /* ① 바닥에 딱 붙는 시작 발판 */
    put(SW + 0.30, 0.10, 0.50, 0x9E8A70, 0, 0.05, -0.30);
    put(SW + 0.26, 0.04, 0.10, 0xD8C6A8, 0, 0.11, -0.10);
    /* ② 디딤판 + 앞코 */
    for (let i = 0; i < N; i++) {
      put(SW, RISE, TREAD, i % 2 ? 0xB8A080 : 0xC4AE90, 0, RISE * (i + 0.5), i * TREAD);
      put(SW + 0.03, 0.035, 0.055, 0xE9DCC4, 0, RISE * (i + 1) - 0.02, i * TREAD + TREAD / 2 - 0.01);
    }
    /* 51차 — 디딤판 아래를 채워 계단이 뜬 판처럼 보이지 않게 */
    for (let i = 1; i < N; i++) {
      put(SW - 0.04, RISE * i, TREAD - 0.02, i % 2 ? 0xA8927A : 0xB49C82, 0, RISE * i / 2, i * TREAD);
    }
    const len = Math.hypot(RUN, H), ang = Math.atan2(H, RUN);
    [1, -1].forEach(function (sd) {
      /* ③ 옆널 */
      const str = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.42, len + 0.10), M(0x8A6A4A));
      str.position.set(sd * (SW / 2 + 0.055), H / 2 - 0.13, RUN / 2);
      str.rotation.x = -ang; str.castShadow = true; sg.add(str);
      /* ④ 난간 + 난간살 + 기둥 */
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.10, len + 0.16), M(0x9A7648));
      rail.position.set(sd * (SW / 2 + 0.06), H / 2 + 0.82, RUN / 2);
      rail.rotation.x = -ang; rail.castShadow = true; sg.add(rail);
      [0.22, 0.47, 0.72].forEach(function (t) { put(0.045, 0.76, 0.045, 0xA8927A, sd * (SW / 2 + 0.06), t * H + 0.38, t * RUN); });
      put(0.12, 1.04, 0.12, 0x8A6A4A, sd * (SW / 2 + 0.06), 0.52, -0.06);
      put(0.12, 1.02, 0.12, 0x8A6A4A, sd * (SW / 2 + 0.06), H + 0.51, RUN + 0.02);
    });
    /* ⑤ 꼭대기 층판 + 받침 덩어리(허공에 뜨지 않게) */
    put(SW + 0.30, H - 0.16, 1.06, 0xA8927A, 0, (H - 0.16) / 2, RUN + 0.55);
    put(SW + 0.34, 0.16, 1.10, 0xB49C82, 0, H - 0.08, RUN + 0.55);
    put(SW + 0.36, 0.045, 0.07, 0xDCCBAE, 0, H + 0.005, RUN + 0.02);
    [-1, 1].forEach(function (sd) { put(0.12, H - 0.16, 0.12, 0x8A6A4A, sd * (SW / 2 - 0.02), (H - 0.16) / 2, RUN + 1.00); });
    put(SW - 0.10, 0.08, 0.10, 0x8A6A4A, 0, 0.55, RUN + 1.00);
    /* ⑥ 위층으로 이어지는 개구부 — 층판 위에 선 문틀 + 어두운 안쪽 */
    [-1, 1].forEach(function (sd) { put(0.14, 2.05, 0.18, 0x8A6A4A, sd * (SW / 2 + 0.03), H + 1.02, RUN + 1.04); });
    put(SW + 0.32, 0.18, 0.22, 0x8A6A4A, 0, H + 2.13, RUN + 1.04);
    const dark = new THREE.Mesh(new THREE.PlaneGeometry(SW - 0.08, 1.9), new THREE.MeshBasicMaterial({ color: 0x241F1A, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
    dark.position.set(0, H + 1.02, RUN + 1.12); dark.rotation.y = Math.PI; sg.add(dark);
    sg.position.set(sx, 0, sz);
    root.add(sg);
    INT.stair = { x: sx, z: sz + 1.0 };
    INT.stairZone = { x0: sx - SW / 2, x1: sx + SW / 2, z0: sz, z1: sz + RUN, h: H };
    INT.stairCd = 0;
    const up = canFloor(1), down = canFloor(-1);
    const lab = up && down ? '↕ 계단' : up ? '⬆︎ 올라가는 계단' : '⬇︎ 내려가는 계단';
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.34), new THREE.MeshBasicMaterial({ map: E3D.roundRectTex ? E3D.roundRectTex('#5A3A1A', lab) : null, transparent: true }));
    sign.position.set(sx + 0.2, 1.9, sz + 0.6); root.add(sign);
    return { sx: sx, sz: sz, N: N, SW: SW, H: H, RUN: RUN };
  }
  function intFloorSpec(spec) {
    return (spec.floors && spec.floors[INT.floor]) ? Object.assign({}, spec, spec.floors[INT.floor]) : spec;
  }
  function floorList(id) {
    const sp = INT_SPEC[id];
    if (!sp || !sp.floors) return null;
    return Object.keys(sp.floors).map(Number).sort(function (a, b) { return a - b; });
  }
  function canFloor(dir) {
    const l = floorList(INT.id);
    if (!l) return false;
    const i = l.indexOf(INT.floor);
    return i + dir >= 0 && i + dir < l.length;
  }
  function changeFloor(dir) {
    const l = floorList(INT.id);
    if (!l) return false;
    const i = l.indexOf(INT.floor), next = l[i + dir];
    if (next == null) { toast(dir > 0 ? '더 올라갈 층이 없어요' : '더 내려갈 층이 없어요'); return false; }
    const id = INT.id;
    leaveInterior(true);
    enterInterior(id, next);
    toast('🪜 ' + (INT_SPEC[id].floors[next].name || ''));
    return true;
  }

  function enterInterior(id, floor) {
    const spec = INT_SPEC[id];
    if (!spec || !G || G.fallback) { toast('문이 잠겨 있어요'); return; }
    if (INT.open) leaveInterior(true);
    INT.open = true; INT.id = id; INT.npcs = []; INT.chars = [];
    INT.floor = spec.floors ? (floor || 1) : 0;
    try { bumpKey('room', id + ':' + INT.floor); } catch (err) { }
    INT.wantFloor = null;
    INT.outside = { x: P.pos.x, z: P.pos.z, y: P.y };
    INT.look = { yaw: LOOK.yaw, pitch: LOOK.pitch, dist: LOOK.dist };
    INT.root = new THREE.Group(); INT.root.name = 'interior';
    buildRoom(spec, id);
    G.scene.add(INT.root);
    /* 80차 — 실내에서는 하늘 조각(해·달·별·구름…)이 방 안에 걸치지 않게 숨긴다 */
    try {
      INT.skyKeep = INT.skyKeep || {};
      ['skySun', 'skyMoon', 'stars', 'galaxy', 'clouds', 'farRange'].forEach(function (n) {
        const o = G.scene.getObjectByName(n); if (!o) return;
        if (INT.skyKeep[n] === undefined) INT.skyKeep[n] = o.visible; o.visible = false;
      });
      if (G.skySun) G.skySun.position.set(0, 220, -180);
    } catch (eS) { }
    if (G.scene) { INT.bg = G.scene.background; G.scene.background = new THREE.Color(0xEDE6D6); if (G.scene.fog) G.scene.fog.color.setHex(0xEDE6D6); }
    if (worldRoot) worldRoot.visible = false;
    if (water) water.visible = false;
    if (playerObj && playerObj.parent) playerObj.parent.remove(playerObj);
    INT.root.add(playerObj);
    P.pos.x = 0; P.pos.z = 3.2; P.y = 0; P.vx = 0; P.vz = 0; P.target = null;
    playerObj.position.set(0, 0, 3.2); playerObj.rotation.y = Math.PI;
    cam.x = 0; cam.z = 3.2;
    LOOK.yaw = 0; LOOK.pitch = 0.8; LOOK.dist = vIntCamDist();
    updateCamera(0, true);
    closeView();
    toast('🏠 ' + intFloorSpec(spec).name + '에 들어왔어요');
  }
  function leaveInterior(quiet) {
    if (!INT.open) return;
    INT.open = false; INT.id = null; INT.npcs = [];
    INT.floor = 1; INT.stair = null; INT.stairs = [];
    try {
      if (INT.skyKeep) {
        Object.keys(INT.skyKeep).forEach(function (n) { const o = G.scene.getObjectByName(n); if (o) o.visible = INT.skyKeep[n]; });
        INT.skyKeep = null;
      }
    } catch (eS) { }
    if (INT.root && G) G.scene.remove(INT.root);
    INT.root = null;
    if (worldRoot) worldRoot.visible = true;
    if (water) water.visible = true;
    if (G && G.scene) { if (INT.bg) G.scene.background = INT.bg; if (G.scene.fog) G.scene.fog.color.setHex(0xcfe8ff); applyWeather(); }
    if (playerObj && playerObj.parent) playerObj.parent.remove(playerObj);
    if (worldRoot && playerObj) worldRoot.add(playerObj);
    if (INT.outside) { P.pos.x = INT.outside.x; P.pos.z = INT.outside.z; P.y = INT.outside.y; }
    P.vx = 0; P.vz = 0; P.target = null;
    if (INT.look) { LOOK.yaw = INT.look.yaw; LOOK.pitch = INT.look.pitch; LOOK.dist = INT.look.dist; }
    INT.look = null; INT.outside = null;
    cam.x = P.pos.x; cam.z = P.pos.z;
    updateCamera(0, true);
    if (!quiet) { toast('밖으로 나왔어요'); fitLater(); }
  }
  function buildRoom(spec0, id) {
    const spec = intFloorSpec(spec0);
    const root = INT.root;
    INT.stair = null;
    INT.cols = [];   /* 92차 — 바이올렛 실내 가구·NPC 충돌 상자(가구보다 먼저 초기화) */
    /* 39차 — 방 밖 여백도 방 바닥색에 맞춰 '층이 화면을 꽉 채운' 느낌 */
    let _oc = 0xE8E2D4;
    try { _oc = new THREE.Color(spec.floor || 0xE8E2D4).lerp(new THREE.Color(0xffffff), 0.10).getHex(); } catch (e) { }
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), E3D.toon(_oc));
    outer.rotation.x = -Math.PI / 2; outer.position.y = -0.22; outer.receiveShadow = true; root.add(outer);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w, 0.3, ROOM.d), E3D.toon(spec.floor));
    floor.position.y = -0.15; floor.receiveShadow = true; root.add(floor);
    const wmat = E3D.toon(spec.wall);
    const wall = function (w, h, d, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wmat); m.position.set(x, y, z); root.add(m); };
    /* 39차 — 벽을 높여 위에서 내려다봐도 벽이 화면 위쪽을 채운다(층이 꽉 차 보이게) */
    const WH = 6.4;
    wall(ROOM.w, WH, 0.2, 0, WH / 2, -ROOM.d / 2);
    wall(0.2, WH, ROOM.d, -ROOM.w / 2, WH / 2, 0);
    wall(0.2, WH, ROOM.d, ROOM.w / 2, WH / 2, 0);
    // 앞벽은 허리 높이만 (카메라가 방 안을 볼 수 있게) — 80차: 계단 통로(양옆)만큼 비우고 토막으로
    const STG = 0.78;
    const STAX = [-((ROOM.w / 2) - 2.0), (ROOM.w / 2) - 2.0];
    (function () {
      const lo = -ROOM.w / 2, hi = ROOM.w / 2;
      const holes = [[-0.8, 0.8]].concat(STAX.map(function (x) { return [x - STG, x + STG]; }));
      let cur = lo;
      holes.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (h) {
        if (h[0] > cur + 0.02) wall(h[0] - cur, 0.95, 0.2, (cur + h[0]) / 2, 0.475, ROOM.d / 2);
        cur = Math.max(cur, h[1]);
      });
      if (cur < hi - 0.02) wall(hi - cur, 0.95, 0.2, (cur + hi) / 2, 0.475, ROOM.d / 2);
    })();
    /* 80차 — 현관 문짝(닫힌 문) */
    const vDoor = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.25, 0.08), E3D.toon(0xCBA477));
    vDoor.position.set(0, 1.12, ROOM.d / 2 + 0.02); root.add(vDoor);
    const doorTop = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.10, 0.34), E3D.toon(0x8A6A4A));
    doorTop.position.set(0, 1.24, ROOM.d / 2); root.add(doorTop);
    const exit = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), new THREE.MeshBasicMaterial({ color: 0x9FD8FF, transparent: true, opacity: 0.32 }));
    exit.position.set(0, 1.2, ROOM.d / 2 - 0.12); exit.rotation.y = Math.PI; root.add(exit);
    const lamp = new THREE.PointLight(spec.light || 0xfff2d0, 1.1, 30);
    lamp.position.set(0, 3, 0.4); root.add(lamp);
    root.add(new THREE.AmbientLight(0xffffff, 0.55));
    (spec.props || []).forEach(function (p) { const a = String(p).split(':'); furn(root, a[0], +a[1] || 0, +a[2] || 0); });
    /* ══════════ 51차 — 바이올렛 건물 계단도 '오를 층이 있을 때만' + 연결부를 자연스럽게 ══════════
       · 1층만 있는 건물(층 목록이 1개)에는 계단을 아예 세우지 않는다.
       · 계단이 있는 건물은 바닥 시작 발판·옆널·난간·받침 기둥·꼭대기 층판·위층 개구부까지
         한 구조로 이어지게 만든다(허공에 뜬 계단으로 보이지 않게). */
    /* 51차 — 계단이 있는 건물은 계단 구조를 한 덩어리로 */
    const vFloors = (spec0.floors ? Object.keys(spec0.floors).map(Number).sort(function (a, b) { return a - b; }) : null);
    INT.walkRects = null; INT.stairs = []; INT.stair = null; INT.stairZone = null;
    if (vFloors && vFloors.length > 1) {
      /* ══════════ 80차 — 계단은 현관 바꿔 좌·우 바깥 계단실로 (왼=위층, 오른=아래층) ══════════ */
      const upOK = canFloor(1), dnOK = canFloor(-1);
      const want = [];
      if (upOK) want.push({ dir: 1, ax: -((ROOM.w / 2) - 2.0) });
      if (dnOK) want.push({ dir: -1, ax: (ROOM.w / 2) - 2.0 });
      if (!want.length) want.push({ dir: 1, ax: -((ROOM.w / 2) - 2.0) });
      const fmatV = E3D.toon(spec.floor);
      want.forEach(function (w) {
        buildStairPorchVio(root, w.ax, w.dir, wmat, fmatV);
        INT.stairs.push({ dir: w.dir, x: w.ax, z: ROOM.d / 2 + 0.45,
          zone: { x0: w.ax - 0.62, x1: w.ax + 0.62, z0: ROOM.d / 2 - 0.3, z1: ROOM.d / 2 + 0.55 } });
        if (!INT.walkRects) INT.walkRects = [{ x0: -ROOM.w / 2 + 0.45, x1: ROOM.w / 2 - 0.45, z0: -ROOM.d / 2 + 0.45, z1: ROOM.d / 2 - 0.3 }];
        INT.walkRects.push({ x0: w.ax - 0.62, x1: w.ax + 0.62, z0: ROOM.d / 2 - 0.35, z1: ROOM.d / 2 + 0.55 });
      });
    }
    (spec.npcs || []).forEach(function (n) {
      let o;
      if (n.kind === 'human' || n.char) {
        const hp = humanNPC(n.char || (n.female ? 'town_f' : 'town_m'));
        o = hp.group; INT.chars.push(hp.ch);
        o.rotation.y = n.rot != null ? n.rot : 0;      // +Z(들어오는 사람 쪽)를 본다
      } else {
        o = E3D.monSprite(n.id, 1.7);
      }
      o.position.set(n.x, n.kind === 'mon' ? 0.02 : 0, n.z);
      root.add(o);
      /* 92차 — 포켓몬센터 간호순은 밝고 잘 보이게(크기·조명·이름표) */
      if (n.char === 'nurse' || n.action === 'center') {
        try {
          o.scale.setScalar(1.22);
          const nl = new THREE.PointLight(0xFFF8EC, 1.0, 9); nl.position.set(n.x, 2.3, n.z + 0.8); root.add(nl);
          const tg = E3D.nameTag('💊 간호순', { bg: '#F06A8A', color: '#FFFFFF', scale: 0.0062 });
          tg.position.set(n.x, 2.28, n.z); root.add(tg);
          const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 26), new THREE.MeshBasicMaterial({ color: 0xFFC8D8, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false }));
          ring.rotation.x = -Math.PI / 2; ring.position.set(n.x, 0.04, n.z); root.add(ring);
        } catch (eNurse) { }
      }
      INT.npcs.push({ obj: o, name: n.name, lines: n.lines || [], action: n.action, x: n.x, z: n.z });
      INT.cols.push({ x: n.x, z: n.z, hw: 0.36, hd: 0.36 });
    });
  }
  const VIO_FURN_COL = {
    bed: [1.05, 0.6], table: [0.8, 0.5], bench: [1.0, 0.3], shelf: [0.9, 0.25], counter: [2.6, 0.42],
    plant: [0.3, 0.3], chair: [0.33, 0.33], sofa: [1.2, 0.48], bench2: [0.97, 0.32], plantbig: [0.38, 0.38],
    healing: [0.66, 0.42], pcterm: [0.52, 0.32], goodshelf: [0.96, 0.24], shopcounter: [2.42, 0.46],
    crate: [0.46, 0.46], bookshelf: [0.92, 0.24], readingtable: [1.22, 0.52], lampstand: [0.28, 0.28],
    pillar: [0.48, 0.48], anvil: [0.56, 0.26], labbench: [1.32, 0.48], machine: [0.62, 0.38],
    piano: [0.98, 0.5], statue: [0.44, 0.44], oven: [0.62, 0.47], telescope: [0.34, 0.34],
    bath: [1.0, 0.78], crystal: [0.46, 0.46], specimenshelf: [0.92, 0.28], desk: [0.8, 0.5],
    teacherdesk: [0.9, 0.52], throne: [0.6, 0.5], throne2: [0.6, 0.5], drum: [0.52, 0.52],
    globe: [0.38, 0.38], easel: [0.5, 0.34], pedestal2: [0.46, 0.46], trophy: [0.3, 0.3]
  };
  function furn(root, type, x, z) {
    const add = function (m, y) { m.position.y = y; m.position.x = x; m.position.z = z; root.add(m); return m; };
    const box = function (w, h, d, c) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), E3D.toon(c)); };
    const glass = function (op) { return new THREE.MeshBasicMaterial({ color: 0xDCEEF8, transparent: true, opacity: op || 0.25, depthWrite: false }); };
    try { const _vc = VIO_FURN_COL[type]; if (_vc) INT.cols.push({ x: x, z: z, hw: _vc[0], hd: _vc[1] }); } catch (eVC) { }
    if (type === 'rug') { add(new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.04, 26), E3D.toon(0xC8DCF0)), 0.02); return; }
    if (type === 'bed') { add(E3D.box(2.1, 0.3, 1.2, 0x8A6A4A), 0.15); add(E3D.box(1.9, 0.22, 1.0, 0xF4F0FF), 0.4); add(E3D.box(0.7, 0.16, 0.7, 0xFFFFFF), 0.56); return; }
    if (type === 'table') { add(E3D.box(1.6, 0.1, 1.0, 0xC8A06A), 0.78); return; }
    if (type === 'bench') { add(E3D.box(2.0, 0.12, 0.6, 0xC8A06A), 0.46); add(E3D.box(2.0, 0.4, 0.1, 0xC8A06A), 0.7); return; }
    if (type === 'shelf') { add(E3D.box(1.8, 2.2, 0.5, 0xA8865A), 1.1); [0.6, 1.2, 1.8].forEach(function (y) { add(E3D.box(1.6, 0.06, 0.42, 0xF4EAD2), y); }); return; }
    if (type === 'counter') { add(E3D.box(5.0, 1.05, 0.8, 0xB48A5A), 0.52); add(E3D.box(5.2, 0.08, 0.9, 0xF2E6CC), 1.06); return; }
    if (type === 'plant') { add(E3D.box(0.4, 0.4, 0.4, 0xB87A50), 0.2); add(new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.9, 8), E3D.toon(0x4F9A48)), 0.9); return; }
    if (type === 'board') { add(E3D.box(2.6, 1.3, 0.08, 0xEFE0BE), 1.8); return; }
    if (type === 'tv') { add(E3D.box(1.5, 0.2, 0.5, 0x6A5A4A), 0.6); add(E3D.box(1.2, 0.75, 0.08, 0x2B2B33), 1.1); return; }
    if (type === 'chair') { add(E3D.box(0.62, 0.08, 0.62, 0xC8A06A), 0.46); add(E3D.box(0.62, 0.55, 0.08, 0xC8A06A), 0.76); return; }
    if (type === 'ceilight') {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.75, 6), E3D.toon(0x6A6A72)); wire.position.set(x, 3.05, z); root.add(wire);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.34, 16, 1, true), E3D.toon(0xFFF0C8)); shade.position.set(x, 2.68, z); root.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFF6D8 })); bulb.position.set(x, 2.55, z); root.add(bulb);
      const pl = new THREE.PointLight(0xFFE9B0, 0.5, 12); pl.position.set(x, 2.4, z); root.add(pl);
      return;
    }
    if (type === 'sofa') {
      add(box(2.4, 0.4, 0.9, 0x8FB8D8), 0.3); add(box(2.4, 0.5, 0.22, 0x7AA8C8), 0.7);
      add(box(0.24, 0.55, 0.9, 0x7AA8C8), 0.45).position.x = x - 1.1; add(box(0.24, 0.55, 0.9, 0x7AA8C8), 0.45).position.x = x + 1.1;
      return;
    }
    if (type === 'bench2') {
      add(box(1.9, 0.14, 0.62, 0xC89A62), 0.46); add(box(1.7, 0.1, 0.5, 0xF2C8A0), 0.55);
      add(box(1.9, 0.5, 0.1, 0xC89A62), 0.86); add(box(1.5, 0.3, 0.06, 0xF2C8A0), 0.9);
      return;
    }
    if (type === 'plantbig') {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.5, 12), E3D.toon(0xB87A50)); pot.position.set(x, 0.25, z); root.add(pot);
      [[0, 0.9, 0.46, 0x4F9A48], [-0.24, 0.78, 0.34, 0x5FB058], [0.26, 0.8, 0.32, 0x449040]].forEach(function (o) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(o[2], 0.9, 9), E3D.toon(o[3])); c.position.set(x + o[0], o[1], z); root.add(c);
      });
      return;
    }
    /* ── 건물별 소품 ── */
    if (type === 'healing') {
      const base = box(1.3, 0.16, 0.8, 0xE8EEF6); base.position.set(x, 1.14, z); root.add(base);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.34, 18), E3D.toon(0xF6FAFF)); drum.position.set(x, 1.4, z); root.add(drum);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 18), new THREE.MeshBasicMaterial({ color: 0x9FE8D0 })); top.position.set(x, 1.59, z); root.add(top);
      for (let i = 0; i < 4; i++) {
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: [0xFF6A6A, 0x6AD8FF, 0x9FFF9F, 0xFFE86A][i] }));
        l.position.set(x - 0.36 + i * 0.24, 1.24, z + 0.42); root.add(l);
      }
      const sign = box(0.9, 0.24, 0.05, 0xE86A8A); sign.position.set(x, 1.86, z - 0.3); root.add(sign);
      return;
    }
    if (type === 'pcterm') {
      add(box(1.0, 0.9, 0.6, 0xA88A6A), 0.45);
      add(box(0.64, 0.44, 0.08, 0x3A3A46), 1.18);
      add(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.02), new THREE.MeshBasicMaterial({ color: 0x8FD8E8 })), 1.18);
      return;
    }
    if (type === 'poster' || type === 'poster2') {
      const c1 = type === 'poster' ? 0xFFB0C8 : 0x9FD8F0;
      add(box(1.0, 1.3, 0.06, 0xFFFFFF), 1.9); add(box(0.84, 1.14, 0.04, c1), 1.9);
      add(box(0.5, 0.16, 0.03, 0xFFFFFF), 2.2); add(box(0.6, 0.1, 0.03, 0xFFFFFF), 1.7);
      return;
    }
    if (type === 'goodshelf') {
      add(box(1.9, 2.3, 0.42, 0xB98A5A), 1.15); add(box(1.72, 2.0, 0.26, 0xF6E7C8), 1.2);
      [0.55, 1.15, 1.75].forEach(function (y, row) {
        add(box(1.86, 0.06, 0.46, 0xC89A62), y);
        for (let i = 0; i < 4; i++) {
          const c = [0xE4573D, 0x3B8AD4, 0xE8C84A, 0x6BBF6B, 0xE88AB8, 0x8A7AC8][(row * 4 + i) % 6];
          const b2 = box(0.26, 0.28, 0.26, c); b2.position.set(x - 0.66 + i * 0.44, y + 0.17, z + 0.16); root.add(b2);
        }
      });
      return;
    }
    if (type === 'shopcounter') {
      add(box(4.8, 0.95, 0.88, 0xA87A4A), 0.47); add(box(5.0, 0.1, 1.0, 0xF6EEDC), 0.99);
      const reg = box(0.52, 0.36, 0.42, 0x5E6A7A); reg.position.set(x + 1.2, 1.24, z); root.add(reg);
      const scr = box(0.24, 0.16, 0.02, 0x9FE8C8); scr.position.set(x + 1.2, 1.32, z + 0.22); root.add(scr);
      [[-1.8, 0xE4573D], [-1.3, 0x3B8AD4], [1.8, 0x6BBF6B]].forEach(function (o) { const b3 = box(0.28, 0.24, 0.28, o[1]); b3.position.set(x + o[0], 1.16, z); root.add(b3); });
      return;
    }
    if (type === 'crate') {
      add(box(0.86, 0.7, 0.86, 0xB0824C), 0.35); add(box(0.92, 0.07, 0.92, 0xCFA06A), 0.71);
      add(box(0.88, 0.1, 0.1, 0x8A6236), 0.5); add(box(0.1, 0.1, 0.88, 0x8A6236), 0.5);
      return;
    }
    if (type.indexOf('ring') === 0) {
      const col = type === 'ring_rock' ? 0xB8A890 : type === 'ring_ice' ? 0x9FD8EC : 0x8FD07A;
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.05, 36), E3D.toon(col)); ring.position.set(x, 0.03, z); root.add(ring);
      const in1 = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.06, 36), E3D.toon(0xF8F4E4)); in1.position.set(x, 0.05, z); root.add(in1);
      const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.07, 24), E3D.toon(col)); mid.position.set(x, 0.06, z); root.add(mid);
      const emblem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), new THREE.MeshBasicMaterial({ color: 0xFFFFFF })); emblem.position.set(x, 0.16, z); root.add(emblem);
      return;
    }
    if (type.indexOf('banner') === 0) {
      const col = { banner_green: 0x4FA85A, banner_rock: 0x8A7A66, banner_ice: 0x6FB8DC, banner_fire: 0xD8503C, banner_dark: 0x6A4A9A, banner_red: 0xB02440 }[type] || 0xC8A02E;
      add(box(0.06, 0.06, 0.5, 0x8A6A4A), 0); // (자리표시)
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 8), E3D.toon(0xC8A02E)); rod.rotation.z = Math.PI / 2; rod.position.set(x, 2.7, z + 0.12); root.add(rod);
      const cloth = box(0.9, 1.7, 0.05, col); cloth.position.set(x, 1.85, z + 0.12); root.add(cloth);
      const mark = box(0.4, 0.4, 0.02, 0xFFF6E2); mark.position.set(x, 1.95, z + 0.16); root.add(mark);
      return;
    }
    if (type === 'pillar') {
      const base = box(0.8, 0.2, 0.8, 0xD8D0C0); base.position.set(x, 0.1, z); root.add(base);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 2.8, 14), E3D.toon(0xE4DCCC)); col.position.set(x, 1.55, z); root.add(col);
      const cap = box(0.8, 0.2, 0.8, 0xD8D0C0); cap.position.set(x, 3.0, z); root.add(cap);
      return;
    }
    if (type === 'trophy') {
      add(box(1.0, 0.9, 0.6, 0x8A6A4A), 0.45);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.12, 14), E3D.toon(0xF2D44F)), 0.96);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 10), E3D.toon(0xE8C84A)), 1.16);
      add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), E3D.toon(0xF2D44F)), 1.36);
      return;
    }
    if (type === 'trophycase') {
      add(box(1.6, 1.6, 0.6, 0x8A6A4A), 0.8);
      const g = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 0.5), glass(0.2)); g.position.set(x, 1.25, z); root.add(g);
      [0.7, 1.15, 1.6].forEach(function (y, i) { const t = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), E3D.toon([0xF2D44F, 0xCFD6DE, 0xE8A05C][i])); t.position.set(x - 0.4 + i * 0.4, y, z); root.add(t); });
      return;
    }
    if (type === 'throne' || type === 'throne2') {
      const big = type === 'throne';
      const w = big ? 1.6 : 1.2;
      add(box(w, 0.4, 1.0, 0x6A2A3A), 0.35);
      add(box(w, big ? 2.0 : 1.4, 0.22, 0x8A2A44), big ? 1.4 : 1.05);
      add(box(w * 0.5, 0.3, 0.9, 0xC83A5A), 0.62);
      const gold = box(w + 0.1, 0.08, 1.02, 0xF2D44F); gold.position.set(x, 0.58, z); root.add(gold);
      return;
    }
    if (type === 'carpet') {
      add(box(2.0, 0.03, 7.4, 0x8A1E30), 0.02);
      add(box(1.6, 0.04, 7.2, 0xA82A42), 0.03);
      add(box(0.34, 0.05, 7.3, 0xD8A24A), 0.04);
      return;
    }
    if (type === 'chandelier') {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), E3D.toon(0xC8A02E)); chain.position.set(x, 3.2, z); root.add(chain);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.05, 8, 20), E3D.toon(0xE8C84A)); ring.rotation.x = Math.PI / 2; ring.position.set(x, 2.9, z); root.add(ring);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 8), E3D.toon(0xFFF6E2));
        c.position.set(x + Math.cos(a) * 0.58, 3.02, z + Math.sin(a) * 0.58); root.add(c);
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0xFFE8A0 }));
        f.position.set(x + Math.cos(a) * 0.58, 3.16, z + Math.sin(a) * 0.58); root.add(f);
      }
      const pl = new THREE.PointLight(0xFFE0A0, 0.8, 16); pl.position.set(x, 2.8, z); root.add(pl);
      return;
    }
    if (type === 'torch') {
      add(box(0.18, 1.5, 0.18, 0x5A4A3A), 0.75);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 10), new THREE.MeshBasicMaterial({ color: 0xFFA83C }));
      flame.position.set(x, 1.75, z); root.add(flame);
      const pl = new THREE.PointLight(0xFFB060, 0.45, 8); pl.position.set(x, 1.8, z); root.add(pl);
      return;
    }
    if (type === 'pedestal2') {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 0.9, 16), E3D.toon(0xE8E0D0)); p.position.set(x, 0.45, z); root.add(p);
      const it = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), E3D.toon(0xF2C43C)); it.position.set(x, 1.15, z); root.add(it);
      return;
    }
    if (type === 'desk') {
      add(box(1.4, 0.08, 0.72, 0xD8B070), 0.72);
      [[-0.6, -0.28], [0.6, -0.28], [-0.6, 0.28], [0.6, 0.28]].forEach(function (o) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.7, 0.07), E3D.toon(0xA07A4A)); l.position.set(x + o[0], 0.35, z + o[1]); root.add(l); });
      add(box(0.36, 0.05, 0.26, 0xFFFFFF), 0.79);
      add(box(0.16, 0.02, 0.16, 0xF2C43C), 0.8);
      return;
    }
    if (type === 'teacherdesk') {
      add(box(2.0, 0.1, 0.9, 0xC89A62), 0.82);
      add(box(1.9, 0.7, 0.8, 0xB0824C), 0.4);
      add(box(0.4, 0.06, 0.3, 0xFFFFFF), 0.9);
      add(box(0.2, 0.18, 0.16, 0x5A6A7A), 1.0);
      return;
    }
    if (type === 'chalkboard') {
      add(box(3.6, 1.7, 0.08, 0x6A4A32), 1.95);
      add(box(3.4, 1.5, 0.05, 0x2F4A38), 1.95).position.z = z + 0.07;
      [[3.0, 2.3], [2.4, 2.08], [1.7, 1.86], [0.9, 1.64]].forEach(function (o) {
        const l = box(o[0], 0.04, 0.02, 0xEDEDE0); l.position.set(x, o[1], z + 0.1); root.add(l);
      });
      add(box(3.4, 0.1, 0.16, 0xC8A05A), 1.08).position.z = z + 0.06;
      return;
    }
    if (type === 'bookshelf') {
      add(box(1.8, 2.3, 0.42, 0x9A6A3E), 1.15); add(box(1.66, 2.1, 0.3, 0xE8D8B8), 1.15);
      [0.6, 1.1, 1.6, 2.05].forEach(function (y, row) {
        add(box(1.7, 0.05, 0.36, 0xC8A05A), y);
        for (let i = 0; i < 5; i++) {
          const c = [0xE4573D, 0x3B8AD4, 0x6BBF6B, 0xE8C84A, 0x8A7AC8, 0xE88AB8][(row * 5 + i) % 6];
          const bk = box(0.13, 0.34, 0.24, c); bk.position.set(x - 0.58 + i * 0.28, y + 0.2, z); root.add(bk);
        }
      });
      return;
    }
    if (type === 'globe') {
      add(box(0.7, 0.6, 0.7, 0x8A6A4A), 0.3);
      const arm = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 6, 16, Math.PI), E3D.toon(0xC8A02E)); arm.position.set(x, 0.86, z); root.add(arm);
      const gb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), E3D.toon(0x6FB8DC)); gb.position.set(x, 0.86, z); root.add(gb);
      return;
    }
    if (type === 'readingtable') {
      add(box(2.4, 0.1, 1.0, 0xC89A62), 0.76);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.72, 10), E3D.toon(0x8A6A4A)), 0.36);
      add(box(0.4, 0.24, 0.3, 0xE4573D), 0.9);
      add(box(0.36, 0.22, 0.26, 0x3B8AD4), 0.88);
      return;
    }
    if (type === 'lampstand') {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.28, 0.1, 12), E3D.toon(0x8A6A4A)), 0.05);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.5, 8), E3D.toon(0x8A8A96)), 0.8);
      add(new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.34, 14, 1, true), E3D.toon(0xFFF0C8)), 1.7);
      const pl = new THREE.PointLight(0xFFE9B0, 0.35, 7); pl.position.set(x, 1.6, z); root.add(pl);
      return;
    }
    if (type === 'drum') {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.7, 16), E3D.toon(0xC8503C)), 0.35);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.06, 16), E3D.toon(0xE8E0D0)), 0.72);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.06, 16), E3D.toon(0xE8E0D0)), 0.04);
      return;
    }
    if (type === 'neon') {
      add(box(2.6, 0.9, 0.1, 0x2A2230), 2.1);
      const n1 = box(1.9, 0.16, 0.05, 0xE85AB0); n1.position.set(x, 2.2, z + 0.07); root.add(n1);
      const n2 = box(1.3, 0.12, 0.05, 0x6AE8FF); n2.position.set(x, 1.95, z + 0.07); root.add(n2);
      const pl = new THREE.PointLight(0xE85AB0, 0.5, 9); pl.position.set(x, 2.0, z + 0.6); root.add(pl);
      return;
    }
    if (type === 'labbench') {
      add(box(2.6, 0.12, 0.9, 0xD8DEE4), 0.85);
      add(box(2.5, 0.8, 0.8, 0xB8C0C8), 0.42);
      [[-0.7, 0xF2D44F], [-0.2, 0x6AE8FF], [0.6, 0x9FFF9F]].forEach(function (o) {
        const f = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.3, 10), E3D.toon(0xF6FAFF)); f.position.set(x + o[0], 1.06, z); root.add(f);
        const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.14, 10), E3D.toon(o[1])); liq.position.set(x + o[0], 1.0, z); root.add(liq);
      });
      return;
    }
    if (type === 'machine') {
      add(box(1.2, 1.7, 0.7, 0xCFD8E4), 0.85);
      add(box(0.7, 0.5, 0.06, 0x3A3A46), 1.5).position.z = z + 0.38;
      add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.02), new THREE.MeshBasicMaterial({ color: 0x6AE8FF })), 1.5).position.z = z + 0.4;
      for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: 0xE85A5A })); l.position.set(x - 0.3 + i * 0.3, 1.1, z + 0.37); root.add(l); }
      return;
    }
    if (type === 'piano') {
      add(box(1.9, 0.5, 0.9, 0x2A2A33), 0.9);
      add(box(1.8, 0.1, 0.42, 0xF6F4EE), 1.16).position.z = z + 0.16;
      for (let i = 0; i < 12; i++) { const k = box(0.12, 0.04, 0.3, i % 3 === 1 ? 0x1A1A1E : 0xFFFFFF); k.position.set(x - 0.78 + i * 0.14, 1.22, z + 0.18); root.add(k); }
      add(box(1.4, 0.1, 0.4, 0x8A6A4A), 0.52).position.z = z + 0.7;
      return;
    }
    if (type === 'easel') {
      add(box(0.9, 1.1, 0.06, 0xE8DCC0), 1.35);
      add(box(0.8, 1.0, 0.03, 0xF6FBFF), 1.35).position.z = z + 0.05;
      [[-0.35, -0.3], [0.35, -0.3], [0, 0.2]].forEach(function (o) { const l = box(0.08, 1.4, 0.08, 0x9A7A4A); l.position.set(x + o[0] * 1.2, 0.7, z + o[1]); root.add(l); });
      return;
    }
    if (type === 'statue') {
      add(box(0.8, 0.8, 0.8, 0xD8D4C8), 0.4);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.5, 10), E3D.toon(0xE8E4D8)); st.position.set(x, 1.55, z); root.add(st);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), E3D.toon(0xF2EEE2)); head.position.set(x, 2.45, z); root.add(head);
      return;
    }
    if (type === 'anvil') {
      add(box(0.4, 0.5, 0.4, 0x6A5A4A), 0.25);
      add(box(1.1, 0.22, 0.42, 0x5A5E66), 0.62);
      add(box(0.5, 0.16, 0.3, 0x6A6E76), 0.8);
      return;
    }
    if (type === 'oven') {
      add(box(1.2, 1.3, 0.9, 0xB8A88F), 0.65);
      add(box(0.8, 0.6, 0.12, 0x4A3A2A), 1.0).position.z = z + 0.46;
      add(box(0.86, 0.08, 0.14, 0xE8C860), 1.34).position.z = z + 0.46;
      return;
    }
    if (type === 'mat') {
      add(box(3.2, 0.04, 3.2, 0xE8D8B8), 0.02);
      add(box(2.8, 0.05, 2.8, 0xD8C49A), 0.03);
      return;
    }
    if (type === 'telescope') {
      add(box(0.6, 0.9, 0.6, 0x5A5E66), 0.45);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.5, 14), E3D.toon(0x3A4A6A)); tube.position.set(x, 1.35, z); tube.rotation.z = 0.5; root.add(tube);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 14), new THREE.MeshBasicMaterial({ color: 0x9FD8F0 })); lens.position.set(x + 0.68, 1.7, z); lens.rotation.z = 0.5; root.add(lens);
      return;
    }
    if (type === 'bath') {
      const tub = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.85, 0.7, 20), E3D.toon(0xF2F6FA)); tub.position.set(x, 0.35, z); tub.scale.z = 0.75; root.add(tub);
      const wat = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 20), new THREE.MeshPhongMaterial({ color: 0x8FD8F0, transparent: true, opacity: 0.75 })); wat.position.set(x, 0.62, z); wat.scale.z = 0.75; root.add(wat);
      return;
    }
    if (type === 'crystal') {
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshBasicMaterial({ color: 0x9FD8FF })); c.position.set(x, 0.9, z); c.scale.y = 1.8; root.add(c);
      const pl = new THREE.PointLight(0x8FD0FF, 0.5, 10); pl.position.set(x, 1.4, z); root.add(pl);
      return;
    }
    if (type === 'shopcounter') {
      add(box(3.0, 1.05, 0.8, 0xB48A5A), 0.52);
      add(box(3.2, 0.08, 0.9, 0xF2E6CC), 1.06);
      return;
    }
    if (type === 'goodshelf') {
      add(box(1.8, 1.9, 0.6, 0xC8B090), 0.95);
      [0.5, 1.0, 1.5].forEach(function (y, row) {
        add(box(1.7, 0.06, 0.55, 0xF2EAD8), y);
        for (let i = 0; i < 3; i++) {
          const it = box(0.28, 0.3, 0.28, [0xE4573D, 0x5AA9F2, 0xF2C94C, 0x7AC88A, 0xA88AF2][(row + i) % 5]);
          it.position.set(x - 0.5 + i * 0.5, y + 0.18, z); root.add(it);
        }
      });
      return;
    }
    if (type === 'crate') {
      add(box(0.8, 0.7, 0.8, 0xA8865A), 0.35);
      add(box(0.84, 0.08, 0.84, 0xC8A06A), 0.7);
      return;
    }
    if (type === 'specimenshelf') {
      add(box(1.8, 2.2, 0.5, 0xA8B0B8), 1.1);
      [0.6, 1.2, 1.8].forEach(function (y, row) {
        add(box(1.68, 0.05, 0.44, 0xE8EEF4), y);
        for (let i = 0; i < 3; i++) {
          const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 12), glass(0.5)); jar.position.set(x - 0.5 + i * 0.5, y + 0.2, z); root.add(jar);
          const inside = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), E3D.toon([0x8FD8A0, 0xE88AB8, 0x9FD8F0][(row + i) % 3])); inside.position.set(x - 0.5 + i * 0.5, y + 0.18, z); root.add(inside);
        }
      });
      return;
    }
  }

  function inRoomV(nx, nz) {
    /* 77차 — 확장 방도 걸을 수 있다(실제 이동 판정 inRoom 과 같은 범위) */
    let ok = false;
    if (INT.walkRects && INT.walkRects.length) {
      for (let i = 0; i < INT.walkRects.length; i++) {
        const r = INT.walkRects[i];
        if (nx > r.x0 && nx < r.x1 && nz > r.z0 && nz < r.z1) { ok = true; break; }
      }
    } else ok = nx > -ROOM.w / 2 + 0.45 && nx < ROOM.w / 2 - 0.45 && nz > -ROOM.d / 2 + 0.45 && nz < ROOM.d / 2 - 0.3;
    if (!ok) return false;
    /* 92차 — 실내 가구·NPC·포켓몬도 몸으로 통과하지 못한다 */
    const cols = INT.cols || [];
    const R = 0.30;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (nx > c.x - c.hw - R && nx < c.x + c.hw + R && nz > c.z - c.hd - R && nz < c.z + c.hd + R) {
        /* 이미 겹쳐 있으면(발밑에 놓인 경우 등) 빠져나올 수 있게 허용 */
        const px = P.pos.x, pz = P.pos.z;
        const wasIn = px > c.x - c.hw - R && px < c.x + c.hw + R && pz > c.z - c.hd - R && pz < c.z + c.hd + R;
        if (!wasIn) return false;
      }
    }
    return true;
  }
  function interiorAction() {
    let best = null, bd = 2.0;
    INT.npcs.forEach(function (n) {
      const d = Math.hypot(P.pos.x - n.x, P.pos.z - n.z);
      if (d < bd) { bd = d; best = n; }
    });
    if (best) return { label: best.name + '와 대화', run: function () { talkInterior(best); } };
    /* 80차 — 현관 좌·우 바깥 계단실(왼=위층, 오른=아래층) */
    const stV = (INT.stairs || []).filter(function (s) { return Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < 1.75; })[0];
    if (stV) {
      const go = function (d) { closeDialog(); if (canFloor(d)) changeFloor(d); else toast('그 층으로는 갈 수 없어요'); };
      return { label: stV.dir > 0 ? '⬆️ 위층 계단' : '⬇️ 아래층 계단', run: function () {
        const n2 = INT_SPEC[INT.id].floors[INT.floor] || {};
        const acts = [{ label: stV.dir > 0 ? '⬆️ 위층으로 올라가기' : '⬇️ 아래층으로 내려가기', run: function () { go(stV.dir); } }];
        acts.push({ label: '닫기', run: closeDialog });
        showDialog('🪜 계단', (n2.name || '') + '<br>어디로 갈까요?', acts);
      } };
    }
    /* 계단 — 가까이 가서 행동 버튼을 누르면 층을 오르내린다 */
    if (INT.stair && Math.hypot(P.pos.x - INT.stair.x, P.pos.z - INT.stair.z) < 2.6) {
      return { label: '🪜 계단 오르내리기', run: function () {
        const acts = [];
        if (canFloor(1)) acts.push({ label: '⬆️ 위층으로', run: function () { closeDialog(); changeFloor(1); } });
        if (canFloor(-1)) acts.push({ label: '⬇️ 아래층으로', run: function () { closeDialog(); changeFloor(-1); } });
        acts.push({ label: '닫기', run: closeDialog });
        showDialog('🪜 계단', (INT_SPEC[INT.id].floors[INT.floor].name || '') + '<br>어디로 갈까요?', acts);
      } };
    }
    if (P.pos.z > ROOM.d / 2 - 1.4) return { label: '나가기', run: function () { leaveInterior(); } };
    return { label: '둘러보기', run: function () { toast('방 안을 둘러보았어요'); } };
  }
  function talkInterior(n) {
    const a = n.action;
    bump('talks');
    noteMet(n.name);                       // 1장 미션 — 교장·담임·학생과 인사
    if (a === 'center') { healParty(); return; }
    if (a === 'mart') return martPanel();
    if (a === 'academy') return academyPanel();
    if (a === 'home') return homePanel();
    if (a === 'lab') return labPanel();
    if (/^gym\d$/.test(a || '')) return gymPanel(parseInt(a.slice(3), 10));
    if (/^star\d$/.test(a || '')) return starPanel(parseInt(a.slice(4), 10));
    if (/^elite\d$/.test(a || '')) return elitePanel(parseInt(a.slice(5), 10));
    /* 26차 — 체육관 관장이 아닌 실내 NPC도 배틀과 부탁을 준다 */
    const deckN = Math.max(1, Math.min(5, (PS.party || []).length || 1));
    const mon = pickAuxMon(n.name);
    showDialog(n.name, (n.lines || []).join('<br>') || '반가워요!', [
      { label: '⚔️ 배틀 (' + deckN + '대' + deckN + ')', run: function () {
        closeDialog();
        const mons = ['oddish', 'geodude', 'eevee', 'pawmi', 'psyduck', 'growlithe'];
        const team = [];
        for (let i = 0; i < deckN; i++) team.push({ id: mons[(Math.abs(hstr(n.name)) + i) % mons.length], lv: Math.max(5, ((PS.mon || {}).lv || 5) + i) });
        startBattle({ id: team[0].id, lv: team[0].lv, team: team, name: (PBY(team[0].id) || {}).name,
          trainer: { name: n.name, onWin: function () { bump('trainer'); PS.coins += 200; gainExp(12); save(); toast('🏆 ' + n.name + '을(를) 이겼어요! +200코인'); } } });
      } },
      { label: '📋 부탁 받기', run: function () {
        const qid = pickAuxQuest(n.name);
        const q = (SUBS || []).find(function (x) { return x.id === qid; });
        if (!q) { closeDialog(); return; }
        if ((subDaySt() || {}).done[q.id]) { closeDialog(); toast('이미 들어준 부탁이에요'); return; }
        if (subClaim(q)) { gainExp(15); save(); closeDialog(); updateHUD(); toast('📋 ' + n.name + '의 부탁을 들어줬어요!'); }
        else { closeDialog(); updateHUD(); }
      } },
      { label: '닫기', run: closeDialog }]);
  }
  function healParty() {
    bump('heal');
    if (PS.mon) { PS.mon.hp = PS.mon.maxHp; }
    (PS.party || []).forEach(function (m) { m.hp = m.maxHp; });
    save(); updateHUD();
    showDialog('간호사', '포켓몬이 모두 회복되었어요!<br>또 필요하면 언제든 오세요.', [{ label: '고마워요!', run: closeDialog }]);
    toast('💗 포켓몬이 회복되었어요');
  }

  function enterBuilding(b) {
    try { bumpKey('bld', b.id); } catch (err) { }
    if (INT_SPEC[b.kind]) return enterInterior(b.kind);   // 건물 안으로 들어간다
    if (b.kind === 'center') return centerPanel();
    if (b.kind === 'mart') return martPanel();
    if (/^gym\d$/.test(b.kind || '')) return gymPanel(parseInt(b.kind.slice(3), 10));
    if (/^star\d$/.test(b.kind || '')) return starPanel(parseInt(b.kind.slice(4), 10));
    if (b.kind === 'elite') return elitePanel(0);
    if (b.kind === 'academy') return academyPanel();
    if (b.kind === 'home') return homePanel();
    if (b.kind === 'lab') return labPanel();
    if (b.kind === 'cafe') {
      return showDialog(b.name, '따뜻한 음료 냄새가 퍼져요. 한 모금 마시면 기운이 나요.',
        [{ label: '☕ 음료 마시기 (회복)', run: function () { closeDialog(); healParty(); } },
        { label: '닫기', run: closeDialog }]);
    }
    if (b.kind === 'shelter') {
      return showDialog(b.name, '쉬어 갈 수 있는 자리예요. 잠깐 앉으면 포켓몬이 회복돼요.',
        [{ label: '🛖 쉬어 가기', run: function () { closeDialog(); healParty(); } },
        { label: '닫기', run: closeDialog }]);
    }
    if (b.kind === 'tower') {
      return showDialog(b.name, '탑 위로 올라가면 팔데아 전경이 한눈에 보여요.',
        [{ label: '올라가 보기', run: function () { closeDialog(); toast('🗼 탑 위에서 팔데아를 내려다봤어요!'); } },
        { label: '닫기', run: closeDialog }]);
    }
    if (b.kind === 'lighthouse') {
      return showDialog(b.name, '등대지기가 바다를 살피고 있어요. "저 멀리 외곽섬이 보이지?"',
        [{ label: '닫기', run: closeDialog }]);
    }
    if (b.kind === 'house') {
      return showDialog(b.name, '누군가 살고 있는 집이에요. "반가워요! 동네 사람들이 참 친절해요."',
        [{ label: '닫기', run: closeDialog }]);
    }
    showDialog(b.name, '문이 잠겨 있어요.', [{ label: '닫기', run: closeDialog }]);
  }

  /* ── 스토리 ── */
  /* 27차 — 메인 미션을 30단계 → 90단계로 3배 확장.
     입학 → 팔데아 12지역·건물 탐방 → 체육관 배지 8개 → 스타단 5군단 →
     비전스파이스·전설 → 사천왕·챔피언 → 에어리어 제로·미라이돈 → 엔딩까지
     스토리 전용 목표로만 채운다(서브 미션과 목표가 겹치지 않게).
     완료된 단계는 목록에서 사라지고, 화면에는 늘 '지금 + 앞으로 4개'만 보인다. */
  function dexN() { return Object.keys(PS.caught || {}).length; }
  function legendN() { try { return (PS.story && PS.story.legend) | 0; } catch (e) { return 0; } }
  /* 3단계-B — 8장 스토리 뼈대 「리코·로드의 아카데미 모험과 팔데아 3루트」 */
  const MAIN_CH_NAME = {
    1: '1장 · 오렌지 아카데미 입학', 2: '2장 · 초원·숲의 체육관 1·2', 3: '3장 · 해변·호수의 체육관 3·4',
    4: '4장 · 보물상자와 각성', 5: '5장 · 협곡·사막의 체육관 5·6', 6: '6장 · 설산과 최후의 군단',
    7: '7장 · 아카데미 챔피언전', 8: '8장 · 에리어 제로와 전설 결전'
  };
  /* 메인 미션 목표 판정 — 조건 한 가지를 뜻하는 작은 사전(c)으로 정의한다 */
  function mainCond(c) {
    if (!PS || !c) return false;
    const s = PS.story || {}, m = PS.met || {}, st = ST();
    if (c.met) return !!m[c.met];
    if (c.room) return (st.room[c.room] || 0) >= 1;
    if (c.bld) return (st.bld[c.bld] || 0) >= 1;
    if (c.zone) return (st.zone[c.zone] || 0) >= 1;
    if (c.catchZone) return (st.catchZone[c.catchZone] || 0) >= (c.n || 1);
    if (c.badge != null) return (PS.badges || 0) >= c.badge;
    if (c.elite != null) return (PS.elite || 0) >= c.elite;
    if (c.stars != null) return (PS.stars || 0) >= c.stars;
    if (c.star != null) return (s.star || 0) >= c.star;
    if (c.legend != null) return (s.legend || 0) >= c.legend;
    if (c.champ) return !!s.champ;
    if (c.final) return !!s.final;
    if (c.flag) return !!s[c.flag];
    if (c.dex != null) return dexN() >= c.dex;
    if (c.lv != null) return ((PS.mon || {}).lv || 1) >= c.lv;
    if (c.steps != null) return (PS.steps || 0) >= c.steps;
    if (c.ride) return !!(PS.ride && PS.ride[c.ride]);
    if (c.rideDist != null) return (((PS.ride || {}).dist) || 0) >= c.rideDist;
    /* 3단계-B — 8장 스토리: 장 관문(학습 문제 3개)·여러 조건 묶음·보물상자·각성·레이드·칭호/트로피 */
    if (c.all) return c.all.every(function (x) { return mainCond(x); });
    if (c.gate != null) return !!s['chGate' + c.gate];
    if (c.picnic != null) return (st.picnic || 0) >= c.picnic;
    if (c.evolve != null) return (st.evolve || 0) >= c.evolve;
    if (c.awake != null) return (PS.awakeN || 0) >= c.awake;
    if (c.chests != null) return Object.keys(PS.chests || {}).filter(function (k) { return PS.chests[k]; }).length >= c.chests;
    if (c.raid != null) return ((PS.raid || {}).shield || 0) >= c.raid;
    if (c.trophy != null) { try { var f = window.FUN81 && FUN81.state(); return !!f && (((f.titles || []).length + (f.trophies || []).length) >= c.trophy); } catch (eT) { return false; } }
    if (c.end) return true;
    return false;
  }
  /* 3단계-B — 스토리 조건 안에 묶인 '장 관문(gate)'을 찾아낸다: {gate:n} 또는 {all:[..., {gate:n}]} */
  function storyGateOf(c) {
    if (!c || typeof c !== 'object') return 0;
    if (c.gate != null) return c.gate | 0;
    if (Array.isArray(c.all)) { for (var i = 0; i < c.all.length; i++) { var g = storyGateOf(c.all[i]); if (g) return g; } }
    return 0;
  }
  /* 관문을 빼고 나머지 목표가 모두 채워졌는지 */
  function storyCondNoGate(c) {
    if (!c || typeof c !== 'object') return true;
    if (c.gate != null) return true;
    if (Array.isArray(c.all)) return c.all.every(storyCondNoGate);
    return mainCond(c);
  }
  const STORY = (function () {
    const L = [];
    function P(ch, npc, title, desc, c) {
      const st = { id: 'm' + (L.length + 1), ch: ch, npc: npc, title: title, desc: desc, c: c };
      st.done = function () { return mainCond(c); };
      L.push(st);
    }
    /* 1장 — 오렌지 아카데미 입학 · 파트너 선택 · 피크닉/테라스탈 첫 체험 (1~10) */
    P(1, 'nemo', '아카데미 입학', '클라벨 교장 선생님께 인사를 해요.', { met: '클라벨 교장' });
    P(1, 'nemo', '담임 선생님 인사', '지니어 선생님께 인사를 해요.', { met: '지니어 선생님' });
    P(1, 'nemo', '1층 강의실', '아카데미 1층 강의실에 들어가요.', { room: 'academy:1' });
    P(1, 'nemo', '학생회장 네모', '1층에서 학생 네모를 만나요.', { met: '학생 네모' });
    P(1, 'nemo', '2층 도서관', '아카데미 2층 도서관을 둘러봐요.', { room: 'academy:2' });
    P(1, 'nemo', '3층 강당', '아카데미 3층 강당에 올라가요.', { room: 'academy:3' });
    P(1, 'nemo', '아카데미 기숙사', '기숙사에 들러 짐을 풀어요.', { bld: 'house1' });
    P(1, 'pepper', '오렌지 카페', '오렌지 카페에서 한숨 돌려요.', { bld: 'cafe1' });
    P(1, 'nemo', '첫 수업 완료', '학생들과 인사를 나눠 첫 수업을 마쳐요.', { flag: 'c2' });
    P(1, 'nemo', '1장 관문 — 피크닉·테라스탈 첫 체험', '필드 🥪 피크닉을 한 번 열어 보고, 1장 관문 학습 문제 3개를 맞혀요.', { all: [{ picnic: 1 }, { gate: 1 }] });
    /* 2장 — 초원·숲 (Lv.1~30) · 체육관 1·2 / 스타단 1 (11~22) */
    P(2, 'pepper', '미술관', '미술관에서 팔데아의 그림을 봐요.', { bld: 'gallery' });
    P(2, 'pepper', '음악당', '음악당에서 연주 소리를 들어요.', { bld: 'music' });
    P(2, 'pepper', '빵집', '빵집에서 갓 구운 빵 냄새를 맡아요.', { bld: 'bakery' });
    P(2, 'pepper', '공방', '공방에서 장인의 솜씨를 구경해요.', { bld: 'workshop' });
    P(2, 'nemo', '풀 체육관 견학', '풀 체육관에 먼저 인사를 하러 가요.', { bld: 'gym1' });
    P(2, 'nemo', '포켓몬센터', '포켓몬센터에서 회복하는 법을 배워요.', { bld: 'center1' });
    P(2, 'nemo', '프렌들리숍', '프렌들리숍에서 물건을 구경해요.', { bld: 'mart1' });
    P(2, 'nemo', '풀 배지', '풀 체육관 관문 문제를 풀고 관장 단풍을 이겨요.', { badge: 1 });
    P(2, 'nemo', '바위 배지', '바위 체육관 관문 문제를 풀고 관장 콜사를 이겨요.', { badge: 2 });
    P(2, 'moran', '스타단 불꽃 기지', '스타단 불꽃 부대 기지에 잠입해요.', { bld: 'star1' });
    P(2, 'moran', '스타단 1군단 해체', '불꽃 부대 두목 멜라를 이겨 1군단을 해체해요.', { stars: 1 });
    P(2, 'nemo', '2장 관문 — 초원·숲', '체육관 1·2와 스타단 1을 마치고 2장 관문 문제 3개를 맞혀요.', { all: [{ badge: 2 }, { stars: 1 }, { gate: 2 }] });
    /* 3장 — 해변·호수 (Lv.21~50) · 체육관 3·4 / 스타단 2 (23~34) */
    P(3, 'tessa', '천문대', '천문대에서 팔데아 하늘을 올려다봐요.', { bld: 'observatory' });
    P(3, 'tessa', '팔데아 전망탑', '전망탑에 올라 팔데아를 내려다봐요.', { bld: 'tower1' });
    P(3, 'nemo', '우리 집', '우리 집에 들러 엄마를 만나요.', { met: '엄마' });
    P(3, 'nemo', '동부 해변 탐험', '동부 해변(Lv.21~40)의 모래사장과 바다를 걸어요.', { zone: 'beach' });
    P(3, 'nemo', '오야호 호수 탐험', '오야호 호수(Lv.31~50)에 발을 담가요.', { zone: 'lake' });
    P(3, 'nemo', '얼음 배지', '얼음 체육관 관문 문제를 풀고 관장 그루샤를 이겨요.', { badge: 3 });
    P(3, 'nemo', '물 배지', '오야호 호수 물 체육관의 관문 문제를 풀고 관장 하이다이를 이겨요.', { badge: 4 });
    P(3, 'moran', '스타단 독 기지', '스타단 독 부대 기지를 찾아가요.', { bld: 'star2' });
    P(3, 'moran', '스타단 2군단 해체', '독 부대 두목 아티쿠스를 이겨 2군단을 해체해요.', { stars: 2 });
    P(3, 'nemo', '도감 6종', '포켓몬 6종을 도감에 등록해요.', { dex: 6 });
    P(3, 'nemo', 'Lv.15 달성', '파트너를 Lv.15까지 키워요.', { lv: 15 });
    P(3, 'nemo', '3장 관문 — 해변·호수', '체육관 3·4와 스타단 2를 마치고 3장 관문 문제 3개를 맞혀요.', { all: [{ badge: 4 }, { stars: 2 }, { gate: 3 }] });
    /* 4장 — 암호 보물상자 4개 · 진화/기술 각성 (35~44) */
    P(4, 'pepper', '암호 보물상자 1', '아카데미 앞 잠긴 보물상자를 문제로 열어요.', { chests: 1 });
    P(4, 'moran', '모란과 만남', '스타더스트★스트리트의 모란을 만나요.', { met: '모란' });
    P(4, 'pepper', '첫 진화 — 각성 퀴즈', '포켓몬을 진화시키고 각성 퀴즈로 보너스를 받아요.', { evolve: 1 });
    P(4, 'pepper', '각성의 시작', '진화·기술 각성 퀴즈를 풀어 각성 1단계를 받아요.', { awake: 1 });
    P(4, 'pepper', '암호 보물상자 2', '마을 광장의 잠긴 보물상자를 문제로 열어요.', { chests: 2 });
    P(4, 'pepper', '암호 보물상자 3', '호숫가의 잠긴 보물상자를 문제로 열어요.', { chests: 3 });
    P(4, 'pepper', '암호 보물상자 4', '협곡의 잠긴 보물상자까지 모두 열어요.', { chests: 4 });
    P(4, 'pepper', '도감 12종', '포켓몬 12종을 도감에 등록해요.', { dex: 12 });
    P(4, 'pepper', 'Lv.20 달성', '파트너를 Lv.20까지 키워요.', { lv: 20 });
    P(4, 'pepper', '4장 관문 — 보물상자와 각성', '암호 보물상자 4개를 열고 4장 관문 문제 3개를 맞혀요.', { all: [{ chests: 4 }, { gate: 4 }] });
    /* 5장 — 협곡·사막 (Lv.41~70) · 체육관 5·6 / 스타단 3·4 (45~58) */
    P(5, 'nemo', '바위 협곡 탐험', '바위 협곡(Lv.41~60)을 지나가요.', { zone: 'canyon' });
    P(5, 'nemo', '협곡 쉼터', '바위 협곡 쉼터에서 숨을 골라요.', { bld: 'shelter1' });
    P(5, 'nemo', '고스트 배지', '바위 협곡 고스트 체육관의 관문 문제를 풀고 관장 라임을 이겨요.', { badge: 5 });
    P(5, 'moran', '스타단 격투 기지', '협곡의 스타단 격투 부대 기지를 찾아가요.', { bld: 'star3' });
    P(5, 'moran', '스타단 3군단 해체', '격투 부대 두목 에리를 이겨 3군단을 해체해요.', { stars: 3 });
    P(5, 'nemo', '서부 사막 탐험', '서부 사막(Lv.51~70)의 불꽃꽃을 찾아요.', { zone: 'desert' });
    P(5, 'nemo', '사막 상인집', '서부 사막의 상인집에 들러요.', { bld: 'house4' });
    P(5, 'nemo', '에스퍼 배지', '사막 에스퍼 체육관의 관문 문제를 풀고 관장 립을 이겨요.', { badge: 6 });
    P(5, 'moran', '스타단 페어리 기지', '사막의 스타단 페어리 부대 기지를 찾아가요.', { bld: 'star4' });
    P(5, 'moran', '스타단 4군단 해체', '페어리 부대 두목 오르테가를 이겨 4군단을 해체해요.', { stars: 4 });
    P(5, 'pepper', '페퍼와 비전스파이스 1', '요리 선배 페퍼와 첫 비전스파이스를 찾아요.', { legend: 1 });
    P(5, 'pepper', '비전스파이스 2', '두 번째 비전스파이스를 찾아요.', { legend: 2 });
    P(5, 'nemo', '도감 20종', '포켓몬 20종을 도감에 등록해요.', { dex: 20 });
    P(5, 'nemo', '5장 관문 — 협곡·사막', '체육관 5·6과 스타단 3·4를 마치고 5장 관문 문제 3개를 맞혀요.', { all: [{ badge: 6 }, { stars: 4 }, { gate: 5 }] });
    /* 6장 — 설산 (Lv.61~80) · 체육관 7·8 / 스타단 5 · 레이드 3겹 보호막 (59~70) */
    P(6, 'nemo', '나페산 설산 탐험', '눈 덮인 나페산 설산(Lv.61~80)에 올라가요.', { zone: 'snow' });
    P(6, 'pepper', '설원 찻집', '설원 찻집에서 몸을 녹여요.', { bld: 'cafe2' });
    P(6, 'nemo', '노말 배지', '설산 노말 체육관의 관문 문제를 풀고 관장 청목을 이겨요.', { badge: 7 });
    P(6, 'nemo', '전기 배지', '설산 전기 체육관의 관문 문제를 풀고 관장 모야모를 이겨요.', { badge: 8 });
    P(6, 'moran', '스타단 드래곤 기지', '설산의 스타단 드래곤 부대 기지를 찾아가요.', { bld: 'star5' });
    P(6, 'moran', '스타단 5군단 해체', '드래곤 부대 두목 지아코를 이겨 마지막 5군단을 해체해요.', { stars: 5 });
    P(6, 'nemo', '테라 레이드 — 3겹 보호막', '거대 코라이돈의 3겹 보호막을 문제 3연속 정답으로 깨요.', { raid: 1 });
    P(6, 'pepper', '비전스파이스 3', '세 번째 비전스파이스를 찾아요.', { legend: 3 });
    P(6, 'pepper', '비전스파이스 4', '네 번째 비전스파이스를 찾아요.', { legend: 4 });
    P(6, 'pepper', '비전스파이스 5', '마지막 비전스파이스까지 모두 모아요.', { legend: 5 });
    P(6, 'tessa', 'Lv.40 달성', '파트너를 Lv.40까지 키워요.', { lv: 40 });
    P(6, 'tessa', '6장 관문 — 설산', '체육관 7·8과 스타단 5를 마치고 6장 관문 문제 3개를 맞혀요.', { all: [{ badge: 8 }, { stars: 5 }, { gate: 6 }] });
    /* 7장 — 아카데미 챔피언전 · 과목 칭호/황금 트로피 (71~80) */
    P(7, 'tessa', '사천왕 성 입장', '사천왕 성의 큰 문을 열고 들어가요.', { bld: 'elite' });
    P(7, 'tessa', '사천왕 1 — 칠리', '불꽃의 사천왕 칠리를 이겨요.', { elite: 1 });
    P(7, 'tessa', '사천왕 2 — 뽀삐', '강철의 사천왕 뽀삐를 이겨요.', { elite: 2 });
    P(7, 'tessa', '사천왕 3 — 청목', '드래곤의 사천왕 청목을 이겨요.', { elite: 3 });
    P(7, 'tessa', '사천왕 4 — 팔자크', '마지막 사천왕 팔자크를 이겨요.', { elite: 4 });
    P(7, 'tessa', '챔피언 등극', '챔피언과의 마지막 배틀에서 이겨요.', { champ: 1 });
    P(7, 'tessa', '테사와 대화', '톱 챔피언 테사와 이야기를 나눠요.', { met: '테사' });
    P(7, 'nemo', '도감 30종', '포켓몬 30종을 도감에 등록해요.', { dex: 30 });
    P(7, 'nemo', '과목 칭호 · 황금 트로피', '학습 빙고에서 과목 칭호나 황금 트로피를 하나 받아요.', { trophy: 1 });
    P(7, 'nemo', '7장 관문 — 챔피언전', '사천왕·챔피언을 이기고 7장 관문 문제 3개를 맞혀요.', { all: [{ champ: 1 }, { gate: 7 }] });
    /* 8장 — 에리어 제로 (Lv.81~100)와 전설 결전 (81~90) */
    P(8, 'pepper', '에리어 제로', '에리어 제로(Lv.81~100)의 땅을 밟아요.', { zone: 'zero' });
    P(8, 'pepper', '투로박사', '에리어 제로에서 투로박사를 만나요.', { met: '투로박사' });
    P(8, 'pepper', '최심부 진입', '투로박사와 함께 에리어 제로 최심부로 들어가요.', { final: 1 });
    P(8, 'tessa', '미라이돈 구출', '다친 미라이돈을 구출해 바이크를 타요.', { ride: 'open' });
    P(8, 'tessa', '바이크 대시', '바이크로 300칸 달려 부스터를 열어요.', { ride: 'dash' });
    P(8, 'tessa', '바이크 점프', '바이크로 5번 뛰어 활공을 열어요.', { ride: 'jump' });
    P(8, 'pepper', '에리어 제로 포획', '에리어 제로에서 포켓몬 2마리를 잡아요.', { catchZone: 'zero', n: 2 });
    P(8, 'pepper', 'Lv.60 달성', '파트너를 Lv.60까지 키워 전설 결전을 준비해요.', { lv: 60 });
    P(8, 'pepper', '도감 45종', '포켓몬 45종을 도감에 등록해요.', { dex: 45 });
    P(8, 'tessa', '8장 최종 관문 — 전설 결전', '에리어 제로 최심부의 전설 결전을 문제 3개로 마무리하고 팔데아의 새벽을 맞아요.', { all: [{ gate: 8 }, { end: 1 }] });
    return L;
  })();
  function mainState() { if (!PS.main) PS.main = { idx: 0 }; if (PS.main.idx == null) PS.main.idx = 0; PS.main.idx = Math.max(0, Math.min(STORY.length, PS.main.idx | 0)); return PS.main; }
  function mainQuest() { const st = mainState(); return STORY[Math.min(st.idx, STORY.length - 1)]; }
  function mainDoneCount() { return Math.min(mainState().idx, STORY.length); }
  /* 화면에 보이는 5개 — 지금 진행 중 + 이어질 4개(완료된 것은 이미 빠져 있다) */
  function mainWindow(n) {
    const st = mainState(), out = [];
    for (let i = 0; i < (n || 5); i++) { const q = STORY[st.idx + i]; if (q) out.push(q); }
    return out;
  }
  /* 다음 미션으로 넘어간다 — 지금 미션이 완료됐을 때만. 마지막이면 엔딩 */
  function mainAdvance(quiet) {
    const st = mainState();
    const q = STORY[st.idx];
    if (!q) return false;
    if (!q.done()) {
      if (!quiet) toast('📜 아직이에요 — ' + q.desc);
      return false;
    }
    st.idx = Math.min(STORY.length, st.idx + 1);
    PS.story[q.id] = 1;
    const ended = !!(q.c && q.c.end);
    save();
    if (ended) { try { showEnding(); } catch (e) { } }
    updateHUD();
    if (!quiet) toast('✅ ' + q.title + ' 완료' + (STORY[st.idx] ? ' · 다음 미션: ' + STORY[st.idx].title : ' · 모든 미션 완료'));
    return true;
  }
  /* 스토리가 진행되면 완료된 메인 미션이 목록에서 저절로 사라진다.
     (대화·배틀 중에는 끼어들지 않고, 0.9초에 한 번만 최대 6단계까지) */
  let mainTickAt = 0, mainTickBusy = false;
  function mainTick() {
    if (!PS || mainTickBusy || dialogEl || battle.active || !STORY.length) return;
    const st = mainState();
    if (st.idx >= STORY.length) return;
    const now = performance.now();
    if (now - mainTickAt < 900) return;
    let n = 0, ended = false;
    while (st.idx < STORY.length && n < 6) {
      const q = STORY[st.idx];
      if (!q || !q.done()) break;
      st.idx++; PS.story[q.id] = 1; n++;
      if (q.c && q.c.end) { ended = true; break; }
    }
    if (!n) {
      /* 3단계-B — 장 관문 단계에 멈춰 있으면 한 번만 알려 준다 */
      try {
        const q0 = STORY[st.idx];
        const g0 = q0 ? storyGateOf(q0.c) : 0;
        if (g0 && !(PS.story['chGate' + g0]) && PS._gateToast !== st.idx) {
          PS._gateToast = st.idx;
          toast('🚪 ' + g0 + '장 관문 — 📖 스토리에서 학습 문제 ' + V3_CH_GATE[g0].n + '개를 풀어야 다음 장으로 넘어가요');
        }
      } catch (eG) { }
      return;
    }
    mainTickAt = now; mainTickBusy = true;
    try {
      save();
      if (ended) { try { showEnding(); } catch (e) { } }
      if (n === 1) toast('✅ 메인 미션 완료 — 다음 미션으로');
      else toast('✅ 메인 미션 ' + n + '단계 완료 — 다음 미션으로');
      updateHUD();
      if (curView === 'story' || curView === 'status') { try { renderView(); } catch (e) { } }
    } finally { mainTickBusy = false; }
  }

  function showEnding() {
    if (PS.ending) return;
    PS.ending = 1; PS.chapter = Math.max(PS.chapter || 0, 8);
    save();
    showDialog('🌅 엔딩 — 팔데아의 새벽',
      '모든 여정을 마쳤어요.<br><br>네모와 체육관을 돌고, 페퍼와 비전스파이스의 비밀을 풀고, 모란과 스타단을 정리했어요.<br>' +
      '테사와의 마지막 승부 끝에, 팔데아에 새벽이 밝아옵니다.<br><br>' +
      '네모: "너와 함께여서 정말 즐거웠어!"<br>페퍼: "다음엔 내 요리를 꼭 먹어 봐!"<br>모란: "스타단도 이제 웃으며 인사할 수 있겠네."<br><br>' +
      '<b>— 재민이와 리코와 로드의 모험 · 팔데아 편 끝 —</b>',
      [{ label: '🌟 처음부터 다시 보기', run: function () { closeDialog(); openView('story'); } },
       { label: '닫기', run: closeDialog }]);
  }
  function storyDone(id) { PS.story[id] = 1; save(); updateHUD(); }
  /* ── 1장 미션 판정 ──
     c1 '아카데미 입학' = 교장·담임 선생님과 인사, c2 '첫 수업' = 학생 2명과 대화(또는 수업 듣기)
     예전에는 이 두 미션을 완료로 바꾸는 곳이 없어서 아무리 대화해도 ⬜ 진행 중으로 남았다. */
  function metSheet() { PS.met = PS.met || {}; return PS.met; }
  function storyCheck() {
    const met = metSheet();
    const students = Object.keys(met).filter(function (n) { return /^학생/.test(n); });
    if (!PS.story.c1 && met['클라벨 교장'] && (met['지니어 선생님'] || PS.classDone)) {
      storyDone('c1');
      toast('✅ 1장 · 아카데미 입학 완료!');
    }
    if (!PS.story.c2 && (students.length >= 2 || PS.classDone)) {
      storyDone('c2');
      if (PS.chapter < 2) { PS.chapter = 2; save(); }
      toast('✅ 1장 · 첫 수업 완료!');
    }
    updateHUD();
  }
  function noteMet(name) {
    if (!name) return;
    const n = String(name).replace(/<[^>]*>/g, '').trim();
    if (!n) return;
    metSheet()[n] = 1;
    storyCheck();
  }

  /* ── 배틀 ── */
  const battle = { active: false, enemy: null, scene: null, pSprite: null, eSprite: null, turn: 0, busy: false, shake: 0, hitstop: 0, zoom: 0, zoomGoal: 0, fxList: [], st: { mine: null, enemy: null }, tera: { used: false, mine: false, type: null, look: null, crown: null, sheen: null, orbit: null, aura: null, t: 0 } };
  function startWild(m) {
    if (!PS.mon) return;
    /* 37차 — 야생과 마주치면 그 포켓몬이 놀란 목소리로 운다(포코피아와 같은 울음 모듈) */
    /* 64차 — 야생과 마주치면 그 포켓몬이 '분노(위협)' 감정으로 운다 */
    try { if (window.CRY) CRY.play(m.id, { mood: 'appear', variant: (m.lv || 0) % 7 }); } catch (e) { }
    const sp = spOf(m.id) || spOf(m.no) || {};
    const f = m.form || (m.obj ? regionAt(m.obj.position.x, m.obj.position.z) : null);
    /* 머리 위 이름표에 보이는 레벨과 배틀 레벨을 똑같이 — 스폰 때 정한 m.lv 를 그대로 쓴다.
       (예전에는 배틀에 들어갈 때 wildLevel() 로 다시 뽑아 이름표와 달라졌다) */
    const lv = (m.lv != null && m.lv > 0) ? m.lv
      : wildLevel(m.obj ? m.obj.position.x : P.pos.x, m.obj ? m.obj.position.z : P.pos.z);
    startBattle(v3WildTwist({ id: m.id, lv: lv,
      name: (sp.name || m.name || '포켓몬') + (f ? ' · ' + f.form : ''), wild: true, form: f || null }));
  }
  /* 야생 포켓몬 레벨 — 마을 근처 1~5, 들판 6~15, 외곽 16~28, 먼 곳(폐허·산·호수) 28~42, 배지마다 +2 */
  function wildLevel(x, z) {
    const d = Math.hypot(x / SC - 85, z / SC - 62);
    let lv;
    if (d < 16) lv = 1 + Math.random() * 4;
    else if (d < 34) lv = 6 + Math.random() * 9;
    else if (d < 55) lv = 16 + Math.random() * 12;
    else lv = 28 + Math.random() * 14;
    lv += (PS.badges || 0) * 2 + (PS.elite || 0) * 3;
    return Math.max(1, Math.min(100, Math.round(lv)));
  }
  function ensureMon() {
    /* 31차 — 예전에는 PS.mon 이 비면 파티를 [새 파트너] 하나로 '덮어써서'
       잡아 둔 포켓몬이 통째로 사라졌다. 이제는 파티를 절대 지우지 않는다. */
    if (!PS.party) PS.party = [];
    normalizeMons();
    const ok = function (m) { return !!(m && m.id); };
    if (ok(PS.mon)) {
      if (!PS.party.some(function (m) { return m === PS.mon || (m.uid && m.uid === PS.mon.uid); })) PS.party.push(PS.mon);
      if (!PS.mon.moves || !PS.mon.moves.length) PS.mon.moves = movesFor(PS.mon.id);
      if (PS.mon.hp == null) PS.mon.hp = PS.mon.maxHp || 20;
      if (!PS.mon.maxHp) PS.mon.maxHp = 20;
      if (!PS.mon.known || !PS.mon.known.length) PS.mon.known = learnsetFor(PS.mon);
      if (!PS.mon.uid) { PS.mon.uid = newUid(); normalizeMons(); }
      return PS.mon;
    }
    /* 파티에 쓸 수 있는 포켓몬이 있으면 그중 하나를 지금 포켓몬으로 */
    const alive = PS.party.filter(ok);
    if (alive.length) {
      PS.mon = alive.find(function (m) { return (m.hp || 0) > 0; }) || alive[0];
      normalizeMons();
      return PS.mon;
    }
    /* 정말 아무 것도 없을 때만 기본 파트너를 만든다(기존 파티는 그대로 둔다) */
    const line = (POKE.LINES[S.state.partner] || POKE.LINES.twater);
    const id = line.stages[0];
    const lv0 = (PS.mon && PS.mon.lv) || 1;
    PS.mon = mkMon(id, lv0);
    PS.party.push(PS.mon);
    normalizeMons();
    save();
    return PS.mon;
  }

  /* ── 5칸 덱 · 미라이돈 ──────────────────────────────────
     · 배틀에 나가는 순서 = 덱 1번 → 5번 (따로 교체하지 않으면)
     · 주인공(가장 높은 레벨) 60 이상이면 미라이돈이 6번째로 함께 싸운다 */
  const MIRAIDON_ID = 'miraidon';
  function topLevel() {
    let mx = (PS.mon && PS.mon.lv) || PS.level || 1;
    (PS.party || []).forEach(function (m) { mx = Math.max(mx, m.lv || 1); });
    return mx;
  }
  function miraidonReady() { return topLevel() >= 60; }

  /* ══════════ 미라이돈 라이드 미션 (2026-12-06 20차) ══════════
     · 바이크는 '미라이돈 구출'을 마치기 전에는 탈 수 없다.
     · 구출 뒤 대시·점프·수상이동·벽타기 미션을 하나씩 풀면 그 기능이 열린다.
     · 진행은 라이드 중에 자동으로 세고(달린 거리·점프 수·물가 시도·절벽 부딪힘),
       목표를 채우면 그 자리에서 해금된다. */
  const RIDE_MISSIONS = [
    { id: 'open', name: '미라이돈 구출', desc: '에리어 제로 최심부에서 투로박사와 미라이돈을 구출하면 바이크를 탈 수 있어요.', goal: 1, get: function (r) { return r.open ? 1 : 0; } },
    { id: 'dash', name: '대시 (부스터)', desc: '바이크로 300칸 달리면 부스터 질주가 열려요.', goal: 300, get: function (r) { return Math.floor(r.dist || 0); } },
    { id: 'jump', name: '점프 · 활공', desc: '바이크로 5번 뛰면 더 높이 뛰고 활공할 수 있어요.', goal: 5, get: function (r) { return r.jumps || 0; } },
    { id: 'water', name: '수상이동', desc: '물가에서 3번 막혀 보면 바이크로 물을 건널 수 있어요.', goal: 3, get: function (r) { return r.waterT || 0; } },
    { id: 'climb', name: '벽타기 · 등반', desc: '가파른 절벽에 3번 부딪히면 벽을 타고 오를 수 있어요.', goal: 3, get: function (r) { return r.climbN || 0; } }
  ];
  const RIDE_DEF = { open: 0, dash: 0, jump: 0, water: 0, climb: 0, dist: 0, jumps: 0, waterT: 0, climbN: 0 };
  function rideSt() {
    if (!PS) return RIDE_DEF;
    if (!PS.ride) PS.ride = Object.assign({}, RIDE_DEF);
    for (const k in RIDE_DEF) if (PS.ride[k] == null) PS.ride[k] = RIDE_DEF[k];
    return PS.ride;
  }
  function rideAbility(k) { const r = rideSt(); return !!(r && r[k]); }
  function rideBump(k, by) {
    const r = rideSt();
    if (r[k] === 1 && /^(dash|jump|water|climb)$/.test(k)) return;   /* 이미 해금 */
    r[k] = Math.min(9999, (r[k] || 0) + (by || 1));
    save();
  }
  function rideTick() {
    const r = rideSt();
    RIDE_MISSIONS.forEach(function (m) {
      if (m.id === 'open') return;
      if (r[m.id]) return;
      if (m.get(r) < m.goal) return;
      r[m.id] = 1; save();
      const nm = { dash: '💨 대시(부스터) 해금! 달리기 버튼으로 부스터 질주', jump: '🦘 점프·활공 해금! 🦘 버튼으로 높이 뛰고 활공', water: '🌊 수상이동 해금! 바이크로 물을 건널 수 있어요', climb: '🧗 벽타기 해금! 가파른 절벽도 바이크로 올라가요' }[m.id] || (m.name + ' 해금!');
      toast(nm);
      updateHUD();
    });
  }
  function finishRescue() {
    const r = rideSt();
    r.open = 1; save(); updateHUD();
    toast('🟣 미라이돈 구출 완료! 이제 바이크를 탈 수 있어요 — 🟣 버튼에서 탑승');
  }
  function rescueMiraidon() {
    const zr = REGIONS.find(function (x) { return x.id === 'zero'; }) || REGIONS[0];
    const cx = (zr.box[0] + zr.box[2]) / 2, cz = (zr.box[1] + zr.box[3]) / 2;
    place(cx, cz); updateCamera(0, true);
    toast('🟣 에리어 제로 최심부 — 투로박사와 다친 미라이돈이 있어요!');
    startBattle({ id: 'miraidon', lv: 26, name: '투로박사의 미라이돈 구조전', wild: false,
      trainer: { name: '투로박사', onWin: finishRescue } });
  }
  function ridePanel() {
    const r = rideSt();
    let body = '미라이돈 라이드 미션<br><span style="font-size:12px;color:#6B6B78">' +
      (r.open ? '바이크 탑승 가능 — 아래 기능은 미션을 풀면 열려요.' : '먼저 미라이돈을 구출해야 바이크를 탈 수 있어요.') + '</span>';
    body += '<div style="margin-top:8px;text-align:left">';
    RIDE_MISSIONS.forEach(function (m) {
      const done = !!r[m.id];
      const v = m.get(r);
      body += '<div style="margin:5px 0;font-size:13px">' + (done ? '✅' : '⬜') + ' <b>' + m.name + '</b>' +
        (done ? '' : ' <span style="color:#C8532F">' + Math.min(v, m.goal) + '/' + m.goal + '</span>') +
        '<br><span style="font-size:11.5px;color:#7A6A5A">' + m.desc + '</span></div>';
    });
    body += '</div>';
    const acts = [];
    if (!r.open) acts.push({ label: '🟣 미라이돈 구출에 도전', run: function () { closeDialog(); rescueMiraidon(); } });
    else {
      acts.push({ label: '🏍️ 바이크 타기', run: function () { closeDialog(); mountRide(); } });
      acts.push({ label: '🐾 옆에서 따라오기', run: function () { closeDialog(); followRide(); } });
    }
    acts.push({ label: '닫기', run: closeDialog });
    showDialog('🟣 미라이돈', body, acts, { mon: 'miraidon' });
  }
  function miraidonMon() {
    if (!miraidonReady()) return null;
    if (!PS.miraidon) {
      PS.miraidon = mkMon(MIRAIDON_ID, Math.max(60, topLevel()));
      PS.miraidon.name = '미라이돈';
    }
    PS.miraidon.lv = Math.max(PS.miraidon.lv || 60, topLevel());
    PS.miraidon.maxHp = 20 + (PS.miraidon.lv - 1) * 6;
    if (!PS.miraidon.hp || PS.miraidon.hp > PS.miraidon.maxHp) PS.miraidon.hp = PS.miraidon.maxHp;
    return PS.miraidon;
  }
  /* 배틀 출전 순서 — 덱 1~5, 그리고 60레벨 이상이면 미라이돈 */
  function battleOrder() {
    const arr = deckMons().slice();
    const md = miraidonMon();
    if (md) arr.push(md);
    return arr;
  }
  function firstAliveMon() {
    const ord = battleOrder();
    for (let i = 0; i < ord.length; i++) if (ord[i].hp > 0) return ord[i];
    return ord[0] || PS.mon;
  }
  function nextAliveMon(after) {
    const ord = battleOrder();
    const i = ord.indexOf(after);
    for (let k = (i < 0 ? 0 : i + 1); k < ord.length; k++) if (ord[k].hp > 0) return ord[k];
    for (let k = 0; k < (i < 0 ? 0 : i); k++) if (ord[k].hp > 0) return ord[k];
    return null;
  }
  /* 내 포켓몬이 쓰러졌을 때 — 덱 다음 순서로 자동 출전, 전부 쓰러지면 센터로 */
  function onMineFaint() {
    const cur = PS.mon;
    if (!cur || cur.hp > 0) {
      /* 이미 회복됐거나 바뀐 경우 — 잠금만 풀고 메뉴로 돌려 준다(잠긴 채 남으면 버튼이 죽는다) */
      unlockTurn();
      if (battle.active) { try { renderBattleMenu('main'); } catch (e) { } }
      return;
    }
    const nx = nextAliveMon(cur);
    if (nx) {
      battle.busy = true;
      BMSG().textContent = cur.name + '은(는) 쓰러졌다! 가자, ' + nx.name + '!';
      setTimeout(function () {
        PS.mon = nx;
        battle.busy = false;
        clearStatus('mine');
        if (battle.scene && battle.pSprite) {
          battle.scene.remove(battle.pSprite);
          battle.pSprite = E3D.monSprite(nx.id, 2.4);
          battle.pSprite.position.set(-1.9, 0, 1.8);
          battle.scene.add(battle.pSprite);
          refreshStatusView();
        }
        save(); updateBattleHUD();
        renderBattleMenu('main');
      }, 1100);
      return;
    }
    loseBattle();
  }

  function startBattle(cfg) {
    if (battle.active) return;
    ensureMon();
    /* 34차 — 배틀은 언제나 덱 1번(살아 있는 첫 번째)부터 출전한다.
       덱 화면에서 순서를 바꾸면 그 1번이 바뀌므로, 바꾼 순서대로 출전한다. */
    const lead0 = firstAliveMon();
    if (lead0) { PS.mon = lead0; save(); }
    else if (!PS.mon || PS.mon.hp <= 0) PS.mon = firstAliveMon();
    const sp0 = spOf(cfg.id) || {};
    battle.active = true;
    try { if (window.FUN81) FUN81.setGame('violet'); } catch (eF81) { }
    battle.teraQ = { g: 0, max: 3, burst: false };
    battle.st = { mine: null, enemy: null };
    battle.hitstop = 0; battle.zoom = 0; battle.zoomGoal = 0;
    battle.tera = { used: false, mine: false, type: null, look: null, crown: null, sheen: null, orbit: null, aura: null, t: 0 };
    /* 26차 — NPC 배틀은 주인공의 지금 덱 수만큼 포켓몬을 낸다.
       cfg.team 이 있으면 그 목록, 없으면 같은 종을 덱 수만큼(레벨은 조금씩) 만든다. */
    const deckN = Math.max(1, Math.min(5, (PS.party || []).length || 1));
    battle.queue = [];
    let team = Array.isArray(cfg.team) && cfg.team.length ? cfg.team.slice() : null;
    if (!team && cfg.trainer && !cfg.wild) {
      team = [];
      for (let ti = 0; ti < deckN; ti++) team.push({ id: cfg.id, lv: Math.max(3, (cfg.lv || 10) + ti * 2) });
      battle.queue = team.slice(1);
      if (team.length) { cfg = Object.assign({}, cfg, { id: team[0].id, lv: team[0].lv }); }
    } else if (team) battle.queue = team.slice(1);
    battle.enemy = {
      id: cfg.id, no: sp0.id || null, name: cfg.name || sp0.name || '포켓몬', lv: cfg.lv || 10,
      type: sp0.type || ['노말'],
      maxHp: Math.round(16 + (cfg.lv || 10) * 2.4), hp: 0, moves: movesFor(cfg.id), wild: !!cfg.wild,
      trainer: cfg.trainer || null
    };
    battle.enemy.hp = battle.enemy.maxHp;
    try { v3ApplyBattleCfg(cfg); } catch (e5b) { }
    document.body.classList.add('in-battle');
    const box = el('div', 'v3-battle'); box.id = 'v3-battle';
    box.innerHTML =
      '<div class="bt-scene" id="bt-scene"></div>' +
      '<div class="bt-hud">' +
      '<div class="bt-enemy"><b id="bt-ename"></b><div class="hpbar"><i id="bt-ehp"></i></div><small id="bt-elv"></small><span class="st-badge" id="bt-est" style="display:none"></span>' +'<div class="bt-shield" id="bt-shield" style="display:none"><span>🛡️ 보호막</span><span class="p"></span><span class="p"></span><span class="p"></span><span id="bt-shield-t"></span></div></div>' +
      '<div class="bt-mine"><b id="bt-mname"></b><div class="hpbar"><i id="bt-mhp"></i></div><small id="bt-mlv"></small><span class="st-badge" id="bt-mst" style="display:none"></span>' +'<div class="bt-tera" id="bt-tera"><span>💎</span><span class="g"><i></i></span><span id="bt-tera-t">0/3</span></div></div></div>' +
      '<div class="bt-msg" id="bt-msg"></div>' +
      '<div class="bt-menu" id="bt-menu"></div>';
    stage.appendChild(box);
    // 배틀 전용 3D 장면
    buildBattleScene();
    /* 22차 — 해당 포켓몬 고유 울음소리: 적 등장 → 내 포켓몬 출전
       41차 — 두 소리를 겹치지 않게 순차 재생(적 → 0.7초 → 내 포켓몬) */
    try {
      if (window.CRY) {
        CRY.seq([
          { id: battle.enemy.id, opts: { variant: (battle.enemy.lv || 0) % 7, mood: 'battle' } },
          { id: PS.mon.id, opts: { variant: (PS.mon.lv || 0) % 7, mood: 'warn' } }
        ], { gap: 700 });
      }
    } catch (e) { }
    renderBattleMenu('main');
    document.querySelectorAll('.screen').forEach(function (s) { });
    if (window.NAV) window.NAV.pushView('battle');
    updateBattleHUD();
  }
  /* ── 배틀 아레나 텍스처 — 깎인 잔디 + 센터 서클 + 포켓볼 마크 ── */
  let ARENA_TEX = null, CROWD_TEX = null;
  function arenaTex() {
    if (ARENA_TEX) return ARENA_TEX;
    const S = 512;
    const cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d');
    g.fillStyle = '#7ec25a'; g.fillRect(0, 0, S, S);
    /* 잔디 깎은 줄무늬 */
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? 'rgba(255,255,255,0.055)' : 'rgba(0,60,0,0.045)';
      g.fillRect(i * S / 8, 0, S / 8, S);
    }
    /* 잔디 결 */
    const r = (function () { let a = 991; return function () { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; })();
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = i % 3 ? 'rgba(40,90,30,0.10)' : 'rgba(220,255,190,0.14)';
      g.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 2);
    }
    /* 바깥 경계선·센터 서클 */
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 4;
    g.beginPath(); g.arc(S / 2, S / 2, S * 0.47, 0, 6.3); g.stroke();
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.42)';
    g.beginPath(); g.arc(S / 2, S / 2, S * 0.30, 0, 6.3); g.stroke();
    /* 가운데 포켓볼 마크 */
    const R = S * 0.11;
    g.save(); g.translate(S / 2, S / 2);
    g.fillStyle = 'rgba(255,255,255,0.30)';
    g.beginPath(); g.arc(0, 0, R, Math.PI, 0); g.fill();
    g.fillStyle = 'rgba(226,70,60,0.30)';
    g.beginPath(); g.arc(0, 0, R, 0, Math.PI); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(-R, 0); g.lineTo(R, 0); g.stroke();
    g.beginPath(); g.arc(0, 0, R * 0.3, 0, 6.3); g.stroke();
    g.beginPath(); g.arc(0, 0, R, 0, 6.3); g.stroke();
    g.restore();
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 2;
    ARENA_TEX = t;
    return t;
  }
  function crowdTex() {
    if (CROWD_TEX) return CROWD_TEX;
    const W = 512, H = 128;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.fillStyle = '#2e4a34'; g.fillRect(0, 0, W, H);
    const r = (function () { let a = 77; return function () { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; })();
    const cols = ['#ffd44f', '#ff8a8a', '#8ad0ff', '#ffffff', '#c8f08a', '#f0a0d8', '#9a8aff'];
    for (let row = 0; row < 5; row++) {
      for (let i = 0; i < 46; i++) {
        const x = (i + 0.5) * W / 46 + (r() - 0.5) * 4;
        const y = 16 + row * 22 + (r() - 0.5) * 4;
        g.fillStyle = cols[(row * 7 + i) % cols.length];
        g.beginPath(); g.ellipse(x, y, 4.6, 5.6, 0, 0, 6.3); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.beginPath(); g.ellipse(x, y + 7, 5.4, 2.4, 0, 0, 6.3); g.fill();
      }
    }
    /* 손 흔드는 사람 몇 명 */
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const x = r() * W, y = 20 + r() * 80;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 12, y - 11); g.stroke();
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.set(3, 1);
    CROWD_TEX = t;
    return t;
  }
  function buildBattleScene() {
    if (!G || G.fallback) return;
    ensureMon();
    // 기존 야외 그룹 숨기고 전용 아레나로 이동
    worldRoot.visible = false;
    const sc = new THREE.Group();
    battle.scene = sc;
    battle.own = [];
    const keep = function (r) { if (r && r.dispose) battle.own.push(r); return r; };

    /* 지면 — 깎인 잔디 + 센터 서클 */
    const gTex = arenaTex();     /* 모듈 캐시 — 배틀마다 dispose 하지 않는다 */
    const ground = new THREE.Mesh(keep(new THREE.CircleGeometry(10, 40)), keep(new THREE.MeshToonMaterial({ map: gTex, color: 0xffffff })));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
    sc.add(ground);
    /* 바깥 흙바닥 */
    const dirt = new THREE.Mesh(keep(new THREE.RingGeometry(10, 12.4, 40)), keep(new THREE.MeshToonMaterial({ color: 0xb59a72 })));
    dirt.rotation.x = -Math.PI / 2; dirt.position.y = -0.03; dirt.receiveShadow = true;
    sc.add(dirt);

    /* 관중석 — 계단식 좌석 + 관중 텍스처 벽 */
    const seatCols = [0xe8dcc0, 0xc8ccd8, 0xd8b8b8];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(6.4 + i * 1.7, 0.34, 5, 44)), keep(new THREE.MeshToonMaterial({ color: seatCols[i] })));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.05 + i * 0.16; sc.add(ring);
    }
    const cTex = crowdTex();      /* 모듈 캐시 */
    const wall = new THREE.Mesh(keep(new THREE.CylinderGeometry(11.4, 11.4, 3.2, 44, 1, true)), keep(new THREE.MeshToonMaterial({ map: cTex, side: THREE.DoubleSide, color: 0xffffff })));
    wall.position.y = 1.6; sc.add(wall);
    /* 담장 위 덮개와 기둥 */
    const rim = new THREE.Mesh(keep(new THREE.TorusGeometry(11.4, 0.16, 6, 44)), keep(new THREE.MeshToonMaterial({ color: 0x6d8a5a })));
    rim.rotation.x = Math.PI / 2; rim.position.y = 3.2; sc.add(rim);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      const col = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.12, 0.14, 3.4, 6)), keep(new THREE.MeshToonMaterial({ color: 0xdfe6ea })));
      col.position.set(Math.cos(a) * 11.4, 1.7, Math.sin(a) * 11.4); sc.add(col);
    }
    /* 조명탑 4기 — 밤에도 아레나가 밝게 보이도록 */
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      const px = Math.cos(a) * 12.6, pz = Math.sin(a) * 12.6;
      const pole = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.1, 0.16, 6.4, 6)), keep(new THREE.MeshToonMaterial({ color: 0x8a94a0 })));
      pole.position.set(px, 3.2, pz); sc.add(pole);
      const head = new THREE.Mesh(keep(new THREE.BoxGeometry(1.5, 0.5, 0.34)), keep(new THREE.MeshBasicMaterial({ color: 0xfffbe4 })));
      head.position.set(px * 0.94, 6.5, pz * 0.94);
      head.lookAt(0, 2, 0); sc.add(head);
      const halo = new THREE.Mesh(keep(new THREE.SphereGeometry(0.55, 8, 6)), keep(new THREE.MeshBasicMaterial({ color: 0xfff6c0, transparent: true, opacity: 0.35, depthWrite: false })));
      halo.position.set(px * 0.94, 6.5, pz * 0.94); sc.add(halo);
    }
    sc.position.set(0, 0, 0);
    G.scene.add(sc);
    // 포켓몬
    battle.pSprite = E3D.monSprite(PS.mon.id, 2.4); battle.pSprite.position.set(-1.9, 0, 1.8);
    battle.eSprite = E3D.monSprite(battle.enemy.id, 2.3, battle.enemy.form ? { tint: battle.enemy.form.tint } : null); battle.eSprite.position.set(1.9, 0, -2.6);
    sc.add(battle.pSprite); sc.add(battle.eSprite);
    refreshStatusView();
    G.camera.position.set(0, 5.2, 11.5);
    G.camera.lookAt(0, 1.9, 0);
    G.scene.fog && G.scene.fog.color.setHex(0xd8ecff);
  }
  /* ══════════ 26차 · 사진찍기 — 지금 3D 장면을 JPG로 저장 ══════════ */
  function takePhotoV3() {
    if (!G || G.fallback || !G.renderer || !window.THREE) return toast('지금은 사진을 찍을 수 없어요');
    try {
      const w = 640, h = Math.max(1, Math.round(w * (G.renderer.domElement.height || 9) / (G.renderer.domElement.width || 16)));
      const rt = new THREE.WebGLRenderTarget(w, h);
      G.renderer.setRenderTarget(rt);
      G.renderer.render(G.scene, G.camera);
      const buf = new Uint8Array(w * h * 4);
      G.renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf);
      G.renderer.setRenderTarget(null);
      rt.dispose();
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d');
      const img = cx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        const srow = (h - 1 - y) * w * 4, drow = y * w * 4;
        img.data.set(buf.subarray(srow, srow + w * 4), drow);
      }
      cx.putImageData(img, 0, 0);
      const url = cv.toDataURL('image/jpeg', 0.82);
      PS.album = PS.album || [];
      PS.album.unshift({ t: Date.now(), url: url });
      while (PS.album.length > 8) PS.album.pop();
      save();
      const a = document.createElement('a');
      const d = new Date();
      a.href = url; a.download = '바이올렛_' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '_' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + String(d.getSeconds()).padStart(2, '0') + '.jpg';
      document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 400);
      const fl = el('div', 'p3-photoflash'); fl.style.cssText = 'position:absolute;inset:0;z-index:60;background:#fff;pointer-events:none;animation:p3flash .45s ease-out forwards;';
      stage.appendChild(fl); setTimeout(function () { fl.remove(); }, 460);
      toast('📷 사진을 찍었어요 — 기기에 저장했어요');
    } catch (e) { toast('사진을 저장하지 못했어요'); }
  }
  function endBattleScene() {
    if (battle.scene && G) { G.scene.remove(battle.scene); battle.scene = null; }
    /* 아레나에서만 쓰던 지오메트리·재질·텍스처 반환 — 배틀을 반복해도 메모리가 쌓이지 않는다 */
    (battle.own || []).forEach(function (r) { try { r.dispose && r.dispose(); } catch (e) { } });
    battle.own = [];
    if (G) worldRoot.visible = true;
  }
  function updateBattleHUD() {
    if (!battle.enemy || !PS.mon) return;
    const e = battle.enemy, m = PS.mon;
    $('#bt-ename').textContent = e.name;
    $('#bt-elv').textContent = (e.wild ? '야생 ' : '') + 'Lv.' + e.lv + (e.diffTag ? ' · ' + e.diffTag : '');
    $('#bt-ehp').style.width = clamp(e.hp / e.maxHp * 100, 0, 100) + '%';
    $('#bt-mname').textContent = m.name;
    $('#bt-mlv').textContent = 'Lv.' + m.lv;
    $('#bt-mhp').style.width = clamp(m.hp / m.maxHp * 100, 0, 100) + '%';
    $('#bt-ehp').style.background = e.hp / e.maxHp < .3 ? '#e4573d' : '#5ac06a';
    $('#bt-mhp').style.background = m.hp / m.maxHp < .3 ? '#e4573d' : '#5ac06a';
    try { f81BattleHudSync(); } catch (eF81) { }
    refreshStatusHud();
  }
  function renderBattleMenu(mode) {
    const menu = $('#bt-menu'); if (!menu) return;
    menu.innerHTML = '';
    const msg = $('#bt-msg');
    if (mode === 'main') {
      msg.textContent = '무엇을 할까?';
      const menuItems = [['⚔️ 싸운다', 'moves'], ['🎒 가방', 'bag'], ['🔄 교체', 'swap'], ['🏃 도망', 'run']];
      if (!battle.tera.used) { try { v3Ensure5(); } catch (e5t) { } menuItems.splice(1, 0, [PS.teraUnlock ? '💎 테라스탈' : '💎 테라스탈 🔒', 'tera']); }
      menuItems.forEach(function (b) {
        const btn = el('button', '', b[0]);
        btn.addEventListener('click', function () { battleChoose(b[1]); });
        menu.appendChild(btn);
      });
    } else if (mode === 'moves') {
      msg.textContent = '기술을 선택! (문제를 맞히면 위력 2배)';
      PS.mon.moves.forEach(function (mv) {
        const btn = el('button', '', mv[0] + '<small>' + (mv[1] ? mv[1] : '변화') + '</small>');
        btn.addEventListener('click', function () { askForMove(mv); });
        menu.appendChild(btn);
      });
      const b = el('button', 'bt-back', '◀ 뒤로');
      b.addEventListener('click', function () { renderBattleMenu('main'); });
      menu.appendChild(b);
    } else if (mode === 'bag') {
      msg.textContent = '가방';
      ['몬스터볼', '슈퍼볼', '하이퍼볼', '상처약'].forEach(function (k) {
        const btn = el('button', 'has-ic');
        btn.innerHTML = '<span class="vi">' + vItemIcon(k, 22) + '</span><span></span>';
        btn.lastChild.textContent = k + ' ×' + (PS.bag[k] || 0) + (k === '상처약' ? '' : (PS.bag[k] ? ' ·' + catchOdds(k) + '%' : ''));
        btn.disabled = !PS.bag[k];
        btn.addEventListener('click', function () { useBattleItem(k); });
        menu.appendChild(btn);
      });
      const b = el('button', 'bt-back', '◀ 뒤로');
      b.addEventListener('click', function () { renderBattleMenu('main'); });
      menu.appendChild(b);
    } else if (mode === 'swap') {
      msg.textContent = '교체할 포켓몬 (잡은 포켓몬도 쓸 수 있어요)';
      (PS.party || []).forEach(function (m, i) {
        const active = PS.mon && m.id === PS.mon.id && m.lv === PS.mon.lv && m === PS.mon;
        const btn = el('button', '', (active ? '▶ ' : '') + m.name + ' Lv.' + m.lv + ' · HP ' + Math.max(0, m.hp) + '/' + m.maxHp);
        if (active) btn.disabled = true;
        else btn.addEventListener('click', function () { swapMon(m); });
        menu.appendChild(btn);
      });
      if (!PS.party || PS.party.length < 2) {
        const note = el('div', 'p3p-note', '야생 포켓몬을 잡으면 파티에 들어와 교체할 수 있어요');
        menu.appendChild(note);
      }
      const b = el('button', 'bt-back', '◀ 뒤로');
      b.addEventListener('click', function () { renderBattleMenu('main'); });
      menu.appendChild(b);
    }
  }
  /* 몬스터볼별 포획 확률(HP·레벨·희귀도 차등) */
  const BALL_MUL = { '몬스터볼': 1.0, '슈퍼볼': 1.6, '하이퍼볼': 2.4 };
  function catchChance(ball) {
    const e = battle.enemy; if (!e) return 0;
    const sp = PBY(e.id) || {};
    const rarity = sp.rarity || 1;
    const hpF = 1 - clamp(e.hp / e.maxHp, 0, 1);
    const lvF = clamp(1 - ((e.lv || 10) - (PS.mon ? PS.mon.lv : 5)) * 0.035, 0.42, 1.18);
    const rarF = rarity >= 3 ? 0.66 : rarity === 2 ? 0.85 : 1.0;
    const mul = BALL_MUL[ball] || 1;
    let p = (0.08 + 0.80 * Math.pow(hpF, 1.2)) * lvF * rarF * mul;
    if (e.hp / e.maxHp > 0.5) p *= 0.55;
    const bf = PS.mon ? buffOf(PS.mon) : null;
    if (bf && bf.catch) p *= (1 + bf.catch);
    return clamp(p, 0.02, 0.96);
  }
  function catchOdds(ball) { return Math.round(catchChance(ball) * 100); }
  /* ── 턴 잠금 복구 ─────────────────────────────────────────────
     busy 는 '지금 연출/문제 풀이 중'이라는 뜻이다. 어느 경로에서든 예외·누락으로
     busy 가 켜진 채 남으면 메뉴 버튼이 전부 무반응이 된다(사용자 제보: 상태 공격턴 멈춤).
     그래서 ① 긴 작업은 try/catch 로 감싸 실패해도 잠금을 풀고,
            ② 화면 루프에서 busy 가 오래 지속되면 자동으로 한 번 복구한다. */
  const TURN_STALL_MS = 12000;
  function BMSG() { return $('#bt-msg') || { textContent: '' }; }   /* 배틀 화면이 사라진 뒤에도 안전하게 쓰는 메시지 상자 */
  function say(t) { const el = $('#bt-msg'); if (el) el.textContent = t; }
  function unlockTurn() {
    battle.busy = false;
    battle.busyAt = 0;
    return true;
  }
  function recoverStuckTurn(why) {
    if (!battle.active) { unlockTurn(); return; }
    try {
      console.warn('violet battle: 턴 잠금 자동 복구', why || '');
      const qz = document.getElementById('qz-wrap');
      if (qz && qz.parentNode) qz.parentNode.removeChild(qz);   // 남아 있는 문제창 정리
      unlockTurn();
      const e = battle.enemy, m = ensureMon();
      if (!e || e.hp <= 0) { try { winBattle(); } catch (err) { endBattle(); } return; }
      if (!m || m.hp <= 0) { try { onMineFaint(); } catch (err) { loseBattle(); } return; }
      renderBattleMenu('main');
    } catch (err) {
      console.warn('violet battle: 복구 실패', err);
      try { endBattle(); } catch (e2) { }
    }
  }
  function safeTurn(label, fn, onErr) {
    try { return fn(); }
    catch (err) {
      console.warn('violet battle ' + label, err);
      unlockTurn();
      if (battle.active) { try { renderBattleMenu('main'); } catch (e2) { } }
      if (onErr) { try { onErr(err); } catch (e3) { } }
      return null;
    }
  }

  /* 턴 처리 본체를 감싸 예외가 나도 잠금을 풀고 메뉴로 돌아온다 */
  function enemyTurn() { return safeTurn('enemyTurn', enemyTurnBody); }
  function performMove(mv, boosted) { return safeTurn('performMove', function () { return performMoveBody(mv, boosted); }); }
  function endOfTurn() { return safeTurn('endOfTurn', endOfTurnBody); }

  function swapMon(m) {
    if (battle.busy) return;
    if (!m || (PS.mon && m === PS.mon)) return;
    PS.mon = m;
    /* 22차 — 교체 출전한 포켓몬의 고유 울음소리 */
    try { if (window.CRY) CRY.play(m.id, cryTone('battle')); } catch (e) { }
    clearStatus('mine');                     // 교체하면 상태이상이 풀린다
    if (battle.pSprite && battle.scene) {
      battle.scene.remove(battle.pSprite);
      battle.pSprite = E3D.monSprite(m.id, 2.4);
      battle.pSprite.position.set(-1.9, 0, 1.8);
      battle.scene.add(battle.pSprite);
      refreshStatusView();
    }
    save(); updateBattleHUD();
    BMSG().textContent = '가자, ' + m.name + '!';
    battle.busy = true;
    setTimeout(function () { battle.busy = false; enemyTurn(); }, 700);
  }
  function battleChoose(kind) {
    if (battle.busy) return;
    if (kind === 'tera') return terastallize();
    if (kind === 'moves') return renderBattleMenu('moves');
    if (kind === 'bag') return renderBattleMenu('bag');
    if (kind === 'swap') return renderBattleMenu('swap');
    if (kind === 'run') {
      if (battle.enemy.trainer) {
        BMSG().textContent = '배틀에서 도망칠 수 없어요!';
        /* 64차 — 도망 실패는 당황한 울음 */
        try { if (window.CRY && PS.mon) CRY.play(PS.mon.id, { mood: 'flustered' }); } catch (e) { }
        return;
      }
      BMSG().textContent = '무사히 도망쳤다!';
      setTimeout(endBattle, 700);
    }
  }
  function quizTier() {
    const lv = (S.state.level && S.state.level.id) || 'e4';
    const t = { e1: 0, e2: 0, e3: 1, e4: 1, e5: 1, e6: 2, m1: 3, m2: 3, m3: 3, h1: 4, h2: 4, h3: 4 }[lv];
    return t == null ? 1 : t;
  }
  function askForMove(mv) {
    if (battle.busy || !battle.active) return;
    battle.turnSeq = (battle.turnSeq || 0) + 1;
    // 내 포켓몬 상태이상 판정 (마비·수면·얼음·혼란)
    const act = tryAct('mine');
    if (act) {
      battle.busy = true;
      BMSG().textContent = act.msg;
      if (act.self != null) {
        const m = ensureMon();
        m.hp = Math.max(0, m.hp - act.self);
        updateBattleHUD();
        if (battle.pSprite) hitFlash(battle.pSprite);
        BMSG().textContent += ' (-' + act.self + ')';
      }
      setTimeout(function () {
        if (ensureMon().hp <= 0) { onMineFaint(); return; }
        enemyTurn();
      }, 950);
      return;
    }
    const ls = S.state && S.state.lastSubject;
    const sid = (ls && (REAL_SUBJECT.test(ls) || (S.isGroup && S.isGroup(ls)))) ? ls : 'sci';
    const qopt = { tiers: (S.playTiers && S.playTiers()) || [quizTier()], tier: (S.tier && S.tier() != null) ? S.tier() : quizTier(), hard: S.diff() === 'hard', gameId: 'violet' };
    /* 문제 은행이 아직이면 먼저 받아 둔 뒤 낸다 — 다른 학년 문제가 섞이지 않게 */
    const askNow = function (q) {
      if (!q || !window.QUIZ.ask) return performMove(mv, true);
      battle.busy = true;
      say('문제를 맞히면 위력이 2배!');
      /* 콜백이 두 번 와도 기술이 두 번 나가지 않게 막는다. 문제창이 답 없이 사라져
         콜백이 오지 않는 경우는 화면 루프의 워치독이 잠금을 풀어 준다. */
      let answered = false;
      const settle = function (ok) {
        if (answered) return;
        answered = true;
        if (!battle.active) { unlockTurn(); return; }
        battle.busy = false;
        battle.busyAt = 0;
        if (!ok) { try { window.VIB && VIB.play('violet', 'wrong'); } catch (eV) { } }
        try { f81TeraTick(!!ok); } catch (eF81) { }
        performMove(mv, ok);
      };
      QUIZ.ask(q, settle, '기술 · ' + mv[0]);
    };
    if (window.QUIZ && QUIZ.readyFor && QUIZ.nextAsync && !QUIZ.readyFor(sid)) {
      battle.busy = true; battle.busyAt = 0;
      BMSG().textContent = '문제 은행 불러오는 중…';
      QUIZ.nextAsync(sid, qopt).then(function (q) {
        battle.busy = false; battle.busyAt = 0;
        askNow(q);
      }).catch(function () { battle.busy = false; battle.busyAt = 0; performMove(mv, true); });
      return;
    }
    askNow((window.QUIZ && QUIZ.next) ? QUIZ.next(sid, qopt) : null);
  }
  const REAL_SUBJECT = /^(kor|math|eng|hist|sci|soc|hanja)$/;
  /* 29차 — 바이올렛 제작: 제작대 없이, 문제를 맞혀야 완성된다.
     과목은 지금 고른 마지막 과목(없으면 과학)에서 낸다. */
  function askCraftQuiz(then, label) {
    const ls = S.state && S.state.lastSubject;
    const sid = (ls && (REAL_SUBJECT.test(ls) || (S.isGroup && S.isGroup(ls)))) ? ls : 'sci';
    const qopt = { tiers: (S.playTiers && S.playTiers()) || [quizTier()], tier: (S.tier && S.tier() != null) ? S.tier() : quizTier(), hard: S.diff() === 'hard', gameId: 'violet' };
    const go = function (q) {
      if (q && window.QUIZ && QUIZ.ask) QUIZ.ask(q, function (ok) { then(!!ok); }, '제작 · ' + (label || '물품'));
      else then(true);
    };
    if (window.QUIZ && QUIZ.readyFor && QUIZ.nextAsync && !QUIZ.readyFor(sid)) {
      toast('📚 문제 은행 불러오는 중…');
      QUIZ.nextAsync(sid, qopt).then(go).catch(function () { go(null); });
      return;
    }
    go(window.QUIZ && QUIZ.next ? QUIZ.next(sid, qopt) : null);
  }
  function performMoveBody(mv, boosted) {
    /* 81차 — 거대 보스 레이드: 보호막이 남아 있으면 문제 정답으로만 깬다 */
    if (battle.enemy && battle.enemy.raid && (battle.enemy.shields || 0) > 0) return f81RaidShieldTurn(mv, boosted);
    battle.busy = true;
    const m = ensureMon(), e = battle.enemy;
    if (!e) { battle.busy = false; return; }
    const mt = (PBY(m.id) || {}).type || ['노말'];
    // 기술 타입 추정
    let moveType = mt[0];
    Object.keys(MOVE_POOL).forEach(function (t) { MOVE_POOL[t].forEach(function (x) { if (x[0] === mv[0]) moveType = t; }); });
    const eff = typeEff(moveType, e.type);
    /* 81차 — 💎 테라스탈 퀴즈 버스트: 위력 2배 · 확정 급소 · 기술 각성 +15% */
    const f81burst = !!battle.teraQ && !!battle.teraQ.burst;
    if (f81burst) battle.teraQ.burst = false;
    if (f81burst) { try { f81BattleHudSync(); } catch (eF81s) { } }
    const power = (mv[1] || 40) * (boosted ? 2 : 1) * (f81burst ? 2 : 1) * f81MoveMul(m, mv);
    const teraK = battle.tera.mine ? (moveType === battle.tera.type ? 1.5 : 1.2) : 1;
    /* 음식 버프 — 공격력·스피드·크리티컬 */
    const bf = buffOf(m);
    let dmg = Math.round((power / 44) * (m.lv * 0.8 + 6) * eff * teraK * (0.9 + Math.random() * 0.25));
    if (bf && bf.atk) dmg = Math.round(dmg * (1 + bf.atk));
    if (bf && bf.spd) dmg = Math.round(dmg * (1 + bf.spd * 0.4));
    const crit = f81burst || Math.random() < (0.06 + ((bf && bf.crit) || 0));
    if (crit) dmg = Math.round(dmg * (f81burst ? 2.2 : 1.7));
    dmg = Math.max(2, dmg);
    BMSG().textContent = (f81burst ? '💎 테라버스트! ' : '') + m.name + '의 ' + mv[0] + '!';
    if (f81burst) { try { if (window.FUN81) { FUN81.flash(); FUN81.bigText('테라버스트!'); } } catch (eF81) { } }
    /* 24차 — 기술을 쓸 때 그 포켓몬의 고유 울음소리
       39차 — 사용 기술 / 급소 / 피격 / 방어 성공을 각각 다른 결로(더 다이내믹하게)
       41차 — 내 기술 소리 → (끝난 뒤 0.7초) → 상대 피격 소리를 **순차 재생**해
              두 소리가 겹쳐 정신없지 않게 한다 */
    const eHpAfter = Math.max(0, e.hp - dmg);
    const eHit = eHpAfter <= 0 ? cryTone('faint') : crit ? cryTone('crit') : cryTone('hurt');
    try {
      if (window.CRY) {
        if (e.id) CRY.seq([{ id: m.id, opts: cryTone(boosted ? 'battleBoost' : 'battle') }, eHit], { gap: 700 });
        else CRY.play(m.id, cryTone(boosted ? 'battleBoost' : 'battle'));
      }
    } catch (e) { }
    try { attackFx(moveType, boosted, battle.pSprite, battle.eSprite, mv); } catch (err) { console.warn('fx', err); }
    setTimeout(function () {
      e.hp = Math.max(0, e.hp - dmg);
      if (battle.eSprite) hitFlash(battle.eSprite);
      /* 맞은 포켓몬의 반응 — 위 seq 가 순서대로 낸다(여기서 또 울리지 않는다) */
      updateBattleHUD();
      BMSG().textContent += (crit ? ' 급소에 맞았다!' : '') + (eff > 1 ? ' 효과가 굉장했다!' : eff < 1 ? ' 효과가 별로다…' : '') + ' (-' + dmg + ')';
      if (eff > 1) { try { window.VIB && VIB.play('violet', 'weak'); } catch (eV) { } }
      /* 7C — 효과 굉장함·급소·테라버스트 타격: 0.05초 히트스톱 + 빛 입자 + 카메라 톡 */
      try {
        if (eff > 1 || crit || f81burst) {
          battleHitStop(f81burst ? 0.06 : 0.05);
          battleZoomPulse(f81burst ? 0.95 : (eff > 1 ? 0.58 : 0.42));
          const ep = battle.eSprite ? battle.eSprite.position : { x: 1.9, y: 0, z: -2.6 };
          burstFx(new THREE.Vector3(ep.x, 1.4, ep.z), f81burst ? 0xFFE07A : (eff > 1 ? 0xFFE680 : 0xFFFFFF), 10, true);
        }
      } catch (eH7p) { }
      if (e.hp <= 0) {
        setTimeout(function () { winBattle(); }, 900);
        return;
      }
      const inf = tryInflict('enemy', mv, moveType, boosted, eff);
      if (inf) {
        setTimeout(function () {
          BMSG().textContent = inf.msg;
          setTimeout(enemyTurn, 950);
        }, 650);
        return;
      }
      setTimeout(enemyTurn, 900);
    }, 700);
  }
  /* ══════════ 상태이상 ══════════ */
  const STATUS = {
    '독': { icon: '☠️', col: 0xa05ac0 },
    '화상': { icon: '🔥', col: 0xf0703a },
    '마비': { icon: '⚡', col: 0xf2c43c },
    '수면': { icon: '💤', col: 0x8ab0e8 },
    '얼음': { icon: '❄️', col: 0x8ad8e8 },
    '혼란': { icon: '💫', col: 0xf07aa0 }
  };
  /* 기술 이름별 발동 확률 */
  const STATUS_MOVE = {
    '불꽃세례': ['화상', .3], '니트로차지': ['화상', .2], '플레어드라이브': ['화상', .2], '불대문자': ['화상', .25], '마법의불꽃': ['화상', .25],
    '전기쇼크': ['마비', .3], '스파크': ['마비', .35], '10만볼트': ['마비', .25], '번개': ['마비', .2], '드래곤브레스': ['마비', .2], '핥기': ['마비', .3],
    '독침': ['독', .4], '애시드봄': ['독', .25], '오물폭탄': ['독', .3], '독엄니': ['독', .3],
    '얼음뭉치': ['얼음', .15], '눈사태': ['얼음', .1], '냉동빔': ['얼음', .2], '블리자드': ['얼음', .2],
    '잎사귀폭풍': ['수면', .2], '꽃잎댄스': ['수면', .2], '덩굴채찍': ['수면', .12], '리프블레이드': ['수면', .1],
    '섀도볼': ['혼란', .2], '섀도크루': ['혼란', .15], '괴상한빛': ['혼란', .3], '물기': ['혼란', .15],
    '깜짝베기': ['혼란', .15], '지옥찌르기': ['혼란', .1], '기습': ['혼란', .1],
    '염동력': ['혼란', .2], '사이코커터': ['혼란', .15], '사이코키네시스': ['혼란', .2],
    '요정의바람': ['혼란', .15], '문포스': ['혼란', .1], '드래곤크루': ['혼란', .1], '역린': ['혼란', .1]
  };
  /* 기술 이름이 표에 없으면 타입으로 판정 */
  const STATUS_TYPE = {
    '불꽃': ['화상', .2], '전기': ['마비', .2], '독': ['독', .25], '얼음': ['얼음', .12],
    '풀': ['수면', .1], '고스트': ['혼란', .15], '악': ['혼란', .1], '에스퍼': ['혼란', .15], '요정': ['혼란', .1]
  };
  const HEAD_Y = { mine: 2.5, enemy: 2.4 };
  const badgeTex = {};

  function badgeTexture(k) {
    if (badgeTex[k]) return badgeTex[k];
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g = cv.getContext('2d');
    const def = STATUS[k];
    g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,0.96)'; g.fill();
    g.lineWidth = 9; g.strokeStyle = '#' + ('000000' + def.col.toString(16)).slice(-6); g.stroke();
    g.font = '64px "Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#20202a'; g.fillText(def.icon, 64, 70);
    const t = new THREE.CanvasTexture(cv);
    try { t.colorSpace = THREE.SRGBColorSpace; } catch (e) { }
    badgeTex[k] = t; return t;
  }
  function statusSprite(k, y) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTexture(k), transparent: true, depthTest: false, depthWrite: false }));
    sp.scale.set(0.9, 0.9, 1);
    sp.position.set(0, y, 0.02);
    sp.renderOrder = 9;
    return sp;
  }
  /* 머리 위 배지 + HP HUD 배지 갱신 */
  function refreshStatusView() {
    ['mine', 'enemy'].forEach(function (side) {
      const grp = side === 'mine' ? battle.pSprite : battle.eSprite;
      if (grp) {
        const old = grp.userData.stBadge;
        if (old) { grp.remove(old); grp.userData.stBadge = null; }
        const st = battle.st && battle.st[side];
        if (st && STATUS[st.k]) {
          const b = statusSprite(st.k, HEAD_Y[side]);
          grp.add(b); grp.userData.stBadge = b;
        }
      }
      const el2 = document.getElementById(side === 'mine' ? 'bt-mst' : 'bt-est');
      if (el2) {
        const st = battle.st && battle.st[side];
        if (st && STATUS[st.k]) {
          el2.textContent = STATUS[st.k].icon + ' ' + st.k;
          el2.setAttribute('data-st', st.k);
          el2.style.display = '';
          el2.title = st.k + (st.turns ? ' (' + st.turns + '턴)' : '');
        } else {
          el2.textContent = ''; el2.removeAttribute('data-st'); el2.style.display = 'none';
        }
      }
    });
  }
  function refreshStatusHud() {
    ['mine', 'enemy'].forEach(function (side) {
      const el2 = document.getElementById(side === 'mine' ? 'bt-mst' : 'bt-est');
      if (!el2) return;
      const st = battle.st && battle.st[side];
      if (st && STATUS[st.k]) {
        el2.textContent = STATUS[st.k].icon + ' ' + st.k;
        el2.setAttribute('data-st', st.k);
        el2.style.display = '';
        el2.title = st.k + (st.turns ? ' (' + st.turns + '턴)' : '');
      } else {
        el2.textContent = ''; el2.removeAttribute('data-st'); el2.style.display = 'none';
      }
    });
  }
  function setStatus(side, k) {
    if (!STATUS[k]) return false;
    if (!battle.st) battle.st = { mine: null, enemy: null };
    if (battle.st[side]) return false;                       // 한 번에 하나만
    battle.st[side] = { k: k, turns: (k === '수면' || k === '얼음') ? 2 + rnd(2) : k === '혼란' ? 2 + rnd(3) : 0 };
    refreshStatusView();
    const grp = side === 'mine' ? battle.pSprite : battle.eSprite;
    if (grp && battle.scene) {
      const p = grp.position.clone(); p.y += HEAD_Y[side] - 0.2;
      burstFx(p, STATUS[k].col, 10, true);
    }
    return true;
  }
  function clearStatus(side) {
    if (!battle.st) return;
    battle.st[side] = null;
    refreshStatusView();
  }
  function statusName(side) {
    if (side === 'mine') return (ensureMon() || {}).name || '내 포켓몬';
    return battle.enemy ? battle.enemy.name : '상대';
  }
  /* 행동 가능 여부 — 막히면 {skip, msg, self} 를 돌려준다 */
  function tryAct(side) {
    if (!battle.st || !battle.st[side]) return null;
    const st = battle.st[side];
    const nm = statusName(side);
    const mon = side === 'mine' ? ensureMon() : battle.enemy;
    const maxHp = (mon && mon.maxHp) || 30;
    if (st.k === '독' || st.k === '화상') return null;        // 턴 끝에 피해
    if (st.k === '마비') {
      if (Math.random() < 0.28) return { skip: true, msg: nm + '은(는) 몸이 저려서 움직일 수 없다!' };
      return null;
    }
    if (st.k === '수면') {
      st.turns--;
      if (st.turns <= 0) { clearStatus(side); return { skip: true, msg: nm + '은(는) 잠에서 깼다!' }; }
      return { skip: true, msg: nm + '은(는) 새근새근 잠들어 있다…' };
    }
    if (st.k === '얼음') {
      if (Math.random() < 0.3) { clearStatus(side); return { skip: true, msg: nm + '의 얼음이 녹았다!' }; }
      return { skip: true, msg: nm + '은(는) 얼어붙어 움직일 수 없다!' };
    }
    if (st.k === '혼란') {
      st.turns--;
      if (st.turns <= 0) { clearStatus(side); return { skip: true, msg: nm + '의 혼란이 풀렸다!' }; }
      if (Math.random() < 0.34) {
        const dmg = Math.max(2, Math.round(maxHp / 10 + Math.random() * 3));
        return { skip: true, self: dmg, msg: nm + '은(는) 혼란에 빠져 스스로를 공격했다!' };
      }
      return null;
    }
    return null;
  }
  /* 맞은 쪽에 상태이상 판정 */
  function tryInflict(side, mv, type, boosted, eff) {
    const tgt = side === 'enemy' ? battle.enemy : ensureMon();
    if (!tgt || tgt.hp <= 0 || (eff != null && eff <= 0)) return null;
    if (battle.st && battle.st[side]) return null;
    const sig = STATUS_MOVE[mv && mv[0]];
    const roll = sig || STATUS_TYPE[type];
    if (!roll) return null;
    const p = clamp(roll[1] * (boosted ? 1.35 : 1), 0, .95);
    if (Math.random() >= p) return null;
    if (!setStatus(side, roll[0])) return null;
    return { k: roll[0], msg: tgt.name + '은(는) ' + roll[0] + ' 상태가 되었다!' };
  }
  /* 턴 끝 — 독·화상 지속 피해 */
  function endOfTurnBody() {
    const m = ensureMon(), e = battle.enemy;
    if (!e) { battle.busy = false; renderBattleMenu('main'); return; }
    const hits = [];
    [['enemy', e], ['mine', m]].forEach(function (pair) {
      const side = pair[0], mon = pair[1];
      const st = battle.st && battle.st[side];
      if (!st || (st.k !== '독' && st.k !== '화상')) return;
      if (!(mon.hp > 0)) return;
      const dmg = Math.max(1, Math.round((mon.maxHp || 30) / (st.k === '독' ? 14 : 12)));
      mon.hp = Math.max(0, mon.hp - dmg);
      hits.push({ side: side, msg: mon.name + '은(는) ' + st.k + ' 피해를 입었다! (-' + dmg + ')' });
      const grp = side === 'mine' ? battle.pSprite : battle.eSprite;
      if (grp && battle.scene) { const p = grp.position.clone(); p.y += 1.1; burstFx(p, STATUS[st.k].col, 9, true); hitFlash(grp); }
    });
    updateBattleHUD();
    if (!hits.length) { battle.busy = false; renderBattleMenu('main'); return; }
    let i = 0;
    const step = function () {
      if (i < hits.length) { BMSG().textContent = hits[i].msg; i++; setTimeout(step, 850); return; }
      if (e.hp <= 0) { setTimeout(winBattle, 550); return; }
      if (m.hp <= 0) { setTimeout(loseBattle, 550); return; }
      battle.busy = false; renderBattleMenu('main');
    };
    step();
  }

  /* ══════════ 타입별 공격 연출 — 공용 도구 ══════════
     · 지오메트리·재질은 캐시해 재사용한다(배틀을 수백 번 해도 GPU 메모리가 늘지 않는다)
     · 사라질 때는 크기를 줄여 없애므로 재질을 공유할 수 있고, 개별 재질(f.ownMat)만 dispose 한다 */
  const FXC = { geo: {}, mat: {} };
  const _vA = new THREE.Vector3(), _vB = new THREE.Vector3(), _UP = new THREE.Vector3(0, 1, 0);
  function fxGeo(key, make) { let g = FXC.geo[key]; if (!g) { g = FXC.geo[key] = make(); } return g; }
  const SHAPES = {
    orb: function () { return new THREE.SphereGeometry(1, 10, 8); },
    loworb: function () { return new THREE.SphereGeometry(1, 7, 5); },
    shard: function () { return new THREE.ConeGeometry(1, 2.2, 5); },
    spike: function () { return new THREE.ConeGeometry(1, 2.6, 4); },
    leaf: function () { return new THREE.PlaneGeometry(1, 1); },
    rock: function () { return new THREE.DodecahedronGeometry(1, 0); },
    metal: function () { return new THREE.OctahedronGeometry(1, 0); },
    ring: function () { return new THREE.TorusGeometry(1, 0.055, 6, 26); },
    pillar: function () { return new THREE.ConeGeometry(1, 1, 10, 1, true); },
    beam: function () { return new THREE.CylinderGeometry(1, 1, 1, 8, 1, true); },
    claw: function () { return new THREE.PlaneGeometry(1, 1); },
    smoke: function () { return new THREE.SphereGeometry(1, 8, 6); }
  };
  function basicMat(col, op, both) {
    const o = op == null ? .95 : op;
    const key = col + '/' + o + '/' + (both ? 1 : 0);
    let m = FXC.mat[key];
    if (!m) m = FXC.mat[key] = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, side: both ? THREE.DoubleSide : THREE.FrontSide, depthWrite: false });
    return m;
  }
  function glowMat(col, op) {
    const o = op == null ? .9 : op;
    const key = 'g' + col + '/' + o;
    let m = FXC.mat[key];
    if (!m) m = FXC.mat[key] = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending });
    return m;
  }
  function shapeMesh(shape, col, op, glow) {
    return new THREE.Mesh(fxGeo(shape, SHAPES[shape] || SHAPES.orb), glow ? glowMat(col, op) : basicMat(col, op));
  }
  /* 스스로 투명도가 변해야 하는 큰 조각은 재질을 복제해 쓴다(사라질 때 dispose) */
  function ownMesh(shape, col, op, glow) {
    const m = shapeMesh(shape, col, op, glow);
    m.material = m.material.clone();
    return m;
  }
  function addFx(obj, life, kind, extra) {
    if (!battle.scene) return null;
    battle.scene.add(obj);
    const f = Object.assign({ obj: obj, life: life, max: life, kind: kind, bs: obj.scale.x, bv: obj.scale.clone() }, extra || {});
    battle.fxList.push(f);
    return f;
  }
  function fxFly(obj, from, to, life, opt) {
    opt = opt || {};
    obj.position.copy(from);
    return addFx(obj, life, 'fly', {
      from: from.clone(), to: to.clone(), arc: opt.arc == null ? 1.6 : opt.arc,
      spin: opt.spin || 0, delay: opt.delay || 0, fade: opt.fade !== false,
      shrink: opt.shrink !== false, spinAxis: opt.spinAxis || 'z'
    });
  }
  /* 빔 — 굵기가 살아 있는 동안 부풀었다 줄어드는 원기둥 */
  function fxBeam(from, to, col, width, life, glow) {
    const dir = _vA.copy(to).sub(from); const len = dir.length() || .01;
    const beam = shapeMesh('beam', col, glow === false ? .8 : .55, glow !== false);
    beam.scale.set(width, len, width);
    beam.position.copy(from).add(to).multiplyScalar(.5);
    beam.quaternion.setFromUnitVectors(_UP, dir.normalize());
    return addFx(beam, life || .5, 'beam');
  }
  function fxRing(pos, col, r, life, ground, glow) {
    const ring = shapeMesh('ring', col, glow === false ? .42 : .3, glow !== false);
    ring.scale.setScalar(r);
    ring.position.copy(pos);
    if (ground) ring.rotation.x = Math.PI / 2;
    return addFx(ring, life || .55, 'ring');
  }
  function fxFlash(color) {
    const box = document.getElementById('v3-battle');
    if (!box) return;
    const d = document.createElement('div');
    d.className = 'bt-flash'; d.style.background = color;
    box.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 340);
  }
  function fxQuake() {
    const box = document.getElementById('v3-battle');
    if (!box) return;
    box.classList.remove('bt-quake');
    void box.offsetWidth;
    box.classList.add('bt-quake');
    setTimeout(function () { box.classList.remove('bt-quake'); }, 320);
  }
  function hexA(col, a) { return 'rgba(' + ((col >> 16) & 255) + ',' + ((col >> 8) & 255) + ',' + (col & 255) + ',' + a + ')'; }

  /* ══════════ 테라스탈 — 결정 광택 + 타입별 테라 크라운 ══════════ */
  const TERA_COL = {
    '노말': 0xCFC8B4, '불꽃': 0xF2603A, '물': 0x3A9AE8, '풀': 0x5FBF52, '전기': 0xF2D03C,
    '얼음': 0x8FE0F0, '격투': 0xD0603A, '독': 0xA050C0, '땅': 0xC8A050, '비행': 0x8FB8E8,
    '에스퍼': 0xE060A8, '벌레': 0x9ABF3A, '바위': 0xB0A080, '고스트': 0x7A5AA8, '드래곤': 0x6A5AC8,
    '악': 0x6A4A5A, '강철': 0x9AA8B8, '요정': 0xF0A0C8
  };
  const TERA_EN = {
    '노말': 'Normal', '불꽃': 'Fire', '물': 'Water', '풀': 'Grass', '전기': 'Electric',
    '얼음': 'Ice', '격투': 'Fighting', '독': 'Poison', '땅': 'Ground', '비행': 'Flying',
    '에스퍼': 'Psychic', '벌레': 'Bug', '바위': 'Rock', '고스트': 'Ghost', '드래곤': 'Dragon',
    '악': 'Dark', '강철': 'Steel', '요정': 'Fairy'
  };
  function gemMat(col) { return new THREE.MeshBasicMaterial({ color: col }); }
  function glassGem(col, op) { return new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op || 0.55, blending: THREE.AdditiveBlending, depthWrite: false }); }
  /* 타입별 테라 크라운 — 머리 위에 뜨는 보석 왕관 */
  function teraCrown(type) {
    const g = new THREE.Group();
    const col = TERA_COL[type] || 0xCFE8FF;
    const gold = E3D.toon(0xF2DE9A);
    /* 왕관 띠 */
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.11, 14, 1, true), gold);
    band.position.y = 0.055; g.add(band);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.022, 6, 18), gold);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.11; g.add(rim);
    const add = function (m, x, y, z) { m.position.set(x || 0, y || 0, z || 0); g.add(m); return m; };
    const gem = function (r, x, y, z, mat) { return add(new THREE.Mesh(new THREE.OctahedronGeometry(r || 0.1, 0), mat || gemMat(col)), x, y, z); };
    const glow = function (r, x, y, z) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: E3D.roundRectTex ? null : null }));
      return null;
    };
    if (type === '전기') {
      [-0.16, 0.16].forEach(function (x) {
        const bulb = add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), glassGem(0xFFF6B0, 0.9)), x, 0.28, 0);
        add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.12, 8), gemMat(0xE8D060)), x, 0.15, 0);
        const bolt = add(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 4), gemMat(0xFFE86A)), x, 0.42, 0);
        bolt.rotation.z = x > 0 ? 0.4 : -0.4;
      });
    } else if (type === '불꽃') {
      [-0.17, 0, 0.17].forEach(function (x, i) {
        add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.16 + i * 0.06, 8), gold), x, 0.18 + i * 0.03, 0);
        const fl = add(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 8), glassGem(i === 1 ? 0xFFD24A : 0xFF7A32, 0.95)), x, 0.36 + i * 0.05, 0);
        fl.rotation.z = (i - 1) * 0.25;
      });
    } else if (type === '물') {
      add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 20), gemMat(0x8FD8FF)), 0, 0.16, 0).rotation.x = Math.PI / 2;
      const drop = add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), glassGem(0x6AC8FF, 0.92)), 0, 0.36, 0);
      drop.scale.set(1, 1.25, 1);
      const tip = add(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 10), glassGem(0xBFEBFF, 0.9)), 0, 0.5, 0);
      tip.rotation.x = Math.PI;
    } else if (type === '풀') {
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2;
        const p = add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), glassGem(i % 2 ? 0x8FE070 : 0x5FBF52, 0.92)), Math.cos(a) * 0.16, 0.26, Math.sin(a) * 0.16);
        p.scale.set(1, 0.55, 1);
      }
      add(new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), gemMat(0xFFE86A)), 0, 0.29, 0);
      const leaf = add(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 6), gemMat(0x4FA85A)), 0.18, 0.34, 0);
      leaf.rotation.z = -0.5;
    } else if (type === '얼음') {
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        const sp = add(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.26, 0.035), glassGem(0xC8F4FF, 0.95)), 0, 0.30, 0);
        sp.rotation.set(0, 0, a);
        sp.position.set(0, 0.30, 0);
        sp.translateY(0.13);
      }
      add(new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), gemMat(0xE8FBFF)), 0, 0.30, 0);
    } else if (type === '드래곤') {
      [-1, 1].forEach(function (s) {
        const horn = add(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 6), gemMat(0x8A6AE8)), s * 0.2, 0.32, 0);
        horn.rotation.z = s * 0.35;
      });
      add(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 6), gemMat(0xE8D8FF)), 0, 0.3, 0.1).rotation.x = 0.4;
      add(new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), gemMat(0x6A5AC8)), 0, 0.2, -0.12);
    } else if (type === '에스퍼') {
      const orb = add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), glassGem(0xE88AC8, 0.85)), 0, 0.32, 0);
      add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), gemMat(0x3A1A3A)), 0, 0.32, 0.12);
      add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 18), gemMat(0xF2D44F)), 0, 0.32, 0).rotation.x = 1.2;
    } else if (type === '요정') {
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        const sp = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), glassGem(i % 2 ? 0xFFC8E8 : 0xFFF0F8, 0.95)), Math.cos(a) * 0.18, 0.26 + (i % 2) * 0.05, Math.sin(a) * 0.18);
        sp.scale.set(1, 1.5, 1);
      }
      add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), gemMat(0xFFF6A8)), 0, 0.34, 0);
    } else if (type === '강철') {
      const gear = add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12), gemMat(0xC8D4DE)), 0, 0.28, 0);
      gear.rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.1), gemMat(0xE8F0F8)), Math.cos(a) * 0.18, 0.28 + Math.sin(a) * 0.18, 0);
      }
      add(new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), gemMat(0x8FA8C0)), 0, 0.28, 0.08);
    } else if (type === '고스트') {
      const wisp = add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), glassGem(0xA88AD8, 0.8)), 0, 0.3, 0);
      wisp.scale.set(1, 1.2, 1);
      add(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 8), glassGem(0x7A5AA8, 0.7)), 0, 0.44, 0).rotation.x = Math.PI;
      add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), gemMat(0xF2E86A)), 0, 0.3, 0.12);
    } else if (type === '악') {
      [-1, 1].forEach(function (s) {
        const horn = add(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 5), gemMat(0x8A5A6A)), s * 0.17, 0.3, 0);
        horn.rotation.z = s * 0.5;
      });
      add(new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), gemMat(0xE8607A)), 0, 0.2, 0.08);
    } else if (type === '격투') {
      [-1, 1].forEach(function (s) {
        add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), gemMat(0xE0876A)), s * 0.17, 0.28, 0);
        add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.12), gemMat(0xF2E0C0)), s * 0.17, 0.19, 0);
      });
    } else if (type === '독') {
      for (let i = 0; i < 3; i++) {
        const a = i / 3 * Math.PI * 2;
        const b = add(new THREE.Mesh(new THREE.SphereGeometry(0.09 + i * 0.01, 10, 8), glassGem(0xC87AD8, 0.85)), Math.cos(a) * 0.14, 0.22 + i * 0.07, Math.sin(a) * 0.14);
      }
      add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), gemMat(0x7A3A8A)), 0, 0.42, 0);
    } else if (type === '바위') {
      [[-0.14, 0.24], [0.1, 0.28], [0.2, 0.2]].forEach(function (o, i) {
        const rk = add(new THREE.Mesh(new THREE.DodecahedronGeometry(0.1, 0), gemMat(0xC8B48A)), o[0], o[1], 0);
        rk.scale.set(1, 1.3, 1); rk.rotation.z = i;
      });
    } else if (type === '땅') {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.1, 10), gemMat(0xD8B070)), 0, 0.18, 0);
      add(new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), gemMat(0xB08A4A)), 0, 0.3, 0);
      add(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 6), gemMat(0x8A6A3A)), -0.16, 0.26, 0).rotation.z = 0.5;
    } else if (type === '벌레') {
      [-1, 1].forEach(function (s) {
        const w = add(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 5), glassGem(0xB8D860, 0.9)), s * 0.17, 0.28, 0);
        w.rotation.z = s * 1.1;
      });
      add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), gemMat(0xE8F09A)), 0, 0.22, 0);
    } else if (type === '비행') {
      [-1, 1].forEach(function (s) {
        const w = add(new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 4), glassGem(0xCFE8FF, 0.9)), s * 0.2, 0.28, 0);
        w.rotation.z = s * 1.25;
      });
      add(new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), gemMat(0x8FB8E8)), 0, 0.22, 0);
    } else {
      /* 노말 · 그 밖 — 보석 다이아 */
      const d = add(new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), gemMat(col)), 0, 0.28, 0);
      d.scale.set(1, 1.4, 1);
      add(new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), gemMat(0xFFFFFF)), 0, 0.4, 0);
    }
    /* 왕관 자체의 반짝임 */
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.scale.set(1.0, 1.0, 1); halo.position.set(0, 0.28, 0); g.add(halo);
    g.userData.type = type;
    return g;
  }
  let _glowTex = null;
  function glowTex() {
    if (_glowTex) return _glowTex;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g2 = c.getContext('2d');
    const rg = g2.createRadialGradient(64, 64, 4, 64, 64, 62);
    rg.addColorStop(0, 'rgba(255,255,255,.95)');
    rg.addColorStop(0.45, 'rgba(255,255,255,.35)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g2.fillStyle = rg; g2.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    _glowTex = t; return t;
  }
  function clearTeraLook() {
    if (battle.tera.look && battle.tera.look.parent) battle.tera.look.parent.remove(battle.tera.look);
    battle.tera.look = null;
  }
  /* 테라스탈한 포켓몬 — 결정 광택 · 파편 궤도 · 오라 */
  function applyTeraLook(sprite, type) {
    if (!sprite || !battle.scene) return;
    clearTeraLook();
    const col = TERA_COL[type] || 0xCFE8FF;
    const h = (sprite.userData && sprite.userData.h) || 2.4;
    const wrap = new THREE.Group();
    wrap.position.set(0, 0, 0);
    sprite.add(wrap);
    battle.tera.look = wrap;
    /* 머리 위 테라 크라운 */
    const crown = teraCrown(type);
    crown.position.set(0, h * 0.80, 0);
    crown.scale.setScalar(1.4);
    wrap.add(crown);
    battle.tera.crown = crown;
    /* 결정 광택 — 같은 일러스트를 가산 합성으로 겹쳐 유리처럼 빛나게 */
    const base = sprite.userData && sprite.userData.sprite;
    const map = base && base.material ? base.material.map : null;
    if (map) {
      const sh = new THREE.Sprite(new THREE.SpriteMaterial({ map: map, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xD8F4FF }));
      sh.scale.set(h * 1.05, h * 1.05, 1); sh.center.set(0.5, 0.02);
      wrap.add(sh);
      battle.tera.sheen = sh;
    }
    /* 결정 파편 궤도 */
    const orbit = new THREE.Group();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.07 + (i % 3) * 0.02, 0), glassGem(col, 0.85));
      shard.position.set(Math.cos(a) * (h * 0.34), h * (0.25 + (i % 5) * 0.12), Math.sin(a) * (h * 0.34));
      shard.userData.a = a;
      orbit.add(shard);
    }
    wrap.add(orbit);
    battle.tera.orbit = orbit;
    /* 발밑 오라 링 */
    const aura = new THREE.Mesh(new THREE.TorusGeometry(h * 0.3, 0.05, 8, 28), glassGem(col, 0.8));
    aura.rotation.x = Math.PI / 2; aura.position.y = 0.06;
    wrap.add(aura);
    battle.tera.aura = aura;
  }
  /* 테라스탈 순간 — 결정이 깨지며 터지는 빛 */
  function teraBurst(sprite, type) {
    if (!battle.scene || !sprite) return;
    const col = TERA_COL[type] || 0xCFE8FF;
    const base = sprite.position.clone(); base.y += 1.1;
    for (let i = 0; i < 26; i++) {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.08 + Math.random() * 0.08, 0), glassGem(i % 3 ? col : 0xFFFFFF, 0.9));
      shard.position.copy(base);
      const dir = new THREE.Vector3((Math.random() - .5) * 2, Math.random() * 1.4, (Math.random() - .5) * 2).normalize();
      fxFly(shard, base, base.clone().add(dir.multiplyScalar(1.6)), 0.7 + Math.random() * 0.3, { arc: 0.5, spin: 6, delay: i * 0.012 });
    }
    for (let i = 0; i < 2; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6 + i * 0.3, 0.07, 8, 30), glassGem(i ? 0xFFFFFF : col, 0.85));
      ring.rotation.x = Math.PI / 2; ring.position.copy(base); ring.position.y -= 0.9;
      addFx(ring, 0.75 + i * 0.15, 'ring');
    }
    /* 화면 플래시 */
    try {
      const fl = el('div', 'tera-flash'); fl.id = 'tera-flash';
      stage.appendChild(fl);
      setTimeout(function () { if (fl.parentNode) fl.parentNode.removeChild(fl); }, 620);
    } catch (e) { }
  }
  function teraTypeOf(m) {
    if (m && m.teraType) return m.teraType;
    const t = ((PBY(m && m.id) || {}).type) || ['노말'];
    return t[0];
  }
  function terastallize() {
    if (battle.busy || battle.tera.used || !battle.active) return;
    try { v3Ensure5(); } catch (e5t) { }
    if (!PS.teraUnlock) {
      toast('💎 테라스탈은 🎓 아카데미 테라스탈 실습을 마치면 쓸 수 있어요 — 📘 이야기 버튼에서 실습을 시작해요');
      return;
    }
    const m = ensureMon();
    const type = teraTypeOf(m);
    battle.tera.used = true; battle.tera.mine = true; battle.tera.type = type;
    bump('tera'); bumpKey('teraType', type);
    m.teraType = type;
    battle.busy = true;
    try { window.VIB && VIB.play('violet', 'weak'); } catch (eV) { }
    BMSG().textContent = '💎 ' + m.name + '이(가) 테라스탈! ' + type + ' 타입의 힘!';
    teraBurst(battle.pSprite, type);
    try { battleHitStop(0.055); battleZoomPulse(1.0); } catch (eTZ7) { }
    applyTeraLook(battle.pSprite, type);
    const st = $('#bt-mst'); if (st) { st.style.display = ''; st.textContent = '💠'; }
    save();
    setTimeout(function () { battle.busy = false; renderBattleMenu('main'); }, 1500);
  }
  function teraTick(dt) {
    const T = battle.tera;
    if (!T || !T.look) return;
    T.t = (T.t || 0) + dt;
    if (T.crown) { T.crown.rotation.y += dt * 0.9; T.crown.position.y = (((battle.pSprite && battle.pSprite.userData.h) || 2.4) * 0.80) + 0.05 + Math.sin(T.t * 2.2) * 0.05; }
    if (T.sheen) T.sheen.material.opacity = 0.28 + Math.sin(T.t * 5.0) * 0.16;
    if (T.orbit) {
      T.orbit.rotation.y += dt * 0.8;
      T.orbit.children.forEach(function (s, i) { s.rotation.y += dt * 2; s.position.y += Math.sin(T.t * 2 + i) * 0.0016; });
    }
    if (T.aura) { T.aura.material.opacity = 0.45 + Math.sin(T.t * 3.4) * 0.22; T.aura.scale.setScalar(1 + Math.sin(T.t * 2.6) * 0.04); }
  }

  /* ══════════ 기술 이펙트 — 18속성 × 위력·유형 ══════════
     · 위력(power)으로 4단계(약함·중간·강함·최강)를 정하고, boosted(효과가 굉장했다)면 한 단계 더.
     · 기술 이름으로 유형을 나눈다 — 단발(shot)·연타(multi)·광선(beam)·대폭발(blast)·돌진(lunge)·변화(status).
     · 같은 속성의 비슷한 기술은 같은 계열로 그리되, 단계가 오르면 개수·크기·궤적·충격파·흔들림이 확실히 커진다. */
  const FX_STYLE = {
    '격투': 'lunge', '노말': 'lunge',
    '불꽃': 'shot', '물': 'shot', '풀': 'shot', '전기': 'shot', '얼음': 'shot',
    '악': 'shot', '고스트': 'shot', '에스퍼': 'shot', '요정': 'shot', '독': 'shot', '땅': 'shot',
    '바위': 'shot', '비행': 'shot', '벌레': 'shot', '드래곤': 'shot', '강철': 'shot'
  };
  const FX_T = {
    '노말': { c1: 0xD8D0BC, c2: 0xFFF4DC, shape: 'orb', arc: 1.2, spin: 0, sz: 1.0 },
    '격투': { c1: 0xD8624A, c2: 0xFFB07A, shape: 'orb', arc: .9, spin: 0, sz: 1.15 },
    '비행': { c1: 0x8FC0F0, c2: 0xEAF9FF, shape: 'leaf', arc: .6, spin: 1.8, sz: .95 },
    '독': { c1: 0xA45AC8, c2: 0xE48AF0, shape: 'orb', arc: 2.2, spin: 0, sz: .95 },
    '땅': { c1: 0xC89A50, c2: 0xF2D08A, shape: 'rock', arc: 2.0, spin: 2.2, sz: 1.05 },
    '바위': { c1: 0xA89070, c2: 0xE4C89E, shape: 'rock', arc: 2.1, spin: 2.4, sz: 1.2 },
    '벌레': { c1: 0x9AC04A, c2: 0xDCF48E, shape: 'orb', arc: 1.4, spin: 0, sz: .7 },
    '고스트': { c1: 0x7A6AA8, c2: 0xCBAEF4, shape: 'orb', arc: 1.6, spin: 0, sz: 1.0 },
    '강철': { c1: 0xB8C4D0, c2: 0xFFFFFF, shape: 'metal', arc: .9, spin: 3.2, sz: .95 },
    '불꽃': { c1: 0xFF6A2A, c2: 0xFFD24A, shape: 'orb', arc: 1.5, spin: 0, sz: 1.1 },
    '물': { c1: 0x3A8FD8, c2: 0xA8E8FF, shape: 'orb', arc: 2.2, spin: 0, sz: 1.0 },
    '풀': { c1: 0x54B84A, c2: 0xBAF08C, shape: 'leaf', arc: 1.0, spin: 2.6, sz: 1.0 },
    '전기': { c1: 0xF2C43C, c2: 0xFFFAC8, shape: 'shard', arc: .6, spin: 2.0, sz: .8 },
    '에스퍼': { c1: 0xE878B8, c2: 0xFFC8E8, shape: 'ring', arc: .25, spin: 1.4, sz: 1.0 },
    '얼음': { c1: 0x8AD8E8, c2: 0xEAFEFF, shape: 'shard', arc: 1.1, spin: 2.4, sz: 1.0 },
    '드래곤': { c1: 0x7A5AD0, c2: 0xDCC4FF, shape: 'orb', arc: 1.2, spin: 0, sz: 1.15 },
    '악': { c1: 0x6A4A5A, c2: 0xB48CC8, shape: 'claw', arc: .8, spin: 1.2, sz: 1.1 },
    '요정': { c1: 0xF0A0C8, c2: 0xFFE4F2, shape: 'orb', arc: 1.4, spin: 0, sz: .9 }
  };
  const FX_CNT = [0, 2, 5, 9, 14];      /* 단계별 투사체 수 */
  const FX_SZ = [0, .72, 1.0, 1.35, 1.8]; /* 단계별 크기 배율 */
  const FX_BURST = [0, 10, 16, 26, 36];
  function fxTierOf(power, boosted) {
    const pw = power == null ? 40 : power;
    let t = pw >= 100 ? 4 : pw >= 75 ? 3 : pw >= 45 ? 2 : 1;
    if (boosted) t = Math.min(4, t + 1);
    return t;
  }
  function fxStyleOf(power, name) {
    if (!power) return 'status';
    if (/대폭발|자폭|폭발|블라스트|오버히트|불대문자|불대포|역린/.test(name)) return 'blast';
    if (/연속|연타|더블|트리플|무한|연격|연사|구르기|회오리불꽃|꼬리흔들기/.test(name)) return 'multi';
    if (/빔|광선|레이저|스피어|사이코|파동|소닉|히트스탬프X|기합구슬/.test(name)) return 'beam';
    return null;
  }
  /* 시전 순간 — 발밑에서 속성 기운이 모인다 */
  function fxCharge(from, T, tier) {
    const g = shapeMesh('loworb', T.c2, .55, true);
    g.position.copy(from); g.position.y -= .55;
    g.scale.setScalar(.16 + .04 * tier);
    addFx(g, .24, 'grow', { grow: 1.0 });
    fxRing(from.clone().setY(from.y - .95), T.c2, .3 + .05 * tier, .38, true, true);
  }
  /* 단발·연타 — 투사체 여러 개가 날아가 목표에서 터진다 */
  function fxShot(from, to, T, tier, multi) {
    const n = multi ? FX_CNT[tier] + 4 : FX_CNT[tier];
    const sz = FX_SZ[tier] * T.sz;
    const gap = multi ? .022 : Math.max(.012, .05 - tier * .006);
    for (let i = 0; i < n; i++) {
      const big = !multi && tier >= 3 && i === 0;
      const shape = T.shape;
      const m = shapeMesh(shape, (i % 3 === 2 ? T.c2 : T.c1), .95, tier >= 3 && i % 2 === 0);
      let s;
      if (shape === 'leaf' || shape === 'claw') s = [.34 * sz * (big ? 1.8 : 1), .2 * sz * (big ? 1.8 : 1), 1];
      else if (shape === 'shard' || shape === 'spike') s = [.1 * sz * (big ? 1.7 : 1), .17 * sz * (big ? 1.8 : 1), .1 * sz * (big ? 1.7 : 1)];
      else if (shape === 'rock' || shape === 'metal') s = [.17 * sz * (big ? 1.9 : 1), .16 * sz, .16 * sz];
      else if (shape === 'ring') s = [.22 * sz, .22 * sz, .22 * sz];
      else s = [.13 * sz * (big ? 2.4 : (multi ? .7 : 1)), .13 * sz * (big ? 2.4 : (multi ? .7 : 1)), .13 * sz * (big ? 2.4 : (multi ? .7 : 1))];
      m.scale.set(s[0], s[1], s[2]);
      if (shape === 'shard' || shape === 'spike' || shape === 'metal') m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      if (shape === 'leaf' || shape === 'claw' || shape === 'ring') m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      const st = from.clone().add(new THREE.Vector3((Math.random() - .5) * .5, (Math.random() - .5) * .5, (Math.random() - .5) * .3));
      const en = to.clone().add(new THREE.Vector3((Math.random() - .5) * (1.0 + tier * .32), (Math.random() - .4) * (1.0 + tier * .28), (Math.random() - .5) * .6));
      fxFly(m, st, en, (multi ? .3 : .42) + Math.random() * .2, {
        arc: T.arc * (multi ? .5 : 1) * (.6 + Math.random() * .8),
        spin: T.spin * (multi ? 1.6 : 1), delay: i * gap, fade: true
      });
    }
  }
  /* 광선 — 굵은 줄기 + 지나가는 고리 + 끝의 폭발 */
  function fxBeamCast(from, to, T, tier) {
    const w = .16 + .05 * tier;
    fxBeam(from, to, T.c1, w * 1.35, .5);
    fxBeam(from, to, T.c2, w * .6, .45);
    const dir = _vA.copy(to).sub(from), L = dir.length() || 1;
    for (let i = 0; i < 3 + tier; i++) {
      const t = (i + 1) / (4 + tier);
      const p = from.clone().lerp(to, t);
      const r = shapeMesh('ring', T.c2, .85, true);
      r.scale.setScalar(.25 + .1 * tier);
      r.position.copy(p);
      r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize());
      addFx(r, .28, 'shrink', { delay: .06 + t * .3 });
    }
    for (let i = 0; i < 6 + tier * 3; i++) {
      const s = shapeMesh('loworb', i % 2 ? T.c2 : T.c1, .9, true);
      s.scale.setScalar(.05 + Math.random() * .07);
      const p = from.clone().lerp(to, Math.random());
      s.position.copy(p).add(new THREE.Vector3((Math.random() - .5) * .9, (Math.random() - .5) * .9, (Math.random() - .5) * .5));
      addFx(s, .2 + Math.random() * .25, 'shrink', { delay: Math.random() * .3 });
    }
    void L;
  }
  /* 대폭발 — 거대 화구·충격파·파편, 화면이 크게 흔들린다 */
  function fxBlastCast(from, to, T, tier) {
    const sz = FX_SZ[tier] * T.sz;
    const core = ownMesh('orb', T.c1, .5, true);
    core.position.copy(to); core.scale.setScalar(.4);
    addFx(core, .5, 'grow', { grow: 1.0 + tier * .2, ownMat: true });
    const shell = ownMesh('orb', T.c2, .34, false);
    shell.position.copy(to); shell.scale.setScalar(.3);
    addFx(shell, .6, 'grow', { grow: 1.6 + tier * .3, ownMat: true });
    for (let i = 0; i < 2; i++) {
      fxRing(to.clone().setY(Math.max(to.y - 1.1, .12)), T.c2, .7 + i * .45, .45 + i * .1, true, true);
    }
    const n = 10 + tier * 6;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, el = Math.random() * 1.2;
      const m = shapeMesh(T.shape === 'leaf' ? 'leaf' : T.shape === 'claw' ? 'claw' : 'rock', i % 2 ? T.c1 : T.c2, .95, i % 3 === 0);
      m.scale.setScalar((.1 + Math.random() * .12) * sz);
      m.position.copy(to);
      const dist = 1.2 + Math.random() * 1.8 * sz;
      const en = to.clone().add(new THREE.Vector3(Math.cos(a) * Math.cos(el) * dist, Math.sin(el) * dist * .9, Math.sin(a) * Math.cos(el) * dist));
      fxFly(m, to, en, .45 + Math.random() * .25, { arc: .2 + Math.random() * .5, spin: 4, delay: i * .008 });
    }
    burstFx(to, T.c1, FX_BURST[tier] + 8, true);
    burstFx(to, T.c2, Math.floor(FX_BURST[tier] * .6), true);
    if (T.shape !== 'leaf') { fxFlash(hexA(T.c1, .26 + .05 * tier)); fxQuake(); }
    battle.shake = Math.max(battle.shake, .9 + .1 * tier);
  }
  /* 변화 기술 — 피격 없이 기운·반짝임만 */
  function fxStatusCast(from, to, T, tier) {
    for (let i = 0; i < 2 + tier; i++) {
      const r = shapeMesh('ring', T.c2, .8, true);
      r.scale.setScalar(.3 + .12 * i);
      r.position.copy(from);
      r.rotation.x = Math.PI / 2;
      addFx(r, .7, 'shimmer', { delay: i * .09 });
    }
    for (let i = 0; i < 8 + tier * 3; i++) {
      const s = shapeMesh('loworb', i % 2 ? T.c2 : T.c1, .85, true);
      s.scale.setScalar(.04 + Math.random() * .05);
      const p = to.clone().add(new THREE.Vector3((Math.random() - .5) * 1.6, (Math.random() - .2) * 1.6, (Math.random() - .5) * .8));
      fxFly(s, p, p.clone().add(new THREE.Vector3(0, .8 + Math.random() * .6, 0)), .5 + Math.random() * .3, { arc: 0, delay: Math.random() * .4 });
    }
  }
  /* 맞은 자리 — 섬광·충격 고리·파티클 + 속성별 여파 */
  function fxImpact(to, T, tier, style) {
    const sz = FX_SZ[tier];
    const flash = ownMesh('orb', T.c2, .22, true);
    flash.position.copy(to); flash.scale.setScalar(.24 * sz);
    addFx(flash, .22, 'grow', { grow: 1.5, ownMat: true });
    fxRing(to, T.c2, (.45 + .16 * tier) * T.sz, .38, false, true);
    if (tier >= 2) fxRing(to.clone().setY(Math.max(to.y - 1.05, .12)), T.c1, (.62 + .2 * tier) * T.sz, .5, true);
    if (tier >= 3) fxRing(to, T.c2, (.8 + .22 * tier) * T.sz, .5, false);
    burstFx(to, T.c2, FX_BURST[tier], true);
    if (style !== 'blast') burstFx(to, T.c1, Math.floor(FX_BURST[tier] * .6), true);
    battle.shake = Math.max(battle.shake, .28 + .14 * tier);
  }
  /* 타입별 여파 — 같은 계열 안에서도 속성마다 다른 느낌을 더한다 */
  function fxExtra(type, to, T, tier) {
    const sz = FX_SZ[tier];
    if (type === '불꽃') {
      const pil = shapeMesh('pillar', T.c1, .45, true);
      pil.scale.set(.5 * sz, 1.7 * sz, .5 * sz);
      pil.position.copy(to); pil.position.y += .8 * sz;
      addFx(pil, .6, 'grow', { grow: .7 });
      for (let i = 0; i < 4 + tier * 2; i++) {
        const e = shapeMesh('loworb', i % 2 ? T.c2 : T.c1, .9, true);
        e.scale.setScalar(.05 + Math.random() * .06);
        e.position.copy(to).add(new THREE.Vector3((Math.random() - .5) * 1.2, (Math.random() - .5) * .6, (Math.random() - .5) * .6));
        fxFly(e, e.position.clone(), e.position.clone().add(new THREE.Vector3(0, 1.4 + Math.random(), 0)), .6 + Math.random() * .3, { arc: 0, delay: Math.random() * .3 });
      }
    } else if (type === '물') {
      for (let i = 0; i < 1 + (tier > 2 ? 1 : 0); i++) fxRing(to.clone().setY(Math.max(to.y - 1.05, .12)), T.c2, (.55 + i * .35) * sz, .5 + i * .08, true);
      for (let i = 0; i < 6 + tier * 2; i++) {
        const d = shapeMesh('loworb', T.c2, .85, false);
        d.scale.set(.07 + Math.random() * .05, .09 + Math.random() * .05, .07 + Math.random() * .05);
        d.position.copy(to);
        const a = Math.random() * 6.3;
        fxFly(d, to, to.clone().add(new THREE.Vector3(Math.cos(a) * 1.1 * sz, .8 + Math.random() * 1.2, Math.sin(a) * .7)), .45, { arc: .9 });
      }
    } else if (type === '전기') {
      for (let b = 0; b < 2 + (tier > 2 ? 1 : 0); b++) {
        let prev = to.clone().add(new THREE.Vector3((Math.random() - .5) * 1.4, 3.2 + Math.random(), 0));
        const segs = 4 + tier;
        for (let i = 1; i <= segs; i++) {
          const t = i / segs;
          const p = prev.clone().lerp(to, t);
          p.x += (Math.random() - .5) * .8; p.z += (Math.random() - .5) * .4;
          const seg = prev.clone().sub(p), L = seg.length() || .01;
          const cyl = shapeMesh('beam', i === segs ? T.c2 : T.c1, .95, true);
          cyl.scale.set(.045, L, .045);
          cyl.position.copy(prev.clone().add(p).multiplyScalar(.5));
          cyl.quaternion.setFromUnitVectors(_UP, seg.clone().normalize());
          addFx(cyl, .12 + i * .03, 'shrink');
          prev = p;
        }
      }
      fxFlash('rgba(255,246,170,.5)');
    } else if (type === '얼음') {
      for (let i = 0; i < 4 + tier; i++) {
        const a = Math.random() * 6.3, d = Math.random() * .9 * sz;
        const s = shapeMesh('spike', T.c2, .9, i % 2 === 0);
        s.scale.set(.09 * sz, (.3 + Math.random() * .35) * sz, .09 * sz);
        s.position.set(to.x + Math.cos(a) * d, to.y - 1.0, to.z + Math.sin(a) * d * .6);
        s.rotation.set((Math.random() - .5) * .4, Math.random() * 3, (Math.random() - .5) * .4);
        addFx(s, .7 + Math.random() * .2, 'grow', { grow: .5, delay: Math.random() * .15 });
      }
      const mist = shapeMesh('smoke', T.c2, .3, false);
      mist.position.copy(to); mist.scale.setScalar(.9 * sz);
      addFx(mist, .6, 'grow', { grow: .7 });
    } else if (type === '풀') {
      for (let i = 0; i < 5 + tier * 2; i++) {
        const lf = shapeMesh('leaf', i % 2 ? T.c2 : T.c1, .95, false);
        lf.scale.set(.28 * sz, .16 * sz, 1);
        lf.position.copy(to);
        lf.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        const a = Math.random() * 6.3;
        fxFly(lf, to.clone().add(new THREE.Vector3(Math.cos(a) * .2, 0, Math.sin(a) * .2)), to.clone().add(new THREE.Vector3(Math.cos(a) * 1.2 * sz, 1.2 + Math.random() * .8, Math.sin(a) * 1.2 * sz)), .55, { arc: .8, spin: 4 });
      }
    } else if (type === '고스트' || type === '악') {
      for (let i = 0; i < 3 + (tier > 2 ? 1 : 0); i++) {
        const claw = shapeMesh('claw', i % 2 ? T.c2 : T.c1, .9, false);
        claw.scale.set(1.5 * sz, .16 * sz, 1);
        claw.position.copy(to); claw.position.y += (i - 1) * .25;
        claw.rotation.z = -.7 + i * .35; claw.rotation.y = .2;
        addFx(claw, .4, 'slash', { delay: i * .05 });
      }
      const smoke = shapeMesh('smoke', T.c1, .35, false);
      smoke.position.copy(to); smoke.scale.setScalar(.8 * sz);
      addFx(smoke, .7, 'grow', { grow: .8 });
      if (type === '악') fxFlash('rgba(70,40,70,.35)');
      else fxFlash('rgba(50,30,80,.4)');
    } else if (type === '에스퍼' || type === '요정') {
      for (let i = 0; i < 3 + tier; i++) {
        const r = shapeMesh('ring', i % 2 ? T.c2 : T.c1, .8, true);
        r.scale.setScalar((.4 + i * .22) * sz);
        r.position.copy(to);
        r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), _vA.copy(to).sub((G && G.camera) ? G.camera.position : to).normalize());
        addFx(r, .5 + i * .07, 'shrink', { delay: i * .06 });
      }
      for (let i = 0; i < 10 + tier * 3; i++) {
        const sp = shapeMesh('loworb', i % 2 ? T.c2 : T.c1, .95, true);
        sp.scale.setScalar(.04 + Math.random() * .06);
        sp.position.copy(to).add(new THREE.Vector3((Math.random() - .5) * 2, (Math.random() - .5) * 2, (Math.random() - .5) * 1));
        addFx(sp, .4 + Math.random() * .3, 'shimmer', { delay: Math.random() * .2 });
      }
      if (type === '에스퍼') fxFlash('rgba(250,170,220,.3)');
    } else if (type === '독') {
      const mist = shapeMesh('smoke', T.c1, .4, false);
      mist.position.copy(to); mist.scale.setScalar(.9 * sz);
      addFx(mist, .8, 'grow', { grow: .9 });
      for (let i = 0; i < 6 + tier * 2; i++) {
        const b = shapeMesh('orb', i % 2 ? T.c2 : T.c1, .85, false);
        b.scale.setScalar(.06 + Math.random() * .07);
        b.position.copy(to);
        fxFly(b, to, to.clone().add(new THREE.Vector3((Math.random() - .5) * 1.6, .6 + Math.random() * 1.2, (Math.random() - .5) * .8)), .6, { arc: 1.2 });
      }
    } else if (type === '땅' || type === '바위') {
      for (let i = 0; i < 5 + tier * 2; i++) {
        const rk = shapeMesh('rock', i % 2 ? T.c2 : T.c1, .98, false);
        rk.scale.setScalar((.1 + Math.random() * .14) * sz);
        const a = Math.random() * 6.3;
        const start = to.clone().add(new THREE.Vector3(Math.cos(a) * 1.2, 2.2 + Math.random() * 1.4, Math.sin(a) * 1.2));
        fxFly(rk, start, to, .5 + Math.random() * .2, { arc: .3, spin: 3, delay: i * .03 });
      }
      const dust = shapeMesh('smoke', 0xC8B49A, .28, false);
      dust.position.copy(to); dust.position.y -= .8; dust.scale.setScalar(1.1 * sz);
      addFx(dust, .8, 'grow', { grow: 1.0 });
      fxQuake();
    } else if (type === '비행') {
      for (let i = 0; i < 4 + tier * 2; i++) {
        const w = shapeMesh('leaf', i % 2 ? T.c2 : T.c1, .85, false);
        w.scale.set(1.1 * sz, .06 * sz, 1);
        w.position.copy(to); w.rotation.z = (Math.random() - .5) * .8;
        addFx(w, .32, 'slash', { delay: i * .04 });
      }
    } else if (type === '벌레') {
      for (let i = 0; i < 10 + tier * 4; i++) {
        const b = shapeMesh('loworb', i % 3 ? T.c1 : T.c2, .95, false);
        b.scale.setScalar(.035 + Math.random() * .035);
        const a = Math.random() * 6.3;
        fxFly(b, to.clone().add(new THREE.Vector3(Math.cos(a) * 1.4, (Math.random() - .5) * 1.4, Math.sin(a) * 1.4)),
          to.clone().add(new THREE.Vector3(Math.cos(a) * .2, (Math.random() - .5) * .4, Math.sin(a) * .2)), .45, { arc: .6, delay: Math.random() * .25 });
      }
      const haze = shapeMesh('smoke', T.c1, .25, false);
      haze.position.copy(to); haze.scale.setScalar(.9 * sz);
      addFx(haze, .6, 'grow', { grow: .6 });
    } else if (type === '드래곤') {
      for (let i = 0; i < 4 + tier * 2; i++) {
        const s = shapeMesh('loworb', i % 2 ? T.c2 : T.c1, .95, true);
        s.scale.setScalar(.07 + Math.random() * .05);
        const t = i / (4 + tier * 2);
        const p = to.clone().add(new THREE.Vector3(Math.cos(t * 12) * .9 * sz, Math.sin(t * 12) * .7 * sz, Math.sin(t * 6) * .3));
        fxFly(s, to, p, .4, { arc: 0, delay: t * .3 });
      }
      fxFlash('rgba(160,120,240,.34)');
    } else if (type === '강철') {
      for (let i = 0; i < 6 + tier * 2; i++) {
        const m = shapeMesh('metal', i % 2 ? T.c2 : T.c1, .98, i % 3 === 0);
        m.scale.setScalar((.07 + Math.random() * .1) * sz);
        m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        const a = Math.random() * 6.3;
        fxFly(m, to.clone().add(new THREE.Vector3(Math.cos(a) * .6, 0, Math.sin(a) * .4)), to.clone().add(new THREE.Vector3(Math.cos(a) * 1.5 * sz, .6 + Math.random(), Math.sin(a) * .9)), .45, { arc: .4, spin: 5 });
      }
      fxFlash('rgba(235,245,255,.35)');
    } else if (type === '노말' || type === '격투') {
      const dust = shapeMesh('smoke', 0xE8DFC8, .25, false);
      dust.position.copy(to); dust.position.y -= .9; dust.scale.setScalar(.8 * sz);
      addFx(dust, .6, 'grow', { grow: 1.1 });
      for (let i = 0; i < 3 + tier; i++) {
        const st = shapeMesh('leaf', T.c2, .85, false);
        st.scale.set(.5 * sz, .07 * sz, 1);
        st.position.copy(to);
        st.rotation.z = Math.random() * 3;
        addFx(st, .28, 'slash', { delay: i * .03 });
      }
    }
  }
  /* 물리 기술 — 몸통으로 들이받고 되튕긴다(포켓몬 그룹은 절대 씬에서 지우지 않는다) */
  function fxLunge(fromGrp, toGrp, T, tier) {
    if (!fromGrp || !toGrp) return;
    const from = fromGrp.position.clone();
    const dir = _vA.copy(toGrp.position).sub(from); dir.y = 0;
    const L = dir.length() || 1;
    const to = from.clone().add(dir.clone().normalize().multiplyScalar(Math.min(L * .62, 2.9)));
    battle.fxList.push({ obj: fromGrp, life: 0.62, max: 0.62, kind: 'lunge', from: from.clone(), to: to, grpBase: from.clone() });
    /* 돌진 잔상 + 속성 오라 */
    for (let i = 0; i < 3 + (tier > 2 ? 2 : 0); i++) {
      setTimeout(function () {
        if (!battle.scene || !fromGrp.parent) return;
        const g = shapeMesh('smoke', i % 2 ? T.c2 : T.c1, .4, true);
        g.scale.setScalar(.45 + .12 * i);
        g.position.copy(fromGrp.position); g.position.y += .9;
        addFx(g, .26, 'shrink');
      }, i * 55);
    }
    const hit = toGrp.position.clone(); hit.y += 1.1;
    setTimeout(function () {
      if (!battle.scene) return;
      burstFx(hit, T.c2, 14 + tier * 6);
      fxRing(hit, T.c2, .8, .4);
      fxImpact(hit, T, tier, 'lunge');
      fxExtra(T === FX_T['격투'] ? '격투' : '노말', hit, T, tier);
      fxFlash(hexA(T.c1, .24 + .05 * tier));
      fxQuake();
    }, 230);
  }
  function castFx(type, T, tier, style, from, to, fromGrp, toGrp) {
    fxCharge(from, T, tier);
    if (style === 'status') return fxStatusCast(from, to, T, tier);
    if (style === 'lunge') return fxLunge(fromGrp, toGrp, T, tier);
    if (style === 'beam') { fxBeamCast(from, to, T, tier); }
    else if (style === 'blast') { fxBlastCast(from, to, T, tier); }
    else { fxShot(from, to, T, tier, style === 'multi'); }
    fxImpact(to, T, tier, style);
    fxExtra(type, to, T, tier);
  }
  /* ══════════ 7C — 바이올렛 배틀 손맛 헬퍼 ══════════ */
  function battleHitStop(sec) { battle.hitstop = Math.max(battle.hitstop || 0, sec == null ? 0.05 : sec); }
  function battleZoomPulse(v) { battle.zoomGoal = Math.max(battle.zoomGoal || 0, v == null ? 0.55 : v); }
  /* 기술 속성별 파티클 궤적 — 투사체가 지나가는 길을 따라 속성 색·모양 조각이 흐른다 */
  function fxTrail(from, to, T, tier, type) {
    if (!battle.scene || !from || !to) return;
    const n = 6 + Math.min(3, tier) * 2;
    const shp = T.shape === 'ring' ? 'orb' : (T.shape === 'claw' ? 'leaf' : (T.shape === 'spike' ? 'shard' : T.shape));
    for (let i = 0; i < n; i++) {
      const t0 = (i + 0.6) / (n + 0.6);
      const m = shapeMesh(shp, i % 3 === 0 ? T.c2 : T.c1, 0.92, tier >= 3 && i % 2 === 0);
      const sc = (type === '불꽃' || type === '드래곤' ? 0.085 : type === '물' ? 0.075 : type === '전기' ? 0.065 : type === '얼음' ? 0.08 : 0.07) * (0.9 + tier * 0.1);
      if (T.shape === 'leaf' || T.shape === 'claw') m.scale.set(sc * 2.4, sc * 1.2, 1);
      else if (T.shape === 'shard' || T.shape === 'spike') m.scale.set(sc * 0.9, sc * 1.6, sc * 0.9);
      else if (T.shape === 'rock' || T.shape === 'metal') m.scale.set(sc * 1.5, sc * 1.25, sc * 1.25);
      else m.scale.setScalar(sc);
      const jit = function (k) { return (Math.random() - 0.5) * k; };
      let st = from.clone().lerp(to, Math.max(0, t0 - 0.10));
      let en = from.clone().lerp(to, Math.min(1, t0 + 0.10));
      if (type === '전기') { st.add(new THREE.Vector3(jit(0.7), jit(0.7), jit(0.4))); en.add(new THREE.Vector3(jit(0.7), jit(0.7), jit(0.4))); }
      else if (type === '물' || type === '얼음') { st.add(new THREE.Vector3(jit(0.4), jit(0.4), jit(0.25))); en.add(new THREE.Vector3(jit(0.5), -0.15 - Math.random() * 0.3, jit(0.3))); }
      else if (type === '불꽃' || type === '드래곤') { st.add(new THREE.Vector3(jit(0.35), jit(0.3), jit(0.2))); en.add(new THREE.Vector3(jit(0.45), 0.25 + Math.random() * 0.45, jit(0.25))); }
      else { st.add(new THREE.Vector3(jit(0.45), jit(0.4), jit(0.25))); en.add(new THREE.Vector3(jit(0.6), jit(0.55), jit(0.3))); }
      fxFly(m, st, en, 0.30 + Math.random() * 0.22, { arc: T.arc * (type === '전기' ? 0.55 : 0.36), spin: T.spin * 1.3, delay: t0 * 0.34, fade: true });
    }
  }
  function attackFx(type, boosted, fromGrp, toGrp, mv) {
    if (!battle.scene || !fromGrp || !toGrp) return null;
    /* 배틀 씬에 없는 스프라이트를 대상으로 연출하면 그리기만 실패하는 게 아니라
       돌진 연출이 엉뚱한 그룹을 끌고 다닌다 — 씬에 있는지 먼저 확인한다 */
    if (fromGrp.parent !== battle.scene || toGrp.parent !== battle.scene) return null;
    const before = battle.fxList.length;
    const T = FX_T[type] || FX_T['노말'];
    const name = (mv && mv[0]) || '';
    const power = (mv && mv[1] != null) ? mv[1] : 40;
    const tier = fxTierOf(power, boosted);
    const style = fxStyleOf(power, name) || FX_STYLE[type] || 'shot';
    const from = fromGrp.position.clone(); from.y += 1.15;
    const to = toGrp.position.clone(); to.y += 1.15;
    battle.shake = Math.max(battle.shake, .18 + .1 * tier);
    castFx(type, T, tier, style, from, to, fromGrp, toGrp);
    /* 7C — 속성별 파티클 궤적 + 큰 기술·필살기 카메라 줌인 */
    try { fxTrail(from, to, T, tier, type); } catch (eTr7) { }
    try {
      if (tier >= 3 || style === 'blast' || /대폭발|테라|버스트|필살|역린|불대문자|블리자드|하이드로캐논|번개|드래곤/.test(name)) battleZoomPulse(tier >= 4 ? 0.95 : 0.62);
      if (tier >= 3) battleHitStop(0.045);
    } catch (eZ7) { }
    return { style: style, tier: tier, count: battle.fxList.length - before, col: T.c1, n: tier, power: +power, name: name };
  }
  function burstFx(pos, color, n, quiet) {
    if (!battle.scene) return;
    /* 약한 기기에서는 파티클 수를 줄인다(연출은 유지, 프레임은 지킨다) */
    const qf = (G && G.profile && G.profile.particles) || 1;
    n = Math.max(4, Math.round(n * qf));
    const geo = new THREE.BufferGeometry();
    const p = new Float32Array(n * 3), v = [];
    for (let i = 0; i < n; i++) { p[i * 3] = pos.x; p[i * 3 + 1] = pos.y; p[i * 3 + 2] = pos.z; v.push(new THREE.Vector3((Math.random() - .5) * (quiet ? 6 : 8), Math.random() * 6, (Math.random() - .5) * (quiet ? 6 : 8))); }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const mat = new THREE.PointsMaterial({ color: color, size: quiet ? .16 : .2, map: (E3D.dotTex ? E3D.dotTex() : null), transparent: true, opacity: 0.95, depthWrite: false });
    const pts = new THREE.Points(geo, mat);
    battle.scene.add(pts);
    battle.fxList.push({ obj: pts, life: 0.9, max: 0.9, kind: 'burst', vel: v, pos: pos.clone(), ownMat: true, ownGeo: true });
    if (!quiet) battle.shake = Math.max(battle.shake, 0.4);
  }
  function hitFlash(obj) {
    if (!obj) return;
    obj.traverse(function (c) {
      if (c.material && c.material.color) {
        const old = c.material.color.getHex();
        c.material.color.setHex(0xffffff);
        setTimeout(function () { try { c.material.color.setHex(old); } catch (e) { } }, 120);
      }
    });
  }
  function enemyTurnBody() {
    const e = battle.enemy, m = ensureMon();
    if (!e || e.hp <= 0) { battle.busy = false; renderBattleMenu('main'); return; }
    battle.busy = true;
    // 상대 상태이상 판정
    const act = tryAct('enemy');
    if (act) {
      BMSG().textContent = act.msg;
      if (act.self != null) {
        e.hp = Math.max(0, e.hp - act.self);
        updateBattleHUD();
        if (battle.eSprite) hitFlash(battle.eSprite);
        BMSG().textContent += ' (-' + act.self + ')';
      }
      setTimeout(function () {
        if (e.hp <= 0) { winBattle(); return; }
        endOfTurn();
      }, 950);
      return;
    }
    const mv = pick(e.moves);
    let mt = e.type[0];
    Object.keys(MOVE_POOL).forEach(function (t) { MOVE_POOL[t].forEach(function (x) { if (x[0] === mv[0]) mt = t; }); });
    const eff = typeEff(mt, (PBY(m.id) || {}).type || ['노말']);
    let dmg = Math.max(2, Math.round(((mv[1] || 40) / 52) * (e.lv * 0.5 + 3.5) * eff * (0.9 + Math.random() * 0.25)));
    dmg = Math.max(2, Math.round(dmg * (e.atkMul || 1)));
    /* 5단계 — 관장·두목·레이드는 체력이 65% 이하로 떨어지면 한 번 테라스탈해 위력이 오른다 */
    let teraNow = false;
    if (e.teraAI && !e.teraUsed && e.hp <= e.maxHp * 0.65) {
      e.teraUsed = true; teraNow = true;
      dmg = Math.round(dmg * 1.35);
      try { if (window.VIB) VIB.play('violet', 'weak'); } catch (eV) { }
    }
    /* 음식 버프 — 방어력 상승은 받는 피해를 줄이고, 스피드는 일정 확률로 피한다 */
    const bfM = buffOf(m);
    if (bfM && bfM.def) dmg = Math.max(1, Math.round(dmg * (1 - Math.min(0.6, bfM.def))));
    if (bfM && bfM.spd && Math.random() < Math.min(0.45, bfM.spd)) {
      BMSG().textContent = m.name + '이(가) 빠르게 피했다! (' + e.name + '의 ' + mv[0] + ')';
      /* 39차 — 피한 쪽의 여유 있는 울음(방어 성공) */
      try { if (window.CRY) CRY.play(m.id, cryTone('dodge')); } catch (e2) { }
      setTimeout(endOfTurn, 800);
      return;
    }
    BMSG().textContent = e.name + '의 ' + mv[0] + '!' + (teraNow ? ' 💎 ' + e.name + '이(가) 테라스탈! 위력이 올라갔다!' : '');
    /* 24차 — 상대도 기술을 쓸 때 자기 울음소리를 낸다
       41차 — 상대 기술 소리 → (끝난 뒤 0.7초) → 내 포켓몬 피격 소리 순차 재생 */
    const mHpAfter = Math.max(0, m.hp - dmg);
    const mHit = mHpAfter <= 0 ? cryTone('faint') : eff > 1 ? cryTone('crit') : cryTone('hurt');
    try {
      if (window.CRY) {
        if (m.id) CRY.seq([{ id: e.id, opts: cryTone('battle') }, { id: m.id, opts: mHit }], { gap: 700 });
        else CRY.play(e.id, cryTone('battle'));
      }
    } catch (err) { }
    try { attackFx(mt, false, battle.eSprite, battle.pSprite, mv); } catch (err) { console.warn('fx', err); }
    if (!battle.eSprite || !battle.pSprite) { setTimeout(function () { battle.busy = false; renderBattleMenu('main'); }, 400); return; }
    setTimeout(function () {
      m.hp = Math.max(0, m.hp - dmg);
      try { window.VIB && VIB.play('violet', 'hit'); } catch (eV) { }
      if (battle.pSprite) hitFlash(battle.pSprite);
      updateBattleHUD();
      /* 39차 — 내 포켓몬이 맞았을 때 / 쓰러졌을 때의 소리 — 위 seq 가 순서대로 낸다 */
      BMSG().textContent += (eff > 1 ? ' 효과가 굉장했다!' : eff < 1 ? ' 효과가 별로다…' : '') + ' (-' + dmg + ')';
      /* 7C — 효과 굉장함 피격: 짧은 히트스톱 + 빛 입자 */
      try {
        if (eff > 1 || teraNow) {
          battleHitStop(0.05); battleZoomPulse(eff > 1 ? 0.5 : 0.38);
          const pp = battle.pSprite ? battle.pSprite.position : { x: -1.9, y: 0, z: 1.8 };
          burstFx(new THREE.Vector3(pp.x, 1.4, pp.z), eff > 1 ? 0xFFE680 : 0xFFFFFF, 9, true);
        }
      } catch (eH7q) { }
      if (m.hp <= 0) {
        setTimeout(onMineFaint, 800);
        return;
      }
      const inf = tryInflict('mine', mv, mt, false, eff);
      if (inf) {
        /* 64차 — 상태이상에 걸린 포켓몬은 당황한 울음 */
        try { if (window.CRY) CRY.play(m.id, { mood: 'flustered' }); } catch (e) { }
        setTimeout(function () {
          BMSG().textContent = inf.msg;
          setTimeout(endOfTurn, 900);
        }, 650);
        return;
      }
      setTimeout(endOfTurn, 500);
    }, 800);
  }
  /* 26차 — NPC 파티의 다음 포켓몬이 나온다 */
  function swapEnemy(nx) {
    const BMSG2 = BMSG();
    const sp = spOf(nx.id) || {};
    battle.enemy = {
      id: nx.id, no: sp.id || null, name: (PBY(nx.id) || {}).name || sp.name || '포켓몬', lv: nx.lv || 10,
      type: sp.type || ['노말'], maxHp: Math.round(16 + (nx.lv || 10) * 2.4), hp: 0,
      moves: movesFor(nx.id), wild: false, trainer: battle.enemy ? battle.enemy.trainer : null
    };
    battle.enemy.hp = battle.enemy.maxHp;
    if (battle.scene && battle.eSprite) {
      try { battle.scene.remove(battle.eSprite); } catch (e) { }
      battle.eSprite = E3D.monSprite(nx.id, 2.3);
      battle.eSprite.position.set(1.9, 0, -2.6);
      battle.scene.add(battle.eSprite);
    }
    BMSG2.textContent = '상대가 ' + battle.enemy.name + '을(를) 꺼냈다! (남은 ' + (battle.queue.length + 1) + '마리)';
    try { if (window.CRY) CRY.play(nx.id, cryTone('battle')); } catch (e) { }
    updateBattleHUD();
  }
  function winBattle() {
    const e = battle.enemy;
    if (!e) return;   /* 이미 배틀이 끝난 뒤(이중 승리 콜백)에는 아무 것도 하지 않는다 */
    if (battle.queue && battle.queue.length) {
      const nx = battle.queue.shift();
      BMSG().textContent = e.name + '을(를) 이겼다!';
      gainExp(Math.round((8 + e.lv * 2) * v3ExpMul((PS.mon || {}).lv, e.lv)));
      setTimeout(function () { if (battle.active) swapEnemy(nx); }, 700);
      return;
    }
    BMSG().textContent = e.name + '을(를) 이겼다!';
    /* 64차 — 이겼을 때 내 포켓몬은 기쁨 */
    try { if (window.CRY && PS.mon) CRY.play(PS.mon.id, { mood: 'joy' }); } catch (err) { }
    const emul = v3ExpMul((PS.mon || {}).lv, e.lv);
    const exp = Math.round((12 + e.lv * 4) * emul);
    if (emul >= 1.3) toast('💪 강한 상대 보너스! 경험치 ×' + emul.toFixed(1));
    else if (emul < 1) toast('약한 상대 — 경험치 ×' + emul.toFixed(1));
    gainExp(exp);
    if (e.wild) {
      PS.caught[e.id] = (PS.caught[e.id] || 0) + 1;
      bump('wild');
      try { noteCatch(e, PBY(e.id) || {}); } catch (err) { }
      toast(e.name + '을(를) 이겼어요! 도감 등록');
    }
    try { v3AfterWinBattle(e); } catch (e5w) { }
    if (e.trainer && e.trainer.onWin) e.trainer.onWin();
    save();
    setTimeout(function () { endBattle(); }, 1200);
  }
  function loseBattle() {
    BMSG().textContent = '덱의 포켓몬이 모두 쓰러졌다…';
    setTimeout(function () {
      /* 덱 5마리가 모두 전투불능 — 가장 가까운 포켓몬센터로 자동 이동해 모두 회복 */
      (PS.party || []).forEach(function (m) { m.hp = m.maxHp; });
      if (PS.mon) PS.mon.hp = PS.mon.maxHp;
      if (PS.miraidon) PS.miraidon.hp = PS.miraidon.maxHp;
      endBattle();
      let best = null, bd = 1e9;
      W.buildings.forEach(function (b) {
        if (b.kind !== 'center') return;
        const d = Math.hypot(P.pos.x - b.cx, P.pos.z - b.cy);
        if (d < bd) { bd = d; best = b; }
      });
      if (best) place(best.cx, best.ty + best.h + 1.3); else place(36 * SC, 44 * SC);
      updateCamera(0, true);
      save(); updateHUD();
      showDialog('간호사', '덱의 포켓몬이 모두 지쳐서 가장 가까운 <b>포켓몬센터</b>로 왔어요!<br>모두 회복되었으니 다시 모험해요.',
        [{ label: '고마워요!', run: closeDialog }]);
      toast('🏥 가장 가까운 포켓몬센터 · 덱 5마리 모두 회복');
    }, 1200);
  }
  function endBattle() {
    battle.active = false; battle.enemy = null; battle.busy = false;
    battle.hitstop = 0; battle.zoom = 0; battle.zoomGoal = 0; battle.shake = 0;
    /* 남아 있는 이펙트는 씬에서 제거하고 개별 재질·지오메트리는 반납한다 */
    (battle.fxList || []).forEach(function (f) {
      if (!f || !f.obj || f.kind === 'lunge') return;
      if (f.obj.parent) f.obj.parent.remove(f.obj);
      if (f.ownMat && f.obj.material && f.obj.material.dispose) f.obj.material.dispose();
      if (f.ownGeo && f.obj.geometry && f.obj.geometry.dispose) f.obj.geometry.dispose();
    });
    battle.fxList = [];
    clearTeraLook(); battle.tera.used = false; battle.tera.mine = false; battle.tera.type = null;
    battle.st = { mine: null, enemy: null };   // 배틀이 끝나면 상태이상 모두 해제
    const badges = document.querySelectorAll('.st-badge');
    badges.forEach(function (b) { b.textContent = ''; b.removeAttribute('data-st'); b.style.display = 'none'; });
    endBattleScene();
    const b = $('#v3-battle'); if (b) b.remove();
    document.body.classList.remove('in-battle');
    /* 31차 — 배틀을 마쳐도 잡아 둔 포켓몬·덱이 그대로 남도록 한 번 정리한다 */
    try { normalizeMons(); save(); } catch (e) { }
    if (window.NAV) window.NAV.popView();
    updateHUD();
  }
  /* busy 잠금 감시 — 문제창이 떠 있지 않은데 12초 넘게 잠겨 있으면 한 턴을 복구한다 */
  function watchTurn() {
    if (!battle.active) { battle.busyAt = 0; return; }
    if (!battle.busy) { battle.busyAt = 0; return; }
    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const qz = document.getElementById('qz-wrap');
    if (qz && qz.getClientRects && qz.getClientRects().length) {
      /* 문제를 읽고 푸는 중 — 넉넉히 기다린다(45초). 그보다 오래 잠겨 있으면 문제창이
         보이지 않는데 남아 있는 것이므로 복구한다. */
      if (!battle.busyAt) battle.busyAt = now;
      if (now - battle.busyAt > 45000) recoverStuckTurn('quiz-timeout');
      return;
    }
    if (!battle.busyAt) { battle.busyAt = now; return; }
    if (now - battle.busyAt > TURN_STALL_MS) recoverStuckTurn('timeout');
  }
  function updateBattle(dt) {
    watchTurn();
    if (!G || G.fallback) return;
    /* 7C — 0.05초 히트스톱(아주 짧은 프레임 멈춤) */
    if (battle.hitstop > 0) { battle.hitstop = Math.max(0, battle.hitstop - dt); return; }
    /* 7C — 큰 기술·테라스탈 발동 시 부드러운 카메라 줌인/원복 */
    if (battle.zoomGoal == null) battle.zoomGoal = 0;
    if (battle.zoom == null) battle.zoom = 0;
    if (battle.zoomGoal > 0) battle.zoomGoal = Math.max(0, battle.zoomGoal - dt * 1.55);
    battle.zoom += ((battle.zoomGoal > 0 ? battle.zoomGoal : 0) - battle.zoom) * Math.min(1, dt * 7.5);
    const zk = battle.zoom || 0;
    const camBaseY = 5.2 - 0.72 * zk, camBaseZ = 11.5 - 1.95 * zk;
    // 카메라 흔들림 + 줌인
    if (battle.shake > 0) {
      battle.shake = Math.max(0, battle.shake - dt * 2);
      const s = battle.shake * 0.6;
      G.camera.position.set((Math.random() - .5) * s, camBaseY + (Math.random() - .5) * s, camBaseZ + (Math.random() - .5) * s);
      G.camera.lookAt(0, 1.9 + 0.12 * zk, 0);
    } else if (zk > 0.002) {
      G.camera.position.x += (0 - G.camera.position.x) * Math.min(1, dt * 7);
      G.camera.position.y += (camBaseY - G.camera.position.y) * Math.min(1, dt * 7);
      G.camera.position.z += (camBaseZ - G.camera.position.z) * Math.min(1, dt * 7);
      G.camera.lookAt(0, 1.9 + 0.12 * zk, 0);
    } else {
      G.camera.position.lerp(CAM_HOME, Math.min(1, dt * 3));
      G.camera.lookAt(0, 1.9, 0);
    }
    teraTick(dt);
    // FX 갱신 — 매 프레임 배열을 새로 만들지 않고 제자리에서 압축한다(GC 방지)
    const list = battle.fxList; let w = 0;
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      if (f.delay > 0) { f.delay -= dt; if (f.obj.visible !== undefined) f.obj.visible = false; list[w++] = f; continue; }
      if (f.obj.visible === false) f.obj.visible = true;
      f.life -= dt;
      if (f.life <= 0) {
        /* 돌진(lunge)은 이펙트가 아니라 '배틀에 나와 있는 포켓몬 그룹' 자체를 움직이는 연출이다.
           위치만 원래 자리로 되돌리고 씬에는 그대로 둔다(포켓몬이 사라지면 안 된다). */
        if (f.kind === 'lunge') { if (f.grpBase) f.obj.position.copy(f.grpBase); continue; }
        if (f.obj.parent) f.obj.parent.remove(f.obj);
        if (f.ownMat && f.obj.material && f.obj.material.dispose) f.obj.material.dispose();
        if (f.ownGeo && f.obj.geometry && f.obj.geometry.dispose) f.obj.geometry.dispose();
        continue;
      }
      const frac = Math.max(0, f.life / (f.max || 0.55));
      const bv = f.bv || f.obj.scale;
      if (f.kind === 'fade') { if (f.ownMat) f.obj.material.opacity = frac; }
      if (f.kind === 'grow') {
        const k = 1 + (1 - frac) * (f.grow || 1) * 2;
        if (f.bs) f.obj.scale.set(bv.x * k, bv.y * k, bv.z * k); else f.obj.scale.setScalar(k);
        if (f.ownMat) f.obj.material.opacity = Math.min(1, frac * 1.6) * 0.85;
      }
      if (f.kind === 'expand') {
        const k = 1 + (1 - frac) * 2.8;
        if (f.bs) f.obj.scale.set(bv.x * k, bv.y * k, bv.z * k); else f.obj.scale.setScalar(k);
        if (f.ownMat) f.obj.material.opacity = frac * 0.5;
      }
      if (f.kind === 'shrink') {
        const k = frac * (f.pulse ? (0.82 + Math.sin(frac * 22) * 0.18) : 1);
        f.obj.scale.set(bv.x * k, bv.y * k, bv.z * k);
      }
      if (f.kind === 'shimmer') {
        const k = Math.min(1, frac * 3) * (0.85 + Math.sin(frac * 26) * 0.15);
        f.obj.scale.set(bv.x * k, bv.y * k, bv.z * k);
      }
      if (f.kind === 'beam') {
        const k = 0.45 + 0.55 * frac;
        f.obj.scale.set(bv.x * k, bv.y, bv.z * k);
        if (f.ownMat) f.obj.material.opacity = frac * 0.8;
      }
      if (f.kind === 'slash') {
        f.obj.position.y += dt * 1.1;
        const k = Math.min(1, frac * 2.2) * (1 + (1 - frac) * 0.35);
        f.obj.scale.set(bv.x * k, bv.y, bv.z);
      }
      if (f.kind === 'ring') {
        const k = 1 + (1 - frac) * 1.05;
        f.obj.scale.set(bv.x * k, bv.y * k, bv.z * k);
        if (f.ownMat) f.obj.material.opacity = frac * 0.95;
      }
      if (f.kind === 'fly') {
        const t = 1 - frac;
        const p = f.from.clone().lerp(f.to, t);
        p.y += Math.sin(Math.PI * t) * f.arc;
        f.obj.position.copy(p);
        if (f.spin) {
          if (f.spinAxis === 'x') f.obj.rotation.x += f.spin * dt;
          else { f.obj.rotation.z += f.spin * dt; f.obj.rotation.y += f.spin * dt * 0.6; }
        }
        if (f.shrink) {
          const k = Math.min(1, frac / 0.3);
          f.obj.scale.set(bv.x * k, bv.y * k, bv.z * k);
        }
      }
      if (f.kind === 'lunge') {
        const t = 1 - frac;
        let k;
        if (t < 0.34) k = t / 0.34;
        else if (t < 0.58) k = 1;
        else k = 1 - (t - 0.58) / 0.42 * 1.28;   // 맞고 되튕김
        f.obj.position.x = f.from.x + (f.to.x - f.from.x) * k;
        f.obj.position.z = f.from.z + (f.to.z - f.from.z) * k;
      }
      if (f.kind === 'burst') {
        const a = f.obj.geometry.attributes.position.array;
        for (let i2 = 0; i2 < f.vel.length; i2++) {
          a[i2 * 3] += f.vel[i2].x * dt; a[i2 * 3 + 1] += f.vel[i2].y * dt; a[i2 * 3 + 2] += f.vel[i2].z * dt;
          f.vel[i2].y -= 9 * dt;
        }
        f.obj.geometry.attributes.position.needsUpdate = true;
        if (f.ownMat) f.obj.material.opacity = frac;
      }
      list[w++] = f;
    }
    list.length = w;
    // 포켓몬 살아있는 느낌
    const t = performance.now() / 1000;
    /* 7C — 배틀 포켓몬도 가만히 있어도 숨쉬기(scaleY 미세 파동)·통통 대기 */
    if (battle.pSprite) {
      battle.pSprite.position.y = Math.sin(t * 3) * 0.08;
      const bs7 = Math.sin(t * 3.0);
      battle.pSprite.scale.set(1 - bs7 * 0.012, 1 + bs7 * 0.028, 1);
    }
    if (battle.eSprite) {
      battle.eSprite.position.y = Math.sin(t * 2.4 + 1) * 0.08;
      const be7 = Math.sin(t * 2.4 + 1);
      battle.eSprite.scale.set(1 - be7 * 0.012, 1 + be7 * 0.028, 1);
    }
    /* 배틀 스프라이트 자가 복구 — 어떤 경로로든 씬에서 빠졌으면 원래 자리에 다시 붙인다.
       (사라짐 현상이 다시 생기더라도 최소 한 프레임 안에 되돌아온다) */
    if (battle.scene) {
      if (battle.pSprite && battle.pSprite.parent !== battle.scene) {
        battle.pSprite.position.set(-1.9, 0, 1.8); battle.scene.add(battle.pSprite);
      }
      if (battle.eSprite && battle.eSprite.parent !== battle.scene) {
        battle.eSprite.position.set(1.9, 0, -2.6); battle.scene.add(battle.eSprite);
      }
    }
  }

  /* ── 경험치·진화 ──
     레벨이 오를수록 다음 레벨까지 필요한 경험치가 가파르게 늘어난다
     (2026-12-26 조정: 12-22 곡선 대비 Lv.10≈1.7배 · Lv.30≈1.8배 · Lv.50≈1.8배 · Lv.99≈1.8배)
     · 첫날 1시간(야생 25~30판)에 Lv.4, 중반은 한 레벨에 여러 판, 후반은 오래 꾸준히 */
  const MAX_LEVEL = 100;
  function violetNeedExp(lv) {
    const L = Math.max(1, Math.min(MAX_LEVEL, lv | 0));
    return Math.round(64 + L * 42 + L * L * 4.0);
  }
  function gainExp(n) {
    const m = PS.mon;
    if (!m) return;
    /* 음식 버프 — 경험치 보너스 */
    const bf = buffOf(m);
    if (bf && bf.exp) n = Math.round(n * (1 + bf.exp));
    if (m.lv >= MAX_LEVEL) { m.lv = MAX_LEVEL; m.exp = 0; PS.level = MAX_LEVEL; save(); updateHUD(); return; }
    m.exp += n;
    let ups = 0;
    const before = m.lv;
    while (m.lv < MAX_LEVEL && m.exp >= violetNeedExp(m.lv)) {
      m.exp -= violetNeedExp(m.lv); m.lv++; ups++;
      m.maxHp += 6; m.hp = Math.min(m.maxHp, m.hp + 6);
    }
    if (m.lv >= MAX_LEVEL) { m.lv = MAX_LEVEL; m.exp = 0; }
    if (ups) {
      bump('levelUps', ups);
      toast(m.name + ' 레벨 업! Lv.' + m.lv + (m.lv === MAX_LEVEL ? ' — 최고 레벨!' : ''));
      const got = learnUpTo(m, m.lv);
      if (got.length) setTimeout(function () { toast('✨ ' + m.name + '이(가) ' + got.join(', ') + ' 기술을 배웠어요!'); }, 1600);
      /* 81차 — 새 기술을 배우면 「기술 각성」 퀴즈 → 맞히면 그 기술 위력 +15% */
      if (got.length) setTimeout(function () { try { f81MoveAwaken(m, got); } catch (eF81) { } }, 2600);
      /* 도감 진화 트리 — 이 레벨을 넘으면 다음 모습으로 */
      const tg = evoTarget(m.id, m.lv);
      if (tg && tg !== Number(m.id)) setTimeout(function () { evolveTo(tg); }, 900);
    } else if (m.lv > before) { /* noop */ }
    PS.level = m.lv;
    save(); updateHUD();
  }

  /* 진화 — 같은 포켓몬 객체의 id·이름만 바꿔 레벨·기술·덱 자리를 그대로 이어 간다 */
  function applyEvolve(m, newId) {
    const no = Number(newId);
    const key = no ? idForNo(no) : newId;
    const sp = spOf(key) || spOf(newId) || (window.SPECIES_FULL || [])[no - 1];
    if (!sp) return false;
    if (dexNoOf(m.id) === no) return false;
    bump('evolve');
    const wasMax = m.maxHp;
    m.id = sp.id || key;
    m.name = sp.name || sp.k || m.name;
    m.maxHp = Math.max(wasMax || 0, 20 + (m.lv - 1) * 6) + 8;
    m.hp = Math.min(m.maxHp, (m.hp || 0) + 8);
    if (PS.caught) PS.caught[m.id] = (PS.caught[m.id] || 0) + 1;
    /* 진화하면 새 모습의 기술표도 합쳐 배운다 */
    if (!m.known) m.known = [];
    learnsetFor(m).forEach(function (l) {
      if (!m.known.some(function (k) { return k[0] === l[0]; })) m.known.push(l);
    });
    m.known.sort(function (a, b) { return a[2] - b[2]; });
    learnUpTo(m, m.lv);
    return true;
  }
  function evolveTo(newId, target) {
    const old = target || PS.mon;
    const newSp = spOf(newId) || PBY(newId);
    if (!newSp || !old) return;
    if (Number(old.id) === Number(newId)) return;
    /* 81차 — 진화할 때 「각성 퀴즈」: 맞히면 보너스 능력치(최대 HP +12). 틀려도 진화는 그대로. */
    if (!battle.active && !F81_EVO.busy && !F81_EVO.done && old === PS.mon && window.QUIZ && QUIZ.ask) {
      F81_EVO.busy = true;
      askCraftQuiz(function (ok) {
        F81_EVO.busy = false; F81_EVO.done = true; F81_EVO.bonus = !!ok;
        try { evolveTo(newId, target); } catch (eF81) { F81_EVO.done = false; }
      }, '각성 · 진화');
      return;
    }
    /* 배틀 중에는 연출 없이 바로 바뀜(전투가 멈추지 않게) */
    if (battle.active) {
      applyEvolve(old, newId);
      if (PS.mon === old && battle.scene && battle.pSprite) {
        battle.scene.remove(battle.pSprite);
        battle.pSprite = E3D.monSprite(old.id, 2.4);
        battle.pSprite.position.set(-1.9, 0, 1.8);
        battle.scene.add(battle.pSprite);
        refreshStatusView();
      }
      toast('🎉 ' + newSp.name + '(으)로 진화! Lv.' + old.lv);
      save(); if (typeof updateBattleHUD === 'function') updateBattleHUD(); updateHUD();
      return;
    }
    // 진화 연출
    const overlay = el('div', 'evo-overlay');
    overlay.innerHTML = '<div class="evo-title">어라?! ' + old.name + '의 모습이…</div>' +
      '<div class="evo-stage" id="evo-stage"></div><div class="evo-name" id="evo-name"></div>';
    document.body.appendChild(overlay);
    if (window.NAV) window.NAV.pushView('evolve');
    // 3D 연출: 배틀 장면 재활용
    let evoScene = null, evoMon = null;
    if (G && !G.fallback) {
      worldRoot.visible = false;
      evoScene = new THREE.Group();
      const g = new THREE.Mesh(new THREE.CircleGeometry(12, 28), new THREE.MeshToonMaterial({ color: 0x1a2340 }));
      g.rotation.x = -Math.PI / 2; evoScene.add(g);
      evoMon = E3D.monSprite(old.id, 3.4);
      evoScene.add(evoMon);
      evoScene.position.set(P.pos.x, 30, P.pos.z);
      G.scene.add(evoScene);
      G.camera.position.set(0, 5, 13); G.camera.lookAt(0, 1.5, 0);
    }
    let phase = 0;
    const rings = [];
    evoMon && (function () {
      for (let i = 0; i < 6; i++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.06, 6, 30), new THREE.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, opacity: 0 }));
        r.rotation.x = Math.PI / 2; evoScene.add(r); rings.push(r);
      }
    })();
    const start = performance.now();
    const timer = setInterval(function () {
      const t = (performance.now() - start) / 1000;
      if (evoMon) {
        evoMon.scale.setScalar(1 + Math.sin(t * 18) * 0.04);
        evoMon.userData.sprite.material.opacity = 0.55 + Math.abs(Math.sin(t * 12)) * 0.45;
        evoMon.userData.sprite.material.color.setHex(Math.sin(t * 20) > 0 ? 0xffffff : 0xfff2b0);
      }
      rings.forEach(function (r, i) {
        const p = ((t * 0.9 + i / rings.length) % 1);
        r.scale.setScalar(1 + p * 3);
        r.position.y = p * 5;
        r.material.opacity = (1 - p) * 0.8;
      });
      if (G && !G.fallback) { G.camera.position.z = 13 - Math.min(3, t * 0.8); G.camera.lookAt(0, 1.2 + t * 0.15, 0); }
      if (t > 2.6 && phase === 0) {
        phase = 1;
        // 새 모습으로 교체
        if (evoMon) {
          evoScene.remove(evoMon);
          evoMon = E3D.monSprite(newId, 3.6);
          evoScene.add(evoMon);
        }
        const nm = document.getElementById('evo-name');
        if (nm) nm.textContent = '축하해요! ' + old.name + '이(가) ' + newSp.name + '(으)로 진화했어요!';
        burstBurst();
      }
      if (t > 5.2) {
        clearInterval(timer);
        overlay.remove();
        if (evoScene && G) { G.scene.remove(evoScene); }
        if (G) worldRoot.visible = true;
        if (window.NAV) window.NAV.popView();
        applyEvolve(old, newId);
        try { if (F81_EVO.bonus) f81ApplyAwake(old, true); } catch (eF81) { }
        F81_EVO.done = false; F81_EVO.bonus = false;
        save(); updateHUD();
      }
    }, 50);
    function burstBurst() {
      if (G && evoScene) {
        for (let i = 0; i < 4; i++) setTimeout(function () {
          const p = new THREE.Vector3(0, 1.5, 0);
          const geo = new THREE.BufferGeometry(); const n = 40; const arr = new Float32Array(n * 3);
          for (let k = 0; k < n; k++) { arr[k * 3] = 0; arr[k * 3 + 1] = 1.5; arr[k * 3 + 2] = 0; }
          geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
          const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfff0a0, size: 0.3 }));
          evoScene.add(pts);
          const vel = []; for (let k = 0; k < n; k++) vel.push(new THREE.Vector3((Math.random() - .5) * 10, Math.random() * 8, (Math.random() - .5) * 10));
          let life = 1.2;
          const iv = setInterval(function () {
            life -= 0.03;
            for (let k = 0; k < n; k++) { arr[k * 3] += vel[k].x * 0.016; arr[k * 3 + 1] += vel[k].y * 0.016; arr[k * 3 + 2] += vel[k].z * 0.016; vel[k].y -= 0.12; }
            geo.attributes.position.needsUpdate = true; pts.material.opacity = Math.max(0, life);
            if (life <= 0) { clearInterval(iv); evoScene.remove(pts); }
          }, 16);
        }, i * 120);
      }
    }
  }
  function useBattleItem(k) {
    if (!PS.bag[k]) return toast(k + '이(가) 없어요');
    if (k === '상처약') {
      PS.bag[k]--; PS.mon.hp = Math.min(PS.mon.maxHp, PS.mon.hp + 20);
      updateBattleHUD(); BMSG().textContent = '상처약을 사용했다! 체력 회복';
    } else if (BALL_MUL[k]) {
      if (battle.enemy.trainer) return toast('다른 사람의 포켓몬은 잡을 수 없어요');
      PS.bag[k]--;
      bump('balls');
      const chance = catchChance(k);
      BMSG().textContent = k + '을(를) 던졌다! (포획 확률 약 ' + Math.round(chance * 100) + '%)';
      const col = k === '하이퍼볼' ? 0x2B2B33 : k === '슈퍼볼' ? 0x3B6FD4 : 0xE4573D;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshToonMaterial({ color: col }));
      ball.position.copy(battle.pSprite.position);
      battle.scene.add(ball);
      let t = 0;
      const iv = setInterval(function () {
        t += 0.03;
        const k2 = Math.min(1, t / 0.7);
        ball.position.lerpVectors(battle.pSprite.position, battle.eSprite.position, k2);
        ball.position.y += Math.sin(k2 * Math.PI) * 2;
        if (k2 >= 1) {
          clearInterval(iv); battle.scene.remove(ball);
          const caught = Math.random() < chance;
          if (caught) {
            try { window.VIB && VIB.play('violet', 'capture'); } catch (eV) { }
            const mon = addCaught(battle.enemy);
            /* 37차 — 잡힌 포켓몬이 기뻐하는 소리 */
            try { if (window.CRY) CRY.play(battle.enemy.id, { mood: 'happy' }); } catch (e) { }
            BMSG().textContent = (mon ? '신난다! ' + battle.enemy.name + '을(를) 잡았다! 파티에 들어왔어요' : '신난다! ' + battle.enemy.name + '을(를) 잡았다!');
            toast('🎉 ' + battle.enemy.name + ' 포획!');
            save();
            setTimeout(endBattle, 1200);
          } else {
            BMSG().textContent = '아… 아깝다! 볼에서 나와 버렸다!';
            /* 64차 — 볼에서 나온 포켓몬은 당황한 울음 */
            try { if (window.CRY) CRY.play(battle.enemy.id, { mood: 'flustered' }); } catch (e) { }
            setTimeout(enemyTurn, 700);
          }
        }
      }, 16);
      return;
    }
    battle.busy = true;
    setTimeout(function () { battle.busy = false; enemyTurn(); }, 600);
  }
  /* 27차 — 포획·전투 승리를 서브 미션 숫자로 센다(타입·지역 포함) */
  function noteCatch(e, sp) {
    const st = ST();
    bump('catchN');
    const ty = (sp && (sp.types || sp.type)) || [];
    if (ty[0]) bumpKey('catchType', ty[0]);
    if (ty[1]) bumpKey('catchType', ty[1]);
    try { bumpKey('catchZone', zoneKeyAt(P.pos.x, P.pos.z)); } catch (err) { }
    const lv = (e && e.lv) || 0;
    if (lv > (st.catchLvHi || 0)) st.catchLvHi = lv;
  }
  /* 31차 — 잡은 포켓몬은 언제나 보유 목록에 남는다.
     보유 상한은 '도감 수'(전국도감 1,025종)와 같다. 덱은 그중 5마리만 고른다. */
  function dexMax() { return Math.max(1, (window.SPECIES_FULL || []).length || 1025); }
  function addCaught(e) {
    if (!e) return null;
    const sp = spOf(e.id) || spOf(e.no) || { name: e.name };
    const key = sp.id || e.id;
    PS.caught[key] = (PS.caught[key] || 0) + 1;
    try { noteCatch(e, sp); } catch (err) { }
    if (!PS.party) PS.party = [];
    if (PS.party.length >= dexMax()) return null;
    const mon = mkMon(key, e.lv || 3);
    PS.party.push(mon);
    if (!PS.deck) PS.deck = [];
    if (PS.deck.length < 5) PS.deck.push(mon.uid);
    if (!PS.mon) PS.mon = mon;
    return mon;
  }

  /* ── 패널: 파티·가방·합성·스토리 ── */
  let curView = null;
  function drawVioletMap(cv, view) {
    const g = cv.getContext('2d');
    const VW = cv.width, VH = cv.height, CX = VW / 2, CY = VH / 2;
    const zoom = (view && view.zoom) || 1;
    const panX = (view && view.panX) || 0, panY = (view && view.panY) || 0;
    const cell = VW / SIZE;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, VW, VH);
    g.fillStyle = '#2f7fb8'; g.fillRect(0, 0, VW, VH);
    g.save();
    g.translate(CX + panX, CY + panY); g.scale(zoom, zoom); g.translate(-CX, -CY);
    g.imageSmoothingEnabled = true;
    /* 1000×1000 타일을 미리 그림 한 장으로 만들어 두고 확대·이동에는 drawImage 만 쓴다
       (예전엔 100만 개 Path2D 사각형을 매번 그려 지도가 멈췄다) */
    const img = violetMapImage();
    if (img) g.drawImage(img, 0, 0, SIZE * cell, SIZE * cell);
    g.restore();

    /* 아이콘·지역 이름·내 위치는 화면 좌표로 그려서 확대해도 또렷하게 */
    const sx = function (v) { return (v - CX) * zoom + CX + panX; };
    const sy = function (v) { return (v - CY) * zoom + CY + panY; };
    const iconFs = Math.min(24, 10 * Math.max(1, zoom));
    g.textAlign = 'center'; g.textBaseline = 'middle';
    (W.buildings || []).forEach(function (b) {
      if (!b.icon) return;
      g.font = 'bold ' + iconFs + 'px sans-serif';
      g.fillStyle = '#1b1b22';
      g.fillText(b.icon, sx((b.tx + b.w / 2) * cell), sy((b.ty + b.h / 2) * cell));
    });
    /* 야생 포켓몬 서식 마커 — 지역별 서식지 표시 */
    (monObjs || []).forEach(function (m, i) {
      if (i % 4) return;
      const x = sx(m.obj.position.x * cell), y = sy(m.obj.position.z * cell);
      if (x < -20 || y < -20 || x > VW + 20 || y > VH + 20) return;
      g.fillStyle = 'rgba(60,120,60,.55)';
      g.beginPath(); g.arc(x, y, 2.4 * Math.sqrt(zoom), 0, 7); g.fill();
    });
    /* 주요 NPC 마커 */
    g.font = 'bold ' + Math.round(9 * Math.max(1, Math.min(1.6, zoom))) + 'px sans-serif';
    (npcObjs || []).forEach(function (n) {
      const x = sx(n.obj.position.x * cell), y = sy(n.obj.position.z * cell);
      if (x < -20 || y < -20 || x > VW + 20 || y > VH + 20) return;
      g.fillStyle = 'rgba(255,255,255,.92)';
      g.beginPath(); g.arc(x, y, 6.5 * Math.sqrt(zoom) * 0.9, 0, 7); g.fill();
      g.fillStyle = '#24406A';
      g.fillText('🧑', x, y + 0.5);
    });
    /* 지역 이름 + 레벨 구간 */
    const labels = [];
    (REGIONS || []).forEach(function (r) {
      const b = r.box;
      labels.push({ t: r.name, sub: bandAt((b[0] + b[2]) / 2, (b[1] + b[3]) / 2), x: (b[0] + b[2]) / 2, z: (b[1] + b[3]) / 2, c: '#2A5A8A' });
    });
    (TOWNS || []).forEach(function (t) { labels.push({ t: t.name, sub: '마을', x: t.x, z: t.y, c: '#2F6A3A' }); });
    ['academy', 'elite', 'gym1', 'gym2', 'gym3', 'gym4', 'gym5', 'gym6', 'gym7', 'gym8', 'star1', 'star2', 'star3', 'star4', 'star5', 'lab'].forEach(function (id) {
      const b = (W.buildings || []).filter(function (x) { return x.id === id; })[0];
      if (b) labels.push({ t: b.name, sub: '', x: b.tx + b.w / 2, z: b.ty + b.h / 2, c: '#8A4A10' });
    });
    g.textAlign = 'center'; g.textBaseline = 'middle';
    /* 화면에 보이는 크기 기준으로 글자 크기를 정한다(고해상도 캔버스에서도 또렷하게) */
    const shownW = (cv.getBoundingClientRect && cv.getBoundingClientRect().width) || cv.width;
    const dpr = cv.width / Math.max(1, shownW);
    const grow = zoom > 1 ? Math.min(1.35, 1 + (zoom - 1) * 0.1) : 1;
    const baseFs = Math.max(11, Math.min(13.5, shownW / 27)) * dpr * grow;
    labels.forEach(function (r) {
      const x = sx(r.x * cell), y = sy(r.z * cell);
      if (x < -60 || y < -30 || x > VW + 60 || y > VH + 30) return;
      const fs = baseFs * (r.sub && r.sub.indexOf('Lv') === 0 ? 0.92 : 1);
      g.font = '900 ' + fs + 'px system-ui, sans-serif';
      const w = Math.max(g.measureText(r.t).width, r.sub ? g.measureText(r.sub).width * 0.9 : 0) + fs * 0.9;
      const h = fs * (r.sub ? 2.5 : 1.55);
      g.fillStyle = 'rgba(20,24,36,.72)';
      const rad = Math.min(h / 2, fs * 0.9);
      g.beginPath();
      g.moveTo(x - w / 2 + rad, y - h / 2);
      g.lineTo(x + w / 2 - rad, y - h / 2);
      g.quadraticCurveTo(x + w / 2, y - h / 2, x + w / 2, y - h / 2 + rad);
      g.lineTo(x + w / 2, y + h / 2 - rad);
      g.quadraticCurveTo(x + w / 2, y + h / 2, x + w / 2 - rad, y + h / 2);
      g.lineTo(x - w / 2 + rad, y + h / 2);
      g.quadraticCurveTo(x - w / 2, y + h / 2, x - w / 2, y + h / 2 - rad);
      g.lineTo(x - w / 2, y - h / 2 + rad);
      g.quadraticCurveTo(x - w / 2, y - h / 2, x - w / 2 + rad, y - h / 2);
      g.closePath(); g.fill();
      g.strokeStyle = r.c; g.lineWidth = 1.2; g.stroke();
      g.fillStyle = '#FFFFFF';
      g.fillText(r.t, x, y - (r.sub ? fs * 0.5 : 0) + 0.5);
      if (r.sub) {
        g.font = '800 ' + (fs * 0.78) + 'px system-ui, sans-serif';
        g.fillStyle = '#BFE6FF';
        g.fillText(r.sub, x, y + fs * 0.72);
      }
    });
    /* 내 위치 */
    const px = sx(P.pos.x * cell), py = sy(P.pos.z * cell);
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath(); g.arc(px, py, 11 * Math.sqrt(zoom), 0, 7); g.fill();
    g.fillStyle = '#E4573D'; g.strokeStyle = '#fff'; g.lineWidth = 2;
    g.beginPath(); g.arc(px, py, 5.5 * Math.sqrt(zoom), 0, 7); g.fill(); g.stroke();
  }

  /* 설계 좌표(85,62) 기준 거리로 야생 레벨 구간을 알려 준다 */
  function bandAt(x, z) {
    const d = Math.hypot(x / SC - 85, z / SC - 62);
    const b = d < 16 ? [1, 5] : d < 34 ? [6, 15] : d < 55 ? [16, 28] : [28, 42];
    return 'Lv.' + b[0] + '~' + b[1];
  }

  /* 1000×1000 타일 지도 그림 — 한 번만 만들고 캐시한다 */
  let V_MAP_IMG = null;
  function violetMapImage() {
    if (V_MAP_IMG) return V_MAP_IMG;
    const COL = {
      0: [47, 127, 184], 1: [238, 221, 170], 2: [110, 194, 74], 3: [63, 138, 52],
      4: [220, 184, 106], 5: [234, 244, 250], 6: [154, 148, 136], 7: [138, 132, 120],
      8: [216, 196, 154], 9: [214, 203, 178], 10: [63, 154, 208]
    };
    const c = document.createElement('canvas');
    c.width = SIZE; c.height = SIZE;
    const g = c.getContext('2d');
    const img = g.createImageData(SIZE, SIZE);
    const d = img.data;
    for (let i = 0, n = SIZE * SIZE; i < n; i++) {
      const col = COL[W.type[i]] || COL[2];
      const j = i * 4;
      d[j] = col[0]; d[j + 1] = col[1]; d[j + 2] = col[2]; d[j + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    (W.buildings || []).forEach(function (b) {
      g.fillStyle = b.roof || '#fff';
      g.fillRect(b.tx, b.ty, b.w, b.h);
      g.strokeStyle = '#ffffff'; g.lineWidth = 1.2;
      g.strokeRect(b.tx, b.ty, b.w, b.h);
    });
    V_MAP_IMG = c;
    return c;
  }

  function openView(v) { curView = v; if (window.NAV) window.NAV.pushView('v:' + v); renderView(); }
  function closeView(silent) {
    if (!curView) return;
    const p = $('#v3-panel'); if (p) p.remove(); curView = null;
    if (stage) stage.classList.remove('v3-panel-open');
    if (window.NAV) window.NAV.popView(!!silent);
  }
  /* ══════════ 전국도감 1,025종 ══════════ */
  const GEN_NAME = { 1: '1세대', 2: '2세대', 3: '3세대', 4: '4세대', 5: '5세대', 6: '6세대', 7: '7세대', 8: '8세대', 9: '9세대' };
  const GEN_END = { 1: 151, 2: 251, 3: 386, 4: 493, 5: 649, 6: 721, 7: 809, 8: 905, 9: 1025 };
  function genOf(no) { for (let g = 1; g <= 9; g++) if (no <= GEN_END[g]) return g; return 9; }
  let DEXF = { q: '', gen: 'all', type: 'all', own: 'all', page: 0 };
  function dexHas(no) {
    return !!(PS.caught && (PS.caught['s' + no] || PS.caught[no]));
  }
  function dexEntry(no) { return (window.SPECIES_FULL || [])[no - 1] || null; }
  function dexName(sp) { return sp.k; }
  function rerenderDex() { const b = document.getElementById('v3p-body'); if (b) renderDexFullPanel(b); }
  function renderDexFullPanel(body) {
    /* 45차 — 검색어를 칠 때마다 패널을 통째로 다시 그리면 입력칸이 매번 새로 태어나
       포커스·조합 중인 한글이 끊겨 '한 글자만 써지던' 원인이었다.
       이제 검색칸은 그대로 두고 목록(listBox)만 다시 그린다. */
    const ALL = window.SPECIES_FULL || [];
    const TYPES = ['노말', '불꽃', '물', '풀', '전기', '얼음', '격투', '독', '땅', '비행', '에스퍼', '벌레', '바위', '고스트', '드래곤', '악', '강철', '요정'];
    body.innerHTML = '';
    const got = ALL.filter(function (s) { return dexHas(s.i); }).length;
    body.appendChild(el('div', 'p3p-info', '📕 <b>전국도감 1,025종</b> · 등록 <b>' + got + '</b>종 (' + Math.round(got / ALL.length * 100) + '%)'));
    const prog = el('div', 'dex-progress');
    prog.innerHTML = '<i style="width:' + Math.round(got / ALL.length * 100) + '%"></i>';
    body.appendChild(prog);

    const tools = el('div', 'p3p-tools');
    const inp = el('input', 'p3p-search');
    inp.type = 'text';
    inp.placeholder = '이름 또는 번호로 찾기';
    inp.value = DEXF.q;
    inp.setAttribute('autocomplete', 'off');
    inp.addEventListener('input', function () { DEXF.q = this.value.trim(); DEXF.page = 0; drawList(); });
    tools.appendChild(inp);
    body.appendChild(tools);

    const row1 = el('div', 'p3p-tools scrollx');
    [['all', '전체']].concat(Object.keys(GEN_NAME).map(function (g) { return [g, GEN_NAME[g]]; })).forEach(function (g) {
      const b = el('button', 'p3p-tab' + (String(DEXF.gen) === String(g[0]) ? ' on' : ''), g[1]);
      b.addEventListener('click', function () { DEXF.gen = g[0]; DEXF.page = 0; rerenderDex(); });
      row1.appendChild(b);
    });
    body.appendChild(row1);
    const row2 = el('div', 'p3p-tools scrollx');
    [['all', '전체 타입']].concat(TYPES.map(function (t) { return [t, t]; })).forEach(function (t) {
      const b = el('button', 'p3p-tab' + (DEXF.type === t[0] ? ' on' : ''), t[1]);
      b.addEventListener('click', function () { DEXF.type = t[0]; DEXF.page = 0; rerenderDex(); });
      row2.appendChild(b);
    });
    body.appendChild(row2);
    const row3 = el('div', 'p3p-tools');
    [['all', '전체'], ['owned', '보유'], ['missing', '미보유']].forEach(function (o) {
      const b = el('button', 'p3p-tab' + (DEXF.own === o[0] ? ' on' : ''), o[1]);
      b.addEventListener('click', function () { DEXF.own = o[0]; DEXF.page = 0; rerenderDex(); });
      row3.appendChild(b);
    });
    body.appendChild(row3);

    const listBox = el('div', 'dex-full-list');
    body.appendChild(listBox);
    const drawList = function () {
      listBox.innerHTML = '';
      const q = DEXF.q.replace(/^0+/, '').toLowerCase();
      const list = ALL.filter(function (s) {
        if (DEXF.gen !== 'all' && genOf(s.i) !== Number(DEXF.gen)) return false;
        if (DEXF.type !== 'all' && (s.t || []).indexOf(DEXF.type) < 0) return false;
        if (DEXF.own === 'owned' && !dexHas(s.i)) return false;
        if (DEXF.own === 'missing' && dexHas(s.i)) return false;
        if (q && !(String(s.i) === q || s.k.indexOf(DEXF.q) >= 0)) return false;
        return true;
      });
      const per = 60;
      const pages = Math.max(1, Math.ceil(list.length / per));
      if (DEXF.page >= pages) DEXF.page = pages - 1;
      listBox.appendChild(el('div', 'p3p-note', list.length + '종 · ' + (DEXF.page + 1) + ' / ' + pages + '쪽'));
      const grid = el('div', 'p3p-grid dex full');
      list.slice(DEXF.page * per, DEXF.page * per + per).forEach(function (s) {
        const has = dexHas(s.i);
        const c = el('button', 'p3p-item' + (has ? '' : ' unknown'));
        c.innerHTML = '<span class="ic">' + monImg({ id: 's' + s.i }, 38) + '</span>' +
          '<span class="nm">' + esc(s.k) + '</span><span class="nn">No.' + String(s.i).padStart(4, '0') + ' · ' + esc((s.t || []).join('/')) + '</span>' +
          (has ? '<span class="own">✔</span>' : '');
        c.addEventListener('click', function () { openDexEntry(s); });
        grid.appendChild(c);
      });
      listBox.appendChild(grid);
      if (pages > 1) {
        const pg = el('div', 'p3p-pager');
        const p1 = el('button', '', '◀'), mid = el('span', '', (DEXF.page + 1) + ' / ' + pages), p2 = el('button', '', '▶');
        p1.disabled = DEXF.page <= 0; p2.disabled = DEXF.page >= pages - 1;
        p1.addEventListener('click', function () { DEXF.page = Math.max(0, DEXF.page - 1); drawList(); });
        p2.addEventListener('click', function () { DEXF.page = Math.min(pages - 1, DEXF.page + 1); drawList(); });
        pg.appendChild(p1); pg.appendChild(mid); pg.appendChild(p2);
        listBox.appendChild(pg);
      }
    };
    drawList();
  }
  function openDexEntry(s) {
    const has = dexHas(s.i);
    const regKo = { meadow: '초원', forest: '숲', beach: '해변', lake: '호수', canyon: '협곡', desert: '사막', snow: '설산', zero: '에리어 제로' }[s.r] || '초원';
    const ev = (window.EVO_MAP || {})[s.i];
    const evLine = ev ? '진화 — Lv.' + ev[1] + '에 <b>' + esc((dexEntry(ev[0]) || { k: '???' }).k) + '</b>' : '더 진화하지 않아요';
    const root = (window.EVO_ROOT || {})[s.i];
    const from = root && root !== s.i ? (dexEntry(root) || {}).k : null;
    showDialog((has ? '📕 ' : '❓ ') + s.k + ' (No.' + String(s.i).padStart(4, '0') + ')',
      '<div style="text-align:center">' + monImg({ id: 's' + s.i }, 120) + '</div>' +
      '타입 <b>' + esc((s.t || []).join(' · ')) + '</b> · ' + GEN_NAME[genOf(s.i)] +
      '<br>서식지 <b>' + regKo + '</b> · 야생 Lv.' + s.lo + '~' + s.hi +
      '<br>' + evLine + (from ? ' · 진화 계열 시작 <b>' + esc(from) + '</b>' : '') +
      '<br>잡은 횟수 <b>' + ((PS.caught && (PS.caught['s' + s.i] || PS.caught[s.i])) || 0) + '</b>' + (has ? ' · 도감 등록됨 ✔' : ''),
      [{ label: '닫기', run: function () { closeDialog(); } }], { mon: 's' + s.i });
  }

  /* ══════════ 5칸 덱 화면 ══════════ */
  let deckSlotPick = -1;      /* 어떤 덱 칸을 고르는 중인가 */
  let deckSelUid = '';        /* 자세히 보는 포켓몬 */
  let deckMoveSlot = -1;      /* 기술 교체 중인 칸(0~3) */
  function monImg(m, px) {
    const u = (window.ARTLOAD && ARTLOAD.url(m.id)) || '';
    return u ? '<img src="' + u + '" alt="" style="width:' + (px || 44) + 'px;height:' + (px || 44) + 'px;object-fit:contain">' : '<span style="font-size:' + ((px || 44) * 0.7) + 'px">❓</span>';
  }
  function hpPct(m) { return Math.round(clamp(m.hp / m.maxHp, 0, 1) * 100); }
  /* 34차 — 덱 순서 바꾸기. 덱 화면에서 칸을 고른 뒤 ⏮ 1번 선두 / ◀ 앞으로 / 뒤로 ▶ 로
     순서를 바꾸면 PS.deck 배열 순서가 그대로 저장되고, 배틀은 1번부터 출전한다. */
  function moveDeckSlot(from, to) {
    const d = (PS.deck || []).slice();
    if (from < 0 || from >= d.length) return -1;
    to = Math.max(0, Math.min(d.length - 1, to));
    if (to === from) return from;
    const u = d.splice(from, 1)[0];
    d.splice(to, 0, u);
    PS.deck = d.slice(0, 5);
    save();
    return to;
  }
  function renderDeckBody(body) {
    body.innerHTML = '';
    const deck = deckMons();
    const md = miraidonMon();
    body.appendChild(el('div', 'p3p-info',
      '🧬 덱 <b>' + deck.length + '/5</b> · 배틀에서는 따로 교체하지 않으면 <b>1번 → 5번</b> 순서로 자동 출전해요.<br>' +
      '<span style="font-size:12px;color:#6B6B78">순서 바꾸기 — 칸을 누른 뒤 <b>⏮ 1번 선두</b> · <b>◀ 앞으로</b> · <b>뒤로 ▶</b></span>' +
      (md ? '<br>🟣 <b>미라이돈 Lv.' + md.lv + '</b>도 함께 싸워요(60레벨 돌파)!'
          : '<br>🟣 주인공이 <b>Lv.60</b>을 넘으면 미라이돈도 덱 뒤에서 함께 싸워요.')));

    const row = el('div', 'v3deck');
    for (let i = 0; i < 5; i++) {
      const m = deck[i];
      const b = el('button', 'v3deck-slot' + (m ? '' : ' empty') + (m && m.hp <= 0 ? ' fainted' : '') + (deckSlotPick === i ? ' pick' : ''));
      b.innerHTML = '<span class="no">' + (i + 1) + '</span>' +
        (m ? '<span class="im">' + monImg(m, 46) + '</span><b>' + esc(m.name) + '</b><small>Lv.' + m.lv + '<i class="hpb"><i style="width:' + hpPct(m) + '%"></i></i></small>'
           : '<span class="im plus">＋</span><b>비어 있음</b><small>눌러서 넣기</small>');
      b.addEventListener('click', function () { SND.tap(); deckSlotPick = (deckSlotPick === i ? -1 : i); deckMoveSlot = -1; renderDeckBody(body); });
      row.appendChild(b);
    }
    const mb = el('button', 'v3deck-slot' + (md ? ' miraidon' : ' locked'));
    mb.innerHTML = '<span class="no">🟣</span><span class="im">' + (md ? monImg(md, 46) : '🔒') + '</span><b>미라이돈</b><small>' +
      (md ? 'Lv.' + md.lv + '<i class="hpb"><i style="width:' + hpPct(md) + '%"></i></i>' : 'Lv.60 참전') + '</small>';
    mb.addEventListener('click', function () { SND.tap(); deckSelUid = md ? md.uid : ''; deckSlotPick = -1; renderDeckBody(body); });
    row.appendChild(mb);
    body.appendChild(row);

    /* 덱 칸 고르는 중 — 순서 바꾸기 + 보유 포켓몬에서 고른다 */
    if (deckSlotPick >= 0) {
      const i = deckSlotPick;
      if (deck[i]) {
        body.appendChild(el('div', 'p3p-sec', i + 1 + '번 ' + deck[i].name + ' — 순서 바꾸기'));
        const bar = el('div', 'p3p-tools');
        const lastIdx = Math.max(0, Math.min(4, (PS.deck || []).length - 1));
        const mkBtn = function (label, to) {
          const b = el('button', 'p3p-tab', label);
          b.disabled = !(to >= 0 && to <= lastIdx && to !== i);
          b.addEventListener('click', function () {
            SND.tap();
            const nm = deck[i] ? deck[i].name : '포켓몬';
            const ni = moveDeckSlot(i, to);
            deckSlotPick = ni; deckMoveSlot = -1;
            renderDeckBody(body);
            toast(nm + '을(를) ' + (ni + 1) + '번으로 옮겼어요 — 배틀은 1번부터 출전해요');
          });
          return b;
        };
        bar.appendChild(mkBtn('⏮ 1번 선두', 0));
        bar.appendChild(mkBtn('◀ 앞으로', i - 1));
        bar.appendChild(mkBtn('뒤로 ▶', i + 1));
        body.appendChild(bar);
      }
      body.appendChild(el('div', 'p3p-sec', (i + 1) + '번 칸에 넣을 포켓몬'));
      const list = el('div', 'p3p-list');
      (PS.party || []).forEach(function (m) {
        const inDeck = (PS.deck || []).indexOf(m.uid) >= 0;
        const r = el('div', 'p3p-row');
        r.innerHTML = '<span class="ic">' + (inDeck ? '✔' : '•') + '</span><div class="tx"><b>' + esc(m.name) + ' Lv.' + m.lv + '</b><small>HP ' + Math.max(0, m.hp) + '/' + m.maxHp + ' · ' + (inDeck ? '덱 ' + ((PS.deck.indexOf(m.uid) + 1)) + '번' : '대기') + '</small></div>';
        const bt = el('button', 'p3p-buy', inDeck ? '옮기기' : '넣기');
        bt.addEventListener('click', function () {
          SND.tap();
          PS.deck = (PS.deck || []).filter(function (u) { return u !== m.uid; });
          PS.deck.splice(i, 0, m.uid);
          PS.deck = PS.deck.slice(0, 5);
          deckSlotPick = -1; save(); renderDeckBody(body); toast(m.name + '을(를) ' + (i + 1) + '번에 넣었어요');
        });
        r.appendChild(bt);
        list.appendChild(r);
      });
      body.appendChild(list);
      if (PS.deck[i]) {
        const clr = el('button', 'btn wide', '이 칸 비우기');
        clr.addEventListener('click', function () {
          PS.deck.splice(i, 1); deckSlotPick = -1; save(); renderDeckBody(body); toast(i + 1 + '번 칸을 비웠어요');
        });
        body.appendChild(clr);
      }
      return;
    }

    /* 보유 포켓몬 — 하나를 고르면 기술·버프를 보고 기술을 바꾼다 */
    body.appendChild(el('div', 'p3p-sec', '📦 보유 포켓몬 ' + (PS.party || []).length + ' / ' + String(dexMax()).replace(/\B(?=(\d{3})+(?!\d))/g, ',')));
    const own = el('div', 'p3p-list');
    (PS.party || []).forEach(function (m) {
      const di = (PS.deck || []).indexOf(m.uid);
      const r = el('div', 'p3p-row' + (deckSelUid === m.uid ? ' sel' : ''));
      r.innerHTML = '<span class="ic">' + (di >= 0 ? (di + 1) : '·') + '</span><div class="tx"><b>' + esc(m.name) + ' Lv.' + m.lv +
        (m.hp <= 0 ? ' <span style="color:#C24334">기절</span>' : '') + '</b><small>HP ' + Math.max(0, m.hp) + '/' + m.maxHp + ' · 덱 ' + (di >= 0 ? (di + 1) + '번' : '대기') + ' · 기술 ' + (m.moves || []).length + '/4</small></div>';
      r.addEventListener('click', function () { SND.tap(); deckSelUid = (deckSelUid === m.uid ? '' : m.uid); deckMoveSlot = -1; renderDeckBody(body); });
      own.appendChild(r);
    });
    body.appendChild(own);

    const sel = (PS.party || []).find(function (m) { return m.uid === deckSelUid; }) || (md && md.uid === deckSelUid ? md : null);
    if (!sel) return;
    const bf = buffOf(sel);
    const sp = spOf(sel.id) || { type: ['노말'] };
    const card = el('div', 'v3mon-card');
    card.innerHTML = '<div class="hh"><span class="im">' + monImg(sel, 64) + '</span><div class="tx"><b>' + esc(sel.name) + '</b><small>Lv.' + sel.lv + ' · ' + esc((sp.type || []).join('·')) + ' · HP ' + Math.max(0, sel.hp) + '/' + sel.maxHp + '</small>' +
      '<div class="xp"><i style="width:' + Math.round(clamp(sel.exp / violetNeedExp(sel.lv), 0, 1) * 100) + '%"></i></div></div></div>' +
      (bf ? '<div class="buff">🥗 음식 버프 — ' + buffText(bf) + ' <small>(' + Math.max(0, Math.round((bf.until - Date.now()) / 60000)) + '분 남음)</small></div>' : '') +
      (sel.pending && sel.pending.length ? '<div class="buff newmove">✨ 새 기술 대기: ' + esc(sel.pending.join(', ')) + ' — 아래 기술을 눌러 바꿔요</div>' : '');
    body.appendChild(card);

    body.appendChild(el('div', 'p3p-sec', '기술 4칸 — 칸을 누르면 배운 기술로 바꿔요'));
    const grid = el('div', 'p3p-grid');
    for (let i = 0; i < 4; i++) {
      const mv = (sel.moves || [])[i];
      const c = el('button', 'p3p-item' + (deckMoveSlot === i ? ' active' : ''));
      c.innerHTML = '<span class="ic">⚔️</span><span class="nm">' + (mv ? esc(mv[0]) : '비어 있음') + '</span><span class="nn">' + (mv ? (mv[1] || '변화') : '기술 없음') + '</span>';
      c.addEventListener('click', function () { SND.tap(); deckMoveSlot = (deckMoveSlot === i ? -1 : i); renderDeckBody(body); });
      grid.appendChild(c);
    }
    body.appendChild(grid);
    if (deckMoveSlot >= 0) {
      const known = (sel.known || []).filter(function (l) {
        return !(sel.moves || []).some(function (x) { return x[0] === l[0]; });
      });
      body.appendChild(el('div', 'p3p-sec', deckMoveSlot + '번 칸에 넣을 기술 (배운 기술 ' + (sel.known || []).length + '개)'));
      if (!known.length) body.appendChild(el('div', 'p3p-note', '아직 새로 배운 기술이 없어요. 레벨을 올리면 기술을 배워요.'));
      const kg = el('div', 'p3p-grid');
      known.forEach(function (l) {
        const c = el('button', 'p3p-item');
        c.innerHTML = '<span class="ic">📘</span><span class="nm">' + esc(l[0]) + '</span><span class="nn">' + (l[1] || '변화') + ' · Lv.' + l[2] + '</span>';
        c.addEventListener('click', function () {
          const old = sel.moves[deckMoveSlot];
          sel.moves[deckMoveSlot] = [l[0], l[1]];
          sel.pending = (sel.pending || []).filter(function (x) { return x !== l[0]; });
          deckMoveSlot = -1; save(); renderDeckBody(body);
          toast((old ? old[0] + ' 대신 ' : '') + l[0] + ' 기술을 익혔어요');
        });
        kg.appendChild(c);
      });
      body.appendChild(kg);
    }
    const heal = el('button', 'btn wide has-ic');
    heal.innerHTML = '<span class="vi">' + vItemIcon('상처약', 20, '🩹') + '</span><span></span>';
    heal.lastChild.textContent = '상처약으로 이 포켓몬 회복 (' + (PS.bag['상처약'] || 0) + '개)';
    heal.disabled = !PS.bag['상처약'];/**/
    heal.addEventListener('click', function () {
      if (!PS.bag['상처약']) return toast('상처약이 없어요');
      PS.bag['상처약']--; sel.hp = Math.min(sel.maxHp, sel.hp + 20);
      save(); renderDeckBody(body); toast(sel.name + ' HP +20');
    });
    body.appendChild(heal);
  }

  /* 뒤로가기 — 열린 화면(지도·가방·대화) 하나만 닫고 게임은 그대로 계속한다 */
  /* 뒤로가기 — 대화상자·피크닉·도감/가방 같은 서브창을 모두 닫고
     필드(또는 진행 중인 배틀)로 돌아와 계속 플레이한다. 게임은 끄지 않는다. */
  function closeAll() {
    let closed = false;
    if (dialogEl) { try { closeDialog(true); } catch (e) { } closed = true; }
    /* 25차: 건물 안에서 뒤로가기 → 게임 밖이 아니라 필드(게임 자체 메인)로 나온다 */
    if (INT.open) { try { leaveInterior(true); } catch (e) { } closed = true; }
    if (PIC && PIC.open) { try { closePicnic(true); } catch (e) { } closed = true; }
    if (curView) { try { closeView(true); } catch (e) { } closed = true; }
    if (battle.active) {
      /* 배틀 중이면 판을 끄지 않고 메뉴만 처음으로 돌려 계속 싸울 수 있게 한다 */
      if (!battle.busy) { try { renderBattleMenu('main'); } catch (e) { } }
      closed = true;
    }
    if (stage) stage.classList.remove('v3-panel-open');
    return closed;
  }
  function closeTop() {
    if (dialogEl) { closeDialog(true); if (window.NAV) window.NAV.popView(true); return true; }
    if (PIC && PIC.open) { closePicnic(true); if (window.NAV) window.NAV.popView(true); return true; }
    if (curView) { closeView(true); return true; }
    /* 배틀 중 뒤로가기 — 배틀 메뉴만 닫히고 필드/배틀은 그대로 계속된다 */
    if (battle.active) {
      if (battle.busy) return true;
      renderBattleMenu('main');
      return true;
    }
    return false;
  }
  /* ══════════ 82차 — 바이올렛 가방·재료 순서 바꾸기 ══════════
     사용자: "바이올렛 장비창 안에 있는 물건들의 순서를 원하는 대로 바꿀 수 있게"
     · PS.bag 은 { 이름: 개수 } 라서 순서가 따로 없다 → 보이는 순서를 PS.bagOrder(이름 목록)로 정해 저장한다.
       재료도 같은 방식(PS.matOrder).
     · 예전 저장본에는 순서가 없다 — 그때 보이던 순서 그대로 이어 가고, 새로 생긴 물건은 뒤에 붙는다.
     · 사용/장착 동작은 건드리지 않는다(보이는 순서만 바뀐다). */
  var VBAG = { edit: false };
  function vOrderKeys(kind) {
    var obj = (kind === 'mat' ? (PS.materials || {}) : (PS.bag || {}));
    var keys = Object.keys(obj);
    var ord = (kind === 'mat' ? PS.matOrder : PS.bagOrder);
    if (!Array.isArray(ord)) ord = [];
    var out = [];
    ord.forEach(function (k) { if (keys.indexOf(k) >= 0 && out.indexOf(k) < 0) out.push(k); });
    keys.forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); });
    return out;
  }
  function vOrderMove(kind, from, to) {
    var list = vOrderKeys(kind);
    if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return false;
    var k = list.splice(from, 1)[0];
    list.splice(to, 0, k);
    if (kind === 'mat') PS.matOrder = list; else PS.bagOrder = list;
    save(); renderView();
    return true;
  }
  /* B3 — 바이올렛 UI 물품 아이콘(공용 ITEMART · B2) */
  function vItemIcon(name, size, fallback) {
    if (window.ITEMART) return window.ITEMART.icon(name, { size: size || 30, fallback: fallback });
    return fallback || '🎁';
  }
  function vRowsHtml(kind) {
    var obj = (kind === 'mat' ? (PS.materials || {}) : (PS.bag || {}));
    var list = vOrderKeys(kind);
    var icOf = function (k) {
      var fb = kind === 'mat' ? '🧪' : (k === '몬스터볼' ? '🔴' : k === '상처약' ? '💊' : '🎁');
      return vItemIcon(k, 32, fb);
    };
    return list.map(function (k, i) {
      var h = '<div class="p3p-row' + (VBAG.edit ? ' vbag-edit' : '') + '" data-list="' + kind + '" data-k="' + esc(k) + '">' +
        '<span class="ic ic-svg">' + icOf(k) + '</span><div class="tx"><b>' + esc(k) + '</b></div><span>' + (obj[k] | 0) + '개</span>';
      if (VBAG.edit) {
        h += '<span class="p3p-mv">' +
          '<button type="button" data-mv="-1"' + (i <= 0 ? ' disabled' : '') + ' aria-label="위로">▲</button>' +
          '<button type="button" data-mv="1"' + (i >= list.length - 1 ? ' disabled' : '') + ' aria-label="아래로">▼</button></span>';
      }
      return h + '</div>';
    }).join('');
  }
  function vBagBody(body) {
    var html = '<div class="p3p-tools"><button class="p3p-tab' + (VBAG.edit ? ' on' : '') + '" id="v3-bag-edit">↕️ 순서 바꾸기</button></div>';
    if (VBAG.edit) {
      html += '<div class="p3p-note">↕️ <b>순서 바꾸기</b> — 물건 줄의 <b>▲ ▼</b> 로 한 칸씩 옮겨요. 바꾼 순서는 <b>💾 저장하기</b>를 누르면 다음에도 그대로예요.</div>';
    }
    html += (hasRotomGuide()
      ? '<div class="p3p-sec">📱 특별 아이템</div><div class="p3p-list"><div class="p3p-row" id="v3-rotom-row" style="cursor:pointer"><span class="ic ic-svg">' + vItemIcon('공략 로토무', 32, '📱') + '</span><div class="tx"><b>공략 로토무</b><small>게임의 모든 요소 파트별·지역별 공략 — 눌러서 열기</small></div><span>열기 ▶</span></div></div>'
      : '<div class="p3p-note">🏠 우리 집에서 <b>엄마</b>에게 말을 걸면 「📱 공략 로토무」를 받을 수 있어요.</div>') +
      '<div class="p3p-sec">가방</div><div class="p3p-list">' + vRowsHtml('bag') + '</div>' +
      '<div class="p3p-sec">재료</div><div class="p3p-list">' + vRowsHtml('mat') + '</div>';
    body.innerHTML = html;
    var rr = body.querySelector('#v3-rotom-row');
    if (rr) rr.addEventListener('click', function () { openGuideV3(VG.tab || 'basic'); });
    var eb = body.querySelector('#v3-bag-edit');
    if (eb) eb.addEventListener('click', function () { VBAG.edit = !VBAG.edit; renderView(); });
    Array.prototype.forEach.call(body.querySelectorAll('.p3p-row[data-k] button[data-mv]'), function (b) {
      b.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var row = b.parentNode;
        while (row && !(row.getAttribute && row.getAttribute('data-k'))) row = row.parentNode;
        if (!row) return;
        var kind = (row.getAttribute('data-list') === 'mat') ? 'mat' : 'bag';
        var k = row.getAttribute('data-k');
        var from = vOrderKeys(kind).indexOf(k);
        if (from < 0) return;
        vOrderMove(kind, from, from + (+b.getAttribute('data-mv')));
      });
    });
  }

  function renderView() {
    let p = $('#v3-panel');
    if (!p) { p = el('div', 'p3-panel'); p.id = 'v3-panel'; stage.appendChild(p); }
    p.classList.add('on');
    const T = { deck: '🧬 5칸 덱', party: '🧬 5칸 덱', bag: '🎒 가방', craft: '⚗️ 합성', story: '📖 스토리', map: '🗺️ 팔데아 지도', dex: '📕 도감', settings: '⚙️ 설정', status: '📊 상태창', learn: '🎯 학습 빙고 · 칭호 · 오답 복수전' }[curView] || curView;
    if (stage) stage.classList.add('v3-panel-open');
    p.innerHTML = '<div class="p3p-head"><b>' + T + '</b><button class="p3p-x" id="v3p-x" aria-label="닫기">✕</button></div><div class="p3p-body" id="v3p-body"></div>';
    p.querySelector('#v3p-x').addEventListener('click', function () { closeView(); });
    const body = p.querySelector('#v3p-body');
    if (curView === 'learn') {
      /* 81차 — 포코피아와 같은 빙고판(저장도 함께) */
      try { if (window.FUN81) { FUN81.setGame('violet'); FUN81.drain(); FUN81.render(body); } } catch (eF81) { body.innerHTML = '<div class="p3p-empty">학습 빙고를 여는 중 문제가 생겼어요</div>'; }
    } else if (curView === 'party' || curView === 'deck') {
      renderDeckBody(body);
    } else if (curView === 'dex') {
      renderDexFullPanel(body);
    } else if (curView === 'bag') {
      /* 82차 — 가방·재료의 보이는 순서를 원하는 대로 바꾸고 저장한다(PS.bagOrder · PS.matOrder) */
      vBagBody(body);
    } else if (curView === 'craft') {
      const recipes = [
        { n: '몬스터볼', mat: { '철조각': 2, '나무열매': 1 }, out: '몬스터볼', desc: '야생 포켓몬을 잡는 기본 볼' },
        { n: '슈퍼볼', mat: { '철조각': 4, '나무열매': 3 }, out: '슈퍼볼', desc: '몬스터볼보다 잘 잡혀요 (1.6배)' },
        { n: '하이퍼볼', mat: { '철조각': 8, '별의모래': 2 }, out: '하이퍼볼', desc: '가장 잘 잡히는 볼 (2.4배)' },
        { n: '상처약', mat: { '나무열매': 2 }, out: '상처약', desc: '체력을 20 회복' },
        { n: '진화의돌', mat: { '별의모래': 3, '철조각': 2 }, out: '진화의돌', desc: '특정 포켓몬을 진화' },
        { n: '불꽃의돌', mat: { '불꽃꽃': 3, '별의모래': 1 }, out: '불꽃의돌', desc: '불꽃 포켓몬 진화' }
      ];
      /* 29차 — 제작대 없이: 재료와 레시피만 있으면 어디서든 학습 문제를 풀고 만든다 */
      body.innerHTML = '<div class="p3p-note">🧪 <b>재료와 레시피만 있으면 어디서든</b> 만들 수 있어요. 문제를 맞히면 뚝딱 완성!</div>' +
        '<div class="p3p-list">' + recipes.map(function (r, i) {
        const can = !P.crafting && Object.keys(r.mat).every(function (k) { return (PS.materials[k] || 0) >= r.mat[k]; });
        return '<div class="p3p-row"><span class="ic ic-svg">' + vItemIcon(r.n, 32, '⚗️') + '</span><div class="tx"><b>' + r.n + '</b><small>' + r.desc + ' · ' + Object.keys(r.mat).map(function (k) { return k + ' ' + r.mat[k]; }).join(', ') + '</small></div><button class="p3p-buy" data-cr="' + i + '"' + (can ? '' : ' disabled') + '>합성</button></div>';
      }).join('') + '</div>';
      body.querySelectorAll('[data-cr]').forEach(function (b) {
        b.addEventListener('click', function () {
          const r = recipes[+b.dataset.cr];
          if (P.crafting) return toast('이미 만들고 있어요');
          if (!Object.keys(r.mat).every(function (k) { return (PS.materials[k] || 0) >= r.mat[k]; })) return toast('재료가 부족해요');
          /* 문제를 맞혀야 완성 — 틀리면 재료는 그대로 두고 처음부터 */
          askCraftQuiz(function (ok) {
            if (!ok) { toast('문제를 틀려 제작이 취소됐어요 — 다시 도전!'); return; }
            if (P.crafting) return;
            if (!Object.keys(r.mat).every(function (k) { return (PS.materials[k] || 0) >= r.mat[k]; })) return toast('재료가 부족해요');
            P.crafting = true;
            if (playerChar) { playerChar.setMode('craft'); }
            try { SND.tap && SND.tap(); } catch (e) { }
            craftSparks(10);
            toast('🔨 ' + r.n + ' 만드는 중…');
            setTimeout(function () {
              P.crafting = false;
              if (playerChar && !P.ride) playerChar.setMode('idle');
              Object.keys(r.mat).forEach(function (k) { PS.materials[k] -= r.mat[k]; });
              PS.bag[r.out] = (PS.bag[r.out] || 0) + 1;
              bump('craft');
              save(); renderView();
              toast('✅ ' + r.n + ' 완성!');
              try { SND.ok && SND.ok(); } catch (e) { }
              craftSparks(14);
            }, 1400);
          }, r.n);
        });
      });
    } else if (curView === 'map') {
      body.innerHTML = '<div class="p3p-note">지도에서 장소를 <b>두 번</b> 누르면 바로 그 앞으로 이동해요(한 번 누르면 그 자리로 이동) · <b>두 손가락</b>으로 확대하고 한 손가락으로 끌어서 옮길 수 있어요 · 🏫 체육관 · 🏥 센터 · 🛒 숍 · ⭐ 스타단 · 👑 사천왕</div>' +
        '<div class="p3-mapwrap"><canvas id="v3-map" class="p3-map" width="720" height="720"></canvas>' +
        '<div class="p3-zoomctl"><button class="p3-zoomb" data-z="out" aria-label="축소">−</button>' +
        '<button class="p3-zoomb p3-zoomb-mid" data-z="reset" aria-label="처음 크기로">1x</button>' +
        '<button class="p3-zoomb" data-z="in" aria-label="확대">+</button></div></div>' +
        '<div class="p3p-note">🔴 지금 내 위치 · 장소를 두 번 누르면 지도가 닫히고 바로 플레이가 이어져요</div>';
      const cv = body.querySelector('#v3-map');
      const ctl = body.querySelector('.p3-zoomctl');
      const VW = cv.width, VH = cv.height, CX = VW / 2, CY = VH / 2;
      const ZMIN = 1, ZMAX = 3.5;             // 1배(화면에 꽉 참) ~ 3.5배
      const cell = VW / SIZE;
      let zoom = 1, panX = 0, panY = 0;

      function clampPan() {
        const mx = VW * (zoom - 1) / 2, my = VH * (zoom - 1) / 2;
        panX = Math.max(-mx, Math.min(mx, panX));
        panY = Math.max(-my, Math.min(my, panY));
        if (zoom <= ZMIN) { zoom = ZMIN; panX = 0; panY = 0; }
      }
      function syncZoomLabel() {
        const b = ctl.querySelector('.p3-zoomb-mid');
        const t = Math.round(zoom * 10) / 10;
        if (b) b.textContent = (t % 1 === 0 ? t.toFixed(0) : t.toFixed(1)) + 'x';
        cv.dataset.zoom = zoom.toFixed(3);
        cv.dataset.pan = panX.toFixed(1) + ',' + panY.toFixed(1);
        cv.style.cursor = zoom > 1.001 ? 'grab' : 'pointer';
      }
      function draw() { drawVioletMap(cv, { zoom: zoom, panX: panX, panY: panY }); syncZoomLabel(); }
      /* 화면(캔버스) 좌표 → 확대·이동이 반영된 월드 타일 좌표 */
      function screenToWorld(px, py) {
        return {
          x: Math.round(((px - CX - panX) / zoom + CX) / cell),
          z: Math.round(((py - CY - panY) / zoom + CY) / cell)
        };
      }
      function clientToCanvas(clientX, clientY) {
        const r = cv.getBoundingClientRect();
        return { x: (clientX - r.left) / (r.width || 1) * VW, y: (clientY - r.top) / (r.height || 1) * VH };
      }
      function zoomAt(cx, cy, z) {
        z = Math.max(ZMIN, Math.min(ZMAX, z));
        const wx = (cx - CX - panX) / zoom + CX;
        const wy = (cy - CY - panY) / zoom + CY;
        zoom = z;
        panX = cx - CX - (wx - CX) * zoom;
        panY = cy - CY - (wy - CY) * zoom;
        clampPan(); draw();
      }
      let pinch = null, panPt = null, tapInfo = null;

      function touchMid(a, b) { return clientToCanvas((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2); }
      function touchDist(a, b) { return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }

      cv.addEventListener('touchstart', function (e) {
        if (e.touches.length >= 2) {
          e.preventDefault();
          panPt = null; tapInfo = null;
          const a = e.touches[0], b = e.touches[1], m = touchMid(a, b);
          pinch = { d0: Math.max(1, touchDist(a, b)), zoom0: zoom,
            wx: (m.x - CX - panX) / zoom + CX, wy: (m.y - CY - panY) / zoom + CY };
        } else if (e.touches.length === 1) {
          const t0 = e.touches[0];
          tapInfo = { x: t0.clientX, y: t0.clientY, t: performance.now(), moved: false };
          panPt = null;
        }
      }, { passive: false });

      cv.addEventListener('touchmove', function (e) {
        if (pinch && e.touches.length >= 2) {
          e.preventDefault();
          const a = e.touches[0], b = e.touches[1], m = touchMid(a, b);
          const z = Math.max(ZMIN, Math.min(ZMAX, pinch.zoom0 * (touchDist(a, b) / pinch.d0)));
          zoom = z;
          panX = m.x - CX - (pinch.wx - CX) * zoom;
          panY = m.y - CY - (pinch.wy - CY) * zoom;
          clampPan(); draw();
          return;
        }
        if (e.touches.length === 1 && tapInfo && zoom > 1.001) {
          /* 확대한 상태에서 한 손가락으로 끌면 지도가 따라 움직인다 */
          const t0 = e.touches[0], p = clientToCanvas(t0.clientX, t0.clientY);
          if (!panPt) panPt = { x: p.x, y: p.y };
          if (Math.abs(t0.clientX - tapInfo.x) > 8 || Math.abs(t0.clientY - tapInfo.y) > 8) tapInfo.moved = true;
          if (tapInfo.moved) {
            e.preventDefault();
            panX += p.x - panPt.x; panY += p.y - panPt.y;
            panPt = { x: p.x, y: p.y };
            clampPan(); draw();
          }
        }
      }, { passive: false });

      cv.addEventListener('touchend', function (e) {
        const wasPinch = !!pinch;
        if (pinch && e.touches.length < 2) pinch = null;
        if (e.touches.length === 1) {
          /* 두 손가락 → 한 손가락: 남은 손가락으로 이동을 이어 간다(톡으로 치지 않는다) */
          const t0 = e.touches[0];
          tapInfo = { x: t0.clientX, y: t0.clientY, t: performance.now(), moved: true };
          panPt = null;
          return;
        }
        if (e.touches.length > 0) return;
        const ti = tapInfo; tapInfo = null; panPt = null;
        if (wasPinch || !ti || ti.moved || performance.now() - ti.t > 600) return;
        const t = e.changedTouches && e.changedTouches[0];
        onTap(t ? t.clientX : ti.x, t ? t.clientY : ti.y);
      }, { passive: false });

      cv.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'touch') return;
        const p = clientToCanvas(e.clientX, e.clientY);
        panPt = zoom > 1.001 ? { x: p.x, y: p.y } : null;
        tapInfo = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
        try { cv.setPointerCapture(e.pointerId); } catch (err) { }
      });
      cv.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch' || !tapInfo) return;
        if (Math.abs(e.clientX - tapInfo.x) > 8 || Math.abs(e.clientY - tapInfo.y) > 8) tapInfo.moved = true;
        if (!tapInfo.moved || !panPt) return;
        const p = clientToCanvas(e.clientX, e.clientY);
        panX += p.x - panPt.x; panY += p.y - panPt.y; panPt = { x: p.x, y: p.y };
        clampPan(); draw();
      });
      cv.addEventListener('pointerup', function (e) {
        if (e.pointerType === 'touch') return;
        const ti = tapInfo; tapInfo = null; panPt = null;
        if (!ti || ti.moved || performance.now() - ti.t > 600) return;
        onTap(e.clientX, e.clientY);
      });
      cv.addEventListener('pointercancel', function () { tapInfo = null; panPt = null; });
      /* 데스크톱: 마우스 휠로도 확대·축소 */
      cv.addEventListener('wheel', function (e) {
        e.preventDefault();
        const p = clientToCanvas(e.clientX, e.clientY);
        zoomAt(p.x, p.y, zoom * Math.pow(1.0018, -e.deltaY));
      }, { passive: false });
      ctl.querySelectorAll('[data-z]').forEach(function (b) {
        b.addEventListener('click', function (ev) {
          ev.stopPropagation();
          const k = b.getAttribute('data-z');
          if (k === 'in') zoomAt(CX + panX, CY + panY, zoom * 1.4);
          else if (k === 'out') zoomAt(CX + panX, CY + panY, zoom / 1.4);
          else { zoom = 1; panX = 0; panY = 0; draw(); }
        });
      });

      let lastTap = 0, lastXY = null, tapTimer = null;
      function tileOf(clientX, clientY) {
        const p = clientToCanvas(clientX, clientY);
        return screenToWorld(p.x, p.y);
      }
      function buildingAtTile(tx, tz) {
        let best = null;
        W.buildings.forEach(function (b) {
          if (tx >= b.tx - 1 && tx < b.tx + b.w + 1 && tz >= b.ty - 1 && tz < b.ty + b.h + 2) best = b;
        });
        return best;
      }
      function goPlace(b) {
        closeView();
        place(b.cx, b.ty + b.h + 1.5);
        updateCamera(0, true); save();
        toast('🗺️ ' + b.name + ' 앞으로 이동했어요');
      }
      function goTile(tx, tz) {
        if (tx < 1 || tz < 1 || tx > SIZE - 2 || tz > SIZE - 2) { toast('그 자리로는 갈 수 없어요'); return; }
        const sp = freeSpot(tx + 0.5, tz + 0.5);
        closeView();
        place(sp.x, sp.z); updateCamera(0, true); save();
        toast(W.isWater(tx, tz) ? '물가로 이동했어요' : '지도에서 이동했어요');
      }
      function onTap(clientX, clientY) {
        const p = tileOf(clientX, clientY), now = performance.now();
        const dbl = lastXY && now - lastTap < 380 && Math.hypot(clientX - lastXY.x, clientY - lastXY.y) < 34;
        lastTap = now; lastXY = { x: clientX, y: clientY };
        if (dbl) {
          clearTimeout(tapTimer); tapTimer = null;
          const b = buildingAtTile(p.x, p.z);
          if (b) goPlace(b); else goTile(p.x, p.z);
          return;
        }
        clearTimeout(tapTimer);
        tapTimer = setTimeout(function () { goTile(p.x, p.z); }, 200);
      }
      cv.addEventListener('dblclick', function (e) {
        clearTimeout(tapTimer);
        const p = tileOf(e.clientX, e.clientY);
        const b = buildingAtTile(p.x, p.z);
        if (b) goPlace(b); else goTile(p.x, p.z);
      });
      draw();
    } else if (curView === 'status') {
      /* 26차 — 바이올렛 상태창: 레벨·누적 경험치·다음 레벨까지·덱 상태·배지·스토리 */
      const m = ensureMon() || {};
      const lv = m.lv || 1;
      const exp = m.exp || 0;
      const need = violetNeedExp(lv);
      const pct = Math.max(0, Math.min(100, Math.round(exp / need * 100)));
      const deckN = (PS.deck || []).length || (PS.party || []).length || 0;
      const aliveN = (PS.party || []).filter(function (x) { return (x.hp || 0) > 0; }).length;
      const mq = mainQuest();
      body.innerHTML = '<div class="p3p-list">' +
        '<div class="p3p-row"><span class="ic">' + monImg(m, 46) + '</span><div class="tx"><b>' + esc(m.name || '파트너') + ' Lv.' + lv + '</b><small>경험치 ' + exp + ' / ' + need + ' · 다음 레벨까지 ' + Math.max(0, need - exp) + '</small></div><span class="p3p-note">' + pct + '%</span></div>' +
        '<div class="p3p-row"><span class="ic">❤️</span><div class="tx"><b>체력</b><small>' + Math.max(0, m.hp || 0) + ' / ' + (m.maxHp || 0) + '</small></div></div>' +
        '<div class="p3p-row"><span class="ic">🧬</span><div class="tx"><b>덱</b><small>' + deckN + '칸 사용 · 살아 있는 포켓몬 ' + aliveN + '마리</small></div></div>' +
        '<div class="p3p-row"><span class="ic">🏅</span><div class="tx"><b>체육관 배지</b><small>' + (PS.badges || 0) + ' / 8 · 사천왕 ' + (PS.elite || 0) + '/4 · 스타단 ' + (PS.stars || 0) + '/5</small></div></div>' +
        '<div class="p3p-row"><span class="ic">📜</span><div class="tx"><b>메인 미션</b><small>' + (mq ? (mainState().idx + 1) + '/' + STORY.length + ' · ' + esc(mq.title) + ' — ' + esc(mq.desc) : '완료') + '</small></div></div>' +
        '<div class="p3p-row"><span class="ic">📕</span><div class="tx"><b>도감</b><small>' + Object.keys(PS.caught || {}).length + '종 등록</small></div></div>' +
        '</div>';
    } else if (curView === 'settings') {
      body.innerHTML =
        '<div class="p3p-info">⚙️ 테라 배틀 설정</div>' +
        '<div class="p3p-list">' +
        '<div class="p3p-row"><span class="ic">💾</span><div class="tx"><b>저장하고 나가기</b><small>지금 진행 상황을 저장하고 게임 선택 화면으로 나가요</small></div><button class="p3p-buy" id="v3-exit">나가기</button></div>' +
        '<div class="p3p-row"><span class="ic">🗒️</span><div class="tx"><b>저장하기</b><small>지금 진행 상황을 이 기기에 저장해요</small></div><button class="p3p-buy" id="v3-save">저장</button></div>' +
        '<div class="p3p-row"><span class="ic">📤</span><div class="tx"><b>저장 데이터 내보내기 / 불러오기</b><small>다른 기기로 이어하기 — 파일 또는 백업 코드</small></div><button class="p3p-buy" id="v3-bk">열기</button></div>' +
        '<div class="p3p-row"><span class="ic">🎒</span><div class="tx"><b>재민이 바이올렛 초기화</b><small>재민이 저장의 테라 배틀 진행만 지워요 — 마스터 저장은 그대로</small></div><button class="p3p-buy" id="v3-reset-j">초기화</button></div>' +
        '<div class="p3p-row"><span class="ic">🔑</span><div class="tx"><b style="color:#C0271A">마스터 바이올렛 초기화</b><small>마스터 저장의 테라 배틀 진행만 지워요 — 재민이 저장은 그대로 · 마스터 코드 확인</small></div><button class="p3p-buy" id="v3-reset-m" style="background:linear-gradient(160deg,#F07361,#C0271A);color:#fff;box-shadow:0 2px 0 #8E1D12">초기화</button></div>' +
        '</div>' +
        /* 24차 — 테라 배틀 설정: 배경음(BGM)·효과음(SFX) 따로 */
        '<div class="p3p-info" style="margin-top:12px">🔊 소리 (테라 배틀)</div>' +
        '<div class="p3p-list">' +
        '<div class="p3p-row"><span class="ic">🎵</span><div class="tx"><b>배경음 (BGM)</b><small>팔데아 필드·배틀 배경 음악</small></div><button class="p3p-buy" id="v3-bgm">' + (SND.gameOn('violet', 'bgm') ? '🔊 켜짐' : '🔇 꺼짐') + '</button></div>' +
        '<div class="p3p-row"><span class="ic">🔔</span><div class="tx"><b>효과음 (SFX)</b><small>울음소리·기술·몬스터볼·UI 소리</small></div><button class="p3p-buy" id="v3-sfx">' + (SND.gameOn('violet', 'sfx') ? '🔊 켜짐' : '🔇 꺼짐') + '</button></div>' +
        '</div>' +
        /* 4단계 — 테라 배틀 진동 ON/OFF */
        '<div class="p3p-info" style="margin-top:12px">📳 진동 (테라 배틀)</div>' +
        '<div class="p3p-list">' +
        '<div class="p3p-row"><span class="ic">📳</span><div class="tx"><b>진동</b><small>포획 성공·약점·테라버스트·배지·스타단 격파·피격·오답 때 울려요</small></div><button class="p3p-buy" id="v3-vib">' + (window.VIB && VIB.on('violet') ? '🔊 켜짐' : '🔇 꺼짐') + '</button></div>' +
        '</div>' +
        '<div class="p3p-note">💾 <b>저장하고 나가기</b>·<b>저장하기</b>를 누른 때만 이 기기에 저장돼요. 저장하지 않고 나가면 다음에 시작할 때 직전 저장 상태로 돌아가요. 이 화면의 ‘닫기’는 필드로 돌아가요.</div>';
      body.querySelector('#v3-exit').addEventListener('click', function () {
        /* 저장하고 나가기: 진행을 저장한 뒤 3가지 게임 선택 화면으로 */
        commit();
        try { if (window.CLOUD) CLOUD.push(true); } catch (e) { }
        if (window.UI && UI.toast) UI.toast('💾 저장했어요 — 게임 선택 화면으로 돌아갑니다');
        if (window.NAV && NAV.home) { setTimeout(function () { NAV.home(); }, 150); }
        else closeView(true);
      });
      body.querySelector('#v3-save').addEventListener('click', function () {
        commit(); toast('저장되었습니다!');
        try { if (window.CLOUD) CLOUD.push(true); } catch (e) { }
      });
      /* 47차 — 기기 간 저장 데이터(파일·백업 코드) 창 */
      var v3bk = body.querySelector('#v3-bk');
      if (v3bk) v3bk.addEventListener('click', function () { if (window.UI && UI.openBackup) UI.openBackup('export'); });
      ['bgm', 'sfx'].forEach(function (key) {
        const b = body.querySelector('#v3-' + key);
        if (!b) return;
        b.addEventListener('click', function () {
          const v = SND.setGameSound('violet', key, !SND.gameOn('violet', key));
          b.textContent = v ? '🔊 켜짐' : '🔇 꺼짐';
          toast((key === 'bgm' ? '🎵 배경음' : '🔔 효과음') + (v ? ' 켬' : ' 끔'));
        });
      });
      const v3vib = body.querySelector('#v3-vib');
      if (v3vib) v3vib.addEventListener('click', function () {
        const v = VIB.toggle('violet');
        v3vib.textContent = v ? '🔊 켜짐' : '🔇 꺼짐';
        toast('📳 진동 ' + (v ? '켬' : '끔'));
        if (v) VIB.play('violet', 'weak');
      });
      const vResetMem = function () {
        /* 22차 — 저장 파일까지 지운다(메모리 상태를 다시 쓰지 않는다) */
        try { localStorage.removeItem(SAVE); } catch (e) { }
        PS = defState(); DIRTY = false;
      };
      body.querySelector('#v3-reset-j').addEventListener('click', function () {
        UI.confirmGameResetNs('jaemin', ['violet3d.v2'], { name: '바이올렛(테라 배틀)', onCurrent: vResetMem, reload: true });
      });
      body.querySelector('#v3-reset-m').addEventListener('click', function () {
        UI.confirmGameResetNs('master', ['violet3d.v2'], { name: '바이올렛(테라 배틀)', onCurrent: vResetMem, reload: true });
      });
    } else if (curView === 'story') {
      /* 27차 — 메인 미션은 '지금 + 앞으로 4개' 5개만, 서브는 오늘의 5개만 */
      const st = mainState();
      const win = mainWindow(5);
      const SDP = subDaySt() || { ready: {}, done: {} };
      const mq = STORY[st.idx];
      const gateCh0 = mq ? storyGateOf(mq.c) : 0;
      const gateCh = (gateCh0 && !((PS.story || {})['chGate' + gateCh0])) ? gateCh0 : 0;
      const gateReady = gateCh ? storyCondNoGate(mq.c) : false;
      const gateInfo = gateCh && V3_CH_GATE[gateCh] ? V3_CH_GATE[gateCh] : null;
      body.innerHTML =
        '<div class="p3p-info">📜 <b>메인 미션</b> · ' + Math.min(st.idx + 1, STORY.length) + ' / ' + STORY.length +
        '단계' + (mq ? ' — ' + (MAIN_CH_NAME[mq.ch] || '') : ' · 모두 완료') + '</div>' +
        (gateInfo ? '<div class="p3p-info" style="background:#FFF3D6;border:1px solid #E8C878;border-radius:12px;padding:10px;margin-bottom:8px">🚪 <b>' + gateInfo.name + ' 관문</b> — <b>학습 문제 ' + gateInfo.n + '개</b>를 연속으로 맞혀야 다음 장으로 넘어가요. (보상 +' + gateInfo.coin + '코인 · 경험치 +' + gateInfo.exp + ')<br>' +
          (gateReady ? '<button class="p3p-buy" id="v3-chgate">🚪 관문 도전 (문제 ' + gateInfo.n + '개)</button>' : '<small>이 장의 다른 목표를 먼저 채워야 관문이 열려요.</small>') + '</div>' : '') +
        '<div class="p3p-list">' + win.map(function (q, i) {
          const now = i === 0;
          const ready = q.done();
          return '<div class="p3p-row"><span class="ic">' + (now ? '▶️' : '⬜') + '</span>' +
            '<div class="tx"><b>' + q.title + '</b><small>' + q.desc + '</small></div>' +
            '<span style="white-space:nowrap;color:' + (now && ready ? '#2F7A4A' : '#8A8A96') + '">' + (now ? (ready ? '완료 가능' : '진행 중') : '예정') + '</span></div>';
        }).join('') + '</div>' +
        '<div style="margin-top:8px;font-size:12px;color:#667">완료한 메인 미션은 목록에서 사라지고, 늘 지금 미션부터 5개만 보여요. 스토리를 진행하면 자동으로 다음 미션으로 넘어가요.</div>' +
        '<div class="p3p-title" style="margin:14px 0 6px;font-weight:700">📜 오늘의 서브 미션 · 5개 (매일 바뀜)</div>' +
        '<div class="p3p-list">' + todaySubs().map(function (q) {
          const done = !!SDP.done[q.id];
          const v = Math.min(q.need, subValue(q));
          const pct = Math.round(v / q.need * 100);
          const ready = !done && v >= q.need;
          return '<div class="p3p-row"><span class="ic">' + (done ? '✅' : ready ? '🎁' : '⬜') + '</span>' +
            '<div class="tx"><b>' + q.title + '</b><small>' + v + '/' + q.need + ' · 보상 ' + subRewardText(q) + '</small>' +
            '<span style="display:block;height:5px;border-radius:3px;background:#e8ecf2;margin-top:4px"><span style="display:block;height:5px;border-radius:3px;background:' + (done ? '#8A8A96' : '#4FA86B') + ';width:' + (done ? 100 : pct) + '%"></span></span></div>' +
            (done ? '<span style="color:#8A8A96">완료</span>'
              : ready ? '<button class="p3p-buy" data-claim="' + q.id + '">🎁 받기</button>'
                : '<span>' + v + '/' + q.need + '</span>') + '</div>';
        }).join('') + '</div>' +
        '<div style="margin-top:10px;font-size:12px;color:#667">서브 미션은 날짜가 바뀌면 새로 5개가 뽑혀요(전체 ' + SUBS.length + '종). NPC에게 말을 걸면 오늘의 부탁을 함께 해 줘요.</div>';
      body.querySelectorAll('[data-claim]').forEach(function (b) {
        b.addEventListener('click', function () {
          const q = SUBS.find(function (x) { return x.id === b.dataset.claim; });
          if (!q) return;
          if (subClaim(q)) renderView();
        });
      });
      const gb = body.querySelector('#v3-chgate');
      if (gb) gb.addEventListener('click', function () { v3ChapterGate(gateCh); });
    }
  }

  const NAME2CHAR = {};
  function knownFace(name) {
    if (!window.CHARS) return null;
    if (!NAME2CHAR.__built) {
      window.CHARS.LIST.forEach(function (c) { if (c.name && !c.generic) NAME2CHAR[c.name] = c.id; });
      NAME2CHAR['클라벨 교장'] = 'clavell'; NAME2CHAR['간호순'] = 'nurse'; NAME2CHAR['박사님'] = 'professor';
      NAME2CHAR['프렌들리숍 점원'] = 'clerk'; NAME2CHAR['지니어 선생님'] = 'jacq';
      NAME2CHAR.__built = 1;
    }
    const id = NAME2CHAR[String(name).replace(/<[^>]*>/g, '').trim()];
    if (!id) return null;
    const url = window.CHARS.art(id);
    return url ? { id: id, url: url } : null;
  }

  function showDialog(title, body, actions, opt) {
    if (dialogEl) { closeDialog(true); if (window.NAV) window.NAV.popView(true); }
    const d = el('div', 'p3-dialog');
    const fc = knownFace(title);
    d.innerHTML = '<div class="dlg-card' + (fc ? ' has-face' : '') + '">' +
      (fc ? '<div class="dlg-face"><img src="' + fc.url + '" alt=""></div>' : '') +
      '<div class="dlg-main"><h3>' + title + '</h3><div class="dlg-body">' + body + '</div><div class="dlg-acts"></div></div></div>';
    const a = d.querySelector('.dlg-acts');
    (actions || []).forEach(function (x) {
      const b = el('button', '', x.label);
      if (x.ic) {
        b.innerHTML = '<span class="vi">' + vItemIcon(x.ic, 20) + '</span><span class="vl"></span>';
        b.lastChild.textContent = x.label; b.classList.add('has-ic');
      }
      b.addEventListener('click', x.run); a.appendChild(b);
    });
    stage.appendChild(d);
    dialogEl = d;
    /* 24차 — 포켓몬과의 대화: 창이 열려 있는 동안 그 포켓몬 울음소리가 말하듯 되풀이된다 */
    try {
      if (window.CRY) {
        let mon = opt && opt.mon;
        if (!mon) { const dex = window.CRY.dexOf(String(title || '').replace(/<[^>]*>/g, '').replace(/^[^가-힣A-Za-z]+/, '').trim()); if (dex) mon = dex; }
        if (mon) {
          const txt = String(bodyHtml || '');
          const want = /\?/.test(txt) ? 'flustered' : 'joy';
          CRY.talk(mon, 1, { emo: emoNext(mon, want) });
        }
      }
    } catch (e) { }
    if (window.NAV) window.NAV.pushView('vdlg');
  }
  let dialogEl = null;
  function closeDialog(quiet) {
    if (window.CRY) { try { CRY.talkStop(); } catch (e) { } }
    if (dialogEl && dialogEl.parentNode) dialogEl.remove();
    dialogEl = null;
    if (!quiet && window.NAV) window.NAV.popView();
  }

  /* ── 건물 패널 ── */
  function centerPanel() {
    showDialog('🏥 포켓몬센터', '포켓몬을 회복할까요?', [
      { label: '회복하기', run: function () { PS.mon.hp = PS.mon.maxHp; save(); updateHUD(); closeDialog(); toast('포켓몬이 건강해졌어요!'); } },
      { label: '닫기', run: closeDialog }
    ]);
  }
  function martPanel() {
    const items = [['몬스터볼', 200], ['슈퍼볼', 600], ['하이퍼볼', 1200], ['상처약', 300], ['진화의돌', 1200], ['불꽃의돌', 1500]];
    showDialog('🛒 프렌들리숍', '무엇을 살까요?', items.map(function (it) {
      return { label: it[0] + ' (' + it[1] + '코인)', ic: it[0], run: function () {
        if (PS.coins < it[1]) return toast('코인이 부족해요');
        PS.coins -= it[1]; PS.bag[it[0]] = (PS.bag[it[0]] || 0) + 1;
        save(); updateHUD(); toast(it[0] + ' 구입!', 2200, it[0]);
      } };
    }).concat([{ label: '닫기', run: closeDialog }]));
  }
  function academyPanel() {
    showDialog('🏫 오렌지 아카데미', '선생님과 학생들이 반겨 줍니다.',
      [{ label: '수업 듣기 (+EXP)', run: function () {
        PS.classDone = 1; gainExp(20); closeDialog();
        toast('수업을 들었어요! 경험치 +20');
        storyCheck();
      } },
      { label: '닫기', run: closeDialog }]);
  }
  /* ══════════ 42차 — 📱 공략 로토무: 바이올렛 전체 공략(파트별·지역별) ══════════
     포코피아 로사 공략과 같은 수준으로, 초보자가 이대로만 따라 하면 되게 정리했다. */
  const V3_GUIDE = [
    {
      id: 'basic', t: '① 조작·이동·바이크·아카데미', h:
        '<b>이 게임은?</b><br>넓은 팔데아 지방(1000×1000)을 누비며 포켓몬을 잡고, 배틀하고, <b>8장 스토리 「리코·로드의 아카데미 모험과 팔데아 3루트」</b>를 따라가는 3D 모험 게임이에요. <b>메인 90단계</b>(8장)를 따라가면 자연스럽게 성장해요. 각 장의 마지막 <b>🚪 장 관문</b>은 <b>학습 문제 3개를 연속으로 맞혀야</b> 열려요.<br><br>' +
        '<b>화면 보기</b><br>· 화면을 <b>끌면</b> 시선 회전(360° 상하좌우).<br>· 두 손가락으로 확대·축소.<br><br>' +
        '<b>걷기·달리기</b><br>· 왼쪽 조이스틱으로 이동, 끝까지 밀면 <b>달리기</b>.<br>· 컴퓨터: <b>WASD/방향키</b>, 달리기 <b>Shift</b>.<br><br>' +
        '<b>행동 버튼</b><br>· 오른쪽 아래 버튼이 상황에 맞게 <b>대화하기/조사하기/타기/내리기</b>로 바뀝니다.<br>· 컴퓨터: <b>Space/E</b>.<br><br>' +
        '<b>오른쪽 2열 버튼</b><br>🗺️ 지도 · 📕 도감 · 📖 스토리 · 🎒 가방 · ⚗️ 합성 · 🧬 덱 · 🟣 라이드 · 🦘 점프 · 🏃 달리기 · 🥪 피크닉 · 📊 상태 · 🎯 빙고 · 📷 찰칵 · ⚙️ 설정.<br>' +
        '· <b>🧬 덱</b>이 함께 싸우는 파티, <b>⚗️ 합성</b>이 제작, <b>📷 찰칵</b>이 사진이에요. <b>🎯 빙고</b>는 포코피아·뿌요&amp;테트리스·마리오와 함께 쓰는 5×5 학습 빙고예요.<br>' +
        '· 가방·재료 창은 위의 <b>↕️ 순서 바꾸기</b>로 물건 순서를 바꿀 수 있어요(줄의 ▲ ▼). 바꾼 순서는 저장하면 그대로예요.<br><br>' +
        '<b>🏍️ 미라이돈 라이드(바이크)</b><br>· 스토리에서 <b>미라이돈을 구출</b>하면 해금돼요(8장).<br>· <b>🟣 버튼</b>으로 타고/내리고, 탄 상태에서 <b>🦘 점프</b>로 장애물을 넘어요.<br>· 물 위에서는 <b>수상 라이드</b>로 물을 건너고, 절벽에서는 <b>벽타기</b>가 돼요.<br>· 빠르게 달리다 부딪히면 잠깐 멈추니, 좁은 곳에서는 속도를 줄이세요.<br><br>' +
        '<b>🏫 오렌지 아카데미</b><br>· 지니어 선생님에게 말을 걸면 <b>수업·도감 진행</b>을 확인할 수 있어요.<br>· 클라벨 교장은 스토리 안내를 해 줘요.<br>· <b>테라스탈</b>은 <b>아카데미 테라스탈 실습 미션</b>(학습 문제 2개 연속 정답 → 실습 배틀 승리)을 마치면 배틀에서 쓸 수 있어요. 수업을 들으면 <b>경험치 +20</b> 보너스를 받아요.' +
        '<br><br><b>🎮 게임 랜드 들어가기</b><br>· <b>처음 한 번만</b> 학년과 난이도(기본·도전·심화 중 <b>2가지 이상 3가지까지</b>)를 골라요.<br>· 다음부터는 오늘의 공부 미션을 마치면 나오는 <b>입장 코드</b>를 넣으면 게임 랜드가 열려요.<br>· 학년·문제 난이도는 <b>게임 랜드 전체 설정(⚙)</b>에서만 <b>마스터 코드</b>로 바꿀 수 있어요(마리오 포함 4개 게임에 똑같이 적용 · 게임별 변경 버튼 없음).<br>· 게임 랜드에서 <b>① 재민\'s 리코와 로드의 모험(바이올렛·포코피아) ② 뿌요&amp;테트리스(7과목 선택) ③ 마리오 별빛왕국대모험(14구역·7과목)</b> 중 골라요.' +
        '· ⚙️ 설정에서 게임별 효과음·배경음·진동을 켜고 끌 수 있어요(진동은 휴대폰에서 짧게 울려요).' +
        '<br><br><b>자주 막히는 곳</b><br>· 길이 안 보여요 → 지도(🗺️)로 목표 지점 확인, 라이드로 절벽을 넘어 보세요.<br>· 물을 못 건너요 → 미라이돈 구출 후 <b>수상 라이드</b>를 쓰세요.<br>· 방향을 잃었어요 → 남부 초원의 집·아카데미가 기준점이에요.<br>· 저장이 안 된 것 같아요 → 💾 저장하기(또는 「저장하고 나가기」)를 누르면 저장돼요.'
    },
    {
      id: 'battle', t: '② 배틀·상성·테라스탈', h:
        '<b>배틀 시작</b><br>· 야생 포켓몬에게 다가가거나(접촉) 말을 걸면 배틀이 시작돼요.<br>· 트레이너는 말을 걸면 승부를 걸어옵니다.<br><br>' +
        '<b>메뉴</b><br>· ⚔️ 싸운다 — 기술 4개 중 선택<br>· 🎒 가방 — 몬스터볼·상처약<br>· 🔄 교체 — 파티 포켓몬 교대<br>· 🏃 도망 — 야생에서만(트레이너전 불가)<br><br>' +
        '<b>상성(18타입)</b><br>· 불꽃→풀·벌레·얼음·강철 / 물→불꽃·땅·바위 / 풀→물·땅·바위 / 전기→물·비행<br>· 얼음→풀·땅·비행·드래곤 / 격투→노말·얼음·바위·악·강철 / 독→풀·페어리<br>· 땅→불꽃·전기·독·바위·강철 / 비행→풀·격투·벌레 / 에스퍼→격투·독<br>· 벌레→풀·에스퍼·악 / 바위→불꽃·얼음·비행·벌레 / 고스트→에스퍼·고스트<br>· 드래곤→드래곤 / 악→에스퍼·고스트 / 강철→얼음·바위·페어리 / 페어리→격투·드래곤·악<br>' +
        '· 효과가 굉장하면 데미지 <b>2배</b>, 별로면 <b>0.5배</b>, 무효는 <b>0</b>이에요. 배틀 화면에 <b>효과 표시</b>가 나와요.<br><br>' +
        '<b>테라스탈</b><br>· 18타입 중 하나로 <b>결정화</b>해 그 타입 기술의 위력이 올라가요.<br>· <b>아카데미 테라스탈 실습 미션</b>(학습 문제 2개 연속 정답 → 실습 배틀 승리)을 마치면 배틀에서 쓸 수 있어요. 📘 <b>이야기</b> 버튼에서 실습을 시작해요.<br>· 배틀 중 <b>💎 테라 버튼</b>으로 1회 사용, 배틀이 끝나면 풀려요. 관장·두목·레이드도 체력이 줄면 테라스탈해요.<br>· <b>나보다 강한 상대</b>는 경험치 1.3~2.0배, 약한 상대는 0.4~0.7배예요.<br><br>' +
        '<b>📘 서브 이야기 12편 · 오늘의 도전</b><br>· 오른쪽 <b>📘 이야기</b> 버튼에서 서브 이야기 12편(각 2~3단계)을 열 수 있어요. 단계마다 학습 문제를 연속으로 맞히면 코인·경험치와 바이올렛 전용 보상(칭호·몬스터볼·슈퍼볼·하이퍼볼·상처약)을 받아요. 이야기 12편은 오렌지 아카데미·라이벌 네모·체육관 8곳·스타단·주인 포켓몬·테라스탈·에리어 제로를 다뤄요.<br>· <b>👑 오늘의 특급 레이드</b>(매일 바뀜)·<b>🗼 연승 배틀 타워</b>·<b>🎯 주간 팀 조합 미션</b>도 같은 창에 있어요.<br><br>' +
        '<b>이기면</b><br>· 경험치·코인, 트레이너전은 추가 보상. 경험치가 차면 레벨업하고 기술을 배워요.' +
        '<br><br><b>배틀 자주 묻는 질문</b><br>· 기술이 4개뿐이에요 → 레벨이 오르면 새 기술을 배워요.<br>· 상대가 너무 강해요 → 파티를 3~5마리로 채우고 레벨 +3 뒤 도전하세요.<br>· 도망이 안 돼요 → 트레이너전은 도망칠 수 없어요.'
    },
    {
      id: 'catch', t: '③ 포획·몬스터볼·도감·지역 폼', h:
        '<b>포획 순서</b><br>1) 배틀에서 상대 체력을 <b>절반 이하</b>로 줄여요(체력이 낮을수록 잘 잡혀요).<br>2) 🎒 가방 → 몬스터볼 선택.<br>3) 볼이 흔들린 뒤 잡히면 도감에 등록!<br><br>' +
        '<b>볼 종류</b><br>· 🔴 몬스터볼 — 기본(1배)<br>· 🔵 슈퍼볼 — 1.6배<br>· 🟡 하이퍼볼 — 2.4배<br>· 제작: 철조각·나무열매·별의모래로 만들어요(⚗️ 합성).<br><br>' +
        '<b>도감(1,025종)</b><br>· 전국도감 1~1,025종. 잡은 종은 그림과 함께 기록돼요.<br>· 포획한 포켓몬은 <b>덱</b>에 넣어 배틀에 데려갈 수 있어요.<br>· 잡은 포켓몬은 <b>영구 보존</b>돼요.<br><br>' +
        '<b>지역 폼</b><br>· 지역마다 다른 모습(폼)이 나와요 — 설산 폼·사막 폼·협곡 폼·호수 폼·해변 폼·에리어제로 폼.<br>· 같은 종이라도 <b>폼마다 색·이름표</b>가 달라요.<br><br>' +
        '<b>상태이상</b><br>· 독·마비·화상·잠듦·얼음이 걸릴 수 있어요.<br>· <b>상처약</b>으로 체력 회복, 포켓몬센터(💗)에서 <b>전체 회복</b>.<br>' +
        '· 상태이상은 <b>다음 날</b> 완전히 풀려요.<br><br>' +
        '<b>팁</b><br>· 도망가는 포켓몬은 달리기로 뒤쫓아 가까이 붙은 뒤 잡으세요.<br>· 밤에만 나오는 종도 있어요.' +
        '<br><br><b>포획 자주 묻는 질문</b><br>· 볼이 없어요 → ⚗️ 합성(철조각 2+나무열매 1) 또는 상점.<br>· 계속 도망가요 → 달리기로 따라붙어 가까이서 던지세요.<br>· 도감이 안 채워져요 → <b>잡은 종만</b> 기록돼요.<br>· 같은 이름인데 색이 달라요 → 지역 폼이에요(같은 종으로 기록, 이름표에 폼 표시).'
    },
    {
      id: 'craft', t: '④ 합성·피크닉·음식', h:
        '<b>⚗️ 합성은 어디서든</b><br>· 재료 + 레시피만 있으면 장소 상관없이 만들 수 있어요.<br>· 만드는 순간 <b>학습 문제</b>가 나오고, 맞히면 완성돼요(틀리면 재료는 그대로, 다시 도전).<br><br>' +
        '<b>기본 레시피</b><br>· 몬스터볼 = 철조각 2 + 나무열매 1<br>· 슈퍼볼 = 철조각 4 + 나무열매 3<br>· 하이퍼볼 = 철조각 8 + 별의모래 2<br>· 상처약 = 나무열매 2 (체력 20 회복)<br>· 진화의돌 = 별의모래 3 + 철조각 2<br>· 불꽃의돌 = 불꽃꽃 3 + 별의모래 1<br><br>' +
        '<b>재료 모으기</b><br>· 철조각 — 바위·철 구조물 주변에서 채집<br>· 나무열매 — 나무 흔들기·풀숲<br>· 별의모래 — 모래사장·해변 반짝이는 곳<br>· 불꽃꽃 — 사막·화산 지대<br><br>' +
        '<b>🥪 피크닉</b><br>· <b>필드 화면 오른쪽의 🥪 피크닉 버튼</b>으로 열어요. <b>배틀 중에는 숨겨져요</b>(배틀이 끝나고 필드에서 눌러요).<br>· 피크닉을 열면 주변에서 재료를 <b>3가지</b> 주워요.<br>· 데려온 포켓몬들이 <b>차례로 신나게 울고</b>, 음식을 먹이면 <b>버프</b>를 받아요.<br>· 버프는 30분 지속.<br><br>' +
        '<b>음식 효과표(계열 + 호수 변형)</b><br>· 5계열 × 10종 = <b>요리 50종</b> — 이름은 「계열 · ○○ N호」예요.<br>' +
        '· 🥪 샌드위치(기본 공격↑) · 🍛 카레(기본 방어↑) · 🍲 수프(기본 체력회복↑) · 🍰 디저트(기본 경험치↑) · 🥤 음료(기본 스피드↑)<br>' +
        '· 호수 변형: <b>1·6호</b> 크리티컬↑ · <b>2·7호</b> 포획률↑ · <b>3·8호</b> 스피드↑ · <b>4·9호</b>는 그 계열 효과가 더 커져요 · <b>10호</b>는 모든 계열 <b>최대HP +15%</b>.' +
        '<br><br><b>합성 자주 묻는 질문</b><br>· 문제를 틀렸어요 → 재료는 그대로, 다시 도전.<br>· 재료가 부족해요 → 지도에서 재료 많은 지역(사막=불꽃꽃, 해변=별의모래)을 확인하세요.<br>· 피크닉은 어디서 하나요 → <b>필드 화면의 🥪 피크닉 버튼</b>(배틀 중 숨김).<br>· 버프가 사라졌어요 → 30분이 지나면 풀려요.'
    },
    {
      id: 'main', t: '⑤ 메인 90단계 · 8장 스토리 공략', h:
        '<b>구성</b><br>· 메인 퀘스트는 <b>90단계</b>이고, 화면 위 <b>📖 스토리</b>에서 지금 할 일과 다음 일을 볼 수 있어요.<br>· 완료한 단계는 <b>자동으로 사라지고</b> 항상 <b>5개</b>만 보여요.<br>· <b>8장 「리코·로드의 아카데미 모험과 팔데아 3루트」</b> — 1장 입학·파트너 선택·피크닉/테라스탈 첫 체험 → 2장 초원·숲(Lv.1~30, 체육관 1·2 / 스타단 1) → 3장 해변·호수(Lv.21~50, 체육관 3·4 / 스타단 2) → 4장 암호 보물상자 4개·진화/기술 각성 → 5장 협곡·사막(Lv.41~70, 체육관 5·6 / 스타단 3·4) → 6장 설산(Lv.61~80, 체육관 7·8 / 스타단 5·레이드 3겹 보호막) → 7장 아카데미 챔피언전·과목 칭호/황금 트로피 → 8장 에리어 제로(Lv.81~100)와 전설 결전.<br>' +
        '· <b>🚪 장 관문</b>: 장마다 마지막 단계는 <b>학습 문제 3개 연속 정답</b>이어야 다음 장으로 넘어가요(📖 스토리 창의 「관문 도전」 버튼·이름 있는 NPC 대화).<br>' +
        '<b>체육관 8곳 · 스타단 기지 5곳</b> — 두목·관장과 싸우기 전에 <b>관문 학습 문제 2개</b>를 연속으로 맞혀야 해요.<br>' +
        '· 체육관: 풀(8·단풍) → 바위(11·콜사) → 얼음(14·그루샤) → 물(24·하이다이) → 고스트(46·라임) → 에스퍼(58·립) → 노말(66·청목) → 전기(78·모야모). 배지 1~8을 순서대로!<br>' +
        '· 스타단: 불꽃(13·멜라) → 독(15·아티쿠스) → 격투(44·에리) → 페어리(56·오르테가) → 드래곤(70·지아코).<br><br>' +
        '<b>초반 흐름</b><br>1) 집에서 엄마와 대화 → <b>📱 공략 로토무</b> 받기<br>2) 오렌지 아카데미 등교 → 수업 듣기(경험치 +20)<br>3) 첫 야생 포켓몬 포획 → 덱 만들기<br>4) 초원·숲 → 체육관 1·2 배지<br>5) 스타단 1 기지 해체<br>6) 해변·호수 → 체육관 3·4 배지 → 스타단 2<br>7) 보물상자 4개·진화/각성 → 협곡·사막 → 체육관 5·6 → 스타단 3·4<br>8) 설산 → 체육관 7·8 → 스타단 5 → 레이드 3겹 보호막<br>9) 사천왕·챔피언 → 칭호/황금 트로피<br>10) <b>에리어 제로</b>(8장·Lv.81~100) → 전설 결전<br><br>' +
        '<b>단계별 팁</b><br>· 막히면 <b>📖 스토리</b>의 목표 문장을 그대로 따라 하세요(대부분 "…에게 말을 걸어라 / …에 가라").<br>· 목표 지점은 <b>지도(🗺️)</b>에 표시돼요.<br>· 트레이너전은 파티를 3~5마리로 채우고, <b>상성 좋은 기술 2개</b>를 꼭 넣으세요.<br>· 체육관 관장은 <b>레벨 +3</b> 정도가 안전해요.<br><br>' +
        '<b>엔딩 이후</b><br>· 에리어 제로에서 <b>지역 폼·전설</b>을 만날 수 있어요.<br>· 남은 도감·서브 퀘스트·피크닉으로 자유롭게 즐기면 돼요.' +
        '<br><br><b>메인 단계 빠른 체크</b><br>☐ 엄마와 대화해 공략 로토무 받기<br>☐ 아카데미 수업<br>☐ 첫 포획·피크닉 1번<br>☐ 체육관 1~8 배지<br>☐ 스타단 기지 5곳<br>☐ 보물상자 4개·각성<br>☐ 레이드 보호막<br>☐ 사천왕·챔피언<br>☐ 칭호/황금 트로피<br>☐ 미라이돈 구출(바이크)<br>☐ 에리어 제로<br><br>막히면 📖 스토리의 <b>목표 문장</b>과 🚪 관문 버튼을 확인하세요.'
    },
    {
      id: 'sub', t: '⑥ 서브 97종 & 일상', h:
        '<b>서브 퀘스트</b><br>· 마을·아카데미·체육관 사람들이 주는 부탁이 <b>97종</b>이에요.<br>· <b>매일 5개</b>가 새로 열려요(완료한 것은 목록에서 사라져요).<br><br>' +
        '<b>어떤 부탁이 있나요?</b><br>· 포켓몬 ○○마리 잡기 · ○○ 타입 포켓몬 잡기 · ○○ 지역 탐험하기<br>· 야생 포켓몬과 싸워 이기기 · 트레이너 이기기 · 테라스탈 쓰기<br>· 몬스터볼 던지기 · 필드 아이템 줍기 · 재료 모으기<br>· 피크닉 요리하기 · 물품 합성하기 · 포켓몬 진화시키기<br>· 바이크 달리기·점프하기 · 걸음 걷기 · NPC 대화하기 · 건물 방문하기<br><br>' +
        '<b>보상</b><br>· 코인·경험치·재료·희귀 아이템(몬스터볼·상처약·진화의돌·별의모래). 일부는 <b>특별한 포켓몬</b>을 소개해 줘요.<br><br>' +
        '<b>진행 방법</b><br>1) 사람에게 말을 걸어 「📋 부탁 받기」<br>2) 📊 상태(진행상황)에서 목표 확인<br>3) 완료하면 그 사람에게 돌아가 보고<br><br>' +
        '<b>일상 팁</b><br>· <b>게임마다 하루 1시간</b>, <b>4개 게임 합계 하루 2시간</b>까지 플레이할 수 있어요 — 포코피아·바이올렛·뿌요&amp;테트리스·마리오에서 쓴 시간을 각각 재고, 합계 2시간이 차면 4게임 모두 휴식 안내가 떠요.<br>· <b>문제는 그날 다른 게임에서도 다시 나오지 않아요</b>(4게임 공용 당일 중복 출제 방지, 14일 비중복) — 어느 게임에서 푼 문제든 다음 게임에서 겹치지 않아요.<br>· <b>마스터코드</b>로 들어가면 제한 없이 플레이할 수 있고, 마스터 시간은 재민이 시간에 합산되지 않아요.<br>· <b>마스터 저장</b>은 재민이 저장과 따로 저장돼요 — 마스터 코드로 들어가면 마스터 진행으로 이어지고, 재민이 진행은 그대로 남아요.<br>· <b>초기화도 코드별로 따로예요</b> — 지금 들어온 코드(재민이 저장 · 마스터 저장)의 진행과 그 다른 기기 저장만 지우고, 다른 저장 공간은 건드리지 않아요.<br>· 저장은 💾 저장하기(또는 「저장하고 나가기」)로 해요.<br>' +
        '· <b>에리어 제로</b>는 <b>8장 · 체육관 배지 8개 + 7장 관문 통과</b> 후 서브 미션에 나와요(Lv.81~100).' +
        '<br><br><b>서브 퀘스트 예시</b><br>· 포켓몬 3마리 잡기<br>· 물 타입 포켓몬 3마리 잡기<br>· 오야호 호수 탐험하기<br>· 트레이너 1명 이기기<br>· 테라스탈 1번 쓰기<br>· 피크닉 요리 2번 하기<br>· 포켓몬 1번 진화시키기<br>· 바이크로 200칸 달리기<br><br>보상이 큰 부탁은 대개 <b>배틀·희귀 재료</b>예요. 매일 5개만 해도 코인이 꾸준히 쌓여요.'
    },
    {
      id: 'region', t: '⑦ 지역별 공략(8개 지역 + 명소)', h:
        '<b>지역 레벨표</b> (도감 1,025종의 실제 서식 구간과 같아요)<br>' +
        '· ① <b>남부 초원</b> — Lv.1~20 · 시작 지역 · 집·상점·아카데미가 있는 중심지(206종 서식)<br>' +
        '· ② <b>숲</b> — Lv.11~30 · 짙은 풀숲(깊은 풀)에서 만나는 숲 지역 · 풀·벌레·독이 많아요(228종)<br>' +
        '· ③ <b>동부 해변</b> — Lv.21~40 · 물·비행 · 모래사장에서 <b>별의모래</b>·조개를 모아요. 수상 라이드 해금 후 탐험(143종)<br>' +
        '· ④ <b>오야호 호수</b> — Lv.31~50 · 물·에스퍼·페어리 · 안개가 자주 끼어요. <b>호수 폼</b> 포켓몬이 나와요(60종)<br>' +
        '· ⑤ <b>바위 협곡</b> — Lv.41~60 · 바위·격투 · 절벽이 많아 <b>벽타기·점프</b>가 필요해요. 광석이 많아요(178종)<br>' +
        '· ⑥ <b>서부 사막</b> — Lv.51~70 · 땅·불꽃 · 낮에는 뜨겁고 밤에는 추워요. <b>불꽃꽃</b>이 나요(106종)<br>' +
        '· ⑦ <b>나페산 설산</b> — Lv.61~80 · 얼음·드래곤·강철 · 눈보라가 치고 길이 미끄러워요. <b>설산 폼</b>이 있어요(67종)<br>' +
        '· ⑧ <b>에리어 제로</b> — Lv.81~100 · <b>8장</b>에 들어서는 최심부 · 강력한 종과 전설이 모여요(37종)<br><br>' +
        '<b>명소</b><br>· ⑨ <b>오렌지 아카데미</b> — 수업·도감 확인. 수업을 들으면 경험치 +20.<br>· ⑩ <b>마을 광장</b> — 상점·포켓몬센터, 사람들의 부탁이 모여요.<br>· ⑪ <b>체육관 8곳</b> — 풀(8·남부 초원) / 바위(11·남부 초원) / 얼음(14·호수) / 물(24·오야호 호수) / 고스트(46·바위 협곡) / 에스퍼(58·서부 사막) / 노말(66·나페산 설산) / 전기(78·나페산 설산).<br>· ⑫ <b>스타단 기지 5곳</b> — 불꽃(13·남부 초원) / 독(15·호수) / 격투(44·바위 협곡) / 페어리(56·서부 사막) / 드래곤(70·나페산 설산).<br>· ⑬ <b>사천왕 성</b> — 체육관 배지 8개를 모으면 도전!<br><br>' +
        '<b>지역별 추천 순서</b><br>남부 초원 → 숲 → 동부 해변 → 오야호 호수 → 바위 협곡 → 서부 사막 → 나페산 설산 → <b>에리어 제로(8장·Lv.81~100)</b>.<br>레벨이 부족하면 앞 지역에서 야생 10마리 정도 잡아 올리고 넘어가세요.<br><br><b>지역 폼 위치</b><br>설산 폼=나페산 / 사막 폼=서부 사막 / 협곡 폼=바위 협곡 / 호수 폼=오야호 / 해변 폼=동부 해변 / 에리어제로 폼=에리어 제로.'
    },
    /* 81차 — 재미·학습 요소(테라버스트·보물상자·각성·레이드) */
    {
      id: 'fun', t: '⑧ 재미·학습 요소 (테라버스트·보물상자·레이드)', h:
        '<b>문제를 풀수록 배틀이 화려해져요</b> — 포코피아·뿌요&amp;테트리스·마리오와 같은 <b>4게임 공용 5×5 빙고·칭호·오답 복수전</b>이 함께 쌓여요(🎯 빙고 버튼).<br>' +
        '<b>📱 공략 로토무 보는 법</b> — 집에서 <b>엄마와 대화</b>해 처음 받고, 그 뒤로는 <b>🎒 가방 → 「📱 공략 로토무」</b>로 언제든 열어요.<br><br>' +
        '<b>💎 ④ 테라스탈 퀴즈 버스트</b><br>' +
        '· 배틀에서 기술을 고르면 문제가 나와요. 맞히면 위력 2배, 그리고 <b>💎 게이지</b>가 한 칸 차요.<br>' +
        '· <b>3문제를 연속으로</b> 맞히면 게이지가 가득 차고, 그다음 기술이 <b>테라버스트</b> — 위력 2배가 더해지고 <b>확정 급소</b>!<br>' +
        '· 틀리면 게이지가 비어요. 게이지는 내 포켓몬 HP 아래에 보여요.<br><br>' +
        '<b>🔐 ⑤ 잠긴 보물상자</b><br>' +
        '· 아카데미 앞·마을 광장·호숫가·협곡에 <b>잠긴 상자 4개</b>가 있어요. 다가가 <b>🔐 잠긴 보물상자 열기</b> → 암호 문제를 맞히면 열려요.<br>' +
        '· 희귀 몬스터볼·진화의 돌·기술머신이 나와요.<br><br>' +
        '<b>🧠 ⑤ 트레이너 퀴즈 배틀 챌린지</b><br>' +
        '· 트레이너에게 말을 걸면 <b>🧠 퀴즈 배틀 챌린지 (3판 2선승)</b>가 있어요. 2문제를 먼저 맞히면 승리 — 코인·아이템!<br><br>' +
        '<b>✨ ⑥ 진화·기술 각성 퀴즈</b><br>' +
        '· 포켓몬이 <b>진화</b>할 때 각성 퀴즈가 떠요. 맞히면 <b>최대 HP +12</b> 보너스가 붙어요.<br>' +
        '· 새 <b>기술</b>을 배울 때도 각성 퀴즈 — 맞히면 그 기술 <b>위력 +15%</b>.<br><br>' +
        '<b>👑 ⑦ 테라 레이드 쉴드 깨기</b><br>' +
        '· 아카데미 근처에 <b>거대 코라이돈</b>이 <b>보호막 3겹</b>을 두르고 있어요. 다가가 <b>👑 거대 보스 · 테라 레이드</b>.<br>' +
        '· 기술을 고를 때 나오는 문제를 <b>3개 연속</b> 맞히면 보호막이 한꺼번에 깨지고 <b>동료들과 일제 총공격</b>!<br>' +
        '· 보호막이 없으면 평소처럼 싸워 이기면 돼요.<br><br>' +
        '<b>🎯 ⑧⑨ 학습 빙고·칭호</b> — 오른쪽 <b>🎯 빙고</b> 버튼. 5×5 판(25칸·12줄)을 5과목으로 고르게 채우면 한 줄마다 보상, 3·6·9·12줄 단계 보너스와 판 완성 보상, 과목 정답 25개면 황금 트로피! 4개 게임(포코피아·바이올렛·뿌요&amp;테트리스·마리오)이 같은 판을 함께 씁니다.'
    }
  ];
  const VG = { tab: 'basic', el: null };
  function closeGuideV3() {
    if (VG.el && VG.el.parentNode) VG.el.parentNode.removeChild(VG.el);
    VG.el = null;
  }
  function openGuideV3(tab) {
    VG.tab = tab || VG.tab || 'basic';
    closeGuideV3();
    const d = el('div', 'p3-dialog');
    d.style.zIndex = '60';
    const card = el('div', 'dlg-card');
    card.style.cssText = 'max-width:540px;width:92vw;max-height:88vh;overflow:auto';
    d.appendChild(card);
    stage.appendChild(d);
    VG.el = d;
    const draw = function () {
      card.innerHTML = '<h3>📱 공략 로토무</h3>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px">' +
        V3_GUIDE.map(function (g) {
          return '<button data-g="' + g.id + '" style="font-size:11px;padding:6px 8px;border-radius:10px;border:1px solid #E0D2B4;background:' +
            (VG.tab === g.id ? '#FFE9A8' : '#FFFDF6') + ';font-weight:700">' + g.t + '</button>';
        }).join('') + '</div>' +
        '<div class="dlg-body" style="font-size:12.5px;line-height:1.85;background:#FFFDF6;border:1px solid #EADFC8;border-radius:12px;padding:12px;max-height:60vh;overflow:auto">' +
        (V3_GUIDE.find(function (g) { return g.id === VG.tab; }) || V3_GUIDE[0]).h + '</div>' +
        '<div class="dlg-acts"><button data-gc="1">닫기</button></div>';
      card.querySelectorAll('[data-g]').forEach(function (b) {
        b.addEventListener('click', function () { VG.tab = b.dataset.g; draw(); });
      });
      const cb = card.querySelector('[data-gc]');
      if (cb) cb.addEventListener('click', closeGuideV3);
    };
    draw();
    return true;
  }

  /* 42차 — 엄마가 '모든 공략이 다운로드된 📱 공략 로토무'를 선물한다.
     받은 뒤에는 가방(🎒)에서 언제든 열 수 있다(기존 세이브도 엄마와 대화하면 바로 받음). */
  function hasRotomGuide() { return !!(PS.rotomGuide); }
  function giveRotomGuide() {
    PS.rotomGuide = true;
    try { save(); } catch (e) { }
    try { if (window.SND && SND.ok) SND.ok(); } catch (e) { }
    toast('📱 공략 로토무를 받았어요! 가방(🎒)에서 언제든 열 수 있어요');
  }
  function homePanel() {
    const got = hasRotomGuide();
    const body = got
      ? '엄마: "오늘도 수고했어! 공략 로토무는 <b>가방(🎒)</b>에 잘 넣어 뒀지?<br>모험하다 막히면 언제든 꺼내 봐."<br><br>푹 자면 체력이 회복돼요.'
      : '엄마: "어서 와! 모험하다가 길을 잃거나 막히면 큰일이지?<br>이걸 받아 — <b>📱 공략 로토무</b>란다. 게임의 모든 요소를 <b>파트별·지역별</b>로 정리한 공략이 들어 있어."';
    const acts = [];
    if (!got) acts.push({ label: '📱 공략 로토무 받기', run: function () { giveRotomGuide(); closeDialog(); openGuideV3('basic'); } });
    else acts.push({ label: '📱 공략 로토무 열기', run: function () { closeDialog(); openGuideV3(VG.tab || 'basic'); } });
    acts.push({ label: '잠자기', run: function () { PS.mon.hp = PS.mon.maxHp; save(); closeDialog(); toast('푹 잤어요!'); } });
    acts.push({ label: '닫기', run: closeDialog });
    showDialog('🏠 우리 집', body, acts);
  }
  function labPanel() {
    showDialog('🔬 연구소', '박사님이 포켓몬을 연구하고 있어요.',
      [{ label: '도감 보기', run: function () { closeDialog(); openView('dex'); } },
      { label: '닫기', run: closeDialog }]);
  }
  /* ══════════ 2026-12-19 3단계-B — 체육관 8곳 · 스타단 기지 5곳 · 8장 스토리 관문 ══════════
     · 관장·두목 배틀 전에는 반드시 '관문 학습 문제 2개'를 연속으로 맞혀야 한다(단순 클릭 통과 없음).
     · 장마다 마지막 단계는 '장 관문' — 학습 문제 3개를 연속으로 맞혀야 다음 장으로 넘어간다.
     · 모든 관문 문제는 QUIZ.ask 로 나오므로 정답/오답이 4게임 공용 5×5 빙고·오답 복수전(FUN81)에 자동 기록된다. */
  const V3_GYMS = [null,
    { id: 'gym1', name: '풀 체육관', leader: '단풍', type: '풀', mon: 'oddish', lv: 8, badge: '리프 배지', sid: 'kor', ch: 2 },
    { id: 'gym2', name: '바위 체육관', leader: '콜사', type: '바위', mon: 'geodude', lv: 11, badge: '록 배지', sid: 'math', ch: 2 },
    { id: 'gym3', name: '얼음 체육관', leader: '그루샤', type: '얼음', mon: 'lapras', lv: 14, badge: '아이스 배지', sid: 'sci', ch: 3 },
    { id: 'gym4', name: '물 체육관', leader: '하이다이', type: '물', mon: 'golduck', lv: 24, badge: '웨이브 배지', sid: 'sci', ch: 3 },
    { id: 'gym5', name: '고스트 체육관', leader: '라임', type: '고스트', mon: 'gengar', lv: 46, badge: '스피릿 배지', sid: 'eng', ch: 5 },
    { id: 'gym6', name: '에스퍼 체육관', leader: '립', type: '에스퍼', mon: 'alakazam', lv: 58, badge: '사이코 배지', sid: 'soc', ch: 5 },
    { id: 'gym7', name: '노말 체육관', leader: '청목', type: '노말', mon: 'snorlax', lv: 66, badge: '플레인 배지', sid: 'kor', ch: 6 },
    { id: 'gym8', name: '전기 체육관', leader: '모야모', type: '전기', mon: 'electrode', lv: 78, badge: '볼트 배지', sid: 'math', ch: 6 }
  ];
  const V3_STARS = [null,
    { id: 'star1', name: '스타단 기지 · 불꽃', squad: '불꽃 부대', boss: '멜라', mon: 'armarouge', lv: 13, sid: 'kor', ch: 2 },
    { id: 'star2', name: '스타단 기지 · 독', squad: '독 부대', boss: '아티쿠스', mon: 'oddish', lv: 15, sid: 'math', ch: 3 },
    { id: 'star3', name: '스타단 기지 · 격투', squad: '격투 부대', boss: '에리', mon: 'machoke', lv: 44, sid: 'sci', ch: 5 },
    { id: 'star4', name: '스타단 기지 · 페어리', squad: '페어리 부대', boss: '오르테가', mon: 'clefable', lv: 56, sid: 'eng', ch: 5 },
    { id: 'star5', name: '스타단 기지 · 드래곤', squad: '드래곤 부대', boss: '지아코', mon: 'gyarados', lv: 70, sid: 'soc', ch: 6 }
  ];
  /* 8장 스토리 관문 — 장마다 과목·문제 수·보상 */
  const V3_CH_GATE = {
    1: { name: '1장 · 입학과 첫 체험', sid: 'kor', n: 3, coin: 600, exp: 40 },
    2: { name: '2장 · 초원·숲의 체육관 1·2', sid: 'math', n: 3, coin: 800, exp: 50 },
    3: { name: '3장 · 해변·호수의 체육관 3·4', sid: 'sci', n: 3, coin: 1000, exp: 60 },
    4: { name: '4장 · 보물상자와 각성', sid: 'eng', n: 3, coin: 1200, exp: 70 },
    5: { name: '5장 · 협곡·사막의 체육관 5·6', sid: 'soc', n: 3, coin: 1500, exp: 80 },
    6: { name: '6장 · 설산과 최후의 군단', sid: 'sci', n: 3, coin: 1800, exp: 90 },
    7: { name: '7장 · 아카데미 챔피언전', sid: 'math', n: 3, coin: 2200, exp: 110 },
    8: { name: '8장 · 에리어 제로 — 전설 결전', sid: 'kor', n: 3, coin: 3000, exp: 150 }
  };
  /* 바이올렛 문제 하나를 낸다 — 관문·배지·증표 같은 '핵심 관문'에서 쓴다. 결과는 FUN81(빙고·오답 복수전)에 자동 기록 */
  function v3AskQuiz(sid, then, label) {
    if (!sid || !REAL_SUBJECT.test(sid)) {
      const ls = S.state && S.state.lastSubject;
      sid = (ls && REAL_SUBJECT.test(ls)) ? ls : 'kor';
    }
    const qopt = { tiers: (S.playTiers && S.playTiers()) || [quizTier()], tier: (S.tier && S.tier() != null) ? S.tier() : quizTier(), hard: S.diff() === 'hard', gameId: 'violet' };
    const go = function (q) {
      if (q && window.QUIZ && QUIZ.ask) QUIZ.ask(q, function (ok) { then(!!ok); }, label || '바이올렛 관문');
      else then(true);
    };
    if (window.QUIZ && QUIZ.readyFor && QUIZ.nextAsync && !QUIZ.readyFor(sid)) {
      toast('📚 문제 은행 불러오는 중…');
      QUIZ.nextAsync(sid, qopt).then(go).catch(function () { go(null); });
      return;
    }
    go(window.QUIZ && QUIZ.next ? QUIZ.next(sid, qopt) : null);
  }
  /* 관문 학습 문제 n개 연속 정답 — 틀리면 처음부터 */
  function v3GateQuiz(sid, n, label, onPass, onFail) {
    let pass = 0;
    const ask = function () {
      v3AskQuiz(sid, function (ok) {
        if (!ok) { pass = 0; if (onFail) onFail(); else toast('아쉬워요! 관문은 ' + n + '문제를 연속으로 맞혀야 열려요 — 처음부터 다시!'); return; }
        pass++;
        if (pass < n) { toast('✅ ' + pass + ' / ' + n + ' — 다음 문제!'); ask(); return; }
        onPass();
      }, label);
    };
    ask();
  }
  function v3ChapterGate(ch) {
    const g = V3_CH_GATE[ch]; if (!g) return;
    storyState();
    if (PS.story['chGate' + ch]) { toast('이미 통과한 관문이에요'); return; }
    v3GateQuiz(g.sid, g.n, '🚪 ' + g.name + ' 관문', function () {
      PS.story['chGate' + ch] = 1;
      PS.coins += g.coin; gainExp(g.exp);
      save(); updateHUD();
      showDialog('🚪 ' + g.name + ' 관문 통과!', '학습 문제 ' + g.n + '개를 연속으로 맞혔어요!<br><b>+' + g.coin + ' 코인 · 경험치 +' + g.exp + '</b>' +
        (ch < 8 ? '<br><br>다음 장으로 넘어갈 준비가 됐어요!' : '<br><br>🎉 팔데아의 모든 여정이 이어집니다 — 에리어 제로 최심부로!'),
        [{ label: '좋아!', run: function () { closeDialog(); try { mainTick(); } catch (e) { } } }]);
      try { mainTick(); } catch (e) { }
    }, function () { toast('❌ 아쉬워요! ' + ch + '장 관문은 문제 ' + g.n + '개를 연속으로 맞혀야 열려요 — 다시 도전!'); });
  }
  function gymPanel(n) {
    const G = V3_GYMS[n]; if (!G) return;
    PS.gymGate = PS.gymGate || {};
    if ((PS.badges || 0) >= n) return showDialog(G.name, '<b>' + G.badge + '</b> 배지를 이미 받았어요!', [{ label: '닫기', run: closeDialog }]);
    if ((PS.badges || 0) < n - 1) return showDialog(G.name, '이전 체육관 <b>' + V3_GYMS[n - 1].name + '</b> 배지가 먼저 필요해요. (체육관 배지 ' + (PS.badges || 0) + '/8)', [{ label: '닫기', run: closeDialog }]);
    if (!PS.gymGate[n]) {
      showDialog('🏟️ ' + G.name + ' — 관문', '관장 <b>' + G.leader + '</b> · ' + G.type + ' 타입 · Lv.' + G.lv + '<br><br>도전하려면 <b>관문 학습 문제 2개</b>를 연속으로 맞혀야 해요.<br><small>틀리면 처음부터 다시! 이기면 <b>' + G.badge + '</b>와 코인을 받아요.</small>', [
        { label: '📖 관문 문제 풀기 (2개)', run: function () {
          closeDialog();
          v3GateQuiz(G.sid, 2, '🏟️ ' + G.name + ' 관문', function () {
            PS.gymGate[n] = 1; save(); updateHUD();
            toast('✅ ' + G.name + ' 관문 통과! 관장 ' + G.leader + '에게 다시 말을 걸어 배틀하세요');
            gymPanel(n);
          }, function () { toast('❌ 아쉬워요! 체육관 관문은 문제 2개를 연속으로 맞혀야 열려요 — 다시 도전!'); });
        } },
        { label: '닫기', run: closeDialog }
      ]);
      return;
    }
    showDialog(G.name, '관문 통과! 관장 <b>' + G.leader + '</b>의 승부가 걸려 있어요. (' + G.type + ' 타입 · Lv.' + G.lv + ')', [
      { label: '⚔️ 배틀!', run: function () {
        closeDialog();
        startBattle({ id: G.mon, lv: G.lv, kind: 'gym', tera: true, name: (PBY(G.mon) || {}).name || G.mon, trainer: { name: G.name + ' 관장 ' + G.leader, onWin: function () {
          bump('trainer');
          PS.badges = Math.max(PS.badges || 0, n); PS.coins += 500 + n * 100;
          PS.chapter = Math.max(PS.chapter || 1, Math.min(8, G.ch));
          storyDone('g' + n);
          save(); updateHUD();
          toast('🏅 ' + G.badge + ' 획득! 체육관 배지 ' + PS.badges + '/8 · +' + (500 + n * 100) + '코인');
          try { window.VIB && VIB.play('violet', 'bigwin'); } catch (eV) { }
        } } });
      } },
      { label: '닫기', run: closeDialog }
    ]);
  }
  function starPanel(n) {
    const B = V3_STARS[n]; if (!B) return;
    PS.starGate = PS.starGate || {};
    if ((PS.stars || 0) >= n) return showDialog(B.name, '<b>' + B.squad + '</b>를 이미 해체했어요!', [{ label: '닫기', run: closeDialog }]);
    if (n > 1 && (PS.stars || 0) < n - 1) return showDialog(B.name, '이전 스타단 기지가 먼저예요. (해체 ' + (PS.stars || 0) + '/5)', [{ label: '닫기', run: closeDialog }]);
    if (!PS.starGate[n]) {
      showDialog('⭐ ' + B.name + ' — 관문', '두목 <b>' + B.boss + '</b> (' + B.squad + ' · Lv.' + B.lv + ')<br><br>기지에 잠입하려면 <b>관문 학습 문제 2개</b>를 연속으로 맞혀야 해요.<br><small>틀리면 처음부터 다시! 이기면 증표와 코인을 받아요.</small>', [
        { label: '📖 관문 문제 풀기 (2개)', run: function () {
          closeDialog();
          v3GateQuiz(B.sid, 2, '⭐ ' + B.name + ' 관문', function () {
            PS.starGate[n] = 1; save(); updateHUD();
            toast('✅ ' + B.name + ' 관문 통과! 두목에게 다시 말을 걸어 배틀하세요');
            starPanel(n);
          }, function () { toast('❌ 아쉬워요! 스타단 기지 관문은 문제 2개를 연속으로 맞혀야 열려요 — 다시 도전!'); });
        } },
        { label: '닫기', run: closeDialog }
      ]);
      return;
    }
    showDialog('⭐ ' + B.name, '관문 통과! 두목 <b>' + B.boss + '</b> 등장! (Lv.' + B.lv + ')', [
      { label: '⚔️ 배틀!', run: function () {
        closeDialog();
        startBattle({ id: B.mon, lv: B.lv, kind: 'star', tera: true, name: (PBY(B.mon) || {}).name || B.mon, trainer: { name: '스타단 ' + B.boss, onWin: function () {
          bump('trainer');
          PS.stars = Math.max(PS.stars || 0, n); PS.coins += 900 + n * 100;
          storyState().star = Math.max(storyState().star || 0, PS.stars);
          PS.chapter = Math.max(PS.chapter || 1, Math.min(8, B.ch));
          storyDone('s' + n);
          save(); updateHUD();
          toast('⭐ 스타단 ' + B.squad + ' 해체! 군단 ' + PS.stars + '/5 · +' + (900 + n * 100) + '코인');
          try { window.VIB && VIB.play('violet', 'bigwin'); } catch (eV) { }
        } } });
      } },
      { label: '닫기', run: closeDialog }
    ]);
  }
  function elitePanel(n) {
    if ((PS.badges || 0) < 8) return showDialog('👑 사천왕 성', '체육관 배지 8개가 필요해요. (' + (PS.badges || 0) + '/8)', [{ label: '닫기', run: closeDialog }]);
    if (n === 0) {
      const names = ['', '사천왕 1', '사천왕 2', '사천왕 3', '사천왕 4'];
      const mons = ['', 'arbok', 'machamp', 'alakazam', 'dragonite'];
      const next = Math.min(4, PS.elite + 1);
      showDialog('👑 사천왕 성', '사천왕 ' + next + '와의 배틀! (진행 ' + PS.elite + '/4)', [
        { label: '배틀!', run: function () {
          closeDialog();
          startBattle({ id: mons[next], lv: 24 + next * 2, name: PBY(mons[next]).name, trainer: { name: names[next], onWin: function () {
            bump('trainer');
            PS.elite = Math.max(PS.elite, next); PS.coins += 1200;
            if (PS.elite >= 4) { storyDone('e1'); PS.chapter = Math.max(PS.chapter, 5); }
            toast('사천왕 ' + next + ' 격파!');
          } } });
        } },
        { label: '챔피언에게 도전', run: function () {
          if (PS.elite < 4) return toast('사천왕 4명을 먼저 이겨야 해요');
          closeDialog();
          startBattle({ id: 'charizard', lv: 40, name: '챔피언의 리자몽', trainer: { name: '챔피언', onWin: function () {
            bump('trainer');
            storyDone('champ'); PS.coins += 5000; PS.chapter = 5; toast('🎉 챔피언 등극!');
          } } });
        } },
        { label: '닫기', run: closeDialog }
      ]);
    }
  }

  /* ── 주인공 초상(포트레이트) ── */
  function portraitFor(id) {
    return (window.CHARS && window.CHARS.art(id)) || '';
  }

  /* ── 첫 진입: 주인공 고르기 (공용 선택 화면) ── */
  /* ── 과목 선택 화면의 파트너 → 바이올렛 주인공·파트너 포켓몬 ──────────
     리코(나오하) · 로드(뜨아거) · 도트(꾸왁스) 중 홈에서 고른 파트너를 그대로 이어받는다.
     바이올렛 안에서는 주인공을 따로 바꾸지 않는다(홈에서 바꾸면 다음 입장부터 반영). */
  const PARTNER2PROTAG = { naoha: 'liko', twater: 'roy', kuwass: 'dot' };
  const PARTNER_KEYS = ['naoha', 'twater', 'kuwass'];
  function syncPartner() {
    const key = PARTNER2PROTAG[S.state.partner] ? S.state.partner : 'twater';
    const id = PARTNER2PROTAG[key];
    const line = (POKE.LINES && POKE.LINES[key]) || null;
    const stg = Math.max(0, Math.min(2, S.state.stage | 0));
    const pid = line && line.stages ? (line.stages[stg] || line.stages[0]) : null;
    const changed = PS.protag !== id;
    PS.protag = id; PS.protagPicked = true; PS.name = PROTAG[id].name;
    if (pid) {
      /* 파트너를 바꾸면 이전 파트너의 '지급' 스타팅은 파티에서 빼고,
         새 파트너 포켓몬 1마리 + 직접 잡은 포켓몬만 남긴다. */
      const stages = line.stages;
      PS.party = (PS.party || []).filter(function (m) {
        if (!m) return false;
        if (stages.indexOf(m.id) >= 0) return true;
        if (m.starter) return false;                       // 예전 파트너 지급분
        /* 예전 저장(표시 없음): 다른 파트너 계열의 기본형이고 잡은 기록이 없으면 지급분으로 본다 */
        const otherBase = PARTNER_KEYS.some(function (k) {
          const L = POKE.LINES[k]; return L && L.stages && L.stages[0] === m.id;
        });
        if (otherBase && !(PS.caught && PS.caught[m.id])) return false;
        return true;
      });
      let m = PS.party.find(function (x) { return stages.indexOf(x.id) >= 0; });
      if (!m) {
        m = mkMon(pid, (PS.mon && PS.mon.lv) || 5);
        m.starter = true;
        PS.party = [m].concat(PS.party);
      }
      m.starter = true;
      PS.mon = m;
      PS.deck = [m.uid].concat((PS.deck || []).filter(function (u) {
        return u && u !== m.uid && PS.party.some(function (p2) { return p2.uid === u; });
      }));
      normalizeMons();
    }
    save();
    if (changed && playerObj && worldRoot) buildPlayer();
    return id;
  }

  /* 🎁 오늘의 추가 미션 보상 — 바이올렛 코인 +100개 (1일 1회 · appliedAt 으로 딱 한 번만 · 영구 유지) */
  function applyDailyBonusCoin() {
    if (!window.DAILY_BONUS) return false;
    const b = DAILY_BONUS.pending('violet');
    if (!b) return false;
    const add = 100;
    PS.coins = (PS.coins || 0) + add;
    try { commit(); } catch (e) { }
    try { if (window.CLOUD && CLOUD.push) CLOUD.push(); } catch (e) { }
    try { DAILY_BONUS.markApplied({ coins: add }); } catch (e) { }
    try { updateHUD(); } catch (e) { }
    try { setTimeout(function () { try { toast('🎁 추가 미션 보상! 바이올렛 코인 +100개 획득!', 3600); } catch (e) { } }, 800); } catch (e) { }
    return true;
  }

  /* ── 시작 ── */
  function start(sid) {
    if (!S.gateUnlocked()) { UI.showGate(); try { UI.ldDone && UI.ldDone(true); } catch (eLd0) { } return; }   // 입장 코드 게이트
    if (S.timeUp()) { UI.showLocked(); try { UI.ldDone && UI.ldDone(true); } catch (eLd0) { } return; }        // 오늘 2시간을 다 썼으면 시작 불가
    /* 22차 — 항상 직전 저장 파일에서 전체 상태를 새로 읽는다(저장 안 한 변경은 버린다) */
    const wasDirty = DIRTY;
    let prevStr = null; try { prevStr = PS ? JSON.stringify(PS) : null; } catch (ePS0) { prevStr = null; }
    load();
    /* 2026-12-25 — 저장본과 메모리 상태가 똑같으면(바뀐 것이 없으면) 필드를 다시 만들지 않는다(NPC 재생성 절약) */
    let sameAfterLoad = false;
    if (wasDirty && prevStr != null) { try { sameAfterLoad = (JSON.stringify(PS) === prevStr); } catch (ePS1) { sameAfterLoad = false; } }
    ensureMon();
    try { applyDailyBonusCoin(); } catch (eDBV) { }
    if (!W.ready) { genWorld(); W.ready = true; }
    ensureWeather();
    const scr = $('#scr-battle');
    if (!scr) { try { UI.ldDone && UI.ldDone(true); } catch (eLd0) { } return; }
    document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('on'); });
    scr.classList.add('on'); scr.classList.add('violet3d');
    if (!scr.querySelector('#v3-stage')) { const st = el('div', ''); st.id = 'v3-stage'; scr.appendChild(st); }
    stage = $('#v3-stage');
    syncPartner();          // 홈에서 고른 파트너(리코·로드·도트)를 그대로 이어받는다
    if (wasDirty && !sameAfterLoad) { try { resyncField(); } catch (e) { } }
    else if (wasDirty && sameAfterLoad) { DIRTY = false; }
    enterWorld();
  }

  /* 22차 — 저장하지 않은 채 나갔다 다시 시작할 때: 필드의 야생·아이템·NPC 도 저장본에 맞춘다 */
  function resyncField() {
    if (!G || !worldRoot) return;
    try {
      if (PS.position && typeof PS.position.x === 'number') { P.pos.x = PS.position.x; P.pos.z = PS.position.z; }
    } catch (e) { }
    try { buildWilds(); } catch (e) { }
    try { buildGroundItems(); } catch (e) { }
    try { buildNPCs(); } catch (e) { }
    DIRTY = false;
  }

  function enterWorld() {
    if (!PS.protagPicked) return;
    if (!W.ready) { genWorld(); W.ready = true; }
    const scr = $('#scr-battle');
    if (scr && !scr.classList.contains('on')) {
      document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('on'); });
      scr.classList.add('on'); scr.classList.add('violet3d');
    }
    if (!stage) stage = $('#v3-stage');
    /* 41차 — 월드에 들어온 순간부터 12초는 야생 주변 울음을 내지 않는다 */
    ambientMuteUntil = Date.now() + 12000;
    running = true; last = performance.now();
    if (!G) { if (!initStage()) return; E3D.resize(G); applyWeather(); requestAnimationFrame(function(){ if(G) E3D.resize(G); }); setTimeout(function(){ if(G) E3D.resize(G); },120); }
    else {
      const box = $('#v3-canvas-box');
      if (G.renderer && box && G.renderer.domElement.parentElement !== box) box.appendChild(G.renderer.domElement);
      E3D.resize(G);
    }
    cancelAnimationFrame(raf);
    /* 마지막 저장 위치에서 이어서 시작 */
    if (PS.position && typeof PS.position.x === 'number') {
      place(PS.position.x, PS.position.z);
      updateCamera(0, true);
    }
    loop.pending = 1; raf = requestAnimationFrame(loop);
    if (window.TK) TK.start();
    save();
    fitLater();
    if (!PS.story.intro) {
      PS.story.intro = 1; save();
      setTimeout(function () { toast('팔데아에 오신 것을 환영해요! 왼쪽 스틱으로 걷고, 화면을 끌면 시점이 돌아가요'); }, 600);
    }
  }
  function stop() {
    running = false; cancelAnimationFrame(raf); loop.pending = 0;
    if (battle.active) { try { endBattle(); } catch (e) { } }
    /* 나갈 때 열려 있던 도감·가방 패널과 대화상자를 닫는다 */
    try { if (curView) closeView(true); } catch (e) { }
    try { if (dialogEl) closeDialog(true); } catch (e) { }
    /* 48차 — 방향 선택 패드가 홈 화면에 남지 않게 게임을 끌 때 무조건 숨긴다 */
    try { hideVPick(); } catch (e) { }
    save();
  }
  function ensureWeather() {
    const k = new Date().toDateString();
    if (PS.weatherDay !== k) {
      PS.weatherDay = k;
      const r = Math.random();
      PS.weather = r < .12 ? 'rain' : r < .2 ? 'snow' : r < .28 ? 'wind' : r < .36 ? 'fog' : 'clear';
      save();
    }
  }
  function applyWeather() {
    if (!G || G.fallback) return;
    let t = PS.weather === 'rain' ? 'rain' : PS.weather === 'snow' ? 'snow' : PS.weather === 'fog' ? 'fog' : null;
    const m = monthNow();
    if (!t && m >= 3 && m <= 4) t = 'petal';
    if (!t && m >= 9 && m <= 11) t = 'leaf';
    E3D.weatherFx(G, t || 'clear');
  }

  /* 검증용 — 가림 처리·위치 확인 */

  /* ══════════ 미라이돈 — 바이크 탑승 / 옆에서 따라오기 ══════════
     · 🟣 버튼을 누르면 ① 바이크로 타기 ② 옆에서 계속 따라오기 중에 고른다
     · 바이크 모드: 앞뒤 바퀴·핸들·시트·부스터가 있는 실제 드라이브 모습으로 변하고
       주인공이 시트 위에 올라타 달린다 */
  let rideObj = null;
  let followObj = null;
  function buildMiraidonBike() {
    const g = new THREE.Group();
    const purple = new THREE.MeshToonMaterial({ color: 0x7C6AE0 });
    const purple2 = new THREE.MeshToonMaterial({ color: 0x4E41A8 });
    const metal = new THREE.MeshToonMaterial({ color: 0xC6CCDC });
    const cyan = new THREE.MeshBasicMaterial({ color: 0x8FE8FF });
    const tire = new THREE.MeshToonMaterial({ color: 0x262636 });
    const rim = new THREE.MeshToonMaterial({ color: 0xE4E9F2 });
    /* ── 앞뒤 바퀴 (축은 X 방향) ── */
    [-0.78, 0.82].forEach(function (z) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.12, 10, 22), tire);
      w.rotation.y = Math.PI / 2; w.position.set(0, 0.4, z); w.castShadow = true; g.add(w);
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 16), rim);
      r.rotation.y = Math.PI / 2; r.position.copy(w.position); g.add(r);
      g.userData['w' + (z > 0 ? 'f' : 'b')] = w;
    });
    /* ── 차체: 앞은 낮고 뒤는 높은 미라이돈 실루엣 ── */
    const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 1.05, 6, 12), purple);
    hull.rotation.x = Math.PI / 2; hull.position.set(0, 0.72, -0.02);
    /* 폭을 줄여 무릎·발이 차체 밖으로 보이게(라이더가 걸터앉은 모습) */
    hull.scale.set(0.66, 0.72, 0.82); hull.castShadow = true; g.add(hull);
    /* 옆면 패널 — 미라이돈의 검은 갑옷 라인 */
    [-0.17, 0.17].forEach(function (x) {
      const pn = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.92), new THREE.MeshToonMaterial({ color: 0x332F55 }));
      pn.position.set(x, 0.66, -0.02); g.add(pn);
    });
    const taper = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.23, 0.7, 10), purple2);
    taper.rotation.x = Math.PI / 2; taper.position.set(0, 0.72, 0.62); g.add(taper);
    /* 어깨·등 지느러미 */
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), purple2);
    shoulder.position.set(0, 0.86, -0.42); shoulder.scale.set(0.8, 0.75, 1.4); g.add(shoulder);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 4), cyan);
    fin.position.set(0, 1.06, 0.34); fin.rotation.x = -0.55; g.add(fin);
    /* 머리 — 눈 두 개와 뿔 */
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), purple);
    head.position.set(0, 0.94, 0.86); head.scale.set(1, 0.9, 1.15); g.add(head);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), cyan); eyeL.position.set(-0.11, 1.0, 1.02); g.add(eyeL);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.11; g.add(eyeR);
    /* 핸들 — 머리 뒤로 뻗은 바 */
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 8), metal);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.08, 0.50); g.add(bar);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8), metal);
    stem.position.set(0, 0.99, 0.54); stem.rotation.x = 0.3; g.add(stem);
    /* 시트 */
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.46), purple2);
    seat.position.set(0, 0.95, -0.1); g.add(seat);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.26, 0.1), purple2);
    seatBack.position.set(0, 1.04, -0.34); seatBack.rotation.x = -0.2; g.add(seatBack);
    /* 발판 */
    [-0.26, 0.26].forEach(function (x) {
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 6), metal);
      peg.rotation.z = Math.PI / 2; peg.position.set(x, 0.44, 0.05); g.add(peg);
      const pbase = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.05, 0.16), metal);
      pbase.position.set(x * 0.72, 0.40, 0.05); g.add(pbase);
    });
    /* 부스터 불꽃 */
    const jc = document.createElement('canvas'); jc.width = 64; jc.height = 64;
    const jg = jc.getContext('2d');
    const grd = jg.createRadialGradient(32, 32, 2, 32, 32, 30);
    grd.addColorStop(0, 'rgba(210,245,255,.98)'); grd.addColorStop(.5, 'rgba(120,190,255,.72)'); grd.addColorStop(1, 'rgba(90,170,255,0)');
    jg.fillStyle = grd; jg.beginPath(); jg.arc(32, 32, 30, 0, 6.3); jg.fill();
    const tex = new THREE.CanvasTexture(jc); tex.colorSpace = THREE.SRGBColorSpace;
    const jet = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.4, depthWrite: false }));
    jet.scale.set(0.8, 0.8, 1); jet.position.set(0, 0.62, -0.92);
    g.add(jet); g.userData.jet = jet;
    /* 지면 그림자 */
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.9, 18), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; sh.scale.z = 1.6; g.add(sh);
    /* 주인공과의 탑승 비율 — 예전 1.5배는 너무 커서 2/3(≈1.0)로 줄였다 */
    g.scale.setScalar(1.0);
    return g;
  }
  function ensureRide() {
    if (rideObj && rideObj.parent) return rideObj;
    if (!G || G.fallback || !worldRoot) return rideObj;
    const g = buildMiraidonBike();
    g.visible = false;
    worldRoot.add(g);
    rideObj = g;
    return g;
  }
  function ensureFollow() {
    if (followObj && followObj.parent) return followObj;
    if (!G || G.fallback || !worldRoot) return followObj;
    const g = new THREE.Group();
    const mon = E3D.monSprite('miraidon', 1.6);
    g.add(mon);
    g.position.set(P.pos.x, P.y, P.pos.z);
    worldRoot.add(g);
    followObj = g;
    return g;
  }
  /* 🟣 버튼 — 두 가지 중 고르기 */
  function toggleRide() {
    if (P.ride) return dismountRide();
    /* 20차: 구출 전이거나 기능 미션이 남아 있으면 미션 판을 먼저 보여 준다 */
    const r = rideSt();
    if (!r.open || !(r.dash && r.jump && r.water && r.climb)) return ridePanel();
    showDialog('🟣 미라이돈', '미라이돈을 어떻게 할까요?<br><span style="font-size:12px;color:#6B6B78">바이크로 타면 훨씬 빠르고 물 위도 달릴 수 있어요.</span>', [
      { label: '🏍️ 바이크로 타기', run: function () { closeDialog(); mountRide(); } },
      { label: '🐾 옆에서 계속 따라오기', run: function () { closeDialog(); followRide(); } },
      { label: '닫기', run: closeDialog }
    ], { mon: 'miraidon' });
  }
  function mountRide() {
    const r0 = rideSt();
    if (!r0.open) { toast('🟣 미라이돈을 먼저 구출해야 바이크를 탈 수 있어요'); return false; }
    ensureRide();
    if (followObj) followObj.visible = false;
    P.ride = true; P.rideMode = 'ride';
    if (rideObj) rideObj.visible = true;
    if (playerChar && playerChar.setMode) playerChar.setMode('ride');
    toast('🏍️ 미라이돈 바이크 탑승! 달리기 버튼으로 부스터 질주, 물 위도 달려요');
    updateHUD();
    save();
    return true;
  }
  function followRide() {
    ensureFollow();
    P.ride = false; P.rideMode = 'follow';
    if (rideObj) rideObj.visible = false;
    if (followObj) { followObj.visible = true; followObj.position.set(P.pos.x - P.dir.x * 1.8, P.y, P.pos.z - P.dir.z * 1.8); }
    if (playerChar && playerChar.setMode) playerChar.setMode('idle');
    toast('🟣 미라이돈이 옆에서 계속 따라와요');
    updateHUD();
    save();
    return true;
  }
  function dismountRide() {
    P.ride = false; P.rideMode = '';
    if (rideObj) rideObj.visible = false;
    if (followObj) followObj.visible = false;
    if (playerChar && playerChar.setMode) playerChar.setMode('idle');
    toast('미라이돈에서 내려서 걸어요');
    updateHUD();
    save();
    return true;
  }
  function rideJump() {
    if (!P.ride) { toast('🦘 바이크를 타야 점프할 수 있어요'); return false; }
    const up = rideAbility('jump');
    if (P.jumpY <= 0.01) { P.jumpV = up ? 10.5 : 6.0; P.jumpY = 0.02; }
    P.glide = up;
    if (!up) rideBump('jumps', 1);        /* 미션: 5번 뛰면 더 높이 + 활공 */
    return true;
  }

  /* ══════════ 3대 스토리 루트 + 최종장 ══════════ */
  const STORY_NPC = [
    { id: 'nemo', name: '네모', mon: 'pawmot', route: 'champion', where: 'academy', line: '학생회장 네모야! 체육관 배지를 모아 챔피언 로드에 도전하자.' },
    { id: 'pepper', name: '페퍼', mon: 'scovillain', route: 'legend', where: 'academy', line: '요리 선배 페퍼야. 비전스파이스 5종을 찾아 거대 포켓몬을 잠재우자!' },
    { id: 'moran', name: '모란', mon: 'shroodle', route: 'star', where: 'star1', line: '스타더스트★스트리트의 모란이야. 스타단 5군단 아지트를 하나씩 정리하자.' },
    { id: 'tessa', name: '테사', mon: 'glaceon', route: 'champion', where: 'elite', line: '톱 챔피언 테사. 사천왕을 모두 이기면 나와 배틀이다!' },
    { id: 'chili', name: '칠리', mon: 'armarouge', route: 'champion', where: 'elite', line: '사천왕 칠리 — 불꽃의 뜨거움을 보여 주지.' },
    { id: 'poppy', name: '뽀삐', mon: 'tinkaton', route: 'champion', where: 'elite', line: '사천왕 뽀삐! 강철은 내가 제일 좋아해.' },
    { id: 'aoki', name: '청목', mon: 'baxcalibur', route: 'champion', where: 'elite', line: '사천왕 청목 — 드래곤의 냉기를 느껴 보게.' },
    { id: 'hassel', name: '팔자크', mon: 'baxcalibur', route: 'champion', where: 'elite', line: '사천왕 팔자크 — 격투의 정수를 보여 주마.' },
    { id: 'turo', name: '투로박사', mon: 'iron-treads', route: 'final', where: 'zero', line: '투로박사다. 에리어 제로 최심부에서 미래 패러독스 포켓몬이 깨어나고 있어…' }
  ];
  function storyState() {
    if (!PS.story) PS.story = {};
    ['champion', 'legend', 'star', 'final'].forEach(function (k) { if (PS.story[k] == null) PS.story[k] = 0; });
    return PS.story;
  }
  function talkStoryNpc(id) {
    const n = STORY_NPC.find(function (x) { return x.id === id; });
    if (!n) return;
    bump('talks');
    noteMet(n.name);
    /* 26차 — 주요 NPC가 메인 스토리의 '다음 미션'을 순서대로 준다 */
    const mq = mainQuest();
    if (mq) {
      const st0 = mainState();
      const mine = !mq.npc || mq.npc === id;
      const progress = STORY.slice(0, st0.idx).length + '/' + STORY.length;
      if (mine) {
        const done = mq.done();
        const gateCh0 = storyGateOf(mq.c);
        const gateReady = gateCh0 ? storyCondNoGate(mq.c) : false;
        const gateCh = (gateCh0 && !((PS.story || {})['chGate' + gateCh0])) ? gateCh0 : 0;
        const gInfo = gateCh && V3_CH_GATE[gateCh] ? V3_CH_GATE[gateCh] : null;
        const acts = [];
        if (gInfo && gateReady) acts.push({ label: '🚪 ' + gateCh + '장 관문 — 학습 문제 ' + gInfo.n + '개 풀기', run: function () { closeDialog(); v3ChapterGate(gateCh); } });
        else acts.push({ label: done ? '✅ 완료하고 다음 미션' : '🔍 진행 확인', run: function () {
          if (done) { closeDialog(); mainAdvance(); if (mainQuest()) talkStoryNpc(mainQuest().npc || id); }
          else { closeDialog(); toast('📜 ' + mq.desc); }
        } });
        acts.push({ label: '⚔️ 배틀', run: function () { closeDialog(); startBattle({ id: n.mon, lv: Math.max(8, ((PS.mon || {}).lv || 8) + 2), name: (PBY(n.mon) || {}).name, trainer: { name: n.name, onWin: function () { bump('trainer'); PS.coins += 400; gainExp(20); save(); toast('🏆 ' + n.name + '을(를) 이겼어요!'); } } }); } });
        acts.push({ label: '📖 스토리 목록', run: function () { closeDialog(); openView('story'); } });
        acts.push({ label: '닫기', run: closeDialog });
        showDialog('📜 메인 미션 ' + (st0.idx + 1) + ' / ' + STORY.length + ' · ' + n.name,
          '<b>' + mq.title + '</b><br>' + mq.desc +
          (gInfo ? '<br><br>🚪 <b>' + gInfo.name + ' 관문</b> — 학습 문제 ' + gInfo.n + '개를 연속으로 맞혀야 다음 장으로 넘어가요.<br><small>보상 +' + gInfo.coin + '코인 · 경험치 +' + gInfo.exp + (gateReady ? '' : ' · 이 장의 다른 목표를 먼저 채워요') + '</small>' : '') +
          '<br><small>진행 ' + progress + (gInfo ? (gateReady ? ' · 관문 도전 가능!' : ' · 목표를 채우면 관문이 열려요') : (done ? ' · 지금 완료할 수 있어요!' : ' · 아직 조건이 남았어요')) + '</small>', acts);
        return;
      }
      if (!mine) {
        const owner = STORY_NPC.find(function (x) { return x.id === mq.npc; });
        showDialog('📖 ' + n.name, '지금 메인 미션은 <b>' + mq.title + '</b>이에요.<br><small>' + (owner ? owner.name + ' 님에게 가면 진행할 수 있어요.' : '') + '</small>',
          [{ label: '📖 스토리 목록', run: function () { closeDialog(); openView('story'); } },
           { label: '닫기', run: closeDialog }]);
        return;
      }
    }
    const st = storyState();
    if (PS.stars > st.star) st.star = PS.stars;   /* 기지 배틀로 해체한 군단 수와 스토리 진행을 맞춘다 */
    let body = n.line;
    if (n.route === 'champion') body += '<br><br>체육관 배지 <b>' + (PS.badges || 0) + '/8</b> · 사천왕 <b>' + (PS.elite || 0) + '/4</b><br><small>배지 8개는 8곳의 체육관에서 관문 문제를 풀고 관장을 이겨 받아요. 사천왕은 사천왕 성에서 이겨요.</small>';
    if (n.route === 'legend') body += '<br><br>비전스파이스 <b>' + (st.legend || 0) + '/5</b> 수집<br><small>찾을 때마다 학습 문제 1개를 맞혀야 손에 들어요.</small>';
    if (n.route === 'star') body += '<br><br>스타단 군단 <b>' + (st.star || 0) + '/5</b> 해체<br><small>5곳의 스타단 기지에서 관문 문제를 풀고 두목을 이겨 해체해요.</small>';
    if (n.route === 'final') body += '<br><br>에리어 제로 최심부 · 빛나는 테라스탈 결정 — 네모·페퍼·모란과 함께 진입!<br><small>8장 · 체육관 배지 8개 · 챔피언 등극 후에 열려요.</small>';
    showDialog('📖 ' + n.name, body, [
      { label: n.route === 'final' ? '🌟 최심부로' : (n.route === 'legend' ? '🌶️ 비전스파이스 찾기 (문제 1개)' : '⚔️ 배틀/진행'), run: function () {
        closeDialog();
        if (n.route === 'champion') {
          if ((PS.badges || 0) < 8) toast('🏅 체육관 배지를 먼저 모아요 (' + (PS.badges || 0) + '/8) — 8곳의 체육관에서 관문 문제를 풀고 관장을 이겨요');
          else if ((PS.elite || 0) < 4) toast('👑 사천왕 성에서 사천왕 4명을 먼저 이겨요 (' + (PS.elite || 0) + '/4)');
          else if (!PS.story.champ) { toast('🏆 챔피언 테사와의 배틀은 사천왕 성에서 — 문제를 맞히며 이겨요'); }
          else toast('🏆 이미 챔피언이에요! 7장 관문이 남았다면 📖 스토리에서 문제를 풀어요');
        }
        else if (n.route === 'legend') {
          if ((st.legend || 0) >= 5) return toast('🌶️ 비전스파이스 5/5 를 모두 모았어요');
          v3AskQuiz('sci', function (ok) {
            if (!ok) return toast('❌ 문제를 틀려 비전스파이스를 찾지 못했어요 — 다시 도전!');
            st.legend = Math.min(5, (st.legend || 0) + 1); save(); toast('🌶️ 비전스파이스 ' + st.legend + '/5'); updateHUD();
          }, '🌶️ 비전스파이스 찾기');
        }
        else if (n.route === 'star') {
          if ((st.star || 0) >= 5) return toast('⭐ 스타단 5군단을 모두 해체했어요');
          const nextBase = 'star' + ((st.star || 0) + 1);
          const nb = (W.buildings || []).filter(function (x) { return x.id === nextBase; })[0];
          toast('⭐ 스타단 ' + ((st.star || 0) + 1) + '군단 기지' + (nb ? '「' + nb.name + '」' : '') + '에서 관문 문제를 풀고 두목을 이겨야 해체돼요');
        }
        else {
          if ((PS.badges || 0) < 8 || !PS.story.champ) return toast('🌟 8장 에리어 제로는 체육관 배지 8개와 챔피언 등극 후에 열려요');
          v3AskQuiz('kor', function (ok) {
            if (!ok) return toast('❌ 문제를 틀려 최심부로 들어가지 못했어요 — 다시 도전!');
            st.final = 1; save(); toast('🌟 에리어 제로 최심부 — 투로박사와 미래 패러독스 포켓몬을 만났어요!'); updateHUD();
          }, '🌟 에리어 제로 최심부');
        }
        updateHUD();
      } },
      { label: '닫기', run: closeDialog }]);
  }
  /* 3단계-B — 예전에는 네모 대화가 배지를 그냥 올려 줬다. 이제 배지는 8곳의 체육관(관문 학습 문제 2개 + 관장 배틀)에서만 받는다.
     (다른 곳에서 finishStory 를 부르더라도 학습 문제 1개를 맞혀야 열리도록 막아 둔다) */
  function finishStory(k) {
    v3AskQuiz('kor', function (ok) {
      if (!ok) return toast('❌ 문제를 틀려 배지를 받지 못했어요 — 체육관 관문에 도전해요');
      PS.badges = Math.min(8, Math.max(PS.badges || 0, 0) + 1);
      save(); updateHUD();
      toast('🏅 배지 ' + PS.badges + '/8 — ' + (k === 'champion' ? '네모와 함께' : '스토리'));
    }, '🏅 배지 확인');
  }

  /* ══════════ 피크닉 · 요리 · 먹이기 ══════════ */
  /* 재료 — 플레이 중에 모은다(레츠고·아이템 줍기·피크닉 준비) */
  const MATS = ['나무열매', '불꽃꽃', '별의모래', '철조각', '버터', '우유'];
  const MAT_ICON = { '나무열매': '🍒', '불꽃꽃': '🌺', '별의모래': '⭐', '철조각': '⚙️', '버터': '🧈', '우유': '🥛' };
  const BUFF_NAME = { atk: '공격', def: '방어', spd: '스피드', exp: '경험치', crit: '크리티컬', catch: '포획률', heal: '체력회복', max: '최대HP' };
  /* 요리 50종 — 재료 조합과 음식별 버프가 각각 다르다 */
  const RECIPES = (function () {
    const fam = [
      { n: '샌드위치', ic: '🥪', base: ['나무열매', '버터'], buff: 'atk' },
      { n: '카레', ic: '🍛', base: ['불꽃꽃', '나무열매'], buff: 'def' },
      { n: '수프', ic: '🍲', base: ['우유', '나무열매'], buff: 'heal' },
      { n: '디저트', ic: '🍰', base: ['우유', '버터'], buff: 'exp' },
      { n: '음료', ic: '🥤', base: ['별의모래', '나무열매'], buff: 'spd' }
    ];
    const kinds = ['베리', '허브', '치즈', '꿀', '매콤', '달콤', '새콤', '고소', '과일', '시나몬'];
    const out = [];
    fam.forEach(function (f, fi) {
      for (let i = 0; i < 10; i++) {
        const need = {};
        need[f.base[0]] = 1 + (i % 3);
        need[f.base[1]] = 1 + ((i + fi) % 2);
        if (i >= 6) need['철조각'] = 1;
        if (i >= 8) need[MATS[(fi + i) % MATS.length]] = (need[MATS[(fi + i) % MATS.length]] || 0) + 1;
        let buffKey = f.buff;
        if (i % 5 === 1) buffKey = 'crit';
        if (i % 5 === 2) buffKey = 'catch';
        if (i % 5 === 3) buffKey = 'spd';
        if (i === 9) buffKey = 'max';
        const pct = 0.1 + (i % 4) * 0.05 + (i >= 6 ? 0.05 : 0);
        const buff = {}; buff[buffKey] = Math.round(pct * 100) / 100;
        if (i === 9) buff.max = 0.15;
        out.push({
          id: 'r' + (fi * 10 + i + 1), name: f.n + ' · ' + kinds[fi] + ' ' + (i + 1) + '호', icon: f.ic,
          need: need, buff: buff, cook: 3 + (i % 3), tier: i
        });
      }
    });
    return out;
  })();
  function matCount(k) { return (PS.materials && PS.materials[k]) || 0; }
  function canCook(r) { return Object.keys(r.need).every(function (k) { return matCount(k) >= r.need[k]; }); }
  function buffOf(m) {
    if (!m || !PS.buffs) return null;
    const b = PS.buffs[m.uid];
    if (!b) return null;
    if (b.until && b.until < Date.now()) { delete PS.buffs[m.uid]; return null; }
    return b;
  }
  function buffText(b) {
    const out = [];
    Object.keys(BUFF_NAME).forEach(function (k) {
      if (b[k]) out.push(BUFF_NAME[k] + ' +' + Math.round(b[k] * 100) + '%');
    });
    return out.join(' · ');
  }
  function ensureMats() {
    if (!PS.materials) PS.materials = {};
    MATS.forEach(function (k) { if (PS.materials[k] == null) PS.materials[k] = k === '버터' || k === '우유' ? 0 : (PS.materials[k] || 0); });
    if (!PS.dishes) PS.dishes = {};
  }
  function addMat(k, n) { ensureMats(); PS.materials[k] = (PS.materials[k] || 0) + n; }
  function picnic() {
    ensureMats();
    /* 피크닉을 열면 주변에서 재료를 줍는다 */
    const got = [];
    for (let i = 0; i < 3; i++) {
      const k = MATS[Math.floor(Math.random() * MATS.length)];
      addMat(k, 1 + Math.floor(Math.random() * 2)); got.push(MAT_ICON[k] + k);
    }
    PS.picnics = (PS.picnics || 0) + 1;
    save();
    openPicnic(got);
    /* 74차 — 한 마리씩 차례대로 (앞 소리가 끝난 뒤 0.9초 쉬고 다음) */
    try { picnicCryQueue(); } catch (e) { }
    return { healed: (PS.party || []).length, buff: true, mats: got };
  }

  let PIC = { open: false, tab: 'cook', selMon: '', selDish: '', got: [] };
  function picnicStage() { return document.getElementById('v3pic-stage'); }
  /* ══════════ 74차 — 피크닉 울음 순차 큐 ══════════
     사용자: "바이올렛 피크닉할때 한마리씩 차례대로 소리나고"
     · 예전에는 0.52초 간격으로 예약만 해서 소리 길이(1초 안팎)보다 짧아 서로 겹쳤다.
     · 이제는 앞 포켓몬 소리가 '끝났다(done)'는 신호를 받은 뒤 PICQ_GAP 만큼 쉬고 다음을 낸다.
     · 소리마다 그 포켓몬 위에 ♪ 말풍선이 뜬다(누가 우는지 눈으로도 보이게).
     · done 이 오지 않는 기기(무음·차단)에서도 멈추지 않도록 2.6초 안전장치를 둔다. */
  let PICQ = { gen: 0, t: null, playing: false, cur: -1, gap: 900, log: [], n: 0 };
  window.PICQ = PICQ;
  function picnicCryQueue() {
    PICQ.gen++;
    const gen = PICQ.gen;
    if (PICQ.t) { clearTimeout(PICQ.t); PICQ.t = null; }
    const list = deckMons().slice(0, 3).concat(miraidonMon() ? [miraidonMon()] : []);
    PICQ.log = []; PICQ.n = list.length; PICQ.playing = false; PICQ.cur = -1;
    if (!list.length) return 0;
    const mark = function (k) {
      const stage = picnicStage();
      if (!stage) return;
      stage.querySelectorAll('.v3pic-mon').forEach(function (e, j) { e.classList.toggle('cry', j === k); });
    };
    let i = 0;
    const step = function () {
      if (gen !== PICQ.gen) return;
      if (i >= list.length) { mark(-1); PICQ.playing = false; PICQ.cur = -1; return; }
      const k = i++, mm = list[k];
      PICQ.playing = true; PICQ.cur = k;
      PICQ.log.push({ i: k, name: mm.name, at: Date.now() });
      mark(k);
      let went = false;
      const next = function () {
        if (went) return; went = true;
        if (gen !== PICQ.gen) return;
        if (PICQ.t) { clearTimeout(PICQ.t); PICQ.t = null; }
        PICQ.t = setTimeout(step, PICQ.gap);
      };
      try {
        const r = window.CRY ? CRY.play(mm.id, { mood: 'excited', variant: 2 + k,
          tone: { rate: 0.12 + k * 0.03, vol: 1.0, cents: 40 }, done: next }) : null;
        if (r === 'muted') { next(); return; }
      } catch (e) { next(); return; }
      PICQ.t = setTimeout(next, 2600);      /* 안전장치 */
    };
    step();
    return list.length;
  }
  window.picnicCryState = function () {
    return { n: PICQ.n, playing: !!PICQ.playing, cur: PICQ.cur, gap: PICQ.gap,
      log: PICQ.log.map(function (x) { return { i: x.i, name: x.name, at: x.at }; }) };
  };
  function openPicnic(got) {
    PIC = { open: true, tab: 'cook', selMon: (deckMons()[0] || PS.mon || {}).uid || '', selDish: '', got: got || [] };
    if (window.NAV) window.NAV.pushView('picnic');
    renderPicnic();
  }
  function closePicnic(silent) {
    const el0 = picnicStage();
    if (el0) el0.remove();
    PIC.open = false;
    if (!silent && window.NAV) window.NAV.popView();
    if (window.SND) SND.tap();
    updateHUD();
  }
  function picnicSceneHtml() {
    const list = deckMons();
    const md = miraidonMon();
    const all = list.concat(md ? [md] : []);
    /* 74차 — 주인공과 포켓몬이 겹치지 않게: 한 줄(flex)로 나란히, 주인공은 맨 왼쪽.
       (예전에는 %좌표로 흩뿌려 주인공 전신 그림 위에 포켓몬이 겹쳐 섰다) */
    const mons = all.map(function (m, i) {
      return '<div class="v3pic-mon" data-i="' + i + '" id="v3pic-mon-' + i + '" style="animation-delay:' + (i * 0.22) + 's">' +
        '<i class="note">♪</i>' + monImg(m, 52) + '<b>' + esc(m.name) + '</b></div>';
    }).join('');
    /* 피크닉 주인공 — 얼굴 초상이 아니라 **전신 2D 그림**을 세운다.
       assets/chars/{liko|roy|dot}_full.webp(애니메이션풍 전신) → 없으면 HEROIMG 전신 SVG → 그것도 없으면 초상. */
    const heroId = protagId();
    const heroName = esc(PS.name || protagonistName());
    const fullUrl = 'assets/chars/' + (PROTAG[heroId] ? heroId : 'liko') + '_full.webp?v=21';
    const svgUrl = (window.HEROIMG && HEROIMG.svg) ? HEROIMG.svg(heroId) : '';
    const fallback = svgUrl || portraitFor(heroId);
    const heroFig = '<div class="v3pic-hero-art"><img src="' + fullUrl + '" alt="' + heroName + '"' +
      (fallback ? ' onerror="this.onerror=null;this.src=\'' + fallback + '\'"' : '') + '></div>';
    return '<div class="sky"><i class="sun"></i><i class="cloud c1"></i><i class="cloud c2"></i></div>' +
      '<div class="ground"><div class="blanket"></div>' +
      '<div class="cast"><div class="v3pic-hero">' + heroFig + '<b>' + esc(PS.name || protagonistName()) + '</b></div>' + mons + '</div>' +
      '<div class="basket">🧺</div></div>';
  }
  function protagonistName() {
    const p = protag(); return (p && p.name) || '주인공';
  }
  function renderPicnic() {
    let root = picnicStage();
    if (!root) {
      root = el('div', 'v3picnic'); root.id = 'v3pic-stage'; stage.appendChild(root);
    }
    const dishes = Object.keys(PS.dishes || {}).filter(function (k) { return PS.dishes[k] > 0; });
    root.innerHTML = '<div class="scene">' + picnicSceneHtml() + '</div>' +
      '<div class="v3pic-head"><b>🥪 피크닉</b><button id="v3pic-x" aria-label="닫기">✕</button></div>' +
      '<div class="v3pic-got">' + (PIC.got.length ? '주변에서 ' + PIC.got.join(' · ') + '를 주웠어요!' : '덱 포켓몬과 함께 피크닉을 즐겨요') + '</div>' +
      '<div class="v3pic-body" id="v3pic-body"></div>' +
      '<div class="v3pic-tabs">' +
      [['cook', '🍳 요리', RECIPES.filter(canCook).length], ['feed', '🍽 먹이기', dishes.length], ['bag', '🧺 재료', 0]].map(function (t) {
        return '<button class="tb' + (PIC.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + (t[2] ? '<i>' + t[2] + '</i>' : '') + '</button>';
      }).join('') + '</div>';
    root.querySelector('#v3pic-x').addEventListener('click', function () { closePicnic(); });
    root.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { PIC.tab = b.dataset.tab; PIC.selDish = ''; renderPicnic(); }); });
    const body = root.querySelector('#v3pic-body');
    if (PIC.tab === 'cook') renderPicnicCook(body);
    else if (PIC.tab === 'feed') renderPicnicFeed(body);
    else renderPicnicMats(body);
  }
  function renderPicnicCook(body) {
    ensureMats();
    body.innerHTML = '<div class="p3p-info">🍳 레시피 50종 — 재료가 모이면 바로 요리할 수 있어요.</div>';
    RECIPES.forEach(function (r) {
      const ok = canCook(r);
      const row = el('div', 'v3rec' + (ok ? ' ok' : ''));
      row.innerHTML = '<span class="ic ic-svg">' + vItemIcon(r.name, 30, r.icon) + '</span><div class="tx"><b>' + esc(r.name) + '</b><small>' +
        Object.keys(r.need).map(function (k) { return '<span class="ic-mini">' + vItemIcon(k, 14, MAT_ICON[k]) + '</span>' + k + ' ' + r.need[k] + '/' + matCount(k); }).join(' · ') +
        '</small><small class="bf">버프 ' + buffText(r.buff) + ' · ' + (PS.dishes[r.name] ? '보유 ' + PS.dishes[r.name] + '개' : '') + '</small></div>';
      const bt = el('button', 'p3p-buy', '요리');
      bt.disabled = !ok;
      bt.addEventListener('click', function () {
        if (!canCook(r)) return toast('재료가 부족해요');
        Object.keys(r.need).forEach(function (k) { PS.materials[k] -= r.need[k]; });
        PS.dishes[r.name] = (PS.dishes[r.name] || 0) + 1;
        PS.chSub = PS.chSub || { items: 0, trainer: 0, picnic: 0 };
        PS.chSub.picnic = (PS.chSub.picnic || 0) + 1;
        bump('picnic');
        save(); renderPicnic(); toast(r.name + ' 완성!', 2200, r.name); subTick();
        if (window.SND) SND.fanfare && SND.fanfare();
      });
      row.appendChild(bt);
      body.appendChild(row);
    });
  }
  function renderPicnicFeed(body) {
    const list = deckMons().concat(miraidonMon() ? [miraidonMon()] : []);
    const dishes = Object.keys(PS.dishes || {}).filter(function (k) { return PS.dishes[k] > 0; });
    body.innerHTML = '<div class="p3p-info">🍽 먹이고 싶은 포켓몬을 고르고, 음식을 고르면 버프가 적용돼요.</div>';
    const mg = el('div', 'v3feed-mons');
    list.forEach(function (m) {
      const b = el('button', 'v3feed-mon' + (PIC.selMon === m.uid ? ' on' : ''));
      b.innerHTML = monImg(m, 40) + '<b>' + esc(m.name) + '</b><small>Lv.' + m.lv + '</small>' +
        (buffOf(m) ? '<i class="on">버프</i>' : '');
      b.addEventListener('click', function () { PIC.selMon = m.uid; renderPicnic(); });
      mg.appendChild(b);
    });
    body.appendChild(mg);
    if (!dishes.length) {
      body.appendChild(el('div', 'p3p-note', '아직 만든 음식이 없어요. 🍳 요리 탭에서 먼저 요리해요.'));
      return;
    }
    body.appendChild(el('div', 'p3p-sec', '만든 음식 ' + dishes.length + '종'));
    dishes.forEach(function (nm) {
      const r = RECIPES.find(function (x) { return x.name === nm; }) || { icon: '🍽', buff: {} };
      const row = el('div', 'v3rec');
      row.innerHTML = '<span class="ic ic-svg">' + vItemIcon(nm, 30, r.icon) + '</span><div class="tx"><b>' + esc(nm) + ' ×' + PS.dishes[nm] + '</b><small class="bf">' + buffText(r.buff) + '</small></div>';
      const bt = el('button', 'p3p-buy', '먹이기');
      bt.addEventListener('click', function () { feedDish(nm, r); });
      row.appendChild(bt);
      body.appendChild(row);
    });
  }
  function renderPicnicMats(body) {
    ensureMats();
    body.innerHTML = '<div class="p3p-info">🧺 피크닉 재료 — 아이템을 줍거나 레츠고를 하면 늘어나요.</div>';
    const g = el('div', 'p3p-list');
    MATS.forEach(function (k) {
      const r = el('div', 'p3p-row');
      r.innerHTML = '<span class="ic ic-svg">' + vItemIcon(k, 32, MAT_ICON[k]) + '</span><div class="tx"><b>' + k + '</b></div><span>' + matCount(k) + '개</span>';
      g.appendChild(r);
    });
    body.appendChild(g);
    const b = el('button', 'btn wide', '🧺 재료 더 모으기 (피크닉 한 번 더)');
    b.addEventListener('click', function () {
      for (let i = 0; i < 3; i++) addMat(MATS[Math.floor(Math.random() * MATS.length)], 1);
      save(); renderPicnic(); toast('재료를 더 모았어요');
    });
    body.appendChild(b);
  }
  function feedDish(nm, r) {
    const m = (PS.party || []).find(function (x) { return x.uid === PIC.selMon; }) || (PS.miraidon && PS.miraidon.uid === PIC.selMon ? PS.miraidon : null);
    if (!m) return toast('먹일 포켓몬을 먼저 골라 주세요');
    if (!PS.dishes[nm]) return toast('그 음식이 없어요');
    PS.dishes[nm]--;
    if (PS.dishes[nm] <= 0) delete PS.dishes[nm];
    const until = Date.now() + 30 * 60000;
    const b = Object.assign({ until: until, food: nm }, r.buff);
    PS.buffs[m.uid] = b;
    if (b.heal) m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * Math.max(0.3, b.heal)));
    if (b.max) { m.maxHp = Math.round(m.maxHp * (1 + b.max)); m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * 0.1)); }
    if (m.hp <= 0) m.hp = Math.max(1, Math.round(m.maxHp * 0.2));
    save(); renderPicnic();
    /* 39차 — 음식을 먹을 때 들떠 신나는 울음 */
    try { if (window.CRY) CRY.play(m.id, { mood: 'excited', variant: 4, tone: { rate: 0.16, vol: 1.0, cents: 50 } }); } catch (e) { }
    toast('🍽 ' + m.name + '이(가) ' + nm + '을(를) 먹고 ' + buffText(b) + ' 버프!');
  }
  function letsGo() {
    let n = 0, items = 0;
    const near = (typeof npcObjs !== 'undefined' ? npcObjs : []).filter(function (o) { return o.obj && Math.hypot(o.obj.position.x - P.pos.x, o.obj.position.z - P.pos.z) < 14; });
    near.forEach(function (o) {
      if (o.mon && o.obj && o.obj.parent) { o.obj.parent.remove(o.obj); n++; }
    });
    items = Math.floor(Math.random() * 3) + 1;
    PS.materials['나무열매'] = (PS.materials['나무열매'] || 0) + items;
    save();
    toast('⚡ 레츠고! 근처 야생 ' + n + '마리와 자동 교전 — 열매 ' + items + '개를 주웠어요');
    return { fought: n, items: items };
  }

  /* 's25' 처럼 별칭으로 넘어온 종도 도감 이미지를 찾게 한다 */
  window.ART_NO = window.ART_NO || {};
  for (let _n = 1; _n <= 1025; _n++) window.ART_NO['s' + _n] = _n;
  /* ═══════════════════════════════════════════════════════════════════════
     81차 — 바이올렛 재미·학습 요소 (사용자 확정 2026-12-17)
       ④ 테라스탈 퀴즈 버스트 — 문제를 연속 정답하면 💎 게이지가 차고,
          가득 차면 위력 2배 + 확정 급소 필살기
       ⑤ 잠긴 보물상자(필드) & 트레이너 퀴즈 배틀 챌린지(3판 2선승)
       ⑥ 진화·기술 각성 퀴즈 — 맞히면 보너스 능력치
       ⑦ 테라 레이드 쉴드 깨기 — 거대 보스의 3겹 보호막을 연속 정답으로
       ⑧⑨ 빙고·칭호·오답 복수전은 window.FUN81 (포코피아와 같은 판)
     ═══════════════════════════════════════════════════════════════════════ */
  var F81_CHESTS = null, F81_CHEST_ROOT = null, F81_BOSS = null, F81_BOSS_ROOT = null;
  var F81_EVO = { busy: false, done: false, bonus: false };
  var F81_TERA_MAX = 3;
  var F81_CHEST_AT = [
    { id: 'c1', x: 84, z: 56, name: '아카데미 앞 보물상자' },
    { id: 'c2', x: 30, z: 41, name: '마을 광장 보물상자' },
    { id: 'c3', x: 96, z: 82, name: '호숫가 보물상자' },
    { id: 'c4', x: 45, z: 86, name: '협곡 보물상자' }
  ];
  var F81_CHEST_REWARD = {
    c1: { coins: 300, items: [['몬스터볼', 3], ['진화의돌', 1]], txt: '몬스터볼 3 · 진화의돌 1' },
    c2: { coins: 400, items: [['슈퍼볼', 2], ['기술머신', 1]], txt: '슈퍼볼 2 · 기술머신 1' },
    c3: { coins: 350, items: [['하이퍼볼', 1], ['상처약', 2]], txt: '하이퍼볼 1 · 상처약 2' },
    c4: { coins: 500, items: [['진화의돌', 1], ['기술머신', 1]], txt: '진화의돌 1 · 기술머신 1' }
  };

  function f81vEnsure() {
    if (!PS) return;
    if (!PS.chests || typeof PS.chests !== 'object') PS.chests = {};
    if (!PS.raid || typeof PS.raid !== 'object') PS.raid = { try: 0, win: 0, shield: 0 };
    if (!PS.duel || typeof PS.duel !== 'object') PS.duel = { try: 0, win: 0 };
    if (PS.awakeN == null) PS.awakeN = 0;
  }
  function f81VioOn() { try { if (window.FUN81) FUN81.setGame('violet'); } catch (e) { } }
  function f81SpotNear(x0, z0, need) {
    for (var r = 0; r < 16; r++) {
      for (var a = 0; a < 8; a++) {
        var ang = a * Math.PI / 4 + r * 0.41;
        var x = Math.round(x0 + Math.cos(ang) * r * 1.6), z = Math.round(z0 + Math.sin(ang) * r * 1.6);
        if (x < 6 || z < 6 || x > SIZE - 7 || z > SIZE - 7) continue;
        if (W.isWater(x, z)) continue;
        if (W.hAt(x, z) < SEA + 0.2) continue;
        if (typeof blocked === 'function' && blocked(x, z)) continue;
        return { x: x + 0.5, z: z + 0.5 };
      }
    }
    return need ? null : { x: x0 + 0.5, z: z0 + 0.5 };
  }

  /* ── ④ 테라스탈 퀴즈 버스트 ── */
  function f81Tera() {
    if (!battle.teraQ) battle.teraQ = { g: 0, max: F81_TERA_MAX, burst: false };
    return battle.teraQ;
  }
  function f81TeraTick(ok) {
    if (!battle.active) return;
    var t = f81Tera();
    if (ok) {
      t.g = Math.min(t.max, t.g + 1);
      if (t.g >= t.max) {
        t.burst = true; t.g = 0;
        try { if (window.FUN81) { FUN81.flash(); FUN81.bigText('테라버스트 준비!'); } } catch (e) { }
        toast('💎 테라스탈 게이지 가득! 다음 기술은 <b>테라버스트</b> — 위력 2배 + 확정 급소!', 3400);
        try { SND.win && SND.win(); } catch (e) { }
      }
    } else {
      if (t.g > 0) toast('💎 연속 정답이 끊겨 게이지가 비었어요');
      t.g = 0;
    }
    f81BattleHudSync();
  }
  function f81MoveMul(m, mv) {
    try { return (m && m.awakeMoves && mv && m.awakeMoves[mv[0]]) || 1; } catch (e) { return 1; }
  }
  function f81BattleHudSync() {
    var g = document.getElementById('bt-tera');
    if (g) {
      var t = f81Tera();
      var bar = g.querySelector('.g > i'), lab = g.querySelector('#bt-tera-t');
      if (bar) bar.style.width = Math.round((t.burst ? 100 : t.g / t.max * 100)) + '%';
      if (lab) lab.textContent = t.burst ? '준비!' : (t.g + '/' + t.max);
      g.classList.toggle('full', !!t.burst);
    }
    var sh = document.getElementById('bt-shield');
    if (sh) {
      var e = battle.enemy;
      var on = !!(e && e.raid);
      sh.style.display = on ? 'flex' : 'none';
      if (on) {
        var pips = sh.querySelectorAll('.p');
        for (var i = 0; i < pips.length; i++) pips[i].classList.toggle('on', i < (e.shields || 0));
        var lab2 = sh.querySelector('#bt-shield-t');
        if (lab2) lab2.textContent = (e.shields > 0) ? ('연속 ' + (e.streak || 0) + '/' + F81_TERA_MAX) : '깨졌다!';
      }
    }
  }

  /* ── ⑦ 레이드 보호막 — 보호막이 남아 있을 때의 한 턴 ── */
  function f81RaidShieldTurn(mv, boosted) {
    var e = battle.enemy, m = ensureMon();
    if (!e || !m) { unlockTurn(); return; }
    battle.busy = true;
    if (boosted) {
      e.streak = (e.streak || 0) + 1;
      say('💠 보호막에 문제의 힘이 새겨진다! 연속 ' + e.streak + ' / ' + F81_TERA_MAX);
      try { SND.ok && SND.ok(); } catch (err) { }
    } else {
      e.streak = 0;
      say('💠 보호막이 문제의 힘을 튕겨냈다… 다시 연속으로!');
      try { SND.wrong && SND.wrong(); } catch (err) { }
    }
    f81BattleHudSync();
    setTimeout(function () {
      if (!battle.active || !battle.enemy) { unlockTurn(); return; }
      if ((battle.enemy.streak || 0) >= F81_TERA_MAX) {
        /* 3문제 연속 정답 — 보호막이 깨지고 동료들과 일제 총공격 */
        battle.enemy.shields = 0;
        battle.enemy.streak = 0;
        PS.raid = PS.raid || { try: 0, win: 0, shield: 0 };
        PS.raid.shield = (PS.raid.shield || 0) + 1;
        var party = Math.max(1, (PS.party || []).length);
        var dmg = Math.round(battle.enemy.maxHp * 0.16 + party * 55);
        /* 81차 — 보호막이 깨질 때 게이지가 가득 차 있었으면 그 힘을 총공격에 더한다 */
        var burstOn = !!(battle.teraQ && battle.teraQ.burst);
        if (burstOn) { battle.teraQ.burst = false; dmg = Math.round(dmg * 2); }
        battle.enemy.hp = Math.max(0, battle.enemy.hp - dmg);
        say('💥 보호막 3겹이 깨졌다! 동료 포켓몬 ' + party + '마리와 일제 총공격! (-' + dmg + ')' + (burstOn ? ' 💎 테라버스트!' : ''));
        try { if (battle.eSprite) hitFlash(battle.eSprite); } catch (e2) { }
        try { if (window.FUN81) { FUN81.flash(); FUN81.bigText('보호막 파괴!'); } } catch (e3) { }
        try { SND.win && SND.win(); } catch (e4) { }
        updateBattleHUD();
        f81BattleHudSync();
        save();
        if (battle.enemy.hp <= 0) { setTimeout(function () { winBattle(); }, 900); return; }
        setTimeout(enemyTurn, 1400);
        return;
      }
      updateBattleHUD();
      setTimeout(enemyTurn, 900);
    }, 560);
  }

  /* ── ⑦ 거대 보스(레이드) ── */
  function f81BossSpot() {
    var p = f81SpotNear(70, 52, false);
    return p;
  }
  function f81BossMesh() {
    var g = new THREE.Group();
    var ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.16, 8, 30),
      new THREE.MeshBasicMaterial({ color: 0x9C6AFF, transparent: true, opacity: 0.55 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.12; g.add(ring);
    var ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.08, 8, 26),
      new THREE.MeshBasicMaterial({ color: 0xFF8AD8, transparent: true, opacity: 0.5 }));
    ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.2; g.add(ring2);
    var sp = null;
    try { sp = E3D.monSprite('koraidon', 3.6); } catch (e) { sp = null; }
    if (sp) { sp.position.y = 0.1; g.add(sp); }
    var shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0),
      new THREE.MeshBasicMaterial({ color: 0xC8A8FF, transparent: true, opacity: 0.85 }));
    shard.position.set(0, 4.2, 0); g.add(shard);
    g.userData.spin = shard;
    return g;
  }
  function f81BuildBoss() {
    if (!G || G.fallback || !worldRoot) return false;
    if (F81_BOSS_ROOT && F81_BOSS_ROOT.parent) return true;
    var p = f81BossSpot();
    F81_BOSS_ROOT = f81BossMesh();
    F81_BOSS_ROOT.position.set(p.x, Math.max(W.hAt(p.x, p.z), SEA), p.z);
    worldRoot.add(F81_BOSS_ROOT);
    F81_BOSS = p;
    return true;
  }
  function f81BossNear(r) {
    try { f81BuildBoss(); } catch (e) { return null; }
    if (!F81_BOSS) return null;
    var d = dist(P.pos.x, P.pos.z, F81_BOSS.x, F81_BOSS.z);
    return d < (r || 3.6) ? F81_BOSS : null;
  }
  function f81BossAction() {
    var p = f81BossNear(3.4);
    if (!p) return null;
    return {
      label: '👑 거대 보스 · 테라 레이드', icon: '👑',
      run: f81BossDialog
    };
  }
  function f81BossDialog() {
    f81EnsureRaid();
    showDialog('👑 거대 포켓몬 · 테라 레이드', '거대 코라이돈이 <b>보호막 3겹</b>을 두르고 서 있어요!<br><br>' +
      '· 기술을 고르면 문제가 나와요. <b>3문제를 연속으로</b> 맞히면 보호막이 한꺼번에 깨져요.<br>' +
      '· 보호막이 깨지면 <b>동료 포켓몬과 일제 총공격</b>!<br>' +
      '· 보호막이 없을 때는 평소처럼 싸우면 돼요.<br><small>지금까지 보호막 파괴 ' + ((PS.raid || {}).shield || 0) + '회 · 레이드 승리 ' + ((PS.raid || {}).win || 0) + '회</small>', [
      { label: '⚔️ 레이드 시작!', run: function () { closeDialog(); f81StartRaid(); } },
      { label: '다음에', run: closeDialog }
    ]);
  }
  function f81EnsureRaid() { f81vEnsure(); }
  function f81StartRaid() {
    if (battle.active) { toast('이미 배틀 중이에요'); return false; }
    f81vEnsure();
    PS.raid.try = (PS.raid.try || 0) + 1;
    var lv = Math.max(18, ((PS.mon && PS.mon.lv) || 6) + 5);
    startBattle({ id: 'koraidon', lv: lv, name: '거대 코라이돈', wild: true });
    if (!battle.active || !battle.enemy) return false;
    battle.enemy.raid = true;
    battle.enemy.shields = 3;
    battle.enemy.streak = 0;
    battle.enemy.maxHp = Math.round(320 + lv * 10);
    battle.enemy.hp = battle.enemy.maxHp;
    battle.teraQ = { g: 0, max: F81_TERA_MAX, burst: false };
    try { updateBattleHUD(); } catch (e) { }
    f81BattleHudSync();
    say('👑 거대 코라이돈 — 보호막 3겹! 문제 3개를 연속으로 맞히면 깨져요');
    save();
    return true;
  }

  /* ── ⑤ 잠긴 보물상자 ── */
  function f81ChestMesh(open) {
    var g = new THREE.Group();
    var wood = new THREE.MeshToonMaterial({ color: open ? 0x8A6A46 : 0xA87B4A });
    var gold = new THREE.MeshToonMaterial({ color: open ? 0xC8A85A : 0xE8C860 });
    var dark = new THREE.MeshToonMaterial({ color: 0x5A4028 });
    var body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 0.78), wood);
    body.position.y = 0.31; body.castShadow = true; g.add(body);
    var lid = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.26, 0.82), wood);
    lid.position.set(0, 0.75, open ? -0.32 : 0);
    if (open) lid.rotation.x = -0.9;
    lid.castShadow = true; g.add(lid);
    [-1, 1].forEach(function (s) {
      var band = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.66, 0.84), gold);
      band.position.set(s * 0.42, 0.31, 0); g.add(band);
    });
    var lock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.10), gold);
    lock.position.set(0, 0.52, 0.42); g.add(lock);
    var hole = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.016, 6, 12), dark);
    hole.position.set(0, 0.58, 0.47); g.add(hole);
    if (!open) {
      /* 잠긴 표시 — 자물쇠 위에 도는 빛 고리 */
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 6, 20),
        new THREE.MeshBasicMaterial({ color: 0xFFD65A, transparent: true, opacity: 0.7 }));
      ring.position.set(0, 0.62, 0.42); g.add(ring);
      g.userData.ring = ring;
    }
    return g;
  }
  function f81BuildChests() {
    if (!G || G.fallback || !worldRoot) return false;
    if (!F81_CHEST_ROOT || !F81_CHEST_ROOT.parent) {
      F81_CHEST_ROOT = new THREE.Group(); F81_CHEST_ROOT.name = 'f81Chests';
      worldRoot.add(F81_CHEST_ROOT);
    }
    if (F81_CHESTS && F81_CHESTS.length && F81_CHESTS.every(function (c) { return c.obj && c.obj.parent; })) return true;
    F81_CHESTS = [];
    F81_CHEST_AT.forEach(function (a) {
      var p = f81SpotNear(a.x, a.z, false);
      if (!p) return;
      var opened = !!PS.chests[a.id];
      var obj = f81ChestMesh(opened);
      obj.position.set(p.x, Math.max(W.hAt(p.x, p.z), SEA), p.z);
      obj.rotation.y = Math.random() * Math.PI * 2;
      F81_CHEST_ROOT.add(obj);
      F81_CHESTS.push({ id: a.id, name: a.name, x: p.x, z: p.z, obj: obj, opened: opened });
    });
    return true;
  }
  function f81ChestNear(r) {
    try { f81vEnsure(); f81BuildChests(); } catch (e) { return null; }
    var best = null, bd = r || 2.8;
    (F81_CHESTS || []).forEach(function (c) {
      var d = dist(P.pos.x, P.pos.z, c.x, c.z);
      if (d < bd) { bd = d; best = c; }
    });
    return best;
  }
  function f81ChestAction() {
    var c = f81ChestNear(2.6);
    if (!c) return null;
    return {
      label: (c.opened ? '🧰 연 보물상자 살펴보기' : '🔐 잠긴 보물상자 열기'),
      icon: '📦',
      run: function () { f81OpenChest(c); }
    };
  }
  function f81OpenChest(c) {
    if (!c) return;
    f81vEnsure();
    if (c.opened) {
      showDialog('📦 ' + c.name, '이미 연 상자예요. 안은 비어 있어요.<br><small>열린 상자 ' + Object.keys(PS.chests).length + ' / ' + F81_CHEST_AT.length + '</small>', [{ label: '닫기', run: closeDialog }]);
      return;
    }
    showDialog('🔐 ' + c.name, '상자 앞면에 <b>암호 문양</b>이 새겨져 있어요.<br>문양을 읽는 <b>문제</b>를 맞히면 열려요!' +
      '<br><small>열면 희귀 몬스터볼·진화의 돌·기술머신이 나와요</small>', [
      { label: '🔍 암호 풀기 (문제)', run: function () {
        closeDialog();
        askCraftQuiz(function (ok) {
          if (!ok) { toast('암호가 맞지 않아 상자가 잠겨 있어요 — 다시 도전!'); return; }
          var rw = F81_CHEST_REWARD[c.id] || { coins: 300, items: [['몬스터볼', 1]], txt: '몬스터볼 1' };
          PS.chests[c.id] = 1;
          PS.coins = (PS.coins || 0) + (rw.coins || 0);
          rw.items.forEach(function (it) { PS.bag[it[0]] = (PS.bag[it[0]] || 0) + it[1]; });
          c.opened = true;
          try {
            if (c.obj && c.obj.parent) {
              var no = f81ChestMesh(true);
              no.position.copy(c.obj.position); no.rotation.copy(c.obj.rotation);
              F81_CHEST_ROOT.remove(c.obj); F81_CHEST_ROOT.add(no); c.obj = no;
            }
          } catch (e) { }
          try { if (window.FUN81) { FUN81.flash(); FUN81.bigText('보물 발견!'); } } catch (e) { }
          try { SND.win && SND.win(); } catch (e) { }
          save(); updateHUD();
          showDialog('📦 짜잔! 보물이 나왔어요', '<b>' + rw.txt + '</b> · 🪙' + (rw.coins || 0) + '코인' +
            '<br><br><small>연 보물상자 ' + Object.keys(PS.chests).length + ' / ' + F81_CHEST_AT.length + ' — 나머지 상자도 찾아보세요!</small>', [
            { label: '고마워!', run: closeDialog }
          ]);
        }, '암호 보물상자');
      } },
      { label: '다음에', run: closeDialog }
    ]);
  }

  /* ── ⑤ 트레이너 퀴즈 배틀 챌린지 (3판 2선승) ── */
  function f81StartDuel(n) {
    if (!n) return;
    f81vEnsure();
    PS.duel.try = (PS.duel.try || 0) + 1;
    var me = 0, foe = 0, round = 0;
    var draw = function () {
      var acts = [
        { label: (round === 0 ? '🧠 문제 1번째 — 시작!' : '🧠 다음 문제'), run: function () {
          closeDialog();
          round++;
          var ls = S.state && S.state.lastSubject;
          var sid = (ls && (REAL_SUBJECT.test(ls) || (S.isGroup && S.isGroup(ls)))) ? ls : 'sci';
          var qopt = { tiers: (S.playTiers && S.playTiers()) || [quizTier()], tier: (S.tier && S.tier() != null) ? S.tier() : quizTier(), hard: S.diff() === 'hard', gameId: 'violet' };
          var go = function (q) {
            if (!q || !window.QUIZ || !QUIZ.ask) { toast('지금은 문제를 낼 수 없어요'); return; }
            QUIZ.ask(q, function (ok) {
              if (ok) { me++; toast('⭕ 정답! ' + me + ' : ' + foe); }
              else { foe++; toast('❌ 아쉬워요… ' + me + ' : ' + foe); }
              if (me >= 2 || foe >= 2) { f81DuelResult(n, me, foe); return; }
              setTimeout(draw, 350);
            }, '🧠 퀴즈 배틀 · ' + n.name + ' (' + round + '판)');
          };
          if (window.QUIZ && QUIZ.readyFor && QUIZ.nextAsync && !QUIZ.readyFor(sid)) {
            toast('📚 문제 은행 불러오는 중…');
            QUIZ.nextAsync(sid, qopt).then(go).catch(function () { toast('문제를 불러오지 못했어요'); });
            return;
          }
          go(window.QUIZ && QUIZ.next ? QUIZ.next(sid, qopt) : null);
        } },
        { label: '그만두기', run: closeDialog }
      ];
      showDialog('🧠 ' + n.name + '와 퀴즈 배틀', '규칙은 <b>3판 2선승</b>!' + (round ? '<br>지금 <b>' + me + ' : ' + foe + '</b>' : '') +
        '<br><small>이기면 코인과 아이템, 지더라도 경험치를 받아요.</small>', acts);
    };
    draw();
  }
  function f81DuelResult(n, me, foe) {
    f81vEnsure();
    var win = me > foe;
    if (win) {
      PS.duel.win = (PS.duel.win || 0) + 1;
      PS.coins = (PS.coins || 0) + 400;
      PS.bag['상처약'] = (PS.bag['상처약'] || 0) + 1;
      PS.bag['몬스터볼'] = (PS.bag['몬스터볼'] || 0) + 2;
      gainExp(40);
      try { if (window.FUN81) { FUN81.flash(); FUN81.bigText('퀴즈 배틀 승리!'); } } catch (e) { }
      try { SND.win && SND.win(); } catch (e) { }
    } else {
      gainExp(15);
    }
    save(); updateHUD();
    showDialog('🧠 퀴즈 배틀 결과', '<b>' + me + ' : ' + foe + ' — ' + (win ? '승리! 🎉' : '아쉬운 패배') + '</b><br>' +
      (win ? '🪙400코인 · 몬스터볼 2 · 상처약 1 · 경험치 40' : '경험치 15 — 다음에 다시 도전!') +
      '<br><small>지금까지 퀴즈 배틀 ' + ((PS.duel || {}).win || 0) + '승 / ' + ((PS.duel || {}).try || 0) + '도전</small>', [
      { label: '닫기', run: closeDialog }
    ]);
  }

  /* ── ⑥ 진화·기술 각성 ── */
  function f81ApplyAwake(m, ok) {
    f81vEnsure();
    if (!m || !ok) return false;
    m.awake = (m.awake || 0) + 1;
    m.maxHp = (m.maxHp || 20) + 12;
    m.hp = Math.min(m.maxHp, (m.hp || 0) + 12);
    PS.awakeN = (PS.awakeN || 0) + 1;
    try { if (window.FUN81) { FUN81.flash(); FUN81.bigText('각성 보너스!'); } } catch (e) { }
    toast('🌟 각성 퀴즈 정답! ' + m.name + ' — 최대 HP +12 · 각성 ' + m.awake + '단계', 3200);
    save();
    return true;
  }
  function f81MoveAwaken(m, got) {
    if (!m || !got || !got.length) return;
    if (!window.QUIZ || !QUIZ.ask) return;
    var ls = S.state && S.state.lastSubject;
    var sid = (ls && (REAL_SUBJECT.test(ls) || (S.isGroup && S.isGroup(ls)))) ? ls : 'sci';
    var qopt = { tiers: (S.playTiers && S.playTiers()) || [quizTier()], tier: (S.tier && S.tier() != null) ? S.tier() : quizTier(), hard: S.diff() === 'hard', gameId: 'violet' };
    var name = got[0];
    var go = function (q) {
      if (!q || !QUIZ.ask) return;
      QUIZ.ask(q, function (ok) {
        if (!ok) { toast('✨ 각성 퀴즈 아쉬워요 — 기술은 그대로 배웠어요'); return; }
        m.awakeMoves = m.awakeMoves || {};
        got.forEach(function (nm) { if (nm) m.awakeMoves[nm] = 1.15; });
        f81vEnsure();
        PS.awakeN = (PS.awakeN || 0) + 1;
        try { if (window.FUN81) { FUN81.flash(); FUN81.bigText('기술 각성!'); } } catch (e) { }
        toast('✨ 기술 각성! ' + name + ' 위력 +15% — 앞으로 더 강해요', 3200);
        save(); updateHUD();
      }, '✨ 기술 각성 · ' + name);
    };
    if (window.QUIZ.readyFor && QUIZ.nextAsync && !QUIZ.readyFor(sid)) {
      QUIZ.nextAsync(sid, qopt).then(go).catch(function () { });
      return;
    }
    go(window.QUIZ.next ? QUIZ.next(sid, qopt) : null);
  }

  /* ── 필드 상호작용 묶음 ── */
  function f81FieldAction() {
    try {
      var ch = f81ChestAction();
      if (ch) return ch;
      var b = f81BossAction();
      if (b) return b;
    } catch (e) { console.warn('f81 field', e); }
    return null;
  }

  /* ── ⑧⑨ 바이올렛이 주는 보상 ── */
  function f81VioHandler(kind, x) {
    f81vEnsure();
    if (!PS) return false;
    try {
      if (kind === 'line') {
        PS.coins = (PS.coins || 0) + 300;
        PS.bag['몬스터볼'] = (PS.bag['몬스터볼'] || 0) + 2;
        toast('🎯 빙고 한 줄 보상 — 🪙300 · 몬스터볼 2개!', 3200);
      } else if (kind === 'board') {
        PS.coins = (PS.coins || 0) + 1200;
        PS.bag['진화의돌'] = (PS.bag['진화의돌'] || 0) + 1;
        PS.bag['하이퍼볼'] = (PS.bag['하이퍼볼'] || 0) + 1;
        if (PS.mon) gainExp(60);
        toast('🏆 빙고판 완성 보상 — 🪙1,200 · 진화의돌 1 · 하이퍼볼 1!', 3600);
      } else if (kind === 'title') {
        PS.coins = (PS.coins || 0) + 300;
        if (PS.mon) gainExp(30);
        toast('🏅 칭호 「' + ((x && x.name) || '칭호') + '」 보상 — 🪙300', 3000);
      } else if (kind === 'trophy') {
        PS.bag['황금 트로피'] = (PS.bag['황금 트로피'] || 0) + 1;
        PS.coins = (PS.coins || 0) + 600;
        toast('🏆 황금 ' + (x && x.sub ? ({ kor: '국어', math: '수학', soc: '사회', sci: '과학', eng: '영어' }[x.sub] || '') : '') + ' 트로피 획득! (포코피아 집에 놓을 수 있어요)', 3600);
      } else if (kind === 'wrong') {
        PS.coins = (PS.coins || 0) + 150;
        if (PS.mon) gainExp(12);
        toast('📝 오답 복수전 성공 — 🪙150', 2600);
      } else return false;
      save(); updateHUD();
      return true;
    } catch (e) { console.warn('f81 violet reward', e); return false; }
  }
  try { if (window.FUN81) FUN81.handler('violet', f81VioHandler); } catch (e) { }

  /* 검증용 — 81차 바이올렛 요소 */
  try {
    window.FUN81VIO = {
      field: function () {
        try { f81vEnsure(); f81BuildChests(); f81BuildBoss(); } catch (e) { return String(e); }
        return {
          chests: (F81_CHESTS || []).map(function (c) { return { id: c.id, x: +c.x.toFixed(1), z: +c.z.toFixed(1), opened: !!c.opened }; }),
          boss: F81_BOSS ? { x: +F81_BOSS.x.toFixed(1), z: +F81_BOSS.z.toFixed(1) } : null,
          opened: Object.keys(PS.chests || {}).length
        };
      },
      gotoChest: function (id) {
        try { f81BuildChests(); } catch (e) { return String(e); }
        var c = (F81_CHESTS || []).filter(function (x) { return !id || x.id === id; })[0];
        if (!c) return null;
        P.pos.x = c.x; P.pos.z = c.z + 1.5; P.y = Math.max(W.hAt(P.pos.x, P.pos.z), SEA);
        if (playerObj) playerObj.position.set(P.pos.x, P.y, P.pos.z);
        return { id: c.id, x: c.x, z: c.z };
      },
      gotoBoss: function () {
        try { f81BuildBoss(); } catch (e) { return String(e); }
        if (!F81_BOSS) return null;
        P.pos.x = F81_BOSS.x; P.pos.z = F81_BOSS.z + 2.2; P.y = Math.max(W.hAt(P.pos.x, P.pos.z), SEA);
        if (playerObj) playerObj.position.set(P.pos.x, P.y, P.pos.z);
        return { x: F81_BOSS.x, z: F81_BOSS.z };
      },
      openChest: function (id) { var c = f81ChestNear(99); if (id) c = (F81_CHESTS || []).filter(function (x) { return x.id === id; })[0] || c; if (!c) return false; f81OpenChest(c); return true; },
      chestReward: function (id) { var c = (F81_CHESTS || []).filter(function (x) { return x.id === (id || 'c1'); })[0]; if (c) { PS.chests[c.id] = 1; var rw = F81_CHEST_REWARD[c.id]; rw.items.forEach(function (it) { PS.bag[it[0]] = (PS.bag[it[0]] || 0) + it[1]; }); PS.coins += rw.coins; save(); } return !!c; },
      bossDialog: function () { f81BossDialog(); return true; },
      raid: function () { return f81StartRaid(); },
      raidState: function () { return { active: battle.active, raid: !!(battle.enemy && battle.enemy.raid), shields: battle.enemy && battle.enemy.shields, streak: battle.enemy && battle.enemy.streak, hp: battle.enemy && battle.enemy.hp, maxHp: battle.enemy && battle.enemy.maxHp, tera: battle.teraQ ? Object.assign({}, battle.teraQ) : null }; },
      teraTick: function (ok) { f81TeraTick(!!ok); return battle.teraQ ? Object.assign({}, battle.teraQ) : null; },
      duel: function (name) {
        var n = npcObjs.filter(function (x) { return x.n && x.n.name === (name || '트레이너 강우'); })[0] || npcObjs.filter(function (x) { return x.n && x.n.battle; })[0];
        if (!n) return null;
        f81StartDuel(n.n); return n.n.name;
      },
      awake: function () { return { n: PS.awakeN || 0, mon: PS.mon ? { name: PS.mon.name, awake: PS.mon.awake || 0, moves: PS.mon.awakeMoves || {} } : null }; },
      awakeBonus: function () { return f81ApplyAwake(PS.mon, true); },
      moveAwaken: function (names) { f81MoveAwaken(PS.mon, names || ['몸통박치기']); return true; },
      panel: function () { openView('learn'); return curView; }
    };
  } catch (e) { }

  /* ══════════ 5단계 — 바이올렛: 서브 이야기 12편 · 배틀 난이도/경험치 세분화 · 테라스탈 실습 해금 · 반복 탈피 ══════════ */
  function v3KstDay() { try { return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); } catch (e) { return '1970-01-01'; } }
  function v3KstWeek() {
    try {
      var t = new Date(Date.now() + 9 * 3600 * 1000);
      var d = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()));
      var w = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() - w + 1);
      return d.toISOString().slice(0, 10);
    } catch (e) { return '1970-01-05'; }
  }
  function v3SeedNum(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function v3Ensure5() {
    if (!PS) return;
    if (!PS.subStory || typeof PS.subStory !== 'object') PS.subStory = {};
    if (!Array.isArray(PS.subTitles)) PS.subTitles = [];
    if (!PS.dailyRaid || typeof PS.dailyRaid !== 'object') PS.dailyRaid = {};
    if (!PS.tower || typeof PS.tower !== 'object') PS.tower = { floor: 1, best: 0 };
    if (!PS.weekTeam || typeof PS.weekTeam !== 'object') PS.weekTeam = {};
    if (!PS.teraTrain || typeof PS.teraTrain !== 'object') PS.teraTrain = { quiz: 0, battle: 0 };
    if (PS.teraUnlock == null) PS.teraUnlock = ((PS.badges || 0) >= 1 || (PS.chapter || 1) >= 2) ? 1 : 0;
  }

  /* ── 서브 이야기 12편 (각 2~3단계 · 단계마다 학습 문제 연속 정답 + 고유 보상) ── */
  /* ── 바이올렛 서브 이야기 12편 (v90 — 팔데아 전용 · 각 2~3단계 · 단계마다 학습 문제 연속 정답 + 바이올렛 고유 보상) ──
     · 아카데미 · 라이벌 네모 · 체육관 · 스타단 · 주인 포켓몬 · 테라스탈 · 에리어 제로
     · 보상은 바이올렛에서 실제로 쓰는 코인 · 경험치 · 칭호 · 볼(몬스터볼·슈퍼볼·하이퍼볼) · 상처약
     · 진행 키(vs1~vs12)는 그대로라 기존 저장본의 진행 단계가 이어진다 */
  const V3_SUBS = [
    { id: 'vs1', icon: '🎓', who: '교장 클라벨', title: '오렌지 아카데미 입학 첫걸음', sid: 'kor', desc: '교장 클라벨과 함께 오렌지 아카데미 첫 등교를 시작해요.',
      st: [
        { name: '첫 등교 · 교복과 시간표', desc: '아카데미 안내문의 낱말과 맞춤법을 맞혀요.', n: 2, coins: 400, exp: 30, gift: { label: '🔴 몬스터볼 ×3 (가방)', bag: '몬스터볼', bagN: 3 } },
        { name: '도서관 과제', desc: '국어 수업 과제 문장을 풀어요.', n: 2, coins: 500, exp: 40, gift: { label: '🩹 상처약 ×2 (가방)', bag: '상처약', bagN: 2 } },
        { name: '입학 첫 시험', desc: '아카데미 첫 시험 문제를 연속으로 통과해요.', n: 3, coins: 800, exp: 60, gift: { label: '칭호 「아카데미 신입생」 · 🔵 슈퍼볼 ×2 (가방)', title: '아카데미 신입생', bag: '슈퍼볼', bagN: 2 } }
      ] },
    { id: 'vs2', icon: '🤜', who: '라이벌 네모', title: '라이벌 네모의 뜨거운 승부', sid: 'math', desc: '배틀을 사랑하는 라이벌 네모와 수학 실력으로 세 번 승부해요.',
      st: [
        { name: '첫 승부 · 기초 다지기', desc: '수와 계산으로 네모의 첫 문제를 풀어요.', n: 2, coins: 450, exp: 32, gift: { label: '🔴 몬스터볼 ×3 (가방)', bag: '몬스터볼', bagN: 3 } },
        { name: '두 번째 승부 · 전략 읽기', desc: '규칙과 확률을 찾아 네모의 수를 읽어요.', n: 2, coins: 550, exp: 42, gift: { label: '🩹 상처약 ×2 (가방)', bag: '상처약', bagN: 2 } },
        { name: '리벤지 매치', desc: '마지막 승부를 연속 정답으로 가져가요.', n: 3, coins: 850, exp: 65, gift: { label: '칭호 「라이벌의 벽」 · 🔵 슈퍼볼 ×2 (가방)', title: '라이벌의 벽', bag: '슈퍼볼', bagN: 2 } }
      ] },
    { id: 'vs3', icon: '🌿', who: '풀 체육관 관장 단풍', title: '체육관 도전 · 리프 배지', sid: 'sci', desc: '풀 체육관 관장 단풍의 관문을 통과하고 리프 배지를 노려요.',
      st: [
        { name: '관문 · 단풍의 퀴즈', desc: '식물과 자연에 대한 과학 문제를 풀어요.', n: 2, coins: 450, exp: 34, gift: { label: '🔴 몬스터볼 ×4 (가방)', bag: '몬스터볼', bagN: 4 } },
        { name: '풀 타입 상성 연구', desc: '식물의 구조와 성장 원리를 맞혀요.', n: 2, coins: 580, exp: 44, gift: { label: '🩹 상처약 ×3 (가방)', bag: '상처약', bagN: 3 } },
        { name: '리프 배지 쟁취', desc: '마지막 관문 문제를 연속으로 맞혀요.', n: 3, coins: 900, exp: 70, gift: { label: '칭호 「체육관 도전자」 · 🔵 슈퍼볼 ×3 (가방)', title: '체육관 도전자', bag: '슈퍼볼', bagN: 3 } }
      ] },
    { id: 'vs4', icon: '💎', who: '테라스탈 교관', title: '테라스탈 결정의 비밀', sid: 'sci', desc: '아카데미 테라스탈 실습과 팔데아의 결정 에너지를 파헤쳐요.',
      st: [
        { name: '결정 에너지 관찰', desc: '빛과 결정에 관한 과학 문제를 풀어요.', n: 2, coins: 450, exp: 34, gift: { label: '🔴 몬스터볼 ×4 (가방)', bag: '몬스터볼', bagN: 4 } },
        { name: '테라스탈 실전', desc: '타입과 상성에 대한 문제를 맞혀요.', n: 2, coins: 600, exp: 46, gift: { label: '🩹 상처약 ×2 (가방)', bag: '상처약', bagN: 2 } },
        { name: '무지개빛 결정화', desc: '마지막 문제를 연속으로 맞혀요.', n: 3, coins: 950, exp: 74, gift: { label: '칭호 「테라스탈 마스터」 · 🟡 하이퍼볼 ×1 (가방)', title: '테라스탈 마스터', bag: '하이퍼볼', bagN: 1 } }
      ] },
    { id: 'vs5', icon: '⭐', who: '스타단과의 전투', title: '스타단 기지 해방 작전', sid: 'soc', desc: '불꽃·독·격투 부대가 차지한 기지를 하나씩 되찾아요.',
      st: [
        { name: '불꽃 부대 기지', desc: '멜라의 불꽃 부대에 맞서 사회 문제를 풀어요.', n: 2, coins: 450, exp: 34, gift: { label: '🔴 몬스터볼 ×4 (가방)', bag: '몬스터볼', bagN: 4 } },
        { name: '독 부대 기지', desc: '아티쿠스의 독 부대 기지를 살펴요.', n: 2, coins: 600, exp: 46, gift: { label: '🩹 상처약 ×2 (가방)', bag: '상처약', bagN: 2 } },
        { name: '격투 부대 최후의 기지', desc: '에리의 격투 부대와 마지막 문제를 풀어요.', n: 3, coins: 950, exp: 74, gift: { label: '칭호 「스타단 해방자」 · 🔵 슈퍼볼 ×3 (가방)', title: '스타단 해방자', bag: '슈퍼볼', bagN: 3 } }
      ] },
    { id: 'vs6', icon: '🔮', who: '주인 포켓몬', title: '주인 포켓몬의 옛 이야기', sid: 'kor', desc: '상자에 봉인된 주인 포켓몬의 전설을 따라가요.',
      st: [
        { name: '봉인된 상자의 전설', desc: '옛이야기 속 낱말과 뜻을 맞혀요.', n: 2, coins: 460, exp: 35, gift: { label: '🔴 몬스터볼 ×4 (가방)', bag: '몬스터볼', bagN: 4 } },
        { name: '주인 포켓몬의 경고', desc: '전설 문장의 앞뒤를 이어 읽어요.', n: 2, coins: 620, exp: 48, gift: { label: '🩹 상처약 ×3 (가방)', bag: '상처약', bagN: 3 } },
        { name: '네 주인 포켓몬의 시험', desc: '마지막 문제를 연속으로 맞혀요.', n: 3, coins: 1000, exp: 80, gift: { label: '칭호 「전설의 해결사」 · 🟡 하이퍼볼 ×2 (가방)', title: '전설의 해결사', bag: '하이퍼볼', bagN: 2 } }
      ] },
    { id: 'vs7', icon: '🏅', who: '체육관 관장 연합', title: '체육관 관장 퀴즈 릴레이', sid: 'math', desc: '콜사·그루샤·하이다이 관장과 수학으로 겨뤄요.',
      st: [
        { name: '바위 관장 콜사', desc: '바위 체육관의 수학 문제를 풀어요.', n: 2, coins: 460, exp: 36, gift: { label: '🔴 몬스터볼 ×4 (가방)', bag: '몬스터볼', bagN: 4 } },
        { name: '얼음 관장 그루샤', desc: '얼음과 온도에 관한 계산을 해요.', n: 2, coins: 620, exp: 48, gift: { label: '🩹 상처약 ×3 (가방)', bag: '상처약', bagN: 3 } },
        { name: '물 관장 하이다이', desc: '물 체육관 마지막 문제를 연속으로 맞혀요.', n: 3, coins: 1000, exp: 80, gift: { label: '칭호 「체육관 정복자」 · 🔵 슈퍼볼 ×4 (가방)', title: '체육관 정복자', bag: '슈퍼볼', bagN: 4 } }
      ] },
    { id: 'vs8', icon: '🃏', who: '스타단 두목들', title: '스타단 두목들의 진짜 사연', sid: 'eng', desc: '멜라·아티쿠스·에리·오르테가·지아코의 사연을 영어로 풀어요.',
      st: [
        { name: '두목들의 첫 만남', desc: '영어 낱말의 뜻을 맞혀요.', n: 2, coins: 460, exp: 36, gift: { label: '🔴 몬스터볼 ×4 (가방)', bag: '몬스터볼', bagN: 4 } },
        { name: '숨겨진 진심', desc: '영어 문장의 빈칸을 채워요.', n: 2, coins: 640, exp: 50, gift: { label: '🩹 상처약 ×3 (가방)', bag: '상처약', bagN: 3 } },
        { name: '드래곤 두목 지아코', desc: '마지막 영어 문제를 연속으로 맞혀요.', n: 3, coins: 1000, exp: 82, gift: { label: '칭호 「스타단의 친구」 · 🟡 하이퍼볼 ×1 (가방)', title: '스타단의 친구', bag: '하이퍼볼', bagN: 1 } }
      ] },
    { id: 'vs9', icon: '👑', who: '상급 체육관 관장들', title: '상급 체육관 4연전', sid: 'soc', desc: '라임·립·청목·모야모 관장의 상급 관문에 도전해요.',
      st: [
        { name: '고스트 관장 라임', desc: '사회 과목 문제로 첫 관문을 풀어요.', n: 2, coins: 480, exp: 38, gift: { label: '🔴 몬스터볼 ×5 (가방)', bag: '몬스터볼', bagN: 5 } },
        { name: '에스퍼 관장 립', desc: '지역과 문화에 관한 문제를 맞혀요.', n: 2, coins: 660, exp: 52, gift: { label: '🩹 상처약 ×3 (가방)', bag: '상처약', bagN: 3 } },
        { name: '노말·전기 관장 청목과 모야모', desc: '마지막 관문을 연속으로 맞혀요.', n: 3, coins: 1100, exp: 86, gift: { label: '칭호 「배지 수집가」 · 🟡 하이퍼볼 ×2 (가방)', title: '배지 수집가', bag: '하이퍼볼', bagN: 2 } }
      ] },
    { id: 'vs10', icon: '🔐', who: '아카데미 연구반', title: '잠긴 보물상자와 기술 각성', sid: 'eng', desc: '보물상자 암호와 기술 각성 퀴즈를 영어로 풀어요.',
      st: [
        { name: '보물상자 암호 읽기', desc: '영어 암호 문장을 해독해요.', n: 2, coins: 480, exp: 38, gift: { label: '🔴 몬스터볼 ×5 (가방)', bag: '몬스터볼', bagN: 5 } },
        { name: '기술 각성 퀴즈', desc: '영어 단어의 뜻을 맞혀요.', n: 2, coins: 680, exp: 54, gift: { label: '🩹 상처약 ×4 (가방)', bag: '상처약', bagN: 4 } },
        { name: '보물상자 최종 암호', desc: '마지막 암호 문제를 연속으로 맞혀요.', n: 3, coins: 1100, exp: 88, gift: { label: '칭호 「보물상자 해독가」 · 🟡 하이퍼볼 ×2 (가방)', title: '보물상자 해독가', bag: '하이퍼볼', bagN: 2 } }
      ] },
    { id: 'vs11', icon: '🗼', who: '배틀 타워 도전자', title: '별빛 챌린지 · 배틀 타워 등반', sid: 'math', desc: '연승 배틀 타워와 별빛 챌린지를 향한 수학 승부예요.',
      st: [
        { name: '탑 1~3층 계산 문제', desc: '수와 연산 문제를 풀어요.', n: 2, coins: 480, exp: 38, gift: { label: '🔴 몬스터볼 ×5 (가방)', bag: '몬스터볼', bagN: 5 } },
        { name: '탑 4~6층 함정', desc: '규칙 찾기 문제를 맞혀요.', n: 2, coins: 700, exp: 56, gift: { label: '🩹 상처약 ×4 (가방)', bag: '상처약', bagN: 4 } },
        { name: '별빛 챌린지 관문', desc: '마지막 문제를 연속으로 맞혀요.', n: 3, coins: 1200, exp: 90, gift: { label: '칭호 「별빛 도전자」 · 🟡 하이퍼볼 ×2 (가방)', title: '별빛 도전자', bag: '하이퍼볼', bagN: 2 } }
      ] },
    { id: 'vs12', icon: '🌌', who: '에리어 제로 탐험대', title: '에리어 제로 최심부 결전', sid: 'sci', desc: '팔데아의 최심부 에리어 제로에서 마지막 문제를 풀어요.',
      st: [
        { name: '에리어 제로 진입', desc: '깊은 땅속과 에너지의 과학 문제를 풀어요.', n: 2, coins: 500, exp: 40, gift: { label: '🔴 몬스터볼 ×6 (가방)', bag: '몬스터볼', bagN: 6 } },
        { name: '패러독스 포켓몬 관찰', desc: '생태와 진화에 관한 문제를 맞혀요.', n: 2, coins: 750, exp: 58, gift: { label: '🩹 상처약 ×4 (가방)', bag: '상처약', bagN: 4 } },
        { name: '최심부의 전설', desc: '마지막 문제를 연속으로 풀고 팔데아의 진실에 닿아요.', n: 3, coins: 1400, exp: 100, gift: { label: '칭호 「에리어 제로의 영웅」 · 🟡 하이퍼볼 ×3 (가방)', title: '에리어 제로의 영웅', bag: '하이퍼볼', bagN: 3 } }
      ] }
  ];
  function v3SubProg(id) { v3Ensure5(); return Math.max(0, Math.min(V3_SUBS.find(function (x) { return x.id === id; }).st.length, (PS.subStory[id] | 0))); }
  function v3GiveGift(g) {
    if (!g) return '';
    try {
      if (g.bag) PS.bag[g.bag] = (PS.bag[g.bag] || 0) + (g.bagN || 1);
      if (g.title && PS.subTitles.indexOf(g.title) < 0) PS.subTitles.push(g.title);
      if (g.poko && window.POKO && POKO.grant) POKO.grant(0, [{ name: g.poko, icon: g.pokoIcon || '🎁', n: 1 }]);
    } catch (e) { }
    return g.label || '';
  }
  function v3SubNext(id) {
    const S0 = V3_SUBS.find(function (x) { return x.id === id; });
    if (!S0) return;
    const done = v3SubProg(id);
    if (done >= S0.st.length) { toast('🎉 「' + S0.title + '」 이미 모두 마쳤어요!'); return; }
    v3SubStageGo(id, done, function () { try { openV3Sub(); } catch (e) { } });
  }
  function v3SubStageGo(id, idx, after) {
    const S0 = V3_SUBS.find(function (x) { return x.id === id; });
    const st = S0 && S0.st[idx]; if (!st) return;
    closeSubModal();
    v3GateQuiz(S0.sid, st.n, S0.icon + ' ' + S0.title + ' · ' + st.name, function () {
      v3Ensure5();
      const before = v3SubProg(id);
      if (before <= idx) PS.subStory[id] = idx + 1;
      PS.coins = (PS.coins || 0) + st.coins;
      gainExp(st.exp);
      const got = v3GiveGift(st.gift);
      const allDone = (PS.subStory[id] | 0) >= S0.st.length;
      save(); updateHUD();
      showDialog(S0.icon + ' ' + S0.title + ' — ' + st.name + ' 완료!', '학습 문제 ' + st.n + '개를 연속으로 맞혔어요!<br><b>+' + st.coins + ' 코인 · 경험치 +' + st.exp + '</b>' +
        (got ? '<br>🎁 ' + got : '') + (allDone ? '<br><br>🏆 「' + S0.title + '」 완주! 칭호와 기념품을 받았어요.' : ''),
        [{ label: '좋아!', run: function () { closeDialog(); try { if (after) after(); else updateHUD(); } catch (e) { } } }]);
    }, function () { toast('❌ 아쉬워요! 서브 이야기도 문제 ' + st.n + '개를 연속으로 맞혀야 열려요 — 다시 도전!'); });
  }

  /* ── 아카데미 테라스탈 실습 미션 (학습 문제 → 실습 배틀 → 해금) ── */
  function v3TeraMissionStart() {
    v3Ensure5();
    if (PS.teraUnlock) { toast('💎 테라스탈은 이미 해금됐어요 — 배틀에서 💎 테라스탈 버튼을 누르세요'); return; }
    if (!PS.teraTrain.quiz) {
      closeSubModal();
      v3GateQuiz('sci', 2, '🎓 아카데미 테라스탈 실습', function () {
        PS.teraTrain.quiz = 1; save(); updateHUD();
        toast('✅ 실습 1단계 통과! 이제 실습 배틀을 이겨요');
        try { openV3Sub(); } catch (e) { }
      }, function () { toast('❌ 아쉬워요! 테라스탈 실습은 문제 2개를 연속으로 맞혀야 해요 — 다시 도전!'); });
      return;
    }
    closeSubModal();
    PS.teraTrain.battle = 1; save(); updateHUD();
    startBattle({ id: 'pikachu', lv: 6, name: '테라스탈 실습 파트너 피카츄', kind: 'trainer',
      trainer: { name: '테라스탈 교관', onWin: function () {
        PS.teraUnlock = 1; PS.teraTrain.battle = 1; save(); updateHUD();
        toast('💎 테라스탈 해금! 이제 배틀에서 💎 테라스탈을 쓸 수 있어요');
        try { window.VIB && VIB.play('violet', 'bigwin'); } catch (eV) { }
      } } });
  }

  /* ── 배틀 난이도 세분화 · 레벨 차 경험치 배수 ── */
  function v3ExpMul(myLv, eLv) {
    const d = (eLv || 1) - (myLv || 1);
    if (d > 0) return Math.round(Math.min(2.0, 1.3 + 0.1 * (d - 1)) * 100) / 100;      /* 강한 상대 1.3 ~ 2.0배 */
    if (d === 0) return 1;
    return Math.round(Math.max(0.4, 0.7 - 0.05 * (-d - 1)) * 100) / 100;                 /* 약한 상대 0.7 ~ 0.4배 */
  }
  const V3_BATTLE_DIFF = {
    wild: { hp: 1.0, atk: 1.0, tera: false, label: '야생' },
    trainer: { hp: 1.05, atk: 1.0, tera: false, label: '일반 트레이너' },
    gym: { hp: 1.18, atk: 1.08, tera: true, label: '체육관 관장' },
    star: { hp: 1.16, atk: 1.06, tera: true, label: '스타단 두목' },
    raid: { hp: 1.3, atk: 1.15, tera: true, label: '특급 레이드' },
    zero: { hp: 1.25, atk: 1.12, tera: true, label: '에리어 제로' }
  };
  function v3ApplyBattleCfg(cfg) {
    if (!battle.active || !battle.enemy) return;
    const e = battle.enemy, m = PS.mon || {};
    v3Ensure5();
    const kind = cfg.kind || (cfg.wild ? 'wild' : 'trainer');
    const D = V3_BATTLE_DIFF[kind] || V3_BATTLE_DIFF.trainer;
    const lvGap = (e.lv || 1) - (m.lv || 1);
    /* 타입 상성 — 상대 타입이 내 포켓몬 타입에 유리하면 조금 더 단단하게 */
    let hpMul = D.hp, atkMul = D.atk;
    try {
      const myT = (PBY(m.id) || {}).type || ['노말'];
      const eT = e.type || ['노말'];
      if (eT[0] && myT[0] && eT[0] === myT[0]) hpMul *= 1.04;
    } catch (eTp) { }
    if (lvGap > 0) { hpMul *= (1 + Math.min(0.35, lvGap * 0.025)); atkMul *= (1 + Math.min(0.30, lvGap * 0.02)); }
    else if (lvGap < 0) { hpMul *= Math.max(0.8, 1 + lvGap * 0.008); atkMul *= Math.max(0.82, 1 + lvGap * 0.01); }
    /* 테라스탈 사용 여부 — 관장·두목·레이드는 체력 65% 이하에서 한 번 테라스탈 */
    const useTera = !!D.tera && !cfg.wild && (cfg.tera !== false);
    e.diffTag = D.label + (useTera ? ' · 테라스탈' : '') + (lvGap >= 3 ? ' · 강적' : (lvGap <= -3 ? ' · 약적' : ''));
    e.maxHp = Math.max(1, Math.round(e.maxHp * hpMul)); e.hp = e.maxHp;
    e.atkMul = atkMul;
    e.teraAI = useTera; e.teraUsed = false;
    battle.diff = { kind: kind, label: D.label, lvGap: lvGap, hpMul: hpMul, atkMul: atkMul, tera: useTera, expMul: v3ExpMul(m.lv, e.lv) };
  }

  /* ── 반복 탈피: 일일 특급 레이드 · 연승 배틀 타워 · 주간 팀 조합 미션 ── */
  const V3_DAILY_RAIDS = [
    { mon: 'charizard', name: '테라 불꽃 리자몽', tera: '불꽃' },
    { mon: 'golduck', name: '테라 물 골덕', tera: '물' },
    { mon: 'gengar', name: '테라 고스트 팬텀', tera: '고스트' },
    { mon: 'alakazam', name: '테라 에스퍼 후디', tera: '에스퍼' },
    { mon: 'snorlax', name: '테라 노말 잠만보', tera: '노말' },
    { mon: 'lapras', name: '테라 얼음 라프라스', tera: '얼음' }
  ];
  function v3DailyRaid() {
    const day = v3KstDay(), i = v3SeedNum('raid|' + day) % V3_DAILY_RAIDS.length;
    const R = V3_DAILY_RAIDS[i];
    v3Ensure5();
    return { day: day, idx: i, mon: R.mon, name: R.name, tera: R.tera, lv: Math.max(10, Math.min(90, 12 + (topLevel() || 1) + (v3SeedNum(day) % 5))), done: PS.dailyRaid.day === day, reward: 900 + (topLevel() || 1) * 20 };
  }
  function v3DailyRaidStart() {
    v3Ensure5();
    const R = v3DailyRaid();
    if (R.done) { toast('👑 오늘의 특급 레이드는 이미 완료했어요 — 내일 새로운 보스가 와요'); return; }
    closeSubModal();
    v3GateQuiz('math', 2, '👑 오늘의 특급 레이드 · ' + R.name, function () {
      startBattle({ id: R.mon, lv: R.lv, name: R.name + ' (' + R.tera + ' 테라)', kind: 'raid', tera: true,
        trainer: { name: '특급 레이드', onWin: function () {
          v3Ensure5();
          PS.dailyRaid = { day: v3KstDay(), done: 1 };
          PS.coins += R.reward; gainExp(Math.round(60 + R.lv));
          try { PS.bag['상처약'] = (PS.bag['상처약'] || 0) + 3; } catch (e) { }
          save(); updateHUD();
          toast('👑 오늘의 특급 레이드 격파! +' + R.reward + '코인 · 상처약 3개');
          try { window.VIB && VIB.play('violet', 'bigwin'); } catch (eV) { }
        } } });
    }, function () { toast('❌ 아쉬워요! 특급 레이드는 문제 2개를 연속으로 맞혀야 도전할 수 있어요'); });
  }
  const V3_TOWER_MONS = ['geodude', 'machop', 'oddish', 'pikachu', 'gengar', 'golduck', 'lapras', 'alakazam', 'electrode', 'snorlax', 'charizard', 'dragonite'];
  function v3TowerStart() {
    v3Ensure5();
    const f = Math.max(1, PS.tower.floor | 0);
    closeSubModal();
    const mon = V3_TOWER_MONS[(f - 1) % V3_TOWER_MONS.length];
    const lv = Math.min(100, Math.max(5, Math.round(5 + f * 4 + (topLevel() || 1) * 0.4)));
    startBattle({ id: mon, lv: lv, name: '탑 ' + f + '층 수호자 ' + ((PBY(mon) || {}).name || mon),
      kind: f >= 10 ? 'gym' : 'trainer', tera: f >= 10,
      trainer: { name: '연승 배틀 타워 ' + f + '층', onWin: function () {
        v3Ensure5();
        PS.tower.floor = f + 1; PS.tower.best = Math.max(PS.tower.best || 0, f + 1);
        const rw = 150 + f * 40;
        PS.coins += rw; gainExp(Math.round(20 + f * 4));
        save(); updateHUD();
        toast('🗼 배틀 타워 ' + f + '층 돌파! +' + rw + '코인 · 다음은 ' + (f + 1) + '층 (최고 ' + PS.tower.best + '층)');
      } } });
  }
  const V3_WEEK_TEAMS = [
    { type: '물', label: '물 타입 포켓몬을 덱에 넣고 배틀에서 1승', reward: 600 },
    { type: '풀', label: '풀 타입 포켓몬을 덱에 넣고 배틀에서 1승', reward: 600 },
    { type: '불꽃', label: '불꽃 타입 포켓몬을 덱에 넣고 배틀에서 1승', reward: 650 },
    { type: '전기', label: '전기 타입 포켓몬을 덱에 넣고 배틀에서 1승', reward: 650 },
    { type: '에스퍼', label: '에스퍼 타입 포켓몬을 덱에 넣고 배틀에서 1승', reward: 700 },
    { type: '노말', label: '노말 타입 포켓몬을 덱에 넣고 배틀에서 1승', reward: 550 }
  ];
  function v3WeekTeam() {
    const wk = v3KstWeek(); const W = V3_WEEK_TEAMS[v3SeedNum('team|' + wk) % V3_WEEK_TEAMS.length];
    v3Ensure5();
    return { week: wk, type: W.type, label: W.label, reward: W.reward, done: !!(PS.weekTeam && PS.weekTeam.week === wk && PS.weekTeam.done) };
  }
  function v3AfterWinBattle(e) {
    try {
      v3Ensure5();
      /* 주간 팀 조합 미션 — 덱에 지정 타입이 있으면 완료 */
      const T = v3WeekTeam();
      if (!T.done) {
        const has = (PS.party || []).some(function (m) {
          const ts = ((PBY(m && m.id) || {}).type) || [];
          return ts.indexOf(T.type) >= 0;
        });
        if (has) {
          PS.weekTeam = { week: T.week, done: 1 };
          PS.coins += T.reward; gainExp(50);
          save(); updateHUD();
          toast('🎯 주간 팀 조합 미션 달성! (' + T.type + ' 타입 포함) +' + T.reward + '코인');
        }
      }
    } catch (err) { }
  }
  /* 필드 야생 배틀 — 가끔 깜짝 라이벌 난입 / 이로치(색이 다른) 찬스 */
  function v3WildTwist(cfg) {
    try {
      if (!cfg || !cfg.wild) return cfg;
      const r = Math.random();
      if (r < 0.06) { cfg.rival = true; cfg.name = '라이벌 네모의 ' + cfg.name; }
      else if (r < 0.12) { cfg.shiny = true; }
    } catch (e) { }
    return cfg;
  }

  /* ── 서브 이야기 · 반복 도전 창 ── */
  let V3SUB_EL = null;
  function closeSubModal() { if (V3SUB_EL && V3SUB_EL.parentNode) V3SUB_EL.parentNode.removeChild(V3SUB_EL); V3SUB_EL = null; }
  function openV3Sub() {
    v3Ensure5();
    closeSubModal();
    const d = el('div', 'p3-dialog'); d.style.zIndex = '60'; d.id = 'v3sub-dlg';
    const card = el('div', 'dlg-card');
    card.style.cssText = 'max-width:560px;width:94vw;max-height:88vh;overflow:auto';
    d.appendChild(card); stage.appendChild(d); V3SUB_EL = d;
    const T = v3WeekTeam(), R = v3DailyRaid(), tw = PS.tower;
    let subHtml = V3_SUBS.map(function (S0) {
      const done = v3SubProg(S0.id);
      const all = done >= S0.st.length;
      const cur = all ? null : S0.st[done];
      return '<div class="p3p-row" style="align-items:flex-start;gap:8px;padding:8px 0;border-bottom:1px dashed #E6DAC4">' +
        '<span class="ic" style="font-size:22px">' + S0.icon + '</span>' +
        '<div class="tx" style="flex:1"><b>' + S0.title + '</b>' +
        '<small style="display:block;color:#8A7A5E">' + S0.who + ' · ' + S0.sid.toUpperCase() + ' · ' + done + '/' + S0.st.length + '단계' + (all ? ' · ✅ 완료' : '') + '</small>' +
        (cur ? '<small style="display:block;color:#6A5A3E">▶ ' + cur.name + ' — ' + cur.desc + '</small>' : '') +
        '</div>' +
        (all ? '<span class="p3p-note">🏆 완주</span>' : '<button class="btn" data-v3sub="' + S0.id + '" style="padding:7px 10px;font-size:12px">' + (done ? '이어하기' : '시작') + '</button>') +
        '</div>';
    }).join('');
    card.innerHTML = '<h3>📘 바이올렛 서브 이야기 · 오늘의 도전</h3>' +
      '<div class="dlg-body" style="font-size:12.5px;line-height:1.7">' +
      '<div style="background:#FFF7E2;border:1px solid #EAD7A8;border-radius:12px;padding:10px;margin-bottom:8px">' +
      '<b>🎓 아카데미 테라스탈 실습</b><br>' +
      (PS.teraUnlock
        ? '✅ 해금 완료 — 배틀에서 <b>💎 테라스탈</b> 버튼을 쓸 수 있어요.'
        : '① 학습 문제 2개 연속 정답 ' + (PS.teraTrain.quiz ? '✅' : '⬜') + ' &nbsp; ② 실습 배틀 승리 ' + (PS.teraTrain.battle ? '✅' : '⬜') +
          '<br><button class="btn primary" id="v3TeraBtn" style="margin-top:6px;padding:8px 12px;font-size:12.5px">' + (PS.teraTrain.quiz ? '⚔️ 실습 배틀 도전' : '📖 실습 문제 풀기 (2개)') + '</button>') +
      '</div>' +
      '<div style="background:#EEF6FF;border:1px solid #BFD8F0;border-radius:12px;padding:10px;margin-bottom:8px">' +
      '<b>👑 오늘의 특급 레이드</b><br>' + R.name + ' · Lv.' + R.lv + ' · 보상 ' + R.reward + '코인' +
      (R.done ? ' — ✅ 오늘 완료' : ' <button class="btn" id="v3RaidBtn" style="padding:6px 10px;font-size:12px">도전</button>') +
      '</div>' +
      '<div style="background:#F2ECFF;border:1px solid #D4C4F0;border-radius:12px;padding:10px;margin-bottom:8px">' +
      '<b>🗼 연승 배틀 타워</b> — 지금 <b>' + Math.max(1, tw.floor | 0) + '층</b> · 최고 <b>' + (tw.best || 0) + '층</b> ' +
      '<button class="btn" id="v3TowerBtn" style="padding:6px 10px;font-size:12px">도전</button>' +
      '<br><small style="color:#7A6A8E">층이 올라갈수록 상대가 강해지고 보상도 커져요. 10층부터는 관장급(테라스탈)이 나와요.</small>' +
      '</div>' +
      '<div style="background:#EEF9EE;border:1px solid #BFE0BF;border-radius:12px;padding:10px;margin-bottom:10px">' +
      '<b>🎯 주간 팀 조합 미션</b><br>' + T.label + ' · 보상 ' + T.reward + '코인' +
      (T.done ? ' — ✅ 이번 주 완료' : '') +
      '</div>' +
      '<div class="p3p-sec">📚 서브 이야기 12편</div>' + subHtml +
      '<div class="dlg-acts" style="margin-top:10px"><button id="v3subClose">닫기</button></div></div>';
    card.querySelector('#v3subClose').addEventListener('click', closeSubModal);
    const tb = card.querySelector('#v3TeraBtn'); if (tb) tb.addEventListener('click', v3TeraMissionStart);
    const rb = card.querySelector('#v3RaidBtn'); if (rb) rb.addEventListener('click', v3DailyRaidStart);
    const twb = card.querySelector('#v3TowerBtn'); if (twb) twb.addEventListener('click', v3TowerStart);
    card.querySelectorAll('[data-v3sub]').forEach(function (b) {
      b.addEventListener('click', function () { v3SubNext(b.getAttribute('data-v3sub')); });
    });
    return true;
  }

  window.VIO = {
    /* 41차 — 다른 게임(뿌요테트) 보상을 바이올렛의 실제 코인·가방에 바로 넣고 저장한다 */
    grant: function (coins, items) {
      if (!PS) { try { load(); } catch (e) { } }
      if (!PS) return { coins: 0, added: [] };
      const n = Math.max(0, coins | 0);
      if (n) PS.coins = (PS.coins || 0) + n;
      let added = [];
      (items || []).forEach(function (it) {
        const nm = it && it.name; if (!nm) return;
        const cnt = Math.max(1, (it.n | 0) || 1);
        PS.bag[nm] = (PS.bag[nm] || 0) + cnt;
        added.push(nm + '×' + cnt);
      });
      try { save(); } catch (e) { }
      try { updateHUD(); } catch (e) { }
      return { coins: PS.coins, added: added };
    },
    /* 51차 — 바이올렛은 건물·실내 인테리어를 바꾸는 기능 자체가 없다(전면 잠금).
       건물 외형·색칠·가구 이동/치우기/꾸미기는 포코피아의 우리 집·주민 집에서만 가능하다. */
    locked: true,
    /* 51차 검증용 — 화면 합성과 무관하게 지금 장면을 그대로 그림으로 굽는다(계단·합쳐진 건물 확인) */
    snap: function (w, h, px, py, pz, tx, ty, tz) {
      try {
        var W2 = w || 960, H2 = h || 600;
        var rt = new THREE.WebGLRenderTarget(W2, H2, { colorSpace: THREE.SRGBColorSpace });
        var cam = G.camera;
        var save = { pos: cam.position.clone(), q: cam.quaternion.clone(), asp: cam.aspect };
        if (px != null) {
          cam.aspect = W2 / H2; cam.position.set(px, py, pz);
          cam.lookAt(new THREE.Vector3(tx || 0, ty || 0, tz || 0)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
        }
        G.renderer.setRenderTarget(rt);
        G.renderer.render(G.scene, cam);
        var buf = new Uint8Array(W2 * H2 * 4);
        G.renderer.readRenderTargetPixels(rt, 0, 0, W2, H2, buf);
        G.renderer.setRenderTarget(null);
        cam.position.copy(save.pos); cam.quaternion.copy(save.q); cam.aspect = save.asp;
        cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
        var cv = document.createElement('canvas'); cv.width = W2; cv.height = H2;
        var ctx = cv.getContext('2d');
        var img = ctx.createImageData(W2, H2);
        for (var y = 0; y < H2; y++) {
          var src = (H2 - 1 - y) * W2 * 4, dst = y * W2 * 4;
          img.data.set(buf.subarray(src, src + W2 * 4), dst);
        }
        ctx.putImageData(img, 0, 0);
        rt.dispose();
        return { url: cv.toDataURL('image/png'), size: [W2, H2] };
      } catch (e) { return { err: String(e) }; }
    },
    size: function () { return { w: SIZE, h: SIZE, regions: REGIONS.map(function (r) { return { id: r.id, name: r.name, box: r.box }; }), buildings: W.buildings.length, trees: W.trees.length, chunks: TCH.size }; },
    ride: function () { return { on: !!P.ride, mode: P.rideMode || '' }; },
    toggleRide: toggleRide,
    mount: function () { return mountRide(); },
    bike: function () { return rideObj ? { scale: +rideObj.scale.x.toFixed(3), visible: rideObj.visible, parts: rideObj.children.length } : null; },
    /* 탑승 자세 수치 — 엉덩이 관절·발끝·안장·페달 높이 */
    bikePose: function () {
      const out = { seat: null, pegs: [], hip: null, foot: null, charMin: null };
      if (rideObj) {
        rideObj.children.forEach(function (c) {
          if (!c.geometry) return;
          const p = c.geometry.parameters || {};
          const wp = new THREE.Vector3(); c.getWorldPosition(wp);
          if (p.width === 0.36 && p.depth === 0.46) out.seat = { top: +(wp.y + 0.06).toFixed(3), z: +wp.z.toFixed(3) };
          if (p.radiusTop === 0.045) out.pegs.push({ y: +wp.y.toFixed(3), x: +wp.x.toFixed(3), z: +wp.z.toFixed(3) });
        });
      }
      if (playerChar && playerChar.parts) {
        playerChar.parts.legL.updateWorldMatrix(true, true);
        const hp = new THREE.Vector3().setFromMatrixPosition(playerChar.parts.legL.matrixWorld);
        out.hip = { y: +hp.y.toFixed(3), z: +hp.z.toFixed(3), x: +hp.x.toFixed(3) };
        const bb = new THREE.Box3().setFromObject(playerChar.parts.legL);
        out.foot = { minY: +bb.min.y.toFixed(3), z: +((bb.min.z + bb.max.z) / 2).toFixed(3) };
        if (playerChar.parts.handR) {
          const hw = new THREE.Vector3().setFromMatrixPosition(playerChar.parts.handR.matrixWorld);
          out.hand = { y: +hw.y.toFixed(3), z: +hw.z.toFixed(3) };
        }
      }
      if (playerObj) { const b = new THREE.Box3().setFromObject(playerObj); out.charMin = { y: +b.min.y.toFixed(3), maxY: +b.max.y.toFixed(3) }; }
      return out;
    },
    surf: function (x, z) { return { h: +W.hAt(x, z).toFixed(2), t: W.typeAt(x, z), water: W.isWater(x, z), solid: !!solidAt(x, z, 0) }; },
    /* 건물이 땅 위에 서 있는지 점검용 — 대지 안 물 타일 수(wet) 0, 그룹 높이(meshY)=땅높이(ground) */
    buildings: function () {
      return W.buildings.map(function (b) {
        let wet = 0, n = 0, hi = -1e9, lo = 1e9;
        for (let y = b.ty; y < b.ty + b.h; y++) for (let x = b.tx; x < b.tx + b.w; x++) {
          n++; if (W.isWater(x, y)) wet++;
          const h = W.hAt(x, y); if (h > hi) hi = h; if (h < lo) lo = h;
        }
        return { id: b.id, name: b.name, x: +b.cx.toFixed(1), z: +b.cy.toFixed(1),
                 ground: +(b.ground == null ? W.hAt(b.cx, b.cy) : b.ground).toFixed(2),
                 meshY: b.obj ? +b.obj.position.y.toFixed(2) : null,
                 wet: wet, tiles: n, minH: +lo.toFixed(2), maxH: +hi.toFixed(2),
                 moved: b.moved || 0, water: W.isWater(b.cx, b.cy) };
      });
    },
    terr: function () { return { kids: terrainObj ? terrainObj.children.length : -1, vx: terrainObj && terrainObj.children[0] ? +terrainObj.children[0].geometry.attributes.position.array[1].toFixed(2) : null, waterY: water ? water.position.y : null }; },
    mons: function () { return monObjs.slice(0, 12).map(function (m) { return { no: m.no, name: m.name, lv: m.lv, zone: m.zone, water: m.water }; }); },
    /* 55차 검증용 — 실제 키 비율 확인: 소형·중형·대형을 한 줄로 세운다(포코피아·바이올렛 공용 코드) */
    lineupTest: function (ids, size) {
      try {
        if (!worldRoot || !P) return null;
        const base = size || 1.35, step = 1.75;
        const x0 = P.pos.x - ((ids.length - 1) * step) / 2, z0 = P.pos.z - 4.2;
        const out = [];
        ids.forEach(function (id, k) {
          const o = E3D.monSprite(id, base);
          if (E3D.monAnim) E3D.monAnim(o, 'idle');
          const x = x0 + k * step;
          const y = Math.max(W.hAt(x, z0), SEA);
          o.position.set(x, y, z0);
          o.userData.lineup = true;
          worldRoot.add(o);
          out.push({ id: id, h: +(o.userData.h || 0).toFixed(2), x: +x.toFixed(2), y: +y.toFixed(2) });
        });
        return { z: +z0.toFixed(2), list: out };
      } catch (e) { return String(e); }
    },
    /* 55차 검증용 — 지정한 카메라로 지금 3D 장면을 PNG(dataURL)로 담는다(같은 이름이 두 모듈에 있어 각자 쓴다) */
    shotTest: function (w, h, px, py, pz, tx, ty, tz) {
      try {
        const W2 = w || 1100, H2 = h || 650;
        const rt = new THREE.WebGLRenderTarget(W2, H2, { colorSpace: THREE.SRGBColorSpace });
        const cam = G.camera;
        const save = { pos: cam.position.clone(), q: cam.quaternion.clone(), asp: cam.aspect };
        cam.aspect = W2 / H2; cam.position.set(px, py, pz);
        cam.lookAt(new THREE.Vector3(tx, ty, tz)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
        G.renderer.setRenderTarget(rt);
        G.renderer.render(G.scene, cam);
        const buf = new Uint8Array(W2 * H2 * 4);
        G.renderer.readRenderTargetPixels(rt, 0, 0, W2, H2, buf);
        G.renderer.setRenderTarget(null);
        cam.position.copy(save.pos); cam.quaternion.copy(save.q); cam.aspect = save.asp;
        cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
        const cv = document.createElement('canvas'); cv.width = W2; cv.height = H2;
        const ctx = cv.getContext('2d'); const img = ctx.createImageData(W2, H2);
        for (let y = 0; y < H2; y++) { const src2 = (H2 - 1 - y) * W2 * 4, dst = y * W2 * 4; img.data.set(buf.subarray(src2, src2 + W2 * 4), dst); }
        ctx.putImageData(img, 0, 0); rt.dispose();
        return { url: cv.toDataURL('image/png') };
      } catch (e) { return { err: String(e) }; }
    },
    wildTag: function (i) {
      const m = monObjs[i]; if (!m) return null;
      const t = m.obj.children.filter(function (c) { return c.userData && c.userData.tag; })[0];
      return { tag: t ? t.userData.tag : null, lv: m.lv, name: m.name, no: m.no };
    },
    /* 97차 검증용 — 야생 포켓몬 좌표 목록(포켓몬 충돌 확인) */
    wildList: function () {
      return monObjs.map(function (m, i) {
        const p = m.obj ? m.obj.position : null;
        return p ? { i: i, no: m.no, name: m.name, x: +p.x.toFixed(2), z: +p.z.toFixed(2), vis: !!m.obj.visible } : null;
      }).filter(Boolean);
    },
    player: { pos: function () { return { x: +P.pos.x.toFixed(2), z: +P.pos.z.toFixed(2) }; } },
    setTime: function (h) { PS.timeMode = 'custom'; PS.customHour = h | 0; applyWeather(); },
    setWeather: function (w) { PS.weather = w; PS.weatherDay = new Date().toDateString(); applyWeather(); return PS.weather; },
    skyInfo: function () { return G ? { stars: !!(G.stars && G.stars.visible), galaxy: !!(G.galaxy && G.galaxy.visible), moon: !!(G.skyMoon && G.skyMoon.visible), starsObj: !!G.stars, hasGalaxy: !!G.galaxy, hasMoon: !!G.skyMoon } : null; },
    weatherInfo: function () { return (G && G.wfx) ? { type: G.wfx.userData.type, size: G.wfx.material.size, map: !!G.wfx.material.map } : null; },
    story: function () { return PS.story; },
    met: function () { return { met: PS.met || {}, classDone: !!PS.classDone, chapter: PS.chapter, story: PS.story }; },
    itemFx: function () {
      let pillars = 0, discs = 0;
      itemObjs.forEach(function (o) { if (o.obj.userData.pillar) pillars++; if (o.obj.userData.disc) discs++; });
      return { pillars: pillars, discs: discs, count: itemObjs.length };
    },
    canGo: function (x, z) { return canGoV(x, z); },
    /* 92차 검증용 — 바이올렛 실내(포켓몬센터 등) 진입·충돌·간호순 위치 */
    enter: function (id) { enterInterior(id || 'center'); return { open: INT.open, id: INT.id }; },
    leave: function () { leaveInterior(true); return { open: INT.open }; },
    interiorState: function () {
      return { open: INT.open, id: INT.id || null, cols: (INT.cols || []).length,
        npcs: (INT.npcs || []).map(function (n) { return { name: n.name, x: n.x, z: n.z, action: n.action, hasCol: !!(INT.cols || []).find(function (c) { return Math.abs(c.x - n.x) < 0.01 && Math.abs(c.z - n.z) < 0.01; }) }; }) };
    },
    nurseInfo: function () {
      var n = (INT.npcs || []).find(function (x) { return x.action === 'center'; });
      if (!n) return null;
      try {
        var v = new THREE.Vector3(n.x, 1.15, n.z); v.project(G.camera);
        return { ndc: { x: +v.x.toFixed(2), y: +v.y.toFixed(2), z: +v.z.toFixed(2) }, scale: +n.obj.scale.x.toFixed(2), x: n.x, z: n.z };
      } catch (e) { return { err: String(e) }; }
    },
    benches: function () { return (W.benches || []).map(function (b) { return { x: +b.x.toFixed(1), z: +b.z.toFixed(1) }; }); },
    nearBench: function () { return false; },
    benches: function () { return (W.benches || []).length; },
    /* 29차 검증용 — 제작 화면이 제작대 없이 열리고 문제를 내는지 */
    craftInfo: function () {
      return { benches: (W.benches || []).length, view: curView, hasAsk: typeof askCraftQuiz === 'function' };
    },
    craftTest: function (i) {
      /* 검증용: 제작 버튼과 같은 경로를 탄다 */
      P.crafting = true; if (playerChar) playerChar.setMode('craft');
      setTimeout(function () { P.crafting = false; if (playerChar) playerChar.setMode('idle'); }, 1500);
      return true;
    },
    rideState: function () { return Object.assign({}, rideSt()); },
    rideComplete: function (id) { const r = rideSt(); r[id] = 1; save(); return !!r[id]; },
    rescue: function () { finishRescue(); return rideSt().open; },
    npcsInfo: function () { return { total: npcObjs.length, names: npcObjs.map(function (o) { return o.n && o.n.name; }) }; },
    buildingsInfo: function () {
      return W.buildings.map(function (b) { return { id: b.id, name: b.name, kind: b.kind, shape: b.shape || '', w: b.w, h: b.h, cx: +b.cx.toFixed(1), cy: +b.cy.toFixed(1) }; });
    },
    scenery: function () {
      return { trees: W.trees.length, rocks: W.rocks.length, peaks: (W.mountPeaks || []).length, hills: (W.roundHills || []).length,
        caves: (W.caves || []).length, cliffs: (W.cliffs || []).length, islets: (W.islets || []).length, valley: (W.valleyRocks || []).length,
        doors: (W.doors || []).length };
    },
    doorClear: function () {
      /* 정문 앞 3.5칸 안에 나무·바위가 있는지 */
      let bad = 0;
      (W.doors || []).forEach(function (d) {
        W.trees.forEach(function (t) { if (Math.hypot(t.x - d.x, t.y - d.z) < 3.5) bad++; });
        W.rocks.forEach(function (r) { if (Math.hypot(r.x - d.x, r.y - d.z) < 3.5) bad++; });
      });
      return bad;
    },
    interiors: function () { return Object.keys(INT_SPEC); },
    items: function () {
      const by = {};
      itemObjs.forEach(function (o) { by[o.it.kind] = (by[o.it.kind] || 0) + 1; });
      return { count: itemObjs.length, saved: PS.items.length, by: by,
        sample: itemObjs.slice(0, 8).map(function (o) {
          const sp = ITEM_SPEC[o.it.kind] || {};
          return { kind: o.it.kind, color: '#' + (sp.glow || 0).toString(16).padStart(6, '0'), x: +o.obj.position.x.toFixed(1), z: +o.obj.position.z.toFixed(1), y: +o.obj.position.y.toFixed(2) };
        }) };
    },
    itemAt: function (i) {
      const o = itemObjs[i | 0];
      if (!o) return null;
      const sp = ITEM_SPEC[o.it.kind] || {};
      return { kind: o.it.kind, x: +o.obj.position.x.toFixed(2), z: +o.obj.position.z.toFixed(2), color: '#' + (sp.c || 0).toString(16).padStart(6, '0') };
    },
    renderInfo: function () {
      if (!G || !G.renderer) return null;
      const i = G.renderer.info;
      return { calls: i.render.calls, tris: i.render.triangles, lines: i.render.lines, geometries: i.memory.geometries, textures: i.memory.textures };
    },
    setItemsVisible: function (v) { itemObjs.forEach(function (o) { o.obj.visible = !!v; }); },
    clearItems: function () { itemObjs.forEach(function (o) { if (o.obj.parent) o.obj.parent.remove(o.obj); }); itemObjs = []; PS.items = []; window.__noItems = true; },
    topUp: function (near) { const n = topUpItems(!!near); return { added: n, count: itemObjs.length, saved: PS.items.length }; },
    loopErrs: function () { return { errs: loop.errs || 0, last: loop.lastErr || null }; },
    trimItems: function (n) {
      for (let i = 0; i < (n | 0) && itemObjs.length; i++) {
        const o = itemObjs.pop();
        if (o.obj.parent) o.obj.parent.remove(o.obj);
        PS.items = PS.items.filter(function (x) { return x !== o.it; });
      }
      save();
      return { objs: itemObjs.length, saved: PS.items.length };
    },
    itemColors: function () {
      const out = {};
      itemObjs.forEach(function (o) { const sp = ITEM_SPEC[o.it.kind] || {}; out[o.it.kind] = '#' + (sp.c || 0).toString(16).padStart(6, '0'); });
      return out;
    },
    npcAux: function () {
      const aux = npcObjs.filter(function (o) { return o.aux; });
      return { total: npcObjs.length, aux: aux.length, names: aux.map(function (o) { return o.n.name; }), visible: aux.filter(function (o) { return o.obj.visible; }).length };
    },
    buildingAt: function (id) {
      const b = (W.buildings || []).filter(function (x) { return x.id === id; })[0];
      if (!b) return null;
      const cx = b.cx, cz = b.cy;
      return { id: b.id, name: b.name, cx: +cx.toFixed(1), cz: +cz.toFixed(1), blocked: !!blocked(cx, cz), wet: W.isWater(cx, cz), ground: +b.ground.toFixed(2), meshY: b.obj ? +b.obj.position.y.toFixed(2) : null };
    },
    sceneStats: function () {
      if (!G || !G.scene) return null;
      const out = { meshes: 0, tris: 0, byName: {} };
      G.scene.traverse(function (o) {
        if (!o.isMesh || !o.visible) return;
        let v = o.visible ? (o.geometry && o.geometry.index ? o.geometry.index.count / 3 : (o.geometry && o.geometry.attributes.position ? o.geometry.attributes.position.count / 3 : 0)) : 0;
        out.meshes++; out.tris += v;
        const k = o.userData && o.userData.item ? 'item' : (o.userData && o.userData.monId ? 'mon' : (o.name || (o.parent && o.parent.name) || 'other'));
        out.byName[k] = (out.byName[k] || 0) + Math.round(v);
      });
      out.tris = Math.round(out.tris);
      return out;
    },
    setPR: function (pr) { if (G && G.renderer) { G.renderer.__pr = pr; G.renderer.setPixelRatio(pr); E3D.resize(G); } return G ? [G.renderer.domElement.width, G.renderer.domElement.height] : null; },
    prof: function () { return (window.E3D && E3D.deviceProfile) ? E3D.deviceProfile() : null; },
    gfx: function () { if (!G || !G.renderer) return null; const r = G.renderer; return { shadow: r.shadowMap.enabled, shadowType: r.shadowMap.type, pr: r.getPixelRatio(), w: r.domElement.width, h: r.domElement.height }; },
    setShadow: function (v) { if (G && G.renderer) { G.renderer.shadowMap.enabled = !!v; G.scene.traverse(function (o) { if (o.material) o.material.needsUpdate = true; }); } return !!(G && G.renderer && G.renderer.shadowMap.enabled); },
    setHeroVisible: function (v) { if (playerObj) playerObj.visible = !!v; },
    setNpcVisible: function (v) { npcObjs.forEach(function (o) { if (o.obj) o.obj.visible = !!v; }); },
    nearestItem: function () {
      const it = nearItem();
      return it ? { kind: it.it.kind, x: +it.obj.position.x.toFixed(2), z: +it.obj.position.z.toFixed(2), d: +dist(P.pos.x, P.pos.z, it.obj.position.x, it.obj.position.z).toFixed(2) } : null;
    },
    talk: function (name) {
      const n = String(name);
      if (INT.open) {
        const it = INT.npcs.find(function (x) { return x.name === n; });
        if (it) { talkInterior(it); return true; }
      }
      const o = npcObjs.find(function (x) { return x.n && x.n.name === n; });
      if (o) { talkTo(o.n); return true; }
      return false;
    },
    talkStory: function (id) { return talkStoryNpc(id); },
    picnic: function () { return picnic(); },
    letsgo: function () { return letsGo(); },
    occ: function () { return Object.keys(V_OCC.on).map(function (k) { return { key: k, kind: V_OCC.on[k].kind }; }); },
    pos: function () { return { x: +P.pos.x.toFixed(2), z: +P.pos.z.toFixed(2), y: +(P.y || 0).toFixed(2) }; },
    teleport: function (x, z) { P.pos.x = x; P.pos.z = z; P.target = null; cam.x = x; cam.z = z; updateCamera(0, true); },
    tree: function (i) { const t = W.trees[i]; return t ? { x: +t.x.toFixed(2), z: +t.y.toFixed(2), ground: +W.hAt(t.x, t.y).toFixed(2) } : null; },
    treeCount: function () { return W.trees.length; },
    look: LOOK, cam: function () { return G ? { x: +G.camera.position.x.toFixed(2), y: +G.camera.position.y.toFixed(2), z: +G.camera.position.z.toFixed(2) } : null; },
    /* 39차 — 실내(해당 층)가 화면을 꽉 채우는지: 방 네 모서리를 화면 좌표로 본다 */
    roomCam: function () {
      const c = (G && !G.fallback) ? G.camera : null;
      const out = { open: !!INT.open, dist: +LOOK.dist.toFixed(2), pitch: +LOOK.pitch.toFixed(2) };
      if (!c) return out;
      const v = new THREE.Vector3();
      out.aspect = +(c.aspect || 0).toFixed(2); out.fov = c.fov;
      [[-ROOM.w / 2, 0, -ROOM.d / 2], [ROOM.w / 2, 0, -ROOM.d / 2], [-ROOM.w / 2, 0, ROOM.d / 2], [ROOM.w / 2, 0, ROOM.d / 2]].forEach(function (p, i) {
        v.set(p[0], p[1], p[2]).project(c);
        out['c' + i] = { x: +v.x.toFixed(2), y: +v.y.toFixed(2), in: Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 };
      });
      return out;
    },
    hero: function () {
      const ch = playerChar || {};
      const out = { id: protagId(), glb: !!(ch.cfg && ch.cfg.hero3d), mode: ch.state && ch.state.mode, seat: +heroSeat.toFixed(3) };
      if (ch.mesh) {
        const bb = new THREE.Box3().setFromObject(ch.mesh);
        out.box = { minY: +bb.min.y.toFixed(3), maxY: +bb.max.y.toFixed(3), minX: +bb.min.x.toFixed(3), maxX: +bb.max.x.toFixed(3) };
        out.verts = ch.mesh.geometry.attributes.position.count;
      }
      if (ch.hipY) out.hipY = +ch.hipY.toFixed(3);
      if (ch.debugPose) out.pose = ch.debugPose();
      return out;
    }
  };
  window.BATTLE = {
    start: start, stop: stop,
    /* 2026-12-24 — 종료 3분 전 경고·0초 종료 직전 자동 저장에서 부르는 즉시 저장 */
    commit: function () { try { commit(); return true; } catch (e) { return false; } },
    /* 20차: 메인 설정의 초기화 — 저장소를 지운 뒤 메모리 상태까지 처음으로 되돌린다 */
    hardReset: function () {
      try { if (running) stop(); } catch (e) { }
      try { localStorage.removeItem(SAVE); } catch (e) { }
      PS = defState(); DIRTY = false;
      P.ride = false; P.rideMode = ''; P.jumpY = 0; P.jumpV = 0; P.target = null;
      const line = (POKE.LINES[S.state.partner] || POKE.LINES.twater);
      PS.mon = mkMon(line.stages[0], 1); PS.party = [PS.mon]; normalizeMons();
      try { if (curView) closeView(true); } catch (e) { }
      try { if (dialogEl) closeDialog(true); } catch (e) { }
      try { localStorage.removeItem(SAVE); } catch (e) { }
      return true;
    },
    leave: function () { leaveInterior(); },
    debugInterior: function () {
      return { id: INT.id, open: INT.open, floor: INT.floor,
        npcs: INT.npcs.map(function (n) { return { name: n.name, x: n.x, z: n.z }; }),
        objs: INT.root ? INT.root.children.length : 0, stair: !!INT.stair };
    },
    closeTop: closeTop, closeAll: closeAll,
    isPlaying: function () { return !!running && !INT.open && !battle.active; },
    back: function () {
      if (dialogEl) { closeDialog(); return true; }
      if (curView) { closeView(); return true; }
      if (battle.active) return true; // 배틀 중에는 뒤로가기로 이탈 방지
      return false;
    },
    inBattle: function () { return battle.active; },
    state: function () { return PS; },
    /* 47차 — 기기 간 저장 데이터: 아직 저장하지 않은(DIRTY) 화면 상태까지 그대로 복사한다 */
    snap: function () { try { return PS ? JSON.parse(JSON.stringify(PS)) : null; } catch (e) { return null; } },
    dirty: function () { return !!DIRTY; },
    world: W,
    player: P,
    enter: function (id) { enterInterior(id); },
    /* 42차 검증용 — 엄마 대화·공략 로토무·가방·공략 모달 */
    talkNpc: function (name) {
      const n = INT.npcs.find(function (x) { return x.name === (name || '엄마'); });
      if (!n) return null;
      talkInterior(n); return n.name;
    },
    rotom: function () { return !!PS.rotomGuide; },
    rotomGift: function () { giveRotomGuide(); return !!PS.rotomGuide; },
    guide: function (tab) { openGuideV3(tab); return VG.tab; },
    guideTab: function (tab) { VG.tab = tab || VG.tab; openGuideV3(VG.tab); return VG.tab; },
    guideTabs: function () { return V3_GUIDE.map(function (g) { return { id: g.id, t: g.t, len: g.h.length }; }); },
    guideOpen: function () { return !!(VG.el && VG.el.parentNode); },
    guideClose: function () { closeGuideV3(); return true; },
    openBag: function () { openView('bag'); return curView; },
    wild: function (i) { const m = monObjs[i || 0]; if (!m) return false; startWild(m); return true; },
    dbgCam: function () { return { camPos: (G && !G.fallback) ? G.camera.position.toArray() : null, py: P.y, intOpen: INT.open, kids: INT.root ? INT.root.children.length : 0, rootVis: INT.root ? INT.root.visible : null, inScene: INT.root ? (INT.root.parent === G.scene) : null, camTarget: [cam.x, cam.z], far: G && G.camera ? G.camera.far : null, near: G && G.camera ? G.camera.near : null, aspect: G && G.camera ? G.camera.aspect : null, look: { y: LOOK.yaw, p: LOOK.pitch, d: LOOK.dist }, running: running }; },
    leave: function () { leaveInterior(true); },
    interior: function () { return { open: INT.open, id: INT.id, npcs: INT.npcs.map(function (n) { return n.name; }) }; },
    npcs: function () { return npcObjs.map(function (n) { return n.n.name; }); },
    protagonist: function () { return protagId(); },
    hero: function () {
      const ch = playerChar || {};
      const out = { id: protagId(), glb: !!(ch.cfg && ch.cfg.hero3d), mode: ch.state && ch.state.mode, seat: +heroSeat.toFixed(3) };
      if (ch.mesh) {
        const bb = new THREE.Box3().setFromObject(ch.mesh);
        out.box = { minY: +bb.min.y.toFixed(3), maxY: +bb.max.y.toFixed(3), minX: +bb.min.x.toFixed(3), maxX: +bb.max.x.toFixed(3) };
        out.verts = ch.mesh.geometry.attributes.position.count;
      }
      if (ch.hipY) out.hipY = +ch.hipY.toFixed(3);
      return out;
    },
    charLook: function () {
      if (!playerChar) return null;
      const c = playerChar.cfg || {};
      return {
        top: c.outfit && c.outfit.topColor, hair: c.hair && c.hair.color,
        leg: c.outfit && c.outfit.botColor, skin: c.skin,
        protag: (playerChar.cfg && PS.protag) || null
      };
    },
    snapshot: function () {
      return { pos: { x: P.pos.x, z: P.pos.z }, view: curView, at: Date.now(),
        battle: battle.active && battle.enemy ? { enemy: JSON.parse(JSON.stringify(battle.enemy)), menu: 'main' } : null };
    },
    restore: function (s) {
      start();
      if (!PS.protagPicked) return;   // 주인공을 고르기 전에는 이어하기 없음
      if (!s) return;
      place(s.pos.x, s.pos.z); updateCamera(0, true);
      if (s.battle && s.battle.enemy) {
        startBattle({ id: s.battle.enemy.id, lv: s.battle.enemy.lv, name: s.battle.enemy.name, wild: s.battle.enemy.wild });
        if (battle.enemy) { battle.enemy.hp = s.battle.enemy.hp; updateBattleHUD(); }
      } else if (s.view) openView(s.view);
    },
    debug: {
      /* 29차 — 건물 입구·이름판 검사용 */
      blds: function () {
        return (W.buildings || []).map(function (b) {
          return { id: b.id, kind: b.kind, name: b.name, shape: b.shape || '', cx: +b.cx.toFixed(1), cy: +b.cy.toFixed(1), w: b.w, h: b.h, face: b.entryFace == null ? null : +b.entryFace.toFixed(2) };
        });
      },
      entryCheck: function (id) {
        const b = (W.buildings || []).find(function (x) { return x.id === id; });
        if (!b || !b.obj || !G || G.fallback) return null;
        const face = b.cy + (b.entryFace == null ? b.h * 0.42 : b.entryFace);
        const baseY = b.obj.position.y;
        const rc = new THREE.Raycaster();
        /* 건물 메쉬만 본다 — 지나가는 NPC·플레이어(동적)는 가림 판정에서 뺀다 */
        const others = [];
        (W.buildings || []).forEach(function (bb) {
          if (!bb.obj || bb === b) return;
          bb.obj.traverse(function (o) { if (o.isMesh && !o.isInstancedMesh) others.push(o); });
        });
        const probes = [];
        [[2.66, 0.665], [1.05, 0.12], [1.30, 0.115]].forEach(function (pt) {
          const from = new THREE.Vector3(b.cx, baseY + pt[0] + 0.9, face + 6.0);
          const to = new THREE.Vector3(b.cx, baseY + pt[0], face + pt[1]);
          rc.set(from, to.clone().sub(from).normalize());
          rc.far = from.distanceTo(to) + 0.3;
          let first = null, self = null;
          others.forEach(function (o) {
            let h = null; try { h = rc.intersectObject(o, false); } catch (e) { h = null; }
            if (h && h.length && (!first || h[0].distance < first.distance)) first = h[0];
          });
          try { const hs = rc.intersectObject(b.obj, true); if (hs.length) self = hs[0]; } catch (e) { }
          probes.push({ y: pt[0], self: self ? +self.distance.toFixed(2) : null,
            blocked: first ? +first.distance.toFixed(2) : null,
            ok: !!self && (!first || self.distance <= first.distance + 0.05) });
        });
        return { id: id, kind: b.kind, name: b.name, shape: b.shape || '', face: +face.toFixed(2), probes: probes };
      },
      place: function (x, z) { place(x, z); updateCamera(0, true); return { x: P.pos.x, z: P.pos.z }; },
      /* 40차 — 3시간 스폰 풀 검증 */
      slot3: function () { return slot3Key(); },
      pool3: function (key) { const p = poolForSlot(key || 'meadow'); return { key: slot3Key(), n: p.length, names: p.slice(0, 8).map(function (s) { return s.k; }) }; },
      wild3: function () { return { slot: SLOT_SEEN, n: monObjs.length, names: monObjs.slice(0, 8).map(function (m) { return m.name; }) }; },
      rebuild3: function () { buildWilds(); return { slot: slot3Key(), n: monObjs.length }; },
      camInfo: function () {
        const c = (G && G.camera) ? G.camera.position : null;
        return {
          pitch: +LOOK.pitch.toFixed(4), minPitch: LOOK.minPitch, maxPitch: +LOOK.maxPitch.toFixed(4),
          deg: +(LOOK.pitch * 180 / Math.PI).toFixed(1), dist: +LOOK.dist.toFixed(2),
          camY: c ? +c.y.toFixed(2) : null, playerY: +P.y.toFixed(2),
          camRelY: c ? +(c.y - P.y).toFixed(2) : null,
          finite: c ? (isFinite(c.x) && isFinite(c.y) && isFinite(c.z)) : false
        };
      },
      pitchTest: function (p) {
        LOOK.pitch = Math.max(LOOK.minPitch, Math.min(LOOK.maxPitch, p));
        updateCamera(0, true);
        return this.camInfo();
      },
      addMat: function (k, n) { PS.materials[k] = (PS.materials[k] || 0) + (n || 1); save(); return PS.materials; },
      bag: function () { return PS.bag; },
      pos: function () { return { x: +P.pos.x.toFixed(1), z: +P.pos.z.toFixed(1) }; },
      look: function (yaw, pitch, dist) { LOOK.yaw = yaw; LOOK.pitch = pitch; if (dist != null) LOOK.dist = dist; updateCamera(0, true); return { yaw: LOOK.yaw, pitch: LOOK.pitch, dist: LOOK.dist }; },
      floor: function () { return INT.floor; },
      interior: function () {
        return { id: INT.id, open: INT.open, floor: INT.floor, stair: !!INT.stair,
          npcs: INT.npcs.map(function (n) { return { name: n.name, x: n.x, z: n.z }; }),
          objs: INT.root ? INT.root.children.length : 0 };
      },
      giveMon: function (id, lv) { PS.mon = mkMon(id, lv || 10); PS.party = [PS.mon].concat((PS.party || []).filter(function (m) { return m.uid !== PS.mon.uid; })); normalizeMons(); PS.deck = [PS.mon.uid]; save(); updateHUD(); },
      addMon: function (id, lv) { const m = mkMon(id, lv || 5); PS.party.push(m); if ((PS.deck || []).length < 5) PS.deck.push(m.uid); save(); return m.uid; },
      deck: function () { return deckMons().map(function (m) { return { uid: m.uid, id: m.id, name: m.name, lv: m.lv, hp: m.hp, maxHp: m.maxHp }; }); },
      miraidon: function () { const m = miraidonMon(); return m ? { id: m.id, lv: m.lv, hp: m.hp, ready: true } : { ready: false }; },
      xp: function (n) { gainExp(n || 10); return PS.mon ? { id: PS.mon.id, lv: PS.mon.lv, moves: PS.mon.moves } : null; },
      learn: function () { return PS.mon ? { known: PS.mon.known, moves: PS.mon.moves, pending: PS.mon.pending || [] } : null; },
      evoOf: function (id, lv) { return evoTarget(id, lv); },
      buffs: function () { return Object.keys(PS.buffs || {}).map(function (u) { const b = PS.buffs[u]; return { uid: u, food: b.food, atk: b.atk, def: b.def, spd: b.spd, exp: b.exp, crit: b.crit, catch: b.catch, heal: b.heal, max: b.max }; }); },
      nearMons: function (r) { const R = r || 20; return monObjs.filter(function (m) { return m.obj && m.obj.parent && Math.hypot(m.obj.position.x - P.pos.x, m.obj.position.z - P.pos.z) < R; }).length; },
      picnicOpen: function () { return !!PIC.open; },
      recipes: function () { return RECIPES.length; },
      cook: function (name) { const r = RECIPES.find(function (x) { return x.name === name; }); if (!r) return false; Object.keys(r.need).forEach(function (k) { PS.materials[k] = (PS.materials[k] || 0) + r.need[k]; }); return true; },
      setChapter: function (n) { PS.chapter = n; save(); },
      gainExp: function (n) { gainExp(n | 0); },
      wildLevel: function (x, z) { return wildLevel(x, z); },
      startBattle: function (id, lv) { startBattle({ id: id, lv: lv || 10, name: PBY(id).name, wild: true }); },
      /* 24차 검증용 — 지금 테라스탈 상태(왕관·오라 구성 물체) */
      tera: function () {
        const T = battle.tera;
        if (!T || !T.used) return { used: false };
        return { used: true, mine: T.mine, type: T.type,
          crown: !!(T.crown && T.crown.parent), sheen: !!(T.sheen && T.sheen.parent),
          orbit: !!(T.orbit && T.orbit.parent), aura: !!(T.aura && T.aura.parent),
          crownY: T.crown ? +T.crown.position.y.toFixed(2) : null,
          flash: !!document.querySelector('#tera-flash') };
      },
      cryState: function () { return window.CRY ? CRY.stats() : null; },
      /* 24차 검증용 — 포켓몬과의 대화창(울음소리 반복) / 기술 사용을 바로 재현 */
      talkMon: function (id) {
        const m = PBY(id) || {};
        showDialog(m.name || String(id), '…', [{ label: '닫기', run: closeDialog }], { mon: id });
        return { open: !!dialogEl, cry: window.CRY ? CRY.stats() : null };
      },
      closeDlg: function () { closeDialog(); return !!dialogEl; },
      monPos: function () { return (monObjs || []).slice(0, 12).map(function (m) { return { name: m.name, x: +m.obj.position.x.toFixed(1), z: +m.obj.position.z.toFixed(1) }; }); },
      gatherM: function (n) {
        var k = n || 3;
        (monObjs || []).slice(0, k).forEach(function (m, i) {
          var a = i / Math.max(1, k) * Math.PI * 2;
          var x = P.pos.x + Math.cos(a) * 1.6, z = P.pos.z + Math.sin(a) * 1.6;
          m.home = { x: x, z: z }; m.target = null;
          m.obj.position.x = x; m.obj.position.z = z;
        });
        return this.pickList();
      },
      pickList: function () { return vPickList(4.2).map(function (o) { return { kind: o.kind, name: o.name, d: +o.d.toFixed(2), dir: vDirBucket(o) }; }); },
      pickDir: function () { try { drawVPick(); } catch (e) { } var b = document.getElementById('v3-pickdir'); if (!b) return null; return { shown: b.style.display !== 'none', labels: [].map.call(b.querySelectorAll('button'), function (x) { return { dir: x.dataset.dir, text: x.textContent }; }) }; },
      pickTap: function (dir) { var m = VPICK.map; if (!m || !m[dir]) return null; var t = m[dir]; vPickGo(t); return { dir: dir, kind: t.kind, name: t.name }; },
      openView: function (v) { openView(v); return curView; },
    /* 27차 검증용 — 미션 창(메인 5개 슬라이딩 + 오늘의 서브 5개) */
    missionInfo: function () {
      const st = mainState();
      const SDP = subDaySt() || { day: '', done: {}, ready: {}, base: {}, ids: [] };
      return {
        mainLen: STORY.length, mainIdx: st.idx,
        mainWindow: mainWindow(5).map(function (q) { return { id: q.id, ch: q.ch, title: q.title, ready: !!q.done() }; }),
        mainChapters: Object.keys(MAIN_CH_NAME).length,
        subPool: SUBS.length, subDay: SDP.day, subIds: (SDP.ids || []).slice(),
        subToday: todaySubs().map(function (q) {
          return { id: q.id, cat: q.cat, title: q.title, need: q.need, val: subValue(q),
            done: !!SDP.done[q.id], ready: !!SDP.ready[q.id], reward: subRewardText(q) };
        })
      };
    },
    /* 날짜별로 뽑히는 5개(상태를 바꾸지 않는 미리보기) */
    subForDay: function (dstr) {
      return subsForDay(dstr || todayKey()).map(function (q) { return q.id; });
    },
    claimSub: function (id) {
      const q = SUBS.find(function (x) { return x.id === id; });
      return q ? subClaim(q) : false;
    },
    /* 검증용 — 지금 미션 조건을 만족시킨 뒤 자동으로 넘어가는지 */
    jumpMain: function (n) { const st = mainState(); st.idx = Math.max(0, Math.min(STORY.length, n)); save(); updateHUD(); return st.idx; },
    bumpStat: function (k, n) { bump(k, n == null ? 1 : n); return ST()[k]; },
    metNote: function (name) { noteMet(name); return !!((PS.met || {})[name]); },
    statsInfo: function () { return JSON.parse(JSON.stringify(ST())); },
    subTickNow: function () { subTick(); return true; },
    /* 26차 검증용 — 메인 미션 단계·적 파티 수·상태 */
    dbg26: function () {
      const m = ensureMon() || {};
      return {
        mainIdx: mainState().idx, mainLen: STORY.length, mainTitle: mainQuest() ? mainQuest().title : '',
        ending: !!PS.ending, deck: (PS.party || []).length,
        enemyQueue: (battle && battle.queue ? battle.queue.length : 0),
        battleActive: !!(battle && battle.active),
        album: (PS.album || []).length, mon: { name: m.name, lv: m.lv, exp: m.exp || 0, hp: m.hp },
        npc: npcObjs.length
      };
    },
    /* 검증용 — NPC 배틀을 바로 시작(파티 수 확인) */
    testBattle: function (name) {
      const a = (AUX_NPCS || []).find(function (x) { return x.name === (name || '학생 리나'); }) || AUX_NPCS[0];
      if (!a) return null;
      place(70 * SC, 60 * SC);
      const n = npcObjs.find(function (x) { return x.aux && x.aux.name === a.name; });
      if (n) auxDialog(n);
      return { name: a.name };
    },
      cry: function (id) { return window.CRY ? CRY.play(id) : null; },
      enemyHp: function (n) { if (!battle.enemy) return -1; if (n == null) return battle.enemy.hp; battle.enemy.hp = n; updateBattleHUD(); return battle.enemy.hp; },
      faintMine: function () { const m = ensureMon(); m.hp = 0; updateBattleHUD(); onMineFaint(); return true; },
      turn: function () { if (battle.enemy && battle.enemy.hp <= 0) { winBattle(); return true; } return false; },
      battleState: function () { return { active: battle.active, busy: battle.busy, mine: PS.mon && { id: PS.mon.id, hp: PS.mon.hp }, enemy: battle.enemy && { name: battle.enemy.name, hp: battle.enemy.hp, max: battle.enemy.maxHp }, msg: ($('#bt-msg') || {}).textContent, menu: ($('#bt-menu') || {}).innerText }; },
      setVioletMode: function (on) { PS.miraidon = on ? miraidonMon() : PS.miraidon; return !!PS.miraidon; },
      evolveNow: function (id) { if (PS.mon) applyEvolve(PS.mon, id); save(); return PS.mon && PS.mon.id; },
      loseBattle: function () { loseBattle(); },
      pos: function () { return { x: P.pos.x, z: P.pos.z, active: battle.active, busy: battle.busy, dlg: !!dialogEl, view: curView, int: INT.open }; },
      blockedAt: function (x, z) { return { wall: wallNear(x, z), tile: blocked(x, z), solid: !!solidAt(x, z) }; },
      joy: function () { return { jx: JOY ? JOY.x : null, jy: JOY ? JOY.y : null, vx: P.vx, vz: P.vz, active: JOY ? JOY.active : null }; },
      obj: function () { return { playerObj: !!playerObj, parent: playerObj && playerObj.parent ? playerObj.parent.name || 'root' : null, vis: playerObj ? playerObj.visible : null, running: running, mode: P.mode, battleScene: !!battle.scene }; },
      catchOdds: function (ball) { return catchOdds(ball || '몬스터볼'); },
      catchChance: function (ball) { return catchChance(ball || '몬스터볼'); },
      caught: function () { return Object.keys(PS.caught).length; },
      party: function () { return (PS.party || []).map(function (m) { return m.name + ' Lv.' + m.lv; }); },
      /* ══════════ 31차 검증용 — 포획·덱·배틀 보존 ══════════ */
      d31: {
        capture: function (id) {
          const mon = addCaught({ id: id || 'pikachu', name: (spOf(id || 'pikachu') || {}).name || '테스트', lv: 5, wild: true });
          return { added: !!mon, party: (PS.party || []).length, deck: (PS.deck || []).length, uid: mon && mon.uid, name: mon && mon.name };
        },
        partyList: function () { return (PS.party || []).map(function (m) { return m.name + ':' + m.uid; }); },
        deckList: function () { return (PS.deck || []).slice(); },
        dexMax: function () { return dexMax(); },
        setMonNull: function () { PS.mon = null; return true; },
        ensure: function () { ensureMon(); return { party: (PS.party || []).length, mon: PS.mon && PS.mon.name }; },
        battle: function (id) { startBattle({ id: id || 'pikachu', lv: 4, wild: true }); return { active: battle.active }; },
        win: function () { try { if (battle.enemy) battle.enemy.hp = 0; winBattle(); return { active: battle.active }; } catch (e) { return String(e); } },
        endNow: function () { try { endBattle(); return { active: battle.active, party: (PS.party || []).length }; } catch (e) { return String(e); } },
        deckPanel: function () {
          openView('party');
          const b = document.getElementById('v3p-body');
          return b ? b.textContent.replace(/\s+/g, ' ').slice(0, 320) : null;
        },
        close: function () { try { closeView(true); } catch (e) { } },
        stair: function () { return { zone: INT.stairZone, y: P.y, floor: INT.floor, id: INT.id }; },
        stairWalk: function (t) {
          const z = INT.stairZone; if (!z) return null;
          P.pos.x = (z.x0 + z.x1) / 2; P.pos.z = z.z0 + (z.z1 - z.z0) * t;
          return { x: P.pos.x, z: P.pos.z };
        },
        enter: function (id) { try { enterInterior(id || 'academy'); } catch (e) { return String(e); } return { id: INT.id, floor: INT.floor }; },
        halls: function () { return (INT_SPEC ? Object.keys(INT_SPEC) : []); }
      },
      season: function () { return seasonOfNow(); },
      savePos: function () { save(); return PS.position; },
      isWater: function (x, z) { return W.isWater(x, z); },
      addCaught: function (id, lv) { const m = addCaught({ id: id || 'mankey', lv: lv || 8, name: (PBY(id || 'mankey') || {}).name }); save(); return m ? m.name : null; },
      waterMon: function () { return monObjs.filter(function (m) { return m.water; }).length; },
      evolve: function () { const line = (POKE.LINES[S.state.partner] || POKE.LINES.twater); evolveTo(line.stages[1]); },
      winBattle: function () { if (battle.enemy) { battle.enemy.hp = 0; winBatch(); } },
      fit: function () { fitView(); },
      /* 상태이상·연출 검증용 */
      statuses: function () { return Object.keys(STATUS); },
      inflict: function (k) { return setStatus('enemy', k || '독'); },
      inflictMine: function (k) { return setStatus('mine', k || '독'); },
      cure: function (side) { clearStatus(side || 'enemy'); return true; },
      tryAct: function (side) { return tryAct(side || 'mine'); },
      actStats: function (side, n) {
        let skip = 0, self = 0, act = 0;
        for (let i = 0; i < (n || 100); i++) {
          const r = tryAct(side || 'mine');
          if (!r) act++; else if (r.self != null) self++; else skip++;
        }
        return { act: act, skip: skip, self: self };
      },
      endTurn: function () { battle.busy = true; endOfTurn(); return true; },
      forceBusy: function () { battle.busy = true; battle.busyAt = 0; return true; },
      recover: function () { recoverStuckTurn('debug'); return true; },
      battleInfo: function () {
        const m = ensureMon();
        return {
          active: battle.active, busy: battle.busy, fx: battle.fxList.length, shake: battle.shake,
          enemy: battle.enemy ? { id: battle.enemy.id, no: battle.enemy.no, name: battle.enemy.name, hp: battle.enemy.hp, maxHp: battle.enemy.maxHp,
            st: battle.st && battle.st.enemy, badge: !!(battle.eSprite && battle.eSprite.userData.stBadge),
            badgeK: battle.eSprite && battle.eSprite.userData.stBadge && battle.st && battle.st.enemy ? battle.st.enemy.k : null } : null,
          mine: { id: m.id, name: m.name, hp: m.hp, maxHp: m.maxHp, st: battle.st && battle.st.mine,
            badge: !!(battle.pSprite && battle.pSprite.userData.stBadge) },
          hud: {
            est: (document.getElementById('bt-est') || {}).getAttribute && document.getElementById('bt-est').getAttribute('data-st'),
            mst: (document.getElementById('bt-mst') || {}).getAttribute && document.getElementById('bt-mst').getAttribute('data-st')
          }
        };
      },
      fxTest: function (type, boosted, power, name) { return attackFx(type || '불꽃', !!boosted, battle.pSprite, battle.eSprite, [name || '테스트', power == null ? 40 : power]); },
      perf: function () {
        if (!G || G.fallback) return null;
        const i = G.renderer.info;
        return {
          ema: G.perf ? +G.perf.ema.toFixed(1) : null, tier: G.perf ? G.perf.tier : null,
          pr: G.renderer.__pr, calls: i.render.calls, tris: i.render.triangles,
          geos: i.memory.geometries, tex: i.memory.textures, progs: i.programs ? i.programs.length : null,
          shadow: G.renderer.shadowMap.enabled, shadowSize: G.sun ? G.sun.shadow.mapSize.x : null,
          chunks: TCH.size, trees: W.trees.length, rocks: W.rocks.length
        };
      },
      render: function () { if (G && G.renderer) { G.renderer.render(G.scene, G.camera); return true; } return false; },
      resizeFix: function () { if (!G) return false; E3D.resize(G); G.renderer.render(G.scene, G.camera); return { size: [G.renderer.domElement.width, G.renderer.domElement.height], aspect: G.camera.aspect }; },
      /* 무거운 메시 상위 N개 — 삼각형·인스턴스 수 확인 및 최적화 검증용 */
      heavy: function (top) {
        const out = [];
        if (!worldRoot) return out;
        worldRoot.traverse(function (o) {
          if (!o.isMesh || !o.geometry) return;
          const g = o.geometry;
          const tri = (g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0)) / 3;
          const n = o.isInstancedMesh ? o.count : 1;
          out.push({ name: o.name || (o.parent && o.parent.name) || o.type, inst: n, tri: Math.round(tri), total: Math.round(tri * n) });
        });
        out.sort(function (a, b) { return b.total - a.total; });
        return out.slice(0, top || 12);
      },
      rendererId: function () { return G && G.renderer ? G.renderer.domElement.parentElement.id + ':' + G.renderer.info.render.calls : null; },
      sceneInfo: function () {
        if (!G) return null;
        return {
          fallback: !!G.fallback, kids: G.scene.children.length,
          cam: G.camera.position.toArray(), aspect: G.camera.aspect, fov: G.camera.fov,
          fog: G.scene.fog ? { col: G.scene.fog.color.getHex(), near: G.scene.fog.near, far: G.scene.fog.far } : null,
          battleKids: battle.scene ? battle.scene.children.length : -1,
          battleParent: !!(battle.scene && battle.scene.parent === G.scene),
          calls: G.renderer ? G.renderer.info.render.calls : -1,
          rootVis: worldRoot ? worldRoot.visible : null,
          pPos: battle.pSprite ? battle.pSprite.position.toArray() : null,
          ePos: battle.eSprite ? battle.eSprite.position.toArray() : null,
          spMap: !!(battle.eSprite && battle.eSprite.userData.sprite && battle.eSprite.userData.sprite.material && battle.eSprite.userData.sprite.material.map),
          canvas: G.renderer && G.renderer.domElement ? [G.renderer.domElement.width, G.renderer.domElement.height] : null,
          bg: G.scene.background ? (G.scene.background.isColor ? 'color:' + G.scene.background.getHex() : 'tex:' + (G.scene.background.image ? G.scene.background.image.width + 'x' + G.scene.background.image.height : '?')) : 'none',
          visible: battle.scene ? battle.scene.visible : null,
          ground: (function () {
            if (!battle.scene) return null;
            const g = battle.scene.children[0];
            return { type: g.type, vis: g.visible, pos: g.position.toArray(), scale: g.scale.toArray(), mat: g.material ? g.material.type : null, col: g.material && g.material.color ? g.material.color.getHex() : null };
          })(),
          sceneVis: G.scene.children.map(function (c) { return (c.name || c.type) + (c.visible ? '' : '(hidden)'); })
        };
      },
      fxTypes: function () { return Object.keys(FX_STYLE); },
      /* 배틀 스프라이트가 실제로 씬에 있고 보이는지 — 사라짐 검증용 */
      sprInfo: function () {
        const sc = battle.scene;
        function info(g) {
          if (!g) return null;
          const sp = g.userData && g.userData.sprite;
          return {
            inScene: !!sc && g.parent === sc, vis: g.visible !== false,
            map: !!(sp && sp.material && sp.material.map),
            op: sp && sp.material ? sp.material.opacity : null,
            pos: g.position.toArray().map(function (v) { return +v.toFixed(2); })
          };
        }
        return { scene: !!sc, kids: sc ? sc.children.length : -1, p: info(battle.pSprite), e: info(battle.eSprite), enemy: battle.enemy ? battle.enemy.name : null };
      },
      quizGameId: function () { return 'violet'; },
      fxClear: function () {
        /* 돌진은 포켓몬 자체를 움직이는 연출이므로 씬에서 지우지 않고 위치만 되돌린다 */
        battle.fxList.forEach(function (f) {
          if (!f || !f.obj) return;
          if (f.kind === 'lunge') { if (f.grpBase) f.obj.position.copy(f.grpBase); return; }
          if (f.obj.parent) f.obj.parent.remove(f.obj);
          if (f.ownMat && f.obj.material && f.obj.material.dispose) f.obj.material.dispose();
          if (f.ownGeo && f.obj.geometry && f.obj.geometry.dispose) f.obj.geometry.dispose();
        });
        battle.fxList = []; return true;
      },
      viewSpan: function () {
        const s = E3D.groundSpan(G, terrainObj, { x: cam.x, y: P.y, z: cam.z, look: 1.0 }, LOOK, LOOK.dist);
        return s ? { w: s.w, d: s.d, dist: LOOK.dist } : null;
      }
    }
  };
  function winBatch() { winBattle(); }

  /* 26차 검증용 — 메인 스토리 단계·NPC 파티 수·상태창·사진 */
  window.V3DBG = {
    /* ══════════ 7C 검증용 — 바이올렛 배틀 손맛(히트스톱·줌인·파티클 궤적·대기 숨쉬기) ══════════ */
    b7c: {
      state: function () {
        return { active: !!(battle && battle.active), busy: !!(battle && battle.busy),
          hitstop: +(battle.hitstop || 0).toFixed(3), zoom: +(battle.zoom || 0).toFixed(3), zoomGoal: +(battle.zoomGoal || 0).toFixed(3),
          fx: battle.fxList ? battle.fxList.length : 0,
          fxKinds: (battle.fxList || []).reduce(function (a, f) { a[f.kind] = (a[f.kind] || 0) + 1; return a; }, {}),
          pScale: battle.pSprite ? [+battle.pSprite.scale.x.toFixed(3), +battle.pSprite.scale.y.toFixed(3)] : null,
          eScale: battle.eSprite ? [+battle.eSprite.scale.x.toFixed(3), +battle.eSprite.scale.y.toFixed(3)] : null,
          cam: G ? [+G.camera.position.x.toFixed(2), +G.camera.position.y.toFixed(2), +G.camera.position.z.toFixed(2)] : null,
          moves: (PS.mon && PS.mon.moves || []).map(function (m) { return m[0] + ':' + (m[1] || 0); }),
          enemy: battle.enemy ? { name: battle.enemy.name, hp: battle.enemy.hp, max: battle.enemy.maxHp } : null };
      },
      move: function (i, boosted) {
        if (!battle.active) return null;
        const mv = (PS.mon.moves || [])[i | 0]; if (!mv) return null;
        battle.busy = false; performMove(mv, boosted !== false); return mv[0];
      },
      moveNamed: function (name, boosted) {
        if (!battle.active) return null;
        battle.busy = false; performMove([name, 85], boosted !== false); return name;
      },
      tera: function () {
        if (!battle.active) return false;
        try { v3Ensure5(); } catch (e) { }
        PS.teraUnlock = true;
        if (battle.tera.used) return 'used';
        battle.busy = false; terastallize(); return true;
      },
      enemyTurn: function () { if (!battle.active) return false; battle.busy = false; try { enemyTurnBody(); return true; } catch (e) { return '' + e; } },
      hp: function (ehp, mhp) {
        if (battle.enemy && ehp != null) battle.enemy.hp = Math.max(1, Math.min(battle.enemy.maxHp, ehp));
        if (PS.mon && mhp != null) PS.mon.hp = Math.max(1, Math.min(PS.mon.maxHp, mhp));
        try { updateBattleHUD(); } catch (e) { }
        return true;
      },
      unlock: function () { try { v3Ensure5(); } catch (e) { } PS.teraUnlock = true; return true; },
      fxState: function () {
        return { winMats: VIO_WIN_MATS.length, win0: VIO_WIN_MATS.length ? VIO_WIN_MATS[0].color.getHexString() : null, shadowMesh: !!VIO_FX.shadowMesh, shadows: VIO_FX.shadowMesh ? VIO_FX.shadowMesh.count : 0, dustMesh: !!VIO_FX.dustMesh,
          dustActive: (VIO_FX.dustPool || []).filter(function (p) { return p.life > 0; }).length, lastErr: VIO_FX.lastErr || null };
      },
      dustTest: function (n, life) { for (let i = 0; i < (n || 5); i++) vioFxSpawn(P.pos.x + (Math.random() - 0.5) * 0.4, W.hAt(P.pos.x, P.pos.z) + 0.1, P.pos.z + (Math.random() - 0.5) * 0.4, i % 2 ? 0xBDEBFF : 0xFFFFFF, (Math.random() - 0.5) * 0.8, 0.5 + Math.random() * 0.5, (Math.random() - 0.5) * 0.8, 0.06 + Math.random() * 0.04, life || 0.45); return this.fxState(); },
      shadowTest: function () { return this.fxState(); },
      skyNow: function (h) {
        if (!G || G.fallback) return false;
        const hh = (h != null) ? h : ((PS.timeMode === 'custom' && PS.customHour != null) ? PS.customHour : new Date().getHours());
        E3D.applySky(G, hh, { rain: PS.weather === 'rain', snow: PS.weather === 'snow', fog: PS.weather === 'fog' });
        try { vioWindowLightTick(hh); } catch (eW7c) { }
        return true;
      },
      sceneInfo: function () {
        const out = { big: [], cream: [], count: 0, children: battle.scene ? battle.scene.children.length : 0 };
        if (!battle.scene) return out;
        battle.scene.traverse(function (o) {
          out.count++;
          let rad = null, col = null;
          if (o.geometry) { try { o.geometry.computeBoundingSphere(); rad = +(o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z)).toFixed(2); } catch (e) { } }
          if (o.material && o.material.color) col = o.material.color.getHexString();
          const wp = new THREE.Vector3(); o.getWorldPosition(wp);
          const rec = { type: o.type, name: o.name || '', rad: rad, col: col, pos: [+wp.x.toFixed(1), +wp.y.toFixed(1), +wp.z.toFixed(1)], vis: o.visible, op: o.material ? o.material.opacity : null, geo: o.geometry ? o.geometry.type : null };
          if (rad != null && rad > 3) out.big.push(rec);
          if (col === 'fff6c0' || col === 'fffbe4' || (o.material && o.material.color && Math.abs(o.material.color.r - 1) < 0.01 && o.material.color.g > 0.9)) out.cream.push(rec);
        });
        out.outside = [];
        if (G && G.scene) {
          const walk = function (o, vis) {
            const v = vis && o.visible !== false;
            if (v && o.isMesh && o.geometry) {
              let rad = null; try { o.geometry.computeBoundingSphere(); rad = o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z); } catch (e) { }
              let inBattle = false; let p = o; while (p) { if (p === battle.scene) { inBattle = true; break; } p = p.parent; }
              if (!inBattle && rad != null && rad > 2.5) {
                const wp = new THREE.Vector3(); o.getWorldPosition(wp);
                out.outside.push({ name: o.name || '', geo: o.geometry.type, rad: +rad.toFixed(2), col: o.material && o.material.color ? o.material.color.getHexString() : null, pos: [+wp.x.toFixed(1), +wp.y.toFixed(1), +wp.z.toFixed(1)], parent: o.parent && o.parent.name || '' });
              }
            }
            for (let i = 0; i < (o.children || []).length; i++) walk(o.children[i], v);
          };
          walk(G.scene, true);
          out.outside = out.outside.slice(0, 30);
        }
        return out;
      }
    },
    /* 44차 검증용 — 배틀 상황별 실제 재생 배속·음정(센트).
       '패배·방어 실패'에 느려짐(rate<1)·저음(cents<0)이 없는지 확인한다. */
    cryTone: function (kind, id) {
      const mon = id || (ensureMon() || {}).id || 's1';
      const o = cryTone(kind || 'battle');
      const info = window.CRY && CRY.toneOf ? CRY.toneOf(mon, o) : null;
      return { kind: kind || 'battle', mon: mon, opts: o, play: info };
    },
    cryTones: function (id) {
      const out = {};
      ['battle', 'battleBoost', 'crit', 'hurt', 'faint', 'dodge'].forEach(function (k) { out[k] = window.V3DBG.cryTone(k, id).play; });
      return out;
    },
    state: function () {
      const m = ensureMon() || {};
      return {
        mainIdx: mainState().idx, mainLen: STORY.length, mainTitle: mainQuest() ? mainQuest().title : '',
        ending: !!PS.ending, deck: (PS.party || []).length, chapter: PS.chapter,
        enemyQueue: (battle && battle.queue ? battle.queue.length : 0),
        battleActive: !!(battle && battle.active), enemyName: battle.enemy ? battle.enemy.name : null,
        album: (PS.album || []).length, mon: { name: m.name, lv: m.lv, exp: m.exp || 0, hp: m.hp },
        story: STORY.map(function (q) { return { id: q.id, title: q.title, done: !!q.done() }; })
      };
    },
    openView: function (v) { openView(v); return curView; },
    /* NPC 배틀 체험 — 파티 수가 주인공 덱 수와 같은지 */
    npcBattle: function (name) {
      const a = (AUX_NPCS || []).find(function (x) { return x.name === (name || '학생 리나'); }) || AUX_NPCS[0];
      if (!a) return null;
      const n = { aux: a, name: a.name, lines: a.lines, quest: a.quest, role: a.role, battle: a.battle, heal: a.heal };
      auxDialog(n);
      return { name: a.name, deck: (PS.party || []).length };
    },
    advance: function () { return mainAdvance(); },
    /* 41차 검증용 — 야생 배틀을 바로 연다 */
    battle: function (id, lv) {
      const mid = id || 'pikachu';
      startBattle({ id: mid, lv: lv || 5, name: (spOf(mid) || {}).name || '피카츄', wild: true });
      return true;
    },
    endBattle: function () { try { endBattle(); } catch (e) { } return true; },
    /* 42차 검증용 — 엄마 대화·공략 로토무·가방·공략 모달 */
    talkNpc: function (name) {
      const n = INT.npcs.find(function (x) { return x.name === (name || '엄마'); });
      if (!n) return null;
      talkInterior(n); return n.name;
    },
    rotom: function () { return !!PS.rotomGuide; },
    guide: function (tab) { openGuideV3(tab); return VG.tab; },
    guideTab: function (tab) { VG.tab = tab || VG.tab; openGuideV3(VG.tab); return VG.tab; },
    guideTabs: function () { return V3_GUIDE.map(function (g) { return { id: g.id, t: g.t, len: g.h.length }; }); },
    guideOpen: function () { return !!(VG.el && VG.el.parentNode); },
    guideClose: function () { closeGuideV3(); return true; },
    openBag: function () { openView('bag'); return curView; },
    dialogActs: function () { const d = document.querySelector('.p3-dialog'); return d ? [...d.querySelectorAll('.dlg-acts button')].map(function (b) { return b.textContent; }) : null; },
    clickAct: function (lab) { const d = document.querySelector('.p3-dialog'); if (!d) return false; const b = [...d.querySelectorAll('.dlg-acts button')].find(function (x) { return x.textContent.indexOf(lab) >= 0; }); if (!b) return false; b.click(); return true; },
    photo: function () { return takePhotoV3(); },
    /* 42차 검증용 — 피크닉(음식 먹기)으로 포켓몬 소리가 나는지 */
    picnic: function () { try { picnic(); return true; } catch (e) { return String(e); } },
    /* 3단계-B 검증용 — 체육관 8곳·스타단 5곳·8장 관문 */
    gyms: function () { return V3_GYMS.slice(1).map(function (g) { return { id: g.id, name: g.name, leader: g.leader, type: g.type, lv: g.lv, badge: g.badge, sid: g.sid, ch: g.ch, gate: !!(PS.gymGate && PS.gymGate[V3_GYMS.indexOf(g)]) }; }); },
    stars: function () { return V3_STARS.slice(1).map(function (b) { return { id: b.id, name: b.name, squad: b.squad, boss: b.boss, lv: b.lv, sid: b.sid, ch: b.ch, gate: !!(PS.starGate && PS.starGate[V3_STARS.indexOf(b)]) }; }); },
    chapterGates: function () { return Object.keys(V3_CH_GATE).map(function (k) { return { ch: +k, name: V3_CH_GATE[k].name, sid: V3_CH_GATE[k].sid, n: V3_CH_GATE[k].n, passed: !!(PS.story && PS.story['chGate' + k]) }; }); },
    gymOpen: function (n) { gymPanel(n); return true; },
    starOpen: function (n) { starPanel(n); return true; },
    chapterGate: function (ch) { v3ChapterGate(ch); return true; },
    storyInfo: function () { const st = mainState(); const q = mainQuest(); return { idx: st.idx, len: STORY.length, title: q ? q.title : null, c: q ? q.c : null, ch: q ? q.ch : null, chapter: PS.chapter, badges: PS.badges, stars: PS.stars, elite: PS.elite, gyms: V3_GYMS.length - 1, starBases: V3_STARS.length - 1, buildings: (W.buildings || []).filter(function (b) { return /^(gym|star)\d$/.test(b.id); }).map(function (b) { return { id: b.id, x: b.tx, y: b.ty, w: b.w, h: b.h, kind: b.kind }; }) }; },
    setIdx: function (i) { const st = mainState(); st.idx = Math.max(0, Math.min(STORY.length - 1, i | 0)); save(); updateHUD(); return st.idx; },
    setStats: function (o) { Object.assign(PS, o || {}); save(); updateHUD(); return { badges: PS.badges, stars: PS.stars, elite: PS.elite, story: PS.story }; },
    /* 5단계 검증용 — 서브 이야기 12편 · 테라스탈 실습 · 난이도/경험치 · 반복 도전 */
    subList: function () { v3Ensure5(); return V3_SUBS.map(function (S0) { return { id: S0.id, title: S0.title, sid: S0.sid, stages: S0.st.length, done: v3SubProg(S0.id), gifts: S0.st.map(function (x) { return x.gift && x.gift.label; }) }; }); },
    subOpen: function () { return openV3Sub(); },
    subClose: function () { closeSubModal(); return true; },
    subStart: function (id) { v3SubNext(id); return true; },
    subStageGo: function (id, idx) { v3SubStageGo(id, idx); return true; },
    subState: function () { v3Ensure5(); return { done: Object.assign({}, PS.subStory), titles: (PS.subTitles || []).slice(), teraUnlock: PS.teraUnlock, teraTrain: Object.assign({}, PS.teraTrain) }; },
    teraMission: function () { v3TeraMissionStart(); return true; },
    expMul: function (a, b) { return v3ExpMul(a, b); },
    diffProbe: function (kind, lv, myLv) { return { kind: kind, def: V3_BATTLE_DIFF[kind] || null, expMul: v3ExpMul(myLv || 5, lv || 5) }; },
    battleDiff: function () { return battle.diff || null; },
    dailyRaid: function () { return v3DailyRaid(); },
    dailyRaidStart: function () { v3DailyRaidStart(); return true; },
    towerState: function () { v3Ensure5(); return Object.assign({}, PS.tower); },
    towerStart: function () { v3TowerStart(); return true; },
    weekTeam: function () { return v3WeekTeam(); },
    subCheck: function () { return { open: !!(V3SUB_EL && V3SUB_EL.parentNode), text: V3SUB_EL ? V3SUB_EL.innerText.slice(0, 400) : '' }; }
  };
})();
