/* 🏝️ 포코피아 3D — 200×200 오픈월드 생활 게임
   · Three.js 3D 섬: 바다·해변·호수·강·계단식 언덕·절벽·비탈길·다리
   · 10×10 카메라, 터치/클릭 이동 + D-pad + 키보드
   · 채집·낚시·잠수·곤충채집·농사·제작·요리·상점·의상실·박물관·안내소
   · 주민 10명 · 캠핑장 손님 · 숨은 NPC 12명 · 라프라스 섬 20곳 */
(function () {
  'use strict';

  const S = window.STORE, UI = window.UI, CAT = window.CAT, E3D = window.E3D;
  /* 이 파일은 마지막에 window.POKE(게임 API)를 덮어쓴다 — 그림 API 는 처음 상태로 붙잡아 둔다 */
  const ART = window.POKE;
  const esc = UI.esc;
  const SIZE = 500, CX = 250, CY = 250, SC = 2.5, SEA = 3.2, SAVE_KEY = 'poko3d.v3';
  /* SC: 200×200 으로 설계한 마을 배치를 500×500 으로 늘리는 배율(지형·길·건물 자리 모두 ×SC) */

  function $(s) { return document.querySelector(s); }
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function dist(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* ══════════ 상태 ══════════ */
  function defaultState() {
    return {
      v: 3, islandName: '포코피아 섬', playerName: '리코', gender: '여', protag: 'liko', ovTop: '', ovBot: '', ovShoe: '',
      charCreated: false, startEmote: '',
      skin: '#F7D9BE', face: 'round', eyeShape: 'big', eyeColor: '#2B2B33',
      noseShape: 'small', mouthShape: 'smile', hairColor: '#7E4C38', hairStyle: 'long',
      topColor: '#E4573D', botColor: '#3B5A8C', shoeColor: '#33343C', hatColor: '',
      level: 1, exp: 0, coins: 3200, stamina: 100, hp: 100, maxHp: 100,
      bag: [], bagSlots: 20, storage: [], storageMax: 50,
      equipped: {}, clothesOwned: [], tools: { net: 40, rod: 40, shovel: 40, axe: 40, pick: 40, can: 40 },
      dex: { insects: {}, plants: {}, sea: {}, trees: {} },
      museum: [], museumItems: [],
      farm: [], tilled: [], placed: [], facilities: [],
      villagers: ['naoha', 'twater', 'kuwass', 'pawmot', 'eevee'],
      campsite: { visitor: null, day: 0 },
      islandDay: 1, lastRealDay: '', daySeed: '',
      timeMode: 'sync', customDate: '', customHour: 9,
      recipes: {}, hiddenRecipes: [], cookRecipes: {}, cookHidden: [],
      missions: { house: 0, bridge: 0, facility: 0 },
      quests: {}, hiddenVisits: {}, palaces: {}, buffs: [],
      ground: [], stats: { gathered: 0, caught: 0, crafted: 0, cooked: 0, donated: 0 },
      weather: '', weatherDay: '', sky: 'clear',
      tutorial: 0, settings: { sound: true, shadow: true, difficulty: 'normal' },
      mail: { inbox: [], outbox: [], day: '' },
      houseFloors: 1, houseBasement: false, holdItem: null, status: null,
      bridges: [], ladders: [], starterKit: false,
      /* 22차 — 라프라스 선장 배: KST 날짜별 메인섬 출항 횟수(하루 2회)와 마지막 노래 */
      lapras: { day: '', n: 0, song: -1 },
      interiors: {}, wallpaper: '', flooring: '',
      /* 26차 — 포켓몬 친구(채용)·맡긴 일, 사진 앨범, 내가 지은 건물·건축 편집·토목공사 기록, 진행 중인 공사 */
      friends: [], sortKind: '쓰레기', album: [], town: [], edits: {}, terra: [], buildJob: null,
      /* 38차 — 어지르기/분류하기 실제 동작 상태(분류 작업·모인 더미·자동 어지르기) */
      sortJob: null, sortPiles: [], scatterAuto: false, litterKind: '깡통', litterDest: 'home', litterMon: null,
      /* 26차 28번 — 기술별 숙련도(사용 횟수)와 진화 단계(★1~★5) */
      skillBook: {}
    };
  }
  let PS = null;
  /* 22차 — 저장하지 않은 변경이 있는지. true 면 화면·메모리만 바뀐 상태이고
     localStorage(세이브 파일)에는 아직 쓰지 않았다는 뜻이다. */
  let DIRTY = false;
  let WORLD_SIG = '';   /* 마지막으로 읽거나 저장한 상태의 세계 서명 */

  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const o = JSON.parse(raw);
        const d = defaultState();
        PS = Object.assign(d, o);
        PS.dex = Object.assign(d.dex, o.dex || {});
        PS.bag = o.bag || []; PS.storage = o.storage || [];
        PS.stats = Object.assign(d.stats, o.stats || {});
        PS.missions = Object.assign(d.missions, o.missions || {});
        PS.tools = Object.assign(d.tools, o.tools || {});
        PS.campsite = Object.assign(d.campsite, o.campsite || {});
        PS.settings = Object.assign(d.settings, o.settings || {});
        // 캐릭터 만들기 화면이 생기기 전의 저장은 이미 주인공이 있으니 다시 만들지 않는다
        if (o.charCreated === undefined) PS.charCreated = !!(o.tutorial || (o.level || 1) > 1 || (o.islandDay || 1) > 1);
        /* 예전 기본 머리색(자줏빛)은 새 기본값(갈색)으로 — 꾸미기에서 직접 고른 색은 그대로 둔다 */
        if (!o.hairTouched && PS.hairColor === '#6B4A78') PS.hairColor = '#7E4C38';
        PS.villagers = uniqueVillagers(Array.isArray(o.villagers) ? o.villagers : d.villagers);
        return;
      }
    } catch (e) { }
    PS = defaultState();
    PS.villagers = uniqueVillagers(PS.villagers);
  }
  /* 주민은 같은 포켓몬이 두 번 들어가지 않게(집도 한 채씩) — 저장된 목록·초대 모두 여기를 거친다.
     (이 함수는 모듈 초기화 중 — VILLAGER_POOL 이 아직 만들어지기 전 — 에도 불릴 수 있다) */
  function uniqueVillagers(list) {
    let pool = null;
    try { pool = VILLAGER_POOL; } catch (e) { pool = null; }
    const out = [];
    (list || []).forEach(function (id) {
      if (typeof id !== 'string') return;
      if (out.indexOf(id) >= 0) return;
      if (pool && !pool.some(function (v) { return v.id === id; })) return;
      out.push(id);
    });
    return out.slice(0, 10);
  }
  function saveState() {
    try { if (PS) recipeMissionTick(); } catch (e) { }
    /* 22차 — 💾 저장하기 / 저장하고 나가기를 누르기 전에는 localStorage 에 쓰지 않는다.
       메모리(PS)만 바뀌고, 저장하지 않고 나가면 다음 입장 때 직전 저장본으로 돌아간다.
       (3D 오브젝트(obj)는 저장하지 않는다 — THREE 객체는 부모·자식 참조가 얽혀 있어
        JSON 으로 만들면 순환 참조로 저장이 통째로 실패한다. 놓은 다리·사다리는
        좌표만 남기고, 불러올 때 rebuildBuilt() 가 다시 세운다.) */
    DIRTY = true;
  }
  /* 명시적 저장 — 이때만 세이브 파일을 쓴다 */
  function commitState() {
    try { if (PS) recipeMissionTick(); } catch (e) { }
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(PS, function (k, v) {
        return (v && v.isObject3D) ? undefined : v;
      }));
      DIRTY = false;
      try { WORLD_SIG = worldSig(); } catch (e) { }
    } catch (e) { }
  }

  /* ══════════ 노이즈 ══════════ */
  let PERM = null;
  function initNoise(seed) {
    let s = seed >>> 0;
    const p = new Uint8Array(512);
    const arr = [];
    for (let i = 0; i < 256; i++) arr.push(i);
    for (let i = 255; i > 0; i--) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const j = s % (i + 1);
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    for (let i = 0; i < 512; i++) p[i] = arr[i & 255];
    PERM = p;
  }
  function fade(t) { return t * t * (3 - 2 * t); }
  function grad2(h, x, y) {
    switch (h & 3) {
      case 0: return x + y; case 1: return -x + y; case 2: return x - y; default: return -x - y;
    }
  }
  function noise2(x, y) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x), yf = y - Math.floor(y);
    const u = fade(xf), v = fade(yf);
    const aa = PERM[PERM[X] + Y], ab = PERM[PERM[X] + Y + 1];
    const ba = PERM[PERM[X + 1] + Y], bb = PERM[PERM[X + 1] + Y + 1];
    const l1 = grad2(aa, xf, yf) * (1 - u) + grad2(ba, xf - 1, yf) * u;
    const l2 = grad2(ab, xf, yf - 1) * (1 - u) + grad2(bb, xf - 1, yf - 1) * u;
    return (l1 * (1 - v) + l2 * v) * 0.7;
  }
  function fbm(x, y, oct) {
    let a = 1, f = 1, sum = 0, norm = 0;
    for (let i = 0; i < (oct || 4); i++) { sum += noise2(x * f, y * f) * a; norm += a; a *= 0.5; f *= 2; }
    return sum / norm;
  }

  /* ══════════ 월드 ══════════ */
  const T = { DEEP: 0, SEA: 1, SHORE: 2, SAND: 3, GRASS: 4, MEADOW: 5, FLOWER: 6, FOREST: 7, ROCK: 8, PATH: 9, PLAZA: 10, FARM: 11, SNOW: 12, RIVER: 13, LAKE: 14, CLIFF: 15 };
  const TYPE_COLOR = {
    0: 0x14456e, 1: 0x2a7fb8, 2: 0x64bcdc, 3: 0xf0dda6, 4: 0x77c256, 5: 0x8ad06a, 6: 0x9ad86e,
    7: 0x4e9a48, 8: 0x9a9488, 9: 0xd8c49a, 10: 0xe6dfd0, 11: 0x4A2A12, 12: 0xeef4f8, 13: 0x3f9ad0, 14: 0x4aa8d8, 15: 0x8a8478
  };
  const W = {
    type: new Uint8Array(SIZE * SIZE), h: new Float32Array(SIZE * SIZE),
    ramp: new Uint8Array(SIZE * SIZE), block: new Uint8Array(SIZE * SIZE),
    buildings: [], trees: [], rocks: [], flowers: [], farmPlots: []
  };
  W.at = function (x, y) { return (x >= 0 && y >= 0 && x < SIZE && y < SIZE) ? y * SIZE + x : -1; };
  W.typeAt = function (x, y) { const i = W.at(x | 0, y | 0); return i < 0 ? T.DEEP : W.type[i]; };
  W.hAt = function (x, y) { const i = W.at(x | 0, y | 0); return i < 0 ? 0 : W.h[i]; };
  W.isWater = function (x, y) { const t = W.typeAt(x, y); return t === T.DEEP || t === T.SEA || t === T.RIVER || t === T.LAKE; };
  W.isDeep = function (x, y) { return W.typeAt(x, y) === T.DEEP || W.typeAt(x, y) === T.LAKE && W.hAt(x, y) < SEA - 0.6; };

  const BUILD_PLAN = [
    { id: 'home', name: '재민이의 집', x: -12, y: 2, w: 4, h: 4, kind: 'home', color: '#F2D9B0', roof: '#C8603E', icon: '🏠' },
    { id: 'info', name: '안내소', x: 4, y: -12, w: 4, h: 4, kind: 'info', color: '#F2E2C0', roof: '#4FA86B', icon: '🏛️', shape: 'dome' },
    { id: 'shop', name: '나모상점', x: 14, y: -1, w: 4, h: 4, kind: 'shop', color: '#FBE7B0', roof: '#E8A03C', icon: '🏪' },
    { id: 'boutique', name: '두님 의상실', x: 1, y: 15, w: 4, h: 4, kind: 'boutique', color: '#F6D8EA', roof: '#C87AB0', icon: '👗' },
    /* 20차 21번 — 박물관을 가로 3배 이상(5 → 15)으로 넓힌다 */
    { id: 'museum', name: '박물관', x: 14, y: 9, w: 15, h: 4, kind: 'museum', color: '#DDE8F2', roof: '#5A7AA8', icon: '🏛️' },
    { id: 'camp', name: '캠핑장', x: -18, y: -12, w: 4, h: 4, kind: 'camp', color: '#CFE8C0', roof: '#E2703A', icon: '🏕️' },
    { id: 'dock', name: '선착장', x: 24, y: 22, w: 4, h: 3, kind: 'dock', color: '#C8B090', roof: '#8A6A4A', icon: '⛵' },
    { id: 'plaza', name: '광장', x: -3, y: -2, w: 6, h: 5, kind: 'plaza', color: '#E6DFD0', roof: '', icon: '🎪' }
  ];
  /* 주민 집 10채 — 광장 둘레에 세운다(집 구경 목적지) */
  const VHOME_PLAN = [];
  (function () {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i / 10 * Math.PI * 2;
      const r = (17 + (i % 2) * 2.5);
      VHOME_PLAN.push({
        id: 'vh' + i, slot: i, name: '이웃 집', kind: 'vhome',
        x: Math.round(Math.cos(a) * r) - 1, y: Math.round(Math.sin(a) * r) - 1,
        w: 3, h: 3, color: ['#EFE0C8', '#F6E6D8', '#E6F0E8', '#F8EEF4', '#EAF0F8'][i % 5],
        roof: ['#C86A5A', '#5A8AC8', '#6AA86A', '#C89A4A', '#9A6AB0'][i % 5], icon: '🏡',
        /* 20차 21번 — 이웃 집도 돔·하트·별·원통·둥근 모양으로 섞는다 */
        shape: ['dome', 'heart', 'round', 'star', 'cyl'][i % 5]
      });
    }
  })();

  function worldKey(x, y) { return 'poko3d.' + x + '.' + y; }

  function genWorld() {
    initNoise(20261130);
    const cx = CX / SC, cy = CY / SC;   /* 설계 좌표(200 기준)의 섬 중심 = 100,100 */
    const types = W.type, hs = W.h;
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const i = y * SIZE + x;
        const u = x / SC, v = y / SC;
        const dx = (u - cx) / 96, dy = (v - cy) / 92;
        const d = Math.sqrt(dx * dx + dy * dy);
        let e = fbm(u * 0.022, v * 0.022, 4) * 0.9 + 0.5;
        // 해안선: 섬 가장자리로 갈수록 낮아짐
        e -= Math.pow(Math.max(0, d - 0.28) * 1.35, 1.9);
        // 산맥
        const mnt = fbm(u * 0.012 + 40, v * 0.012 - 20, 3);
        e += Math.max(0, mnt) * 0.7 * Math.max(0, 1 - d * 0.9);
        // 높은 봉우리(설산·절벽)
        const ridge = Math.max(0, mnt - 0.16);
        e += ridge * ridge * 3.0 * Math.max(0, 1 - d * 0.82);
        e = clamp(e, 0, 2.1);
        const level = e < 0.18 ? -3 : e < 0.26 ? -1 : e < 0.34 ? -0.4 : Math.min(5, Math.floor((e - 0.32) * 7));
        let h;
        if (level < 0) h = SEA - (level < -2 ? 2.6 : level < -1 ? 1.3 : 0.4);
        else h = 3.65 + level * 1.9 + (e - 0.32) * 0.6;
        hs[i] = h;
        let t;
        if (h < SEA - 1.8) t = T.DEEP;
        else if (h < SEA - 0.15) t = T.SEA;
        else if (h < SEA + 0.35) t = T.SHORE;
        else if (h < SEA + 0.95) t = T.SAND;
        else if (level >= 5) t = T.ROCK;
        else if (level >= 3) t = T.SNOW;
        else if (level === 2 && fbm(u * 0.06 + 9, v * 0.06, 2) > 0.28) t = T.ROCK;
        else {
          const f = fbm(u * 0.05 + 100, v * 0.05 - 30, 3);
          t = f > 0.22 ? T.FOREST : f > 0.06 ? T.MEADOW : f > -0.05 ? T.GRASS : T.FLOWER;
        }
        types[i] = t;
      }
    }
    // 완만한 언덕
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const i = y * SIZE + x, t = types[i];
        if (t !== T.GRASS && t !== T.MEADOW && t !== T.FLOWER && t !== T.FOREST) continue;
        const bump = fbm(x / SC * 0.045 + 300, y / SC * 0.045 - 120, 2);
        if (bump > 0.14) hs[i] += (bump - 0.14) * 3.4;
      }
    }
    // 웅덩이 8곳
    const pr = mulberry32(3131);
    for (let k = 0; k < 8; k++) {
      const px = Math.round((cx + (pr() - 0.5) * 120) * SC), py = Math.round((cy + (pr() - 0.5) * 110) * SC);
      const rr = Math.round((2 + Math.floor(pr() * 2)) * SC * 0.8);
      for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) {
        if (x * x + y * y > rr * rr) continue;
        const i = W.at(px + x, py + y); if (i < 0) continue;
        if (hs[i] < SEA + 0.9) continue;
        types[i] = T.LAKE; hs[i] = SEA - 0.30 - (1 - Math.sqrt(x * x + y * y) / rr) * 0.7;
      }
    }
    // 협곡
    for (let y = 0; y < SIZE; y++) {
      const bx = cx * SC + 34 * SC + Math.sin(y / SC * 0.036) * 20 * SC + Math.sin(y / SC * 0.011) * 7 * SC;
      for (let w = -10; w <= 10; w++) {
        const x = Math.round(bx + w);
        const i = W.at(x, y); if (i < 0) continue;
        if (Math.abs(w) <= 3) {
          types[i] = T.RIVER; hs[i] = SEA - 1.1;
        } else if (Math.abs(w) <= 6) {
          hs[i] = Math.min(hs[i], SEA + 0.6); types[i] = Math.abs(w) >= 5 ? T.ROCK : types[i];
        } else if (Math.abs(w) <= 8) {
          if (hs[i] > SEA + 1.2) types[i] = T.ROCK;
        }
      }
    }
    // 강
    for (let y = 0; y < SIZE; y++) {
      const bx = cx * SC - 28 * SC + Math.sin(y / SC * 0.045) * 18 * SC + Math.sin(y / SC * 0.013) * 9 * SC;
      for (let w = -3; w <= 3; w++) {
        const x = Math.round(bx + w);
        const i = W.at(x, y); if (i < 0) continue;
        if (hs[i] < SEA + 2.2 && hs[i] > SEA - 0.2) continue;
        types[i] = T.RIVER; hs[i] = Math.min(hs[i], SEA - 0.25);
      }
    }
    // 호수 3곳
    [[cx + 26, cy - 24, 7], [cx - 34, cy + 20, 6], [cx + 30, cy + 30, 5]].forEach(function (L) {
      const lx = Math.round(L[0] * SC), ly = Math.round(L[1] * SC), R = Math.round(L[2] * SC * 0.8);
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        if (x * x + y * y > R * R) continue;
        const i = W.at(lx + x, ly + y); if (i < 0) continue;
        if (hs[i] < SEA) continue;
        types[i] = T.LAKE; hs[i] = SEA - 0.35 - (1 - Math.sqrt(x * x + y * y) / R) * 0.8;
      }
    });
    // 중앙 마을 평탄화 (설계 52×40 → 월드)
    flattenArea(Math.round((cx - 24) * SC), Math.round((cy - 18) * SC), Math.round(52 * SC), Math.round(40 * SC), 4.0);
    // 건물 자리
    BUILD_PLAN.forEach(function (b) {
      const bx = Math.round(CX + b.x * SC), by = Math.round(CY + b.y * SC);
      const bw = Math.max(3, Math.round(b.w * 1.15)), bh = Math.max(3, Math.round(b.h * 1.15));
      b.tx = bx; b.ty = by; b.bw = bw; b.bh = bh;
      flattenArea(bx, by, bw + 2, bh + 2, 4.0);
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
        const i = W.at(bx + x, by + y); if (i < 0) continue;
        types[i] = b.kind === 'plaza' ? T.PLAZA : T.PATH;
      }
      b.w = bw; b.h = bh;
      b.cx = bx + bw / 2; b.cy = by + bh / 2;
      W.buildings.push(b);
    });
    // 주민 집
    const vhomeCount = Math.max(0, Math.min(VHOME_PLAN.length, (PS.villagers || []).length));
    VHOME_PLAN.forEach(function (b, vi) {
      const bx = Math.round(CX + b.x * SC), by = Math.round(CY + b.y * SC);
      const bw = Math.max(3, Math.round(b.w * 1.15)), bh = Math.max(3, Math.round(b.h * 1.15));
      b.tx = bx; b.ty = by;
      flattenArea(bx, by, bw + 2, bh + 2, 4.0);
      for (let yy = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++) {
        const i = W.at(bx + xx, by + yy); if (i < 0) continue;
        types[i] = T.PATH;
      }
      b.w = bw; b.h = bh;
      b.cx = bx + bw / 2; b.cy = by + bh / 2;
      if (vi < vhomeCount) W.buildings.push(b);
    });
    /* 26차 — 내가 지은 건물과 건축 편집(색·외형·증축)을 세계에 반영 */
    (PS.town || []).forEach(function (t, ti) {
      const bx = Math.round(CX + t.x * SC), by = Math.round(CY + t.y * SC);
      const bw = Math.max(3, Math.round(t.w * 1.15)), bh = Math.max(3, Math.round(t.h * 1.15));
      flattenArea(bx, by, bw + 2, bh + 2, 4.0);
      for (let yy = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++) {
        const i = W.at(bx + xx, by + yy); if (i >= 0) types[i] = T.PATH;
      }
      W.buildings.push({
        id: t.id || ('town' + ti), name: t.name || '내가 지은 집', kind: 'custom', x: t.x, y: t.y,
        w: bw, h: bh, color: t.color, roof: t.roof, icon: t.icon || '🏠', shape: t.shape || 'box',
        tx: bx, ty: by, cx: bx + bw / 2, cy: by + bh / 2
      });
    });
    Object.keys(PS.edits || {}).forEach(function (id) {
      const b = W.buildings.find(function (x) { return x.id === id; });
      const e = PS.edits[id]; if (!b || !e) return;
      if (e.color) b.color = e.color;
      if (e.roof) b.roof = e.roof;
      if (e.shape) b.shape = e.shape;
      if (e.w && e.h && b.kind !== 'plaza') {
        const bw = Math.max(3, Math.round(e.w * 1.15)), bh = Math.max(3, Math.round(e.h * 1.15));
        if (bw !== b.w || bh !== b.h) {
          b.tx = Math.round(b.cx - bw / 2); b.ty = Math.round(b.cy - bh / 2);
          b.w = bw; b.h = bh; b.cx = b.tx + bw / 2; b.cy = b.ty + bh / 2;
          flattenArea(b.tx, b.ty, bw + 2, bh + 2, 4.0);
          for (let yy = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++) {
            const i = W.at(b.tx + xx, b.ty + yy); if (i >= 0) types[i] = T.PATH;
          }
        }
      }
    });
    // 길: 광장 ↔ 각 건물, 선착장
    const pz = W.buildings.find(function (b) { return b.kind === 'plaza'; });
    W.buildings.forEach(function (b) {
      if (b.kind === 'plaza') return;
      road(pz.cx, pz.cy + 2, b.cx, b.cy + b.h / 2 + 1);
    });
    road(pz.cx + 4, pz.cy + 4, CX + 20 * SC, CY + 21 * SC);
    makeRamps();
    // 숲·바위·꽃 배치 — 500×500 이라 타일당 확률을 1/SC² 로 낮춰 총량을 맞춘다
    const tr = mulberry32(4242);
    const dn = 1 / (SC * SC);
    /* 20차 24번 — 건물 정문 앞 4칸은 나무·바위·꽃을 놓지 않아 입구를 가리지 않는다 */
    W.doors = W.buildings.map(function (b) { return { x: b.cx, z: b.ty + b.h + 1.2, r: 4.2 }; });
    W.nearDoor = function (x, z) {
      for (let i = 0; i < W.doors.length; i++) { const d = W.doors[i]; if (Math.hypot(x - d.x, z - d.z) < d.r) return true; }
      return false;
    };
    /* 29차 — 현관 베란다·푯말이 서는 앞마당(직사각형)도 비운다.
       모양 건물은 몸체가 둥글게 퍼져 문 앞이 좁아 나무·풀숲이 가리기 쉬웠다. */
    W.entries = W.buildings.map(function (b) {
      if (b.kind === 'plaza') return null;
      const fz = b.cy + (b.h * 0.86) / 2;
      const hw = (b.w * 0.86) / 2 + 1.9;
      return { x0: b.cx - hw, x1: b.cx + hw, z0: fz - 0.6, z1: fz + 3.6 };
    }).filter(Boolean);
    W.inEntry = function (x, z) {
      for (let i = 0; i < W.entries.length; i++) {
        const e = W.entries[i];
        if (x >= e.x0 && x <= e.x1 && z >= e.z0 && z <= e.z1) return true;
      }
      return false;
    };
    for (let y = 2; y < SIZE - 2; y++) {
      for (let x = 2; x < SIZE - 2; x++) {
        const i = y * SIZE + x, t = types[i];
        if (W.nearDoor(x + 0.5, y + 0.5)) continue;
        if (W.inEntry(x + 0.5, y + 0.5)) continue;
        if (t === T.FOREST && tr() < 0.55 * dn * 2.2) W.trees.push({ x: x + 0.2 + tr() * 0.6, y: y + 0.2 + tr() * 0.6, kind: 0 });
        else if (t === T.MEADOW && tr() < 0.06 * dn * 2.2) W.trees.push({ x: x + 0.3 + tr() * 0.4, y: y + 0.3 + tr() * 0.4, kind: tr() < 0.15 ? 1 : 0 });
        else if (t === T.ROCK && tr() < 0.35 * dn * 2.2) W.rocks.push({ x: x + 0.5, y: y + 0.5, s: 0.5 + tr() * 0.7 });
        else if (t === T.FLOWER && tr() < 0.30 * dn * 2.2) W.flowers.push({ x: x + 0.5, y: y + 0.5, c: tr() });
      }
    }
    // 통행 막힘: 건물·바위
    W.buildings.forEach(function (b) {
      if (b.kind === 'plaza') return;
      for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
        const i = W.at(Math.round(b.tx + x), Math.round(b.ty + y)); if (i >= 0) W.block[i] = 1;
      }
    });
    W.rocks.forEach(function (r) { const i = W.at(r.x, r.y); if (i >= 0) W.block[i] = 1; });
    /* 26차 — 토목공사로 바꾼 칸(물/육지·높이·바닥재)을 마지막에 덮어쓴다 */
    (PS.terra || []).forEach(function (e) {
      const i = W.at(e.x, e.y); if (i < 0) return;
      if (e.t != null) types[i] = e.t;
      if (e.h != null) hs[i] = e.h;
    });
    buildOuterIslands();
  }

  /* 라프라스가 데려다주는 20개 바깥섬 — 섬마다 기후·지형·생태계가 다르다.
     · 크기: 예전 반지름 4~6 → 14~18 (면적 약 9~12배, 체감 10배)
     · 청크(PCH 25타일)·인스턴스·컬링 위에 얹히므로 멀리 있으면 그리지 않는다 */
  const ISL_SPOTS = [];
  /* 섬별 생태계 — core/edge 지형, 나무·꽃·바위 밀도, 절벽 유무, 서식 포켓몬 타입,
     곤충 무리(bug), 식물 갈래(plant)가 모두 다르다. */
  const ISL_BIOME = [
    /* 0 별똥별섬 */ { theme: '별빛 밤섬', acc: T.FOREST, climate: '서늘한 밤', core: T.GRASS, edge: T.SAND, trees: 7, treeKind: 1, flowers: 24, rocks: 16, cliff: 1, hill: 1.5, types: ['고스트', '에스퍼', '얼음'], bug: ['반딧불', '나비', '거미'], plant: ['꽃'] },
    /* 1 타란튤라섬 */ { theme: '안개 숲섬', acc: T.FLOWER, climate: '안개·습함', core: T.FOREST, edge: T.GRASS, trees: 22, treeKind: 0, flowers: 6, rocks: 5, cliff: 0, hill: 0, types: ['벌레', '독', '풀'], bug: ['거미', '지네', '사마귀'], plant: ['꽃'] },
    /* 2 전갈섬 */ { theme: '붉은 사막섬', acc: T.ROCK, climate: '건조·더움', core: T.SAND, edge: T.SAND, trees: 2, treeKind: 1, flowers: 3, rocks: 14, cliff: 1, hill: 1.2, types: ['땅', '바위', '독'], bug: ['개미', '거미', '메뚜기'], plant: ['작물'] },
    /* 3 물고기섬 */ { theme: '잔잔한 물결섬', acc: T.FLOWER, climate: '온화·습함', core: T.MEADOW, edge: T.SAND, trees: 6, treeKind: 0, flowers: 14, rocks: 4, cliff: 0, hill: 0, types: ['물', '비행'], bug: ['잠자리', '하루살이', '수서곤충'], plant: ['수생식물'] },
    /* 4 과일섬 */ { theme: '달콤한 과수원섬', acc: T.FOREST, climate: '따뜻', core: T.MEADOW, edge: T.GRASS, trees: 20, treeKind: 1, flowers: 18, rocks: 3, cliff: 0, hill: 0, types: ['풀', '페어리'], bug: ['나비', '벌', '무당벌레'], plant: ['작물', '꽃'] },
    /* 5 바위섬 */ { theme: '바위·동굴섬', acc: T.CLIFF, climate: '건조·서늘', core: T.ROCK, edge: T.ROCK, trees: 1, treeKind: 0, flowers: 1, rocks: 46, cliff: 1, hill: 1.9, types: ['바위', '강철', '땅'], bug: ['개미', '지네'], plant: ['작물'] },
    /* 6 꽃섬 */ { theme: '사계절 꽃섬', acc: T.FOREST, climate: '온화', core: T.FLOWER, edge: T.MEADOW, trees: 8, treeKind: 1, flowers: 40, rocks: 2, cliff: 0, hill: 0, types: ['풀', '페어리'], bug: ['나비', '벌', '무당벌레'], plant: ['꽃'] },
    /* 7 작물섬 */ { theme: '풍요로운 농장섬', acc: T.FARM, climate: '따뜻', core: T.MEADOW, edge: T.GRASS, trees: 8, treeKind: 1, flowers: 12, rocks: 4, cliff: 0, hill: 0, types: ['풀', '땅'], bug: ['메뚜기', '귀뚜라미', '벌'], plant: ['작물'] },
    /* 8 곤충섬 */ { theme: '곤충 소리 숲섬', acc: T.FLOWER, climate: '습함', core: T.FOREST, edge: T.MEADOW, trees: 24, treeKind: 0, flowers: 20, rocks: 4, cliff: 0, hill: 0, types: ['벌레', '비행'], bug: ['매미', '사슴벌레', '풍뎅이'], plant: ['꽃'] },
    /* 9 바다생물섬 */ { theme: '산호초 섬', acc: T.MEADOW, climate: '따뜻한 바닷바람', core: T.SAND, edge: T.SAND, trees: 4, treeKind: 1, flowers: 6, rocks: 10, cliff: 0, hill: 0, types: ['물', '얼음'], bug: ['수서곤충', '잠자리', '달팽이'], plant: ['수생식물'] },
    /* 10 벚꽃섬 */ { theme: '꽃비 내리는 벚꽃섬', acc: T.FOREST, climate: '봄·꽃비', core: T.FLOWER, edge: T.MEADOW, trees: 12, treeKind: 1, flowers: 44, rocks: 1, cliff: 0, hill: 0, petal: 1, types: ['페어리', '풀', '노말'], bug: ['나비', '벌', '무당벌레'], plant: ['꽃'] },
    /* 11 두르보섬 */ { theme: '뜨개 공방섬', acc: T.FLOWER, climate: '서늘', core: T.MEADOW, edge: T.GRASS, trees: 12, treeKind: 0, flowers: 16, rocks: 3, cliff: 0, hill: 0, types: ['벌레', '페어리'], bug: ['나방', '나비', '벌'], plant: ['꽃'] },
    /* 12 나옹섬 */ { theme: '보물섬', acc: T.ROCK, climate: '건조한 바닷바람', core: T.SAND, edge: T.SAND, trees: 5, treeKind: 1, flowers: 8, rocks: 12, cliff: 1, hill: 1.0, types: ['노말', '고스트'], bug: ['개미', '거미'], plant: ['작물'] },
    /* 13 모으령섬 */ { theme: '동전 언덕섬', acc: T.ROCK, climate: '서늘', core: T.GRASS, edge: T.SAND, trees: 6, treeKind: 0, flowers: 10, rocks: 16, cliff: 1, hill: 1.3, types: ['고스트', '강철'], bug: ['개미', '지네'], plant: ['꽃'] },
    /* 14 피카츄섬 */ { theme: '번개 노을섬', acc: T.GRASS, climate: '폭풍·습함', core: T.MEADOW, edge: T.SAND, trees: 7, treeKind: 1, flowers: 14, rocks: 12, cliff: 1, hill: 1.1, types: ['전기', '비행'], bug: ['매미', '벌'], plant: ['꽃', '작물'] },
    /* 15 이브이섬 */ { theme: '다정한 숲섬', acc: T.FLOWER, climate: '온화', core: T.GRASS, edge: T.MEADOW, trees: 14, treeKind: 0, flowers: 18, rocks: 5, cliff: 0, hill: 0, types: ['노말', '페어리', '풀'], bug: ['나비', '다람쥐', '무당벌레'], plant: ['꽃'] },
    /* 16 라프라스섬 */ { theme: '노래하는 해변섬', acc: T.MEADOW, climate: '시원', core: T.SAND, edge: T.SAND, trees: 5, treeKind: 1, flowers: 6, rocks: 6, cliff: 0, hill: 0, types: ['물', '얼음', '비행'], bug: ['잠자리', '하루살이'], plant: ['수생식물'] },
    /* 17 설섬 */ { theme: '하얀 눈의 설섬', acc: T.SNOW, climate: '춥고 눈', core: T.SNOW, edge: T.SNOW, trees: 4, treeKind: 0, flowers: 1, rocks: 6, cliff: 1, hill: 1.1, types: ['얼음', '물', '노말'], bug: ['개미', '나방'], plant: ['작물'] },
    /* 18 나무섬 */ { theme: '나무만 가득한 나무섬', acc: T.FOREST, climate: '습함', core: T.FOREST, edge: T.GRASS, trees: 52, treeKind: 0, flowers: 2, rocks: 2, cliff: 0, hill: 0.4, types: ['풀', '벌레', '비행'], bug: ['사슴벌레', '풍뎅이', '매미'], plant: ['나무', '꽃'] },
    /* 19 야자나무섬 */ { theme: '야자나무 열대섬', acc: T.SAND, climate: '덥고 바람', core: T.SAND, edge: T.SAND, trees: 16, treeKind: 1, flowers: 3, rocks: 3, cliff: 0, hill: 0, types: ['물', '비행', '악'], bug: ['거미', '말벌', '달팽이'], plant: ['수생식물'] }
  ];
  function biomeOf(islId) {
    const spot = ISL_SPOTS.find(function (x) { return x.id === islId; });
    if (spot && spot.biome) return spot.biome;
    const idx = Math.max(0, CAT.islands.findIndex(function (x) { return x.id === islId; }));
    return ISL_BIOME[idx % ISL_BIOME.length];
  }
  /* 지금 서 있는 바깥섬의 생태계 (포코피아 본섬이면 null) */
  function hereBiome() {
    if (!PS || !PS.currentIsland) return null;
    return biomeOf(PS.currentIsland);
  }
  /* 섬마다 다른 기능의 건물 — 스튜디오·벽지 상점·요리/제작 레시피 상점 등 (20차 16번) */
  const ISL_FEATURE = {
    1: { kind: 'studio', name: '바닷가 스튜디오', color: '#F2E6F8', roof: '#8A5AB0', icon: '🎬' },
    4: { kind: 'cookshop', name: '과일 요리 레시피 상점', color: '#FBE7C8', roof: '#E08A3C', icon: '🍳' },
    6: { kind: 'wallshop', name: '꽃벽지 상점', color: '#F8E0EA', roof: '#C87AB0', icon: '🧱' },
    8: { kind: 'craftshop', name: '곤충 제작 레시피 상점', color: '#E8F2D8', roof: '#6A9A4A', icon: '🔨' },
    10: { kind: 'studio', name: '벚꽃 스튜디오', color: '#FBE4EE', roof: '#D06A94', icon: '🎬' },
    12: { kind: 'wallshop', name: '바위 벽지 상점', color: '#E6E8EC', roof: '#6A7480', icon: '🧱' },
    15: { kind: 'cookshop', name: '숲 요리 레시피 상점', color: '#EAF6DC', roof: '#5A9A48', icon: '🍳' }
  };
  function buildOuterIslands() {
    CAT.islands.forEach(function (isl, idx) {
      const bio = ISL_BIOME[idx % ISL_BIOME.length];
      const a = idx / CAT.islands.length * Math.PI * 2 + 0.35;
      /* 20차 19번 — 라프라스로만 갈 수 있게 훨씬 멀리(본섬 해안에서 20~40칸 바다 건너) */
      const rad = (92 + (idx % 4) * 3) * SC * 0.92;
      const cx2 = Math.round(CX + Math.cos(a) * rad), cy2 = Math.round(CY + Math.sin(a) * rad);
      /* 10배 확장 — 반지름 14·16·18 (예전 4~6) */
      const r = 14 + (idx % 3) * 2;
      const baseH = 4.0, hill = bio.hill || 0;
      /* 비탈길 방향(남쪽) — 절벽섬도 걸어 올라갈 길은 하나 둔다 */
      const rampDir = Math.PI / 2;
      for (let y = -r - 4; y <= r + 4; y++) for (let x = -r - 4; x <= r + 4; x++) {
        const d = Math.hypot(x, y);
        const angS = Math.atan2(y, x);
        /* 20차 15번 — 섬마다 실루엣이 다르게: 물결 모양 반지름(3·5갈래) + 길쭉한 섬 */
        const wob = 1 + 0.16 * Math.sin(3 * angS + idx * 1.7) + 0.09 * Math.sin(5 * angS - idx * 0.9);
        const stretch = 1 + (idx % 3 === 1 ? 0.22 : idx % 3 === 2 ? -0.12 : 0);
        const rw = r * wob * (Math.abs(Math.cos(angS)) * stretch + Math.abs(Math.sin(angS)) * 1);
        if (d > rw + 2) continue;
        const i = W.at(cx2 + x, cy2 + y); if (i < 0) continue;
        if (d <= rw) {
          const ang = Math.atan2(y, x);
          const onRamp = Math.abs(((ang - rampDir + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.18 && d < rw - 1;
          let t;
          if (d > rw - 1.6) t = T.SAND;
          else if (d > rw * 0.62) t = bio.edge;
          else t = bio.core;
          /* 테마 색 패치 — 같은 섬 안에서도 지형이 넓게 얼룩져 섬마다 다른 풍경이 된다 */
          if (bio.acc != null && d < rw * 0.9 && (((x * 7 + y * 13 + idx * 5) % 29) < 8)) t = bio.acc;
          if (onRamp) t = T.PATH;
          W.type[i] = t;
          /* 절벽 테마: 가운데가 1.4~1.8 높은 대지, 비탈길은 계단식 */
          let h = baseH;
          if (hill && d < rw * 0.78) h = baseH + hill;
          if (onRamp) h = baseH + hill * Math.max(0, (1 - d / (rw - 1)));
          W.h[i] = h + (t === T.PATH ? 0 : (d < rw - 2 ? 0.05 : 0));
        } else if (W.type[i] !== T.DEEP) { W.type[i] = T.SEA; W.h[i] = SEA - 0.5; }
      }
      /* 기본 제작대 자리(가운데) */
      const bi = W.at(cx2, cy2);
      if (bi >= 0) { W.type[bi] = T.PATH; W.h[bi] = baseH + (hill ? hill : 0); W.block[bi] = 0; }
      /* 20차 18번 — 모든 서브섬에 웅덩이(시냇물) 하나를 기본으로 둔다 */
      const pondX = Math.round(cx2 + Math.cos(idx * 2.1) * r * 0.42), pondY = Math.round(cy2 + Math.sin(idx * 2.1) * r * 0.42);
      const pondR = 2.2;
      for (let py = -Math.ceil(pondR); py <= Math.ceil(pondR); py++) for (let px = -Math.ceil(pondR); px <= Math.ceil(pondR); px++) {
        if (px * px + py * py > pondR * pondR) continue;
        const ii = W.at(pondX + px, pondY + py); if (ii < 0) continue;
        W.type[ii] = T.LAKE; W.h[ii] = SEA - 0.3 - (1 - Math.sqrt(px * px + py * py) / pondR) * 0.5;
      }
      /* 20차 16번 — 서브섬에도 기능이 다른 건물을 하나씩 세운다(스튜디오·벽지·요리·제작 상점) */
      const feat = ISL_FEATURE[idx];
      if (feat) {
        const fx = Math.round(cx2 + r * 0.30), fy = Math.round(cy2 - r * 0.30);
        const fh = baseH + (hill ? hill : 0);
        for (let yy = -1; yy <= 3; yy++) for (let xx = -1; xx <= 3; xx++) {
          const ii = W.at(fx + xx, fy + yy); if (ii < 0) continue;
          W.type[ii] = T.PATH; W.h[ii] = fh;
        }
        const bw = 3, bh = 3;
        for (let yy = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++) {
          const ii = W.at(fx + xx, fy + yy); if (ii >= 0) W.block[ii] = 1;
        }
        W.buildings.push({ id: 'islb' + idx, name: feat.name, kind: feat.kind, island: isl.id,
          tx: fx, ty: fy, w: bw * 2.4, h: bh * 2.4, cx: fx + bw / 2, cy: fy + bh / 2,
          color: feat.color, roof: feat.roof, icon: feat.icon });
      }
      /* 나무·바위·꽃 — 섬마다 다른 구성 */
      const rr = mulberry32(9000 + idx * 77);
      const put = function (list, n, fn) {
        for (let k = 0; k < n; k++) {
          const ang2 = rr() * Math.PI * 2, dd = 1.5 + rr() * (r - 3);
          const x = cx2 + Math.cos(ang2) * dd, y = cy2 + Math.sin(ang2) * dd;
          const tt = W.typeAt(x, y);
          if (tt === T.SEA || tt === T.DEEP || tt === T.SAND && rr() < 0.5) continue;
          list.push(fn(x, y));
        }
      };
      /* 넓어진 섬(면적 약 10배)에 맞춰 자연물도 넉넉히 — 청크 인스턴스라 시야 밖은 그리지 않는다 */
      put(W.trees, Math.round(bio.trees * 2.5), function (x, y) { return { x: x, y: y, kind: bio.treeKind }; });
      put(W.rocks, Math.round(bio.rocks * 1.5), function (x, y) { return { x: x, y: y, s: 0.5 + rr() * 0.8 }; });
      put(W.flowers, Math.round(bio.flowers * 4), function (x, y) { return { x: x, y: y, c: rr() }; });
      /* 바위는 통행 막힘 */
      W.rocks.forEach(function (rk) { const ii = W.at(rk.x, rk.y); if (ii >= 0) W.block[ii] = 1; });
      /* 22차 — 남쪽 해안의 선착장 자리. 라프라스 선장이 이 자리에서 기다린다.
         (섬 모양이 물결형이라 반지름으로 계산하지 않고 실제 해안선까지 걸어가 찾는다) */
      let dockZ = cy2;
      for (let dd = 0; dd <= r * 1.6 + 12; dd += 0.5) {
        const zz = cy2 + dd;
        if (W.isWater(cx2, zz)) break;
        dockZ = zz;
      }
      for (let yy = -2; yy <= 1; yy++) for (let xx = -2; xx <= 2; xx++) {
        const ii2 = W.at(Math.round(cx2) + xx, Math.round(dockZ) + yy);
        if (ii2 >= 0) { W.block[ii2] = 0; if (W.type[ii2] === T.LAKE) W.type[ii2] = T.SAND; }
      }
      ISL_SPOTS.push({ id: isl.id, x: cx2, y: cy2, r: r, biome: bio, feature: ISL_FEATURE[idx] || null,
        bench: { x: cx2, y: cy2 }, pond: { x: pondX, y: pondY },
        dock: { x: cx2, z: Math.round(dockZ) } });
    });
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function flattenArea(x0, y0, w, h, level) {
    for (let y = y0 - 1; y < y0 + h + 1; y++) for (let x = x0 - 1; x < x0 + w + 1; x++) {
      const i = W.at(x, y); if (i < 0) continue;
      const edge = (x === x0 - 1 || y === y0 - 1 || x === x0 + w || y === y0 + h);
      W.h[i] = edge ? level - 0.35 : level;
      if (W.type[i] === T.DEEP || W.type[i] === T.SEA || W.type[i] === T.RIVER || W.type[i] === T.LAKE) W.type[i] = T.GRASS;
      if (W.h[i] < SEA) W.type[i] = T.GRASS;
    }
  }
  function road(x0, y0, x1, y1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    let x = x0, y = y0;
    let guard = 0;
    while ((x !== x1 || y !== y1) && guard++ < 400) {
      const i = W.at(x, y); if (i >= 0) {
        if (!W.buildings.some(function (b) { return x >= b.tx && x < b.tx + b.w && y >= b.ty && y < b.ty + b.h; })) {
          W.type[i] = T.PATH;
          if (W.h[i] < SEA + 0.5) W.h[i] = 4.0;
        }
      }
      if (x !== x1) x += Math.sign(x1 - x);
      else if (y !== y1) y += Math.sign(y1 - y);
    }
  }
  function makeRamps() {
    // 길 타일의 높이를 이웃과 부드럽게 이어 절벽을 걷고 내려갈 수 있게
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 1; y < SIZE - 1; y++) for (let x = 1; x < SIZE - 1; x++) {
        const i = y * SIZE + x;
        if (W.type[i] !== T.PATH) continue;
        let sum = 0, n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const j = (y + dy) * SIZE + (x + dx);
          if (W.type[j] === T.PATH || W.type[j] === T.PLAZA) { sum += W.h[j]; n++; }
        }
        if (n > 1) { W.h[i] = W.h[i] * 0.45 + (sum / n) * 0.55; W.ramp[i] = 1; }
      }
    }
  }

  /* ══════════ 저장 불러오기 ══════════ */
  loadState();
  try { WORLD_SIG = worldSig(); } catch (e) { }

  /* ══════════ 시간·계절·날씨 ══════════ */
  function nowDate() {
    if (PS.timeMode === 'custom' && PS.customDate) {
      const d = new Date(PS.customDate + 'T00:00:00');
      const h = new Date().getHours();
      d.setHours(PS.customHour + Math.floor((new Date().getMinutes()) / 60), new Date().getMinutes() % 60);
      return d;
    }
    return new Date();
  }
  function gameHour() {
    if (PS.timeMode === 'custom') {
      const t = performance.now() / 1000;
      return (PS.customHour + t / 60) % 24;
    }
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  }
  function gameMonth() { return nowDate().getMonth() + 1; }
  function dateKey() { const d = nowDate(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function dayOfWeek() { return nowDate().getDay(); } // 0=일
  function weatherForDay() {
    const k = dateKey();
    if (PS.weatherDay !== k) {
      PS.weatherDay = k;
      const r = mulberry32(hashStr(k + 'w'))();
      const m = gameMonth();
      PS.weather = (m >= 12 || m <= 2) ? (r < 0.35 ? 'snow' : r < 0.5 ? 'rain' : r < 0.6 ? 'wind' : r < 0.68 ? 'fog' : 'clear')
        : (m >= 6 && m <= 8) ? (r < 0.3 ? 'rain' : r < 0.4 ? 'wind' : r < 0.46 ? 'fog' : 'clear')
          : (r < 0.25 ? 'rain' : r < 0.35 ? 'wind' : r < 0.43 ? 'fog' : 'clear');
      PS.sky = (PS.weather === 'clear' && r > 0.55) ? 'cloud' : PS.weather;
      saveState();
    }
    return PS.weather;
  }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* 기력 소모·회복 */
  function useStamina(n) {
    if (PS.stamina < n) { toast('기력이 부족해요. 음식을 먹거나 잠시 쉬어요.'); return false; }
    PS.stamina = Math.max(0, PS.stamina - n); return true;
  }
  /* 레벨 1~100 — 다음 레벨까지 필요한 경험치(낮을수록 빨리 자란다) */
  const MAX_LEVEL = 100;
  function needExp(lv) { return 18 + lv * 6; }
  function addExp(n) {
    if (PS.level >= MAX_LEVEL) { PS.level = MAX_LEVEL; PS.exp = 0; return 0; }
    PS.exp += n;
    let up = 0;
    while (PS.level < MAX_LEVEL && PS.exp >= needExp(PS.level)) { PS.exp -= needExp(PS.level); PS.level++; up++; }
    if (PS.level >= MAX_LEVEL) { PS.level = MAX_LEVEL; PS.exp = 0; }
    if (up) {
      const un = { 5: ' — 실내 꾸미기 해금!', 10: ' — 요리 해금!', 15: ' — 2층 증축 가능!', 20: ' — 라프라스 배 해금!', 35: ' — 3층 증축 가능!', 50: ' — 지하층 공사 가능!' }[PS.level];
      toast('레벨 업! Lv.' + PS.level + (un || ''));
      try { autoFace('joy', 2000); } catch (e) { }
      SND.levelup ? SND.levelup() : (SND.win && SND.win());
      /* 레벨이 오를 때마다 새 제작·요리 레시피를 얻는다(20차 11번) */
      try { const g1 = unlockRandomRecipe(Math.random() < 0.5 ? 'cook' : 'craft', Math.min(2, up)); if (g1) toast('📖 레시피 ' + g1 + '개를 새로 얻었어요 — 제작·요리 창에서 확인!'); } catch (e) { }
      /* 31차 — 레벨 조건을 채운 기술은 그 자리에서 진화 */
      try { skillEvolveCheck(false); } catch (e) { }
    }
    return up;
  }

  /* ══════════ 인벤토리 ══════════ */
  const STACK1 = ['나무', '꺾은 꽃', '음식', '해양생물', '곤충'];
  /* 제작 재료는 1칸에 99개까지 — 이름으로 구분한다(나무·열매 같은 1개짜리와 섞이지 않게) */
  const MAT_ITEMS = {
    '금광석': 1, '철광석': 1, '돌': 1, '나뭇가지': 1, '나무': 1, '단단한 나무': 1,
    '나뭇잎': 1, '풀': 1, '조개껍질': 1, '진흙': 1, '별조각': 1, '구리': 1, '은': 1, '실': 1, '천': 1,
    '철사': 1, '유리': 1, '모래': 1, '점토': 1, '숯': 1, '수정': 1, '화석': 1, '깃털': 1,
    '젖은 점토': 1, '소금': 1, '이끼 낀 돌': 1
  };
  function isMat(name) { return !!MAT_ITEMS[name]; }
  function itemDef(key) {
    // bag item: {key,name,icon,cat,n,stack1}
    return key;
  }
  function bagUsed() { let n = 0; PS.bag.forEach(function (s) { n += s.stack1 ? (s.n || 1) : 1; }); return n; }
  function freeBagSlots() { return Math.max(0, PS.bagSlots - bagUsed()); }

  function addItem(name, icon, n, opts) {
    opts = opts || {};
    n = n || 1;
    const cat = opts.cat || '일반';
    const stack1 = (STACK1.indexOf(cat) >= 0 && !isMat(name)) || opts.stack1;
    const per = Math.min(99, n);
    let left = n;
    if (stack1) {
      if (freeBagSlots() < n) return { ok: false, full: true, added: 0, need: n };
      for (let i = 0; i < n; i++) PS.bag.push({ key: opts.key || name, name: name, icon: icon, cat: cat, n: 1, stack1: true, data: opts.data || null });
      return { ok: true, added: n };
    }
    // 기존 스택 채우기
    for (let i = 0; i < PS.bag.length && left > 0; i++) {
      const s = PS.bag[i];
      if (s.name === name && !s.stack1 && s.n < 99) { const take = Math.min(99 - s.n, left); s.n += take; left -= take; }
    }
    while (left > 0) {
      if (freeBagSlots() <= 0) return { ok: left < n, full: true, added: n - left };
      const take = Math.min(99, left);
      PS.bag.push({ key: opts.key || name, name: name, icon: icon, cat: cat, n: take, stack1: false, data: opts.data || null });
      left -= take;
    }
    return { ok: true, added: n };
  }
  function removeItem(name, n) {
    n = n || 1;
    let need = n;
    for (let i = PS.bag.length - 1; i >= 0 && need > 0; i--) {
      const s = PS.bag[i];
      if (s.name !== name) continue;
      if (s.stack1) { PS.bag.splice(i, 1); need--; }
      else { const take = Math.min(s.n, need); s.n -= take; need -= take; if (s.n <= 0) PS.bag.splice(i, 1); }
    }
    return need === 0;
  }
  function countItem(name) {
    let c = 0;
    PS.bag.forEach(function (s) { if (s.name === name) c += s.n || 1; });
    return c;
  }

  /* 저장 가구: 50칸, 99 스택 */
  function storageUsed() { return PS.storage.length; }
  function addStorage(name, icon, n, cat) {
    n = n || 1;
    for (let i = 0; i < PS.storage.length && n > 0; i++) {
      const s = PS.storage[i];
      if (s.name === name && s.n < 99) { const t = Math.min(99 - s.n, n); s.n += t; n -= t; }
    }
    while (n > 0) {
      if (PS.storage.length >= PS.storageMax) return false;
      const t = Math.min(99, n);
      PS.storage.push({ name: name, icon: icon, n: t, cat: cat || '일반' });
      n -= t;
    }
    return true;
  }

  /* 땅에 내려놓기 */
  function nearestFreeGround(x, y) {
    const seen = [];
    for (let r = 0; r < 9; r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const tx = Math.round(x + dx), ty = Math.round(y + dy);
        if (tx < 1 || ty < 1 || tx > SIZE - 2 || ty > SIZE - 2) continue;
        if (W.isWater(tx, ty)) continue;
        const i = W.at(tx, ty);
        if (W.block[i]) continue;
        if (W.buildings.some(function (b) { return tx >= b.tx && tx < b.tx + b.w && ty >= b.ty && ty < b.ty + b.h; })) continue;
        if (PS.ground.some(function (g) { return g.x === tx && g.y === ty; })) continue;
        if (PS.placed.some(function (g) { return g.x === tx && g.y === ty; })) continue;
        if (W.h[i] < SEA + 0.2) continue;
        return { x: tx, y: ty };
      }
    }
    return null;
  }
  function dropToGround(name, icon, n, cat, at) {
    const p = at || P.pos;
    let placed = 0;
    for (let i = 0; i < n; i++) {
      const spot = nearestFreeGround(p.x, p.z);
      if (!spot) break;
      PS.ground.push({ name: name, icon: icon, cat: cat || '일반', x: spot.x, y: spot.y, n: 1 });
      placed++;
    }
    if (placed) refreshGroundMeshes();
    return placed;
  }

  /* ══════════ 마을 주민 ══════════ */
  /* 주민 후보 — 서로 다른 포켓몬만(같은 종이 두 번 나오지 않게 id 를 겹치지 않게 둔다) */
  const VILLAGER_POOL = [
    { id: 'naoha', name: '나오하', color: '#8FD07A' }, { id: 'twater', name: '뜨아거', color: '#F58A4B' },
    { id: 'kuwass', name: '꾸왁스', color: '#7EC8E3' }, { id: 'pawmot', name: '빠르모트', color: '#E8A03E' },
    { id: 'eevee', name: '이브이', color: '#C89B6A' }, { id: 'butterfree', name: '버터플', color: '#8A7AC8' },
    { id: 'clefairy', name: '삐삐', color: '#F2C0D0' }, { id: 'psyduck', name: '고라파덕', color: '#F2D45C' },
    { id: 'growlithe', name: '가디', color: '#E8903E' }, { id: 'squirtle', name: '꼬부기', color: '#88C8E8' },
    { id: 'sylveon', name: '님피아', color: '#F2A8C8' }, { id: 'lapras', name: '라프라스', color: '#8FB8E0' },
    { id: 'snorlax', name: '잠만보', color: '#4C7A8C' }, { id: 'togepi', name: '토게피', color: '#F2A8C8' },
    { id: 'vulpix', name: '식스테일', color: '#E8A05C' }, { id: 'oddish', name: '뚜벅쵸', color: '#6A8AC8' },
    { id: 'magikarp', name: '잉어킹', color: '#E86A5C' }, { id: 'dratini', name: '미뇽', color: '#7AAAD8' },
    { id: 'ralts', name: '랄토스', color: '#F2F2F8' }, { id: 'kirlia', name: '킬리아', color: '#E8F2F8' },
    { id: 'chikorita', name: '치코리타', color: '#A8D87A' }, { id: 'bayleef', name: '베이리프', color: '#9AC86A' },
    { id: 'treecko', name: '나무지기', color: '#6AB85A' }, { id: 'fennekin', name: '푸호꼬', color: '#F2B85A' },
    { id: 'mascana', name: '마스카나', color: '#4E9E74' }, { id: 'narote', name: '나로테', color: '#6FBF68' },
    { id: 'wattrel', name: '찌리비', color: '#3A3A4A' }, { id: 'charcadet', name: '카르본', color: '#C84A3A' },
  ];

  /* 고정 NPC — 시설 직원(나옹·님피아·모으령·라프라스)과 네임드(박사·루브도·이끼만보·창백카츄·요씽셰프).
     이 종들은 주민·방문객 풀에 절대 들어가지 않는다(1인 1집 주민과 완전 분리). */
  const NAMED_NPC = [
    { id: 'professor', name: '덩쿠림보 박사', mon: 'professor-tangrowth', role: '마을 재건 안내', near: 'info', color: '#7FB86A' },
    { id: 'smeargle', name: '루브도 선생', mon: 'smeargle', role: '가구 염색', near: 'boutique', color: '#8FC86A' },
    { id: 'mosslax', name: '이끼만보', mon: 'mosslax', role: '잠꾸러기', near: 'camp', color: '#6F9A6A' },
    { id: 'peakychu', name: '창백카츄', mon: 'peakychu', role: '도우미', near: 'plaza', color: '#C8B8A0' },
    { id: 'greedent', name: '요씽셰프', mon: 'greedent', role: '요리 안내', near: 'shop', color: '#C89A6A' }
  ];
  const FIXED_SPECIES = {};
  /* 37차 — 포코피아 NPC의 소리. 게임 내부 id·별명을 도감번호로 이어 준다.
     (예전에는 'professor-tangrowth'·'mosslax' 같은 내부 id 가 도감번호를 못 찾아
      일부 NPC만 엉뚱한 타입 폴백 소리가 나거나 아예 소리가 없었다) */
  const NPC_CRY = {
    'professor-tangrowth': 465, smeargle: 235, mosslax: 143, peakychu: 25, greedent: 820,
    meowth: 52, gimmighoul: 999, sylveon: 700, sewaddle: 540, eevee: 133, lapras: 131,
    'yabuyeong': 164, pikachu: 25, bulbasaur: 1, charmander: 4, squirtle: 7, jigglypuff: 39,
    leafeon: 470, vaporeon: 134, flareon: 136
  };
  const NPC_CRY_NAME = {
    '덩쿠림보': 465, '루브도': 235, '이끼만보': 143, '창백카츄': 25, '요씽셰프': 820,
    '나옹': 52, '모으령': 999, '님피아': 700, '두르보': 540, '라프라스': 131, '야부엉': 164,
    '요리 연구가': 820, '이브이': 133
  };
  function npcCryId(n) {
    if (!n) return 0;
    const id = String(n.mon || n.id || '');
    if (NPC_CRY[id]) return NPC_CRY[id];
    const nm = String(n.name || '');
    for (const k in NPC_CRY_NAME) if (nm.indexOf(k) >= 0) return NPC_CRY_NAME[k];
    return 0;
  }
  /* 37차 — NPC 울음 하나를 확실히 들려준다(사람 NPC는 목소리 인사) */
  function npcCry(n, mood) {
    try {
      const cid = npcCryId(n);
      if (cid && window.CRY) { CRY.play(cid, { mood: mood || 'happy' }); return; }
      const nm = String((n && n.name) || '');
      if (window.SND && SND.voiceOn && /로이|로사|직원|감독|장인/.test(nm + String((n && n.kind) || ''))) {
        SND.speak(nm.replace(/\s.*$/, ''), '어서 오세요!');
      }
    } catch (e) { }
  }
  (function () {
    ['meowth', 'sylveon', 'gimmighoul', 'lapras'].forEach(function (id) { FIXED_SPECIES[id] = 1; });
    NAMED_NPC.forEach(function (n) { FIXED_SPECIES[n.mon] = 1; });
    for (let i = VILLAGER_POOL.length - 1; i >= 0; i--) {
      if (FIXED_SPECIES[VILLAGER_POOL[i].id]) VILLAGER_POOL.splice(i, 1);
    }
    if (VILLAGER_POOL.length < 10) {
      ['pikachu', 'bulbasaur', 'charmander', 'squirtle', 'jigglypuff', 'leafeon', 'vaporeon', 'flareon'].forEach(function (id) {
        if (VILLAGER_POOL.length >= 12) return;
        var P2 = (window.POKOPIA_BY_ID || {})[id];
        if (!P2) return;
        if (VILLAGER_POOL.some(function (v) { return v.id === id; })) return;
        VILLAGER_POOL.push({ id: id, name: P2.n, color: '#C8D8B0' });
      });
    }
  })();

  // 건물 안 직원(나옹·모으령·님피아·두르보·야부엉·안내 직원)은 이제 실내에 있다.
  const FIXED_NPC = [
    { id: 'lapras_dock', name: '라프라스 선장', mon: 'lapras', role: '선착장', building: 'dock', color: '#5AAAD8' },
    /* 27차 — 로이·로사는 안내소 건물 '안'에만 있다(야외 배치 없음).
       실내 NPC는 INT_SPEC.info 의 npcs 로 들어간다. */
  ];

  /* ══════════ 3D ══════════ */
  let G = null, stage = null, running = false, raf = 0, lastT = 0;
  let worldRoot = null, terrainMesh = null, waterMesh = null, playerObj = null, playerChar = null;
  let npcObjs = [], groundObj = new THREE.Group(), propRoot = null, buildingRoot = null;
  let camTarget = { x: 0, z: 0 }, camPos = { x: 0, z: 0 };
  const P = { pos: { x: CX, z: CY }, y: 4, mode: 'idle', target: null, dir: { x: 0, z: 0 }, speed: 0, swimming: false, diving: false, biking: false, climbing: false, actionCd: 0, vx: 0, vz: 0, sprint: false, holding: null, pose: null, poseT: 0, tool: null, emoteHold: null, faceHold: null, emoteAt: 0 };
  const PLAYER_R = 0.36;

  const CAM = { fov: 52, look: 1.2 };
  /* 시선(카메라) — yaw 좌우 · pitch 위아래 · dist 화면에 담기는 거리(10×10 맞춤) */
  /* 29차 — 위아래 시야각을 90°(π/2)까지 올릴 수 있게 넓혔다.
     31차 — 아래로(수평·하늘 보기)도 열어 전방위 360° 시선 + 넓은 하늘.
     yaw 는 제한 없이 계속 돌아가고, pitch 는 땅 밑으로 내려가지 않게 카메라 높이를
     따로 잡아 준다(updateCamera). */
  const LOOK = { yaw: 0, pitch: 1.15, dist: 22.5, minPitch: -0.52, maxPitch: Math.PI / 2 };
  let JOY = null;

  function initStage() {
    stage = $('#p3-stage');
    if (!stage) return false;
    stage.innerHTML = '';
    const canvasBox = el('div', 'g3d-box'); canvasBox.id = 'p3-canvas-box';
    stage.appendChild(canvasBox);
    G = E3D.create(canvasBox, { fov: CAM.fov, fogColor: 0xcfeaff, fogNear: 26, fogFar: 88, shadow: true });
    if (!G.fallback) {
      E3D.sky(G, {});
      worldRoot = new THREE.Group(); G.scene.add(worldRoot);
      T_MAT = E3D.groundMat();
      buildTerrainMesh();
      buildWaterMesh();
      propRoot = new THREE.Group(); worldRoot.add(propRoot);
      buildProps();
      try { restorePlaced(); } catch (e) { }
      buildingRoot = new THREE.Group(); worldRoot.add(buildingRoot);
      buildBuildings();
      buildSolids();
      BUILT_ROOT.grp = null;
      rebuildBuilt();
      if (!groundObj) groundObj = new THREE.Group();
      groundObj.name = 'groundItems'; worldRoot.add(groundObj);
      buildPlayer();
      buildNPCs();
      G.scene.add(groundObj);
      /* 38차 — 저장해 둔 분류 작업·모인 더미·자동 어지르기 복원 */
      try { if (PS) { refreshSortPiles(); if (PS.scatterAuto) { SCAT.on = true; scatterSpawn(); } restoreSortJob(); } } catch (e) { }
      // 카메라 초기
      camPos.x = P.pos.x; camPos.z = P.pos.z;
      updateCamera(0, true);
    }
    buildHUD();
    bindInput();
    applyDittoForm();
    return true;
  }

  /* 지형 메시 — 25×25 청크 · 가까운 청크만 만들고 멀면 버린다(500×500 대응) */
  const CHUNK = 25, VIEW_CH = 3;   /* 3청크(75타일)까지 보이고, 4청크 넘으면 해제 */
  let terrainGroup = null, VH = null;
  const TCH = new Map();           /* "cx,cy" -> {mesh} */
  const T_QUEUE = [];
  let tqIdx = 0;
  /* 지면 팔레트 — 달마다 한 번만 계산해서 타일 색은 곱셈 한 번으로 끝낸다
     (청크 하나에 색 연산 1만 번이 넘어 걷는 동안 프레임이 튀던 원인) */
  const PAL = new Float32Array(16 * 3);
  let PAL_M = -1;
  const CELL_OF = { 0: 'water', 1: 'water', 2: 'shore', 3: 'sand', 4: 'grass', 5: 'meadow', 6: 'flower',
    7: 'forest', 8: 'rock', 9: 'path', 10: 'plaza', 11: 'farm', 12: 'snow', 13: 'water', 14: 'water', 15: 'cliff' };
  function buildPalette(m) {
    if (PAL_M === m) return;
    PAL_M = m;
    const winter = new THREE.Color(0xdcecf2), autumn = new THREE.Color(0xc8a040), ramp = new THREE.Color(0xc8b090);
    const c = new THREE.Color();
    for (let t = 0; t < 16; t++) {
      c.setHex(TYPE_COLOR[t] || 0x77c256);
      if (t === T.GRASS || t === T.MEADOW || t === T.FOREST) {
        if (m === 12 || m <= 2) c.lerp(winter, 0.5);
        else if (m >= 9 && m <= 11) c.lerp(autumn, 0.24);
      }
      PAL[t * 3] = c.r; PAL[t * 3 + 1] = c.g; PAL[t * 3 + 2] = c.b;
    }
    PAL_RAMP = [ramp.r, ramp.g, ramp.b];
  }
  let PAL_RAMP = [0.78, 0.69, 0.56];
  function tileColor(i, m, out) {
    /* 호환용 — 실제 청크 생성은 ccAt 에서 팔레트를 직접 쓴다 */
    const t = W.type[i];
    out.setRGB(PAL[t * 3], PAL[t * 3 + 1], PAL[t * 3 + 2]);
    return out;
  }
  function buildVH() {
    VH = new Float32Array((SIZE + 1) * (SIZE + 1));
    for (let y = 0; y <= SIZE; y++) {
      for (let x = 0; x <= SIZE; x++) {
        let s2 = 0, n = 0;
        for (let dy = -1; dy <= 0; dy++) for (let dx = -1; dx <= 0; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= SIZE || yy >= SIZE) continue;
          s2 += W.h[yy * SIZE + xx]; n++;
        }
        VH[y * (SIZE + 1) + x] = n ? s2 / n : 0;
      }
    }
  }
  function vh(x, y) { return VH[clamp(y, 0, SIZE) * (SIZE + 1) + clamp(x, 0, SIZE)]; }
  function buildTerrainMesh() {
    buildVH();
    terrainGroup = new THREE.Group(); terrainGroup.name = 'terrainGroup';
    terrainGroup.matrixAutoUpdate = false;
    worldRoot.add(terrainGroup);
    terrainMesh = terrainGroup;
    const c0 = Math.floor(CX / CHUNK), c1 = Math.floor(CY / CHUNK);
    for (let dz = -VIEW_CH; dz <= VIEW_CH; dz++) for (let dx = -VIEW_CH; dx <= VIEW_CH; dx++) {
      T_QUEUE.push([c0 + dx, c1 + dz]);
    }
  }
  function makeTerrainChunk(cx, cy) {
    const key = cx + ',' + cy;
    if (TCH.has(key)) return;
    if (cx < 0 || cy < 0 || cx * CHUNK >= SIZE || cy * CHUNK >= SIZE) return;
    const m = gameMonth();
    buildPalette(m);
    const x0 = cx * CHUNK, y0 = cy * CHUNK;
    const x1 = Math.min(SIZE - 1, x0 + CHUNK - 1), y1 = Math.min(SIZE - 1, y0 + CHUNK - 1);
    const nT = (x1 - x0 + 1) * (y1 - y0 + 1);
    const pos = new Float32Array(nT * 12), col = new Float32Array(nT * 12), uv = new Float32Array(nT * 8);
    const idx = new Uint16Array(nT * 6);
    let vi = 0, ii = 0;
    function cornerColor(vx, vy, out) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let dy = -1; dy <= 0; dy++) for (let dx = -1; dx <= 0; dx++) {
        const x = vx + dx, y = vy + dy;
        if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
        const i = y * SIZE + x, t = W.type[i];
        const h = ((Math.imul(i, 2654435761) >>> 0) / 4294967296) - 0.5;
        if (W.ramp[i]) { r += PAL_RAMP[0] + h * 0.05; g += PAL_RAMP[1] + h * 0.05; b += PAL_RAMP[2] + h * 0.045; }
        else { r += PAL[t * 3] + h * 0.05; g += PAL[t * 3 + 1] + h * 0.045; b += PAL[t * 3 + 2] + h * 0.04; }
        n++;
      }
      if (!n) { out[0] = 0.46; out[1] = 0.75; out[2] = 0.31; return out; }
      out[0] = r / n; out[1] = g / n; out[2] = b / n;
      return out;
    }
    const c4 = [0, 0, 0];
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = y * SIZE + x;
        const uvq = E3D.tileUV(CELL_OF[W.type[i]] || 'grass', (i * 2654435761) >> 5);
        cornerColor(x, y, c4); pos[vi * 3] = x; pos[vi * 3 + 1] = vh(x, y); pos[vi * 3 + 2] = y; col[vi * 3] = c4[0]; col[vi * 3 + 1] = c4[1]; col[vi * 3 + 2] = c4[2]; uv[vi * 2] = uvq[0]; uv[vi * 2 + 1] = uvq[1]; vi++;
        cornerColor(x + 1, y, c4); pos[vi * 3] = x + 1; pos[vi * 3 + 1] = vh(x + 1, y); pos[vi * 3 + 2] = y; col[vi * 3] = c4[0]; col[vi * 3 + 1] = c4[1]; col[vi * 3 + 2] = c4[2]; uv[vi * 2] = uvq[2]; uv[vi * 2 + 1] = uvq[3]; vi++;
        cornerColor(x + 1, y + 1, c4); pos[vi * 3] = x + 1; pos[vi * 3 + 1] = vh(x + 1, y + 1); pos[vi * 3 + 2] = y + 1; col[vi * 3] = c4[0]; col[vi * 3 + 1] = c4[1]; col[vi * 3 + 2] = c4[2]; uv[vi * 2] = uvq[4]; uv[vi * 2 + 1] = uvq[5]; vi++;
        cornerColor(x, y + 1, c4); pos[vi * 3] = x; pos[vi * 3 + 1] = vh(x, y + 1); pos[vi * 3 + 2] = y + 1; col[vi * 3] = c4[0]; col[vi * 3 + 1] = c4[1]; col[vi * 3 + 2] = c4[2]; uv[vi * 2] = uvq[6]; uv[vi * 2 + 1] = uvq[7]; vi++;
        const b0 = vi - 4;
        idx[ii] = b0; idx[ii + 1] = b0 + 2; idx[ii + 2] = b0 + 1;
        idx[ii + 3] = b0; idx[ii + 4] = b0 + 3; idx[ii + 5] = b0 + 2;
        ii += 6;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, T_MAT);
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.userData.chunk = [cx, cy];
    terrainGroup.add(mesh);
    TCH.set(key, mesh);
  }
  let T_MAT = null;
  /* 도착지 주변 지형을 한 번에 만든다(섬 이동 순간의 빈 바다 방지) */
  function buildTerrainNow(px, pz) {
    if (!terrainGroup) return;
    const cx = Math.floor(px / CHUNK), cy = Math.floor(pz / CHUNK);
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const kx = cx + dx, ky = cy + dz, key = kx + ',' + ky;
      if (TCH.has(key)) continue;
      try { makeTerrainChunk(kx, ky); } catch (e) { }
    }
  }
  function updateTerrain(px, pz, force) {
    if (!terrainGroup) return;
    const cx = Math.floor(px / CHUNK), cy = Math.floor(pz / CHUNK);
    if (force) {
      while (tqIdx < T_QUEUE.length) { const q = T_QUEUE[tqIdx++]; makeTerrainChunk(q[0], q[1]); }
      tqIdx = 0; T_QUEUE.length = 0;
    }
    /* 가까운 청크 요청 — 큐에 없으면 추가 */
    for (let dz = -VIEW_CH; dz <= VIEW_CH; dz++) {
      for (let dx = -VIEW_CH; dx <= VIEW_CH; dx++) {
        const kx = cx + dx, ky = cy + dz;
        const key = kx + ',' + ky;
        if (TCH.has(key)) continue;
        let dup = false;
        for (let i = tqIdx; i < T_QUEUE.length; i++) if (T_QUEUE[i][0] === kx && T_QUEUE[i][1] === ky) { dup = true; break; }
        if (!dup) T_QUEUE.push([kx, ky]);
      }
    }
    /* 프레임당 2개씩 생성 */
    let made = 0;
    while (tqIdx < T_QUEUE.length && made < 2) {
      const q = T_QUEUE[tqIdx];
      const key = q[0] + ',' + q[1];
      if (TCH.has(key)) { tqIdx++; continue; }
      makeTerrainChunk(q[0], q[1]); made++; tqIdx++;
    }
    if (tqIdx > 64) { T_QUEUE = T_QUEUE.slice(tqIdx); tqIdx = 0; }
    /* 멀어진 청크 해제 */
    TCH.forEach(function (mesh, key) {
      const p = key.split(',');
      const d = Math.max(Math.abs(+p[0] - cx), Math.abs(+p[1] - cy));
      if (d > VIEW_CH + 1) {
        terrainGroup.remove(mesh);
        mesh.geometry.dispose();
        TCH.delete(key);
      }
    });
  }

  function buildWaterMesh() {
    const geo = new THREE.PlaneGeometry(SIZE + 40, SIZE + 40, 24, 24);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshPhongMaterial({ color: 0x2f8fd0, map: E3D.waterTex(), transparent: true, opacity: 0.76, shininess: 100, specular: 0xbfe8ff });
    waterMesh = new THREE.Mesh(geo, mat);
    waterMesh.position.set(CX, SEA - 0.05, CY);
    waterMesh.receiveShadow = false;
    waterMesh.name = 'water';
    worldRoot.add(waterMesh);
  }

  /* 렌더되는 지면 높이(코너 높이 보간) — 바위·나무가 공중에 뜨지 않게 */
  function surfaceY(x, y) {
    const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const a = vh(x0, y0), b = vh(x0 + 1, y0), c = vh(x0, y0 + 1), d = vh(x0 + 1, y0 + 1);
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
  }
  /* 채집한 자리에서 사라졌다가 10분 뒤 돌아오는 자연물(나무·바위·꽃·풀) */
  const RESPAWN_MS = 10 * 60 * 1000;
  const PROP_INST = { t: null, tm: null, r: null, rm: null, f: [], p: [] };
  let PROP_BUSH_LIST = [];
  const ZERO_M = new THREE.Matrix4().makeScale(0, 0, 0);
  function goneState() {
    if (!PS.gone) PS.gone = {};
    ['t', 'r', 'f', 'p'].forEach(function (k) { if (!PS.gone[k]) PS.gone[k] = {}; });
    return PS.gone;
  }
  /* 청크별 자연물 — 가까운 청크만 InstancedMesh 로 만들고 멀면 버린다 */
  const PCH = 25, PROP_VIEW = 2;
  const PRE = {};                  /* key -> {t:[idx],r:[],f:[],b:[]} */
  const PCHUNKS = new Map();       /* key -> {group, slots} */
  const P_QUEUE = []; let pqIdx = 0;
  const P_QSET = new Set();      /* 대기열 중복 방지 — 같은 청크를 매 틱 다시 넣지 않는다 */
  function queuePropChunk(k) {
    if (PCHUNKS.has(k) || P_QSET.has(k)) return;
    P_QSET.add(k); P_QUEUE.push(k);
  }
  function pkey(x, y) { return Math.floor(x / PCH) + ',' + Math.floor(y / PCH); }
  function propList(kind) { return kind === 't' ? W.trees : kind === 'r' ? W.rocks : kind === 'f' ? W.flowers : W.bushes; }
  function propShow(kind, i, hidden) {
    const arr = propList(kind);
    const p = arr && arr[i];
    if (!p || !p.ck) return;
    const ch = PCHUNKS.get(p.ck);
    if (!ch) return;
    const sl = p.sl;
    if (sl == null) return;
    if (kind === 't') {
      const mm = [ch.trunk, ch.leaves, ch.leaves2];
      const base = [p.m1, p.m2, p.m3];
      for (let k = 0; k < 3; k++) { mm[k].setMatrixAt(sl, hidden ? ZERO_M : base[k]); mm[k].instanceMatrix.needsUpdate = true; }
    } else {
      const mm = kind === 'r' ? ch.rocks : kind === 'f' ? ch.flowers : ch.bushes;
      mm.setMatrixAt(sl, hidden ? ZERO_M : p.m); mm.instanceMatrix.needsUpdate = true;
    }
  }
  function propHide(kind, i) {
    const G2 = goneState();
    G2[kind][i] = Date.now() + RESPAWN_MS;
    propShow(kind, i, true);
    saveState();
  }
  function propRevive(now) {
    const G2 = goneState();
    now = now || Date.now();
    let n = 0;
    ['t', 'r', 'f', 'p'].forEach(function (k) {
      Object.keys(G2[k]).forEach(function (key) {
        const i = +key;
        if (now >= G2[k][key]) {
          const moved = !!(PS.reloc && PS.reloc[k] && PS.reloc[k][i]);
          delete G2[k][key]; n++;
          if (moved) {
            delete PS.reloc[k][i];
            /* 9번 다 캐서 사라진 나무·바위 — 5분 뒤 섬의 다른 자리에 새로 난다 */
            if (!relocateNode(k, i)) propShow(k, i, false);
            return;
          }
          propShow(k, i, false);
        }
      });
    });
    if (n) saveState();
    return n;
  }
  /* 자연물 하나를 다른 청크로 옮긴다 — 색인(PRE)에서 빼고 새 자리 청크에 넣은 뒤 다시 그린다 */
  function dropPropChunk(key) {
    const ch = PCHUNKS.get(key);
    if (!ch) return;
    if (ch.group && propRoot) propRoot.remove(ch.group);
    ['trunk', 'leaves', 'leaves2', 'rocks', 'flowers', 'bushes'].forEach(function (k) {
      if (ch[k] && ch[k].dispose) ch[k].dispose();
    });
    PCHUNKS.delete(key);
  }
  function findNodeSpot(kind, p) {
    const arr = propList(kind);
    /* 1차: 원래 사는 지형(바위=바위 지대, 나무=숲·풀밭) → 2차: 아무 육지(바위는 풀밭까지) */
    const strict = kind === 'r' ? [T.ROCK] : [T.FOREST, T.MEADOW];
    const loose = kind === 'r' ? [T.ROCK, T.MEADOW, T.GRASS] : [T.FOREST, T.MEADOW, T.GRASS];
    const passes = [strict, loose];
    for (let pass = 0; pass < passes.length; pass++) {
      const ok = passes[pass];
      for (let tries = 0; tries < 400; tries++) {
        const x = 3 + Math.random() * (SIZE - 6), z = 3 + Math.random() * (SIZE - 6);
        if (ok.indexOf(W.typeAt(x, z)) < 0) continue;
        if (W.isWater(x, z) || blockedStep(x, z)) continue;
        if (W.block[W.at(x, z)]) continue;
        if (dist(x, z, p.x, p.y) < 12) continue;                    // 정말 '다른 자리'
        if (dist(x, z, P.pos.x, P.pos.z) < 7) continue;             // 눈앞에 갑자기 생기지 않게
        let clash = false;
        for (let j = 0; j < arr.length; j++) {
          const o = arr[j];
          if (o === p) continue;
          if (Math.abs(o.x - x) < 1.4 && Math.abs(o.y - z) < 1.4) { clash = true; break; }
        }
        if (clash) continue;
        return { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 };
      }
    }
    return null;
  }
  function relocateNode(kind, i) {
    const p = propList(kind)[i];
    if (!p) return false;
    const spot = findNodeSpot(kind, p);
    if (!spot) return false;
    const oldKey = p.ck;
    const pre = oldKey && PRE[oldKey];
    if (pre && pre[kind]) {
      const at = pre[kind].indexOf(i);
      if (at >= 0) pre[kind].splice(at, 1);
    }
    if (oldKey) dropPropChunk(oldKey);
    p.x = spot.x; p.y = spot.z;
    p.ck = pkey(p.x, p.y); p.sl = null;
    (PRE[p.ck] || (PRE[p.ck] = { t: [], r: [], f: [], b: [] }))[kind].push(i);
    dropPropChunk(p.ck);
    return true;
  }
  /* 저장된 상태(사라진 자리)를 화면에 다시 적용 — 세계를 새로 그린 뒤 호출 */
  function applyGoneState() {
    const G2 = goneState();
    const now = Date.now();
    ['t', 'r', 'f', 'p'].forEach(function (k) {
      Object.keys(G2[k]).forEach(function (key) {
        const i = +key;
        if (now >= G2[k][key]) { delete G2[k][key]; return; }
        propShow(k, i, true);
      });
    });
  }

  function buildProps() {
    /* 1) 청크별 색인 — 나무·바위·꽃·풀숲 */
    W.bushes = [];
    const rb = mulberry32(9182);
    for (let y = 2; y < SIZE - 2; y += 2) {
      for (let x = 2; x < SIZE - 2; x += 2) {
        const i = y * SIZE + x; const t = W.type[i];
        if (t !== T.GRASS && t !== T.MEADOW && t !== T.FOREST) continue;
        if (W.block[i]) continue;
        const bx = x + rb() * 2, bz = y + rb() * 2;
        /* 29차 — 건물 입구 앞에는 풀숲을 두지 않는다(문·푯말 가림 방지) */
        if (W.inEntry && W.inEntry(bx, bz)) continue;
        if (W.nearDoor && W.nearDoor(bx, bz)) continue;
        if (rb() < 0.055) W.bushes.push({ x: bx, y: bz });
      }
    }
    PROP_BUSH_LIST = W.bushes;
    function indexOf(kind) {
      const arr = propList(kind);
      for (let i = 0; i < arr.length; i++) {
        const p = arr[i];
        const k = pkey(p.x, p.y);
        p.ck = k; p.sl = null;
        (PRE[k] || (PRE[k] = { t: [], r: [], f: [], b: [] }))[kind].push(i);
      }
    }
    indexOf('t'); indexOf('r'); indexOf('f'); indexOf('b');
    /* 바깥섬 제작대·선착장 (청크와 무관하게 항상) */
    ISL_SPOTS.forEach(function (sp) {
      const h = W.hAt(sp.x + 1, sp.y);
      const bench = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.7), new THREE.MeshToonMaterial({ color: 0xa87a4a }));
      bench.position.set(sp.x + 1, h + 0.35, sp.y); bench.castShadow = true; propRoot.add(bench);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.9), new THREE.MeshToonMaterial({ color: 0xc8a06a }));
      top.position.set(sp.x + 1, h + 0.76, sp.y); propRoot.add(top);
      /* 22차 — 모든 서브섬 선착장: 남쪽 해안에 나무 데크·기둥·등불·간판 */
      const dk = sp.dock || { x: sp.x, z: sp.y + sp.r };
      const dh = Math.max(W.hAt(dk.x, dk.z), SEA + 0.05);
      const dock = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 3.4), new THREE.MeshToonMaterial({ color: 0xb08a5a }));
      dock.position.set(dk.x, dh + 0.08, dk.z + 0.9); dock.receiveShadow = true; propRoot.add(dock);
      [[-1.25, -0.6], [1.25, -0.6], [-1.25, 2.4], [1.25, 2.4]].forEach(function (o) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 6), new THREE.MeshToonMaterial({ color: 0x8a6a4a }));
        post.position.set(dk.x + o[0], dh + 0.5, dk.z + o[1]); propRoot.add(post);
      });
      const lant = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff2c0 }));
      lant.position.set(dk.x + 1.2, dh + 1.25, dk.z + 2.2); propRoot.add(lant);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.42), new THREE.MeshBasicMaterial({ map: signTexture('선착장', '#F6EEDC', '#4A3A22'), transparent: true }));
      sign.position.set(dk.x, dh + 1.35, dk.z - 0.35);
      sign.rotation.y = Math.PI;   /* 섬 쪽(북쪽)에서 다는 사람에게 보이게 */
      propRoot.add(sign);
      [-0.55, 0.55].forEach(function (ox) {
        const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 0.08), new THREE.MeshToonMaterial({ color: 0x8a6a4a }));
        sp2.position.set(dk.x + ox, dh + 0.62, dk.z - 0.35); propRoot.add(sp2);
      });
    });
  }

  /* 나무·바위·꽃·풀숲 지오메트리/머티리얼 (한 번만 만든다) */
  let PG = null;
  function propGeo() {
    if (PG) return PG;
    const m = gameMonth();
    let leafCol = 0x3f8a3a;
    if (m >= 3 && m <= 5) leafCol = 0x62b05a;
    else if (m >= 9 && m <= 11) leafCol = 0xd08a2e;
    else if (m === 12 || m <= 2) leafCol = 0xdfeef2;
    PG = {
      trunk: new THREE.CylinderGeometry(0.12, 0.18, 1.2, 6),
      leaf: new THREE.ConeGeometry(0.7, 1.6, 7),
      leaf2: new THREE.ConeGeometry(0.5, 1.2, 7),
      trunkMat: new THREE.MeshToonMaterial({ color: 0x7a5436 }),
      leafMat: new THREE.MeshToonMaterial({ color: leafCol }),
      rock: new THREE.DodecahedronGeometry(0.45, 0),
      rockMat: new THREE.MeshToonMaterial({ color: 0x8f8a80 }),
      flower: new THREE.SphereGeometry(0.09, 6, 5),
      flowerMat: new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: false }),
      bush: new THREE.SphereGeometry(0.42, 7, 6),
      bushMat: new THREE.MeshToonMaterial({ color: 0x3f8a3a })
    };
    return PG;
  }
  const FCOL = [0xf26a8a, 0xf2d35c, 0xa88af2, 0xf2a05c, 0xffffff, 0xe4573d, 0x5aa9f2, 0x8ad06a];
  /* 나무·풀숲도 종류별 색으로 구분한다(같은 지오메트리를 색만 바꿔 재사용 — 용량 그대로) */
  const LEAFCOL = [0x3f8a3a, 0x2f7a4a, 0x6aa83a, 0x4f9450, 0x7fae3a];
  const BUSHCOL = [0x3f8a3a, 0x5a9a3a, 0x2f7a52, 0x77a83f];
  function makePropChunk(key) {
    if (PCHUNKS.has(key)) return;
    const pre = PRE[key];
    if (!pre) { PCHUNKS.set(key, { group: null, empty: 1 }); return; }
    const g = propGeo();
    const grp = new THREE.Group();
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const slots = {};
    /* 나무 3겹 */
    const nT = pre.t.length;
    if (nT) {
      const trunk = new THREE.InstancedMesh(g.trunk, g.trunkMat, nT);
      const leaves = new THREE.InstancedMesh(g.leaf, g.leafMat, nT);
      const leaves2 = new THREE.InstancedMesh(g.leaf2, g.leafMat, nT);
      trunk.matrixAutoUpdate = leaves.matrixAutoUpdate = leaves2.matrixAutoUpdate = false;
      pre.t.forEach(function (gi, si) {
        const t = W.trees[gi];
        const h = surfaceY(t.x, t.y);
        const sc = t.kind ? 1.35 : 1;
        t.sl = si;
        dummy.rotation.set(0, gi * 1.7, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.position.set(t.x, h + 0.6 * sc - 0.04, t.y); dummy.updateMatrix();
        const gone = isGone('t', gi);
        trunk.setMatrixAt(si, gone ? ZERO_M : dummy.matrix); t.m1 = dummy.matrix.clone();
        dummy.position.set(t.x, h + 1.5 * sc - 0.04, t.y); dummy.updateMatrix();
        leaves.setMatrixAt(si, gone ? ZERO_M : dummy.matrix); t.m2 = dummy.matrix.clone();
        col.setHex(LEAFCOL[gi % LEAFCOL.length]); leaves.setColorAt(si, col);
        dummy.position.set(t.x, h + 2.2 * sc - 0.04, t.y); dummy.updateMatrix();
        leaves2.setMatrixAt(si, gone ? ZERO_M : dummy.matrix); t.m3 = dummy.matrix.clone();
        leaves2.setColorAt(si, col);
      });
      if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
      if (leaves2.instanceColor) leaves2.instanceColor.needsUpdate = true;
      grp.add(trunk); grp.add(leaves); grp.add(leaves2);
      slots.trunk = trunk; slots.leaves = leaves; slots.leaves2 = leaves2;
      grp.userData.trees = true;
    }
    const nR = pre.r.length;
    let rocks = null;
    if (nR) {
      rocks = new THREE.InstancedMesh(g.rock, g.rockMat, nR);
      rocks.castShadow = true; rocks.matrixAutoUpdate = false;
      pre.r.forEach(function (gi, si) {
        const r = W.rocks[gi];
        r.sl = si;
        dummy.position.set(r.x, surfaceY(r.x, r.y) + r.s * 0.22, r.y);
        dummy.scale.set(r.s, r.s * 0.8, r.s); dummy.rotation.set(gi, gi * 2, gi * 0.5);
        dummy.updateMatrix();
        const gone = isGone('r', gi);
        rocks.setMatrixAt(si, gone ? ZERO_M : dummy.matrix); r.m = dummy.matrix.clone();
      });
      grp.add(rocks); slots.rocks = rocks;
    }
    const nF = pre.f.length;
    let flowers = null;
    if (nF) {
      flowers = new THREE.InstancedMesh(g.flower, g.flowerMat, nF);
      flowers.matrixAutoUpdate = false;
      pre.f.forEach(function (gi, si) {
        const f = W.flowers[gi];
        f.sl = si;
        dummy.position.set(f.x, surfaceY(f.x, f.y) + 0.1, f.y);
        dummy.scale.setScalar(1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
        const gone = isGone('f', gi);
        flowers.setMatrixAt(si, gone ? ZERO_M : dummy.matrix); f.m = dummy.matrix.clone();
        col.setHex(FCOL[gi % 5]);
        flowers.setColorAt(si, col);
      });
      if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
      grp.add(flowers); slots.flowers = flowers;
    }
    const nB = pre.b.length;
    let bushes = null;
    if (nB) {
      bushes = new THREE.InstancedMesh(g.bush, g.bushMat, nB);
      bushes.matrixAutoUpdate = false;
      pre.b.forEach(function (gi, si) {
        const b = W.bushes[gi];
        b.sl = si;
        dummy.position.set(b.x, surfaceY(b.x, b.y) + 0.2, b.y);
        dummy.scale.set(1, 0.7 + (si % 3) * 0.15, 1); dummy.rotation.set(0, si, 0); dummy.updateMatrix();
        const gone = isGone('p', gi);
        bushes.setMatrixAt(si, gone ? ZERO_M : dummy.matrix); b.m = dummy.matrix.clone();
        col.setHex(BUSHCOL[si % BUSHCOL.length]); bushes.setColorAt(si, col);
      });
      if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
      grp.add(bushes); slots.bushes = bushes;
    }
    propRoot.add(grp);
    PCHUNKS.set(key, { group: grp, trunk: slots.trunk, leaves: slots.leaves, leaves2: slots.leaves2, rocks: rocks, flowers: flowers, bushes: bushes });
  }
  function isGone(kind, i) {
    const G2 = PS.gone && PS.gone[kind];
    if (!G2) return false;
    const t = G2[i];
    return !!(t && Date.now() < t);
  }
  function updateProps(px, pz, force) {
    if (!propRoot) return;
    const cx = Math.floor(px / PCH), cy = Math.floor(pz / PCH);
    for (let dz = -PROP_VIEW; dz <= PROP_VIEW; dz++) for (let dx = -PROP_VIEW; dx <= PROP_VIEW; dx++) {
      const k = (cx + dx) + ',' + (cy + dz);
      queuePropChunk(k);
    }
    /* 대기 중인 청크 중 '지금 내 주변에 가까운 것'부터 만든다 — 먼 곳의 밀린 청크 때문에
       발밑의 나무·바위가 오래 비어 보이지 않게 */
    let made = 0;
    while (P_QUEUE.length && made < 2) {
      let bi = -1, bd = 1e9;
      for (let i = 0; i < P_QUEUE.length; i++) {
        const p = P_QUEUE[i].split(',');
        const d = Math.max(Math.abs(+p[0] - cx), Math.abs(+p[1] - cy));
        if (d < bd) { bd = d; bi = i; }
      }
      if (bi < 0) break;
      const k = P_QUEUE.splice(bi, 1)[0];
      P_QSET.delete(k);
      if (!PCHUNKS.has(k)) { makePropChunk(k); made++; }
    }
    PCHUNKS.forEach(function (ch, key) {
      const p = key.split(',');
      const d = Math.max(Math.abs(+p[0] - cx), Math.abs(+p[1] - cy));
      if (d > PROP_VIEW + 1) {
        if (ch.group) {
          propRoot.remove(ch.group);
          if (ch.trunk) { ch.trunk.dispose && ch.trunk.dispose(); }
          if (ch.rocks) ch.rocks.dispose && ch.rocks.dispose();
          if (ch.flowers) ch.flowers.dispose && ch.flowers.dispose();
          if (ch.bushes) ch.bushes.dispose && ch.bushes.dispose();
        }
        /* 자연물이 없는 빈 청크({group:null})도 함께 지운다 —
           예전에는 빈 청크를 남겨 두어 섬을 오래 돌아다니면 PCHUNKS 가 끝없이 커졌다 */
        PCHUNKS.delete(key);
      }
    });
  }

  /* ── 간판 텍스처 ── */
  /* 27차 — 집 이름은 주인공 이름을 따라간다('{이름}의 집') */
  function homeName() {
    const n = String((PS && PS.playerName) || '').trim();
    return (n || '리코') + '의 집';
  }
  function setSignText(mesh, text) {
    if (!mesh || !mesh.material) return;
    try {
      const t = signTexture(text, '#FFF6E2', '#7A3A1A');
      if (mesh.material.map) mesh.material.map.dispose();
      mesh.material.map = t; mesh.material.needsUpdate = true;
    } catch (e) { }
  }
  /* 이름이 바뀌면 우리 집·이웃 집 간판과 실내 이름을 그 자리에서 갱신 */
  function refreshHomeMeta() {
    if (!PS) return;
    const nm = homeName();
    (W.buildings || []).forEach(function (b) {
      if (b.kind === 'home') { b.name = nm; setSignText(b.sign, nm); }
      else if (b.kind === 'vhome') {
        const n2 = villagerNameForSlot(b.slot) + '의 집';
        if (b.name !== n2) { b.name = n2; setSignText(b.sign, n2); }
      }
      /* 29차 — 집주인 포켓몬이 바뀌면 푯말도 그 자리에서 다시 그린다 */
      if (b.postSign) redrawPostSign(b);
    });
    const sp = (typeof INT_SPEC !== 'undefined') ? INT_SPEC.home : null;
    if (sp) {
      sp.name = nm;
      const fl = sp.floors || {};
      Object.keys(fl).forEach(function (k) {
        const f = fl[k];
        if (f && f.name) f.name = f.name.replace(/^.*?의 집/, nm);
      });
    }
  }
  function signTexture(text, bg, fg) {
    const c = document.createElement('canvas'); c.width = 320; c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = bg || '#FFF8E8'; g.fillRect(0, 0, 320, 96);
    g.strokeStyle = 'rgba(90,70,40,.35)'; g.lineWidth = 6; g.strokeRect(3, 3, 314, 90);
    g.fillStyle = fg || '#4A3A22'; g.font = 'bold 46px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(text).slice(0, 10), 160, 52);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  function addSign(g, text, y, z, w, bg, fg) {
    const t = signTexture(text, bg, fg);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w || 2.4, (w || 2.4) * 0.30),
      new THREE.MeshBasicMaterial({ map: t, transparent: true }));
    m.position.set(0, y, z); g.add(m);
    const back = new THREE.Mesh(new THREE.BoxGeometry((w || 2.4) + 0.12, (w || 2.4) * 0.30 + 0.10, 0.06),
      new THREE.MeshToonMaterial({ color: 0x8A6A4A }));
    back.position.set(0, y, z - 0.04); g.add(back);
    return m;
  }

  /* ══════════ 29차 — 어떤 모양 건물이라도 입구가 보이게 ══════════
     27차까지 모양 건물(별·하트·달·나비·꽃잎·원뿔·구름·버섯 등)은 문 위치(doorD)가
     몸체 앞면보다 안쪽이라 문과 이름 간판이 건물 속에 파묻혔다.
     이제는 몸체 앞면(frontZ) 밖으로 현관 베란다를 세우고, 그 앞면에 문·이름판·차양·
     디딤돌을 붙인다. 앞면 좌표만 건물 모양별로 맞추면 어떤 모양이어도 입구가 보인다. */
  const ENTRY_W = 1.9, ENTRY_H = 2.16, ENTRY_D = 0.92;
  function addEntry(g, frontZ, b, opt) {
    opt = opt || {};
    const wallCol = opt.color || b.color || '#F2E2C0';
    const roofCol = opt.roof || b.roof || '#C8603E';
    const wall = new THREE.MeshToonMaterial({ color: new THREE.Color(wallCol) });
    const cream = new THREE.MeshToonMaterial({ color: 0xFBF3E2 });
    const wood = new THREE.MeshToonMaterial({ color: 0x6A4A2A });
    const W2 = opt.w || ENTRY_W, H2 = opt.h || ENTRY_H, D2 = opt.d || ENTRY_D;
    const back = frontZ - 0.12;                    /* 몸체 안쪽에 살짝 물려 세운다 */
    const body = new THREE.Mesh(new THREE.BoxGeometry(W2, H2, D2), wall);
    body.position.set(0, H2 / 2 + 0.06, back + D2 / 2);
    body.castShadow = true; body.receiveShadow = true; g.add(body);
    /* 앞 모서리 기둥 — 현관 테두리가 또렷하게 */
    [-1, 1].forEach(function (s) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.15, H2, 0.15), cream);
      p.position.set(s * (W2 / 2 - 0.075), H2 / 2 + 0.06, back + D2 - 0.075); g.add(p);
    });
    /* 처마(차양) — 앞으로 내민 지붕 */
    const awn = new THREE.Mesh(new THREE.BoxGeometry(W2 + 0.36, 0.15, D2 + 0.44), new THREE.MeshToonMaterial({ color: new THREE.Color(roofCol) }));
    awn.position.set(0, H2 + 0.20, back + D2 / 2 + 0.06); awn.rotation.x = -0.07; awn.castShadow = true; g.add(awn);
    const awn2 = new THREE.Mesh(new THREE.BoxGeometry(W2 + 0.10, 0.08, D2 + 0.16), cream);
    awn2.position.set(0, H2 - 0.02, back + D2 / 2); g.add(awn2);
    /* 문 — 현관 앞면에 붙인다(정면에서 반드시 보인다) */
    const face = back + D2;
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.60, 0.10), wood);
    door.position.set(0, 0.86, face - 0.03); g.add(door);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd44f }));
    knob.position.set(0.33, 0.86, face + 0.03); g.add(knob);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ color: 0xBFE4F5 }));
    win.position.set(0, 1.32, face + 0.015); g.add(win);
    /* 디딤돌 2단 — 앞마당으로 돌출 */
    const st1 = new THREE.Mesh(new THREE.BoxGeometry(W2 + 0.24, 0.10, 0.52), new THREE.MeshToonMaterial({ color: 0xE0D8C8 }));
    st1.position.set(0, 0.05, face + 0.20); st1.receiveShadow = true; g.add(st1);
    const st2 = new THREE.Mesh(new THREE.BoxGeometry(W2 + 0.06, 0.12, 0.34), new THREE.MeshToonMaterial({ color: 0xEDE6D6 }));
    st2.position.set(0, 0.16, face + 0.06); g.add(st2);
    /* 문 위 등불 — 이름판 옆에 */
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFF2C0 }));
    lamp.position.set(W2 / 2 - 0.30, 1.48, face + 0.09); g.add(lamp);
    const lamp2 = lamp.clone(); lamp2.position.x = -(W2 / 2 - 0.30); g.add(lamp2);
    return { face: face, signZ: face + 0.055, signY: 1.74, w: Math.min(1.62, W2 - 0.16) };
  }
  /* 기본(사각) 건물용 — 차양·문틀·디딤돌만 앞으로 내밀어 입구를 표시한다.
     이름 간판은 기존 위치(문 위)를 그대로 쓰므로 간판과 겹치지 않게 얇게 만든다. */
  function addDoorTrim(g, frontZ, b) {
    const cream = new THREE.MeshToonMaterial({ color: 0xFBF3E2 });
    const col = b.roof || '#C8603E';
    [-1, 1].forEach(function (s) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.80, 0.12), cream);
      p.position.set(s * 0.60, 0.92, frontZ + 0.04); g.add(p);
    });
    const awn = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.13, 0.52), new THREE.MeshToonMaterial({ color: new THREE.Color(col) }));
    awn.position.set(0, 2.10, frontZ + 0.20); awn.rotation.x = -0.16; awn.castShadow = true; g.add(awn);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.05, 0.10), cream);
    lip.position.set(0, 2.03, frontZ + 0.44); g.add(lip);
    const st1 = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.10, 0.58), new THREE.MeshToonMaterial({ color: 0xE0D8C8 }));
    st1.position.set(0, 0.05, frontZ + 0.27); st1.receiveShadow = true; g.add(st1);
    const st2 = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.12, 0.32), new THREE.MeshToonMaterial({ color: 0xEDE6D6 }));
    st2.position.set(0, 0.15, frontZ + 0.12); g.add(st2);
    /* 문 옆 등불 2개 */
    [-1, 1].forEach(function (s) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFF2C0 }));
      lamp.position.set(s * 1.05, 1.80, frontZ + 0.10); g.add(lamp);
    });
    return frontZ + 0.30;
  }

  /* ══════════ 29차 — 집 앞 집주인 포켓몬 푯말 ══════════
     나무 기둥 + 팻말 판. 판에는 집주인 포켓몬의 얼굴(공식 2D 그림)과 이름이 들어가
     멀리서도 누구의 집인지 한눈에 보인다. */
  const MON_IMG = {};
  function monImagePath(dex) {
    if (!dex) return null;
    let s = String(dex);
    while (s.length < 4) s = '0' + s;
    return 'assets/pokemon/' + s + '.webp';
  }
  function loadMonImage(dex, cb) {
    if (!dex) return;
    if (MON_IMG[dex] && MON_IMG[dex].loaded) { cb(MON_IMG[dex].img); return; }
    if (MON_IMG[dex]) { MON_IMG[dex].cbs.push(cb); return; }
    const rec = MON_IMG[dex] = { img: null, loaded: false, cbs: [cb] };
    try {
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = function () { rec.img = im; rec.loaded = true; rec.cbs.splice(0).forEach(function (f) { try { f(im); } catch (e) { } }); };
      im.onerror = function () { rec.loaded = false; rec.cbs.length = 0; };
      im.src = monImagePath(dex);
    } catch (e) { rec.cbs.length = 0; }
  }
  const TYPE_HEX = {
    '노말': '#A8A878', '불꽃': '#F08030', '물': '#6890F0', '전기': '#F8D030', '풀': '#78C850',
    '얼음': '#98D8D8', '격투': '#C03028', '독': '#A040A0', '땅': '#E0C068', '비행': '#A890F0',
    '에스퍼': '#F85888', '벌레': '#A8B820', '바위': '#B8A038', '고스트': '#705898',
    '드래곤': '#7038F8', '악': '#705848', '강철': '#B8B8D0', '페어리': '#EE99AC'
  };
  /* 팻말 판 그리기 — info {title, sub, dex, color, types, icon} */
  function drawPostBoard(cv, tex, info) {
    const g = cv.getContext('2d');
    const W2 = cv.width, H2 = cv.height;
    g.clearRect(0, 0, W2, H2);
    /* 나무 판 + 크림 판때기 */
    g.fillStyle = '#8A6A4A'; g.fillRect(0, 0, W2, H2);
    g.fillStyle = '#FFF8E8'; g.fillRect(9, 9, W2 - 18, H2 - 18);
    g.strokeStyle = 'rgba(120,90,55,.45)'; g.lineWidth = 5; g.strokeRect(9, 9, W2 - 18, H2 - 18);
    const cy = H2 / 2, r = 62, cx = 24 + r;
    /* 초상 원판 */
    g.beginPath(); g.arc(cx, cy, r + 6, 0, Math.PI * 2); g.fillStyle = info.color || '#78C850'; g.fill();
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = '#FFFFFF'; g.fill();
    const img = info.dex && MON_IMG[info.dex] && MON_IMG[info.dex].loaded ? MON_IMG[info.dex].img : null;
    if (img) {
      g.save(); g.beginPath(); g.arc(cx, cy, r - 3, 0, Math.PI * 2); g.clip();
      const s = Math.min((r * 2 - 8) / img.width, (r * 2 - 8) / img.height);
      g.drawImage(img, cx - img.width * s / 2, cy - img.height * s / 2, img.width * s, img.height * s);
      g.restore();
    } else if (info.icon) {
      g.fillStyle = info.color || '#78C850'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold ' + Math.round(r * 0.95) + 'px system-ui, sans-serif';
      g.fillText(String(info.icon).slice(0, 1), cx, cy + 2);
    }
    /* 이름 — 판 안쪽에 맞춰 글자를 줄인다 */
    const tx = cx + r + 22;
    const maxW = W2 - tx - 26;
    let name = String(info.title || '');
    let fs = 58;
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#4A3418';
    do { g.font = 'bold ' + fs + 'px system-ui, sans-serif'; fs -= 2; }
    while (fs > 24 && g.measureText(name).width > maxW);
    g.fillText(name, tx, info.sub ? cy + 4 : cy + 14);
    if (info.sub) {
      g.fillStyle = 'rgba(74,52,24,.62)';
      g.font = 'bold 30px system-ui, sans-serif';
      g.fillText(info.sub, tx, cy + 44);
    }
    if (tex) tex.needsUpdate = true;
  }
  function addPostSign(g, b, frontZ, opts) {
    opts = opts || {};
    const halfW = Math.min(3.4, (b.w * 0.86) / 2);
    const side = opts.side || 1;
    const px = side * Math.min(halfW + 0.92, 2.9);
    const pz = frontZ + 1.46;
    const grp = new THREE.Group();
    grp.position.set(px, 0, pz);
    grp.rotation.y = -side * 0.85;         /* 문 앞 길에서 판이 정면으로 보이게 돌린다 */
    const wood = new THREE.MeshToonMaterial({ color: 0x8A6A4A });
    const wood2 = new THREE.MeshToonMaterial({ color: 0x6E5232 });
    /* 나무 기둥(2개) + 가로대 */
    [-0.52, 0.52].forEach(function (ox) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 1.62, 8), wood);
      post.position.set(ox, 0.81, 0); post.castShadow = true; grp.add(post);
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.09, 0.09), wood2);
    bar.position.set(0, 1.10, 0); grp.add(bar);
    const cap1 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 8), wood2);
    cap1.position.set(-0.52, 1.70, 0); grp.add(cap1);
    const cap2 = cap1.clone(); cap2.position.x = 0.52; grp.add(cap2);
    /* 팻말 판 */
    const BW = 2.00, BH = 0.78;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 200;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, 0.08), wood2);
    board.position.set(0, 1.44, -0.03); board.castShadow = true; grp.add(board);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(BW - 0.05, BH - 0.05),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    face.position.set(0, 1.44, 0.025); grp.add(face);
    const backFace = new THREE.Mesh(new THREE.PlaneGeometry(BW - 0.05, BH - 0.05),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    backFace.position.set(0, 1.44, -0.075); backFace.rotation.y = Math.PI; grp.add(backFace);
    g.add(grp);
    const rec = { grp: grp, cv: cv, tex: tex, face: face, back: backFace, dex: opts.dex || 0 };
    drawPostBoard(cv, tex, opts);
    if (opts.dex) {
      loadMonImage(opts.dex, function () {
        try { drawPostBoard(cv, tex, opts); } catch (e) { }
      });
    }
    return rec;
  }
  function typeColorOf(types) {
    const t = (types && types[0]) || '노말';
    return TYPE_HEX[t] || '#78C850';
  }
  function redrawPostSign(b) {
    if (!b || !b.postSign) return;
    try {
      const info = postInfoFor(b);
      drawPostBoard(b.postSign.cv, b.postSign.tex, info);
      b.postSign.dex = info.dex || 0;
      if (info.dex) loadMonImage(info.dex, function () { try { drawPostBoard(b.postSign.cv, b.postSign.tex, info); } catch (e) { } });
    } catch (e) { }
  }
  /* 이웃 집·마을 건물의 푯말 내용 — 주민이 바뀌면 여기서 다시 만든다 */
  function postInfoFor(b) {
    if (b.kind === 'vhome') {
      const vid = (PS.villagers || [])[b.slot];
      const dex = window.CRY ? CRY.dexOf(vid) : 0;
      const nm = (window.CRY && CRY.nameOf(vid, dex)) || villagerNameForSlot(b.slot);
      const types = (window.CRY && CRY.typesOf(vid, dex)) || ['노말'];
      const v = VILLAGER_POOL.find(function (x) { return x.id === vid; });
      return { title: nm, sub: nm + '의 집', dex: dex, color: (v && v.color) || typeColorOf(types), types: types, icon: nm };
    }
    if (b.kind === 'custom') {
      return { title: b.name || '내가 지은 집', sub: '내가 지은 집', dex: 0, color: '#C89A62', icon: '🏠' };
    }
    return { title: b.name || '건물', sub: '', dex: 0, color: typeColorOf(b.types || ['노말']), icon: b.name || '🏠' };
  }
  function col3(g, x, z, h, col) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, h, 10), new THREE.MeshToonMaterial({ color: new THREE.Color(col || '#F2EEE2') }));
    shaft.position.set(x, h / 2, z); shaft.castShadow = true; g.add(shaft);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.12, 10), new THREE.MeshToonMaterial({ color: new THREE.Color(col || '#E6DFD0') }));
    base.position.set(x, 0.06, z); g.add(base);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.16, 0.12, 10), new THREE.MeshToonMaterial({ color: new THREE.Color(col || '#E6DFD0') }));
    cap.position.set(x, h - 0.02, z); g.add(cap);
    return shaft;
  }

  function buildBuildings() {
    if (!buildingRoot) return;
    while (buildingRoot.children.length) buildingRoot.remove(buildingRoot.children[0]);
    /* 26차 — 유리 모자이크 깜빡임(Z-fighting) 해결.
       창틀 앞면과 유리 면이 같은 평면에 겹쳐 있어 시선이 움직일 때마다 깜빡였다.
       · 유리는 단색 한 겹(불투명)만, 창틀보다 3cm 앞으로 띄운다
       · 유리는 depthWrite 를 끄고 polygonOffset 을 줘 겹침을 확실히 비킨다 */
    function winMat() {
      return new THREE.MeshBasicMaterial({ color: 0xBFE4F5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    }
    function windowsRow(g, w, d, y, n) {
      const mat = winMat();
      const faces = [[0, d / 2 + 0.055, 0], [0, -d / 2 - 0.055, Math.PI], [w / 2 + 0.055, 0, Math.PI / 2], [-w / 2 - 0.055, 0, -Math.PI / 2]];
      faces.forEach(function (f) {
        for (let i = 0; i < n; i++) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.58), mat);
          const off = (i - (n - 1) / 2) * (0.86);
          if (f[2] === 0 || f[2] === Math.PI) m.position.set(off, y, f[1]);
          else m.position.set(f[0], y, off);
          m.rotation.y = f[2]; m.renderOrder = 2; g.add(m);
          // 창틀 — 유리보다 3cm 뒤(벽 쪽)에 두어 평면이 겹치지 않게
          const fr = new THREE.Mesh(new THREE.BoxGeometry(f[2] === 0 || f[2] === Math.PI ? 0.60 : 0.05, 0.66, f[2] === 0 || f[2] === Math.PI ? 0.05 : 0.60), new THREE.MeshToonMaterial({ color: 0xFBF3E2 }));
          fr.position.copy(m.position); fr.position.y = y; fr.rotation.y = f[2];
          fr.translateZ(-0.035); g.add(fr);
        }
      });
    }
    function addDoorMesh(g, d, label) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.6, 0.12), new THREE.MeshToonMaterial({ color: 0x6A4A2A }));
      door.position.set(0, 0.85, d / 2 + 0.02); g.add(door);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd44f }));
      knob.position.set(0.34, 0.85, d / 2 + 0.10); g.add(knob);
      // 문 위 아치(입구 표시)
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 6, 16, Math.PI), new THREE.MeshToonMaterial({ color: 0xF2E6CC }));
      arch.position.set(0, 1.66, d / 2 + 0.03); g.add(arch);
      return door;
    }
    function boxBuilding(g, b, floors, col, opts) {
      opts = opts || {};
      const w = b.w * 0.86, d = b.h * 0.86, fh = 2.2;
      const hgt = floors * fh;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), new THREE.MeshToonMaterial({ color: new THREE.Color(col) }));
      wall.position.y = 0.2 + hgt / 2; wall.castShadow = true; wall.receiveShadow = true; g.add(wall);
      // 층 구분 띠
      for (let i = 1; i < floors; i++) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.12, d + 0.06), new THREE.MeshToonMaterial({ color: new THREE.Color(opts.band || '#FBF3E2') }));
        band.position.y = 0.2 + i * fh; g.add(band);
        windowsRow(g, w, d, 0.2 + i * fh + 1.0, 2);
      }
      windowsRow(g, w, d, 0.2 + 1.25, opts.win1 == null ? 2 : opts.win1);
      return { w: w, d: d, hgt: hgt, fh: fh };
    }
    function gableRoof(g, b, y, col) {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(b.w, b.h) * 0.60, 2.1, 4), new THREE.MeshToonMaterial({ color: new THREE.Color(col), flatShading: true }));
      roof.position.y = y; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
      return roof;
    }
    function plinth(g, b) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.98, 0.34, b.h * 0.98), new THREE.MeshToonMaterial({ color: 0xCFC4B0 }));
      p.position.y = 0.17; p.receiveShadow = true; g.add(p);
    }

    W.buildings.forEach(function (b) {
      const h0 = W.hAt(b.cx, b.cy);
      const g = new THREE.Group();
      g.position.set(b.cx, h0, b.cy);
      b.postSign = null; b.entryZ = null;
      if (b.kind === 'plaza') {
        const floor = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.6, b.w * 0.62, 0.14, 28), new THREE.MeshToonMaterial({ color: 0xe8dfcc }));
        floor.position.y = 0.07; floor.receiveShadow = true; g.add(floor);
        const inner = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.4, b.w * 0.4, 0.16, 24), new THREE.MeshToonMaterial({ color: 0xf2ead8 }));
        inner.position.y = 0.1; g.add(inner);
        const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.6, 18), new THREE.MeshToonMaterial({ color: 0xd8d0c0 }));
        basin.position.y = 0.36; basin.castShadow = true; g.add(basin);
        const waterF = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.28, 0.12, 18), new THREE.MeshPhongMaterial({ color: 0x6ac8f0, transparent: true, opacity: 0.85, shininess: 120 }));
        waterF.position.y = 0.64; g.add(waterF);
        const colm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.8, 10), new THREE.MeshToonMaterial({ color: 0xe0d8c8 }));
        colm.position.y = 1.3; colm.castShadow = true; g.add(colm);
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshToonMaterial({ color: 0xf0e8d8 }));
        top.position.y = 2.25; g.add(top);
        for (let i = 0; i < 4; i++) {
          const a = i / 4 * Math.PI * 2 + 0.4;
          const bench = new THREE.Group();
          const seat = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.4), new THREE.MeshToonMaterial({ color: 0xb08050 }));
          seat.position.y = 0.5; seat.castShadow = true; bench.add(seat);
          const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.36), new THREE.MeshToonMaterial({ color: 0x8a6038 }));
          leg1.position.set(-0.45, 0.25, 0); bench.add(leg1);
          const leg2 = leg1.clone(); leg2.position.x = 0.45; bench.add(leg2);
          bench.position.set(Math.cos(a) * 4.2, 0, Math.sin(a) * 4.2);
          bench.rotation.y = -a + Math.PI / 2; g.add(bench);
        }
        b.obj = g; buildingRoot.add(g);
        return;
      }
      plinth(g, b);
      const d = b.h * 0.86, w = b.w * 0.86;
      const roofCol = b.roof || '#C8603E';
      /* ── 20차 21번: 돔형·원형·원통형·하트·별 모양 건물 ── */
      if (b.shape) {
        const bodyMat = new THREE.MeshToonMaterial({ color: new THREE.Color(b.color) });
        const roofMat = new THREE.MeshToonMaterial({ color: new THREE.Color(roofCol) });
        const creamMat = new THREE.MeshToonMaterial({ color: 0xFBF3E2 });
        const H = (b.kind === 'info' ? 2 : 1) * 2.2 * 1.5;
        let frontZ = d / 2;                 /* 몸체 앞면(문이 붙는 면) — 모양마다 다르다 */
        /* 27차 — 기본 사각(박공) 모양도 실제로 세운다(예전에는 문만 떴다) */
        if (b.shape === 'box' || b.shape === 'gable') {
          const r = boxBuilding(g, b, b.shape === 'gable' ? 1 : 1, b.color, { band: '#FBF3E2' });
          gableRoof(g, b, 0.2 + r.hgt + (b.shape === 'gable' ? 1.35 : 0.95), roofCol);
          frontZ = r.d / 2;
        } else if (b.shape === 'dome') {
          const base = new THREE.Mesh(new THREE.BoxGeometry(w, H * 0.8, d), bodyMat);
          base.position.y = 0.2 + H * 0.4; base.castShadow = true; base.receiveShadow = true; g.add(base);
          const drum = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, d) * 0.46, Math.min(w, d) * 0.46, 0.7, 22), new THREE.MeshToonMaterial({ color: 0xFBF3E2 }));
          drum.position.y = 0.2 + H * 0.8 + 0.35; g.add(drum);
          const dm = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) * 0.5, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: new THREE.Color(roofCol) }));
          dm.position.y = 0.2 + H * 0.8 + 0.72; dm.castShadow = true; g.add(dm);
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 8), new THREE.MeshToonMaterial({ color: 0xE8C860 }));
          tip.position.y = 0.2 + H * 0.8 + 0.72 + Math.min(w, d) * 0.5 + 0.28; g.add(tip);
          windowsRow(g, w, d, 0.2 + H * 0.44, 2);
        } else if (b.shape === 'round') {
          const rad = Math.min(w, d) * 0.52;
          const body = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.05, H, 24), bodyMat);
          body.position.y = 0.2 + H / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
          const rim = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.1, rad * 1.1, 0.2, 26), new THREE.MeshToonMaterial({ color: 0xFBF3E2 }));
          rim.position.y = 0.2 + H; g.add(rim);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 1.16, 1.5, 24), new THREE.MeshToonMaterial({ color: new THREE.Color(roofCol) }));
          cap.position.y = 0.2 + H + 0.85; cap.castShadow = true; g.add(cap);
          frontZ = rad * 1.03;               /* 원통 앞면(문 높이의 반지름) */
        } else if (b.shape === 'cyl') {
          const rad = Math.min(w, d) * 0.42;
          const body = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.06, H * 1.3, 18), bodyMat);
          body.position.y = 0.2 + H * 0.65; body.castShadow = true; body.receiveShadow = true; g.add(body);
          for (let i = 0; i < 3; i++) {
            const ring = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.1, rad * 1.1, 0.14, 20), new THREE.MeshToonMaterial({ color: 0xFBF3E2 }));
            ring.position.y = 0.2 + H * (0.34 + i * 0.36); g.add(ring);
          }
          const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 1.2, 1.4, 18), new THREE.MeshToonMaterial({ color: new THREE.Color(roofCol) }));
          cap.position.y = 0.2 + H * 1.3 + 0.6; cap.castShadow = true; g.add(cap);
          frontZ = rad * 1.05;
        } else if (b.shape === 'heart') {
          /* 27차 — 하트 곡선을 그대로 뽑아 세운 하트집 */
          const s2 = Math.min(w, d) * 0.52;
          const sh = new THREE.Shape();
          sh.moveTo(0, -s2);
          sh.bezierCurveTo(-s2 * 1.25, s2 * 0.15, -s2 * 0.75, s2 * 1.15, 0, s2 * 0.55);
          sh.bezierCurveTo(s2 * 0.75, s2 * 1.15, s2 * 1.25, s2 * 0.15, 0, -s2);
          const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 10 });
          geo.translate(0, 0, -d / 2);
          const body = new THREE.Mesh(geo, bodyMat);
          body.position.y = 0.2 + s2 * 1.15; body.castShadow = true; g.add(body);
          frontZ = d / 2 + 0.05;             /* 하트는 앞뒤가 평면(깊이 d) */
        } else if (b.shape === 'star') {
          /* 27차 — 진짜 별 모양(5각 별)을 도형으로 뽑아 세운다 */
          const R1 = Math.min(w, d) * 0.55, R2 = R1 * 0.46;
          const sh = new THREE.Shape();
          for (let i = 0; i < 10; i++) {
            const a = i / 10 * Math.PI * 2 - Math.PI / 2;
            const rr = i % 2 ? R2 : R1;
            const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
            if (!i) sh.moveTo(px, py); else sh.lineTo(px, py);
          }
          sh.closePath();
          const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 2 });
          geo.translate(0, 0, -d / 2);
          const body = new THREE.Mesh(geo, bodyMat);
          body.position.y = 0.2 + R1 * 0.92; body.castShadow = true; g.add(body);
          const star2 = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color: new THREE.Color(roofCol), transparent: true, opacity: 0.0 }));
          g.remove(star2);
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFF2B0 }));
          orb.position.set(0, 0.2 + R1 * 1.95, 0); g.add(orb);
          frontZ = d / 2 + 0.05;             /* 별도 앞뒤가 평면 */
        } else if (b.shape === 'moon') {
          /* 27차 — 초승달을 도형으로 뽑아 세운 달집 */
          const R = Math.min(w, d) * 0.55, r2 = R * 0.74, dx = R * 0.46;
          const sh = new THREE.Shape();
          const a0 = Math.PI * 0.30, a1 = Math.PI * 1.70;
          sh.absarc(0, 0, R, a0, a1, false);
          sh.absarc(dx, 0, r2, a1, a0, true);
          sh.closePath();
          const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 16 });
          geo.translate(-R * 0.20, 0, -d / 2);
          const body = new THREE.Mesh(geo, bodyMat);
          body.position.y = 0.2 + R * 0.85; body.castShadow = true; g.add(body);
          const tw = new THREE.Mesh(new THREE.OctahedronGeometry(R * 0.16, 0), new THREE.MeshBasicMaterial({ color: 0xFFF2B0 }));
          tw.position.set(R * 0.70, 0.2 + R * 1.55, 0); g.add(tw);
          frontZ = d / 2 + 0.05;             /* 달도 앞뒤가 평면 */
        } else if (b.shape === 'cone') {
          /* 27차 — 원뿔(텐트)집 */
          const rad = Math.min(w, d) * 0.62;
          const body = new THREE.Mesh(new THREE.ConeGeometry(rad, H * 1.55, 20), bodyMat);
          body.position.y = 0.2 + H * 0.775; body.castShadow = true; body.receiveShadow = true; g.add(body);
          const band = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.52, rad * 0.60, 0.24, 18), creamMat);
          band.position.y = 0.2 + H * 0.42; g.add(band);
          const cap = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.16, 10, 8), new THREE.MeshToonMaterial({ color: new THREE.Color(roofCol) }));
          cap.position.y = 0.2 + H * 1.56; g.add(cap);
          frontZ = rad * 0.62;               /* 원뿔은 아래로 갈수록 넓다 — 문 높이의 반지름 */
        } else if (b.shape === 'butterfly') {
          /* 27차 — 나비집: 가운데 몸통 + 좌우 날개 4장 */
          const rad = Math.min(w, d) * 0.30;
          const body = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.62, rad * 0.72, H * 1.2, 14), bodyMat);
          body.position.y = 0.2 + H * 0.6; body.castShadow = true; g.add(body);
          [[-1, 1.0, 0.95], [1, 1.0, 0.95], [-1, 0.55, 0.66], [1, 0.55, 0.66]].forEach(function (o, i) {
            const wg = new THREE.Mesh(new THREE.SphereGeometry(rad * 1.05, 14, 10), i % 2 ? roofMat : creamMat);
            wg.scale.set(1.35, 0.16, o[2]);
            wg.position.set(o[0] * rad * 1.45, 0.2 + H * (0.92 - i * 0.06), -0.1 + (i > 1 ? 0.5 : 0));
            wg.rotation.z = o[0] * 0.22;
            wg.castShadow = true; g.add(wg);
          });
          const head = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.55, 12, 10), new THREE.MeshToonMaterial({ color: new THREE.Color(roofCol) }));
          head.position.y = 0.2 + H * 1.24; g.add(head);
          frontZ = rad * 0.70;
        } else if (b.shape === 'petal') {
          /* 27차 — 꽃잎집: 바닥에 꽃잎 5장이 둘러싼 집 */
          const rad = Math.min(w, d) * 0.40;
          const body = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.78, rad * 0.86, H, 16), bodyMat);
          body.position.y = 0.2 + H / 2; body.castShadow = true; g.add(body);
          for (let i = 0; i < 5; i++) {
            const a = i / 5 * Math.PI * 2;
            const pt = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.78, 14, 10), i % 2 ? roofMat : creamMat);
            pt.scale.set(0.55, 0.30, 1.0);
            pt.position.set(Math.cos(a) * rad * 0.92, 0.2 + H * 0.42, Math.sin(a) * rad * 0.92);
            pt.rotation.y = -a; pt.castShadow = true; g.add(pt);
          }
          const dome2 = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.72, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: new THREE.Color(roofCol) }));
          dome2.position.y = 0.2 + H; g.add(dome2);
          frontZ = rad * 0.84;
        } else if (b.shape === 'cloud') {
          /* 27차 — 구름집 */
          const rad = Math.min(w, d) * 0.44;
          const body = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.06, H * 0.9, 20), bodyMat);
          body.position.y = 0.2 + H * 0.45; body.castShadow = true; g.add(body);
          [[-0.55, 0], [0, 0.25], [0.55, 0], [0.18, -0.28]].forEach(function (o) {
            const pf = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.62, 14, 10), roofMat);
            pf.position.set(o[0] * rad, 0.2 + H * 0.92, o[1] * rad); pf.castShadow = true; g.add(pf);
          });
          frontZ = rad * 1.02;               /* 구름 몸통(아래로 살짝 퍼진 원통) */
        } else if (b.shape === 'mushroom') {
          /* 27차 — 버섯집 */
          const rad = Math.min(w, d) * 0.50;
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.52, rad * 0.62, H * 0.85, 16), creamMat);
          stem.position.y = 0.2 + H * 0.425; g.add(stem);
          const cap = new THREE.Mesh(new THREE.SphereGeometry(rad, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), roofMat);
          cap.position.y = 0.2 + H * 0.82; cap.scale.set(1, 0.85, 1); cap.castShadow = true; g.add(cap);
          [[-0.4, 0.3], [0.35, -0.1], [0.05, 0.55]].forEach(function (o) {
            const dot = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.16, 8, 6), new THREE.MeshToonMaterial({ color: 0xFFFFFF }));
            dot.position.set(o[0] * rad, 0.2 + H * 0.98, o[1] * rad); g.add(dot);
          });
          frontZ = rad * 0.60;               /* 버섯 기둥(줄기) 앞면 */
        }
        if (b.kind === 'vhome') b.name = villagerNameForSlot(b.slot) + '의 집';
        /* 29차 — 몸체 앞면 밖으로 현관을 세우고 그 앞면에 문·이름판을 붙인다 */
        const en = addEntry(g, frontZ, b);
        b.sign = addSign(g, b.name, en.signY, en.signZ, en.w, '#FFF8EC', '#5A3A1A');
        b.entryZ = en.face;
        /* 2026-12-08 추가 지시 — 집 앞 푯말은 없앤다("포코피아 집들의 푯말은 그냥 없애줘").
           현관 위 이름판(b.sign)만 남긴다. */
        b.obj = g; buildingRoot.add(g);
        return;
      }
      if (b.kind === 'home') {
        /* 재민이의 집 — 레벨 조건 증축(지하 + 최대 3층) */
        const floors = clamp(PS.houseFloors || 1, 1, 3);
        const r = boxBuilding(g, b, floors, b.color, { band: '#FBF3E2' });
        gableRoof(g, b, 0.2 + r.hgt + 0.95, roofCol);
        /* 29차 — 우리 집도 현관을 앞으로 내밀고 그 앞면에 이름판을 단다(차양에 가리지 않게) */
        const en = addEntry(g, r.d / 2, b);
        b.name = homeName();
        b.sign = addSign(g, b.name, en.signY, en.signZ, en.w, '#FFF6E2', '#7A3A1A');
        b.entryZ = en.face;
        // 발코니(2층 이상)
        if (floors >= 2) {
          const bal = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.08, 0.55), new THREE.MeshToonMaterial({ color: 0xE8D8B8 }));
          bal.position.set(0, 0.2 + r.fh + 0.05, r.d / 2 + 0.22); g.add(bal);
          const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.32, 0.04), new THREE.MeshToonMaterial({ color: 0xFFFFFF }));
          rail.position.set(0, 0.2 + r.fh + 0.22, r.d / 2 + 0.47); g.add(rail);
        }
        // 굴뚝
        const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.0, 0.42), new THREE.MeshToonMaterial({ color: 0xB87A5A }));
        chimney.position.set(w * 0.28, 0.2 + r.hgt + 1.5, -d * 0.22); g.add(chimney);
        // 지하층 창(지하 증축 시)
        if (PS.houseBasement) {
          const bw = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.42), winMat(true));
          bw.position.set(w * 0.42, 0.42, d / 2 + 0.10); g.add(bw);
          const lbl = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.30, 0.05), new THREE.MeshToonMaterial({ color: 0x6A5A4A }));
          lbl.position.set(w * 0.42, 0.16, d / 2 + 0.10); g.add(lbl);
        }
      } else if (b.kind === 'info') {
        /* 안내소 — 3층 시계탑 */
        const r = boxBuilding(g, b, 3, b.color, { band: '#E6D8B8' });
        gableRoof(g, b, 0.2 + r.hgt + 0.95, roofCol);
        addDoorMesh(g, r.d);
        addSign(g, '안내소', 0.2 + r.fh * 0.60, r.d / 2 + 0.09, 2.2, '#FFF8E0', '#2A5A2A');
        // 시계
        const clock = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: 0xFFFDF2 }));
        clock.position.set(0, 0.2 + r.hgt + 0.85, r.d / 2 + 0.05); g.add(clock);
        [-1, 1].forEach(function (s) {
          const hand = new THREE.Mesh(new THREE.BoxGeometry(0.03, s > 0 ? 0.30 : 0.20, 0.02), new THREE.MeshBasicMaterial({ color: 0x4A3A22 }));
          hand.position.set(0, 0.2 + r.hgt + 0.85, r.d / 2 + 0.07); hand.rotation.z = s * 0.5; g.add(hand);
        });
        col3(g, -w * 0.40, r.d / 2 + 0.18, 1.8, '#F4ECD8');
        col3(g, w * 0.40, r.d / 2 + 0.18, 1.8, '#F4ECD8');
      } else if (b.kind === 'shop') {
        /* 나모상점 — 2층, 차양 · 진열창 */
        const r = boxBuilding(g, b, 2, b.color, { band: '#F6D8A0' });
        gableRoof(g, b, 0.2 + r.hgt + 0.9, roofCol);
        addDoorMesh(g, r.d);
        addSign(g, '나모상점', 0.2 + r.fh * 0.60, r.d / 2 + 0.09, 2.3, '#FFF3C0', '#8A4A10');
        // 줄무늬 차양
        for (let i = 0; i < 6; i++) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(w / 6.2, 0.06, 0.7), new THREE.MeshToonMaterial({ color: i % 2 ? 0xFFFFFF : 0xE4573D }));
          strip.position.set(-w / 2 + w / 6.2 * (i + 0.5), 2.05, r.d / 2 + 0.32); strip.rotation.x = -0.18; g.add(strip);
        }
        const disp = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.85, 0.08), new THREE.MeshBasicMaterial({ color: 0xFFF0C0 }));
        disp.position.set(0, 1.25, r.d / 2 + 0.05); g.add(disp);
      } else if (b.kind === 'boutique') {
        /* 두님 의상실 — 2층, 둥근 배이 창 */
        const r = boxBuilding(g, b, 2, b.color, { band: '#F8E2F0' });
        gableRoof(g, b, 0.2 + r.hgt + 0.9, roofCol);
        addDoorMesh(g, r.d);
        addSign(g, '두님 의상실', 0.2 + r.fh * 0.62, r.d / 2 + 0.09, 2.5, '#FFF4FA', '#8A2A5A');
        const bay = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.5, 16, 1, false, -Math.PI / 2, Math.PI), new THREE.MeshToonMaterial({ color: 0xFCE8F4 }));
        bay.rotation.y = Math.PI / 2; bay.position.set(w * 0.22, 1.35, r.d / 2 + 0.02); g.add(bay);
        const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), new THREE.MeshBasicMaterial({ color: 0xFFE6F6, transparent: true, opacity: 0.85 }));
        glass.position.set(w * 0.22, 1.45, r.d / 2 + 0.40); g.add(glass);
      } else if (b.kind === 'museum') {
        /* 박물관 — 돔 + 바로크 기둥 */
        const r = boxBuilding(g, b, 2, b.color, { band: '#C8D8E8' });
        addDoorMesh(g, r.d);
        addSign(g, '박물관', 0.2 + r.fh * 0.62, r.d / 2 + 0.09, 2.0, '#F4FAFF', '#2A4A6A');
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.6, 0.9, 24), new THREE.MeshToonMaterial({ color: 0xE8F0F8 }));
        drum.position.y = 0.2 + r.hgt + 0.45; g.add(drum);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(1.55, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: roofCol }));
        dome.position.y = 0.2 + r.hgt + 0.9; dome.castShadow = true; g.add(dome);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 8), new THREE.MeshToonMaterial({ color: 0xE8C860 }));
        tip.position.y = 0.2 + r.hgt + 2.6; g.add(tip);
        [-0.42, -0.14, 0.14, 0.42].forEach(function (k) { col3(g, w * k, r.d / 2 + 0.30, 2.2, '#F2F6FA'); });
        const ped = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, 0.40, 0.5), new THREE.MeshToonMaterial({ color: 0xF2F6FA }));
        ped.position.set(0, 2.55, r.d / 2 + 0.28); g.add(ped);
        // 계단
        [[0.55, 0.18], [0.85, 0.10]].forEach(function (s) {
          const st = new THREE.Mesh(new THREE.BoxGeometry(w * 0.75, s[1] * 2, 0.5), new THREE.MeshToonMaterial({ color: 0xE0D8C8 }));
          st.position.set(0, s[1], r.d / 2 + 0.55); g.add(st);
        });
      } else if (b.kind === 'vhome') {
        /* 이웃 집 — 주민마다 다른 지붕 색 */
        const r = boxBuilding(g, b, 1, b.color, { win1: 1 });
        gableRoof(g, b, 0.2 + r.hgt + 0.85, roofCol);
        addDoorMesh(g, r.d);
        const nm = villagerNameForSlot(b.slot);
        b.name = nm + '의 집';
        b.sign = addSign(g, b.name, 1.85, r.d / 2 + 0.09, 1.7, '#FFF8EC', '#5A3A1A');
      } else if (b.kind === 'camp') {
        // 텐트
        const tent = new THREE.Mesh(new THREE.ConeGeometry(2.0, 1.9, 4), new THREE.MeshToonMaterial({ color: roofCol, flatShading: true }));
        tent.position.y = 0.95; tent.rotation.y = Math.PI / 4; tent.castShadow = true; g.add(tent);
        const fire = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.6, 8), new THREE.MeshBasicMaterial({ color: 0xFF9A3C }));
        fire.position.set(2.0, 0.3, 1.2); g.add(fire);
        addSign(g, '캠핑장', 1.55, 1.8, 1.6, '#EAF8E0', '#2A5A2A');
      } else if (b.kind === 'dock') {
        const deck = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.18, 3.6), new THREE.MeshToonMaterial({ color: 0xB08A5A }));
        deck.position.y = 0.1; g.add(deck);
        [0, 1.2, 2.4].forEach(function (z) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 6), new THREE.MeshToonMaterial({ color: 0x8A6A4A }));
          post.position.set(-1.3, 0.5, -1.4 + z); g.add(post);
          const p2 = post.clone(); p2.position.x = 1.3; g.add(p2);
        });
        const lant = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFF2C0 }));
        lant.position.set(1.2, 1.3, 1.2); g.add(lant);
        addSign(g, '선착장', 1.5, -1.2, 1.5, '#F6EEDC', '#4A3A22');
      } else {
        // 기본 형태 — 서브섬의 기능 건물은 이름 간판을 크게
        const r = boxBuilding(g, b, 1, b.color, {});
        gableRoof(g, b, 0.2 + r.hgt + 0.9, roofCol);
        addDoorMesh(g, r.d);
        addDoorTrim(g, r.d / 2, b);
        addSign(g, b.name, 0.2 + r.fh * 0.62, r.d / 2 + 0.09, 2.3, '#FFF8E8', '#4A3A22');
      }
      b.obj = g; buildingRoot.add(g);
    });
    try { refreshHomeMeta(); } catch (e) { }
    /* ── 우리 집 옆 기본 제작대 (26차) ── */
    (function () {
      const hb = W.buildings.find(function (b) { return b.kind === 'home'; });
      if (!hb) return;
      /* 27차 — 집 앞에 떨어져 있던 제작대를 집 옆 벽에 바짝 붙인다(충돌도 넣는다) */
      const bx = hb.tx + hb.w + 0.95, bz = hb.ty + hb.h * 0.5;
      const h = W.hAt(bx, bz);
      W.homeBench = { x: bx, z: bz };
      const bg = new THREE.Group();
      bg.position.set(bx, h, bz);
      bg.rotation.y = -Math.PI / 2;      /* 간판이 집 바깥(길 쪽)을 보게 */
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.15, 0.95), new THREE.MeshToonMaterial({ color: 0xC89A62 }));
      top.position.y = 0.85; top.castShadow = true; bg.add(top);
      [[-0.58, -0.34], [0.58, -0.34], [-0.58, 0.34], [0.58, 0.34]].forEach(function (o) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.78, 0.11), new THREE.MeshToonMaterial({ color: 0x8A6A4A }));
        leg.position.set(o[0], 0.39, o[1]); bg.add(leg);
      });
      const ham = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.38, 0.1), new THREE.MeshToonMaterial({ color: 0x8A6134 }));
      ham.position.set(0.36, 1.1, 0.1); ham.rotation.z = 0.4; bg.add(ham);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.15), new THREE.MeshToonMaterial({ color: 0xA8B0B8 }));
      head.position.set(0.44, 1.26, 0.1); bg.add(head);
      const signb = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.3), new THREE.MeshBasicMaterial({ map: signTexture('제작대', '#FFF6E2', '#7A4A1A'), transparent: true }));
      signb.position.set(0, 1.46, 0.5); bg.add(signb);
      buildingRoot.add(bg);
    })();
    /* ── 26차 · 안내소 옆 제작대 — 지나갈 수 없게 충돌도 넣는다 ── */
    (function () {
      const ib = W.buildings.find(function (b) { return b.kind === 'info'; });
      if (!ib) return;
      const bx = ib.tx + ib.w + 2.0, bz = ib.ty + ib.h * 0.55;
      const h = W.hAt(bx, bz);
      W.infoBench = { x: bx, z: bz };
      const bg = new THREE.Group();
      bg.position.set(bx, h, bz);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.15, 0.95), new THREE.MeshToonMaterial({ color: 0xC89A62 }));
      top.position.y = 0.85; top.castShadow = true; bg.add(top);
      [[-0.58, -0.34], [0.58, -0.34], [-0.58, 0.34], [0.58, 0.34]].forEach(function (o) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.78, 0.11), new THREE.MeshToonMaterial({ color: 0x8A6A4A }));
        leg.position.set(o[0], 0.39, o[1]); bg.add(leg);
      });
      const ham = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.38, 0.1), new THREE.MeshToonMaterial({ color: 0x8A6134 }));
      ham.position.set(0.36, 1.1, 0.1); ham.rotation.z = 0.4; bg.add(ham);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.15), new THREE.MeshToonMaterial({ color: 0xA8B0B8 }));
      head.position.set(0.44, 1.26, 0.1); bg.add(head);
      const signb = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.3), new THREE.MeshBasicMaterial({ map: signTexture('제작대', '#FFF6E2', '#7A4A1A'), transparent: true, depthWrite: false }));
      signb.position.set(0, 1.46, 0.5); bg.add(signb);
      buildingRoot.add(bg);
    })();
    /* ── 서브섬 기본 제작대 (모든 서브섬에 1개) ── */
    ISL_SPOTS.forEach(function (sp) {
      if (!sp.bench) return;
      const bg = new THREE.Group();
      const h = W.hAt(sp.bench.x, sp.bench.y);
      bg.position.set(sp.bench.x + 0.5, h, sp.bench.y + 0.5);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.85), new THREE.MeshToonMaterial({ color: 0xC89A62 }));
      top.position.y = 0.82; top.castShadow = true; bg.add(top);
      [[-0.5, -0.32], [0.5, -0.32], [-0.5, 0.32], [0.5, 0.32]].forEach(function (o) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), new THREE.MeshToonMaterial({ color: 0x8A6A4A }));
        leg.position.set(o[0], 0.4, o[1]); bg.add(leg);
      });
      const ham = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), new THREE.MeshToonMaterial({ color: 0x8A6134 }));
      ham.position.set(0.3, 1.02, 0.1); ham.rotation.z = 0.5; bg.add(ham);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.14, 0.16), new THREE.MeshToonMaterial({ color: 0xA8B0B8 }));
      head.position.set(0.42, 1.18, 0.1); bg.add(head);
      const sign2 = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.3), new THREE.MeshBasicMaterial({ map: signTexture('제작대', '#FFF6E2', '#7A4A1A'), transparent: true }));
      sign2.position.set(0, 1.45, 0.44); bg.add(sign2);
      buildingRoot.add(bg);
    });
    buildMailbox();
  }

  /* ── 재민이의 집 앞 우편함 ── */
  let mailboxObj = null;
  function homeBuilding() { return W.buildings.find(function (b) { return b.kind === 'home'; }); }
  function homeDoorPos() {
    const b = homeBuilding();
    if (!b) return { x: CX, z: CY + 6 };
    return { x: b.cx, z: b.ty + b.h + 1.2 };
  }
  function buildMailbox() {
    if (!G || G.fallback || !buildingRoot) return;
    const b = homeBuilding(); if (!b) return;
    if (mailboxObj && mailboxObj.parent) mailboxObj.parent.remove(mailboxObj);
    const p = { x: b.cx - 1.7, z: b.ty + b.h + 0.9 };
    W.mailbox = p;
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.0, 6), new THREE.MeshToonMaterial({ color: 0x8A6A4A }));
    post.position.y = 0.5; g.add(post);
    const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.75), new THREE.MeshToonMaterial({ color: 0x3B6FD4 }));
    box2.position.y = 1.15; box2.castShadow = true; g.add(box2);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.78, 12, 1, false, 0, Math.PI), new THREE.MeshToonMaterial({ color: 0x2A55A8 }));
    roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.position.y = 1.36; g.add(roof);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.035, 0.02), new THREE.MeshBasicMaterial({ color: 0x1A1A22 }));
    slot.position.set(0, 1.22, 0.38); g.add(slot);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.14), new THREE.MeshToonMaterial({ color: 0xE4573D }));
    flag.position.set(0.24, 1.45, 0); g.add(flag);
    g.position.set(p.x, W.hAt(p.x, p.z), p.z);
    buildingRoot.add(g);
    mailboxObj = g;
  }
  function villagerNameForSlot(slot) {
    const id = PS.villagers[slot];
    const v = VILLAGER_POOL.find(function (x) { return x.id === id; });
    return v ? v.name : '이웃';
  }
  function villagerHome(slot) {
    return W.buildings.find(function (b) { return b.kind === 'vhome' && b.slot === slot; });
  }

  /* 장비 슬롯 매핑 */
  const SLOTS = { '상의': 'top', '하의': 'bottom', '세트': 'set', '세트복': 'set', '신발': 'shoes', '가방': 'bag', '양말': 'socks', '안경': 'glasses', '모자': 'hat', '장갑': 'gloves' };
  const SLOT_NAME = { top: '상의', bottom: '하의', set: '세트복', shoes: '신발', bag: '가방', socks: '양말', glasses: '안경', hat: '모자', gloves: '장갑' };
  function slotOf(s) {
    if (!s) return null;
    if (SLOTS[s.cat]) return SLOTS[s.cat];
    const n = String(s.name || '');
    if (/안경|선글라스/.test(n)) return 'glasses';
    if (/가방|백팩|배낭/.test(n)) return 'bag';
    if (/양말|삭스/.test(n)) return 'socks';
    if (/신발|스니커즈|부츠|슬리퍼/.test(n)) return 'shoes';
    if (/모자|캡|햇|베레/.test(n)) return 'hat';
    if (/원피스|코트|정장|세트|한복|교복/.test(n)) return 'set';
    if (/바지|하의|스커트|치마|반바지/.test(n)) return 'bottom';
    if (/셔츠|후디|재킷|조끼|니트|상의|티/.test(n)) return 'top';
    if (/장갑/.test(n)) return 'gloves';
    return null;
  }
  function itemColor(s) {
    if (s && s.data && s.data.color) return s.data.color;
    const pal = ['#E4573D', '#3B6FD4', '#6BBF6B', '#F2D44F', '#9A6AB0', '#E88AB8', '#4FA8A0'];
    return pal[Math.abs(hashStr(String(s && s.name))) % pal.length];
  }
  /* 포코피아 주인공 — 메타몽이 사람으로 변신한 모습(제미나이 검색 자료 기준)
     · 흰 캡모자 + 노란 띠, 갈색 머리(남: 한쪽 눈을 덮는 단발 / 여: 양갈래 트윈테일)
     · 자줏빛 튜닉 + 흰 메타몽 마크, 어두운 반바지, 둥근 배낭, 점눈 · 일자 미소 · 가는 팔다리
     · 남녀는 모자·머리 모양과 신발·배낭 색으로 구분한다. */
  function pokopiaHeroLook(gender, ov, hairColor) {
    const girl = gender !== '남';
    ov = ov || {};
    const cfg = {
      pokoHero: true,
      skin: '#F4BE93',
      face: 'round', eyeShape: 'dot', eyeColor: '#2B2230',
      noseShape: 'none', mouthShape: 'line',
      hair: { style: girl ? 'twin' : 'bob', color: hairColor || '#7E4C38', bangs: girl ? 'swoop' : 'split', len: girl ? -1.02 : -1.10 },
      outfit: {
        top: 'dress', topColor: '#7C4FA8', shirt: '#7C4FA8', collar: '#FFFFFF',
        sleeves: 'short', bot: 'shorts', botColor: '#33343C',
        shoe: girl ? '#F2C445' : '#4FA8D8', sock: '#FFFFFF'
      },
      backpack: { color: girl ? '#F2C445' : '#4FA8C8' },
      hat: { kind: 'cap', color: '#FBF7EE', color2: '#FFFFFF' }
    };
    if (ov.topColor) cfg.outfit.topColor = ov.topColor;
    if (ov.botColor) cfg.outfit.botColor = ov.botColor;
    if (ov.shoe) cfg.outfit.shoe = ov.shoe;
    return cfg;
  }
  function playerLook() {
    const o = {};
    if (PS.ovTop) o.topColor = PS.ovTop;
    if (PS.ovBot) o.botColor = PS.ovBot;
    if (PS.ovShoe) o.shoe = PS.ovShoe;
    const eq = PS.equipped || {};
    if (eq.top && eq.top.color) o.topColor = eq.top.color;
    if (eq.bottom && eq.bottom.color) o.botColor = eq.bottom.color;
    if (eq.set && eq.set.color) { o.topColor = eq.set.color; o.botColor = eq.set.color; }
    if (eq.shoes && eq.shoes.color) o.shoe = eq.shoes.color;
    if (eq.socks && eq.socks.color) o.sock = eq.socks.color;
    /* 24차 — 모자·가방 장비도 착용한 모습으로(기본 캡·배낭 대신) */
    if (eq.hat) { o.hatColor = eq.hat.color; o.hatOn = true; }
    if (eq.bag) { o.bagColor = eq.bag.color; o.bagOn = true; }
    let cfg;
    if (PS.dittoHero !== false) {
      cfg = pokopiaHeroLook(PS.gender, o, PS.hairColor);
      if (o.hatOn) cfg.hat = { kind: /베레/.test(eq.hat.name) ? 'beret' : 'cap', color: o.hatColor, color2: '#FFFFFF' };
      if (o.bagOn) cfg.backpack = { color: o.bagColor };
      if (!o.hatOn) cfg.hat = null;          /* 벗기 → 맨머리 */
      if (!o.bagOn) cfg.backpack = null;     /* 벗기 → 가방 없음 */
    } else if (window.CHARS && window.CHARS.byId(PS.protag)) {
      cfg = window.CHARS.look(PS.protag, Object.keys(o).length ? { outfit: o } : null);
    } else {
      cfg = {
        skin: PS.skin, face: PS.face, eyeShape: PS.eyeShape, eyeColor: PS.eyeColor, noseShape: PS.noseShape,
        hairColor: PS.hairColor, hairStyle: PS.hairStyle, topColor: PS.topColor, botColor: PS.botColor,
        shoeColor: PS.shoeColor, hatColor: PS.hatColor || null
      };
      if (o.topColor) cfg.topColor = o.topColor;
      if (o.botColor) cfg.botColor = o.botColor;
      if (o.shoe) cfg.shoeColor = o.shoe;
    }
    if (eq.glasses) cfg.glasses = { color: eq.glasses.color || '#3A3A44' };
    if (eq.bag) cfg.backpack = { color: eq.bag.color || '#6A4FA0' };
    if (eq.hat && eq.hat.color) cfg.hat = { kind: 'cap', color: eq.hat.color };
    return cfg;
  }
  function buildPlayer() {
    playerChar = E3D.buildCharacter(playerLook());
    playerObj = playerChar.group;
    worldRoot.add(playerObj);
    /* 바깥섬에 머무는 중이면 그 섬 해변에서, 아니면 우리 집 앞에서 시작 */
    let hp = homeDoorPos();
    if (PS.currentIsland) {
      const sp = ISL_SPOTS.find(function (x) { return x.id === PS.currentIsland; });
      if (sp) hp = { x: sp.x + 0.5, z: sp.y + sp.r - 1.4 };
    }
    placePlayerAt(hp.x, hp.z);
    /* 31차 — 저장 전에 손에 들고 있던 물건도 그대로 들고 시작한다 */
    if (PS.holdItem && PS.holdItem.name) setHolding(PS.holdItem.name, PS.holdItem.icon || '📦', null);
    if (PS.status && playerChar.status) playerChar.status(PS.status.icon);
    decoratePokopiaHero(playerChar);
    ensureTransformRig(playerChar);
    prefetchGlbBase();
    syncGlbHero();
    if (TFX.kind) applyTransformScale(true);
    /* 기술 변신 모드는 🟣를 누를 때까지 유지 — 다시 켜도 그대로 보인다 */
    if (PS.ditto && PS.ditto.skill && SKILL_FX[PS.ditto.skill] && !dittoFormOn()) {
      showTransform(SKILL_FX[PS.ditto.skill], 0, true);
    }
  }

  /* 주인공 세부 장식 — 흰 캡의 노란 띠·캡 위 메타몽 뭉치, 자줏빛 튜닉의 흰 메타몽 마크 */
  function decoratePokopiaHero(ch) {
    if (!ch || !ch.parts || !ch.parts.head || !PS || PS.dittoHero === false) return;
    if (!(ch.cfg && ch.cfg.pokoHero)) return;
    if (ch.userData_pokoDecor) return;
    ch.userData_pokoDecor = true;
    try {
      const R = 0.126 * ((ch.cfg && ch.cfg.headW) || 1);
      const head = ch.parts.head;
      const matWhite = new THREE.MeshToonMaterial({ color: 0xFBF7EE });
      const matYellow = new THREE.MeshToonMaterial({ color: 0xF2C445 });
      const matPurple = new THREE.MeshToonMaterial({ color: 0xC9A6E0 });
      /* 모자 테의 노란 띠 — 캡 반지름보다 조금 크게 둘러야 보인다 */
      const band = new THREE.Mesh(new THREE.TorusGeometry(R * 1.20, R * 0.065, 8, 28), matYellow);
      band.rotation.x = Math.PI / 2; band.position.y = R * 0.62; head.add(band);
      /* 흰 캡 앞챙 — 둥근 반달 모양 */
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.32, R * 1.32, R * 0.075, 20, 1, false, -1.30, 2.60), matWhite);
      brim.position.set(0, R * 0.56, R * 0.26); head.add(brim);
      const brimEdge = new THREE.Mesh(new THREE.TorusGeometry(R * 1.32, R * 0.030, 6, 24, 2.60), matYellow);
      brimEdge.rotation.x = Math.PI / 2; brimEdge.rotation.z = -1.30 + Math.PI / 2;
      brimEdge.position.set(0, R * 0.545, R * 0.26); head.add(brimEdge);
      /* 캡 위 메타몽 뭉치(작은 물결) — 캡 꼭대기(y≈R*1.73)에 얹는다 */
      const tuft = new THREE.Group();
      [[-0.30, 1.08, 0.24], [-0.10, 1.16, 0.28], [0.12, 1.14, 0.27], [0.31, 1.06, 0.21]].forEach(function (b) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(R * b[2], 10, 8), matPurple);
        s.position.set(R * b[0], R * b[1], R * 0.04);
        s.scale.y = 0.80; tuft.add(s);
      });
      tuft.position.y = R * 0.62; head.add(tuft);
      /* 캡 앞면으로 흐르는 얇은 선 */
      const seam = new THREE.Mesh(new THREE.BoxGeometry(R * 0.02, R * 0.42, R * 0.02), matWhite);
      seam.position.set(0, R * 1.00, R * 1.02); seam.rotation.x = -0.62; head.add(seam);

      /* 가슴의 흰 메타몽 마크(C자) + 지퍼 */
      const torso = ch.parts.torso;
      const bodyG = torso && torso.parent;
      if (bodyG) {
        const em = new THREE.Group();
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.040, 0.011, 6, 20, Math.PI * 1.45), matWhite);
        ring.rotation.z = -Math.PI * 0.22;
        em.add(ring);
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 6), matWhite);
        dot.position.set(0.020, 0.020, 0); em.add(dot);
        em.position.set(0, 1.02, 0.096); bodyG.add(em);
        const zip = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.13, 0.010), new THREE.MeshToonMaterial({ color: 0xEFE7DA }));
        zip.position.set(0, 1.07, 0.094); bodyG.add(zip);
        const collar = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.016, 0.018), matWhite);
        collar.position.set(0, 1.15, 0.060); bodyG.add(collar);
      }
    } catch (e) { /* 장식 실패는 게임을 멈추지 않는다 */ }
  }
  window.POKO_DECOR = decoratePokopiaHero;
  function placePlayerAt(x, z) {
    const sp = freeSpot(x, z);
    P.pos.x = sp.x; P.pos.z = sp.z;
    P.y = Math.max(W.hAt(sp.x, sp.z), SEA - 0.3);
    if (playerObj) playerObj.position.set(sp.x, P.y, sp.z);
    /* 20차: 배로 섬에 도착·텔레포트하면 그 자리 지형을 '즉시' 다 그려 빈 바다가 보이지 않게 한다 */
    try { buildTerrainNow(sp.x, sp.z); } catch (e) { }
    try { camPos.x = sp.x; camPos.z = sp.z; } catch (e) { }
  }

  /* NPC */
  function npcSpriteObj(monId, h) {
    return E3D.monSprite(monId, h || 1.7);
  }
  /* 주민·NPC는 육지에만 선다 */
  function landSpotP(x, z) {
    if (!W.isWater(x, z) && !blockedStep(x, z) && W.hAt(x, z) > SEA + 0.1) return { x: x, z: z };
    for (let r = 1; r < 12; r++) {
      for (let a = 0; a < 16; a++) {
        const nx = x + Math.cos(a / 16 * Math.PI * 2) * r, nz = z + Math.sin(a / 16 * Math.PI * 2) * r;
        if (nx < 2 || nz < 2 || nx > SIZE - 3 || nz > SIZE - 3) continue;
        if (!W.isWater(nx, nz) && !blockedStep(nx, nz) && W.hAt(nx, nz) > SEA + 0.1) return { x: nx, z: nz };
      }
    }
    return { x: x, z: z };
  }
  function buildNPCs() {
    npcObjs.forEach(function (n) { if (n.obj && n.obj.parent) n.obj.parent.remove(n.obj); });
    npcObjs = [];
    const spots = {};
    W.buildings.forEach(function (b) { spots[b.id] = b; });
    FIXED_NPC.forEach(function (n, i) {
      const b = spots[n.building];
      if (!b) return;
      /* 26차 — 사람 NPC(로이·로사)는 사람 3D 로 세운다 */
      const obj = n.human ? humanNPC(n) : npcSpriteObj(n.mon, n.id === 'lapras_dock' ? 1.6 : 1.35);
      let x, y;
      if (n.human) {
        const off = n.id === 'info_roy' ? 1.5 : 2.9;
        x = b.tx + off; y = b.ty + b.h + 1.35;
      } else {
        x = b.tx + b.w / 2 + (i % 2 ? -1 : 1) * 1.2;
        y = b.ty + b.h + 1.2;
      }
      obj.position.set(x, W.hAt(x, y), y);
      if (n.human) obj.rotation.y = Math.PI;   /* 건물(북쪽) 쪽을 바라보며 서서 안내 */
      worldRoot.add(obj);
      npcObjs.push({ def: n, obj: obj, home: { x: x, y: y }, pos: { x: x, z: y }, target: null, timer: 0, kind: 'fixed', name: n.name, mon: n.mon, human: !!n.human });
    });
    /* 22차 — 서브섬마다 선착장에 라프라스 선장이 기다린다(서브섬 → 메인섬 귀환 담당) */
    ISL_SPOTS.forEach(function (sp) {
      if (!sp.dock) return;
      const x = sp.dock.x, z = sp.dock.z + 0.2;
      const obj = npcSpriteObj('lapras', 1.6);
      obj.position.set(x, Math.max(W.hAt(x, z), SEA) + 0.14, z);
      worldRoot.add(obj);
      npcObjs.push({ id: 'lapras_isl_' + sp.id, def: { id: 'lapras_isl_' + sp.id, name: '라프라스 선장', mon: 'lapras', role: '선착장' },
        obj: obj, home: { x: x, y: z }, pos: { x: x, z: z }, target: null, timer: 0,
        kind: 'lapras', island: sp.id, name: '라프라스 선장', mon: 'lapras' });
    });
    // 주민
    PS.villagers.forEach(function (vid, i) {
      const v = VILLAGER_POOL.find(function (x) { return x.id === vid; }) || VILLAGER_POOL[i % VILLAGER_POOL.length];
      const obj = npcSpriteObj(v.id, 1.25);
      const ang = (i / Math.max(1, PS.villagers.length)) * Math.PI * 2;
      const pz0 = W.buildings.find(function (b) { return b.kind === 'plaza'; });
      const sp0 = landSpotP(pz0.cx + Math.cos(ang) * 9, pz0.cy + Math.sin(ang) * 7);
      const x = sp0.x, z = sp0.z;
      obj.position.set(x, Math.max(W.hAt(x, z), SEA), z);
      worldRoot.add(obj);
      npcObjs.push({ id: 'v_' + vid + '_' + i, slot: i, houseId: 'vh' + i, def: v, obj: obj, home: { x: x, y: z }, pos: { x: x, z: z }, target: null, timer: 0, kind: 'villager', name: v.name, mon: v.id });
    });
    // 캠핑장 방문객
    if (PS.campsite.visitor) {
      const v = VILLAGER_POOL.find(function (x) { return x.id === PS.campsite.visitor; });
      if (v) {
        const c = spots.camp;
        const sp0 = landSpotP(c.tx + c.w / 2, c.ty + c.h + 1);
        const x = sp0.x, z = sp0.z;
        const obj = npcSpriteObj(v.id, 1.25);
        obj.position.set(x, Math.max(W.hAt(x, z), SEA), z);
        worldRoot.add(obj);
        npcObjs.push({ id: 'camp', def: v, obj: obj, home: { x: x, y: z }, pos: { x: x, z: z }, target: null, timer: 0, kind: 'camp', name: v.name, mon: v.id });
      }
    }
    // 네임드 NPC — 박사·루브도·이끼만보·창백카츄·요씽셰프 (주민과 종이 겹치지 않는다)
    NAMED_NPC.forEach(function (nd, i) {
      const b = spots[nd.near] || spots.plaza || W.buildings[0];
      if (!b) return;
      const ang = i * 1.257 + 0.6;
      const x0 = b.cx + Math.cos(ang) * (b.w / 2 + 2.2);
      const z0 = b.cy + Math.sin(ang) * (b.h / 2 + 2.2);
      const sp0 = landSpotP(x0, z0);
      const obj = npcSpriteObj(nd.mon, 1.5);
      obj.position.set(sp0.x, Math.max(W.hAt(sp0.x, sp0.z), SEA), sp0.z);
      worldRoot.add(obj);
      npcObjs.push({ id: 'n_' + nd.id, def: nd, obj: obj, home: { x: sp0.x, y: sp0.z }, pos: { x: sp0.x, z: sp0.z },
        target: null, timer: 0, kind: 'named', name: nd.name, mon: nd.mon });
    });
    // 숨은 NPC
    const hn = hiddenNPCsToday();
    hn.forEach(function (h) {
      const spot = landSpotP(h.spot.x, h.spot.z);
      const obj = npcSpriteObj(h.mon || 'eevee', 1.25);
      obj.position.set(spot.x, Math.max(W.hAt(spot.x, spot.z), SEA), spot.z);
      worldRoot.add(obj);
      npcObjs.push({ id: h.id, def: h, obj: obj, home: { x: spot.x, y: spot.z }, pos: { x: spot.x, z: spot.z }, target: null, timer: 0, kind: 'hidden', name: h.name, mon: h.mon || 'eevee', info: h });
    });
  }

  /* 숨은 NPC 등장 규칙 */
  const HIDDEN_MON = ['eevee', 'pawmot', 'clefairy', 'psyduck', 'growlithe', 'oddish', 'vulpix', 'magikarp', 'togepi', 'dratini', 'butterfree', 'ralts'];
  /* 히든·방문 NPC 는 주민·고정 NPC 와 종이 겹치면 안 된다 */
  function freeMon(mon, used) {
    if (!mon) return 'eevee';
    if (used[mon] || FIXED_SPECIES[mon] || (PS.villagers || []).indexOf(mon) >= 0) {
      const alt = ['eevee', 'togepi', 'dratini', 'ralts', 'oddish', 'vulpix', 'clefairy', 'psyduck'];
      for (let i = 0; i < alt.length; i++) if (!used[alt[i]] && !FIXED_SPECIES[alt[i]] && (PS.villagers || []).indexOf(alt[i]) < 0) return alt[i];
    }
    return mon;
  }
  function hiddenNPCsToday() {
    const out = [];
    const dow = dayOfWeek(); // 0 일 ~ 6 토
    const wk = CAT.weekKey(nowDate());
    const pool = W.buildings;
    function spotNear(kind, ox, oy) {
      const b = pool.find(function (x) { return x.kind === kind; }) || pool[0];
      return { x: b.cx + ox, z: b.cy + b.h / 2 + oy };
    }
    // 7 요일 NPC
    const w = dow === 0 ? 7 : dow;
    const wn = CAT.hiddenNPCs.find(function (n) { return n.type === 'weekly' && n.weekday === w; });
    if (wn) out.push({ id: wn.id, name: wn.name, mon: HIDDEN_MON[w - 1], spot: spotNear('plaza', 3, 4), desc: wn.desc, type: 'weekly', npc: wn });
    // 이벤트 NPC: 연 3회, 겹치지 않는 달
    const yr = nowDate().getFullYear();
    CAT.hiddenNPCs.filter(function (n) { return n.type === 'event'; }).forEach(function (n, idx) {
      const r = mulberry32(hashStr('ev' + yr + n.id));
      const months = [1 + Math.floor(r() * 4) + idx * 4, 5 + Math.floor(r() * 4) - (idx === 0 ? 1 : 0), 9 + Math.floor(r() * 4)];
      const uniq = [];
      months.forEach(function (m) { const mm = ((m - 1 + 12) % 12) + 1; if (uniq.indexOf(mm) < 0) uniq.push(mm); });
      const m = nowDate().getMonth() + 1;
      if (uniq.indexOf(m) >= 0 && nowDate().getDate() <= 7) {
        out.push({ id: n.id, name: n.name, mon: ['butterfree', 'magikarp', 'pawmot'][idx], spot: spotNear('camp', 0, 2), desc: n.desc, type: 'event', npc: n });
      }
    });
    // 특별 NPC: 하루 확률
    const r2 = mulberry32(hashStr('sp' + dateKey()));
    if (r2() < 0.28) {
      const sp = r2() < 0.5 ? CAT.hiddenNPCs[10] : CAT.hiddenNPCs[11];
      out.push({ id: sp.id, name: sp.name, mon: sp.id === 'hn11' ? 'magikarp' : 'eevee', spot: spotNear('dock', -2, 1), desc: sp.desc, type: 'special', npc: sp });
    }
    return out;
  }

  /* 땅에 놓인 아이템 3D */
  function refreshGroundMeshes() {
    if (!G || G.fallback) return;
    while (groundObj.children.length) { const c = groundObj.children.pop(); groundObj.remove(c); }
    PS.ground.forEach(function (g) {
      const grp = itemShape(g.name, g.cat);
      grp.position.set(g.x + 0.5, Math.max(W.hAt(g.x, g.y), SEA), g.y + 0.5);
      grp.userData.item = g;
      grp.scale.setScalar(1.05);
      /* 31차 — 바이올렛처럼 바닥 아이템은 원형의 빛으로 표시 */
      const halo = new THREE.Mesh(new THREE.CircleGeometry(0.46, 24),
        new THREE.MeshBasicMaterial({ color: 0xFFF6D0, transparent: true, opacity: 0.34, depthWrite: false }));
      halo.rotation.x = -Math.PI / 2; halo.position.y = 0.015; grp.add(halo);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.30, 0.44, 26),
        new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; grp.add(ring);
      grp.userData.ring = ring;
      groundObj.add(grp);
    });
  }

  /* ══════════ 👥 친구 초대 — 친구 캐릭터가 섬에 함께 ══════════ */
  const MP_ST = { ch: null, obj: null, tx: 0, tz: 0, tr: 0, msg: null, msgT: 0, name: '' };
  function mpLeave() {
    if (MP_ST.obj && MP_ST.obj.parent) MP_ST.obj.parent.remove(MP_ST.obj);
    if (MP_ST.msg && MP_ST.msg.parent) MP_ST.msg.parent.remove(MP_ST.msg);
    MP_ST.ch = null; MP_ST.obj = null; MP_ST.msg = null; MP_ST.name = '';
  }
  function mpJoin(info) {
    mpLeave();
    if (!G || G.fallback || !worldRoot) return;
    const cfg = (window.CHARS && window.CHARS.look && window.CHARS.look(info.protag)) || {};
    const ch = E3D.buildCharacter(cfg);
    const obj = ch.group;
    obj.rotation.y = Math.PI;
    const hp = homeDoorPos();
    obj.position.set(hp.x + 1.4, Math.max(W.hAt(hp.x + 1.4, hp.z + 0.6), SEA - 0.3), hp.z + 0.6);
    worldRoot.add(obj);
    const tag = E3D.nameTag('👥 ' + (info.name || '친구'));
    tag.position.set(0, 2.15, 0);
    obj.add(tag);
    MP_ST.ch = ch; MP_ST.obj = obj; MP_ST.name = info.name || '친구';
    MP_ST.tx = obj.position.x; MP_ST.tz = obj.position.z; MP_ST.tr = Math.PI;
    toast('👥 ' + MP_ST.name + ' 님이 섬에 도착했어요!');
    SND.ok && SND.ok();
  }
  function mpMove(m) {
    if (!MP_ST.obj) return;
    MP_ST.tx = m.x; MP_ST.tz = m.z; MP_ST.tr = (m.r == null ? MP_ST.tr : m.r);
    if (MP_ST.ch && m.a) MP_ST.ch.setMode(m.a);
  }
  function mpEmote(e) {
    if (MP_ST.ch && MP_ST.ch.emote) MP_ST.ch.emote(e);
    if (e === 'wave' || e === 'dance' || e === 'clap') SND.tap && SND.tap();
  }
  function mpSay(text, who) {
    if (!MP_ST.obj) return;
    if (MP_ST.msg && MP_ST.msg.parent) MP_ST.obj.remove(MP_ST.msg);
    const sp = E3D.nameTag((who ? who + ': ' : '') + String(text).slice(0, 40), { bg: 'rgba(255,255,255,.95)', color: '#2A3040' });
    sp.position.set(0, 2.62, 0);
    MP_ST.obj.add(sp);
    MP_ST.msg = sp; MP_ST.msgT = 5;
  }
  function mpTick(dt) {
    if (!MP_ST.obj) return;
    const o = MP_ST.obj;
    const k = Math.min(1, dt * 8);
    o.position.x += (MP_ST.tx - o.position.x) * k;
    o.position.z += (MP_ST.tz - o.position.z) * k;
    const gy = Math.max(W.hAt(o.position.x, o.position.z), SEA - 0.3);
    o.position.y += (gy - o.position.y) * Math.min(1, dt * 10);
    let d = MP_ST.tr - o.rotation.y;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    o.rotation.y += d * Math.min(1, dt * 10);
    if (MP_ST.ch) MP_ST.ch.update(dt);
    if (MP_ST.msgT > 0) { MP_ST.msgT -= dt; if (MP_ST.msgT <= 0 && MP_ST.msg && MP_ST.msg.parent) { MP_ST.obj.remove(MP_ST.msg); MP_ST.msg = null; } }
    if (MP_ST.msg) MP_ST.msg.position.y = 2.62 + Math.sin(performance.now() / 420) * 0.03;
  }
  /* 내 위치를 0.15초마다 친구에게 */
  let mpSendT = 0;
  function mpSendPos(dt) {
    if (!window.MP || !MP.isOn() || !MP_ST.obj) return;
    mpSendT += dt;
    if (mpSendT < 0.15) return;
    mpSendT = 0;
    const a = P.biking ? 'bike' : P.diving ? 'dive' : P.swimming ? 'swim' : P.mode;
    MP.send({ t: 'pos', x: Math.round(P.pos.x * 100) / 100, y: Math.round(P.y * 100) / 100, z: Math.round(P.pos.z * 100) / 100,
      r: Math.round(playerObj ? playerObj.rotation.y * 1000 : 0) / 1000, a: a, e: P.pose || null });
  }

  /* ══════════ 카메라 · 루프 ══════════ */
  /* 검증용 카메라 고정(24차) — fitView가 3초마다 거리를 되돌리는 것을 막는다 */
  var CAMLOCK = { on: false, d: 16, p: 0.9, yaw: null };
  /* 38차 — 플레이어가 아니라 지정한 지점을 비추는 고정 시점(촬영·검증용) */
  var CAMLOOK = { on: false, x: 0, y: 0, z: 0, d: 12, p: 0.9, yaw: 0 };
  function updateCamera(dt, snap) {
    /* 검증용 카메라 고정(24차) — fitView가 3초마다 거리를 되돌리는 것을 막는다 */
    if (CAMLOCK.on) { LOOK.dist = CAMLOCK.d; LOOK.pitch = CAMLOCK.p; if (CAMLOCK.yaw != null) LOOK.yaw = CAMLOCK.yaw; }
    if (CAMLOOK.on) { LOOK.dist = CAMLOOK.d; LOOK.pitch = CAMLOOK.p; LOOK.yaw = CAMLOOK.yaw; }
    const tx = CAMLOOK.on ? CAMLOOK.x : P.pos.x, tz = CAMLOOK.on ? CAMLOOK.z : P.pos.z;
    const k = snap ? 1 : Math.min(1, dt * 6);
    camTarget.x += (tx - camTarget.x) * k;
    camTarget.z += (tz - camTarget.z) * k;
    const py = CAMLOOK.on ? CAMLOOK.y : P.y;
    if (G && !G.fallback) {
      const D = LOOK.dist;
      /* 90°(바로 위에서 내려다보기)에서도 화면이 뒤집히지 않게 아주 작은 수평 오프셋을 남긴다 */
      const horiz = Math.max(Math.cos(LOOK.pitch), 0.035);
      const cx = camTarget.x + Math.sin(LOOK.yaw) * horiz * D;
      let cy = py + Math.sin(LOOK.pitch) * D;
      const cz = camTarget.z + Math.cos(LOOK.yaw) * horiz * D;
      /* 31차 — 시선을 아래로 내리면 카메라가 땅 밑으로 들어가 땅만 보였다.
         카메라 높이는 지면 위로 잡고, 그만큼 시선을 위로 들어 하늘을 넓게 보여 준다. */
      const groundY = INT.open ? 0 : Math.max(W.hAt(camTarget.x, camTarget.z), SEA - 0.3);
      const minCy = groundY + 0.85;
      if (cy < minCy) cy = minCy;
      G.camera.position.set(cx, cy, cz);
      const upLook = Math.max(0, 0.42 - LOOK.pitch) * 11.0;   /* 수평·하늘 보기 */
      if (INT.open) G.camera.lookAt(camTarget.x * 0.35, py + 0.95 + upLook * 0.4, camTarget.z - 2.2);
      else G.camera.lookAt(camTarget.x, py + CAM.look + upLook, camTarget.z);
      // 해/달이 따라오게
      if (G.sun) { G.sun.position.set(camTarget.x - 18, 34, camTarget.z + 12); G.sun.target.position.set(camTarget.x, 0, camTarget.z); G.sun.target.updateMatrixWorld(); }
    }
  }

  /* 화면에 담기는 지면을 약 10×10 타일로 맞춘다(폰·태블릿·PC 모두) */
  function fitView() {
    if (!G || G.fallback || INT.open) return;
    // 화면 비율로 바로 계산(폰·태블릿·PC 모두 10×10이 화면을 채움)
    const D = E3D.estimateDistance(G, 10.5, 1.0);
    LOOK.dist = D;
    updateCamera(0, true);
  }
  function fitLater() {
    clearTimeout(fitLater.tm); clearTimeout(fitLater.tm2);
    fitLater.tm = setTimeout(fitView, 60);
    fitLater.tm2 = setTimeout(fitView, 700);
  }

  /* ══════════ 카메라 가림 처리 — 나무·바위·건물에 가려도 주인공이 보이게 ══════════ */
  const OCC = { meshes: null, on: {} };
  const _occSeg = new THREE.Vector3(), _occPt = new THREE.Vector3(), _occObj = new THREE.Vector3();
  function occSegHits(cam, tx, ty, tz, ox, oy, oz, r) {
    _occSeg.set(tx - cam.x, ty - cam.y, tz - cam.z);
    const len2 = _occSeg.lengthSq() || 1;
    _occObj.set(ox - cam.x, oy - cam.y, oz - cam.z);
    const t = _occObj.dot(_occSeg) / len2;
    if (t <= 0.015 || t >= 0.965) return false;
    _occPt.copy(_occSeg).multiplyScalar(t).add(cam);
    const dx = _occPt.x - ox, dz = _occPt.z - oz, dy = _occPt.y - oy;
    const rad = r + 0.25;
    return (dx * dx + dz * dz) < rad * rad && Math.abs(dy) < (r * 1.6 + 0.9);
  }
  function occFadeObj(root, on) {
    if (!root) return;
    if (!root.userData.__fadeList) {
      const list = [];
      root.traverse(function (o) {
        if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
        if (o.material.__occCloned) return;
        const m = o.material.clone();
        m.__occCloned = true; m.transparent = true; m.__occOp = o.material.opacity == null ? 1 : o.material.opacity;
        o.material = m;
        list.push(o);
      });
      root.userData.__fadeList = list;
    }
    const list = root.userData.__fadeList;
    for (let i = 0; i < list.length; i++) {
      const mm = list[i].material;
      const want = on ? 0.3 : mm.__occOp;
      if (mm.opacity !== want) { mm.opacity = want; mm.needsUpdate = true; }
      if (!on && mm.__occOp >= 0.999) mm.depthWrite = true;
      if (on) mm.depthWrite = false;
    }
  }
  function occlusionTick(force) {
    if (!G || G.fallback || !playerObj) return;
    const now = performance.now();
    if (!force && now - (occlusionTick.last || 0) < 120) return;
    occlusionTick.last = now;
    const cam = G.camera.position;
    if (INT.open) {
      /* 실내: 가구는 낮아서 가리지 않는다 — 혹시 남은 가림은 되돌린다 */
      Object.keys(OCC.on).forEach(function (k) {
        const rec = OCC.on[k];
        if (!rec) return;
        if (rec.kind === 'b') occFadeObj(rec.obj, false);
        else if (!(PS.gone && PS.gone[rec.kind] && PS.gone[rec.kind][rec.i])) propShow(rec.kind, rec.i, false);
        delete OCC.on[k];
      });
      return;
    }
    const tx = P.pos.x, tz = P.pos.z, ty = P.y + 0.85;
    const want = {};
    /* 1) 나무 · 바위 · 덤불 — 가까운 것만 검사해서 그 하나만 숨긴다 */
    const near = 26;
    const lists = [['t', W.trees, 1.1], ['r', W.rocks, 0.7], ['p', PROP_BUSH_LIST, 0.55]];
    lists.forEach(function (L) {
      const kind = L[0], list = L[1], r = L[2];
      if (!list || !list.length) return;
      const gone = (PS.gone && PS.gone[kind]) || {};
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        const dx = o.x - tx, dz = o.y - tz;
        if (dx * dx + dz * dz > near * near) continue;
        if (gone[i]) continue;
        const gy = surfaceY(o.x, o.y);
        const hh = kind === 't' ? 1.6 : 0.4;
        if (occSegHits(cam, tx, ty, tz, o.x, gy + hh, o.y, r)) want[kind + ':' + i] = { kind: kind, i: i };
      }
    });
    /* 2) 건물 — 카메라와 주인공 사이에 끼면 반투명으로 */
    (W.buildings || []).forEach(function (b, bi) {
      if (!b.obj || b.kind === 'plaza') return;
      if (Math.abs(b.cx - tx) > 40 || Math.abs(b.cy - tz) > 40) return;
      if (!b._occBox) { try { b._occBox = new THREE.Box3().setFromObject(b.obj); } catch (e) { b._occBox = null; } }
      if (!b._occBox) return;
      const box = b._occBox;
      for (let s = 1; s <= 6; s++) {
        const t = s / 7;
        const x = cam.x + (tx - cam.x) * t, y = cam.y + (ty - cam.y) * t, z = cam.z + (tz - cam.z) * t;
        if (x > box.min.x - 0.2 && x < box.max.x + 0.2 && z > box.min.z - 0.2 && z < box.max.z + 0.2 && y > box.min.y - 0.2 && y < box.max.y + 0.2) {
          want['b:' + bi] = { kind: 'b', obj: b.obj, bi: bi };
          break;
        }
      }
    });
    /* 적용 */
    Object.keys(OCC.on).forEach(function (k) {
      if (want[k]) return;
      const rec = OCC.on[k];
      if (rec.kind === 'b') occFadeObj(rec.obj, false);
      else if (!(PS.gone && PS.gone[rec.kind] && PS.gone[rec.kind][rec.i])) propShow(rec.kind, rec.i, false);
      delete OCC.on[k];
    });
    Object.keys(want).forEach(function (k) {
      const rec = want[k];
      if (OCC.on[k]) return;
      if (rec.kind === 'b') occFadeObj(rec.obj, true);
      else propShow(rec.kind, rec.i, true);
      OCC.on[k] = rec;
    });
  }
  function occReset() {
    Object.keys(OCC.on).forEach(function (k) {
      const rec = OCC.on[k];
      if (rec.kind === 'b') occFadeObj(rec.obj, false);
      else if (!(PS.gone && PS.gone[rec.kind] && PS.gone[rec.kind][rec.i])) propShow(rec.kind, rec.i, false);
      delete OCC.on[k];
    });
  }

  function tick(ts) {
    tick.queued = 0;
    if (!running) return;
    tick.n = (tick.n || 0) + 1;
    try { tickStep(ts); }
    catch (e) {
      /* 어떤 예외가 나도 프레임 루프는 절대 죽지 않는다.
         예전에는 틱 안에서 한 번만 예외가 나도 requestAnimationFrame 이 끊겨
         게임이 그대로 멈췄다(입력·그리기 모두 정지). 이제는 한 프레임만 건너뛴다. */
      tick.errs = (tick.errs || 0) + 1;
      if (tick.errs <= 20) { try { console.warn('poko tick', e); } catch (e2) { } }
    } finally {
      if (running && !tick.queued) { tick.queued = 1; raf = requestAnimationFrame(tick); }
    }
  }
  function tickStep(ts) {
    const dt = Math.min(0.05, (ts - lastT) / 1000 || 0.016);
    lastT = ts;
    updateVoyage();
    updatePlayer(dt);
    if (!INT.open) updateNPCs(dt);
    if (!INT.open && !G.fallback) updateWilds(dt);
    if (!INT.open && !G.fallback) updateLitterJobs(dt);   /* 38차 — 어지르기·분류하기 실동작 */
    /* 500×500 — 가까운 지형/자연물만 만들고 먼 것은 버린다 */
    if (!INT.open) {
      if ((tick.chT = (tick.chT || 0) + dt) > 0.2) { tick.chT = 0; updateTerrain(P.pos.x, P.pos.z); updateProps(P.pos.x, P.pos.z); }
      if (window.E3D && E3D.tickBills) E3D.tickBills(dt, performance.now() / 1000);
      if (!tick.chInit) { tick.chInit = 1; updateTerrain(P.pos.x, P.pos.z, true); updateProps(P.pos.x, P.pos.z); updateProps(P.pos.x, P.pos.z); updateProps(P.pos.x, P.pos.z); }
    }
    updateCamera(dt);
    occlusionTick();
    if (G && !G.fallback && !INT.open) {
      const hour = gameHour();
      if ((tick.skyT || 0) > 0.4) { E3D.applySky(G, hour, { rain: PS.weather === 'rain', snow: PS.weather === 'snow', fog: PS.weather === 'fog' }, gameMonth()); tick.skyT = 0; }
      tick.skyT = (tick.skyT || 0) + dt;
      if (waterMesh) {
        waterMesh.position.x = camTarget.x; waterMesh.position.z = camTarget.z;
        /* 물결은 두 프레임에 한 번만 — 정점 625개 업로드를 매 프레임 할 필요가 없다 */
        if ((tick.wT = (tick.wT || 0) + dt) > 0.033) {
          tick.wT = 0;
          const t = performance.now() / 1000;
          const arr = waterMesh.geometry.attributes.position.array;
          for (let i = 0; i < arr.length; i += 3) {
            const x = arr[i], z = arr[i + 2];
            arr[i + 1] = Math.sin(x * 0.25 + t * 0.9) * 0.06 + Math.cos(z * 0.3 + t * 0.7) * 0.05;
          }
          waterMesh.geometry.attributes.position.needsUpdate = true;
          if (waterMesh.material.map) waterMesh.material.map.offset.set(t * 0.008, t * 0.006);
        }
      }
      E3D.updateWeather(G, dt, { x: camTarget.x, z: camTarget.z });
      E3D.perfTick(G, dt);
      (INT.npcs || []).forEach(function (n) { if (n.ch) n.ch.update(dt); });
      /* 생물·풍선·상태이상 갱신 */
      updateCritters(dt);
      updateBalloons(dt);
      statusTick();
      // NPC 살짝 흔들림(빌보드 애니메이션이 없을 때만)
      npcObjs.forEach(function (n, i) {
        if (!n.obj || n.obj.userData.sprite) return;
        const s = n.obj.userData.sprite2;
        if (s) s.position.y = Math.sin(performance.now() / 600 + i) * 0.05;
      });
    }
    if (playerChar) playerChar.update(dt);
    if (GLBH.inst) { try { GLBH.inst.update(dt); } catch (e) { } }
    try { glbWaterPose(dt); } catch (e) { }
    try { updateWaterFx(dt); } catch (e) { }
    try { updateFires(dt); } catch (e) { }
    updateTfRings(dt);
    updateDittoAnim(dt);
    updateTransformFx(dt);
    /* 상태가 바뀌면(걷기·달리기·수영·잠수) 모델도 바꿔 입힌다 — 같은 모델이면 즉시 반환 */
    if (playerObj) syncGlbHero();
    /* 36차 — 수상이동형 고정 리그의 표시 상태를 매 프레임 확정한다(깜박임 0). */
    try { surfTick(dt); } catch (e) { }
    try { tickEmoteHold(); } catch (e) { }
    /* 27차 — 물에 들어갔다고 자동으로 '기술 변신'하지 않는다. 직접 고른 기술 변신만 유지·복원한다.
       30차 — 같은 기술을 매 프레임 다시 걸면 링·소리가 계속 울려 ‘계속 변신하는' 것처럼 보였다.
       고른 기술이 바뀔 때만 새로 걸고(syncSkillMode), 그 전에는 형태만 유지한다. */
    try { syncSkillMode(); } catch (e) { }
    mpTick(dt); mpSendPos(dt);
    if (G && !G.fallback) G.renderer.render(G.scene, G.camera);
    else if (G && G.fallback) draw2D();
    /* 화면 크기·캔버스 위치 점검 — 게임을 오갔다 와도 절대 1×1 로 남지 않게 */
    if ((tick.rsT = (tick.rsT || 0) + dt) > 0.5) { tick.rsT = 0; ensureCanvasHome(); }
    // HUD 시간
    if ((tick.hudT || 0) > 0.5) { tick.hudT = 0; updateHUD(); }
    tick.hudT = (tick.hudT || 0) + dt;
    // 채집한 자연물 다시 살아나기(10분)
    if ((tick.resT = (tick.resT || 0) + dt) > 2) { tick.resT = 0; propRevive(); }
    // 화면이 실제로 그려진 뒤 한 번 더 카메라 범위를 맞춘다(회전·크기 변화 대응)
    if (!tick.fitted && (tick.frames = (tick.frames || 0) + 1) > 12) { tick.fitted = true; fitView(); }
    if ((tick.fitT = (tick.fitT || 0) + dt) > 3) { tick.fitT = 0; if (!INT.open) fitView(); }
    // 기력 자연 회복
    PS.stamina = Math.min(100, PS.stamina + dt * 0.6);
  }

  /* 현재 화면의 캔버스 박스에 캔버스를 다시 붙이고 크기를 맞춘다 */
  function ensureCanvasHome() {
    if (!G || G.fallback || !G.renderer) return;
    let box = $('#p3-canvas-box');
    if (!box) {
      const st = $('#p3-stage');
      if (!st) return;
      box = el('div', 'g3d-box'); box.id = 'p3-canvas-box';
      st.insertBefore(box, st.firstChild);
    }
    const cv = G.renderer.domElement;
    if (cv.parentElement !== box) { box.appendChild(cv); E3D.resize(G); return; }
    E3D.sizeCheck(G);
  }

  /* WebGL 을 못 쓰는 기기: 2D 탑다운 대체 화면 */  function draw2D() {
    const cv = G.canvas;
    const box = cv.parentElement;
    const w = box.clientWidth, hgt = box.clientHeight;
    if (cv.width !== w || cv.height !== hgt) { cv.width = w; cv.height = hgt; cv.style.width = w + 'px'; cv.style.height = hgt + 'px'; }
    const g = cv.getContext('2d');
    g.fillStyle = '#1d3a5a'; g.fillRect(0, 0, w, hgt);
    const tile = Math.max(24, Math.min(w, hgt) / 11);
    const cx = w / 2, cy = hgt / 2;
    const px = Math.round(P.pos.x), pz = Math.round(P.pos.z);
    const R = Math.ceil(Math.max(w, hgt) / tile / 2) + 1;
    for (let dy = -R; dy <= R; dy++) {
      for (let dx = -R; dx <= R; dx++) {
        const x = px + dx, y = pz + dy;
        if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
        const t = W.type[y * SIZE + x];
        const col = { 0: '#14456e', 1: '#2a7fb8', 2: '#64bcdc', 3: '#f0dda6', 4: '#77c256', 5: '#8ad06a', 6: '#9ad86e', 7: '#4e9a48', 8: '#9a9488', 9: '#d8c49a', 10: '#e6dfd0', 11: '#a88456', 12: '#eef4f8', 13: '#3f9ad0', 14: '#4aa8d8', 15: '#8a8478' }[t] || '#77c256';
        g.fillStyle = col;
        g.fillRect(cx + dx * tile - tile / 2, cy + dy * tile - tile / 2, tile + 0.5, tile + 0.5);
      }
    }
    // 건물
    W.buildings.forEach(function (b) {
      const ox = (b.cx - px) * tile + cx, oz = (b.cy - pz) * tile + cy;
      g.fillStyle = b.roof || '#fff';
      g.fillRect(ox - b.w * tile / 2, oz - b.h * tile / 2, b.w * tile, b.h * tile);
      g.strokeStyle = '#fff'; g.strokeRect(ox - b.w * tile / 2, oz - b.h * tile / 2, b.w * tile, b.h * tile);
    });
    // NPC
    npcObjs.forEach(function (n) {
      if (!n.obj) return;
      g.fillStyle = '#fff';
      g.beginPath(); g.arc((n.obj.position.x - px) * tile + cx, (n.obj.position.z - pz) * tile + cy, tile * 0.3, 0, 7); g.fill();
    });
    // 플레이어
    g.fillStyle = '#E4573D';
    g.beginPath(); g.arc(cx, cy, tile * 0.36, 0, 7); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '11px sans-serif'; g.textAlign = 'center';
    g.fillText('2D 모드 (WebGL 미지원)', w / 2, hgt - 12);
  }

  /* ══════════ 이동 ══════════ */
  const KEYS = {};
  function bindInput() {
    const box = $('#p3-canvas-box');
    if (box) {
      box.addEventListener('pointerdown', onPointerDown);
      box.addEventListener('pointermove', onPointerMove);
      box.addEventListener('pointerup', onPointerUp);
      box.addEventListener('pointercancel', onPointerUp);
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', function () { if (G) { E3D.resize(G); fitLater(); } });
    if (window.ResizeObserver) {
      try {
        const ro = new ResizeObserver(function () { if (G) { E3D.resize(G); fitLater(); } });
        if (box) ro.observe(box);
      } catch (e) { }
    }
  }
  let drag = null;
  function onPointerDown(e) {
    if ($('#p3-panel') && $('#p3-panel').classList.contains('on')) return;
    if (e.target && e.target.closest && e.target.closest('.g3d-joy')) return;
    drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false, id: e.pointerId };
    const box = $('#p3-canvas-box');
    if (box) { try { box.setPointerCapture(e.pointerId); } catch (err) { } }
  }
  function onPointerMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && (Math.abs(e.clientX - drag.x) > 8 || Math.abs(e.clientY - drag.y) > 8)) drag.moved = true;
    if (drag.moved) {
      // 화면을 끌면 시점이 부드럽게 돌아간다
      LOOK.yaw -= (e.clientX - drag.lx) * 0.006;
      LOOK.pitch = clamp(LOOK.pitch + (e.clientY - drag.ly) * 0.004, LOOK.minPitch, LOOK.maxPitch);
      drag.lx = e.clientX; drag.ly = e.clientY;
    }
  }
  function onPointerUp(e) {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.moved) return;
    if (performance.now() - d.t > 600) return;
    tapToMove(e.clientX, e.clientY);
  }
  function boxFocus() { }

  const raycaster = new THREE.Raycaster ? new THREE.Raycaster() : null;
  /* 34차 — 화면에서 NPC를 콕 집으면 그 NPC에게 걸어가서 대화를 연다.
     (예전에는 땅만 골라 걸어가서, 주민이 서 있는 곳을 눌러도 대화가 걸리지 않았다) */
  function npcAtScreen(clientX, clientY) {
    if (!G || G.fallback) return null;
    const rect = G.renderer.domElement.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera({ x: nx, y: ny }, G.camera);
    const objs = [];
    npcObjs.forEach(function (n) { if (n.obj) objs.push(n.obj); });
    if (!objs.length) return null;
    const hits = raycaster.intersectObjects(objs, true);
    if (!hits.length) return null;
    let o = hits[0].object;
    while (o && objs.indexOf(o) < 0) o = o.parent;
    return npcObjs.find(function (n) { return n.obj === o; }) || null;
  }
  function tapToMove(clientX, clientY) {
    if (!G || G.fallback || !terrainMesh) return;
    /* NPC를 직접 너르면 걸어가서 대화 */
    const npcHit = npcAtScreen(clientX, clientY);
    if (npcHit) {
      const npos = npcHit.obj.position;
      if (Math.hypot(P.pos.x - npos.x, P.pos.z - npos.z) <= 3.0) {
        P.talkPending = null; P.target = null;
        try { talkTo(npcHit); } catch (e) { console.warn('talkTo', e); }
        return;
      }
      const dx = P.pos.x - npos.x, dz = P.pos.z - npos.z;
      const len = Math.hypot(dx, dz) || 1;
      P.target = { x: npos.x + dx / len * 1.7, z: npos.z + dz / len * 1.7 };
      P.talkPending = npcHit;
      P.dir.x = 0; P.dir.z = 0;
      return;
    }
    const rect = G.renderer.domElement.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera({ x: nx, y: ny }, G.camera);
    const hits = raycaster.intersectObjects(terrainMesh.children, false);
    if (!hits.length) return;
    const p = hits[0].point;
    const tx = clamp(p.x, 1, SIZE - 2), tz = clamp(p.z, 1, SIZE - 2);
    P.target = { x: tx, z: tz };
    P.talkPending = null;
    P.dir.x = 0; P.dir.z = 0;
    /* 30차 — 여기서 P.swimming 을 직접 바꾸면 탭한 지점의 타일(물가·모래)에 따라
       수영/변신 상태가 한 프레임 튀었다. 물 판정은 이동 갱신 한 곳에서만 한다. */
  }

  function onKeyDown(e) {
    if (!running) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'w'].indexOf(k) >= 0) { KEYS.up = 1; e.preventDefault(); }
    else if (['arrowdown', 's'].indexOf(k) >= 0) { KEYS.down = 1; e.preventDefault(); }
    else if (['arrowleft', 'a'].indexOf(k) >= 0) { KEYS.left = 1; e.preventDefault(); }
    else if (['arrowright', 'd'].indexOf(k) >= 0) { KEYS.right = 1; e.preventDefault(); }
    else if (k === ' ' || k === 'e') { e.preventDefault(); doAction(); }
    else if (k === 'f') { toggleDive(); }
    else if (k === 'escape') { closePanel(); }
    else if (k === 'i') { togglePanel('bag'); }
    else if (k === 'm') { togglePanel('map'); }
    else if (k === 'q') { LOOK.yaw += 0.25; }
    else if (k === 'z') { LOOK.pitch = clamp(LOOK.pitch + 0.12, LOOK.minPitch, LOOK.maxPitch); }
    else if (k === 'x') { LOOK.pitch = clamp(LOOK.pitch - 0.12, LOOK.minPitch, LOOK.maxPitch); }
  }
  function onKeyUp(e) {
    const k = e.key.toLowerCase();
    if (['arrowup', 'w'].indexOf(k) >= 0) KEYS.up = 0;
    if (['arrowdown', 's'].indexOf(k) >= 0) KEYS.down = 0;
    if (['arrowleft', 'a'].indexOf(k) >= 0) KEYS.left = 0;
    if (['arrowright', 'd'].indexOf(k) >= 0) KEYS.right = 0;
  }

  function blockedStep(x, z) {
    if (x < 1 || z < 1 || x > SIZE - 2 || z > SIZE - 2) return true;
    const i = W.at(Math.floor(x), Math.floor(z));
    if (i < 0) return true;
    if (W.block[i]) return true;
    if (solidAt(x, z, 0)) return true;   // 건물 박스는 그대로, 반지름은 wallNear 에서 한 번만
    /* 둥근 구조물(광장 분수대) — 뚫고 지나가지 못하고 돌아서 지나간다 */
    if (W.circles) {
      for (let c = 0; c < W.circles.length; c++) {
        const cc = W.circles[c];
        if (Math.hypot(x - cc.x, z - cc.z) < cc.r + 0.22) return true;
      }
    }
    return false;
  }
  /* 건물마다 실제 3D 외벽이 차지하는 사각형(렌더 기준) */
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
    /* 광장 분수대 — 원형 충돌. 반지름 1.5 분수대 + 몸 반지름 */
    W.circles = [];
    W.buildings.forEach(function (b) {
      if (b.kind !== 'plaza') return;
      W.circles.push({ x: b.cx, z: b.cy, r: 1.62 });
    });
    /* 27차 — 우리 집 옆 제작대도 몸이 통과하지 못하게 등록 */
    if (W.homeBench) {
      W.solids.push({ id: 'homeBench', kind: 'bench', x0: W.homeBench.x - 0.58, x1: W.homeBench.x + 0.58, z0: W.homeBench.z - 0.86, z1: W.homeBench.z + 0.86 });
    }
    /* 26차 — 안내소 옆 제작대도 몸이 통과하지 못하는 물체로 등록한다 */
    if (W.infoBench) {
      W.solids.push({ id: 'infoBench', kind: 'bench', x0: W.infoBench.x - 0.82, x1: W.infoBench.x + 0.82, z0: W.infoBench.z - 0.55, z1: W.infoBench.z + 0.55 });
    }
    W.buildings.forEach(function (b) {
      if (b.kind === 'plaza') return;          // 광장은 걸어다니는 곳
      let x0 = b.tx, x1 = b.tx + b.w, z0 = b.ty, z1 = b.ty + b.h;
      if (b.obj && window.THREE) {
        try {
          b.obj.updateMatrixWorld(true);
          b.obj.traverse(function (o) {
            if (!o.isMesh || !o.geometry) return;
            const bb = new THREE.Box3().setFromObject(o);
            if (!isFinite(bb.min.x) || !isFinite(bb.max.x)) return;
            if (bb.max.y < 0.3 || bb.min.y > 2.0) return;
            if (bb.max.x - bb.min.x > 40 || bb.max.z - bb.min.z > 40) return;
            x0 = Math.min(x0, bb.min.x); x1 = Math.max(x1, bb.max.x);
            z0 = Math.min(z0, bb.min.z); z1 = Math.max(z1, bb.max.z);
          });
        } catch (e) { }
      }
      W.solids.push({ id: b.id, kind: b.kind, x0: x0, x1: x1, z0: z0, z1: z1 });
    });
  }
  function dryGround(x, z) {
    const t = W.typeAt(x, z);
    return !(t === T.SEA || t === T.DEEP || t === T.RIVER || t === T.LAKE) && W.hAt(x, z) > SEA + 0.05;
  }
  function freeSpot(x, z) {
    if (!wallNear(x, z) && dryGround(x, z)) return { x: x, z: z };
    for (let r = 0.5; r <= 12; r += 0.5) {
      for (let a = 0; a < 16; a++) {
        const ang = a / 16 * Math.PI * 2;
        const nx = x + Math.cos(ang) * r, nz = z + Math.sin(ang) * r;
        if (!wallNear(nx, nz) && dryGround(nx, nz)) return { x: nx, z: nz };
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
  /* 벽(건물)은 두께가 있으므로 몸 반지름만큼 미리 막는다 — 옹면으로 비집고 들어가기 방지 */
  function wallNear(x, z, r) {
    r = r || PLAYER_R;
    return blockedStep(x - r, z) || blockedStep(x + r, z) || blockedStep(x, z - r) || blockedStep(x, z + r);
  }
  function stepHeightOK(fromx, fromz, tox, toz) {
    const h1 = Math.max(W.hAt(fromx, fromz), SEA - 0.2);
    const h2 = Math.max(W.hAt(tox, toz), SEA - 0.3);
    const ramp = W.ramp[W.at(tox | 0, toz | 0)] || W.ramp[W.at(fromx | 0, fromz | 0)];
    if (W.isWater(tox, toz)) return true; // 수영
    if (P.swimming || P.diving) return (h2 - (SEA - 0.3)) <= 1.5;  // 물에서 육지로 기어오르기
    /* 사다리를 놓은 자리 — 평지와 높이가 다른 절벽·언덕도 올라간다 */
    if (h2 - h1 > (ramp ? 0.95 : 0.78) && ladderNear(tox, toz) && (h2 - h1) <= 8) return true;
    return (h2 - h1) <= (ramp ? 0.95 : 0.78);
  }

  function inRoom(nx, nz) {
    return nx > -ROOM.w / 2 + 0.45 && nx < ROOM.w / 2 - 0.45 && nz > -ROOM.d / 2 + 0.45 && nz < ROOM.d / 2 - 0.3;
  }
  /* 같은 안내가 2.6초 안에 반복되지 않게 */
  function warnOnce(msg) {
    if (warnOnce.t && Date.now() - warnOnce.t < 2600) return;
    warnOnce.t = Date.now(); toast(msg);
  }
  function wetType(x, z) {
    const t = W.typeAt(x, z);
    return (t === T.DEEP || t === T.SEA || t === T.RIVER || t === T.LAKE) ? t : null;
  }
  function islandSpotAt(x, z) {
    for (let i = 0; i < ISL_SPOTS.length; i++) {
      const s0 = ISL_SPOTS[i];
      if (Math.hypot(x - s0.x, z - s0.y) <= s0.r + 4) return s0;
    }
    return null;
  }
  function hereIsland() {
    if (!PS.currentIsland) return null;
    return ISL_SPOTS.find(function (s0) { return s0.id === PS.currentIsland; }) || null;
  }
  function canWalk(fx, fz, nx, nz) {
    if (INT.open) {
      if (!inRoom(nx, nz)) return false;
      /* 가구·물품은 몸 반지름만큼 막아 통과하지 못하게 한다. 이미 겹쳐 있으면(발밑에 장식품을 놓은 경우) 빠져나올 수 있게 허용 */
      if (intHit(nx, nz) && !intHit(fx, fz)) return false;
      return true;
    }
    if (wallNear(nx, nz)) return false;
    /* ── 20차 19번: 서브섬은 라프라스의 배로만 드나든다 ──
       22차 — 바다로 걸어 들어가는 안내보다 먼저 검사해 '섬 밖은 배로만'이라고 알려 준다. */
    const here = hereIsland();
    if (here) {
      if (Math.hypot(nx - here.x, nz - here.y) > here.r * 1.35 + 4) {
        warnOnce('⛵ 섬 밖으로는 라프라스 선장의 배로만 나갈 수 있어요 — 남쪽 선착장에서 선장을 불러요');
        P.target = null; return false;
      }
    } else {
      if (islandSpotAt(nx, nz)) {
        warnOnce('🏝️ 서브섬에는 라프라스 선장의 배로만 갈 수 있어요 (선착장에서 출발)');
        P.target = null; return false;
      }
      if (Math.hypot(nx - CX, nz - CY) > 198) {
        warnOnce('🌊 여기서 더 나가면 깊은 바다예요 — 다른 섬은 선착장에서 라프라스를 불러요');
        P.target = null; return false;
      }
    }
    const wtTo = wetType(nx, nz), wtFrom = wetType(fx, fz);
    /* 34차 — 활공·자석 변신 중에는 바다·강·호수·웅덩이 위를 그대로 날아 건넌다 */
    const airMove = airFormOn();
    if (!airMove && wtTo && !wtFrom) {
      if (wtTo !== T.SEA && wtTo !== T.DEEP) {
        warnOnce('💧 강·호수·웅덩이에는 들어갈 수 없어요 — 바다에서만 헤엄칠 수 있어요 (다리를 놓아 보세요)');
        P.target = null; return false;
      }
      /* 35차 — 물가·모래톱을 스치는 동안(P.swimming=false, WATER_MODE만 켜짐)에도
         다시 바다로 걸어 들어갈 수 있어야 한다(예전에는 여기서 막혀 모래로 나오면 못 들어갔다) */
      if (!P.swimming && !P.diving && !WATER_LATCH.on) {
        warnOnce('🌊 바다에 들어가려면 물가에서 행동 버튼의 「바다에 들어가기」를 눌러요');
        P.target = null; return false;
      }
    }
    if (!airMove && wtTo && wtFrom && wtTo !== T.SEA && wtTo !== T.DEEP) return false;
    if (!airMove && (P.swimming || P.diving) && wtTo && wtTo !== T.SEA && wtTo !== T.DEEP) return false;
    /* 손에 물건(도구·아이템·음식)을 들고 있으면 물에 들어갈 수 없다 */
    if (!airMove && P.holding && !P.swimming && !P.diving && !W.isWater(fx, fz) && W.isWater(nx, nz)) {
      if (!canWalk.holdWarn || Date.now() - canWalk.holdWarn > 2600) {
        canWalk.holdWarn = Date.now();
        toast('🎒 ' + P.holding.name + '을(를) 들고 있어서 물에 들어갈 수 없어요 — ✋로 내려놓고 다시 가 보세요');
      }
      P.target = null;
      return false;
    }
    return stepHeightOK(fx, fz, nx, nz);
  }

  /* 24차 — 물(수상이동·잠수)에서 육지로 올라오면 지금 성별의 기본형(남 01_boy / 여 02_girl)으로.
     물대포·덩굴팔 같은 육상 기술 변신은 물에 잠깐 들어갔다 나와도 그대로 유지된다. */
  function backToLandForm() {
    const d = dittoState();
    /* 30차 — 물에서 쓰는 변신(수상이동·잠수)은 육지로 올라오면 풀어 준다 */
    const waterSel = (d.skill === 'surf' || d.skill === 'dive');
    const waterForm = (TFX.kind === 'surf' || TFX.kind === 'water' || TFX.kind === 'dive');
    if (!waterSel && !waterForm) return;
    if (waterSel) { d.skill = null; SKILL_APPLIED = null; saveState(); }
    TFX.persist = false;
    hideTransform(true);
    setWaterMode(false);
    P.waterT = 0; P.drySince = 0; P.wasWet = false;
    syncGlbHero();
    if (!d.skill) spawnTfRings();
    updateHUD();
    if (d.skill) return;                       /* 다른 육상 기술이 남아 있으면 그 모습 유지 */
    toast('🏝️ ' + (PS.gender === '남' ? '👦 남자' : '👧 여자') + ' 주인공 기본 모습으로 돌아왔어요');
  }

  /* 31차 — '확실한 육지' 판정: 내 타일이 물·물가가 아니고, 주변 2칸 안에 물·물가가 없다 */
  function waterNear(r, x, z) {
    /* 35차 — 타일 조회는 W.typeAt(내림)과 같은 기준을 쓴다.
       Math.round 를 쓰면 타일 경계(x.5)에 선 순간 옆 타일을 보게 되어
       '물에서 한 칸' 판정이 어긋났다(모래 물가에서 수상이동이 풀리던 원인). */
    const x0 = Math.floor(x), z0 = Math.floor(z);
    for (let rad = 1; rad <= r; rad++) {
      for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== rad) continue;
        const t = W.typeAt(x0 + dx, z0 + dz);
        if (t === T.SEA || t === T.DEEP || t === T.SHORE || t === T.RIVER || t === T.LAKE) return rad;
      }
    }
    return 99;
  }
  function isSureLand(x, z) {
    const t = W.typeAt(x, z);
    if (t === T.SEA || t === T.DEEP || t === T.SHORE || t === T.RIVER || t === T.LAKE) return false;
    if (t === T.SAND) return false;          /* 모래 물가도 '스치는' 자리로 본다 */
    /* 36차 — 모래·물가가 아닌 땅이면 거리와 상관없이 '확실한 육지'로 본다.
       (예전에는 물에서 2칸 이상 떨어져야 해서, 바닷가 풀밭·길에서 수상이동형이 영영 안 풀렸다) */
    return true;
  }

  function updatePlayer(dt) {
    if (!playerObj) return;
    if (VOYAGING.on) { P.vx = 0; P.vz = 0; P.target = null; P.speed = 0; return; }
    unstick();
    if (P.actionCd > 0) P.actionCd -= dt;
    /* 조이스틱 > 키보드 > 화면 탭 순서(카메라가 보는 방향 기준) */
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
    } else if (P.target) {
      const dx = P.target.x - P.pos.x, dz = P.target.z - P.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.25) { P.target = null; mag = 0; }
      else { dirX = dx / d; dirZ = dz / d; mag = 1; }
    } else mag = 0;
    if (mag > 0) { P.dir.x = dirX; P.dir.z = dirZ; }
    /* 달리기: Shift · 달리기 버튼 · 조이스틱 끝까지 */
    const stickFull = Math.hypot(jx, jy) > 0.86;
    const run = !!KEYS.shift || !!P.sprint || stickFull;
    let top = P.biking ? 8.4 : (P.diving ? 2.3 : P.swimming ? 3.2 : (run ? 6.6 : 4.2));
    /* 26차 28번 — 수상이동 ★단계가 높을수록 물 위 이동이 빨라진다 */
    if (P.swimming || P.diving) { try { if (waterSkillOn()) top *= skillMul('surf'); } catch (e) { } }
    const want = mag > 0 ? top * (0.45 + 0.55 * mag) : 0;
    const k = Math.min(1, dt * (mag > 0 ? 11 : 15));
    P.vx += (dirX * want - P.vx) * k;
    P.vz += (dirZ * want - P.vz) * k;
    if (!mag && Math.hypot(P.vx, P.vz) < 0.06) { P.vx = 0; P.vz = 0; }
    if (P.vx || P.vz) {
      const nx = P.pos.x + P.vx * dt, nz = P.pos.z + P.vz * dt;
      /* 달리기로 빨라도 벽을 건너뛰지 않게 잘게 나눠 검사 */
      const dx = nx - P.pos.x, dz = nz - P.pos.z;
      const dist = Math.hypot(dx, dz);
      const steps = Math.min(14, Math.max(1, Math.ceil(dist / 0.12)));
      for (let i = 0; i < steps; i++) {
        const tx = P.pos.x + dx / steps, tz = P.pos.z + dz / steps;
        if (canWalk(P.pos.x, P.pos.z, tx, tz)) { P.pos.x = tx; P.pos.z = tz; continue; }
        if (canWalk(P.pos.x, P.pos.z, tx, P.pos.z)) { P.pos.x = tx; P.vz = 0; continue; }
        if (canWalk(P.pos.x, P.pos.z, P.pos.x, tz)) { P.pos.z = tz; P.vx = 0; continue; }
        P.vx = 0; P.vz = 0; P.target = null;
        break;
      }
    }
    const spd = Math.hypot(P.vx, P.vz);
    P.speed = spd;
    /* 31차 — 앉아 있다가 조이스틱을 움직이면 일어나 걷는다 */
    if (P.sitOn && (mag > 0.07 || spd > 0.5)) { try { standUpFromSeat(); } catch (e) { } }
    /* 31차 — 제스쳐 중에 조이스틱·이동키로 움직이면 바로 기본 자세로 돌아와 걷는다 */
    if (P.emoteHold && (mag > 0.07 || spd > 0.5)) { try { clearEmote(true); } catch (e) { } }
    if (playerChar) {
      let mode;
      if (P.pose && P.poseT > 0) mode = P.pose;
      else if (P.biking) mode = 'bike';
      else if (P.diving) mode = 'dive';
      else if (P.swimming && P.wetFoot) mode = 'swim';
      else if (spd < 0.2) mode = 'idle';
      else if (spd > 5.0) mode = 'run';
      else if (P.holding) mode = 'carry';
      else mode = 'walk';
      playerChar.setMode(mode);
      P.mode = mode;
      glbPlayMode(mode);
      try { syncHeld3D(); } catch (e) { }
      if (P.poseT > 0) {
        P.poseT -= dt;
        if (P.poseT <= 0) { P.pose = null; playerChar.hold(P.holding ? 'item' : null, P.holding ? P.holding.color : null); }
      }
    }
    // 물 상태 판정
    /* 34차 — 화면에서 콕 집은 NPC에게 다가가면 대화가 열린다 */
    if (P.talkPending && !INT.open && !VOYAGING.on) {
      const tn = P.talkPending.obj;
      if (!tn || !tn.position) P.talkPending = null;
      else if (Math.hypot(P.pos.x - tn.position.x, P.pos.z - tn.position.z) <= 2.8 && Math.hypot(P.vx, P.vz) < 2.5) {
        const tgt = P.talkPending; P.talkPending = null; P.target = null;
        try { talkTo(tgt); } catch (e) { console.warn('talkTo', e); }
      }
    }
    if (INT.open) {
      P.swimming = false; P.diving = false;
      /* 31차 — 계단 위에서는 발높이가 계단을 따라 오르내리고, 꼭대기에서 다음 층으로 넘어간다 */
      let iy = 0;
      const sz = INT.stairZone;
      if (sz && P.pos.x > sz.x0 - 0.2 && P.pos.x < sz.x1 + 0.2 && P.pos.z > sz.z0 - 0.2) {
        const t = clamp((P.pos.z - sz.z0) / (sz.z1 - sz.z0), 0, 1);
        iy = t * sz.h;
        if (P.pos.z > sz.z1 - 0.12 && canGoUpFloor() && performance.now() > (INT.stairCd || 0)) {
          INT.stairCd = performance.now() + 1600;
          try { changeFloor(1); return; } catch (e) { }
        }
      }
      P.y += (iy - P.y) * Math.min(1, dt * 10);
    } else {
      const tw = W.typeAt(P.pos.x, P.pos.z);
      const wetTile = (tw === T.DEEP || tw === T.SEA || tw === T.RIVER || tw === T.LAKE);
      const swimWas = !!P.swimming;
      /* 34차 — 공중 이동 변신(활공·자석)은 물 위를 날아 건넌다.
         물 타일을 밟아도 수영·수상이동 판정을 켜지 않고, 수면 위 AIR_ALT 높이로 뜬다.
         (수상이동형으로 강제 전환되거나 물에 빠지지 않는다) */
      const air = airFormKind();
      if (air) {
        P.swimming = false; P.diving = false;
        P.wasWet = false; P.waterT = 0; P.drySince = 0; P.wetFoot = false;
        setWaterMode(false);
        P.airT = (P.airT || 0) + dt;
        const groundA = Math.max(W.hAt(P.pos.x, P.pos.z), SEA);
        const liftWant = wetTile ? AIR_ALT : 0;
        P.airLift = (P.airLift || 0) + (liftWant - (P.airLift || 0)) * Math.min(1, dt * 3.6);
        if (P.airLift < 0.02) P.airLift = 0;
        const pyA = groundA + P.airLift + (wetTile ? Math.sin(P.airT * 2.6) * 0.09 : 0);
        P.y += (pyA - P.y) * Math.min(1, dt * 7);
        P.airOverWater = !!wetTile;
      } else {
      P.airLift = 0; P.airOverWater = false;
      /* 35차 — 물리 상태(P.swimming)와 외형 유지(WATER_MODE)를 완전히 분리했다.
         34차까지는 `onWater = wetTile || ((SHORE||SAND) && 이미 물이었음)` 하나로 둘을 같이 썼고,
         그 때문에 해변 모래사장을 걷는 동안에도 P.swimming 이 true 로 남아
           · 걸어서 나와도 육지 복귀(backToLandForm)가 영원히 실행되지 않고,
           · 🟣 메타몽 변신 버튼이 계속 숨겨져 있었다.
         이제
           · P.swimming = '진짜 물 타일(바다·깊은바다·강·호수)' 위에서만 true.
             물가(SHORE)·모래(SAND)로 발을 딛는 순간 false → 🟣 버튼이 바로 다시 보인다.
           · 외형(10_surf)은 WATER_MODE 하나로만 유지한다. 바다에서 나와 해변 물가·물에 닿은
             모래를 스치는 동안에는 WATER_MODE 를 끄지 않아 한 프레임도 기본형으로 튀지 않는다.
           · 확실한 육지(isSureLand)로 올라오면 0.35초 안에 성별 기본형으로 돌아온다. */
      const wasInWater = !!(P.swimming || P.diving || P.wasWet || P.waterT || WATER_LATCH.on);
      /* 36차 — 물가·모래톱을 '스치는' 중인가 — 외형만 유지하고 물리 상태는 땅으로 본다.
         물에 들어온 뒤에는 물가(SHORE)·모래(SAND) **어디에 있든 거리 제한 없이** 유지한다.
         (사용자: "이미 바다에 들어온 상태에서는 ... 땅색의 육지로 올라오기 전에는 수상이동형만 유지")
         확실한 땅으로 완전히 올라와 0.25초가 지나야 기본형으로 돌아간다. */
      const shoreLinger = wasInWater && (tw === T.SHORE ||
        (tw === T.SAND && waterNear(4, P.pos.x, P.pos.z) <= 2));
      /* 37차 — 모래라도 물에서 3칸 넘게 떨어진 '넓은 모래밭 안쪽'은 육지로 본다.
         (해변 모래를 계속 수상이동형으로 걸어다니던 문제 → 물가 근처 모래에서만 유지) */
      P.swimming = wetTile;
      if (!wetTile) P.diving = false;
      P.wetFoot = wetTile;
      if (wetTile) {
        P.waterT = performance.now(); P.drySince = 0;
        setWaterMode(true);
      } else if (shoreLinger) {
        /* 물가·모래톱 — 외형(WATER_MODE)은 그대로 두고, 육지 복귀 유예 타이머만 비운다 */
        P.drySince = 0;
      }
      const ground = Math.max(W.hAt(P.pos.x, P.pos.z), SEA - 0.35);
      let py = (P.sitOn ? P.sitOn.y : ground);
      if (P.swimming) {
        if (P.diving) {
          /* 27차 — 잠수는 수면 바로 아래가 아니라 '심해'까지 내려간다.
             바닥이 더 얕으면 바닥 위에서 멈춘다(모래·바위를 뚫지 않게). */
          const bed = Math.min(W.hAt(P.pos.x, P.pos.z), SEA - 0.6);
          py = Math.max(bed + 0.35, SEA - DIVE_DEPTH);
        } else {
          py = SEA - (W.isDeep(P.pos.x, P.pos.z) ? 0.5 : 0.26);
        }
      }
      P.y += (py - P.y) * Math.min(1, dt * (P.diving ? 7 : 10));
      /* 24차 — 수상이동·잠수로 물에 있다가 육지로 올라오면 성별 기본형으로 돌아온다.
         35차 — 확실한 육지면 0.26초, 물에서 한두 칸 떨어진 땅이면 0.9초 뒤 돌아온다.
         (물가·모래톱에서 스치는 동안은 위의 shoreLinger 로 여기까지 오지 않는다)
         37차 — 물에 들어가지 않고 기술창에서 수상이동/잠수를 골라 땅에서 변신한 경우에도
         육지에 서 있으면 WATER_MODE 가 꺼져 있어 영영 안 풀리던 문제 → 기술 변신까지 함께 본다. */
      var waterKind = false;
      try {
        var sk0 = dittoState().skill;
        waterKind = (sk0 === 'surf' || sk0 === 'dive' || TFX.kind === 'surf' || TFX.kind === 'dive');
      } catch (e0) { }
      if (!P.swimming && !shoreLinger && (WATER_LATCH.on || waterKind)) {
        if (!P.drySince) P.drySince = performance.now();
        const sure = isSureLand(P.pos.x, P.pos.z);
        /* 36차 — 확실한 땅(모래·물가가 아닌 땅)에 완전히 올라오면 0.25초 뒤 기본형.
           바위·눈처럼 애매한 땅은 조금 더 기다린다(경계를 한 칸씩 오갈 때의 깜박임 방지). */
        const need = sure ? 250 : 1200;
        if (performance.now() - P.drySince > need) {
          try { backToLandForm(); } catch (e) { }
          /* 37차 — 기술 선택까지 반드시 함께 해제(어떤 경로로 변신했든 육지에서는 기본형) */
          try { var dk0 = dittoState(); if (dk0.skill === 'surf' || dk0.skill === 'dive') { dk0.skill = null; SKILL_APPLIED = null; saveState(); } } catch (e1) { }
          try { if (TFX.kind === 'surf' || TFX.kind === 'dive') { TFX.persist = false; hideTransform(true); } } catch (e2) { }
          try { syncGlbHero(); } catch (e3) { }
          P.drySince = 0; P.waterT = 0; P.wasWet = false; setWaterMode(false);
        }
      }
      P.wasWet = !!P.swimming;
      /* 물에서 나오거나 들어가는 순간 HUD 를 바로 갱신 — 🟣 메타몽 버튼이
         0.5초 주기 갱신을 기다리지 않고 즉시 나타나고/사라진다. */
      if (!!P.swimming !== swimWas) { try { updateHUD(); } catch (e) { } }
      }
    }
    playerObj.position.set(P.pos.x, P.y, P.pos.z);
    // 방향 회전(부드럽게)
    const targetRot = Math.atan2(P.dir.x, P.dir.z);
    let cur = playerObj.rotation.y;
    let d2 = targetRot - cur;
    while (d2 > Math.PI) d2 -= Math.PI * 2;
    while (d2 < -Math.PI) d2 += Math.PI * 2;
    playerObj.rotation.y = cur + d2 * Math.min(1, dt * 12);
    // 잠수: 물속이면 물 표시 숨김
  }

  /* 26차 — 포코피아에서는 바이크를 없앴다(바이올렛의 미라이돈 라이드는 그대로).
     31차 — 물조리개(물뿌리개)도 모든 기능에서 없앴다. */
  function isGoneName(n) { return /바이크|자전거|물조리개|물뿌리개/.test(String(n || '')); }
  function isBikeName(n) { return /바이크|자전거/.test(String(n || '')); }
  function toggleBike() {
    P.biking = false;
    toast('🏝️ 포코피아에서는 바이크를 타지 않아요 — 걸어서 섬을 둘러봐요!');
  }
  function toggleDive() {
    if (!P.swimming) { toast('물속에서만 잠수할 수 있어요'); return; }
    P.diving = !P.diving;
    if (P.diving) {
      /* 30차 — 잠수 기술을 배웠으면 잠수형(14_dive)으로 변신해 심해로 내려간다 */
      const diveOK = diveSkillOn();
      toast(diveOK ? '🫧 잠수형으로 변신! — 심해로 내려가 바닥의 해양생물에게 다가가 보세요'
                    : '🫧 잠수했어요 — 바닥의 해양생물에게 다가가 잡아 보세요');
      SND.splash && SND.splash();
      if (playerChar) playerChar.emote('jump');
      if (diveOK) { try { spawnTfRings(); } catch (e) { } }
      for (let i = 0; i < 2; i++) spawnSeabed();
    } else {
      /* 30차 — 수면으로 올라오면 수상이동을 배웠을 때 수상이동형으로 돌아온다 */
      const surfOK = waterSkillOn();
      toast(surfOK ? '🌊 수면으로 떠올라 수상이동형으로 돌아왔어요' : '🌊 수면으로 떠올랐어요');
      SND.splash && SND.splash();
      if (surfOK) { try { spawnTfRings(); } catch (e) { } }
    }
    try { syncGlbHero(); } catch (e) { }
    applyWeatherVisual();
    updateHUD();
  }

  /* ══════════ 27차 — 사람 수영·잠수 자세 + 물 연출 ══════════
     · 수상이동(10_surf)·잠수(14_dive) 기술을 배우기 전에는 사람(01_boy/02_girl)이
       물 위를 '걷는' 것처럼 보였다. 이제 몸을 눕혀 헤엄치고, 잠수하면 심해로 내려간다.
     · 물보라 파문(수영)과 물거품(잠수)을 3D로 띄운다. */
  const DIVE_DEPTH = 3.4;                    /* 수면(SEA)에서 잠수하는 깊이 */
  const WPOSE = { on: false, t: 0 };
  const _wq = new THREE.Quaternion(), _wax = new THREE.Vector3(1, 0, 0);
  function glbWaterPose(dt) {
    const wrap = GLBH.wrap, inst = GLBH.inst;
    if (!wrap) return;
    const human = /^0[12]_/.test(String(GLBH.id || ''));
    const inWater = !!(P.diving || (P.swimming && P.wetFoot));
    if (!inWater || !human) {
      if (WPOSE.on) { wrap.rotation.x = 0; wrap.rotation.z = 0; wrap.position.set(0, 0, 0); WPOSE.on = false; }
      return;
    }
    const h = GLBH.height || 1.75;
    const dive = !!P.diving;
    WPOSE.on = true; WPOSE.t += dt;
    const tilt = dive ? 1.34 : 1.18;          /* 몸을 앞으로 눕힌다(라디안) */
    const bob = Math.sin(WPOSE.t * (dive ? 2.2 : 3.0)) * (dive ? 0.04 : 0.06);
    wrap.rotation.x = tilt;
    wrap.rotation.z = Math.sin(WPOSE.t * 2.0) * 0.06;
    /* 눕힌 몸의 중심이 물높이(발 위치)에 오도록 되돌린다 */
    wrap.position.y = -0.5 * h * Math.cos(tilt) + bob - (dive ? 0.12 : 0.02);
    wrap.position.z = -0.5 * h * Math.sin(tilt);
    /* 팔·다리 젓기 — 자유형 크롤(수영) / 잠수는 천천히 유영 */
    const rig = inst && inst.rig;
    if (!rig || !rig.bones || !rig.rest) return;
    const sp = dive ? 2.5 : 3.7;
    const ph = Math.sin(WPOSE.t * sp), ph2 = Math.cos(WPOSE.t * sp);
    function put(k, ang) {
      const b = rig.bones[k], r = rig.rest[k];
      if (!b || !r) return;
      _wq.setFromAxisAngle(_wax, ang);
      b.quaternion.copy(r).premultiply(_wq);
    }
    put('armL', -1.42 - ph * 0.92);
    put('armR', -1.42 + ph * 0.92);
    put('elbL', -0.22 - Math.max(0, ph) * 0.55);
    put('elbR', -0.22 - Math.max(0, -ph) * 0.55);
    put('legL', Math.sin(WPOSE.t * sp * 1.7) * 0.26);
    put('legR', -Math.sin(WPOSE.t * sp * 1.7) * 0.26);
    put('kneeL', 0.20 + Math.max(0, ph2) * 0.22);
    put('kneeR', 0.20 + Math.max(0, -ph2) * 0.22);
    put('ankL', -0.14); put('ankR', -0.14);
  }
  /* 물보라 파문(수영) + 물거품(잠수) */
  const WFX = { rings: [], bubs: [], t: 0, bubT: 0 };
  function spawnRing(x, z) {
    if (!worldRoot) return;
    let r = WFX.rings.find(function (o) { return !o.on; });
    if (!r) {
      if (WFX.rings.length >= 10) return;
      const m = new THREE.Mesh(new THREE.RingGeometry(0.30, 0.46, 18),
        new THREE.MeshBasicMaterial({ color: 0xEAF9FF, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.userData.keep = true;
      worldRoot.add(m);
      r = { mesh: m, on: false, t: 0 };
      WFX.rings.push(r);
    }
    r.on = true; r.t = 0;
    r.mesh.position.set(x, SEA + 0.06, z);
    r.mesh.scale.setScalar(1);
    r.mesh.material.opacity = 0.62;
    r.mesh.visible = true;
  }
  function initBubbles() {
    if (WFX.bubs.length || !worldRoot) return;
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.06 + Math.random() * 0.05, 6, 5),
        new THREE.MeshBasicMaterial({ color: 0xDFF6FF, transparent: true, opacity: 0.5, depthWrite: false }));
      m.userData.keep = true; m.visible = false;
      worldRoot.add(m);
      WFX.bubs.push({ mesh: m, rise: 0.35 + Math.random() * 0.5, off: Math.random() * 6.28, sp: 0.4 + Math.random() * 0.5 });
    }
  }
  function updateWaterFx(dt) {
    if (!G || INT.open) return;
    WFX.t += dt;
    /* 수영: 일정 간격으로 물보라 파문 */
    if (P.swimming && !P.diving && WFX.t > 0.26) {
      WFX.t = 0;
      spawnRing(P.pos.x, P.pos.z);
    }
    WFX.rings.forEach(function (r) {
      if (!r.on) return;
      r.t += dt;
      const k = r.t / 0.95;
      if (k >= 1) { r.on = false; r.mesh.visible = false; return; }
      r.mesh.scale.setScalar(1 + k * 2.1);
      r.mesh.material.opacity = 0.62 * (1 - k);
    });
    /* 잠수: 물거품이 위로 떠오른다 */
    if (P.diving) initBubbles();
    WFX.bubT += dt;
    WFX.bubs.forEach(function (b, i) {
      const m = b.mesh;
      if (!P.diving) { m.visible = false; return; }
      if (!m.visible) {
        m.visible = true;
        m.position.set(P.pos.x + Math.cos(b.off + i) * (0.25 + (i % 4) * 0.22), P.y + (i % 3) * 0.25, P.pos.z + Math.sin(b.off + i * 1.7) * (0.25 + (i % 3) * 0.2));
      }
      m.position.y += b.rise * dt;
      m.position.x += Math.sin(WFX.bubT * b.sp + b.off) * 0.12 * dt;
      if (m.position.y > SEA - 0.15) {
        m.position.set(P.pos.x + Math.cos(b.off + i + WFX.bubT) * 0.5, P.y - 0.1, P.pos.z + Math.sin(b.off + i) * 0.5);
      }
    });
  }

  /* NPC 배회 */
  var NPC_AMBIENT = { t: 7 };
  function updateNPCs(dt) {
    const now = performance.now();
    /* 37차 — 가까운 주민이 가끔 한 마리만 운다(ambient).
       CRY 의 ambient 가드가 '이미 울리는 소리·직전 울음 0.9초'를 건너뛰므로 절대 겹치지 않는다. */
    NPC_AMBIENT.t -= (dt || 0);
    if (NPC_AMBIENT.t <= 0) {
      NPC_AMBIENT.t = 9 + Math.random() * 8;
      try {
        const near = npcObjs.filter(function (n) {
          return n.obj && n.kind !== 'human' && Math.hypot(n.obj.position.x - P.pos.x, n.obj.position.z - P.pos.z) < 16;
        });
        if (near.length && window.CRY) {
          const n = near[Math.floor(Math.random() * near.length)];
          const cid = npcCryId(n);
          if (cid) CRY.play(cid, { mood: 'happy', ambient: true });
        }
      } catch (e) { }
    }
    npcObjs.forEach(function (n) {
      if (!n.obj) return;
      const isFixed = n.kind === 'fixed' || n.kind === 'lapras';
      n.timer -= dt;
      if (!n.target && n.timer <= 0) {
        const r = mulberry32(hashStr(n.id + Math.floor(now / 7000)));
        const rad = isFixed ? 1.6 : (n.kind === 'villager' ? 4.5 : 3);
        const ang = r() * Math.PI * 2;
        let tx = n.home.x + Math.cos(ang) * rad, tz = n.home.y + Math.sin(ang) * rad;
        /* 물에 들어가지 않는다(라프라스 선장 제외) */
        const canWater = n.id === 'lapras_dock' || n.kind === 'lapras';
        if ((canWater || !W.isWater(tx, tz)) && !blockedStep(tx, tz)) n.target = { x: tx, z: tz };
        n.timer = 3 + r() * 5;
      }
      if (n.target) {
        const dx = n.target.x - n.obj.position.x, dz = n.target.z - n.obj.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.2) { n.target = null; }
        else {
          const sp = (isFixed ? 0.7 : 0.9) * dt;
          const nx = n.obj.position.x + dx / d * sp, nz = n.obj.position.z + dz / d * sp;
          /* 26차 — 다음 한 걸음이 건물·제작대·물이면 멈추고 다른 방향을 고른다(건물 통과 금지) */
          const canWater2 = n.id === 'lapras_dock' || n.kind === 'lapras';
          if ((canWater2 || !W.isWater(nx, nz)) && !blockedStep(nx, nz)) {
            n.obj.position.x = nx;
            n.obj.position.z = nz;
            n.obj.position.y = Math.max(W.hAt(nx, nz), SEA - 0.3);
            const sp2 = n.obj.userData.sprite;
            if (sp2) sp2.scale.x = Math.abs(sp2.scale.x) * (dx < 0 ? -1 : 1);
          } else {
            n.target = null;
            n.timer = 0.3 + Math.random() * 1.2;
          }
        }
        n.pos.x = n.obj.position.x; n.pos.z = n.obj.position.z;
      }
    });
  }

  /* ══════════ 상호작용 ══════════ */
  function nearBuilding() {
    for (let i = 0; i < W.buildings.length; i++) {
      const b = W.buildings[i];
      if (P.pos.x > b.tx - 1.2 && P.pos.x < b.tx + b.w + 1.2 && P.pos.z > b.ty - 1.2 && P.pos.z < b.ty + b.h + 1.6) return b;
    }
    return null;
  }
  function nearNPC() {
    let best = null, bd = 1e9;
    npcObjs.forEach(function (n) {
      if (!n.obj) return;
      /* 라프라스 선장은 데크가 넓어 조금 더 멀리서도, 주민·방문객은 3칸 안에서 말을 걸 수 있게 */
      const lim = n.kind === 'lapras' ? 3.4 : 3.0;
      const d = dist(P.pos.x, P.pos.z, n.obj.position.x, n.obj.position.z);
      if (d < lim && d < bd) { bd = d; best = n; }
    });
    return best;
  }
  function nearGroundItem() {
    let best = null, bd = 1.8;
    PS.ground.forEach(function (g) {
      const d = dist(P.pos.x, P.pos.z, g.x + 0.5, g.y + 0.5);
      if (d < bd) { bd = d; best = g; }
    });
    return best;
  }
  function nearTree(maxd) {
    let best = null, bd = maxd || 1.6;
    const G2 = (PS.gone && PS.gone.t) || {};
    for (let i = 0; i < W.trees.length; i++) {
      if (G2[i]) continue;
      const t = W.trees[i];
      const d = dist(P.pos.x, P.pos.z, t.x, t.y);
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }
  /* 채집 대상 — 사라진 자리는 건너뛴다 */
  function nearList(list, goneKey, maxd) {
    const G2 = (PS.gone && PS.gone[goneKey]) || {};
    let best = null, bd = maxd, bi = -1;
    for (let i = 0; i < list.length; i++) {
      if (G2[i]) continue;
      const o = list[i];
      const d = dist(P.pos.x, P.pos.z, o.x, o.y);
      if (d < bd) { bd = d; best = o; bi = i; }
    }
    return best ? { o: best, i: bi, d: bd } : null;
  }
  function nearRock(maxd) { return nearList(W.rocks, 'r', maxd || 1.9); }
  function nearFlower(maxd) { return nearList(W.flowers, 'f', maxd || 2.8); }

  /* ══════════ 손에 든 도구 ══════════
     도구 선택 버튼을 없앴으므로, 가방에서 '들기'로 손에 든 물건 이름으로 도구를 알아낸다. */
  const HELD_TOOL = [['낚싯대', 'rod'], ['잠자리채', 'net'], ['새총', 'sling'], ['곡괭이', 'pick'], ['도끼', 'axe'], ['삽', 'shovel']];
  function heldTool() {
    const nm = P.holding && P.holding.name;
    if (nm) {
      for (let i = 0; i < HELD_TOOL.length; i++) if (nm.indexOf(HELD_TOOL[i][0]) >= 0) return HELD_TOOL[i][1];
    }
    return P.tool || null;
  }
  function useHeldTool(kind, n) { return useTool(heldTool() === kind ? kind : null, n || 1); }

  /* ══════════ 물가의 종류 — 바다 · 강 · 호수·웅덩이 ══════════ */
  const WATER_KIND = {};
  WATER_KIND[T.DEEP] = { key: 'sea', label: '바다' };
  WATER_KIND[T.SEA] = { key: 'sea', label: '바다' };
  WATER_KIND[T.RIVER] = { key: 'river', label: '강' };
  WATER_KIND[T.LAKE] = { key: 'lake', label: '호수·웅덩이' };
  function waterKindNear(r) {
    r = r || 3.8;
    let best = null, bd = r + 0.01;
    for (let dz = -r; dz <= r + 0.001; dz += 0.8) {
      for (let dx = -r; dx <= r + 0.001; dx += 0.8) {
        const k = WATER_KIND[W.typeAt(P.pos.x + dx, P.pos.z + dz)];
        if (!k) continue;
        const d = Math.hypot(dx, dz);
        if (d < bd) { bd = d; best = k; }
      }
    }
    return best ? { key: best.key, label: best.label, d: bd } : null;
  }

  /* 서식지별 물고기 — 물의 종류마다 다른 종이 살고, 잡히는 종은 매번 랜덤이다 */
  const FRESH_FISH = {
    lake: [['붕어', 1], ['잉어', 3], ['금붕어', 4], ['미꾸라지', 1], ['송사리', 1], ['피라미', 1], ['참붕어', 2], ['돌고기', 2], ['베스', 3], ['가물치', 4], ['큰입배스', 3]],
    river: [['은어', 2], ['송어', 3], ['산천어', 4], ['연어', 4], ['뱀장어', 3], ['꺽지', 2], ['쏘가리', 5], ['누치', 2], ['모래무지', 1], ['황어', 2], ['메기', 2], ['은붕어', 2]]
  };
  const FISH_W = { 1: 30, 2: 20, 3: 12, 4: 6, 5: 2 };
  function seaFishPool() {
    const m = gameMonth();
    const all = CAT.sea.filter(function (s) { return s.group === '물고기' && !s.needDive; });
    let pool = all.filter(function (s) { return s.months[m - 1]; });
    /* 그 달에 잡히는 바다 물고기가 너무 적으면(겨울 등) 일 년 내내 사는 종까지 넓힌다 */
    if (pool.length < 6) pool = all;
    return pool;
  }
  function pickFishSeaNames() { return seaFishPool().map(function (s) { return s.name; }); }
  function pickFish(key) {    if (key === 'sea') {
      const pool = seaFishPool();
      const sp = pickRarity(pool.length ? pool : CAT.sea);
      return { name: sp.name, icon: sp.icon || '🐟', rarity: sp.rarity || 1, id: sp.id, sea: true };
    }
    const rows = FRESH_FISH[key] || FRESH_FISH.lake;
    let sum = 0;
    rows.forEach(function (r) { sum += FISH_W[r[1]] || 5; });
    let x = Math.random() * sum, sel = rows[0];
    for (let i = 0; i < rows.length; i++) { x -= (FISH_W[rows[i][1]] || 5); if (x <= 0) { sel = rows[i]; break; } }
    return { name: sel[0], icon: '🐟', rarity: sel[1], id: null, sea: false };
  }

  /* 도구를 쓸 때 잠깐 취하는 자세 */
  function actPose(pose, sec) {
    P.pose = pose; P.poseT = sec;
    if (playerChar) playerChar.setMode(pose);
  }
  /* 꽃에 물을 줄 때 튀는 물방울 */
  /* 제작 불똥 — 노란 빛 조각이 튄다 */
  function sxBurst(x, y, z, color, n) {
    try { fxBurst(x, y, z, '#' + (color || 0xFFE0A0).toString(16).padStart(6, '0'), n || 10, 'spark'); } catch (e) { }
  }
  function dropletFx(x, y, z, n) {
    if (!G || G.fallback || !worldRoot) return;
    const cnt = n || 9, drops = [];
    for (let i = 0; i < cnt; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 4), new THREE.MeshBasicMaterial({ color: 0x9edeff }));
      m.position.set(x, y, z);
      worldRoot.add(m);
      drops.push({ m: m, vx: (Math.random() - 0.5) * 1.4, vy: 1.2 + Math.random() * 1.1, vz: (Math.random() - 0.5) * 1.4 });
    }
    const t0 = performance.now();
    const iv = setInterval(function () {
      const k = (performance.now() - t0) / 700;
      drops.forEach(function (d) {
        d.vy -= 0.055; d.m.position.x += d.vx * 0.03; d.m.position.z += d.vz * 0.03; d.m.position.y += d.vy * 0.03;
      });
      if (k >= 1) { clearInterval(iv); drops.forEach(function (d) { if (d.m.parent) d.m.parent.remove(d.m); }); }
    }, 24);
  }

  /* 기술 발동 조각 효과 — 물·불·바위·잎·전기·반짝임 */
  function fxBurst(x, y, z, color, n, kind) {
    if (!G || G.fallback || !worldRoot) return;
    const cnt = n || 10, arr = [];
    const geo = (kind === 'leaf' || kind === 'cut') ? new THREE.ConeGeometry(0.07, 0.16, 4)
      : (kind === 'rock' || kind === 'crush') ? new THREE.DodecahedronGeometry(0.06, 0)
        : (kind === 'electric' || kind === 'power' || kind === 'teleport') ? new THREE.OctahedronGeometry(0.06, 0)
          : new THREE.SphereGeometry(0.055, 5, 4);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color || '#FFFFFF') });
    for (let i = 0; i < cnt; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x + (Math.random() - 0.5) * 0.5, y + Math.random() * 0.3, z + (Math.random() - 0.5) * 0.5);
      worldRoot.add(m);
      arr.push({ m: m, vx: (Math.random() - 0.5) * 1.8, vy: 1.2 + Math.random() * 1.6, vz: (Math.random() - 0.5) * 1.8, sp: 0.6 + Math.random() * 0.8 });
    }
    const t0 = performance.now();
    const iv = setInterval(function () {
      const k = (performance.now() - t0) / 650;
      arr.forEach(function (d) {
        d.vy -= 0.075; d.m.position.x += d.vx * 0.035 * d.sp; d.m.position.z += d.vz * 0.035 * d.sp; d.m.position.y += d.vy * 0.035;
        d.m.rotation.x += 0.15; d.m.rotation.y += 0.12;
      });
      if (k >= 1) { clearInterval(iv); arr.forEach(function (d) { if (d.m.parent) d.m.parent.remove(d.m); }); }
    }, 24);
  }

  /* 낚싯대 + 채집하기 — 물가에서 자동으로 낚시, 물 종류에 맞는 물고기가 랜덤으로 */
  function fishByWater() {
    if (P.swimming || P.diving) { toast('🎣 낚시는 물가 땅에서 해요'); return; }
    const wk = waterKindNear(3.8);
    if (!wk) { toast('🎣 낚싯대를 들고 물가로 더 가까이 가 주세요'); return; }
    if (!useStamina(2)) return;
    if (!useHeldTool('rod', 1)) return;
    P.actionCd = 1.7; P.target = null;
    actPose('fish', 1.3);
    SND.fish && SND.fish();
    toast('🎣 ' + wk.label + '에 낚싯줄을 던졌어요…');
    clearTimeout(fishByWater.tm);
    fishByWater.tm = setTimeout(function () {
      const sp = pickFish(wk.key);
      const r = addItem(sp.name, sp.icon, 1, { cat: '해양생물', key: sp.id || undefined, stack1: true });
      if (!r.ok) dropToGround(sp.name, sp.icon, 1, '해양생물');
      if (sp.sea && sp.id) PS.dex.sea[sp.id] = 1;
      toast('🎣 ' + sp.icon + ' ' + sp.name + '을(를) 낚았어요! (' + wk.label + ')');
      SND.win && SND.win();
      addExp(8 + (sp.rarity || 1) * 5); PS.stats.caught++; saveState();
      if (curPanel) renderPanel();
      if (playerChar) playerChar.emote('clap');
    }, 1250);
  }

  /* 31차 — 물조리개를 없앴다. 꽃 앞에서 행동하기를 누르면 손으로 물을 준다. */
  function waterFlower() {
    const fl = nearFlower(2.8);
    if (!fl) { toast('💧 꽃 앞으로 가까이 가 주세요'); return; }
    if (!useStamina(1)) return;
    P.actionCd = 1.2; P.target = null;
    actPose('water', 1.1);
    SND.splash && SND.splash();
    dropletFx(fl.o.x, surfaceY(fl.o.x, fl.o.y) + 0.35, fl.o.y);
    PS.stats.watered = (PS.stats.watered || 0) + 1;
    if (Math.random() < 0.3) {
      addItem('꽃잎', '🌸', 1, { cat: '꽃' });
      toast('💧 꽃에 물을 줬어요 — 꽃잎을 얻었어요!');
    } else {
      toast('💧 꽃에 물을 줬어요 — 싱싱해졌어요!');
    }
    addExp(3); saveState();
  }

  /* ── 물품 그림 아이콘 (경량 인라인 SVG) ─────────────────────
     상점·안내소·의상실·가방·제작창 리스트에서 이모지 대신 실제 물품 모양을 그려 준다.
     문자열만 만들 뿐이라 용량 부담이 거의 없다. */
  /* ── 목록 그림(아이콘) — 이름에 맞는 그림을 인라인 SVG 로 그린다 ─────────
     20차: 예전에는 이름 몇 가지 정규식에만 걸리고 나머지는 '?' 네모로 나와
     물품·요리·벽지 그림이 실제 물건과 어긋났다. 동물의 숲 목록처럼
     이름의 종류를 촘촘히 나눠(곡물·채소·과일·물고기·곤충·조개·벽지·바닥·
     가구·주방·욕실·운동·전등·의상·음식·도구…) 그 물건 모양으로 그린다. */
  const ICON_CACHE = {};
  function pokIcon(name, fallback) {
    const key = String(name || '') + '|' + String(fallback || '');
    if (ICON_CACHE[key]) return ICON_CACHE[key];
    const n = String(name || '');
    let hh = 0;
    for (let i = 0; i < n.length; i++) hh = (hh * 31 + n.charCodeAt(i)) >>> 0;
    const C = function (arr) { return arr[hh % arr.length]; };
    const S = function (inner, bg) {
      return '<svg viewBox="0 0 32 32" width="26" height="26" style="display:block;margin:auto">' +
        (bg ? '<rect x="1" y="1" width="30" height="30" rx="8" fill="' + bg + '"/>' : '') + inner + '</svg>';
    };
    const R = function (x, y, w, h, rx, f) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + f + '"/>'; };
    const Ci = function (cx, cy, r, f, st) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + f + '"' + (st ? ' stroke="' + st + '" stroke-width="1"' : '') + '/>'; };
    const P2 = function (d, f, st) { return '<path d="' + d + '" fill="' + f + '"' + (st ? ' stroke="' + st + '" stroke-width="1"' : '') + '/>'; };
    const L = function (d, c, w) { return '<path d="' + d + '" stroke="' + c + '" stroke-width="' + (w || 1.6) + '" fill="none" stroke-linecap="round"/>'; };
    let out = null;

    /* ── 벽지 · 바닥 (패턴까지 이름대로) ── */
    if (/벽지/.test(n)) {
      const base = /민트/.test(n) ? '#BFE8D8' : /하늘/.test(n) ? '#BCE0F8' : /살구/.test(n) ? '#F8DCC0' : /벽돌/.test(n) ? '#D9A08C' : /나무/.test(n) ? '#D8B486' : /별/.test(n) ? '#3A4270' : /구름/.test(n) ? '#DCEBF8' : /숲/.test(n) ? '#8FC08A' : /물결/.test(n) ? '#A8D2E8' : /체크/.test(n) ? '#EFE0C8' : /꽃무늬/.test(n) ? '#F7DCE6' : '#E8E2D4';
      let pat = '';
      if (/줄무늬/.test(n)) pat = L('M6 4v24M12 4v24M18 4v24M24 4v24', 'rgba(255,255,255,.6)', 1.6);
      else if (/체크/.test(n)) pat = L('M4 11h24M4 21h24M11 4v24M21 4v24', 'rgba(120,90,60,.35)', 1.2);
      else if (/꽃무늬/.test(n)) pat = Ci(11, 12, 2.6, '#F08AB0') + Ci(21, 20, 2.4, '#8AC8F0') + Ci(15, 23, 2, '#F2D35C');
      else if (/별/.test(n)) pat = P2('M10 10l1.4 3 3.2.3-2.4 2.2.7 3.2-2.9-1.7-2.9 1.7.7-3.2-2.4-2.2 3.2-.3z', '#F8E89A') + P2('M22 18l1 2.2 2.4.2-1.8 1.7.5 2.4-2.1-1.3-2.1 1.3.5-2.4-1.8-1.7 2.4-.2z', '#F8E89A');
      else if (/구름/.test(n)) pat = Ci(12, 14, 4, 'rgba(255,255,255,.9)') + Ci(19, 16, 5, 'rgba(255,255,255,.8)');
      else if (/숲/.test(n)) pat = P2('M8 20l4-9 4 9z', '#4E8A4A') + P2('M17 22l4-8 4 8z', '#3F7A3A');
      else if (/물결/.test(n)) pat = L('M4 14c3-3 6 3 9 0s6 3 9 0 6 3 9 0', 'rgba(255,255,255,.85)', 1.8) + L('M4 21c3-3 6 3 9 0s6 3 9 0 6 3 9 0', 'rgba(255,255,255,.6)', 1.6);
      else if (/벽돌/.test(n)) pat = L('M4 12h24M4 20h24M10 6v12M21 12v8M15 20v8', 'rgba(255,255,255,.55)', 1.2);
      out = S(R(3, 4, 26, 24, 3, base) + pat + R(3, 4, 26, 4, 2, 'rgba(0,0,0,.12)'));
    } else if (/바닥|타일|장판|카펫|러그질감/.test(n)) {
      const base = /원목|판자|나무/.test(n) ? '#C89A62' : /대리석/.test(n) ? '#E8ECF0' : /잔디/.test(n) ? '#7EC85E' : /모래/.test(n) ? '#E8D49A' : /별빛/.test(n) ? '#2E3660' : /물결/.test(n) ? '#8FC8E0' : /벽돌/.test(n) ? '#C08A70' : /체크/.test(n) ? '#E8DCC4' : /자갈/.test(n) ? '#B8B2A8' : '#D8C8A8';
      let pat = '';
      if (/원목|판자|나무/.test(n)) pat = L('M3 11h26M3 19h26M3 26h26', 'rgba(120,80,40,.35)', 1.4);
      else if (/대리석/.test(n)) pat = L('M8 6c6 6 8 10 4 22M20 5c-4 8 2 12 8 20', 'rgba(160,175,190,.5)', 1.4);
      else if (/잔디/.test(n)) pat = L('M8 22v-6M13 22v-7M18 22v-5M23 22v-7', '#4E9A3A', 1.4);
      else if (/별빛/.test(n)) pat = Ci(10, 12, 1.8, '#F8E89A') + Ci(21, 18, 1.5, '#F8E89A') + Ci(15, 24, 1.2, '#CFE0FF');
      else if (/물결/.test(n)) pat = L('M3 14c4-3 7 3 11 0s7 3 11 0', 'rgba(255,255,255,.8)', 1.6);
      else if (/벽돌/.test(n)) pat = L('M3 12h26M3 20h26M11 5v7M21 12v8M11 20v8', 'rgba(255,255,255,.5)', 1.2);
      else if (/체크/.test(n)) pat = L('M3 11h26M3 21h26M11 3v26M21 3v26', 'rgba(120,90,60,.4)', 1.2);
      else if (/자갈/.test(n)) pat = Ci(10, 12, 2.6, '#A8A29A') + Ci(20, 15, 2.2, '#98928A') + Ci(14, 23, 2.6, '#B0AAA2');
      out = S(R(3, 3, 26, 26, 3, base) + pat);
    }
    /* ── 채소·곡물·과일 ── */
    else if (/수박/.test(n)) out = S(P2('M4 20a12 12 0 0 0 24 0z', '#3F8A3A') + P2('M6 20a10 10 0 0 0 20 0z', '#E8606A') + Ci(12, 24, .9, '#2E2E33') + Ci(17, 25, .9, '#2E2E33') + Ci(21, 23, .9, '#2E2E33'));
    else if (/당근/.test(n)) out = S(P2('M16 30l-5-12h10z', '#F08A3C') + P2('M16 18c-4-2-6-7-4-12 3 2 4 6 4 8 0-3 2-7 5-9 2 5 0 10-3 13z', '#4E9A3A'));
    else if (/무|순무/.test(n)) out = S(Ci(16, 20, 8, '#F2F0E8') + P2('M16 12c-3-3-2-8 2-9 2 3 1 7-2 9z', '#4E9A3A') + L('M16 28l-3 3', '#E8E4D8', 1.6));
    else if (/호박/.test(n)) out = S(Ci(16, 19, 10, '#E8923C') + L('M12 10c-2 6-2 12 0 18M20 10c2 6 2 12 0 18', 'rgba(150,80,20,.35)', 1.6) + R(15, 6, 2.4, 5, 1, '#4E7A3A'));
    else if (/오이/.test(n)) out = S('<ellipse cx="16" cy="18" rx="6" ry="12" fill="#5AA84A"/>' + Ci(13, 12, .9, '#2E6A2E') + Ci(19, 18, .9, '#2E6A2E') + Ci(14, 24, .9, '#2E6A2E'));
    else if (/고추/.test(n)) out = S(P2('M12 10c0-3 4-4 6-1 4 4 4 12 0 17-3 4-8 2-8-3 0-3 2-3 2-6z', '#E4473A') + R(15, 4, 2.2, 5, 1, '#4E8A3A'));
    else if (/가지/.test(n)) out = S('<ellipse cx="17" cy="19" rx="6.5" ry="10" fill="#6A4AA8" transform="rotate(12 17 19)"/>' + P2('M13 8c1-3 5-4 7-2-1 3-4 4-7 2z', '#4E8A3A'));
    else if (/상추|배추|양배추/.test(n)) out = S(Ci(16, 18, 11, '#8FD06A') + P2('M16 8c-2 6-2 12 0 20M16 8c5 4 7 10 8 16M16 8c-5 4-7 10-8 16', 'rgba(60,120,40,.45)'));
    else if (/양파/.test(n)) out = S(Ci(16, 20, 9, '#F2E8D8') + L('M16 11c0-4 1-6 2-7M16 11c-2-3-4-4-6-5M16 11c2-3 5-4 7-4', '#8AB06A', 1.6));
    else if (/감자|고구마/.test(n)) out = S('<ellipse cx="16" cy="19" rx="10" ry="7.5" fill="' + (/고구마/.test(n) ? '#B07A8A' : '#D8B87A') + '" transform="rotate(-12 16 19)"/>' + Ci(12, 17, 1, 'rgba(90,60,30,.4)') + Ci(20, 21, .8, 'rgba(90,60,30,.35)'));
    else if (/옥수수/.test(n)) out = S('<ellipse cx="16" cy="17" rx="5.5" ry="11" fill="#F2D45C"/>' + L('M12 10h8M11 14h10M11 18h10M12 22h8', 'rgba(200,160,40,.5)', 1.2) + P2('M11 24c-4 1-6 4-6 6 4 0 6-2 7-4zM21 24c4 1 6 4 6 6-4 0-6-2-7-4z', '#8AB06A'));
    else if (/콩|보리|밀|벼|쌀/.test(n)) out = S(P2('M16 4v24', '#8A9A5A') + P2('M16 8c-4 0-6 2-6 4 4 1 6-1 6-4zM16 8c4 0 6 2 6 4-4 1-6-1-6-4zM16 15c-4 0-6 2-6 4 4 1 6-1 6-4zM16 15c4 0 6 2 6 4-4 1-6-1-6-4zM16 22c-4 0-6 2-6 4 4 1 6-1 6-4zM16 22c4 0 6 2 6 4-4 1-6-1-6-4z', '#E8C860'));
    else if (/딸기/.test(n)) out = S(P2('M16 29c-6-4-9-8-9-12a9 9 0 0 1 18 0c0 4-3 8-9 12z', '#E4473D') + P2('M11 9l5 2 5-2-2 4h-6z', '#4E9A3A') + Ci(13, 15, .8, '#FFE8A0') + Ci(19, 16, .8, '#FFE8A0') + Ci(16, 21, .8, '#FFE8A0'));
    else if (/포도/.test(n)) out = S(Ci(12, 14, 3, '#7A4AB0') + Ci(19, 14, 3, '#8A5AC0') + Ci(15, 20, 3, '#7A4AB0') + Ci(21, 20, 3, '#6A3AA0') + Ci(18, 26, 3, '#8A5AC0') + P2('M16 11c0-4 2-6 5-6 0 3-2 5-5 6z', '#4E9A3A'));
    else if (/사과/.test(n)) out = S(Ci(16, 19, 9, '#E4473D') + P2('M16 11c0-3 2-5 5-6 0 3-2 5-5 6z', '#4E9A3A') + L('M16 11v-3', '#7A5436', 1.6));
    else if (/배/.test(n)) out = S(P2('M16 10c6 0 9 6 9 11 0 5-4 8-9 8s-9-3-9-8c0-5 3-11 9-11z', '#C8D84E') + L('M16 10V5', '#7A5436', 1.6) + P2('M16 6c2-2 5-2 7-1-2 2-4 3-7 1z', '#4E9A3A'));
    else if (/감|귤|레몬|오렌지/.test(n)) out = S(Ci(16, 18, 9, /귤|오렌지|레몬/.test(n) ? '#F2A03C' : '#E8843C') + P2('M16 9c0-3 2-5 5-5 0 3-2 5-5 5z', '#4E9A3A') + Ci(13, 17, 1, 'rgba(180,80,20,.25)'));
    else if (/복숭아|체리|살구|자두|무화과|석류/.test(n)) out = S(Ci(16, 19, 9, /체리/.test(n) ? '#C83A5A' : /복숭아/.test(n) ? '#F8A0A8' : '#E87A6A') + L('M16 10c0-3 1-5 3-7', '#7A5436', 1.6) + P2('M15 8c1-3 4-4 7-3-1 3-4 4-7 3z', '#4E9A3A'));
    else if (/토마토/.test(n)) out = S(Ci(16, 19, 9, '#E4473D') + P2('M12 10l4 2 4-2-1.5 3h-5z', '#4E9A3A') + Ci(13, 17, 1.2, 'rgba(255,255,255,.45)'));
    /* ── 열매·꽃·씨앗·묘목 ── */
    else if (/씨앗|구근|씨$/.test(n)) out = S('<ellipse cx="16" cy="19" rx="7" ry="9" fill="' + (/수박/.test(n) ? '#2E2E33' : /해바라기/.test(n) ? '#4A3A2A' : '#8A5A2E') + '"/>' + P2('M16 10c0-4 3-6 6-6 0 4-2 6-6 6z', '#5AA83A'));
    else if (/묘목/.test(n)) out = S(R(14, 20, 4, 9, 1.5, '#7A5436') + P2('M16 20l-8-6 2-6 6 5z', '#4E9A3A') + P2('M16 20l8-7-1-6-7 6z', '#5AA84A') + R(14, 26, 4, 3, 1, '#8A6A42'));
    else if (/나무|목재|나뭇가지|장작/.test(n)) out = S(R(14, 14, 4.5, 15, 1.5, '#8A6134') + Ci(16, 12, 8.5, '#3F8A3A') + Ci(10, 16, 5.5, '#5AA84A') + Ci(22, 15, 5, '#4E9A3A'));
    else if (/꽃|장미|튤립|해바라기|국화|벚꽃|수국|라벤더|카네이션|히아신스|프리지아|아이리스|연꽃|수련/.test(n)) {
      const pet = /장미|카네이션/.test(n) ? '#E8506A' : /해바라기/.test(n) ? '#F2C43C' : /벚꽃/.test(n) ? '#F8C0D4' : /수국/.test(n) ? '#8AB0E8' : /라벤더|아이리스/.test(n) ? '#9A7AD0' : /연꽃|수련/.test(n) ? '#F8B8D0' : /튤립/.test(n) ? '#F0703A' : '#F08AB0';
      out = S(Ci(16, 12, 4.4, '#F2D44F') + Ci(16, 5.6, 3.8, pet) + Ci(9.6, 12, 3.8, pet) + Ci(22.4, 12, 3.8, pet) + Ci(12, 18, 3.6, pet) + Ci(20, 18, 3.6, pet) + L('M16 20v10', '#3F8A3A', 2));
    }
    else if (/이끼 낀 돌|이끼돌/.test(n)) out = S(P2('M5 23l6-12 9 1 7 11z', '#8F8A80') + P2('M11 11l4 7 6-5z', 'rgba(255,255,255,.28)') + Ci(11, 21, 2.4, '#5AA84A') + Ci(17, 23, 2.2, '#4E9A3A') + Ci(21, 18, 1.8, '#6AB85A'));
    else if (/허브|바질|민트|로즈마리|타임|세이지|오레가노|이끼|풀|클로버|억새|갈대/.test(n)) out = S(P2('M8 26c2-8 6-12 12-14 4-1 6-1 8 0-6 2-10 6-12 14z', '#5AA84A') + P2('M14 26c0-6 3-9 8-10', '#3F8A3A') + L('M6 28h20', '#3F8A3A', 1.6));
    else if (/선인장|다육|알로에|산세베리아|스투키/.test(n)) out = S(R(13, 10, 6, 18, 3, '#4E9A50') + R(8, 16, 5, 4, 2, '#4E9A50') + R(19, 13, 5, 4, 2, '#4E9A50') + R(10, 20, 3, 8, 1.5, '#4E9A50') + R(11, 26, 10, 4, 1, '#C89A6A'));
    /* ── 물고기·조개·산호·해양생물 ── */
    else if (/조개|껍질|산호|진주|소라|불가사리|해파리|문어|오징어|게|새우|해조|미역/.test(n)) {
      if (/산호/.test(n)) out = S(P2('M10 28c0-8-2-12-4-16 5 2 7 6 7 10 0-6 2-10 5-13 1 6-1 10-2 12 3-4 6-6 10-6-3 4-6 6-8 7V28z', '#F08AB0'));
      else if (/불가사리/.test(n)) out = S(P2('M16 4l3.6 8 8.4.8-6.4 5.6 1.8 8.2-7.4-4.4-7.4 4.4 1.8-8.2L4 12.8l8.4-.8z', '#F08A5A'));
      else if (/게|새우/.test(n)) out = S(Ci(16, 19, 7, '#E8705A') + L('M10 14l-5-4M22 14l5-4M9 22l-5 4M23 22l5 4', '#C8503C', 2) + Ci(13, 17, 1.1, '#2A2A30') + Ci(19, 17, 1.1, '#2A2A30'));
      else if (/문어|오징어/.test(n)) out = S(Ci(16, 14, 7, '#C87AA8') + L('M10 20l-4 8M13 21l-2 8M19 21l2 8M22 20l4 8', '#B06A98', 2) + Ci(13, 12, 1.1, '#2A2A30') + Ci(19, 12, 1.1, '#2A2A30'));
      else if (/해파리/.test(n)) out = S('<path d="M8 16a8 8 0 0 1 16 0z" fill="#B8D8F8"/>' + L('M11 17c0 5-2 7-1 11M16 17c0 6 1 8 0 12M21 17c0 5 2 7 1 11', '#9AC8F0', 1.8));
      else if (/진주/.test(n)) out = S(Ci(16, 18, 9, '#F2F0E8') + Ci(16, 18, 5, '#FFFFFF') + Ci(12, 14, 2, 'rgba(200,220,255,.8)'));
      else out = S(P2('M4 22a12 10 0 0 1 24 0z', '#F2D8C0') + L('M16 22V9M10 22l6-11 6 11', 'rgba(190,150,120,.7)', 1.4) + R(4, 22, 24, 3, 1.5, '#E8C8A8'));
    }
    else if (/물고기|붕어|잉어|참치|연어|고등어|멸치|상어|가오리|복어|장어|잠자리붙이/.test(n)) {
      const col = /참치|고등어/.test(n) ? '#4A6A9A' : /잉어|붕어/.test(n) ? '#E8843C' : /복어/.test(n) ? '#E8C85A' : /상어/.test(n) ? '#7A8A9A' : '#5AA9F2';
      out = S('<ellipse cx="15" cy="17" rx="10" ry="6.5" fill="' + col + '"/>' + P2('M25 17l6-5v10z', col) + Ci(9, 15, 1.4, '#1A2430') + P2('M16 10c2-3 5-3 7 0z', 'rgba(255,255,255,.5)'));
    }
    /* ── 곤충 ── */
    else if (/나비/.test(n)) out = S(P2('M16 16C10 6 2 8 5 16c2 6 8 6 11 0z', C(['#F2A03C', '#8AB0E8', '#F08AB0'])) + P2('M16 16c6-10 14-8 11 0-2 6-8 6-11 0z', C(['#F2C43C', '#A8C8F0', '#F8C0D4'])) + R(15.2, 12, 1.6, 14, .8, '#3A2F22'));
    else if (/벌|말벌|호박벌/.test(n)) out = S('<ellipse cx="16" cy="19" rx="6" ry="9" fill="#F2C43C"/>' + L('M11 15h10M11 19h10M11 23h10', '#2A2A30', 2) + P2('M10 12C6 6 2 6 3 12s5 4 7 0zM22 12c4-6 8-6 7 0s-5 4-7 0z', 'rgba(220,240,255,.8)'));
    else if (/사슴벌레|풍뎅이|장수/.test(n)) out = S('<ellipse cx="16" cy="20" rx="7" ry="8" fill="#5A3A2A"/>' + P2('M9 10l4 5M23 10l-4 5', '#3A2A1A', 2) + P2('M12 8c-2-3-4-4-5-3M20 8c2-3 4-4 5-3', '#8A6A4A', 1.6));
    else if (/잠자리/.test(n)) out = S(R(15, 8, 2, 18, 1, '#3A5A8A') + P2('M14 12C8 6 2 8 5 14s7 4 9 0zM18 12c6-6 12-4 9 2s-7 4-9 0z', 'rgba(200,230,255,.75)') + Ci(16, 8, 2.6, '#4A7AB0'));
    else if (/거미|타란튤라/.test(n)) out = S(Ci(16, 18, 6, '#3A3040') + L('M10 14L4 9M10 18H3M10 22l-6 5M22 14l6-5M22 18h7M22 22l6 5', '#3A3040', 1.8) + Ci(14, 16, 1, '#F0F0F0') + Ci(18, 16, 1, '#F0F0F0'));
    else if (/개미|지네|매미|귀뚜라미|메뚜기|사마귀|달팽이|하루살이|파리|모기|반딧불|나방|무당벌레/.test(n)) {
      if (/무당벌레/.test(n)) out = S(Ci(16, 18, 8, '#E4473D') + Ci(12, 15, 1.6, '#2A2A30') + Ci(20, 18, 1.6, '#2A2A30') + Ci(16, 23, 1.6, '#2A2A30') + R(15, 9, 2, 5, 1, '#2A2A30'));
      else if (/반딧불/.test(n)) out = S('<ellipse cx="16" cy="18" rx="5" ry="7" fill="#3A3A44"/>' + Ci(16, 25, 3.4, '#F2E86A') + P2('M11 12C7 7 3 8 4 13s5 4 7 0zM21 12c4-5 8-4 7 1s-5 4-7 0z', 'rgba(230,240,255,.6)'));
      else if (/달팽이/.test(n)) out = S(Ci(20, 19, 7, '#C8A06A') + L('M20 19a4 4 0 1 1-4-4', '#8A6A4A', 1.6) + '<ellipse cx="11" cy="24" rx="8" ry="4" fill="#E8D8B8"/>' + L('M8 20l-2-6M12 20l1-6', '#C8A06A', 1.6) + Ci(6, 14, 1.2, '#3A3040') + Ci(13, 14, 1.2, '#3A3040'));
      else out = S('<ellipse cx="16" cy="19" rx="4.5" ry="8" fill="#5A4A32"/>' + Ci(16, 10, 3.6, '#3A2F22') + L('M13 21l-6 5M19 21l6 5M13 16l-6-2M19 16l6-2', '#3A2F22', 1.8));
    }
    /* ── 돌·광물·보석·화석 ── */
    else if (/금광석|^금$|금괴|금화/.test(n)) out = S(P2('M6 22l6-10 8 2 6 8z', '#D8A83C') + P2('M12 12l3 6 5-4z', '#F2D06A') + P2('M8 25h16v3H8z', '#C89830'));
    else if (/철광석|철|강철|금속/.test(n)) out = S(P2('M6 23l5-11 9 1 6 10z', '#7A848E') + P2('M11 12l4 7 5-6z', '#A8B2BC') + Ci(19, 18, 1.4, '#C8D2DC'));
    else if (/별조각|별의모래|수정|보석|광석|원석/.test(n)) out = S(P2('M16 3l5 9 8 1-6 7 2 9-9-5-9 5 2-9-6-7 8-1z', /별조각|별의모래/.test(n) ? '#F8E07A' : '#9FD8F0') + P2('M16 8l3 5 5 .6-3.6 4 1.2 5-5.6-3-5.6 3 1.2-5L8.4 13.6 13.4 13z', 'rgba(255,255,255,.55)'));
    else if (/젖은 점토|점토 반죽/.test(n)) out = S(P2('M5 23l6-12 9 1 7 11z', '#7A5C40') + P2('M11 11l4 7 6-5z', 'rgba(255,255,255,.22)') + P2('M13 18c2-3 5-3 6 0 1 2-1 4-3 4s-4-2-3-4z', 'rgba(120,200,240,.9)') + Ci(19, 21, 1.2, 'rgba(150,220,250,.75)'));
    else if (/^(소금|소금 가루)$/.test(n)) out = S(R(7, 11, 18, 16, 4, '#F6FAFF') + R(7, 11, 18, 4, 2, '#DCE8F4') + L('M11 18h10M11 22h10', 'rgba(150,190,220,.55)', 1.2) + Ci(12, 16, 1, '#DCE8F4') + Ci(19, 19, 1, '#DCE8F4'));
    else if (/돌|바위|모래|진흙|점토|자갈/.test(n)) out = S(P2('M5 23l6-12 9 1 7 11z', /모래/.test(n) ? '#E8D49A' : /진흙|점토/.test(n) ? '#9A7A5A' : '#8F8A80') + P2('M11 11l4 7 6-5z', 'rgba(255,255,255,.28)'));
    else if (/화석/.test(n)) out = S('<ellipse cx="16" cy="17" rx="9" ry="11" fill="#B8AC96"/>' + L('M16 8v18M11 12h10M11 17h10M11 22h10', '#8A7F6A', 1.4) + Ci(16, 17, 2.2, '#D8CCB6'));
    else if (/나뭇잎|잎|깃털|실|천|철사|유리|숯|구리|은$/.test(n)) {
      if (/깃털/.test(n)) out = S(P2('M26 5C14 6 6 14 6 25c8-1 16-8 20-20z', '#E8EEF8') + L('M8 24L24 7', '#B8C8DC', 1.4));
      else if (/실|천/.test(n)) out = S(Ci(16, 18, 9, '#E8D8C0') + L('M9 15h14M9 18h14M9 21h14', 'rgba(150,120,90,.5)', 1.2) + L('M22 22l7 6', '#C8A06A', 1.6));
      else if (/유리/.test(n)) out = S(P2('M8 6h16l-2 20H10z', 'rgba(190,225,245,.55)') + P2('M12 9l-2 12 4-1 2-11z', 'rgba(255,255,255,.6)', '#9AC8E0'));
      else out = S(P2('M22 6c-10 4-16 12-14 22 8 2 16-6 18-16-4 3-9 5-13 5 6-2 10-6 12-11z', /숯/.test(n) ? '#4A4A52' : /철사/.test(n) ? '#8A9098' : '#5AA84A'));
    }
    /* ── 의상 (부위별 모양) ── */
    else if (/모자|야구모자|버킷햇|베레모|비니|밀짚모자|선캡|페도라|왕관|헤어밴드/.test(n)) out = S(/왕관/.test(n) ? P2('M5 22l3-12 4 6 4-9 4 9 4-6 3 12z', '#F2C43C') + R(5, 22, 22, 4, 1, '#D8A83C') : P2('M6 22c0-8 4-12 10-12s10 4 10 12z', C(['#E4573D', '#3B8AD4', '#F2C43C', '#6BBF6B'])) + R(4, 21, 24, 4, 2, 'rgba(0,0,0,.18)'));
    else if (/신발|운동화|스니커즈|샌들|부츠|슬리퍼|구두|등산화|레인부츠|발레슈즈|클로그/.test(n)) out = S(P2('M4 22h10c4 0 6 2 10 3 3 1 4 3 4 4H4z', C(['#E4573D', '#3B8AD4', '#F2F2F4', '#2A2A33'])) + R(4, 26, 24, 3, 1.5, '#F2F0E8') + L('M10 22l2-5M15 23l2-5', 'rgba(255,255,255,.5)', 1.4));
    else if (/양말|스타킹|덧신|토삭스/.test(n)) out = S(P2('M11 5h6v12c0 4 5 4 5 8 0 3-2 4-5 4s-6-2-6-5z', C(['#F2F0E8', '#3B8AD4', '#E4573D'])) + R(11, 5, 6, 3, 1, 'rgba(0,0,0,.15)'));
    else if (/장갑/.test(n)) out = S(P2('M10 26V13c0-2 3-2 3 0v-4c0-2 3-2 3 0v4c0-2 3-2 3 0v4c0-2 3-2 3 0v9c0 3-2 4-6 4s-6-1-6-4z', C(['#E4573D', '#3B6FD4', '#F2C43C'])));
    else if (/안경|선글라스/.test(n)) out = S(Ci(10, 17, 5, 'rgba(180,220,240,.6)', '#3A3A44') + Ci(22, 17, 5, 'rgba(180,220,240,.6)', '#3A3A44') + L('M15 17h2M5 15l-2-2M27 15l2-2', '#3A3A44', 1.6));
    else if (/가방|배낭|힙색|캐리어|보조가방|피크닉백|낙시가방|낚시가방|도구가방|럭색/.test(n)) out = S(R(7, 13, 18, 15, 3, C(['#C8703C', '#8A6AA8', '#3B6FD4', '#6AA84A'])) + R(12, 9, 8, 5, 2, 'rgba(0,0,0,.2)') + R(11, 18, 10, 5, 1.5, 'rgba(255,255,255,.35)'));
    else if (/목걸이|귀걸이|팔찌|반지|리본|목도리|머플러/.test(n)) out = S(/리본/.test(n) ? P2('M16 16l-9-6v12zM16 16l9-6v12z', '#F08AB0') + Ci(16, 16, 2, '#E8606A') : Ci(16, 9, 3.4, '#F2D44F') + '<path d="M11 12a10 8 0 0 0 10 0" stroke="#E8C860" stroke-width="1.8" fill="none"/>');
    else if (/원피스|드레스|한복|기모노|점프수트|코트|케이프|잠옷세트|파티드레스|스커트|치마/.test(n)) out = S(P2('M11 7h10l2 6 4 14H5L9 13z', C(['#E4573D', '#F28AB8', '#7C5CBF', '#5AB8E8'])) + P2('M11 7l5 5 5-5-1 6h-8z', 'rgba(255,255,255,.5)'));
    else if (/상의|티셔츠|맨투맨|니트|셔츠|후드|블라우스|가디건|조끼|크롭탑|저지|정장|교복|우주복|작업복|바람막이/.test(n)) out = S(P2('M10 7l6 3 6-3 5 6-4 3v10H9V16l-4-3z', C(['#E4573D', '#3B8AD4', '#F2C43C', '#6BBF6B', '#7C5CBF'])) + P2('M14 7c1 2 3 3 4 3s2-1 2-3z', 'rgba(255,255,255,.4)'));
    else if (/하의|청바지|면바지|반바지|트레이닝복|레깅스|와이드팬츠|카고팬츠|오버롤|수영복|비키니|잠수복|서핑슈트|래시가드|스키복|패딩점프수트/.test(n)) out = S(P2('M9 5h14l-1 12-2 12h-6l1-12h-1l1 12h-6L8 17z', C(['#3B6FD4', '#2F3F8A', '#3A3A44', '#A8C8E0'])));
    else if (/코스튬|옷|복|세트/.test(n)) out = S(P2('M10 8l6 3 6-3 5 6-4 3v9H9v-9l-4-3z', C(['#E4573D', '#5AA9F2', '#A88AF2', '#F2C94C', '#7AC88A'])));
    /* ── 가구·주방·욕실·운동·전등·장식 ── */
    else if (/의자|벤치|체어|욕실의자|낚시의자/.test(n)) out = S(R(8, 16, 16, 5, 2, '#B07A4A') + R(9, 6, 14, 9, 2, '#C8905A') + R(10, 21, 3.4, 8, 1, '#8A5A32') + R(19, 21, 3.4, 8, 1, '#8A5A32'));
    else if (/탁자|책상|테이블|야외테이블|식탁|화장대/.test(n)) out = S(R(5, 13, 22, 4.4, 2, '#C89A62') + R(8, 17, 3.2, 10, 1, '#8A5A32') + R(21, 17, 3.2, 10, 1, '#8A5A32'));
    else if (/침대/.test(n)) out = S(R(5, 14, 22, 12, 3, '#C89A62') + R(7, 10, 8, 6, 2, '#F4F0FF') + R(7, 17, 18, 7, 2, '#E4573D') + R(5, 25, 3, 4, 1, '#8A5A32') + R(24, 25, 3, 4, 1, '#8A5A32'));
    else if (/소파/.test(n)) out = S(R(5, 15, 22, 9, 3, '#8FB8D8') + R(5, 9, 22, 7, 3, '#7AA8C8') + R(4, 13, 4, 11, 2, '#7AA8C8') + R(24, 13, 4, 11, 2, '#7AA8C8'));
    else if (/책장|선반|옷장|서랍장|수납장|장롱|랙|쇼케이스/.test(n)) out = S(R(7, 5, 18, 23, 2, '#A8865A') + R(9, 7, 6.5, 8, 1, '#F4EAD2') + R(17, 7, 6.5, 8, 1, '#F4EAD2') + R(9, 17, 14.5, 8, 1, '#F4EAD2') + R(14, 19, 4, 1.4, .7, '#8A5A32'));
    else if (/냄비|프라이팬|도마|식기|그릇|접시|컵|수저/.test(n)) out = S(/프라이팬/.test(n) ? Ci(15, 18, 9, '#4A4A52') + Ci(15, 18, 7, '#6A6A72') + R(24, 16, 6, 2.4, 1, '#3A3A42') : /도마/.test(n) ? R(6, 10, 16, 16, 3, '#C8A06A') + R(9, 4, 3, 8, 1.4, '#B08A5A') : /컵/.test(n) ? P2('M10 8h12l-2 18H12z', '#F2F0E8') + L('M10 12h12', '#C8C8D0', 1.4) : R(6, 12, 20, 10, 5, '#F2F0E8') + R(9, 15, 14, 4, 2, '#D8D8E0'));
    else if (/전자렌지|가스렌지|오븐|에어프라이어|밥솥|조리대|렌지/.test(n)) out = S(R(5, 9, 22, 18, 3, '#D8DEE4') + R(8, 12, 16, 7, 1.5, '#3A4A5A') + Ci(23, 23, 1.8, '#8A9098') + Ci(18, 23, 1.8, '#8A9098') + R(9, 21, 7, 2, 1, '#B8C0C8'));
    else if (/욕조|세면대|샤워기|변기|수건걸이|욕실장|거울|발매트|비누받침/.test(n)) out = S(/욕조/.test(n) ? R(4, 14, 24, 11, 5, '#F2F6FA') + R(6, 16, 20, 4, 2, '#9FD8F0') : /변기/.test(n) ? R(10, 14, 12, 10, 3, '#F6FAFF') + R(8, 9, 16, 6, 2, '#E8EEF4') : /거울/.test(n) ? R(7, 5, 18, 22, 4, '#C8A06A') + R(9, 7, 14, 18, 3, '#DCEEF8') : R(6, 12, 20, 8, 3, '#E8EEF4') + Ci(16, 16, 2.4, '#9FD8F0'));
    else if (/철봉|푸시업바|아령|런닝머신|실내자전거|요가매트|트램폴린|복근운동기|줄넘기|스텝박스/.test(n)) out = S(/아령/.test(n) ? R(14, 14, 4, 4, 1, '#8A9098') + R(6, 11, 5, 10, 2, '#4A4A52') + R(21, 11, 5, 10, 2, '#4A4A52') : /요가매트/.test(n) ? R(4, 16, 24, 7, 3, '#8AC87A') : /줄넘기/.test(n) ? L('M8 26c-6-12 6-20 16-16', '#E4573D', 2.2) + R(6, 24, 3, 6, 1, '#3A3A44') + R(23, 8, 3, 6, 1, '#3A3A44') : R(6, 12, 20, 8, 2, '#A8B0B8') + R(9, 20, 4, 8, 1, '#7A828A') + R(19, 20, 4, 8, 1, '#7A828A'));
    else if (/스탠드|램프|샹들리에|가로등|무드등|조명|별빛등|캠핑랜턴|달빛등/.test(n)) out = S(R(8, 26, 16, 3, 1.5, '#6A6A72') + R(15, 14, 2.4, 12, 1, '#8A8A96') + P2('M8 14h16l-4-8H12z', '#FFF0C8') + Ci(16, 12, 2.4, '#FFE9A0'));
    else if (/액자|그림|조각상|모빌|풍경|촛대|터피|미니어처|분수대|분수|동상|조형물|인형|화병|화분대/.test(n)) out = S(R(5, 6, 22, 20, 2, '#C8A86A') + R(8, 9, 16, 14, 1, '#EAF4FA') + P2('M8 21l4-6 3 3 3-5 5 8z', '#7AC88A') + Ci(20, 12, 2, '#F2D44F'));
    else if (/화분|식물|플랜트/.test(n)) out = S(P2('M10 18h12l-1.6 10H11.6z', '#C8703C') + P2('M16 18c-6-1-8-6-7-11 5 1 7 5 7 11z', '#4E9A3A') + P2('M16 18c6-1 8-6 7-11-5 1-7 5-7 11z', '#5AA84A') + L('M16 18v-6', '#3F7A32', 1.6));
    else if (/바이크|자전거|킥보드|세발/.test(n)) out = S(Ci(9, 23, 5.4, 'none', '#3A3A44') + Ci(23, 23, 5.4, 'none', '#3A3A44') + L('M9 23l5-10h7l2 10M14 13l4 6', '#E4573D', 2.2));
    /* ── 도구 ── */
    else if (/낚싯대|찌|바늘|릴|그물|미끼|살림통|루어/.test(n)) out = S(L('M6 28L24 6', '#8A6134', 2.2) + L('M24 6c4 2 5 8 2 12', '#C8C8D0', 1.2) + P2('M26 18l-2 4 4 0z', '#E4473D'));
    else if (/삽|모종삽|호미|괭이|전지가위|갈퀴|잔디깎이|정원수레|퇴비통|멀칭|분무기|모종판/.test(n)) out = S(/가위/.test(n) ? L('M10 24L22 8M10 8l12 16', '#8A9098', 2.2) + Ci(9, 26, 2.2, 'none', '#E4573D') + Ci(9, 6, 2.2, 'none', '#E4573D') : L('M16 6v14', '#8A6134', 3) + P2('M9 20h14l-2 7H11z', '#A8B0B8'));
    else if (/잠자리채|채집망|곤충채집통|바구니|채집통|돋보기|로프|랜턴|채집가방/.test(n)) out = S(/돋보기/.test(n) ? Ci(14, 14, 7, 'rgba(200,230,250,.5)', '#6A6A72') + L('M19 19l7 7', '#6A6A72', 3) : /바구니|채집통/.test(n) ? P2('M6 13h20l-2 14H8z', '#C8A06A') + L('M10 13c0-6 12-6 12 0', '#A8865A', 1.6) : L('M10 26L24 8', '#8A6134', 2) + P2('M20 8c6-3 10 1 8 6-4 1-7-2-8-6z', 'rgba(200,230,255,.7)'));
    else if (/도끼|곡괭이|망치|사다리|톱/.test(n)) out = S(/사다리/.test(n) ? L('M11 5v24M21 5v24M11 10h10M11 16h10M11 22h10', '#C8A06A', 2) : L('M16 12v16', '#8A6134', 3) + P2('M8 8h16l-3 6H11z', '#A8B0B8'));
    else if (/약|해독|연고|회복/.test(n)) out = S(R(10, 8, 12, 19, 3, '#F6FAFF', '#C8D0DA') + R(10, 15, 12, 4, 0, '#5AC88A') + R(13, 6, 6, 3, 1, '#C8D0DA'));
    else if (/볼|몬스터볼|슈퍼볼|하이퍼볼/.test(n)) out = S(Ci(16, 16, 10, '#E4473D') + P2('M6 16a10 10 0 0 0 20 0z', '#F2F2F4') + R(6, 15, 20, 3, 0, '#2A2A30') + Ci(16, 16, 3.4, '#F2F2F4', '#2A2A30'));
    /* ── 음식 ── */
    else if (/샌드위치|토스트|브루스케타|카나페|롤|김밥|주먹밥|초밥|돈부리|볶음밥|밥/.test(n)) out = S(/샌드위치|토스트/.test(n) ? P2('M5 18l11-9 11 9-2 8H7z', '#E8C07A') + P2('M8 18h16v3H8z', '#8AC86A') + P2('M10 15h12v2H10z', '#E8705A') : Ci(16, 17, 10, '#F6F4EE') + P2('M6 14h20v6H6z', '#2E3A3A') + Ci(12, 17, 1.2, '#E4573D'));
    else if (/카레|스테이크|파스타|라면|피자|버거|찜|구이|스프|샐러드|무침|피클|튀김|전$|치즈플레이트/.test(n)) out = S(/피자/.test(n) ? P2('M16 3l13 24H3z', '#E8C07A') + Ci(16, 15, 2, '#E4573D') + Ci(12, 21, 1.8, '#E4573D') + Ci(20, 21, 1.8, '#E4573D') : /버거/.test(n) ? P2('M5 14a11 7 0 0 1 22 0z', '#E8B86A') + R(5, 15, 22, 3, 0, '#8AC86A') + R(5, 18, 22, 3, 0, '#8A5A3A') + P2('M5 21h22a11 5 0 0 1-22 0z', '#E8B86A') : /파스타|라면/.test(n) ? Ci(16, 20, 10, '#F2F0E8') + L('M8 16c4-4 4 4 8 0s4 4 8 0M8 20c4-4 4 4 8 0s4 4 8 0', '#E8C05A', 1.8) : Ci(16, 18, 10, '#F2F0E8') + Ci(16, 18, 7, /샐러드|무침/.test(n) ? '#7AC85A' : '#D88A4A'));
    else if (/케이크|푸딩|아이스크림|파르페|타르트|마카롱|도넛|빵|젤리|쿠키|사탕|초콜릿|약과|떡/.test(n)) {
      if (/아이스크림/.test(n)) out = S(P2('M8 16h16l-8 13z', '#E8C07A') + Ci(16, 12, 7, '#F8C0D4') + Ci(13, 11, 2, '#FFF') + Ci(19, 13, 2, '#FFF'));
      else if (/도넛/.test(n)) out = S(Ci(16, 17, 10, '#E8B87A') + Ci(16, 17, 3.6, '#F8F4EE') + L('M10 12l3 2M20 22l3-2', '#E4573D', 2));
      else if (/쿠키|마카롱|약과|떡/.test(n)) out = S(Ci(16, 17, 10, '#E8C07A') + Ci(12, 14, 1.4, '#8A5A3A') + Ci(19, 16, 1.4, '#8A5A3A') + Ci(15, 21, 1.4, '#8A5A3A'));
      else if (/빵/.test(n)) out = S('<ellipse cx="16" cy="18" rx="11" ry="8" fill="#E0A860"/>' + L('M10 13l2 3M16 12v4M22 13l-2 3', '#B07A38', 1.6));
      else if (/사탕|초콜릿|젤리/.test(n)) out = S(Ci(16, 17, 7, '#E8607A') + P2('M9 17l-5-4v8zM23 17l5-4v8z', '#F2A03C'));
      else out = S(R(6, 15, 20, 12, 3, '#F6E8D8') + P2('M6 15c3-6 7-8 10-8s7 2 10 8z', '#F8C0D4') + Ci(16, 9, 2.4, '#E8506A') + R(6, 20, 20, 3, 0, '#E8B87A'));
    }
    else if (/주스|스무디|에이드|차$|커피|라테|밀크셰이크|식혜|탄산수|코코아|우유|음료/.test(n)) out = S(P2('M9 8h14l-2 19H11z', 'rgba(220,240,250,.75)') + R(9, 12, 14, 8, 0, /우유/.test(n) ? '#F6F4EE' : /커피|라테|코코아/.test(n) ? '#8A5A3A' : /주스|스무디|에이드/.test(n) ? C(['#F2A03C', '#E8607A', '#8AC85A']) : '#D8B87A') + L('M23 14l6 4', '#E4473D', 2));
    else if (/샌드위치|샐러드/.test(n)) out = S(Ci(16, 17, 10, '#F2F0E8') + Ci(16, 17, 7, '#7AC85A'));
    /* ── 이모지 타일: 위의 어느 것도 아니면 카탈로그가 준 이모지를 그대로 쓴다 ── */
    if (!out) {
      const em = String(fallback || '').trim();
      const isEmoji = em && /[\u2190-\u2BFF\u2600-\u27BF\uD83C-\uDBFF\uDC00-\uDFFF]/.test(em) && em.length <= 6 && !/^\?$/.test(em);
      if (isEmoji) out = S('<text x="16" y="22.5" font-size="19" text-anchor="middle">' + em + '</text>', '#F3EEE2');
      else out = S(R(4, 4, 24, 24, 8, '#DDE6EE') + '<text x="16" y="21" font-size="12" text-anchor="middle" fill="#5A6A78">' + (em && em.length <= 2 ? em : '') + '</text>');
    }
    ICON_CACHE[key] = out;
    return out;
  }
  window.POK_ICON = pokIcon;

  function contextAction() {
    if (INT.open) return interiorAction();
    /* 22차 — 서브섬에서 메인섬으로 나가는 길은 남쪽 선착장의 라프라스 선장뿐이다.
       (제작대 옆에서 바로 돌아가던 길은 없앴다 — 안내는 HUD 힌트와 선착장 간판으로) */
    /* 메타몽 기술 변신 모드 — 행동하기 버튼이 곧 그 기술이다.
       수영·잠수 중에는 기술 변신을 쓰지 않는다(변신·물대포 표시도 숨김).
       (사람 모습으로 돌아오면(🟣) 아래의 기본 행동으로 돌아간다) */
    /* 27차 — 모닥불 앞이면 '끄기' 버튼(물대포를 고른 경우엔 기술로 끄게 둔다) */
    /* 31차 — 설치한 침대·의자 앞이면 앉기(이미 앉아 있으면 일어나기) */
    if (P.sitOn) return { label: '🧍 일어나기', icon: '🧍', run: function () { standUpFromSeat(); } };
    const seat = seatNear(2.1);
    if (seat && !P.swimming) return { label: '🪑 ' + seat.name + '에 앉기', icon: '🪑', run: function () { sitOnSeat(seat); } };
    const fireSel = fireRecNear(2.6);
    if (fireSel && activeSkill() !== 'water') return { label: '🔥 모닥불 끄기', icon: '🔥', run: function () {
      const x = fireSel.x + 0.5, z = fireSel.y + 0.5, y = W.hAt(fireSel.x, fireSel.y);
      if (removeFire(fireSel)) { try { fxBurst(x, y + 0.4, z, '#DDEFF6', 10, 'water'); } catch (e) { } toast('🔥 모닥불을 껐어요 — 깔끔하게 치웠어요'); }
    } };
    /* 34차 — 가까운 주민·방문·숨은 NPC와의 대화는 다른 잡일(줍기·채집)은 물론
       '기술 쓰기'보다도 먼저. 예전에는 대화 버튼이 목록 맨 뒤에 있고, 기술을 고른
       상태에서는 '기술 쓰기'가 먼저 나와 주민에게 말을 걸 수 없었다.
       (기술을 쓰려면 NPC에서 한 걸음 떨어지면 된다) */
    const nNear = nearNPC();
    if (nNear) return { label: '💬 ' + nNear.name + '와 대화', icon: '💬', run: function () { talkTo(nNear); } };
    const skNow = (P.swimming || P.diving) ? null : activeSkill();
    if (skNow) {
      const sd = SKILL_DEF[skNow];
      return { label: sd.name + ' 쓰기', icon: sd.icon, run: function () { castSkill(skNow); } };
    }
    const mb = W.mailbox;
    if (mb && dist(P.pos.x, P.pos.z, mb.x, mb.z) < 2.2) return { label: '우편함 열기', icon: '📬', run: function () { openPanel('mail'); } };
    const wl = nearestWild(2.8);
    if (wl) return { label: wl.p.k + '와 대화', icon: '💬', run: function () { talkWild(wl); } };
    const g = nearGroundItem();
    if (g) return { label: '줍기', icon: '🖐️', run: function () { pickupGround(g); } };
    /* 22차 — 새총을 들고 풍선 가까이 왔으면 '풍선 터트리기' (단, 코앞의 포켓몬과 대화가 먼저) */
    if (!P.swimming && !P.diving && heldTool() === 'sling') {
      const balS = nearestBalloon(14);
      if (balS && !nearNPC()) return { label: '선물풍선 터트리기', icon: '🎈', run: function () { shootBalloon(balS); } };
    }
    const tt = tilledUnder();
    if (tt) return { label: '🌱 심기', icon: '🌱', run: function () { openSeedPicker(tt.x, tt.z); } };
    /* 손에 든 도구에 따라 행동 버튼이 바뀐다 — 낚싯대·잠자리채(채집하기) */
    const tool = heldTool();
    if (tool === 'rod' && !P.swimming && !P.diving) {
      return { label: '채집하기', icon: '🎣', run: fishByWater };
    }
    if (tool === 'net' && !P.swimming) {
      return { label: '채집하기', icon: '🦋', run: function () {
        if (!catchBug()) toast('🦋 잠자리채를 들고 곤충 가까이 가 주세요');
      } };
    }
    /* 손에 사다리 — 절벽·언덕 앞에서 놓는다 */
    if (P.holding && /사다리/.test(P.holding.name)) {
      return { label: '사다리 놓기', icon: '🪜', run: placeLadder };
    }
    const bug = nearestBug(2.6);
    if (bug) return { label: bug.sp.name + ' 잡기', icon: '🐛', run: function () { catchBug(); } };
    const b = nearBuilding();
    if (b) {
      const front = P.pos.z > b.ty + b.h - 1.0;
      // 실내가 있는 건물은 안으로 들어간다. 캠핑장·선착장·광장은 바로 메뉴
      if (INT_SPEC[b.kind] || b.kind === 'vhome') {
        if (!front) return { label: '입구로 가야 해요', icon: '🚪', run: function () { toast('건물은 정문 입구로만 들어갈 수 있어요'); } };
        if (b.kind === 'vhome') return { label: b.name + ' 들어가기', icon: '🏡', run: function () { enterInterior('vhome:' + b.slot); } };
        return { label: (INT_SPEC[b.kind].name) + ' 들어가기', icon: b.icon || '🏠', run: function () { enterInterior(b.kind); } };
      }
      const map = { dock: ['선착장', '⛵', function () { openPanel('dock'); }],
        camp: ['캠핑장', '🏕️', function () { openPanel('camp'); }], plaza: ['광장', '🎪', function () { openPanel('plaza'); }] };
      const m = map[b.kind];
      if (m) return { label: m[0] + ' 둘러보기', icon: m[1], run: m[2] };
    }
    /* 22차 — 새총이 없을 때: 가까이에 풍선이 있으면 새총을 들라고 알려 준다 */
    const bal = (P.swimming || P.diving) ? null : nearestBalloon(8);
    if (bal) return { label: '🎈 선물풍선', icon: '🎈', run: function () { toast('🎯 새총을 손에 들고 풍선 근처에서 터트려 보세요 — 가방에서 새총을 들어요'); } };
    /* 20차 22번 — 물가에서만 '바다에 들어가기' (34차: 활공·자석으로 나는 중에는 뜨지 않음) */
    if (!P.swimming && !P.diving && !P.holding && !airFormOn()) {
      let seaSpot = null;
      for (let r = 0.8; r <= 2.6 && !seaSpot; r += 0.6) {
        for (let a = 0; a < 8; a++) {
          const ang = a / 8 * Math.PI * 2;
          const tx = P.pos.x + Math.cos(ang) * r, tz = P.pos.z + Math.sin(ang) * r;
          const t = wetType(tx, tz);
          if (t === T.SEA || t === T.DEEP) { seaSpot = { x: tx, z: tz }; break; }
        }
      }
      if (seaSpot) return { label: '바다에 들어가기', icon: '🌊', run: function () {
        P.pos.x = seaSpot.x; P.pos.z = seaSpot.z; P.swimming = true; P.diving = false;
        P.y = SEA - 0.26; P.vx = 0; P.vz = 0; P.target = null;
        if (playerChar) playerChar.emote && playerChar.emote('jump');
        SND.splash && SND.splash();
        /* 30차 — 수상이동을 배웠으면 물에 들어가자마자 수상이동형으로 변신해 이동한다.
           못 배웠으면 사람이 눕혀 헤엄치는 자세(glbWaterPose)로 이동한다. */
        var surfOK = waterSkillOn();
        if (surfOK) { try { spawnTfRings(); } catch (e) { } }
        try { syncGlbHero(); } catch (e) { }
        try { setWaterMode(true); P.waterT = performance.now(); P.drySince = 0; updateHUD(); } catch (e) { }
        toast(surfOK ? '🌊 수상이동형으로 변신해 물 위를 이동해요 — 🫧 버튼을 누르면 잠수형이 돼요'
                     : '🏊 바다에 들어왔어요 — 🫧 버튼으로 잠수할 수 있어요');
      } };
    }
    if (P.swimming) {
      if (P.diving) {
        const seabedNear = nearestSeabed(4.2), fishNear = nearestFish(4.2);
        if (seabedNear || fishNear) return { label: '깊이 잠수해 채집', icon: '🫧', run: diveDeep };
        return { label: '해양생물 잡기', icon: '🫧', run: diveCatch };
      }
      if (W.isDeep(P.pos.x, P.pos.z)) return { label: '잠수하기', icon: '🫧', run: toggleDive };
      return { label: '낚시하기', icon: '🎣', run: fish };
    }
    /* 물고기는 낚싯대를 들고 잡는다(위의 도구 행동) — 빈손으로는 물가에서 풀·조개를 줍는다 */
    const t = nearTree();
    if (t) return { label: '나무 흔들기', icon: '🌳', run: function () { gatherTree(t); } };
    const rk = nearRock(1.9);
    if (rk) return { label: '바위 캐기', icon: '⛏️', run: function () { mineRock(rk); } };
    if (W.typeAt(P.pos.x, P.pos.z) === T.ROCK) return { label: '바위 캐기', icon: '⛏️', run: function () { mineRock(); } };
    return { label: '채집하기', icon: '🍃', run: gatherAround };
  }

  function doAction() {
    if (VOYAGING.on) return;
    if (P.actionCd > 0) return;
    /* 30차 — 표정·감정 표현을 걸어 둔 상태라면, 행동하기 버튼을 누를 때 기본으로 돌아온다 */
    try { clearEmoteFace(true); } catch (e) { }
    /* 31차 — 고른 기술에 쿨타임이 있으면 아직 남았는지 먼저 본다(★1은 0초) */
    let cd = 0.35;
    try {
      const sk = activeSkill();
      if (sk) {
        const left = skillCdLeft(sk);
        if (left > 0) { toast('⏳ ' + SKILL_DEF[sk].name + ' 쿨타임 ' + left + '초 남았어요'); return; }
        skillCdStart(sk);
        cd = 0.35;
      }
    } catch (e) { }
    P.actionCd = cd;
    const a = contextAction();
    a.run();
  }

  function pickupGround(g) {
    /* 38차 — 어질러진 쓰레기는 '치우기'로 처리한다(가방을 채우지 않고 코인·청소 기록).
       과일·제작 재료는 그대로 가방에 들어온다. */
    const lk = litterGroup(g.name);
    if (lk && (g.cat === '쓰레기' || SCATTER_POOL.indexOf(lk) >= 0)) {
      const i0 = PS.ground.indexOf(g);
      if (i0 >= 0) PS.ground.splice(i0, 1);
      PS.stats.cleaned = (PS.stats.cleaned || 0) + 1;
      PS.stats.sorted = (PS.stats.sorted || 0) + 1;
      PS.coins = (PS.coins || 0) + 4;
      refreshGroundMeshes(); saveState(); updateHUD();
      toast('🧹 ' + g.icon + ' ' + g.name + '을(를) 치웠어요 (+4 코인)');
      SND.coin && SND.coin();
      return;
    }
    const res = addItem(g.name, g.icon, 1, { cat: g.cat, stack1: g.cat === '음식' });
    if (!res.ok) { toast('가방이 가득 찼어요! 먼저 하나를 비워 주세요.'); return; }
    const i = PS.ground.indexOf(g);
    if (i >= 0) PS.ground.splice(i, 1);
    refreshGroundMeshes(); saveState();
    toast(g.icon + ' ' + g.name + '을(를) 주웠어요');
    try { const slot = PS.bag.reverse().find(function (b) { return b && b.name === g.name; }); PS.bag.reverse(); if (slot) { if (P.holding) putHeldInBag(); holdOneFromBag(slot); } } catch (e) { }
    SND.coin && SND.coin();
  }

  /* ── 26차 · 안내소 로이(임무 안내) ─────────────────────────── */
  function talkRoy() {
    try { if (window.SND && SND.speak) SND.speak('로이', '어서 오세요! 접수 담당 로이입니다.'); } catch (e) { }
    const m = PS.missions || {};
    const done = (m.house >= 2 ? 1 : 0) + (m.bridge >= 1 ? 1 : 0) + (PS.facilities.length >= 1 ? 1 : 0);
    showDialog('🏛️ 로이 — 안내소 접수', 
      '어서 오세요, ' + esc(PS.playerName) + '님! 저는 안내소 접수 담당 <b>로이</b>예요.<br>' +
      '오늘 안내할 일은 <b>' + done + '/3</b> 진행 중이에요.<br><small>집 확장 · 다리 건설 · 섬 시설 설치를 도와드릴게요.</small>',
      [{ label: '🏛️ 안내소 열기', run: function () { closeDialog(); openPanel('info'); } },
       { label: '🧱 토목·건축', run: function () { closeDialog(); openPanel('build'); } },
       { label: '닫기', run: closeDialog }]);
  }
  /* ── 안내소 로사(기술 습득·게임 공략 안내) ───────────────
     31차 — 이야기를 훨씬 자세하게: 섬 이야기 → 탐험 → 기술 습득/활용 → 기술 진화 →
     재료 가공 → 건축·토목 → 박물관·도감 → 생활 → 시설·주민 → 배·서브섬 */
  function rosaPages() {
    const L = learned();
    const specs = {};
    Object.keys(SKILL_DEF).forEach(function (k) {
      const sp = SKILL_DEF[k].spec;
      (specs[sp] || (specs[sp] = [])).push(SKILL_DEF[k].icon + SKILL_DEF[k].name + (L[k] ? ' ✅' : ''));
    });
    const lv = PS.level || 1;
    return [
      '안녕하세요! 안내소 공략 담당 <b>로사</b>예요. 섬에서 무엇을 하면 좋을지 차근차근 알려 드릴게요.<br><small>이야기 ' + 1 + ' / 12</small>',
      '<b>① 이 섬 이야기</b><br>사람이 떠난 뒤 포켓몬만 남은 섬에 ' + esc(PS.playerName) + '님이 들어왔어요. 덩쿠림보 박사님과 함께 집을 넓히고, 다리를 놓고, 박물관을 채우며 마을을 다시 일으키는 모험이에요.<br><small>2 / 12</small>',
      '<b>② 섬 둘러보기</b><br>지도(🗺️)로 섬 전체를 보고, 지도를 <b>두 번 누르면</b> 그 자리로 갈 수 있어요. 실제 달(계절)에 따라 곤충·꽃·물고기가 달라지고, 밤에는 별과 반딧불이가 나와요.<br><small>3 / 12</small>',
      '<b>③ 기술 배우기</b><br>포켓몬마다 <b>특기</b>가 있어요 — 그 특기를 가진 포켓몬과 대화하고 쓰다듬기·열매 주기로 친해지면 기술을 가르쳐 줘요.<br>' +
        Object.keys(specs).map(function (sp) { return '· <b>' + sp + '</b> → ' + specs[sp].join(' '); }).join('<br>') + '<br><small>4 / 12</small>',
      '<b>④ 기술 활용</b><br><b>수상이동</b>을 배우면 물가에서 「바다에 들어가기」로 물 위를 달리고, <b>잠수</b>를 배우면 🫧로 심해까지 내려가요. <b>활공</b>·<b>자석</b> 변신 중에는 바다·강·호수 위를 <b>그대로 날아서</b> 건널 수 있어요(물에 빠지지 않아요). 절벽은 <b>사다리</b>나 <b>폭포오르기</b>, 굴러가기는 <b>구르기</b>, 숨기는 <b>상자변신</b>이에요.<br><small>5 / 12</small>',
      '<b>⑤ 기술 진화(★)</b><br>기술을 쓸수록 사용 횟수가 쌓이고, 주인공 레벨이 오르면 <b>★2~★5</b>로 진화해요(★2=사용 5회·Lv.3, ★3=15회·Lv.6, ★4=30회·Lv.12, ★5=50회·Lv.20). 조건을 채우면 그 자리에서 바로 진화하고, 단계가 높을수록 효과가 커지는 대신 <b>쿨타임이 한 단계씩 늘어나요</b>(★1은 쿨타임 0초). 단, <b>이동 기술</b>(수상이동·잠수·활공·구르기·도약·폭포오르기·순간이동)은 ★와 상관없이 <b>쿨타임이 없어요</b>.<br><small>6 / 12</small>',
      '<b>⑥ 재료 가공</b><br>가공은 <b>포켓몬의 집 안</b>에서만, 그 집 주인의 <b>타입</b>에 맞는 가공만 해요.<br>· 불꽃·전기·드래곤 → <b>점화</b> (점토=벽돌, 모래=유리, 나뭇가지=숯)<br>· 풀·벌레·노말·악·비행 → <b>풀베기</b> (나무=목재, 나뭇가지=톱밥)<br>· 바위·땅·강철·격투 → <b>바위깨기</b> (돌=석재, 깡통=철광석, 철광석=철사)<br>· <b>물</b> → <b>물대포</b> (점토+모래=진흙, 점토=젖은 점토, 모래=소금, 돌+풀=이끼 낀 돌 — 꾸왁스·꼬부기·라프라스 같은 물 타입의 집)<br>· 얼음·독·에스퍼·고스트·페어리 타입은 네 가공과 맞지 않아 집에서 가공을 하지 않아요.<br><small>7 / 12</small>',
      '<b>⑦ 건축·토목</b><br>안내소의 <b>토목·건축</b>에서 물↔땅, 절벽·평지, 바닥재를 바꾸고 별·하트·버섯·구름 같은 모양의 집을 지어요. 집은 <b>확장</b>해서 계단으로 2·3층과 지하 창고까지 쓸 수 있어요.<br><small>8 / 12</small>',
      '<b>⑧ 박물관·도감</b><br>잡은 곤충·물고기·화석·아이템을 박물관에 <b>기증</b>하면 전시관이 채워지고 해설을 읽을 수 있어요. 도감(📖)은 곤충 200·식물 200·해양 200·나무 50종이에요.<br><small>9 / 12</small>',
      '<b>⑨ 생활</b><br>밭을 고르고 씨앗을 심어 물을 주면 시간이 지나 수확해요. 요리는 Lv.10부터, 재료로 만든 음식은 체력·기력 회복과 버프를 줘요. 상점은 매주 5종씩 새로 들어와요.<br><small>10 / 12</small>',
      '<b>⑩ 시설·주민</b><br>광장·해변에 시설 300종을 세우고, 캠핑장 손님을 영입해 주민 10명까지 함께 살 수 있어요. 주민에게 부탁을 들어주면 코인과 친밀도가 올라요.<br><small>11 / 12</small>',
      '<b>⑪ 배와 서브섬</b><br>Lv.20부터 선착장에서 <b>라프라스의 배</b>로 바깥섬 20곳을 오가요(하루 2회). 섬마다 특산 재료와 특별한 포켓몬이 있어요. 준비됐다면 지금 바로 떠나요!<br><small>12 / 12</small>'
    ];
  }
  function talkRosa() {
    try { if (window.SND && SND.speak) SND.speak('로사', '안녕하세요! 기술과 공략을 알려 드릴게요.'); } catch (e) { }
    const lines = rosaPages();
    let i = 0;
    const draw = function () {
      const last = i >= lines.length - 1;
      renderDialog('🏛️ 로사 — 이야기·공략 안내', lines[i], [
        { label: last ? '✨ 기술창 열기' : '💬 계속 듣기', run: function () {
          if (last) { closeDialog(); openPanel('skill'); } else { i++; draw(); }
        } },
        { label: '🛠️ 가공 안내', run: function () { closeDialog(); openPanel('process'); } },
        { label: '📖 공략 보기', run: function () { closeDialog(); openPanel('guide'); } },
        { label: '닫기', run: closeDialog }
      ]);
    };
    draw();
  }

  /* ══════════ 34차 — NPC 대화 진입점 talkTo() ══════════
     예전에는 행동 버튼과 POKO.talkTest 가 talkTo() 를 부르는데 이 함수가 아예 없어서
     ReferenceError 가 나고, 야외 주민(뜨아거 등)·캠핑장 방문객·숨은 NPC 와 대화가
     열리지 않았다(집 안 NPC 만 다른 함수로 열려서 정상으로 보였다).
     이제 종류(kind)에 맞는 대화 창으로 이어 준다. */
  function talkTo(n) {
    if (!n) { toast('💬 가까이에 대화할 상대가 없어요'); return null; }
    const d = n.def || {};
    const nm = String(n.name || d.name || '포켓몬');
    try { npcCry(n, 'happy'); } catch (e) { }
    if (n.kind === 'villager' || n.kind === 'camp') { villagerMenu(n); return nm; }
    if (n.kind === 'named') { talkNamed(n); return nm; }
    if (n.kind === 'hidden') { openHiddenNPC(n); return nm; }
    if (n.kind === 'lapras' || d.id === 'lapras_dock' || /라프라스/.test(nm)) { talkLapras(n); return nm; }
    showDialog('💬 ' + esc(nm), esc(String(d.lines || d.desc || '반가워요!')), [
      { label: '💬 대화하기', run: function () { closeDialog(); startConv(n, null); } },
      { label: '닫기', run: closeDialog }
    ]);
    return nm;
  }
  function talkLapras(n) {
    try { npcCry({ name: '라프라스', id: 'lapras' }, 'calm'); } catch (e) { }
    const left = laprasLeftToday();
    const body = PS.currentIsland
      ? '돌아가는 길은 저에게 맡기세요! 뱃노래와 함께 20초면 포코피아 섬이에요~♪'
      : '어서 오세요! 오늘 남은 출항은 <b>' + left + ' / ' + LAPRAS_DAILY + '회</b>예요. 어느 섬으로 모실까요?';
    showDialog('⛵ 라프라스 선장', body, [
      { label: PS.currentIsland ? '🏝️ 포코피아 섬으로 돌아가기' : '⛵ 배 부르기', run: function () { closeDialog(); openPanel('dock'); } },
      { label: '🎵 뱃노래 듣기', run: function () { try { if (window.SND && SND.startVoyageSong) SND.startVoyageSong(6, null, null); } catch (e) { } toast('🎵 라프라스 선장이 뱃노래를 불러요~ ♪'); } },
      { label: '닫기', run: closeDialog }
    ]);
  }

  /* ── 주민 대화 메뉴 · 3~4번 오가는 대화 (20차 12·13번) ─────────── */
  function villagerMenu(n) {
    const line = villagerLine(n);
    const acts = [
      { label: '💬 대화하기', run: function () { startConv(n, null); } },
      { label: '📋 부탁 들어주기', run: function () { villagerFavor(n); } },
      { label: '🎁 선물하기', run: function () { giftNPC(n); } }
    ];
    /* 집이 있는 주민만 '집 구경' (캠핑장 방문객은 집이 없다) */
    if (typeof n.slot === 'number') acts.push({ label: '🏡 집 구경', run: function () { visitHome(n); } });
    /* 37차 — 어지르기·분류하기 특기 주민과 그 일을 같이 한다 */
    if (n.mon) {
      if (canDoJob(n.mon, 'scatter')) acts.push({ label: '🗑️ 같이 어지르기', run: function () { helpWithJob(n.name, n.mon); } });
      if (canDoJob(n.mon, 'sort')) acts.push({ label: '🧺 같이 분류하기', run: function () { helpWithJob(n.name, n.mon); } });
    }
    acts.push({ label: '닫기', run: closeDialog });
    showDialog('💬 ' + esc(n.name), esc(line) + '<br><small>무엇을 할까요?</small>', acts);
  }
  /* ══════════ 31차 · 포켓몬마다 다른 10가지 대사 ══════════
     집 안이든 밖이든 같은 말만 반복하지 않도록, 종류(타입)·날씨·시간·친밀도에 맞춘
     문장 10개를 만들어 두고 그중 몇 개를 골라 들려준다. */
  function monLines(id, name, inside) {
    const nm = name || '포켓몬';
    const types = monTypeOf(id);
    const tp = types[0] || '노말';
    const hour = gameHour();
    const w = PS.weather;
    const weather = w === 'rain' ? '비 냄새가 좋아' : w === 'snow' ? '눈이 사각사각 내려' : '오늘 날씨가 참 좋아';
    const timeHi = hour < 6 ? '이 시간까지 깨어 있었어?' : hour < 11 ? '아침에 일찍 왔구나!' : hour < 17 ? '점심은 먹었어?' : hour < 21 ? '노을이 예뻐' : '밤이라 조용해';
    const typeTalk = {
      '풀': '내 몸의 잎이 오늘 유난히 반짝여. 물 한 모금 어때?',
      '불꽃': '꼬리 불꽃이 따뜻하지? 가까이 와도 돼!',
      '물': '물가에 가면 기분이 좋아져. 파도 소리 들려?',
      '전기': '볼주머니가 지글지글! 만지면 살짝 찌릿할 거야.',
      '얼음': '손이 차갑지? 내 옆에 있으면 시원해.',
      '격투': '오늘도 힘차게! 같이 운동해 볼래?',
      '독': '냄새는 조금 나도 마음은 순해.',
      '땅': '흙을 만지면 마음이 편안해져.',
      '바위': '돌처럼 단단한 마음으로 널 기다렸어.',
      '비행': '하늘을 한 바퀴 돌고 왔어. 섬이 정말 예쁘더라.',
      '에스퍼': '네 마음이 살짝 보여. 기분 좋아 보여!',
      '벌레': '풀숲에서 친구를 만났어. 작고 귀여웠어.',
      '고스트': '까꿍! 놀랐어? 후훗.',
      '드래곤': '언젠가 하늘을 함께 날아 보고 싶어.',
      '악': '장난치는 걸 좋아해. 미안, 너무 심했지?',
      '강철': '반짝반짝하게 닦아 뒀어. 어때?',
      '요정': '너에게 작은 행운이 가득하길!',
      '노말': '그냥 네가 보고 싶어서 불렀어.'
    }[tp] || '오늘은 뭘 하고 놀까?';
    const bond = (PS.bond && PS.bond[id]) || 0;
    const home = inside ? '우리 집' : '섬';
    return [
      timeHi + ' 나는 ' + nm + '이야. ' + weather + '.',
      home + '에 놀러 와 줘서 고마워! 여기 앉아서 쉬어 가.',
      typeTalk,
      '오늘 섬을 한 바퀴 둘러보고 왔어. 같이 가고 싶었는데.',
      bond >= 2 ? '너랑 이야기하면 마음이 편안해져. 정말 고마워!' : '우리 아직 서로 잘 모르지? 자주 이야기하자!',
      '이 섬에는 나무·바위·꽃이 많아서 구경하는 재미가 있어.',
      '혹시 시간 되면 내 부탁도 들어줄래? 여기서 이야기해도 돼!',
      '너는 어떤 게 제일 재미있어? 나는 ' + (types.indexOf('물') >= 0 ? '물놀이' : types.indexOf('불꽃') >= 0 ? '모닥불 피우기' : '숨바꼭질') + '가 좋아.',
      '밤이 되면 별이 정말 많아. 같이 보러 갈래?',
      '다음에 또 들러 줘! ' + nm + '는 언제나 여기 있을게.'
    ];
  }
  /* 대화 3~4마디 — 인사 → 근황 → 마음 → 마무리 */
  function convLines(n, w) {
    const hour = gameHour();
    const hi = hour < 6 ? '이 시간에 깨어 있었구나!' : hour < 11 ? '아침 일찍 왔네!' : hour < 17 ? '점심은 먹었어?' : hour < 21 ? '저녁 노을이 예뻐.' : '밤이라 조용해.';
    const weather = PS.weather === 'rain' ? '비가 와서 땅 냄새가 좋아.' : PS.weather === 'snow' ? '눈이 내려서 발소리가 사각사각해.' : '날씨가 참 좋아.';
    if (w) {
      const p = w.p;
      const bond = (PS.bond && PS.bond[p.i]) || 0;
      return [
        '안녕! 나는 ' + p.k + '. ' + hi,
        '나는 ' + p.e + ' 환경이 좋아서 이 섬에 놀러 왔어. ' + weather,
        bond >= 2 ? '너랑 이야기하면 마음이 편안해져. 고마워!' : '처음 보는 얼굴이라 반가워! 요즘 뭐 하고 지내?',
        '다음에 또 보자! ' + (p.s && p.s.length ? '내 특기 ' + p.s[0] + '도 보여 줄게.' : '같이 산책하자.')
      ];
    }
    const v = (n && n.def) || {};
    const all = monLines((n && n.id) || (n && n.mon), v.name || (n && n.name) || '이웃', !!(n && n.inside));
    const pick = [];
    const s0 = Math.floor(Math.random() * all.length);
    for (let i = 0; i < 4; i++) pick.push(all[(s0 + i * 3) % all.length]);
    return pick;
  }
  function startConv(n, w) {
    const lines = convLines(n, w);
    let i = 0;
    const name = w ? ('🤖 ' + w.p.k) : ('💬 ' + esc(n.name));
    /* 대화를 넘길 때마다 그 마디 분위기에 맞는 억양으로 운다 */
    const convCry = function (idx) {
      try {
        if (!window.CRY) return;
        const mon = w ? w.p.i : n.mon;
        if (!mon) return;
        const txt = String(lines[idx] || '');
        const mood = /\?/.test(txt) ? 'ask' : /!/.test(txt) ? 'happy' : /아프|슬퍼|걱정|무서/.test(txt) ? 'sad' : 'calm';
        CRY.play(mon, { variant: idx, mood: mood });
      } catch (e) { }
    };
    const draw = function () {
      convCry(i);
      const last = i >= lines.length - 1;
      renderDialog(name, esc(lines[i]) + '<br><small style="color:#8A7A6A">' + (i + 1) + ' / ' + lines.length + '마디</small>', [
        { label: last ? '💬 마무리' : '💬 계속 듣기', run: function () {
          if (last) {
            if (w) { PS.bond = PS.bond || {}; PS.bond[w.p.i] = (PS.bond[w.p.i] || 0) + 1; }
            addExp(8); saveState();
            closeDialog();
            toast(w ? ('💛 ' + w.p.k + '과 대화를 나눴어요 (+친밀도)') : '💬 대화를 나눴어요 (+8 경험치)');
          } else { i++; draw(); }
        } },
        { label: '🤍 쓰다듬기', run: function () {
          if (w) { PS.bond = PS.bond || {}; PS.bond[w.p.i] = (PS.bond[w.p.i] || 0) + 1; if (E3D.emote && w.obj) E3D.emote(w.obj, '♥'); saveState(); closeDialog(); toast(w.p.k + '이(가) 기뻐해요!'); }
          else { closeDialog(); toast('👋 ' + n.name + '과 손을 흔들었어요'); }
        } },
        { label: '닫기', run: closeDialog }
      ]);
    };
    draw();
  }
  /* 부탁 들어주기 — 오늘의 부탁(가방의 물건)을 들어주면 코인·친밀도 */
  function villagerFavor(n) {
    const uses = ['나뭇가지', '돌', '철광석', '열매', '꽃', '풀'];
    const need = uses[Math.abs(hashStr('fv' + dateKey() + (n.id || n.name))) % uses.length];
    const cnt = countItem(need);
    const goal = 2;
    const acts = [];
    if (cnt >= goal) acts.push({ label: '✅ ' + need + ' ' + goal + '개 주기', run: function () {
      removeItem(need, goal);
      PS.coins += 180; PS.bond = PS.bond || {};
      if (n.mon) PS.bond[n.mon] = (PS.bond[n.mon] || 0) + 1;
      addExp(12); saveState(); renderPanel(); closeDialog();
      toast('📋 ' + n.name + '의 부탁을 들어줬어요! +180 코인');
    } });
    acts.push({ label: '닫기', run: closeDialog });
    showDialog('📋 ' + esc(n.name) + '의 부탁',
      '오늘 부탁은 <b>' + need + ' ' + goal + '개</b>야!<br><small>지금 ' + cnt + ' / ' + goal + '개 있어.</small>', acts);
  }
  /* 네임드 NPC — 스토리·기술·염색·요리 안내 (고정 출연, 주민과 겹치지 않음) */
  function talkNamed(n) {
    const d = n.def || {};
    try { npcCry(n, 'happy'); } catch (e) { }
    if (d.id === 'professor') {
      const sk = Object.keys(learned()).length;
      showDialog('🧪 덩쿠림보 박사',
        '긴 잠에서 깨어났구먼! 여기는 인간이 떠난 뒤 조용해진 마을이야.<br>' +
        '포켓몬과 교감하면 그들의 기술을 배울 수 있다네 — 지금 <b>' + sk + '개</b>를 익혔군.<br>' +
        '편지와 기록을 모아 마을을 다시 활기차게 만들어 주게.',
        [{ label: '📜 재건 기록 보기', run: function () { closeDialog(); openPanel('guide'); } },
          { label: '✨ 기술 살펴보기', run: function () { closeDialog(); openPanel('skill'); } },
          { label: '닫기', run: closeDialog }]);
      return;
    }
    if (d.id === 'smeargle') {
      /* 37차 — 꾸미기(의상·외모) 창이 아니라 '가구·물품 색 바꾸기' 창을 연다 */
      const nFurn = (PS.placed || []).length;
      showDialog('🎨 루브도 선생', '가구에 색을 입혀 볼래? 꾸미기가 아니라 <b>섬에 놓은 가구·물품의 색</b>을 내가 칠해 줄게.<br><small>지금 설치된 물품 ' + nFurn + '개</small>', [
        { label: '🎨 가구·물품 색 바꾸기', run: function () { closeDialog(); openPanel('dye'); } },
        { label: '닫기', run: closeDialog }]);
      return;
    }
    if (d.id === 'mosslax') {
      const fed = PS.mosslaxFed === dateKey();
      showDialog('😴 이끼만보', fed ? '…쿨쿨… (오늘은 배불러서 잘 자고 있어요)' : '…쿨쿨… 배고픈 꿈을 꾸고 있어요. 열매를 주면 마을에 좋은 기운이 돕니다.', [
        { label: '🍓 열매 주기', run: function () { feedMosslax(); } },
        { label: '닫기', run: closeDialog }]);
      return;
    }
    if (d.id === 'peakychu') {
      showDialog('⚡ 창백카츄', '어머, 오셨네요~ 오늘은 ' + (PS.weather === 'rain' ? '비가 와서 촉촉함이 가득해요' : '바깥이 참 밝아요') + '. 서식지 가구를 놓으면 새로운 친구가 찾아온답니다.', [
        { label: '📕 도감 열기', run: function () { closeDialog(); openPanel('dex'); } },
        { label: '닫기', run: closeDialog }]);
      return;
    }
    if (d.id === 'greedent') {
      showDialog('🍳 요씽셰프', '요리는 재료가 생명! 열매와 작물로 맛있는 걸 만들어 봐요.', [
        { label: '🍳 요리하기', run: function () { closeDialog(); openPanel('cook'); } },
        { label: '닫기', run: closeDialog }]);
      return;
    }
    showDialog(n.name, '반가워요!', [{ label: '닫기', run: closeDialog }]);
  }
  function feedMosslax() {
    const berry = PS.bag.find(function (x) { return /열매|과일|베리|사과|토마토/.test(x.name); });
    if (!berry) return toast('줄 열매가 없어요');
    removeItem(berry.name, 1);
    PS.mosslaxFed = dateKey(); saveState(); closeDialog();
    toast('😴 이끼만보가 열매를 먹고 기지개를 켰어요 — 오늘 포켓몬 출현이 늘어납니다!');
  }

  /* 주민 집으로 이동 */
  function visitHome(n) {
    closeDialog();
    /* 말을 건 주민 그 사람의 집으로만 간다 — 번호·종·집 번호를 모두 대조한다 */
    let slot = (typeof n.slot === 'number') ? n.slot : -1;
    if (slot < 0) {
      const mm = /^v_(\w+)_(\d+)$/.exec(n.id || '');
      if (mm) slot = +mm[2];
    }
    if (slot < 0 || slot >= (PS.villagers || []).length) { toast((n.name || '이 주민') + '의 집을 찾지 못했어요'); return; }
    const who = PS.villagers[slot];
    if (n.mon && who && who !== n.mon) {
      /* 번호가 어긋난 상태 — 같은 종의 주민을 다시 찾아 바로잡는다 */
      const j = PS.villagers.indexOf(n.mon);
      if (j >= 0) slot = j;
      else { toast((n.name || '이 주민') + '의 집을 찾지 못했어요'); return; }
    }
    const h = villagerHome(slot);
    if (!h) { toast(n.name + '의 집을 찾지 못했어요'); return; }
    placePlayerAt(h.cx, h.ty + h.h + 1.4);
    updateCamera(0, true);
    saveState();
    toast('🏡 ' + (villagerNameForSlot(slot) || n.name) + '의 집에 도착했어요');
    if (playerChar) playerChar.emote('wave');
    enterInterior('vhome:' + slot);
  }
  /* 선물하기 — 가방·장비창에서 하나를 골라 선물 */
  function giftNPC(n) {
    closeDialog();
    const opts = [];
    PS.bag.slice(0, 10).forEach(function (s) {
      opts.push({ label: s.icon + ' ' + s.name + (s.n > 1 ? ' ×' + s.n : ''), run: function () {
        const r = addItemFromGift(n, s.name, s.icon);
        if (!r) return;
        removeItem(s.name, 1);
        finishGift(n, s.name, s.icon);
      } });
    });
    Object.keys(PS.equipped || {}).forEach(function (k) {
      const nm = PS.equipped[k];
      if (!nm || k === 'bike') return;
      opts.push({ label: '👕 (입고 있음) ' + nm, run: function () {
        delete PS.equipped[k];
        if (k === '상의') PS.ovTop = '';
        if (k === '하의') PS.ovBot = '';
        if (k === '신발') PS.ovShoe = '';
        rebuildPlayerLook(); saveState();
        finishGift(n, nm, '👕');
      } });
    });
    if (!opts.length) { toast('선물할 물건이 없어요 — 가방을 채워 보세요'); return; }
    showDialog(n.name + '에게 선물하기', '가방·장비창에서 하나를 골라 주세요.',
      opts.slice(0, 9).concat([{ label: '닫기', run: closeDialog }]));
  }
  function addItemFromGift() { return true; }
  function finishGift(n, name, icon) {
    closeDialog();
    PS.hiddenVisits[n.id] = (PS.hiddenVisits[n.id] || 0) + 1;
    addExp(14); PS.coins += 160;
    saveState(); updateHUD(); renderPanel();
    toast(n.name + '이(가) ' + icon + ' ' + name + '을(를) 아주 좋아해요! +160 코인');
    if (playerChar) playerChar.emote('clap');
  }
  function openHiddenNPC(n) {
    const h = n.info;
    let body = h.desc;
    const acts = [];
    if (h.type === 'weekly') {
      const wares = [['별조각', 3, 2200], ['철광석', 5, 900], ['금광석', 2, 1800]][Math.abs(hashStr(h.id + dateKey())) % 3];
      body += '<br><br>오늘의 특별 상품: <b>' + wares[0] + ' ×' + wares[1] + '</b> — ' + fmt(wares[2]) + ' 코인';
      acts.push({ label: '사기 (' + fmt(wares[2]) + '코인)', run: function () {
        if (PS.coins < wares[2]) return toast('코인이 부족해요');
        const r = addItem(wares[0], '⭐', wares[1], {});
        if (!r.ok) return toast('가방이 가득 찼어요');
        PS.coins -= wares[2]; saveState(); renderPanel(); toast(wares[0] + '을(를) 샀어요');
      } });
    } else if (h.type === 'event') {
      const missions = { '곤충 잡기 대회': '곤충 5마리 잡기', '낚시 대회': '물고기 5마리 잡기', '요리 대회': '요리 3개 만들기' };
      body += '<br><br>미션: <b>' + (missions[h.npc.event] || '미션 수행') + '</b><br>보상: 3,000 코인 + 희귀 재료';
      acts.push({ label: '도전하기', run: function () {
        PS.hiddenVisits[h.id] = (PS.hiddenVisits[h.id] || 0) + 1;
        PS.coins += 3000; addItem('금광석', '🪙', 3, {}); addItem('별조각', '⭐', 2, {});
        addExp(80); saveState(); renderPanel(); toast('대회 미션 완료! +3,000 코인');
      } });
    } else {
      const r = mulberry32(hashStr('spm' + dateKey() + h.id));
      const needs = ['나뭇가지', '돌', '철광석', '열매', '꽃'][Math.floor(r() * 5)];
      const quest = needs + ' ' + (3 + Math.floor(r() * 6)) + '개 모아 오기';
      body += '<br><br>부탁: <b>' + quest + '</b><br>보상: ' + fmt(1200 + Math.floor(r() * 2000)) + ' 코인';
      acts.push({ label: '부탁 들어주기', run: function () {
        const need = 3 + Math.floor(r() * 6);
        if (countItem(needs) < need) return toast(needs + '이(가) 부족해요 (' + countItem(needs) + '/' + need + ')');
        removeItem(needs, need);
        const rew = 1200 + Math.floor(r() * 2000);
        PS.coins += rew; addExp(60); saveState(); renderPanel(); toast('부탁 완료! +' + fmt(rew) + ' 코인');
      } });
    }
    acts.push({ label: '닫기', run: closeDialog });
    showDialog(h.name, body, acts);
  }

  /* ── 도구 내구도 ── */
  function useTool(kind, amount) {
    if (kind == null) return true;
    if (PS.tools[kind] == null) return true;
    if (PS.tools[kind] <= 0) { toast('도구가 부서졌어요! 제작대로 새로 만들어요'); return false; }
    PS.tools[kind] -= (amount || 1);
    if (PS.tools[kind] <= 0) { PS.tools[kind] = 0; toast('도구가 부서져 사라졌어요…'); }
    return true;
  }
  function nearCraftBench() {
    /* 26차: 집 옆에 세운 기본 제작대(또는 서브섬 제작대) 앞에서만 제작 */
    if (W.homeBench && Math.hypot(P.pos.x - W.homeBench.x, P.pos.z - W.homeBench.z) < 3.0) return true;
    if (W.infoBench && Math.hypot(P.pos.x - W.infoBench.x, P.pos.z - W.infoBench.z) < 3.0) return true;
    if (PS.currentIsland) return true;
    const b = nearBuilding();
    return !!(b && (b.kind === 'home' || b.kind === 'camp' || b.kind === 'dock'));
  }
  function nearCookStation() {
    if (nearFire()) return true;                  /* 27차 — 모닥불 앞에서도 요리 */
    const b = nearBuilding();
    return !!(b && b.kind === 'home');
  }

  /* ── 다리(건축 기술) · 사다리(제작) ──────────────────────────
     놓은 자리에 실제 3D 오브젝트가 생기고, 그 위를 걸어서 건너거나 올라간다. */
  const BUILT_ROOT = { grp: null };
  function builtRoot() {
    if (!worldRoot) return null;
    if (!BUILT_ROOT.grp || BUILT_ROOT.grp.parent !== worldRoot) {
      BUILT_ROOT.grp = new THREE.Group(); BUILT_ROOT.grp.name = 'builtStructures';
      worldRoot.add(BUILT_ROOT.grp);
    }
    return BUILT_ROOT.grp;
  }
  /* 3D 오브젝트는 PS(저장 대상)에 담지 않는다 — 인덱스로만 맞춰 둔다 */
  const BUILD_OBJ = { b: [], l: [] };
  /* 지오메트리·재질은 다리 하나에 1벌만 만들어 판자마다 재사용한다 */
  const BR_GEO = {};
  function brGeo(k, make) { if (!BR_GEO[k]) BR_GEO[k] = make(); return BR_GEO[k]; }
  function addBridgeMesh(b) {
    const root = builtRoot(); if (!root) return null;
    const g = new THREE.Group();
    const wood = new THREE.MeshToonMaterial({ color: 0xB08355 });
    const dark = new THREE.MeshToonMaterial({ color: 0x86603A });
    const deckGeo = brGeo('deck', function () { return new THREE.BoxGeometry(2.05, 0.14, 1.0); });
    const railGeo = brGeo('rail', function () { return new THREE.BoxGeometry(2.05, 0.07, 0.08); });
    const postGeo = brGeo('post', function () { return new THREE.BoxGeometry(0.08, 0.46, 0.08); });
    const pillarGeo = brGeo('pillar', function () { return new THREE.CylinderGeometry(0.09, 0.11, 1, 6); });
    const hs = b.hs || [];
    for (let t = 0; t < (b.len || 1); t++) {
      const px = b.x + Math.sin(b.dir) * t, pz = b.z + Math.cos(b.dir) * t;
      const y = (hs[t] != null) ? hs[t] : (SEA + 0.42);
      const deck = new THREE.Mesh(deckGeo, wood);
      deck.position.set(px, y, pz); deck.rotation.y = b.dir - Math.PI / 2;
      deck.receiveShadow = true; deck.castShadow = true; g.add(deck);
      [-1, 1].forEach(function (sd) {
        const rx = px + Math.cos(b.dir) * sd * 0.46, rz = pz - Math.sin(b.dir) * sd * 0.46;
        const rail = new THREE.Mesh(railGeo, dark);
        rail.position.set(rx, y + 0.46, rz); rail.rotation.y = b.dir - Math.PI / 2; g.add(rail);
        const post = new THREE.Mesh(postGeo, dark);
        post.position.set(rx, y + 0.24, rz); g.add(post);
      });
      /* 물속 기둥 — 물높이까지 내려 꽂는다 */
      if (t % 2 === 0) {
        [-1, 1].forEach(function (sd) {
          const px2 = px + Math.cos(b.dir) * sd * 0.62, pz2 = pz - Math.sin(b.dir) * sd * 0.62;
          const len = Math.max(0.25, y - (SEA - 0.25));
          const pil = new THREE.Mesh(pillarGeo, dark);
          pil.scale.y = len;
          pil.position.set(px2, y - len / 2, pz2); g.add(pil);
        });
      }
    }
    root.add(g);
    return g;
  }
  function addLadderMesh(l) {
    const root = builtRoot(); if (!root) return null;
    const g = new THREE.Group();
    const H = Math.max(1.0, (l.h1 - l.h0));
    const wood = new THREE.MeshToonMaterial({ color: 0xD9A566 });
    const wood2 = new THREE.MeshToonMaterial({ color: 0x8A6134 });
    [-1, 1].forEach(function (sd) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.10, H + 0.55, 0.10), wood2);
      rail.position.set(sd * 0.44, (H + 0.55) / 2, 0); rail.castShadow = true; g.add(rail);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.10, 0.34), wood2);
      foot.position.set(sd * 0.44, 0.05, 0.10); g.add(foot);
    });
    const n = Math.max(2, Math.round(H / 0.28));
    for (let i = 0; i < n; i++) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.07, 0.09), wood);
      r.position.set(0, 0.26 + i * (H / n), 0.04); g.add(r);
    }
    g.position.set(l.x, l.h0, l.z);
    g.rotation.y = l.dir || 0;
    g.rotation.x = -0.10;
    root.add(g);
    return g;
  }
  function rebuildBuilt() {
    if (!BUILT_ROOT.grp) builtRoot();
    const g = BUILT_ROOT.grp;
    if (!g) return;
    g.children.slice().forEach(function (c) { g.remove(c); });
    BUILD_OBJ.b = []; BUILD_OBJ.l = [];
    (PS.bridges || []).forEach(function (b) { BUILD_OBJ.b.push(addBridgeMesh(b)); });
    (PS.ladders || []).forEach(function (l) { BUILD_OBJ.l.push(addLadderMesh(l)); });
  }
  function ladderNear(x, z) {
    const L = PS.ladders || [];
    for (let i = 0; i < L.length; i++) {
      if (Math.hypot(x - L[i].x, z - L[i].z) < 1.45) return L[i];
    }
    return null;
  }
  /* 바라보는 방향(플레이어 회전) — 8방향 후보를 함께 본다 */
  function dirVec() {
    let dx = Math.sin(playerObj ? playerObj.rotation.y : 0), dz = Math.cos(playerObj ? playerObj.rotation.y : 0);
    if (!isFinite(dx) || !isFinite(dz) || (Math.abs(dx) < 0.02 && Math.abs(dz) < 0.02)) { dx = 0; dz = 1; }
    return { dx: dx, dz: dz };
  }
  /* 건축 기술 — 눈앞 물길을 건너편 육지까지 잇는 다리를 놓는다.
     · 플레이어가 바라보는 쪽(없으면 가장 가까운 물)에서 물이 시작되는 곳을 찾고
     · 최대 24칸 건너편 육지가 나올 때까지 훑어 물 타일을 전부 이어 준다
     · 양 끝 높이는 각 육지 지면에 맞춰 판자를 계단처럼 잇는다 */
  const BRIDGE_MAX = 24;
  function buildBridge() {
    const dv = dirVec();
    let best = null;
    for (let a = 0; a < 8; a++) {
      const ang = a * Math.PI / 4;
      const dx = Math.sin(ang), dz = Math.cos(ang);
      for (let d = 0.8; d <= 3.2; d += 0.4) {
        const x = Math.round(P.pos.x + dx * d), z = Math.round(P.pos.z + dz * d);
        if (!W.isWater(x, z)) continue;
        const sc = (dx * dv.dx + dz * dv.dz) * 2 + (3.2 - d);
        if (!best || sc > best.sc) best = { x: x, z: z, dx: dx, dz: dz, sc: sc };
        break;
      }
    }
    if (!best) return toast('🧱 물가에서 물 쪽을 바라보고 건축 기술을 써 보세요');
    const dx = best.dx, dz = best.dz, dir = Math.atan2(dx, dz);
    const h0 = W.hAt(P.pos.x, P.pos.z);
    const tiles = [];
    let far = null;
    for (let t = 0; t < BRIDGE_MAX; t++) {
      const x = Math.round(best.x + dx * t), z = Math.round(best.z + dz * t);
      const i = W.at(x, z);
      if (i < 0) break;
      if (!W.isWater(x, z)) { far = { x: x, z: z, i: i }; break; }
      tiles.push({ x: x, z: z, i: i });
    }
    if (!tiles.length) return toast('🧱 여기에는 다리를 놓을 물길이 없어요');
    if (!far) return toast('🌉 건너편 육지가 ' + BRIDGE_MAX + '칸 안에 없어요 — 물길이 좁은 곳에서 놓아 주세요');
    const h1 = W.hAt(far.x, far.z);
    const cost = Math.max(3, tiles.length);
    if (countItem('나무') < cost) return toast('🧱 다리 길이 ' + tiles.length + '칸 — 나무 ' + cost + '개가 필요해요');
    removeItem('나무', cost);
    const hs = [];
    const n = tiles.length;
    tiles.forEach(function (tl, t) {
      const f = (t + 0.5) / (n + 0.5);
      const y = Math.max(SEA + 0.30, h0 + (h1 - h0) * f + 0.04);
      hs.push(y);
      W.type[tl.i] = T.PATH; W.h[tl.i] = y; W.block[tl.i] = 0;
    });
    const b = { x: tiles[0].x, z: tiles[0].z, dir: dir, len: tiles.length, h0: h0, h1: h1, hs: hs, at: Date.now() };
    PS.bridges.push(b);
    BUILD_OBJ.b.push(addBridgeMesh(b));
    bumpStat('skillUse'); saveState(); updateTerrain(P.pos.x, P.pos.z, true);
    toast('🌉 다리 ' + n + '칸 완성! 건너편 육지까지 이어졌어요');
    return b;
  }
  /* 사다리 — 절벽·언덕 바로 앞에서 놓으면 높은 곳으로 올라간다 */
  function ladderSpotAhead() {
    const dv = dirVec();
    const h0 = W.hAt(P.pos.x, P.pos.z);
    let best = null;
    for (let a = 0; a < 8; a++) {
      const ang = a * Math.PI / 4;
      const dx = Math.sin(ang), dz = Math.cos(ang);
      for (let d = 1.0; d <= 2.8; d += 0.4) {
        const x = P.pos.x + dx * d, z = P.pos.z + dz * d;
        if (W.isWater(x, z)) continue;
        const h1 = W.hAt(x, z);
        if (h1 - h0 <= 0.95) continue;
        const sc = (dx * dv.dx + dz * dv.dz) * 3 + h1 - h0 - d * 0.4;
        if (!best || sc > best.sc) best = { x: x, z: z, h0: h0, h1: h1, dir: Math.atan2(dx, dz), sc: sc };
        break;
      }
    }
    return best;
  }
  function placeLadder() {
    const sp = ladderSpotAhead();
    if (!sp) return toast('🪜 사다리는 높이 차이가 나는 절벽·언덕 바로 앞에서 놓을 수 있어요');
    const slot = PS.bag.find(function (it) { return /사다리/.test(it.name); });
    if (!slot) return toast('🪜 가방에 사다리가 없어요 — 제작(Lv.5~)에서 만들어 보세요');
    removeItem(slot.name, 1);
    const l = { x: sp.x, z: sp.z, h0: sp.h0, h1: sp.h1, dir: sp.dir + Math.PI, at: Date.now() };
    PS.ladders.push(l);
    BUILD_OBJ.l.push(addLadderMesh(l));
    saveState();
    toast('🪜 사다리를 놓았어요 — 앞으로 걸어가면 높은 곳으로 올라가요');
    return true;
  }

  /* ── 채집 ── */
  /* 나무·바위는 한 번에 사라지지 않고 같은 자리에서 9번까지 캘 수 있다.
     9번을 다 캐면 사라지고, 5분 뒤 다른 자리에 새로 나타난다. */
  const NODE_MAX = 9;
  const NODE_RESPAWN_MS = 5 * 60 * 1000;
  function nodeBook(kind) {
    if (!PS.nodes) PS.nodes = { t: {}, r: {} };
    if (!PS.nodes[kind]) PS.nodes[kind] = {};
    return PS.nodes[kind];
  }
  function nodeHits(kind, i) { return nodeBook(kind)[i] | 0; }
  function nodeUse(kind, i) {
    const nb = nodeBook(kind);
    const n = (nb[i] | 0) + 1;
    if (n >= NODE_MAX) { delete nb[i]; depleteNode(kind, i); return { left: 0, done: true }; }
    nb[i] = n;
    return { left: NODE_MAX - n, done: false };
  }
  function depleteNode(kind, i) {
    goneState()[kind][i] = Date.now() + NODE_RESPAWN_MS;
    if (!PS.reloc) PS.reloc = { t: {}, r: {} };
    if (!PS.reloc[kind]) PS.reloc[kind] = {};
    PS.reloc[kind][i] = 1;
    propShow(kind, i, true);
    saveState();
  }
  function gatherTree(t) {
    if (!useStamina(4)) return;
    if (!useHeldTool('axe', 1)) return;
    const r = Math.random();
    const cutLv = (function () { try { return skillLv('cut'); } catch (e) { return 1; } })();
    const bonus = (cutLv - 1) * 0.3;
    if (r < 0.55) { addItem('나뭇가지', '🪵', 1 + rnd(3) + Math.floor(rnd(3) * bonus), { cat: '나무' }); toast('나뭇가지를 얻었어요' + (cutLv > 1 ? ' (★' + cutLv + ' 벌목 보너스)' : '')); }
    else if (r < 0.8) { addItem('나무', '🪵', 1 + (cutLv >= 4 ? 1 : 0), { cat: '나무' }); toast('나무를 얻었어요' + (cutLv >= 4 ? ' (★' + cutLv + ' 보너스 +1)' : '')); }
    else if (r < 0.9) { addItem('단단한 나무', '🪵', 1, { cat: '나무' }); toast('단단한 나무를 얻었어요!'); }
    else { addItem('별조각', '⭐', 1, {}); toast('어라? 나무에서 별조각이!'); }
    const i = W.trees.indexOf(t);
    if (i >= 0) {
      const st = nodeUse('t', i);
      if (st.done) toast('🌳 이 나무는 쓰러졌어요 — 5분 뒤 섬의 다른 자리에 다시 자라요');
      else toast('🌳 같은 자리에서 ' + st.left + '번 더 캘 수 있어요');
    }
    PS.stats.gathered++; saveState(); renderPanel();
  }
  function mineRock(target) {
    if (!useStamina(5)) return;
    if (!useHeldTool('pick', 1)) return;
    const near = target || nearRock();
    const r = Math.random();
    const crLv = (function () { try { return skillLv('crush'); } catch (e) { return 1; } })();
    const cb = (crLv - 1) * 0.3;
    if (r < 0.46) { addItem('돌', '🪨', 1 + rnd(3) + Math.floor(rnd(3) * cb), {}); toast('돌을 얻었어요' + (crLv > 1 ? ' (★' + crLv + ' 채굴 보너스)' : '')); }
    else if (r < 0.72) { addItem('철광석', '⛏️', 1 + (crLv >= 4 ? 1 : 0), {}); toast('철광석을 얻었어요!' + (crLv >= 4 ? ' (★' + crLv + ' 보너스 +1)' : '')); }
    else if (r < 0.9) { addItem('구리광석', '🟠', 1, {}); toast('구리광석을 얻었어요!'); }
    else { addItem('금광석', '🪙', 1, {}); toast('금광석을 얻었어요!!'); }
    if (near && near.i >= 0) {
      const st = nodeUse('r', near.i);
      if (st.done) toast('🪨 이 바위는 부서졌어요 — 5분 뒤 섬의 다른 자리에 다시 생겨요');
      else toast('🪨 같은 자리에서 ' + st.left + '번 더 캘 수 있어요');
    }
    PS.stats.gathered++; saveState(); renderPanel();
  }
  function gatherAround() {
    if (!useStamina(3)) return;
    const t = W.typeAt(P.pos.x, P.pos.z);
    if (t === T.FLOWER || t === T.MEADOW) {
      const fi = nearList(W.flowers, 'f', 2.4);
      const species = seasonalPlants().slice(0, 30);
      const sp = pick(species);
      addItem(sp.name, sp.icon, 1, { cat: '꽃', key: sp.id });
      PS.dex.plants[sp.id] = 1;
      if (fi) { propHide('f', fi.i); }
      toast(sp.name + '을(를) 꺾었어요' + (fi ? ' · 10분 뒤 다시 펴요' : '')); addExp(4);
    } else if (t === T.FOREST) {
      const lfLv = (function () { try { return skillLv('leaf'); } catch (e) { return 1; } })();
      addItem('나뭇잎', '🍃', 1 + rnd(2) + (lfLv >= 3 ? 1 : 0), { cat: '일반' });
      toast('나뭇잎을 모았어요' + (lfLv >= 3 ? ' (★' + lfLv + ' 보너스)' : ''));
    } else if (t === T.SAND || t === T.SHORE) {
      if (Math.random() < 0.5) {
        addItem('모래', '🏖️', 1 + rnd(2), {});
        toast('모래를 모았어요 — 점화로 유리, 물 타입 집에서 소금을 만들 수 있어요');
      } else if (Math.random() < 0.35) {
        addItem('점토', '🧱', 1 + rnd(2), {});
        toast('점토를 모았어요 — 점화로 벽돌, 물 타입 집에서 진흙을 만들 수 있어요');
      } else {
        addItem('조개껍질', '🐚', 1, { cat: '일반' });
        toast('조개껍질을 주웠어요');
      }
    } else {
      addItem('풀', '🌿', 1 + rnd(2), { cat: '일반' });
      const bi = nearList(PROP_BUSHES, 'p', 2.2);
      if (bi) propHide('p', bi.i);
      toast('풀을 모았어요');
    }
    PS.stats.gathered++; saveState();
  }
  function seasonalPlants() {
    const m = gameMonth();
    const bio = hereBiome();
    let list = CAT.plants.filter(function (p) { return p.months[m - 1]; });
    /* 바깥섬 — 섬마다 피는 식물 갈래가 다르다 */
    if (bio && bio.plant && bio.plant.length) {
      const sub = list.filter(function (p) { return bio.plant.indexOf(p.group) >= 0; });
      if (sub.length) list = sub;
    }
    return list;
  }

  /* ══════════ 난이도 ══════════ */
  const DIFF = {
    easy: { name: '쉬움', bugSpeed: 0.55, bugLife: 32, bugSpawn: 0.9, bugCatch: 0.88, fishSpeed: 0.45, fishLife: 36, fishSpawn: 0.95, fishCatch: 0.9, sting: 0.08 },
    normal: { name: '보통', bugSpeed: 1.15, bugLife: 20, bugSpawn: 0.58, bugCatch: 0.64, fishSpeed: 0.95, fishLife: 24, fishSpawn: 0.62, fishCatch: 0.62, sting: 0.16 },
    hard: { name: '도전', bugSpeed: 2.0, bugLife: 13, bugSpawn: 0.34, bugCatch: 0.40, fishSpeed: 1.6, fishLife: 15, fishSpawn: 0.38, fishCatch: 0.38, sting: 0.30 }
  };
  function diffCfg() { return DIFF[(PS.settings && PS.settings.difficulty) || 'normal'] || DIFF.normal; }

  function bugSoundKind(name) {
    if (/매미/.test(name)) return 'cicada';
    if (/귀뚜라미|방울벌레|여치|베짱이/.test(name)) return 'cricket';
    if (/벌|말벌|꿀벌|호박벌/.test(name)) return 'bee';
    if (/나비|나방/.test(name)) return 'butterfly';
    if (/잠자리/.test(name)) return 'dragonfly';
    if (/딱정벌레|사슴벌레|장수풍뎅이|풍뎅이/.test(name)) return 'beetle';
    if (/전갈/.test(name)) return 'scorpion';
    return 'cricket';
  }
  /* ══════════ 작은 생물 3D — 곤충 · 물고기 · 해양생물 ══════════
     종류(무리)마다 알아보기 쉬운 실루엣을 만든다: 나비 날개, 잠자리 긴 날개, 사슴벌레 집게뿔,
     물고기 지느러미, 게 집게발, 불가사리 다섯 팔, 해파리 촉수… 색은 무리·개체마다 다르게. */
  const BUG_PAL = {
    '나비': [0xE8703A, 0xF2C43C, 0x8FD8F0, 0xE85A8A, 0xF2F2F8, 0xC85AC8],
    '매미': [0x6A7A4A, 0x4A5A3A, 0x8A9A5A, 0x5A6A3A],
    '반딧불': [0x3A3A44, 0x2B2B33, 0x4A4A56],
    '사슴벌레': [0x4A2E1A, 0x6E4A2A, 0x3A2212],
    '풍뎅이': [0x2E5A3A, 0x1E3A2A, 0x4A7A3A, 0x6A4A1A],
    '잠자리': [0x3A8AC8, 0xE4573D, 0x6AC8E8, 0xE8C84A, 0x8A6AC8],
    '메뚜기': [0x6AA84A, 0x8AC85A, 0x4A8A3A, 0xA8C84A],
    '귀뚜라미': [0x5A4A2A, 0x7A6A3A, 0x4A3A1A],
    '무당벌레': [0xE4573D, 0xD83A2A, 0xF26A3A],
    '사마귀': [0x8AC85A, 0x6AA84A, 0x9AD86E],
    '벌': [0xF2C43C, 0xE8B02A],
    '개미': [0x3A2A22, 0x5A3A2A, 0x2B1E16],
    '거미': [0x3A2A2A, 0x5A3A3A, 0x2B1E1E],
    '전갈': [0x8A5A3A, 0x6E4228, 0xA8764A],
    '지네': [0xC86A3A, 0xE8823A, 0xA85A2A],
    '달팽이': [0xC8A06A, 0xE8C89A, 0xB8905A],
    '수서곤충': [0x4A6A8A, 0x6A8AA8, 0x3A5A7A],
    '파리': [0x2B2B33, 0x3A3A4A, 0x4A4A5A],
    '하루살이': [0xE8E0C8, 0xF2EDE0, 0xD8D0B8]
  };
  const SEA_PAL = {
    '물고기': [0x5AA8D8, 0xE8A03E, 0xC85A7A, 0x6AC8B8, 0xE8D45A, 0x8A6AC8, 0x88C8F0],
    '연체동물': [0xC87A9A, 0xB85A7A, 0xD8A0B8, 0x9A6AC8],
    '조개': [0xF2D8C0, 0xF2B8C8, 0xE8E0C8, 0xE8C8A8],
    '갑각류': [0xE8703A, 0xD85A3A, 0xE8A05A, 0xC84A2A],
    '극피동물': [0xE8703A, 0xC85A8A, 0xF2A05A, 0xE8B03A],
    '자포동물': [0xF2C8E8, 0xC8E8F2, 0xE8C8F2, 0xD8F0E8],
    '해조류': [0x6AB85A, 0x4A9A5A, 0x8AC86A, 0x3A8A5A],
    '해양파충류': [0x5A9A6A, 0x4A7A5A],
    '해양조류': [0xF2F2F8, 0x2B2B33, 0xD8D8E0],
    '해양포유류': [0x7A9AB8, 0x5A7A98, 0x9AB0C8]
  };
  function cMat(c) { return E3D.toon(c); }
  function cSph(r, c, seg) { return new THREE.Mesh(new THREE.SphereGeometry(r, seg || 10, Math.max(6, (seg || 10) - 2)), cMat(c)); }
  function cBox(w, h, d, c) { return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cMat(c)); }
  function cCyl(rt, rb, h, c, seg) { return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 8), cMat(c)); }
  function cCone(r, h, c, seg) { return new THREE.Mesh(new THREE.ConeGeometry(r, h, seg || 8), cMat(c)); }
  function cWing(w, h, c, op) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 14),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op || 0.5, side: THREE.DoubleSide, depthWrite: false }));
    m.scale.set(w, h, 1); m.rotation.x = -Math.PI / 2; return m;
  }
  function cLeg(len, c, thick) {
    return new THREE.Mesh(new THREE.CylinderGeometry(thick || 0.012, thick || 0.012, len, 5), cMat(c));
  }
  function critPal(pal, h) { return pal[h % pal.length]; }

  function bugMesh(sp) {
    const g = new THREE.Group();
    const k = sp.group || '기타';
    const h = hashStr((sp.id || '') + '|' + k);
    const pal = BUG_PAL[k] || [0x8FC85A, 0x6AA84A, 0xA8D87A];
    const main = critPal(pal, h), dark = critPal(pal, (h >>> 3) + 1), acc = critPal(pal, (h >>> 7) + 2);
    const wings = [];
    if (k === '나비') {
      const body = cCyl(0.028, 0.04, 0.28, dark); body.rotation.x = Math.PI / 2; body.position.set(0, 0.1, 0); g.add(body);
      const head = cSph(0.055, dark); head.position.set(0, 0.1, 0.16); g.add(head);
      [-1, 1].forEach(function (s) {
        const w1 = cWing(0.2, 0.15, main, 0.8); w1.position.set(s * 0.15, 0.12, 0.04); w1.rotation.z = s * 0.3; g.add(w1);
        const w2 = cWing(0.13, 0.11, acc, 0.75); w2.position.set(s * 0.12, 0.11, -0.11); w2.rotation.z = -s * 0.22; g.add(w2);
        const dot = cSph(0.028, dark); dot.scale.set(1, 0.35, 1); dot.position.set(s * 0.2, 0.13, 0.05); g.add(dot);
        const an = cLeg(0.15, dark, 0.007); an.position.set(s * 0.03, 0.19, 0.22); an.rotation.set(-0.7, 0, s * 0.25); g.add(an);
        an.userData.ant = 1;
      });
      wings.push(g.children[2], g.children[3], g.children[6], g.children[7]);
    } else if (k === '잠자리') {
      const abd = cCyl(0.022, 0.034, 0.42, main, 6); abd.rotation.x = Math.PI / 2; abd.position.set(0, 0.1, -0.12); g.add(abd);
      for (let i = 0; i < 3; i++) { const ring = cCyl(0.036, 0.036, 0.02, dark, 6); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.1, -0.02 - i * 0.13); g.add(ring); }
      const thorax = cSph(0.075, dark); thorax.scale.set(1, 0.85, 1.1); thorax.position.set(0, 0.11, 0.1); g.add(thorax);
      const head = cSph(0.07, dark); head.scale.set(1.15, 0.9, 0.9); head.position.set(0, 0.12, 0.21); g.add(head);
      [-1, 1].forEach(function (s) {
        const e = cSph(0.032, 0x2B3A4A); e.scale.set(1, 0.9, 0.8); e.position.set(s * 0.045, 0.14, 0.25); g.add(e);
        [[0.05, 0.06], [-0.02, 0.02]].forEach(function (o, i) {
          const w = cWing(0.23 - i * 0.03, 0.055, i ? acc : main, 0.55);
          w.position.set(s * 0.17, 0.13, 0.09 + o[0]); w.rotation.z = s * (0.35 - i * 0.15); g.add(w); wings.push(w);
        });
      });
    } else if (k === '사슴벌레' || k === '풍뎅이') {
      const shell = cSph(0.13, main, 12); shell.scale.set(1, 0.72, 1.35); shell.position.set(0, 0.09, -0.02); g.add(shell);
      const shine = cSph(0.055, acc, 8); shine.scale.set(1, 0.25, 1.5); shine.position.set(-0.05, 0.16, 0.0); g.add(shine);
      const head = cSph(0.075, dark); head.scale.set(1, 0.85, 0.9); head.position.set(0, 0.09, 0.15); g.add(head);
      if (k === '사슴벌레') {
        [-1, 1].forEach(function (s) {
          const horn = cCyl(0.012, 0.03, 0.16, dark, 6); horn.position.set(s * 0.03, 0.14, 0.22); horn.rotation.set(1.25, 0, s * 0.25); g.add(horn);
          const tip = cCone(0.016, 0.05, dark, 6); tip.position.set(s * 0.05, 0.19, 0.29); tip.rotation.x = 1.9; g.add(tip);
        });
      } else {
        const horn = cCone(0.03, 0.13, dark, 7); horn.position.set(0, 0.17, 0.2); horn.rotation.x = 1.5; g.add(horn);
      }
      for (let i = 0; i < 3; i++) [-1, 1].forEach(function (s) {
        const leg = cLeg(0.13, dark); leg.position.set(s * 0.1, 0.05, 0.07 - i * 0.08); leg.rotation.z = s * 0.9; leg.rotation.x = 0.2; g.add(leg);
      });
    } else if (k === '벌') {
      const abd = cSph(0.1, main, 10); abd.scale.set(1, 0.9, 1.3); abd.position.set(0, 0.1, -0.06); g.add(abd);
      [-0.02, -0.1].forEach(function (z) {
        const band = cCyl(0.085, 0.09, 0.03, dark, 10); band.scale.z = 1; band.position.set(0, 0.1, z); g.add(band);
      });
      const sting = cCone(0.025, 0.08, dark, 6); sting.position.set(0, 0.1, -0.19); sting.rotation.x = -Math.PI / 2; g.add(sting);
      const head = cSph(0.07, dark); head.position.set(0, 0.11, 0.12); g.add(head);
      [-1, 1].forEach(function (s) {
        const e = cSph(0.028, 0x2B2B33); e.position.set(s * 0.036, 0.13, 0.17); g.add(e);
        const w = cWing(0.11, 0.075, 0xF8F8FF, 0.55); w.position.set(s * 0.09, 0.17, 0.02); w.rotation.z = s * 0.3; g.add(w); wings.push(w);
      });
    } else if (k === '메뚜기' || k === '귀뚜라미' || k === '사마귀') {
      const body = cSph(0.075, main, 10); body.scale.set(0.9, 0.85, k === '사마귀' ? 2.0 : 1.5); body.position.set(0, 0.1, 0); g.add(body);
      const head = cSph(0.065, dark); head.position.set(0, 0.12, k === '사마귀' ? 0.2 : 0.14); g.add(head);
      [-1, 1].forEach(function (s) {
        const an = cLeg(0.2, dark, 0.007); an.position.set(s * 0.02, 0.18, 0.2); an.rotation.set(-0.9, 0, s * 0.35); g.add(an);
        const hind = cLeg(0.2, dark, 0.014); hind.position.set(s * 0.08, 0.1, -0.06); hind.rotation.set(0.5, 0, s * 1.15); g.add(hind);
        if (k === '사마귀') {
          const arm = cLeg(0.16, dark, 0.012); arm.position.set(s * 0.07, 0.14, 0.2); arm.rotation.set(1.0, 0, s * 0.5); g.add(arm);
        }
      });
    } else if (k === '무당벌레') {
      const shell = cSph(0.11, main, 12); shell.scale.set(1.1, 0.65, 1.2); shell.position.set(0, 0.1, 0); g.add(shell);
      const head = cSph(0.055, dark); head.scale.set(1, 0.7, 0.9); head.position.set(0, 0.1, 0.13); g.add(head);
      const spots = [[-0.06, 0.14, 0.05], [0.07, 0.14, 0.04], [-0.05, 0.13, -0.06], [0.06, 0.13, -0.07], [0, 0.15, -0.01]];
      spots.forEach(function (p) { const d = cSph(0.026, 0x2B2B33, 8); d.scale.set(1, 0.4, 1); d.position.set(p[0], p[1], p[2]); g.add(d); });
      [-1, 1].forEach(function (s) { const w = cWing(0.1, 0.08, 0xF8F8FF, 0.4); w.position.set(s * 0.1, 0.14, -0.02); w.rotation.z = s * 0.5; g.add(w); wings.push(w); });
    } else if (k === '반딧불') {
      const body = cSph(0.06, dark, 10); body.scale.set(0.9, 0.85, 1.4); body.position.set(0, 0.1, 0); g.add(body);
      const glow = cSph(0.05, 0xFFF08A, 10); glow.scale.set(1, 1, 1.1); glow.position.set(0, 0.09, -0.11);
      glow.material = new THREE.MeshBasicMaterial({ color: 0xFFF29A }); g.add(glow);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFF6C0, transparent: true, opacity: 0.28 }));
      halo.position.set(0, 0.09, -0.11); g.add(halo);
      const head = cSph(0.045, dark); head.position.set(0, 0.1, 0.06); g.add(head);
      [-1, 1].forEach(function (s) { const w = cWing(0.09, 0.06, 0xF8F8FF, 0.45); w.position.set(s * 0.07, 0.14, 0.0); w.rotation.z = s * 0.4; g.add(w); wings.push(w); });
      g.userData.glow = glow;
    } else if (k === '거미' || k === '전갈') {
      const abd = cSph(0.09, main, 10); abd.scale.set(1, 0.85, 1.1); abd.position.set(0, 0.1, -0.06); g.add(abd);
      const head = cSph(0.055, dark); head.position.set(0, 0.1, 0.08); g.add(head);
      [-1, 1].forEach(function (s) {
        [0.05, 0.0, -0.05, -0.1].forEach(function (z, i) {
          const leg = cLeg(0.19, dark, 0.011); leg.position.set(s * 0.1, 0.06, z); leg.rotation.z = s * (1.0 - i * 0.1); leg.rotation.x = 0.2 * (i - 1.5); g.add(leg);
        });
      });
      [-1, 1].forEach(function (s) { const e = cSph(0.018, 0xE84A4A); e.position.set(s * 0.025, 0.12, 0.12); g.add(e); });
      if (k === '전갈') {
        const tail = cCyl(0.022, 0.03, 0.18, dark, 6); tail.position.set(0, 0.12, -0.14); tail.rotation.x = -0.9; g.add(tail);
        const sting = cCone(0.03, 0.07, 0xF2D24A, 6); sting.position.set(0, 0.2, -0.05); sting.rotation.x = 0.7; g.add(sting);
        [-1, 1].forEach(function (s) { const cl = cSph(0.035, dark, 8); cl.scale.set(0.8, 0.7, 1.4); cl.position.set(s * 0.09, 0.08, 0.14); g.add(cl); });
      }
    } else if (k === '지네') {
      const body = cSph(0.055, main, 8); body.scale.set(0.85, 0.7, 2.2); body.position.set(0, 0.07, -0.02); g.add(body);
      for (let i = 0; i < 8; i++) {
        [-1, 1].forEach(function (s) { const leg = cLeg(0.09, dark, 0.008); leg.position.set(s * 0.05, 0.05, 0.14 - i * 0.04); leg.rotation.z = s * 1.1; g.add(leg); });
      }
      const head = cSph(0.05, dark); head.position.set(0, 0.08, 0.14); g.add(head);
      [-1, 1].forEach(function (s) { const an = cLeg(0.1, dark, 0.006); an.position.set(s * 0.02, 0.12, 0.18); an.rotation.set(-0.8, 0, s * 0.4); g.add(an); });
    } else if (k === '달팽이') {
      const foot = cSph(0.09, 0xE8DCC0, 10); foot.scale.set(0.7, 0.35, 1.5); foot.position.set(0, 0.05, 0.02); g.add(foot);
      const shell = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.035, 8, 14), cMat(main));
      shell.position.set(0, 0.12, -0.03); shell.rotation.x = Math.PI / 2; g.add(shell);
      const spiral = cSph(0.035, dark, 8); spiral.position.set(0, 0.13, -0.03); g.add(spiral);
      [-1, 1].forEach(function (s) { const an = cLeg(0.1, dark, 0.007); an.position.set(s * 0.02, 0.13, 0.16); an.rotation.set(-0.8, 0, s * 0.3); g.add(an); });
    } else if (k === '개미') {
      const abd = cSph(0.055, main, 8); abd.scale.set(1, 0.9, 1.2); abd.position.set(0, 0.09, -0.09); g.add(abd);
      const thorax = cSph(0.038, dark, 8); thorax.position.set(0, 0.09, -0.01); g.add(thorax);
      const head = cSph(0.048, main, 8); head.position.set(0, 0.09, 0.07); g.add(head);
      [-1, 1].forEach(function (s) {
        [0.03, -0.01, -0.05].forEach(function (z) { const leg = cLeg(0.11, dark, 0.008); leg.position.set(s * 0.04, 0.06, z); leg.rotation.z = s * 1.0; g.add(leg); });
        const an = cLeg(0.09, dark, 0.006); an.position.set(s * 0.02, 0.14, 0.11); an.rotation.set(-0.9, 0, s * 0.4); g.add(an);
      });
    } else if (k === '매미') {
      const body = cSph(0.08, main, 10); body.scale.set(1, 0.8, 1.25); body.position.set(0, 0.09, 0); g.add(body);
      const head = cSph(0.06, dark); head.scale.set(1.2, 0.9, 0.8); head.position.set(0, 0.1, 0.13); g.add(head);
      [-1, 1].forEach(function (s) {
        const w = cWing(0.2, 0.1, 0xEAF8FF, 0.5); w.position.set(s * 0.14, 0.14, -0.03); w.rotation.z = s * 0.12; g.add(w); wings.push(w);
        const e = cSph(0.025, 0x2B2B33); e.position.set(s * 0.05, 0.12, 0.16); g.add(e);
      });
    } else if (k === '파리') {
      const body = cSph(0.075, main, 10); body.scale.set(1, 0.9, 1.1); body.position.set(0, 0.1, 0); g.add(body);
      const head = cSph(0.055, dark); head.position.set(0, 0.1, 0.1); g.add(head);
      [-1, 1].forEach(function (s) {
        const e = cSph(0.035, 0xC83A3A); e.position.set(s * 0.035, 0.12, 0.12); g.add(e);
        const w = cWing(0.11, 0.07, 0xEAF8FF, 0.45); w.position.set(s * 0.1, 0.14, 0.0); w.rotation.z = s * 0.4; g.add(w); wings.push(w);
      });
    } else {
      const body = cSph(0.1, main, 10); body.scale.set(0.9, 0.8, 1.35); body.position.set(0, 0.1, 0); g.add(body);
      const head = cSph(0.055, dark); head.position.set(0, 0.12, 0.14); g.add(head);
      [-1, 1].forEach(function (s) {
        const w = cWing(0.12, 0.075, 0xF8F8FF, 0.45); w.position.set(s * 0.09, 0.16, 0.0); w.rotation.z = s * 0.35; g.add(w); wings.push(w);
      });
    }
    if (wings.length) g.userData.wings = wings;
    g.userData.flap = 1;
    g.scale.setScalar(0.9 + ((h >>> 6) % 4) * 0.08);
    return g;
  }

  function seaMesh(sp) {
    const g = new THREE.Group();
    const k = sp.group || '물고기';
    const nm = String(sp.name || '');
    const h = hashStr((sp.id || '') + '|' + k);
    const pal = SEA_PAL[k] || [0x5AA8D8, 0x3A88B8, 0x7AC8E8];
    let main = critPal(pal, h), dark = critPal(pal, (h >>> 3) + 1), acc = critPal(pal, (h >>> 7) + 2);
    if ((sp.rarity || 1) >= 4) acc = 0xF2D24A;         // 희귀종은 금빛 포인트
    const fins = [];
    if (k === '물고기') {
      if (/상어/.test(nm)) {
        const body = cSph(0.15, 0x8AA0B0, 12); body.scale.set(0.85, 0.85, 2.1); body.position.set(0, 0, 0); g.add(body);
        const belly = cSph(0.12, 0xE8EEF2, 10); belly.scale.set(0.8, 0.55, 1.7); belly.position.set(0, -0.05, 0); g.add(belly);
        const dor = cCone(0.09, 0.16, 0x8AA0B0, 5); dor.position.set(0, 0.17, -0.02); dor.rotation.x = -0.25; g.add(dor);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 4), cMat(0x8AA0B0));
        tail.position.set(0, 0.0, -0.3); tail.rotation.x = Math.PI / 2; tail.scale.set(1, 1, 0.35); g.add(tail); fins.push(tail);
        const eye = cSph(0.022, 0x2B2B33); eye.position.set(0.09, 0.05, 0.22); g.add(eye);
      } else if (/가오리|홍어/.test(nm)) {
        const body = cSph(0.16, main, 12); body.scale.set(1.6, 0.22, 1.3); body.position.set(0, 0.02, 0); g.add(body);
        const tail = cCyl(0.012, 0.02, 0.42, dark, 5); tail.position.set(0, 0.02, -0.26); tail.rotation.x = Math.PI / 2; g.add(tail); fins.push(tail);
        [-1, 1].forEach(function (s) { const e = cSph(0.022, 0x2B2B33); e.position.set(s * 0.06, 0.09, 0.12); g.add(e); });
      } else if (/장어|뱀장어|아귀/.test(nm)) {
        const body = cSph(0.08, main, 10); body.scale.set(0.7, 0.7, 2.6); body.position.set(0, 0, 0); g.add(body);
        const head = cSph(0.075, dark, 10); head.position.set(0, 0.02, 0.24); g.add(head);
        [-1, 1].forEach(function (s) { const e = cSph(0.02, 0x2B2B33); e.position.set(s * 0.04, 0.06, 0.28); g.add(e); });
        const fin = cCyl(0.008, 0.008, 0.5, acc, 4); fin.rotation.x = Math.PI / 2; fin.position.set(0, 0.06, -0.1); g.add(fin);
      } else if (/복어/.test(nm)) {
        const body = cSph(0.14, main, 12); g.add(body);
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * Math.PI * 2, sp2 = cCone(0.022, 0.06, dark, 4);
          sp2.position.set(Math.cos(a) * 0.13, Math.sin(a * 2) * 0.1, Math.sin(a) * 0.13);
          sp2.lookAt(new THREE.Vector3(Math.cos(a) * 0.4, Math.sin(a * 2) * 0.3, Math.sin(a) * 0.4)); g.add(sp2);
        }
        const tail = cCone(0.07, 0.1, acc, 5); tail.position.set(0, 0, -0.16); tail.rotation.x = -Math.PI / 2; g.add(tail); fins.push(tail);
        [-1, 1].forEach(function (s) { const e = cSph(0.03, 0xF8F8FF); e.position.set(s * 0.06, 0.05, 0.11); g.add(e); });
      } else if (/해마/.test(nm)) {
        const body = cCyl(0.03, 0.09, 0.24, main, 8); body.position.set(0, 0.04, 0); g.add(body);
        const head = cSph(0.06, main, 10); head.scale.set(0.8, 0.9, 1.4); head.position.set(0, 0.18, 0.04); g.add(head);
        const snout = cCyl(0.015, 0.02, 0.1, dark, 6); snout.position.set(0, 0.17, 0.14); snout.rotation.x = Math.PI / 2; g.add(snout);
        const tail = cCyl(0.02, 0.01, 0.12, dark, 6); tail.position.set(0, -0.1, -0.02); tail.rotation.z = 0.6; g.add(tail);
        const fin = cWing(0.06, 0.05, acc, 0.7); fin.position.set(0, 0.06, -0.06); fin.rotation.x = 0; fin.rotation.z = Math.PI / 2; g.add(fin); fins.push(fin);
        const e = cSph(0.015, 0x2B2B33); e.position.set(0.04, 0.2, 0.06); g.add(e);
      } else if (/참치|황새치|청새치|고래|돌고래/.test(nm)) {
        const body = cSph(0.16, main, 12); body.scale.set(0.8, 0.9, 2.6); g.add(body);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 4), cMat(dark));
        tail.position.set(0, 0.02, -0.42); tail.rotation.x = Math.PI / 2; tail.scale.set(1, 1, 0.3); g.add(tail); fins.push(tail);
        const dor = cCone(0.07, 0.14, acc, 4); dor.position.set(0, 0.17, -0.05); dor.rotation.x = -0.3; g.add(dor);
        [-1, 1].forEach(function (s) { const e = cSph(0.025, 0x2B2B33); e.position.set(s * 0.1, 0.06, 0.26); g.add(e); });
      } else {
        const body = cSph(0.11, main, 12); body.scale.set(0.62, 0.95, 1.7); g.add(body);
        const belly = cSph(0.09, mixC2(main, 0xFFFFFF, 0.55), 10); belly.scale.set(0.5, 0.7, 1.4); belly.position.set(0, -0.035, 0.01); g.add(belly);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.16, 3), cMat(acc));
        tail.position.set(0, 0.01, -0.22); tail.rotation.x = Math.PI / 2; tail.scale.set(1, 1, 0.32); g.add(tail); fins.push(tail);
        const dor = cCone(0.055, 0.1, acc, 4); dor.position.set(0, 0.12, 0.0); dor.rotation.x = -0.35; g.add(dor);
        [-1, 1].forEach(function (s) {
          const pect = cCone(0.04, 0.09, acc, 4); pect.position.set(s * 0.07, -0.02, 0.08); pect.rotation.set(0, 0, s * 1.5); g.add(pect);
          const e = cSph(0.028, 0xF8F8FF); e.position.set(s * 0.05, 0.045, 0.12); g.add(e);
          const pu = cSph(0.016, 0x2B2B33); pu.position.set(s * 0.055, 0.045, 0.14); g.add(pu);
        });
      }
    } else if (k === '갑각류') {
      if (/새우|보리새우|젓새우/.test(nm)) {
        const body = cSph(0.09, main, 10); body.scale.set(0.75, 0.75, 1.5); body.position.set(0, 0.02, -0.02); g.add(body);
        for (let i = 0; i < 4; i++) { const seg = cSph(0.055 - i * 0.008, main, 8); seg.scale.set(0.9, 0.9, 1); seg.position.set(0, 0.03 + i * 0.006, -0.14 - i * 0.05); g.add(seg); }
        const tailf = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.1, 4), cMat(acc)); tailf.position.set(0, 0.05, -0.36); tailf.rotation.x = Math.PI / 2; tailf.scale.set(1, 1, 0.3); g.add(tailf); fins.push(tailf);
        const head = cSph(0.06, main, 8); head.position.set(0, 0.03, 0.11); g.add(head);
        [-1, 1].forEach(function (s) {
          const an = cLeg(0.26, dark, 0.007); an.position.set(s * 0.03, 0.09, 0.14); an.rotation.set(-1.0, 0, s * 0.5); g.add(an);
          const e = cSph(0.018, 0x2B2B33); e.position.set(s * 0.03, 0.07, 0.14); g.add(e);
          const leg = cLeg(0.1, dark, 0.008); leg.position.set(s * 0.06, 0.0, 0.02); leg.rotation.z = s * 1.0; g.add(leg);
        });
      } else {
        const body = cSph(0.11, main, 12); body.scale.set(1.35, 0.55, 1.0); g.add(body);
        const shellT = cSph(0.09, dark, 10); shellT.scale.set(1.3, 0.4, 0.95); shellT.position.set(0, 0.05, 0); g.add(shellT);
        [-1, 1].forEach(function (s) {
          const claw = cSph(0.055, main, 8); claw.scale.set(0.9, 0.7, 1.5); claw.position.set(s * 0.17, 0.02, 0.09); g.add(claw);
          const pincer = cCone(0.03, 0.07, dark, 5); pincer.position.set(s * 0.19, 0.03, 0.18); pincer.rotation.x = 1.3; g.add(pincer);
          const arm = cLeg(0.09, dark, 0.014); arm.position.set(s * 0.13, 0.02, 0.05); arm.rotation.z = s * 1.2; g.add(arm);
          for (let i = 0; i < 3; i++) { const leg = cLeg(0.11, dark, 0.01); leg.position.set(s * 0.1, -0.01, -0.02 - i * 0.05); leg.rotation.z = s * 1.1; leg.rotation.x = 0.3 - i * 0.3; g.add(leg); }
          const stalk = cCyl(0.012, 0.012, 0.06, dark, 5); stalk.position.set(s * 0.04, 0.1, 0.07); g.add(stalk);
          const e = cSph(0.022, 0x2B2B33); e.position.set(s * 0.04, 0.14, 0.07); g.add(e);
        });
      }
    } else if (k === '조개') {
      if (/소라|고둥|전복|달팽이/.test(nm)) {
        const shell = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.2, 9), cMat(main));
        shell.rotation.x = -0.5; shell.position.set(0, 0.06, 0); g.add(shell);
        const sp2 = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.03, 6, 12), cMat(dark)); sp2.rotation.x = Math.PI / 2; sp2.position.set(0, 0.02, 0.02); g.add(sp2);
        const foot = cSph(0.07, 0xE8DCC8, 8); foot.scale.set(1.1, 0.35, 1.4); foot.position.set(0, 0.0, 0.02); g.add(foot);
      } else if (/가리비|키조개/.test(nm)) {
        for (let i = 0; i < 6; i++) {
          const rib = cBox(0.02, 0.02, 0.2, i % 2 ? main : acc); rib.position.set(-0.08 + i * 0.032, 0.04, 0.0); rib.rotation.x = 0.15; g.add(rib);
        }
        const hinge = cSph(0.04, dark, 8); hinge.scale.set(1, 0.7, 0.7); hinge.position.set(0, 0.03, -0.11); g.add(hinge);
      } else {
        [-1, 1].forEach(function (s) {
          const half = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), cMat(s > 0 ? main : acc));
          half.scale.set(1, 0.55, 0.85); half.position.set(0, 0.02, 0); half.rotation.z = s * 0.15; g.add(half);
        });
        for (let i = 0; i < 4; i++) { const line = cBox(0.012, 0.01, 0.2, dark); line.position.set(-0.06 + i * 0.04, 0.06, 0); line.rotation.x = 0.1; g.add(line); }
      }
    } else if (k === '연체동물') {
      if (/오징어|한치|갑오징어/.test(nm)) {
        const body = cCone(0.08, 0.26, main, 10); body.position.set(0, 0.06, -0.02); body.rotation.x = Math.PI / 2; g.add(body);
        const head = cSph(0.07, main, 10); head.position.set(0, 0.05, 0.13); g.add(head);
        [-1, 1].forEach(function (s) { const e = cSph(0.025, 0xF8F8F8); e.position.set(s * 0.04, 0.06, 0.17); g.add(e); });
        for (let i = 0; i < 5; i++) {
          const t = cCyl(0.008, 0.012, 0.2, acc, 4); t.position.set(-0.05 + i * 0.025, 0.04, 0.26); t.rotation.x = Math.PI / 2 + 0.2; g.add(t);
        }
      } else {
        const head = cSph(0.11, main, 12); head.scale.set(1, 1.05, 0.95); head.position.set(0, 0.08, 0); g.add(head);
        [-1, 1].forEach(function (s) { const e = cSph(0.025, 0x2B2B33); e.position.set(s * 0.05, 0.1, 0.09); g.add(e); });
        for (let i = 0; i < 7; i++) {
          const a = -0.6 + i / 6 * 1.2;
          const t = cCyl(0.008, 0.016, 0.22, acc, 4);
          t.position.set(Math.sin(a) * 0.09, 0.0, -0.02); t.rotation.z = Math.sin(a) * 0.4; t.rotation.x = -0.15; g.add(t);
        }
      }
    } else if (k === '극피동물') {
      if (/성게/.test(nm)) {
        const body = cSph(0.11, 0x6A3A6A, 10); g.add(body);
        for (let i = 0; i < 14; i++) {
          const a = i / 14 * Math.PI * 2, b = (i % 3 - 1) * 0.5;
          const sp2 = cCone(0.012, 0.16, dark, 4);
          sp2.position.set(Math.cos(a) * 0.11, Math.sin(b) * 0.06, Math.sin(a) * 0.11);
          sp2.lookAt(new THREE.Vector3(Math.cos(a) * 0.4, Math.sin(b) * 0.25, Math.sin(a) * 0.4)); g.add(sp2);
        }
      } else {
        for (let i = 0; i < 5; i++) {
          const a = i / 5 * Math.PI * 2;
          const arm = cCone(0.045, 0.24, main, 5);
          arm.position.set(Math.cos(a) * 0.1, 0.02, Math.sin(a) * 0.1);
          arm.rotation.set(Math.PI / 2, 0, 0); arm.rotation.y = -a; g.add(arm);
        }
        const core = cSph(0.06, acc, 10); core.scale.set(1, 0.55, 1); core.position.y = 0.03; g.add(core);
      }
    } else if (k === '자포동물') {
      if (/해파리/.test(nm)) {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), cMat(main));
        dome.scale.set(1, 0.8, 1); dome.position.y = 0.06;
        dome.material = new THREE.MeshToonMaterial({ color: main, transparent: true, opacity: 0.8 });
        g.add(dome);
        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: acc, transparent: true, opacity: 0.55 }));
        glow.position.y = 0.06; g.add(glow);
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * Math.PI * 2;
          const t = cCyl(0.008, 0.008, 0.2, acc, 4);
          t.position.set(Math.cos(a) * 0.08, -0.06, Math.sin(a) * 0.08); t.rotation.z = Math.cos(a) * 0.2; g.add(t);
        }
      } else {
        for (let i = 0; i < 7; i++) {
          const a = i / 7 * Math.PI * 2;
          const t = cCone(0.03, 0.16, i % 2 ? main : acc, 6);
          t.position.set(Math.cos(a) * 0.06, 0.07, Math.sin(a) * 0.06); t.rotation.z = Math.cos(a) * 0.3; t.rotation.x = Math.sin(a) * 0.3; g.add(t);
        }
        const base = cSph(0.06, dark, 8); base.scale.set(1, 0.6, 1); base.position.y = 0.02; g.add(base);
      }
    } else if (k === '해조류') {
      for (let i = 0; i < 4; i++) {
        const bl = cBox(0.05, 0.26 + i * 0.04, 0.012, i % 2 ? main : acc);
        bl.position.set(-0.06 + i * 0.04, 0.13 + i * 0.02, 0); bl.rotation.z = (i - 1.5) * 0.18; g.add(bl);
      }
    } else if (k === '해양파충류') {
      const body = cSph(0.14, main, 12); body.scale.set(1.15, 0.6, 1.3); g.add(body);
      const shell = cSph(0.13, dark, 12); shell.scale.set(1.15, 0.55, 1.25); shell.position.y = 0.03; g.add(shell);
      for (let i = 0; i < 5; i++) { const seg = cBox(0.06, 0.02, 0.06, acc); seg.position.set(0, 0.05, -0.02 + i * 0.0); g.add(seg); }
      const head = cSph(0.06, main, 10); head.position.set(0, 0.02, 0.16); g.add(head);
      [-1, 1].forEach(function (s) {
        const fl = cCone(0.05, 0.14, main, 4); fl.position.set(s * 0.15, 0.0, 0.08); fl.rotation.set(0, 0, s * 1.4); g.add(fl); fins.push(fl);
        const e = cSph(0.018, 0x2B2B33); e.position.set(s * 0.03, 0.05, 0.2); g.add(e);
      });
    } else if (k === '해양조류') {
      const body = cSph(0.1, main, 10); body.scale.set(0.9, 0.9, 1.3); g.add(body);
      const head = cSph(0.06, main, 10); head.position.set(0, 0.09, 0.13); g.add(head);
      const beak = cCone(0.025, 0.08, 0xE8A03E, 5); beak.position.set(0, 0.08, 0.2); beak.rotation.x = Math.PI / 2; g.add(beak);
      [-1, 1].forEach(function (s) {
        const w = cWing(0.16, 0.09, acc, 0.85); w.position.set(s * 0.13, 0.04, 0.0); w.rotation.z = s * 0.5; g.add(w); fins.push(w);
        const e = cSph(0.015, 0x2B2B33); e.position.set(s * 0.03, 0.11, 0.17); g.add(e);
      });
    } else {
      /* 해양포유류 · 기타: 매끈한 몸통과 꼬리지느러미 */
      const body = cSph(0.15, main, 12); body.scale.set(0.85, 0.85, 2.2); g.add(body);
      const belly = cSph(0.12, mixC2(main, 0xFFFFFF, 0.6), 10); belly.scale.set(0.7, 0.6, 1.9); belly.position.set(0, -0.05, 0.02); g.add(belly);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 4), cMat(dark));
      tail.position.set(0, 0.01, -0.36); tail.rotation.x = Math.PI / 2; tail.scale.set(1, 1, 0.3); g.add(tail); fins.push(tail);
      const dor = cCone(0.06, 0.12, dark, 4); dor.position.set(0, 0.16, 0.0); g.add(dor);
      [-1, 1].forEach(function (s) { const e = cSph(0.022, 0x2B2B33); e.position.set(s * 0.07, 0.05, 0.24); g.add(e); });
    }
    if (fins.length) g.userData.fins = fins;
    g.userData.swim = 1;
    g.scale.setScalar(0.9 + ((h >>> 5) % 5) * 0.07);
    return g;
  }
  /* 색 섞기(작은 생물용) */
  function mixC2(a, b, t) {
    const A = [(a >> 16) & 255, (a >> 8) & 255, a & 255], B = [(b >> 16) & 255, (b >> 8) & 255, b & 255];
    const m = [0, 1, 2].map(function (i) { return Math.round(A[i] + (B[i] - A[i]) * t); });
    return (m[0] << 16) | (m[1] << 8) | m[2];
  }
  /* 옛 호출 호환용 */
  function critterMesh(color, size, wing) {
    const g = new THREE.Group();
    const body = cSph(size, color, 10); body.scale.set(1, 0.8, 1.35); body.position.y = size; g.add(body);
    const head = cSph(size * 0.5, color, 8); head.position.set(0, size * 1.05, size * 1.1); g.add(head);
    if (wing) [-1, 1].forEach(function (s) {
      const w = cWing(size * 1.1, size * 0.8, 0xFFFFFF, 0.45); w.position.set(s * size * 0.9, size * 1.2, 0); g.add(w);
      g.userData.wings = (g.userData.wings || []).concat([w]);
    });
    return g;
  }

  /* ── 곤충: 소리·도망·시간 초과 소멸·난이도 ── */
  let bugs = [];
  function spawnBug() {
    if (!running || !G || G.fallback || P.swimming || INT.open) return;
    if (bugs.length >= 3) return;
    const m = gameMonth();
    const bio = hereBiome();
    let pool = CAT.insects.filter(function (i) { return i.months[m - 1]; });
    /* 바깥섬 — 그 섬에 사는 곤충 무리만 나온다 */
    if (bio && bio.bug && bio.bug.length) {
      const sub = pool.filter(function (i) { return bio.bug.indexOf(i.group) >= 0; });
      if (sub.length) pool = sub;
    }
    if (!pool.length) return;
    let sum = 0; pool.forEach(function (p) { sum += p.p; });
    let r = Math.random() * sum, chosen = pool[0];
    for (let i = 0; i < pool.length; i++) { r -= pool[i].p; if (r <= 0) { chosen = pool[i]; break; } }
    const ang = Math.random() * Math.PI * 2, rad = 3 + Math.random() * 4;
    let x = clamp(P.pos.x + Math.cos(ang) * rad, 1, SIZE - 2), z = clamp(P.pos.z + Math.sin(ang) * rad, 1, SIZE - 2);
    if (W.isWater(x, z)) { x = P.pos.x + 1; z = P.pos.z + 1; }
    const kind = bugSoundKind(chosen.name);
    const obj = bugMesh(chosen);
    obj.position.set(x, W.hAt(x, z) + 0.25, z);
    worldRoot.add(obj);
    const b = { obj: obj, sp: chosen, kind: kind, life: diffCfg().bugLife, t: 0, chirpT: Math.random() * 2, dir: Math.random() * Math.PI * 2, danger: /벌|전갈|타란튤라|말벌/.test(chosen.name), flee: 0 };
    bugs.push(b);
    SND.bug && SND.bug(kind);
  }
  function nearestBug(maxd) {
    let best = null, bd = maxd || 2.4;
    bugs.forEach(function (b) { const d = dist(P.pos.x, P.pos.z, b.obj.position.x, b.obj.position.z); if (d < bd) { bd = d; best = b; } });
    return best;
  }
  function removeBug(b) {
    if (b.obj && b.obj.parent) b.obj.parent.remove(b.obj);
    bugs = bugs.filter(function (x) { return x !== b; });
  }
  function catchBug(maxd) {
    const net = heldTool() === 'net';
    const bug = nearestBug(maxd || (net ? 3.6 : 2.6));
    if (!bug) return false;
    const d = diffCfg();
    /* 잠자리채를 들고 있으면 자동으로 잡힌다 */
    const toolBonus = net ? 1.18 : 0.85;
    let p = net ? 1 : d.bugCatch * toolBonus * (1 - (bug.sp.rarity || 1) * 0.06) * (bug.flee > 0 ? 0.55 : 1);
    if (!useStamina(2)) return false;
    if (Math.random() > p) {
      bug.flee = 2.2; bug.life = Math.min(bug.life, 4);
      toast('아깝다! ' + bug.sp.name + '이(가) 도망갔어요');
      SND.wrong && SND.wrong();
      return false;
    }
    removeBug(bug);
    const sp = bug.sp;
    PS.dex.insects[sp.id] = 1;
    const r = addItem(sp.name, '🐛', 1, { cat: '곤충', key: sp.id, stack1: true });
    if (!r.ok) { dropToGround(sp.name, '🐛', 1, '곤충'); toast('가방이 가득! 땅에 내려놓았어요'); }
    else toast((sp.icon || '🐛') + ' ' + sp.name + '을(를) 잡았어요!');
    SND.win && SND.win();
    addExp(10 + sp.rarity * 4); PS.stats.caught++; saveState(); renderPanel();
    return true;
  }

  /* ── 물고기·해산물: 헤엄쳐 도망 · 시간 초과 소멸 ── */
  let fishes = [];
  function spawnFish() {
    if (!running || !G || G.fallback || INT.open) return;
    if (fishes.length >= 4) return;
    const m = gameMonth();
    const pool = CAT.sea.filter(function (s) { return s.months[m - 1]; });
    if (!pool.length) return;
    let x = 0, z = 0, tries = 0;
    do {
      const ang = Math.random() * Math.PI * 2, rad = 2 + Math.random() * 5;
      x = clamp(P.pos.x + Math.cos(ang) * rad, 1, SIZE - 2); z = clamp(P.pos.z + Math.sin(ang) * rad, 1, SIZE - 2);
    } while (!W.isWater(x, z) && tries++ < 12);
    if (!W.isWater(x, z)) return;
    const sp = pickRarity(pool);
    const obj = seaMesh(sp);
    obj.position.set(x, SEA - 0.18, z);
    worldRoot.add(obj);
    fishes.push({ obj: obj, sp: sp, life: diffCfg().fishLife, t: 0, dir: Math.random() * Math.PI * 2, flee: 0 });
  }
  function nearestFish(maxd) {
    let best = null, bd = maxd || 3.2;
    fishes.forEach(function (f) { const d = dist(P.pos.x, P.pos.z, f.obj.position.x, f.obj.position.z); if (d < bd) { bd = d; best = f; } });
    return best;
  }
  function removeFish(f) {
    if (f.obj && f.obj.parent) f.obj.parent.remove(f.obj);
    fishes = fishes.filter(function (x) { return x !== f; });
  }

  /* ── 쏘는 생물(벌·전갈·타란튤라) ── */
  /* 31차 — 상자변신·구르기 같은 '전체 변신' 중에는 모습이 달라 공격을 피한다 */
  function inFullTransform() {
    const k = TFX && TFX.kind;
    if (k === 'crate' || k === 'roll') return true;
    const d = (typeof dittoState === 'function') ? dittoState() : null;
    if (d && (d.skill === 'crate' || d.skill === 'roll')) return true;
    return false;
  }
  let stingers = [];
  function spawnStinger() {
    if (!running || !G || G.fallback || P.swimming || INT.open) return;
    if (stingers.length >= 2) return;
    const pool = ['벌', '전갈', '타란튤라'];
    const name = pool[Math.floor(Math.random() * pool.length)];
    const ang = Math.random() * Math.PI * 2, rad = 4 + Math.random() * 3;
    const x = clamp(P.pos.x + Math.cos(ang) * rad, 1, SIZE - 2), z = clamp(P.pos.z + Math.sin(ang) * rad, 1, SIZE - 2);
    if (W.isWater(x, z)) return;
    const obj = bugMesh({ group: name === '벌' ? '벌' : '전갈', id: 'sting_' + name, name: name, rarity: 2 });
    obj.position.set(x, W.hAt(x, z) + 0.25, z);
    worldRoot.add(obj);
    stingers.push({ obj: obj, name: name, t: 0, life: 40, cd: 0 });
  }
  function updateStingers(dt) {
    stingers.forEach(function (s) {
      s.t += dt; s.life -= dt; s.cd -= dt;
      const dx = s.obj.position.x - P.pos.x, dz = s.obj.position.z - P.pos.z;
      const d = Math.hypot(dx, dz);
      const spd = 1.1 + diffCfg().sting * 3;
      if (d < 4.5 && d > 0.6) {
        s.obj.position.x += dx / d * spd * dt; s.obj.position.z += dz / d * spd * dt;
        s.obj.position.y = Math.max(W.hAt(s.obj.position.x, s.obj.position.z), SEA) + 0.3 + Math.sin(s.t * 6) * 0.06;
      }
      if (s.name === '벌') SND.bug && (s.chirpT = (s.chirpT || 0) - dt) < 0 && (s.chirpT = 2.4, SND.bug('bee'));
      if (d < 0.95 && s.cd <= 0 && !P.swimming) {
        s.cd = 3.0;
        /* 31차 — 상자·구르기 등 전체 변신 중에는 쏘이지 않는다 */
        if (!inFullTransform() && Math.random() < diffCfg().sting + 0.35) stingPlayer(s.name);
      }
      if (s.life <= 0) { if (s.obj.parent) s.obj.parent.remove(s.obj); s.dead = true; }
    });
    stingers = stingers.filter(function (s) { return !s.dead; });
  }
  function endOfToday() {
    const d = new Date(); d.setHours(24, 0, 0, 0); return d.getTime();
  }
  function stingPlayer(name) {
    const icon = name === '벌' ? '🐝' : name === '전갈' ? '🦂' : '🕷️';
    /* 20차 20번 — 약을 못 먹으면 다음 날 아침에 저절로 낫는다(그 전까지는 계속 남는다) */
    PS.status = { kind: 'sting', name: name, icon: icon, until: endOfToday(), day: dateKey() };
    PS.hp = Math.max(1, (PS.hp || PS.maxHp) - 6);
    PS.stamina = Math.max(0, PS.stamina - 8);
    if (playerChar && playerChar.status) playerChar.status(icon);
    SND.sting && SND.sting();
    toast(icon + ' ' + name + '한테 쏘였어요! 머리 위 상태를 약으로 치료하세요');
    try { autoFace('surprise', 2600); } catch (e) { }
    saveState();
    if (playerChar) playerChar.emote('jump');
  }
  function cureStatus() {
    if (!PS.status) { toast('지금은 상태 이상이 없어요'); return; }
    if (countItem('약') <= 0) { toast('약이 없어요 — 나모상점이나 제작대에서 만들어 보세요'); return; }
    removeItem('약', 1);
    PS.status = null;
    if (playerChar && playerChar.status) playerChar.status(null);
    SND.heal && SND.heal();
    toast('💊 약을 먹고 상태 이상이 사라졌어요');
    saveState(); renderPanel();
  }
  function statusTick() {
    /* 날짜가 바뀌면(다음 날) 약을 먹지 않았어도 상태이상이 사라진다 */
    if (PS.status && (PS.status.day !== dateKey() || Date.now() > (PS.status.until || 0))) {
      const was = PS.status.name;
      PS.status = null;
      if (playerChar && playerChar.status) playerChar.status(null);
      saveState();
      if (PS.status !== null || was) toast('🌅 하루가 지나 ' + (was ? was + ' 상태가' : '상태이상이') + ' 저절로 나았어요');
    }
    if (PS.status && playerChar && playerChar.status) playerChar.status(PS.status.icon);
  }

  /* ── 곤충·물고기 갱신(도망·소멸) ── */
  function updateCritters(dt) {
    const d = diffCfg();
    bugs.forEach(function (b) {
      b.t += dt; b.life -= dt;
      const dx = P.pos.x - b.obj.position.x, dz = P.pos.z - b.obj.position.z;
      const ds = Math.hypot(dx, dz) || 1;
      if (ds < 2.6) b.flee = Math.max(b.flee, 1.2);
      let sp2 = d.bugSpeed * (b.flee > 0 ? 1.9 : 0.55);
      if (b.flee > 0) { b.flee -= dt; b.dir = Math.atan2(-dz, -dx); }
      else if (Math.random() < 0.02) b.dir += (Math.random() - 0.5);
      const nx = clamp(b.obj.position.x + Math.cos(b.dir) * sp2 * dt, 1, SIZE - 2);
      const nz = clamp(b.obj.position.z + Math.sin(b.dir) * sp2 * dt, 1, SIZE - 2);
      if (!W.isWater(nx, nz)) { b.obj.position.x = nx; b.obj.position.z = nz; }
      b.obj.position.y = Math.max(W.hAt(b.obj.position.x, b.obj.position.z), SEA) + 0.25 + Math.sin(b.t * 7) * 0.12;
      b.obj.rotation.y = -b.dir + Math.PI / 2;
      if (b.obj.userData.wings) b.obj.userData.wings.forEach(function (w, i) {
        if (w.userData.z0 == null) w.userData.z0 = w.rotation.z;
        w.rotation.z = w.userData.z0 + Math.sin(b.t * 24 + i) * 0.38;
      });
      b.chirpT -= dt;
      if (b.chirpT <= 0) { b.chirpT = 1.6 + Math.random() * 2.4; if (ds < 9) SND.bug && SND.bug(b.kind); }
      if (b.life <= 0) {
        if (b.obj.parent) b.obj.parent.remove(b.obj);
        b.dead = true;
        if (ds < 6) toast(b.sp.name + '이(가) 날아가 사라졌어요');
      }
    });
    bugs = bugs.filter(function (b) { return !b.dead; });
    fishes.forEach(function (f) {
      f.t += dt; f.life -= dt;
      const dx = P.pos.x - f.obj.position.x, dz = P.pos.z - f.obj.position.z;
      const ds = Math.hypot(dx, dz) || 1;
      if (ds < 3.2) f.flee = Math.max(f.flee, 1.0);
      let sp2 = d.fishSpeed * (f.flee > 0 ? 2.0 : 0.7);
      if (f.flee > 0) { f.flee -= dt; f.dir = Math.atan2(-dz, -dx); }
      else if (Math.random() < 0.03) f.dir += (Math.random() - 0.5) * 1.2;
      const nx = clamp(f.obj.position.x + Math.cos(f.dir) * sp2 * dt, 1, SIZE - 2);
      const nz = clamp(f.obj.position.z + Math.sin(f.dir) * sp2 * dt, 1, SIZE - 2);
      if (W.isWater(nx, nz)) { f.obj.position.x = nx; f.obj.position.z = nz; }
      else f.dir += Math.PI * 0.6;
      f.obj.position.y = SEA - 0.18 + Math.sin(f.t * 3) * 0.05;
      f.obj.rotation.y = -f.dir + Math.PI / 2;
      if (f.obj.userData.fins) f.obj.userData.fins.forEach(function (fn, i) {
        if (fn.userData.y0 == null) fn.userData.y0 = fn.rotation.y;
        fn.rotation.y = fn.userData.y0 + Math.sin(f.t * 6 + i) * 0.5;
      });
      if (f.life <= 0) {
        if (f.obj.parent) f.obj.parent.remove(f.obj);
        f.dead = true;
        if (ds < 6) toast(f.sp.name + '이(가) 헤엄쳐 사라졌어요');
      }
    });
    fishes = fishes.filter(function (f) { return !f.dead; });
    /* 잠수 중 바닥 해양생물 — 살짝 떠다니고, 시간이 지나면 사라진다 */
    seabed.forEach(function (s) {
      s.t += dt; s.life -= dt;
      s.obj.position.y = (s.y0 || s.obj.position.y) + Math.sin(s.t * 1.7) * 0.045;
      s.obj.rotation.y += dt * 0.3;
      if (s.obj.userData.fins) s.obj.userData.fins.forEach(function (fn, i) {
        if (fn.userData.y0 == null) fn.userData.y0 = fn.rotation.y;
        fn.rotation.y = fn.userData.y0 + Math.sin(s.t * 4 + i) * 0.4;
      });
      if (s.life <= 0) { if (s.obj.parent) s.obj.parent.remove(s.obj); s.dead = true; }
    });
    seabed = seabed.filter(function (s) { return !s.dead; });
    if (P.diving && !INT.open) {
      seabedT += dt;
      if (seabedT > 2.6) { seabedT = 0; spawnSeabed(); }
    }
    updateStingers(dt);
  }

  /* ── 하늘 선물풍선 + 가까울수록 커지는 바람소리 ── */
  let balloons = [];
  function spawnBalloon(force) {
    if (!G || G.fallback || INT.open) return null;
    if (balloons.length >= 3) return null;
    const ang = Math.random() * Math.PI * 2, rad = 12 + Math.random() * 26;
    const x = clamp(P.pos.x + Math.cos(ang) * rad, 4, SIZE - 5);
    const z = clamp(P.pos.z + Math.sin(ang) * rad, 4, SIZE - 5);
    const g = new THREE.Group();
    const col = [0xff6a6a, 0xffd44f, 0x6ac8ff, 0xb08aff, 0x6ae08a][Math.floor(Math.random() * 5)];
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 12), new THREE.MeshToonMaterial({ color: col }));
    body.scale.y = 1.15; g.add(body);
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 8), new THREE.MeshToonMaterial({ color: col }));
    knot.position.y = -1.0; knot.rotation.x = Math.PI; g.add(knot);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    str.position.y = -1.65; g.add(str);
    const gift = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 0.45), new THREE.MeshToonMaterial({ color: 0xE4573D }));
    gift.position.y = -2.25; g.add(gift);
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.48), new THREE.MeshBasicMaterial({ color: 0xFFE9A8 }));
    ribbon.position.y = -2.25; g.add(ribbon);
    g.position.set(x, W.hAt(x, z) + 16 + Math.random() * 7, z);
    worldRoot.add(g);
    const b = { obj: g, t: Math.random() * 6, baseY: g.position.y, drift: Math.random() * Math.PI * 2 };
    balloons.push(b);
    SND.startWind && SND.startWind();
    return b;
  }
  function nearestBalloon(maxd) {
    let best = null, bd = maxd || 999;
    balloons.forEach(function (b) {
      const d = Math.hypot(P.pos.x - b.obj.position.x, P.pos.z - b.obj.position.z);
      if (d < bd) { bd = d; best = b; }
    });
    return best;
  }
  function updateBalloons(dt) {
    if (!balloons.length) { if (SND.setWind) SND.setWind(0); return; }
    let nearest = 999;
    balloons.forEach(function (b) {
      b.t += dt; b.drift += dt * 0.12;
      b.obj.position.x += Math.sin(b.drift) * dt * 1.2;
      b.obj.position.z += Math.cos(b.drift * 0.8) * dt * 0.9;
      b.obj.position.y = b.baseY + Math.sin(b.t * 1.1) * 0.8;
      b.obj.rotation.z = Math.sin(b.t * 0.9) * 0.06;
      const d = Math.hypot(P.pos.x - b.obj.position.x, P.pos.z - b.obj.position.z);
      nearest = Math.min(nearest, d);
    });
    const lvl = Math.max(0, 1 - nearest / 16);
    if (SND.setWind) SND.setWind(lvl * lvl);
  }
  function popBalloon(b) {
    if (!b) return;
    if (b.obj.parent) b.obj.parent.remove(b.obj);
    balloons = balloons.filter(function (x) { return x !== b; });
    const prizes = [['별조각', '⭐'], ['과일', '🍑'], ['철광석', '⛏️'], ['꽃', '🌸'], ['금광석', '🪙'], ['약', '💊']];
    const pz = prizes[rnd(prizes.length)];
    /* 22차 — 물품은 풍선이 있던 자리 아래 땅에 떨어진다(다가가서 주워야 한다) */
    const placed = dropToGround(pz[0], pz[1], 1, '일반', { x: b.obj ? b.obj.position.x : P.pos.x, z: b.obj ? b.obj.position.z : P.pos.z });
    PS.coins += 80; addExp(6); saveState(); updateHUD();
    SND.coin && SND.coin();
    toast('🎈 선물풍선을 터뜨렸어요! ' + pz[1] + ' ' + pz[0] + ' 낙하 +80코인');
  }
  /* 22차 — 새총(가방에서 '들기')을 들고 가까운 선물풍선을 터트린다.
     터진 풍선의 물품은 그 자리 땅에 떨어지고, 다가가 주워야 가방에 들어온다. */
  function shootBalloon(b) {
    if (!G || G.fallback) { toast('풍선은 3D 화면에서 터트릴 수 있어요'); return; }
    if (heldTool() !== 'sling') {
      toast('🎯 새총을 손에 들고 풍선 근처에서 터트려 보세요 — 가방(가방 → 새총 → 입기/들기)');
      return;
    }
    b = b || nearestBalloon(14);
    if (!b) { toast('🎈 가까이에 날아다니는 선물풍선이 없어요 — 하늘을 보고 풍선 쪽으로 걸어가요'); return; }
    if (!useStamina(2)) return;
    const grp = b.obj;
    /* 발사체 */
    const shot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff2a0 }));
    shot.position.set(P.pos.x, P.y + 1.0, P.pos.z);
    worldRoot.add(shot);
    const goal = grp.position.clone();
    const t0 = performance.now();
    const iv = setInterval(function () {
      const k = Math.min(1, (performance.now() - t0) / 420);
      shot.position.lerpVectors(new THREE.Vector3(P.pos.x, P.y + 1.0, P.pos.z), goal, k);
      if (k >= 1) {
        clearInterval(iv); worldRoot.remove(shot);
        popBalloon(b);
      }
    }, 24);
  }

  /* ── 낚시 ── */
  function fish() {
    if (!useStamina(2)) return;
    if (!useHeldTool('rod', 1)) return;
    const near = nearestFish(3.4);
    const d = diffCfg();
    if (!near) {
      if (fishes.length < 4 && Math.random() < d.fishSpawn) spawnFish();
      SND.fish && SND.fish();
      toast('🎣 입질을 기다리는 중… 물고기가 보이면 다가가 잡아 보세요');
      return;
    }
    if (near.flee > 0) { toast('물고기가 놀라 도망갔어요!'); return; }
    let p = d.fishCatch * (1 - (near.sp.rarity || 1) * 0.06);
    if (Math.random() > p) {
      near.flee = 2.0;
      toast('아깝다! ' + near.sp.name + '이(가) 도망갔어요');
      SND.splash && SND.splash();
      return;
    }
    const sp = near.sp;
    removeFish(near);
    PS.dex.sea[sp.id] = 1;
    const r = addItem(sp.name, sp.icon, 1, { cat: '해양생물', key: sp.id, stack1: true });
    if (!r.ok) dropToGround(sp.name, sp.icon, 1, '해양생물');
    toast(sp.icon + ' ' + sp.name + '을(를) 낚았어요!');
    SND.splash && SND.splash();
    addExp(8 + sp.rarity * 5); PS.stats.caught++; saveState(); renderPanel();
  }
  function pickRarity(pool) {
    let sum = 0; pool.forEach(function (p) { sum += p.p; });
    let r = Math.random() * sum;
    for (let i = 0; i < pool.length; i++) { r -= pool[i].p; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }

  /* ── 잠수 채집: 바닥의 해양생물을 줍거나 물고기를 잡는다 ── */
  function collectSea(sp, verb) {
    PS.dex.sea[sp.id] = 1;
    const r = addItem(sp.name, sp.icon, 1, { cat: '해양생물', key: sp.id, stack1: true });
    if (!r.ok) dropToGround(sp.name, sp.icon, 1, '해양생물');
    toast((sp.icon || '🐟') + ' ' + sp.name + '을(를) ' + (verb || '잡았어요') + '!');
    SND.splash && SND.splash();
    addExp(8 + sp.rarity * 5); PS.stats.caught++; saveState(); renderPanel();
  }
  function diveCatch() {
    if (!P.diving) return;
    if (!useStamina(4)) return;
    const bed = nearestSeabed(2.8);
    if (bed) {
      const sp = bed.sp;
      removeSeabed(bed);
      collectSea(sp, '채집했어요');
      if (playerChar) playerChar.emote('clap');
      return;
    }
    const near = nearestFish(3.2);
    if (near) {
      if (near.flee > 0) { toast('물고기가 놀라 도망갔어요!'); return; }
      let p = 0.55 + diffCfg().fishCatch * 0.35;
      if (Math.random() > p) { near.flee = 2.0; toast('아깝다! ' + near.sp.name + '이(가) 도망갔어요'); SND.splash && SND.splash(); return; }
      const sp = near.sp;
      removeFish(near);
      collectSea(sp, '잡았어요');
      return;
    }
    const m = gameMonth();
    const pool = CAT.sea.filter(function (s) { return s.months[m - 1] && s.needDive; });
    if (!pool.length) { toast('지금은 잠수 채집할 생물이 없어요'); return; }
    collectSea(pickRarity(pool), '찾아냈어요');
  }
  function diveGather() { diveCatch(); }

  /* ── 잠수 중 바닥에 보이는 해양생물 ── */
  let seabed = [], seabedT = 0;
  function spawnSeabed() {
    if (!running || !G || G.fallback || INT.open || !P.diving) return null;
    if (seabed.length >= 3) return null;
    const m = gameMonth();
    const pool = CAT.sea.filter(function (s) { return s.months[m - 1] && s.needDive; });
    if (!pool.length) return null;
    let x = 0, z = 0, tries = 0;
    do {
      const ang = Math.random() * Math.PI * 2, rad = 2 + Math.random() * 5;
      x = clamp(P.pos.x + Math.cos(ang) * rad, 1, SIZE - 2); z = clamp(P.pos.z + Math.sin(ang) * rad, 1, SIZE - 2);
    } while ((!W.isWater(x, z) || dist(x, z, P.pos.x, P.pos.z) < 1.4) && tries++ < 16);
    if (!W.isWater(x, z)) return null;
    const sp = pickRarity(pool);
    const obj = seaMesh(sp);
    const y = Math.max(W.hAt(x, z), SEA - 3.0) + 0.16;
    obj.position.set(x, y, z);
    worldRoot.add(obj);
    const s = { obj: obj, sp: sp, t: 0, life: 90, y0: y };
    seabed.push(s);
    return s;
  }
  function nearestSeabed(maxd) {
    let best = null, bd = maxd || 2.6;
    seabed.forEach(function (s) {
      const d = dist(P.pos.x, P.pos.z, s.obj.position.x, s.obj.position.z);
      if (d < bd) { bd = d; best = s; }
    });
    return best;
  }
  function removeSeabed(s) {
    if (s.obj && s.obj.parent) s.obj.parent.remove(s.obj);
    seabed = seabed.filter(function (x) { return x !== s; });
  }

  /* ── 31차 — 가구 이름별 3D 모델(침대·의자·탁자·책장·전등·러그·화분·TV·욕조·수족관) ── */
  function furnModel(g, name) {
    const n = String(name || '');
    const M = function (c) { return new THREE.MeshToonMaterial({ color: c }); };
    const box = function (w, h, d, c, x, y, z) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c));
      m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; g.add(m); return m;
    };
    const cyl = function (r1, r2, h, c, x, y, z, seg) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 10), M(c));
      m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; g.add(m); return m;
    };
    if (/침대/.test(n)) {
      box(0.86, 0.26, 1.6, 0xB0854A, 0, 0.20, 0);            /* 침대 틀 */
      box(0.80, 0.16, 1.50, 0xF6F0E4, 0, 0.38, 0);            /* 매트리스 */
      box(0.80, 0.09, 0.98, 0x8FC8E8, 0, 0.47, 0.24);         /* 이불 */
      box(0.52, 0.13, 0.26, 0xFBF7EE, 0, 0.49, -0.55);        /* 베개 */
      box(0.90, 0.34, 0.08, 0x9A7040, 0, 0.48, -0.78);        /* 머리판 */
    } else if (/소파/.test(n)) {
      box(1.02, 0.24, 0.62, 0x8A9AC0, 0, 0.20, 0);
      box(1.02, 0.34, 0.14, 0x7C8CB0, 0, 0.46, -0.24);
      box(0.16, 0.28, 0.62, 0x7C8CB0, -0.44, 0.40, 0);
      box(0.16, 0.28, 0.62, 0x7C8CB0, 0.44, 0.40, 0);
      box(0.44, 0.10, 0.44, 0xA8B8D8, 0, 0.36, 0.06);
    } else if (/의자|스툴|벤치|좌석/.test(n)) {
      box(0.44, 0.07, 0.44, 0xC8A06A, 0, 0.42, 0);
      box(0.07, 0.42, 0.07, 0xB0854A, -0.17, 0.21, -0.17);
      box(0.07, 0.42, 0.07, 0xB0854A, 0.17, 0.21, -0.17);
      box(0.07, 0.42, 0.07, 0xB0854A, -0.17, 0.21, 0.17);
      box(0.07, 0.42, 0.07, 0xB0854A, 0.17, 0.21, 0.17);
      box(0.44, 0.46, 0.06, 0xC8A06A, 0, 0.66, -0.19);
    } else if (/책장|수납|옷장|서랍|장롱|선반|책상|탁자|테이블|화장대/.test(n)) {
      const tall = /책장|옷장|장롱|수납|서랍/.test(n);
      const h = tall ? 1.0 : 0.72;
      box(0.82, h, 0.46, 0xC8A06A, 0, h / 2, 0);
      if (tall) {
        [0.28, 0.56, 0.84].forEach(function (y) { box(0.72, 0.05, 0.40, 0xE8D2A8, 0, y * h / 0.9, 0.02); });
        [0xB85A4A, 0x5A8AC0, 0x8AC06A, 0xE8C060].forEach(function (c, i) { box(0.09, 0.22, 0.30, c, -0.24 + i * 0.16, 0.24 + (i % 2) * 0.30, 0.06); });
      } else {
        box(0.86, 0.06, 0.50, 0xE8D2A8, 0, h + 0.03, 0);
        box(0.36, 0.10, 0.30, 0xF0F4F8, 0, h + 0.10, 0.04);
      }
    } else if (/전등|스탠드|램프|조명|무드등|샹들리에|랜턴/.test(n)) {
      cyl(0.16, 0.20, 0.05, 0x8A6A4A, 0, 0.03, 0);
      cyl(0.03, 0.03, 0.62, 0xB0A090, 0, 0.34, 0);
      cyl(0.20, 0.13, 0.24, 0xFFF2C0, 0, 0.72, 0, 14);
    } else if (/러그|카펫|매트|깔개|발매트/.test(n)) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.56, 24), M(/분홍|핑크/.test(n) ? 0xF2A8C8 : /파랑|하늘/.test(n) ? 0x8AC0E8 : 0xE8C8A0));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.02; g.add(m);
    } else if (/화분|식물|묘목|나무/.test(n)) {
      cyl(0.16, 0.20, 0.24, 0xC87A4A, 0, 0.12, 0, 12);
      cyl(0.06, 0.06, 0.22, 0x6A8A4A, 0, 0.30, 0, 8);
      for (let i = 0; i < 5; i++) {
        const lf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), M(0x5AA85A));
        lf.position.set(Math.cos(i * 1.3) * 0.12, 0.44 + (i % 3) * 0.08, Math.sin(i * 1.3) * 0.12);
        lf.scale.set(1, 0.7, 1); g.add(lf);
      }
    } else if (/TV|텔레비전/.test(n)) {
      box(0.66, 0.40, 0.10, 0x2B2B33, 0, 0.62, 0);
      box(0.58, 0.33, 0.02, 0x8FD8F0, 0, 0.62, 0.06);
      box(0.30, 0.10, 0.20, 0x3A3A44, 0, 0.06, 0);
      box(0.06, 0.34, 0.06, 0x4A4A54, 0, 0.28, 0);
    } else if (/욕조|세면|변기|샤워/.test(n)) {
      box(0.76, 0.34, 0.50, 0xEAF4FA, 0, 0.20, 0);
      box(0.66, 0.06, 0.40, 0x9AD0F0, 0, 0.37, 0);
    } else if (/수족관|어항|아쿠아/.test(n)) {
      box(0.62, 0.40, 0.36, 0x8AC8E8, 0, 0.52, 0);
      box(0.56, 0.30, 0.30, 0xBEE8FA, 0, 0.52, 0);
      box(0.56, 0.10, 0.34, 0x8A6A4A, 0, 0.28, 0);
    } else if (/거울/.test(n)) {
      box(0.44, 0.72, 0.05, 0xD8E4F0, 0, 1.05, 0);
      box(0.50, 0.78, 0.03, 0xC8A06A, 0, 1.05, -0.02);
    } else {
      /* 그 밖의 가구 — 나무 상자 위에 밝은 상판 */
      box(0.54, 0.34, 0.48, 0xB0854A, 0, 0.18, 0);
      box(0.58, 0.06, 0.52, 0xE8D2A8, 0, 0.38, 0);
    }
    return g;
  }
  const SEAT_RE = /의자|소파|벤치|스툴|좌석|침대|평상/;
  const FLAT_RE = /러그|카펫|매트|깔개/;
  const WALL_RE = /액자|그림|시계|거울|포스터|벽걸이|모빌/;

  /* ── 땅에 떨어진 아이템 모양 — 종류마다 다르게 ── */
  function itemShape(name, cat) {
    const g = new THREE.Group();
    const n = String(name || '');
    /* 38차 — 어지르기로 뿌려지는 쓰레기·과일·재료는 실제로 구분되는 3D 모델을 쓴다.
       (깡통·빈병·해진 신발·타이어·쓰레기봉투 / 사과·나무열매 / 나뭇가지·돌·풀·점토) */
    if (litterModel(g, n)) return g;
    const wood = /나무|장작|목재|막대/.test(n);
    const stone = /돌|광석|철|금|바위/.test(n);
    const fruit = /과일|열매|사과|배|딸기|복숭아|체리|포도/.test(n);
    const flower = /꽃|꽃잎|벚꽃/.test(n);
    const shell = /조개|껍질|산호/.test(n);
    const fishy = /물고기|해파리|오징어|문어|게|새우|조개|해산물/.test(n) || cat === '해양생물';
    const cloth = /옷|셔츠|바지|원피스|코트|모자|양말|신발|장갑|안경|가방|세트/.test(n) || /상의|하의|신발|모자|장갑|양말|액세서리|세트/.test(cat || '');
    const furn = /가구|의자|탁자|책상|침대|장롱|수납|소파/.test(n) || cat === '가구';
    const medi = /약|해독|연고/.test(n);
    const ball = /몬스터볼|슈퍼볼|하이퍼볼|볼/.test(n);
    const star = /별|별조각|수정|보석/.test(n);
    const egg = /알|씨앗|구근/.test(n);
    if (wood) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.55, 7), new THREE.MeshToonMaterial({ color: 0x9A6A3A }));
      s.rotation.z = Math.PI / 2; s.position.y = 0.16; g.add(s);
      const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.45, 7), new THREE.MeshToonMaterial({ color: 0xB08050 }));
      s2.rotation.z = Math.PI / 2; s2.rotation.y = 0.5; s2.position.set(0.05, 0.30, 0.06); g.add(s2);
    } else if (stone) {
      const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), new THREE.MeshToonMaterial({ color: /금/.test(n) ? 0xE0B040 : /철/.test(n) ? 0x8A9098 : 0x9A9488 }));
      s.position.y = 0.20; s.rotation.set(0.4, 0.8, 0.2); g.add(s);
    } else if (fruit) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), new THREE.MeshToonMaterial({ color: 0xE8603C }));
      s.position.y = 0.20; g.add(s);
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 5), new THREE.MeshToonMaterial({ color: 0x4F9A48 }));
      leaf.position.set(0.04, 0.40, 0); g.add(leaf);
    } else if (flower) {
      for (let i = 0; i < 5; i++) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshToonMaterial({ color: [0xF26A8A, 0xF2D35C, 0xA88AF2, 0xFFFFFF][i % 4] }));
        const a = i / 5 * Math.PI * 2;
        p.position.set(Math.cos(a) * 0.13, 0.24, Math.sin(a) * 0.13); g.add(p);
      }
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 5), new THREE.MeshToonMaterial({ color: 0x4F9A48 }));
      st.position.y = 0.10; g.add(st);
    } else if (shell) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: 0xF2D8C0 }));
      s.position.y = 0.06; g.add(s);
    } else if (fishy) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshToonMaterial({ color: 0x5AA8D8 }));
      s.scale.set(1, 0.7, 1.5); s.position.y = 0.22; g.add(s);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.22, 4), new THREE.MeshToonMaterial({ color: 0x4A88B8 }));
      tail.rotation.x = Math.PI / 2; tail.position.set(0, 0.22, -0.28); g.add(tail);
      const glow = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.34, 14), new THREE.MeshBasicMaterial({ color: 0xBFE8FF, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
      glow.rotation.x = -Math.PI / 2; glow.position.y = 0.03; g.add(glow);
    } else if (cloth) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.10), new THREE.MeshToonMaterial({ color: /빨|로드/.test(n) ? 0xE4573D : /파랑|리코/.test(n) ? 0x3B6FD4 : 0x9A6AB0 }));
      s.position.y = 0.26; g.add(s);
      const hanger = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.015, 5, 10, Math.PI), new THREE.MeshToonMaterial({ color: 0xC8A06A }));
      hanger.position.y = 0.54; g.add(hanger);
    } else if (furn) {
      /* 31차 — 설치한 가구가 '네모 상자'가 아니라 실제 물건 모양이 되도록 이름별 3D 모델 */
      furnModel(g, n);
    } else if (medi) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.26, 10), new THREE.MeshToonMaterial({ color: 0xF2F6FA }));
      s.position.y = 0.16; g.add(s);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 10), new THREE.MeshToonMaterial({ color: 0xE4573D }));
      cap.position.y = 0.31; g.add(cap);
    } else if (ball) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshToonMaterial({ color: /하이퍼/.test(n) ? 0x2B2B33 : /슈퍼/.test(n) ? 0x3B6FD4 : 0xE4573D }));
      s.position.y = 0.18; g.add(s);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.162, 0.05, 10), new THREE.MeshBasicMaterial({ color: 0xFFFFFF }));
      band.position.y = 0.18; g.add(band);
    } else if (star) {
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: 0xFFE9A8 }));
      s.position.y = 0.26; g.add(s);
    } else if (egg) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshToonMaterial({ color: 0xE8D8B0 }));
      s.scale.y = 1.3; s.position.y = 0.20; g.add(s);
    } else {
      const c = [0xC8A06A, 0x8AB0D8, 0xF2A8C8, 0x9AD86E, 0xF2D44F][Math.abs(hashStr(n)) % 5];
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), new THREE.MeshToonMaterial({ color: c }));
      s.position.y = 0.20; g.add(s);
    }
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.38, 18), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.42, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; g.add(ring);
    return g;
  }

  /* ══════════ 38차 · 쓰레기·과일·재료 3D 모델 ══════════
     어지르기 포켓몬이 뿌리는 물건을 바닥에서 바로 알아볼 수 있게 종류별 메시를 만든다. */
  function litterModel(g, n) {
    const toon = function (c) { return new THREE.MeshToonMaterial({ color: c }); };
    const mesh = function (geo, mat, x, y, z, rx, ry, rz) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x || 0, y || 0, z || 0);
      m.rotation.set(rx || 0, ry || 0, rz || 0);
      g.add(m); return m;
    };
    if (/깡통/.test(n)) {
      /* 깡통 — 은색 원통에 윗면 테두리, 한쪽이 찌그러진 모양 */
      const body = mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.26, 12), toon(0xBFC6CE), 0, 0.13, 0);
      body.scale.set(1, 1, 0.86); body.rotation.z = 0.28;
      mesh(new THREE.CylinderGeometry(0.104, 0.104, 0.02, 12), toon(0xE4E9EE), 0.035, 0.255, 0, 0.28, 0, 0.1);
      mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 10), toon(0x8A929A), 0.045, 0.262, 0, 0.28, 0, 0.1);
      const label = mesh(new THREE.CylinderGeometry(0.102, 0.102, 0.10, 12), toon(0xE4573D), 0, 0.13, 0, 0, 0, 0.28);
      label.scale.set(1, 1, 0.88);
      return true;
    }
    if (/빈병|유리병/.test(n)) {
      /* 빈병 — 초록 유리 몸통 + 가는 목 + 뚜껑, 눕혀서 굴러다니는 모양 */
      const mat = new THREE.MeshToonMaterial({ color: 0x4F9A58, transparent: true, opacity: 0.9 });
      const b = mesh(new THREE.CylinderGeometry(0.085, 0.10, 0.30, 12), mat, 0, 0.11, 0, 0, 0, Math.PI / 2);
      b.position.set(-0.06, 0.11, 0.02);
      mesh(new THREE.CylinderGeometry(0.088, 0.10, 0.09, 12), toon(0xF2F0E4), -0.06, 0.11, 0.02, 0, 0, Math.PI / 2);
      mesh(new THREE.CylinderGeometry(0.038, 0.062, 0.13, 10), new THREE.MeshToonMaterial({ color: 0x2E6E3A, transparent: true, opacity: 0.95 }), 0.13, 0.11, 0.02, 0, 0, Math.PI / 2);
      mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 10), toon(0xD8C070), 0.20, 0.11, 0.02, 0, 0, Math.PI / 2);
      return true;
    }
    if (/해진 신발|낡은 신발|신발/.test(n)) {
      /* 해진 신발 — 밑창 + 찢어진 앞코(구멍) */
      mesh(new THREE.BoxGeometry(0.44, 0.03, 0.21), toon(0xEDE8DC), 0, 0.02, 0);
      mesh(new THREE.BoxGeometry(0.42, 0.05, 0.20), toon(0x6B4A34), 0, 0.055, 0);
      mesh(new THREE.BoxGeometry(0.24, 0.15, 0.19), toon(0x8A6446), -0.07, 0.14, 0);
      mesh(new THREE.BoxGeometry(0.10, 0.13, 0.175), toon(0x5C402E), 0.14, 0.13, 0, 0, 0, -0.18);
      /* 찢어진 구멍 — 어두운 판 */
      mesh(new THREE.BoxGeometry(0.07, 0.07, 0.10), toon(0x2A211B), -0.03, 0.19, 0.0, 0, 0, 0.3);
      mesh(new THREE.BoxGeometry(0.40, 0.02, 0.21), toon(0x3E2C20), 0, 0.02, 0);
      return true;
    }
    if (/타이어/.test(n)) {
      /* 타이어 — 검은 토러스 + 트레드 + 휠 */
      mesh(new THREE.TorusGeometry(0.20, 0.085, 8, 18), toon(0x2B2F33), 0, 0.10, 0, -Math.PI / 2, 0, 0);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        mesh(new THREE.BoxGeometry(0.05, 0.03, 0.10), toon(0x3A4046), Math.cos(a) * 0.255, 0.115, Math.sin(a) * 0.255, 0, -a, 0);
      }
      mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.05, 12), toon(0x9AA0A6), 0, 0.105, 0);
      return true;
    }
    if (/쓰레기봉투|봉투|쓰레기/.test(n)) {
      /* 쓰레기봉투 — 부풀은 검은 봉지 + 묶은 목 + 삐져나온 것 */
      const bag = mesh(new THREE.SphereGeometry(0.20, 10, 8), toon(0x3A4740), 0, 0.17, 0);
      bag.scale.set(1, 1.15, 0.95);
      mesh(new THREE.SphereGeometry(0.11, 8, 6), toon(0x5A6A60), -0.06, 0.22, 0.10);
      mesh(new THREE.TorusGeometry(0.055, 0.016, 5, 10), toon(0xEDE6C8), 0, 0.345, 0, Math.PI / 2, 0, 0);
      mesh(new THREE.ConeGeometry(0.075, 0.11, 8), toon(0x2A352E), 0, 0.40, 0);
      mesh(new THREE.BoxGeometry(0.05, 0.10, 0.05), toon(0x7A5A3A), 0.05, 0.40, 0.0, 0.3, 0.4, 0.2);
      mesh(new THREE.BoxGeometry(0.04, 0.08, 0.04), toon(0xC0392B), -0.06, 0.39, 0.03, -0.2, 0.5, 0.3);
      return true;
    }
    if (/사과/.test(n)) {
      mesh(new THREE.SphereGeometry(0.17, 12, 10), toon(0xD8402E), 0, 0.17, 0);
      mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 5), toon(0x6B4A2A), 0, 0.35, 0);
      mesh(new THREE.SphereGeometry(0.06, 6, 5), toon(0x4F9A48), 0.05, 0.32, 0.02);
      return true;
    }
    if (/나무열매|열매|과일|베리/.test(n)) {
      mesh(new THREE.SphereGeometry(0.15, 10, 8), toon(0xE86A9A), 0, 0.15, 0);
      mesh(new THREE.SphereGeometry(0.13, 10, 8), toon(0xF2A03C), 0.11, 0.13, 0.06);
      mesh(new THREE.ConeGeometry(0.05, 0.12, 5), toon(0x4F9A48), 0, 0.32, 0, 0.2, 0, 0.3);
      return true;
    }
    if (/^풀$|풀잎|풀뿌리/.test(n)) {
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * Math.PI * 2;
        mesh(new THREE.ConeGeometry(0.035, 0.26, 4), toon(i % 2 ? 0x4F9A48 : 0x6BB85A),
          Math.cos(a) * 0.05, 0.13, Math.sin(a) * 0.05, Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25);
      }
      return true;
    }
    if (/점토|진흙/.test(n)) {
      const c = mesh(new THREE.SphereGeometry(0.16, 9, 7), toon(0x9A6A4A), 0, 0.10, 0);
      c.scale.set(1.2, 0.65, 1.0);
      return true;
    }
    if (/나뭇가지/.test(n)) {
      mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.44, 6), toon(0x8A5E3A), 0, 0.10, 0, 0, 0, Math.PI / 2.2);
      mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.18, 5), toon(0x9A6A44), 0.10, 0.18, 0.03, 0, 0, 0.6);
      return true;
    }
    if (/^돌$|자갈/.test(n)) {
      mesh(new THREE.DodecahedronGeometry(0.16, 0), toon(0x9A9488), 0, 0.13, 0, 0.4, 0.7, 0.2);
      return true;
    }
    if (/모래/.test(n)) {
      const m = mesh(new THREE.SphereGeometry(0.18, 9, 6, 0, Math.PI * 2, 0, Math.PI / 2), toon(0xE2CE9A), 0, 0.02, 0);
      m.scale.set(1, 0.7, 1);
      return true;
    }
    return false;
  }

  /* ══════════ HUD ══════════ */
  /* 게임 전용 CSS는 이 파일에서 한 번만 넣는다(잠수 버튼·물속 화면·거품) */
  function ensureGameCss() {
    if (document.getElementById('p3-extra-css')) return;
    const st = document.createElement('style'); st.id = 'p3-extra-css';
    st.textContent = [
      '.p3-mini.on{background:#8FD8F0 !important;box-shadow:0 0 0 3px rgba(120,220,255,.55),0 4px 10px rgba(0,0,0,.18);}',
      '.p3-dive-tint{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .45s;z-index:5;display:none;',
      'background:radial-gradient(circle at 50% 42%,rgba(120,220,255,.08) 0%,rgba(24,110,170,.34) 45%,rgba(6,42,80,.62) 100%);}',
      '.p3-dive-tint.on{opacity:1;display:block;}',
      '.p3-dive-tint.deep{background:radial-gradient(circle at 50% 38%,rgba(70,200,255,.16) 0%,rgba(10,72,132,.58) 42%,rgba(2,20,48,.88) 100%);}',
      '.p3-bub{position:absolute;bottom:-24px;border-radius:50%;background:rgba(255,255,255,.42);',
      'border:1px solid rgba(255,255,255,.75);animation:p3bub linear infinite;}',
      '@keyframes p3bub{0%{transform:translateY(0) scale(.5);opacity:0}',
      '15%{opacity:.85}70%{opacity:.55}100%{transform:translateY(-88vh) scale(1.15);opacity:0}}',
      '.p3-splash{position:absolute;inset:0;pointer-events:none;z-index:6;opacity:0;transition:opacity .5s;',
      'background:radial-gradient(circle at 50% 70%,rgba(220,245,255,.55) 0%,rgba(180,225,255,0) 60%);}',
      '.p3-splash.on{opacity:1;}',
      /* 22차 — 라프라스 항해 화면(20초·뱃노래·진행바) */
      '.p3-voyage{position:absolute;inset:0;z-index:34;display:flex;align-items:center;justify-content:center;overflow:hidden;',
      'background:linear-gradient(180deg,#BDF1FF 0%,#6FD0F5 34%,#2E86C8 72%,#155E96 100%);touch-action:none;}',
      '.p3v-sea{position:absolute;left:0;right:0;bottom:0;height:44%;opacity:.85;',
      'background:repeating-linear-gradient(0deg,rgba(255,255,255,.26) 0 2px,rgba(255,255,255,0) 2px 18px);',
      'box-shadow:inset 0 26px 46px rgba(255,255,255,.28);',
      'animation:p3vwave 3.4s linear infinite;}',
      '@keyframes p3vwave{0%{transform:translateY(0)}100%{transform:translateY(18px)}}',
      '.p3v-sun{position:absolute;top:7%;right:11%;width:72px;height:72px;border-radius:50%;',
      'background:radial-gradient(circle,#FFFBDD 0%,#FFE066 58%,rgba(255,224,102,0) 72%);}',
      '.p3v-emo{position:absolute;font-size:22px;opacity:.92;animation:p3vfloat 3s ease-in-out infinite;}',
      '@keyframes p3vfloat{0%,100%{transform:translateY(0) rotate(-6deg)}50%{transform:translateY(-16px) rotate(8deg)}}',
      '.p3v-card{position:relative;z-index:2;width:min(86%,360px);padding:14px 18px 16px;border-radius:22px;text-align:center;',
      'background:linear-gradient(180deg,rgba(255,255,255,.95),rgba(233,247,255,.95));box-shadow:0 14px 34px rgba(10,50,90,.28);border:2px solid #fff;}',
      '.p3v-badge{display:inline-block;font-size:11px;font-weight:900;color:#2A6A9A;background:#DCF2FF;border-radius:999px;padding:4px 10px;}',
      '.p3v-lapras{display:block;width:130px;height:130px;object-fit:contain;margin:2px auto 0;',
      'animation:p3vbob 1.5s ease-in-out infinite;filter:drop-shadow(0 6px 8px rgba(10,60,100,.22));}',
      '@keyframes p3vbob{0%,100%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(-9px) rotate(1.5deg)}}',
      '.p3v-title{font-size:16px;font-weight:900;color:#14496F;}',
      '.p3v-song{font-size:12.5px;font-weight:800;color:#2E86C8;margin:2px 0 9px;min-height:16px;}',
      '.p3v-bar{height:14px;border-radius:999px;background:#D3E9F7;overflow:hidden;border:2px solid #fff;box-shadow:inset 0 1px 3px rgba(20,70,110,.18);}',
      '.p3v-bar i{display:block;height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#7BE495,#FFE066,#FF9A3C);}',
      '.p3v-cd{margin-top:8px;font-size:12.5px;font-weight:900;color:#2A6A9A;}',
      '.p3v-cd b{font-size:18px;color:#E4573D;}',
      '.p3-photoflash{position:absolute;inset:0;z-index:40;background:#fff;pointer-events:none;animation:p3flash .45s ease-out forwards;}',
      '@keyframes p3flash{0%{opacity:.92}100%{opacity:0}}',
      '.p3p-expbar{position:relative;height:16px;border-radius:999px;background:#E6E0F2;margin:6px 0 10px;overflow:hidden;}',
      '.p3p-expbar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#8FD8F0,#7C5CBF);}',
      '.p3p-expbar em{position:absolute;inset:0;font-style:normal;font-size:10.5px;font-weight:900;text-align:center;line-height:16px;color:#3A2E5A;}'
    ].join('');
    (document.head || document.body).appendChild(st);
  }
  function buildHUD() {
    ensureGameCss();
    const prev = document.getElementById('p3-hud'); if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
    const hud = el('div', 'p3-hud'); hud.id = 'p3-hud';
    hud.innerHTML =
      '<div class="p3-top">' +
      '<div class="p3-toprow">' +
      '<button class="p3-portrait" id="p3-portrait" title="내 상태"><img id="p3-portrait-img" alt=""><i id="p3-portrait-dtto">🟣</i></button>' +
      '<div class="p3-clock" id="p3-clock">📅 <b>—</b></div>' +
      '</div>' +
      '<div class="p3-stat"><span id="p3-lv">Lv.1</span><span id="p3-coin">🪙 0</span><span id="p3-st">⚡100</span></div>' +
      '</div>' +
      '<div class="p3-left">' +
      '<button class="p3-act" id="p3-act"><span class="ico">🍃</span><span class="lab">채집</span></button>' +
      '<div class="p3-tools" id="p3-tools"></div>' +
      '</div>' +
      '<div class="p3-right">' +
      '<button class="p3-mini" data-panel="bag" title="가방">🎒</button>' +
      '<button class="p3-mini" data-panel="dex" title="도감">📕</button>' +
      '<button class="p3-mini" data-panel="map" title="섬 지도">🗺️</button>' +
      '<button class="p3-mini" data-panel="craft" title="제작">🔨</button>' +
      '<button class="p3-mini" data-panel="custom" title="꾸미기">🎨</button>' +
      '<button class="p3-mini" id="p3-run" title="달리기">🏃</button>' +
      '<button class="p3-mini" id="p3-cure" title="약 먹기" style="display:none">💊</button>' +
      '<button class="p3-mini" id="p3-dive" title="잠수" style="display:none">🫧</button>' +
      '<button class="p3-mini" id="p3-ditto" title="메타몽 변신">🟣</button>' +
      '<button class="p3-mini" data-panel="emote" title="제스쳐">😊</button>' +
      '<button class="p3-mini" data-panel="skill" title="기술">✨</button>' +
      '<button class="p3-mini" data-panel="mission" title="오늘의 미션">📋</button>' +
      '<button class="p3-mini" data-panel="status" title="상태창">📊</button>' +
      '<button class="p3-mini" id="p3-photo" title="사진찍기">📷</button>' +
      '<button class="p3-mini" data-panel="album" title="사진 앨범">🖼️</button>' +
      '<button class="p3-mini" data-panel="settings" title="설정">⚙️</button>' +
      '</div>' +
      '<div class="p3-hint" id="p3-hint"></div>' +
      '<div class="p3-fxbadge" id="p3-fxbadge"></div>' +
      '<div class="p3-dive-tint" id="p3-dive-tint">' +
      (function () {
        let bs = '';
        for (let i = 0; i < 9; i++) {
          const l = 6 + (i * 37) % 78, sz = 6 + (i * 13) % 12, dur = 5 + (i % 4) * 1.4, del = (i * 0.9) % 5;
          bs += '<span class="p3-bub" style="left:' + l + '%;width:' + sz + 'px;height:' + sz + 'px;animation-duration:' + dur + 's;animation-delay:' + del + 's"></span>';
        }
        return bs;
      })() +
      '</div>';
    stage.appendChild(hud);
    stage.appendChild(el('div', 'p3-toast', '')).id = 'p3-toast';
    JOY = E3D.joystick(hud, { radius: 42 });
    function bindBtn(b, fn) {
      if (!b) return;
      let last = 0;
      const go = function (e) {
        if (e && e.preventDefault) e.preventDefault();
        if (e && e.stopPropagation) e.stopPropagation();
        const now = performance.now();
        if (now - last < 320) return;
        last = now; fn();
      };
      /* 30차 — pointerup 과 click 을 같이 걸면 안드로이드에서 한 번 탭이 두 번 들어가거나,
         늦게 도착한 click 이 새로 열린 창의 버튼을 눌러 창이 바로 닫히고 엉뚱한 기술로
         변신했다. 이제 click 하나만 받는다. */
      b.addEventListener('click', go);
    }
    hud.querySelectorAll('[data-panel]').forEach(function (b) {
      bindBtn(b, function () { SND.tap && SND.tap(); togglePanel(b.dataset.panel); });
    });
    bindBtn(hud.querySelector('#p3-run'), function () {
      P.sprint = !P.sprint;
      toast(P.sprint ? '🏃 달리기 켜짐 — 빠르게 이동해요' : '🚶 달리기 꺼짐');
      updateHUD();
    });
    bindBtn(hud.querySelector('#p3-cure'), function () { cureStatus(); });
    bindBtn(hud.querySelector('#p3-dive'), function () { toggleDive(); });
    bindBtn(hud.querySelector('#p3-ditto'), function () { toggleDitto(); });
    bindBtn(hud.querySelector('#p3-portrait'), function () { SND.tap && SND.tap(); togglePanel('profile'); });
    bindBtn(hud.querySelector('#p3-photo'), function () { SND.tap && SND.tap(); takePhoto(); });
    const act = hud.querySelector('#p3-act');
    bindBtn(act, function () { SND.tap && SND.tap(); doAction(); });
    /* 도구는 가방에서 '들기'로 손에 든다 — 화면의 낚시·나비·물주기·삽·도끼·곡괭이 버튼은 없앴다.
       남은 ✋ 버튼은 손에 든 것을 내려놓는(빈손) 버튼이다. */
    const tw = hud.querySelector('#p3-tools');
    const hand = el('button', 'p3-tool on', '✋');
    hand.title = '빈손 (손에 든 것 내려놓기)';
    hand.addEventListener('click', function (e) {
      e.stopPropagation();
      const had = P.holding ? P.holding.name : null;
      putHeldInBag(); P.tool = null;
      toast(had ? '🎒 ' + had + '을(를) 가방에 넣었어요' : '✋ 빈손이에요 — 도구는 가방에서 들어요');
      updateHUD();
    });
    tw.appendChild(hand);
    updateHUD();
  }

  function updateHUD() {
    try { buildTick(); } catch (e) { }
    /* 31차 — 체력이 30% 아래로 떨어지면 슬픈 표정(30초에 한 번만) */
    try {
      const hpR = (PS.hp || 0) / (PS.maxHp || 100);
      if (hpR < 0.3 && Date.now() - (P.lowHpFaceAt || 0) > 30000) { P.lowHpFaceAt = Date.now(); autoFace('sad', 2200); }
    } catch (e) { }
    const c = $('#p3-clock'); if (!c) return;
    const d = nowDate(); const h = gameHour();
    const hh = String(Math.floor(h)).padStart(2, '0'), mm = String(Math.floor((h % 1) * 60)).padStart(2, '0');
    let wIcon = { clear: '☀️', rain: '🌧️', snow: '❄️', wind: '💨', fog: '🌫️' }[PS.weather] || '☀️';
    if (PS.weather === 'clear' && (h >= 20 || h < 6)) wIcon = '🌙';
    c.innerHTML = '📅 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + '일월화수목금토'[d.getDay()] + ') ' + hh + ':' + mm + ' ' + wIcon + ' ' + CAT.seasonOf(d.getMonth() + 1);
    const lv = $('#p3-lv'); if (lv) lv.textContent = 'Lv.' + PS.level;
    const co = $('#p3-coin'); if (co) co.textContent = '🪙 ' + fmt(PS.coins);
    const st = $('#p3-st'); if (st) st.textContent = '⚡' + Math.round(PS.stamina);
    const cure = $('#p3-cure');
    if (cure) cure.style.display = PS.status ? '' : 'none';
    /* 잠수 버튼 — 수영 중에만 보이고, 잠수 중에는 '수면으로'로 바뀐다 */
    const diveB = $('#p3-dive');
    if (diveB) {
      diveB.style.display = P.swimming ? '' : 'none';
      diveB.textContent = P.diving ? '🌊' : '🫧';
      diveB.title = P.diving ? '수면으로 (떠오르기)' : '잠수';
      diveB.setAttribute('aria-label', P.diving ? '수면으로' : '잠수');
      diveB.classList.toggle('on', !!P.diving);
    }
    const tint = $('#p3-dive-tint');
    if (tint) { tint.classList.toggle('on', !!P.diving); tint.classList.toggle('deep', !!P.diving); }
    /* 30차 — 표정·감정 표현을 걸어 두면 😊 버튼에 불을 켜 상태를 보여 준다 */
    const emoB = document.querySelector('#p3-hud button[data-panel="emote"]');
    if (emoB) emoB.classList.toggle('on', !!(P.emoteHold || P.faceHold));
    /* 22차 — 수영·잠수 중에는 변신(🟣) 버튼과 '변신 · 물대포' 표시를 숨긴다(물 밖에서 다시 표시) */
    const inWater = !!(P.swimming || P.diving);
    const dittoB = $('#p3-ditto');
    if (dittoB) {
      dittoB.style.display = inWater ? 'none' : '';
      if (inWater) dittoB.setAttribute('aria-hidden', 'true'); else dittoB.removeAttribute('aria-hidden');
    }
    const fxb = $('#p3-fxbadge');
    if (fxb) {
      if (inWater) { fxb.classList.remove('on'); fxb.style.display = 'none'; }
      else fxb.style.display = '';
    }
    const runB = $('#p3-run');
    if (runB) runB.classList.toggle('on', !!P.sprint);
    /* ✋ 버튼 — 손에 든 것(도구·아이템)의 아이콘을 보여 준다 */
    const handB = $('#p3-tools .p3-tool');
    if (handB) {
      handB.textContent = P.holding ? (P.holding.icon || '✋') : '✋';
      handB.title = P.holding ? P.holding.name + ' (눌러서 내려놓기)' : '빈손';
      handB.classList.toggle('on', !P.holding);
    }
    const a = contextAction();
    const act = $('#p3-act');
    if (act) { act.querySelector('.ico').textContent = a.icon; act.querySelector('.lab').textContent = a.label; }
    const hint = $('#p3-hint');
    if (hint) {
      let h2 = '';
      if (P.diving) h2 = '🫧 잠수 중 — 바닥의 해양생물에게 다가가 행동 버튼으로 잡으세요';
      else if (P.swimming) h2 = '🏊 수영 중 — 오른쪽 🫧 버튼으로 잠수할 수 있어요';
      else if (PS.status) h2 = (PS.status.icon || '🤕') + ' ' + PS.status.name + '에 쏘였어요 — 💊 약을 먹으세요';
      else if (PS.buffs.length) h2 = '✨ 버프: ' + PS.buffs.map(function (b) { return b.name; }).join(', ');
      else if (PS.currentIsland) h2 = '🏝️ 떠나려면 남쪽 선착장의 라프라스 선장에게 말을 걸어요';
      hint.innerHTML = h2;
    }
    syncHeroPortrait();
    try { syncHeroBadge(); } catch (e) { }
  }

  /* HUD 초상 — 지금 성별(또는 메타몽 본모습)의 얼굴 그림 */
  /* ══════════ 26차 · 주인공 머리 위 상태이상 배지 ══════════
     GLB 주인공이 보이는 동안에도 보이도록 절차 캐릭터가 아니라 playerObj 에 직접 단다. */
  var HERO_BADGE = { spr: null, key: '' };
  function ensureHeroBadge() {
    if (!playerObj || !window.THREE) return null;
    if (HERO_BADGE.spr && HERO_BADGE.spr.parent === playerObj) return HERO_BADGE.spr;
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
    const tx = new THREE.CanvasTexture(cv);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, depthTest: false }));
    spr.scale.set(0.62, 0.62, 1);
    spr.position.y = 2.02;
    spr.renderOrder = 8;
    spr.userData.keep = true;
    spr.userData.cv = cv;
    playerObj.add(spr);
    HERO_BADGE.spr = spr; HERO_BADGE.key = '';
    return spr;
  }
  function syncHeroBadge() {
    const want = PS.status ? (PS.status.icon || '🤕') : '';
    const spr = ensureHeroBadge();
    if (!spr) return;
    if (!want) { spr.visible = false; HERO_BADGE.key = ''; return; }
    spr.visible = true;
    if (HERO_BADGE.key === want) return;
    HERO_BADGE.key = want;
    const cv = spr.userData.cv, g2 = cv.getContext('2d');
    g2.clearRect(0, 0, 128, 128);
    /* 흰 원 + 빨간 테두리 + 상태 아이콘 + 느낌표 — 머리 위에 또렷하게 */
    g2.beginPath(); g2.arc(64, 58, 44, 0, Math.PI * 2);
    g2.fillStyle = 'rgba(255,255,255,.97)'; g2.fill();
    g2.lineWidth = 7; g2.strokeStyle = '#E4453D'; g2.stroke();
    g2.font = '54px serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
    g2.fillText(want, 64, 62);
    g2.beginPath(); g2.arc(100, 20, 18, 0, Math.PI * 2);
    g2.fillStyle = '#E4453D'; g2.fill();
    g2.fillStyle = '#fff'; g2.font = 'bold 24px sans-serif'; g2.fillText('!', 100, 21);
    spr.material.map.needsUpdate = true;
  }

  function syncHeroPortrait() {
    const im = $('#p3-portrait-img');
    if (!im || !window.HEROIMG) return;
    const dt = dittoFormOn();
    const want = HEROIMG.pokopiaFace ? HEROIMG.pokopiaFace(PS.gender, dt) : '';
    if (want && im.getAttribute('src') !== want) im.src = want;
    im.alt = dt ? '메타몽' : (PS.gender === '남' ? '남자 주인공' : '여자 주인공');
    const tag = $('#p3-portrait-dtto'); if (tag) tag.style.display = dt ? '' : 'none';
  }

  function toast(msg) {
    const t = $('#p3-toast'); if (!t) return;
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.tm);
    toast.tm = setTimeout(function () { t.classList.remove('on'); }, 2400);
  }

  /* ══════════ 패널 ══════════ */
  let curPanel = null;
  let panelStack = [];
  let page = 0;
  let filter = '';

  function togglePanel(name) {
    /* 30차 — 보이지 않는 패널이 '열린 상태(curPanel)'로 남아 있으면
       같은 버튼을 눌렀을 때 열기가 아니라 닫기로 동작해
       "기술창이 안 열린다"처럼 보였다. 실제로 보일 때만 닫는다. */
    const p = $('#p3-panel');
    const visible = !!(p && p.classList.contains('on'));
    if (curPanel === name && visible) return;
    if (!visible) { panelStack.length = 0; curPanel = null; }
    openPanel(name);
  }
  function openPanel(name) {
    /* 22차 — 패널을 열 때 남아 있던 대화상자는 닫는다.
       (예: 장비창을 열었는데 이전 물품의 '입기 / 들기' 창이 같이 떠 있던 문제) */
    if (dlgEl) { try { closeDialog(); } catch (e) { } }
    if (curPanel) panelStack.push(curPanel);
    curPanel = name; page = 0;
    if (window.NAV) window.NAV.pushView('poko:' + name);
    renderPanel();
  }
  function closePanel(silent) {
    const p = $('#p3-panel');
    if (p) p.classList.remove('on');
    if (stage) stage.classList.remove('v3-panel-open');
    curPanel = null; page = 0;
    if (p) p.innerHTML = '';
    if (!silent && window.NAV) window.NAV.popView();
  }
  /* 뒤로가기 — 열린 서브창(대화상자·패널·패널 위의 패널)을 모두 닫고
     지금 플레이 화면으로 되돌아가 계속 플레이한다. 게임은 끄지 않는다. */
  function closeAll() {
    let closed = false;
    if (dlgEl) { closeDialog(true); closed = true; }
    /* 25차: 건물 안·캐릭터 만들기에서 뒤로가기 → 게임 밖이 아니라 섬(게임 자체 메인)으로 */
    if (INT.open) { try { leaveInterior(true); } catch (e) { } closed = true; }
    if (crEl) { try { closeCreator(); } catch (e) { } closed = true; }
    if (curPanel || panelStack.length) {
      panelStack.length = 0;
      closePanel(true);
      closed = true;
    }
    /* 혹시 남아 있는 패널 DOM 도 정리 */
    const p = $('#p3-panel');
    if (p && p.classList.contains('on')) { closePanel(true); closed = true; }
    if (stage) stage.classList.remove('v3-panel-open');
    return closed;
  }
  /* 뒤로가기 — 열린 화면(모달) 하나만 닫고 게임은 그대로 계속한다 */
  function closeTop() {
    if (dlgEl) { closeDialog(true); if (window.NAV) window.NAV.popView(true); return true; }
    if (curPanel) {
      if (panelStack.length) { curPanel = panelStack.pop(); page = 0; renderPanel(); }
      else {
        /* 패널을 닫을 때는 반드시 closePanel 로 — 예전에는 stage 의 v3-panel-open 을
           지우지 않아 우측 메뉴·장비창이 display:none 으로 영영 사라졌다. */
        closePanel(true);
      }
      if (window.NAV) window.NAV.popView(true);
      return true;
    }
    return false;
  }
  function backPanel() {
    if (panelStack.length) {
      const prev = panelStack.pop();
      curPanel = prev; page = 0; renderPanel();
      return true;
    }
    if (curPanel) { closePanel(); return true; }
    return false;
  }

  function renderPanel() {
    if (!curPanel) return;
    let p = $('#p3-panel');
    if (!p) {
      p = el('div', 'p3-panel'); p.id = 'p3-panel';
      stage.appendChild(p);
    }
    p.classList.add('on');
    if (stage) stage.classList.add('v3-panel-open');
    const fn = {
      bag: panelBag, dex: panelDex, shop: panelShop, boutique: panelBoutique, museum: panelMuseum,
      info: panelInfo, home: panelHome, craft: panelCraft, cook: panelCook, storage: panelStorage,
      map: panelMap, custom: panelCustom, dock: panelDock, camp: panelCamp, plaza: panelPlaza,
      settings: panelSettings, guide: panelGuide, farm: panelFarm, cookstation: panelCookingStation,
      facility: panelInfo, decor: panelDecor, roomdecor: panelRoomDecor, mail: panelMail,
      skill: panelSkill, mission: panelMission, profile: panelProfile, status: panelStatus, album: panelAlbum,
      emote: panelEmote,
      process: panelProcess, friend: panelFriend, build: panelBuild, dye: panelDye, litter: panelLitter
    }[curPanel];
    p.innerHTML = '<div class="p3p-head"><b>' + panelTitle(curPanel) + '</b><button class="p3p-x" id="p3p-x" aria-label="닫기">✕</button></div><div class="p3p-body" id="p3p-body"></div>';
    p.querySelector('#p3p-x').addEventListener('click', function () { closePanel(); });
    if (fn) fn(p.querySelector('#p3p-body'));
    else p.querySelector('#p3p-body').innerHTML = '<div class="p3p-empty">준비 중이에요</div>';
  }
  /* 내 상태 — 남녀 주인공·메타몽 일러스트 초상과 진행 상황 */
  function heroPortraitArt(dt) {
    if (window.HEROIMG) {
      if (dt) return HEROIMG.ditto || HEROIMG.pokopiaGirl;
      if (HEROIMG.pokopiaArt) return HEROIMG.pokopiaArt(PS.gender);
    }
    return 'assets/chars/pokopia_girl.webp';
  }
  function panelProfile(body) {
    body.innerHTML = '';
    const dt = dittoFormOn();
    const card = el('div', 'p3p-herocard' + (dt ? ' ditto' : ''));
    card.innerHTML =
      '<div class="pic"><img src="' + heroPortraitArt(dt) + '" alt=""></div>' +
      '<div class="meta"><b>' + esc(PS.playerName) + '</b>' +
      '<span>' + (dt ? '🟣 메타몽 본모습' : (PS.gender === '남' ? '👦 남자 주인공' : '👧 여자 주인공')) + '</span>' +
      '<span>Lv.' + PS.level + ' · 🪙 ' + fmt(PS.coins) + '</span>' +
      '<span>🏝️ ' + esc(PS.islandName) + '</span></div>';
    body.appendChild(card);
    const L = learned();
    const learnedN = Object.keys(L).length;
    body.appendChild(el('div', 'p3p-info', '🟣 메타몽 포인트 <b>' + (PS.ditto.pts || 0) + '</b> · ✨ 배운 기술 <b>' + learnedN + '</b>/' + Object.keys(SKILL_DEF).length));
    if (learnedN) {
      const chips = el('div', 'p3p-fxchips');
      Object.keys(L).forEach(function (k) {
        const d = SKILL_DEF[k];
        if (d) chips.appendChild(el('span', 'p3p-fxchip', d.icon + ' ' + d.name));
      });
      body.appendChild(chips);
    }
    const row = el('div', 'p3p-tools');
    const b1 = el('button', 'btn primary wide', dt ? '🧑 사람 모습으로 변신' : '🟣 메타몽 본모습으로');
    b1.addEventListener('click', function () { toggleDitto(); renderPanel(); });
    row.appendChild(b1);
    body.appendChild(row);
    const b2 = el('button', 'btn wide', '🎨 꾸미기 — 성별·이름·머리색');
    b2.addEventListener('click', function () { closePanel(); togglePanel('custom'); });
    body.appendChild(b2);
    body.appendChild(el('div', 'p3p-note', '기술을 쓰면 메타몽 몸의 일부가 그 기술의 포켓몬처럼 변신해요 — 풀·물·바위·불꽃·전기·활공'));
  }
  /* ══════════ 26차 · 상태창 ══════════
     레벨·누적 경험치·다음 레벨까지 남은 경험치와 HP/공격/방어, 상태이상,
     채용(친구) 가능 수·가공/분류 중인 일까지 한 화면에서 본다. */
  function bestSkillStar() {
    try {
      const L = learned();
      let best = 0, name = '';
      Object.keys(L).forEach(function (k) { const l = skillLv(k); if (l > best) { best = l; name = (SKILL_DEF[k] || {}).name || k; } });
      return best ? ('★' + best + ' ' + name) : '아직 없음';
    } catch (e) { return '—'; }
  }
  function heroStatBlock() {
    const lv = PS.level || 1;
    const need = needExp(lv);
    const exp = PS.exp || 0;
    const L = learned();
    const skills = Object.keys(L).length;
    const atk = 12 + lv * 3 + skills * 2;
    const def = 8 + lv * 2 + Math.floor((PS.houseFloors || 1) * 2);
    const hp = PS.hp || PS.maxHp || 100;
    return {
      lv: lv, exp: exp, need: Math.max(0, need - exp), needAll: need,
      pct: Math.max(0, Math.min(100, Math.round(exp / Math.max(1, need) * 100))),
      hp: hp, maxHp: PS.maxHp || 100, atk: atk, def: def, skills: skills,
      status: PS.status, cap: hireCap(), hired: hiredList().length,
      jobs: jobList().length, stamina: Math.round(PS.stamina || 0)
    };
  }
  function panelStatus(body) {
    body.innerHTML = '';
    const b = heroStatBlock();
    const card = el('div', 'p3p-herocard');
    card.innerHTML =
      '<div class="pic"><img src="' + heroPortraitArt(dittoFormOn()) + '" alt=""></div>' +
      '<div class="meta"><b>' + esc(PS.playerName) + ' <span style="font-size:12px;color:#7A6A9A">Lv.' + b.lv + '</span></b>' +
      '<span>' + (dittoFormOn() ? '🟣 메타몽 본모습' : (PS.gender === '남' ? '👦 남자 주인공' : '👧 여자 주인공')) + ' · ' + esc(PS.islandName) + '</span>' +
      '<span>누적 경험치 <b>' + fmt(b.exp) + '</b> / ' + fmt(b.needAll) + '</span>' +
      '<span>다음 레벨까지 <b>' + fmt(b.need) + '</b> 남음</span></div>';
    body.appendChild(card);
    const bar = el('div', 'p3p-expbar');
    bar.innerHTML = '<i style="width:' + b.pct + '%"></i><em>' + b.pct + '%</em>';
    body.appendChild(bar);
    const g = el('div', 'p3p-list');
    [['❤️ 체력', b.hp + ' / ' + b.maxHp], ['⚔️ 공격', b.atk], ['🛡️ 방어', b.def],
     ['⚡ 기력', b.stamina + ' / 100'], ['✨ 기술', b.skills + '개 · 최고 ' + bestSkillStar()],
     ['👥 친구 채용', b.hired + ' / ' + b.cap + ' (Lv.' + b.lv + ' 기준)'],
     ['🛠️ 맡긴 일', b.jobs + '건']].forEach(function (r) {
      const row = el('div', 'p3p-row');
      row.innerHTML = '<span class="ic">' + r[0].split(' ')[0] + '</span><div class="tx"><b>' + r[0].replace(/^\S+\s/, '') + '</b></div><span class="p3p-note">' + esc(String(r[1])) + '</span>';
      g.appendChild(row);
    });
    const st = el('div', 'p3p-row');
    st.style.background = b.status ? '#FFF0F2' : '#F2F8F2';
    st.innerHTML = '<span class="ic">' + (b.status ? (b.status.icon || '🤕') : '✅') + '</span><div class="tx"><b>상태이상</b><small>' +
      (b.status ? esc(b.status.name) + ' — 머리 위 표시가 떠 있어요. 약을 먹으면 사라져요' : '지금은 몸이 멀쩡해요') + '</small></div>' +
      (b.status ? '<button class="p3p-buy">💊 약 먹기</button>' : '');
    if (b.status) st.querySelector('button').addEventListener('click', function () { cureStatus(); renderPanel(); });
    g.appendChild(st);
    body.appendChild(g);
    const row = el('div', 'p3p-tools');
    const b1 = el('button', 'btn wide', '✨ 기술 보기');
    b1.addEventListener('click', function () { closePanel(); togglePanel('skill'); });
    const b2 = el('button', 'btn wide', '🎨 꾸미기');
    b2.addEventListener('click', function () { closePanel(); togglePanel('custom'); });
    row.appendChild(b1); row.appendChild(b2);
    body.appendChild(row);
    body.appendChild(el('div', 'p3p-note', '경험치는 문제를 맞히거나 채집·제작·대화로 쌓여요. 레벨이 오르면 친구를 더 채용하고, 더 큰 집·요리·배가 열려요.'));
  }

  /* ══════════ 26차 · 사진찍기 — 지금 3D 장면을 PNG로 저장 ══════════ */
  const PHOTO_MAX = 8;
  function album() { if (!Array.isArray(PS.album)) PS.album = []; return PS.album; }
  function takePhoto() {
    if (!G || G.fallback || !G.renderer || !THREE) return toast('지금은 사진을 찍을 수 없어요');
    try {
      const src = G.renderer.domElement;
      const w = 640, h = Math.max(1, Math.round(w * (src.height || 9) / (src.width || 16)));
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
      /* WebGL은 아래부터 읽으므로 위아래를 뒤집어 담는다 */
      for (let y = 0; y < h; y++) {
        const srow = (h - 1 - y) * w * 4, drow = y * w * 4;
        img.data.set(buf.subarray(srow, srow + w * 4), drow);
      }
      cx.putImageData(img, 0, 0);
      const url = cv.toDataURL('image/jpeg', 0.82);
      const list = album();
      list.unshift({ t: Date.now(), url: url, island: PS.islandName || '' });
      while (list.length > PHOTO_MAX) list.pop();
      saveState();
      const a = document.createElement('a');
      const d = new Date();
      const stamp = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '_' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + String(d.getSeconds()).padStart(2, '0');
      a.href = url; a.download = '포코피아_' + stamp + '.jpg';
      document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 400);
      const fl = el('div', 'p3-photoflash'); stage.appendChild(fl);
      setTimeout(function () { fl.remove(); }, 460);
      SND.tap && SND.tap();
      toast('📷 사진을 찍었어요 — 앨범과 다운로드에 저장했어요');
    } catch (e) {
      toast('사진을 저장하지 못했어요');
    }
  }
  function panelAlbum(body) {
    body.innerHTML = '';
    const list = album();
    if (!list.length) { body.innerHTML = '<div class="p3p-empty">아직 찍은 사진이 없어요.<br>화면 아래 📷 버튼을 누르면 지금 장면이 사진으로 저장돼요.</div>'; return; }
    body.appendChild(el('div', 'p3p-info', '🖼️ 최근 사진 <b>' + list.length + '</b> / ' + PHOTO_MAX + '장 · 기기에도 JPG로 저장돼요'));
    const grid = el('div', 'p3p-grid');
    list.forEach(function (ph) {
      const c = el('button', 'p3p-item');
      c.innerHTML = '<span class="ic" style="width:100%;height:64px;border-radius:8px;overflow:hidden;display:block"><img src="' + ph.url + '" alt="" style="width:100%;height:100%;object-fit:cover"></span>';
      c.addEventListener('click', function () {
        showDialog('🖼️ 사진', '<img src="' + ph.url + '" alt="" style="width:100%;border-radius:10px">', [
          { label: '💾 다시 저장', run: function () {
            const a = document.createElement('a'); a.href = ph.url; a.download = '포코피아_사진.jpg';
            document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 400);
            toast('사진을 다시 저장했어요');
          } },
          { label: '🗑️ 지우기', run: function () {
            const i = list.indexOf(ph); if (i >= 0) list.splice(i, 1);
            saveState(); closeDialog(); renderPanel();
          } },
          { label: '닫기', run: closeDialog }]);
      });
      grid.appendChild(c);
    });
    body.appendChild(grid);
  }

  /* ══════════ 26차 · 기술로 재료 가공 ══════════
     점토+점화=벽돌 · 깡통+분쇄=철광석 · 나무+풀베기=목재 · 돌+바위깨기=석재 · 모래+점화=유리 …
     33차 — 물 타입(물대포) 가공: 진흙 · 젖은 점토 · 소금 · 이끼 낀 돌.
       n: 한 번에 만드는 기본 개수(기술 ★단계가 오르면 더 늘어난다) */
  const PROCESS = [
    { id: 'brick', out: '벽돌', icon: '🧱', need: { '점토': 2 }, skill: 'fire', desc: '점토 2 + 점화' },
    { id: 'iron', out: '철광석', icon: '⛏️', need: { '깡통': 2 }, skill: 'crush', desc: '깡통 2 + 바위깨기' },
    { id: 'lumber', out: '목재', icon: '🪵', need: { '나무': 1 }, skill: 'cut', desc: '나무 1 + 풀베기' },
    { id: 'timber', out: '단단한 목재', icon: '🪵', need: { '단단한 나무': 1 }, skill: 'cut', desc: '단단한 나무 1 + 풀베기' },
    { id: 'stone', out: '석재', icon: '🪨', need: { '돌': 2 }, skill: 'crush', desc: '돌 2 + 바위깨기' },
    { id: 'glass', out: '유리', icon: '🔷', need: { '모래': 2 }, skill: 'fire', desc: '모래 2 + 점화' },
    { id: 'charcoal', out: '숯', icon: '⚫', need: { '나뭇가지': 3 }, skill: 'fire', desc: '나뭇가지 3 + 점화' },
    { id: 'sawdust', out: '톱밥', icon: '🌾', need: { '나뭇가지': 2 }, skill: 'cut', desc: '나뭇가지 2 + 풀베기' },
    { id: 'wire', out: '철사', icon: '🧵', need: { '철광석': 1 }, skill: 'crush', desc: '철광석 1 + 바위깨기' },
    { id: 'crystal', out: '수정', icon: '💎', need: { '모래': 3, '숯': 1 }, skill: 'fire', desc: '모래 3 + 숯 1 + 점화' },
    /* — 물 타입 전용(물대포) — */
    { id: 'mud', out: '진흙', icon: '🟫', need: { '점토': 1, '모래': 1 }, skill: 'water', n: 2, desc: '점토 1 + 모래 1 + 물대포' },
    { id: 'wetclay', out: '젖은 점토', icon: '🟤', need: { '점토': 2 }, skill: 'water', n: 2, desc: '점토 2 + 물대포' },
    { id: 'salt', out: '소금', icon: '🧂', need: { '모래': 2 }, skill: 'water', desc: '모래 2 + 물대포' },
    { id: 'mossstone', out: '이끼 낀 돌', icon: '🪨', need: { '돌': 1, '풀': 2 }, skill: 'water', desc: '돌 1 + 풀 2 + 물대포' }
  ];
  /* ══════════ 26차 · 토목공사 & 건축 ══════════
     · 토목: 칸별로 물↔땅, 절벽/평지, 바닥재(잔디·흙·모래·돌길)를 바꾼다(레벨에 따라 해금).
     · 건축: 안내소·박물관·상점·의상실을 뺀 모든 건물을 신축·외형 교체·증축·색 변경할 수 있고,
       모양마다 필요한 재료와 걸리는 시간이 다르다. */
  const TERRA_BRUSH = {
    land: { name: '🌱 물→육지', t: T.GRASS, h: 'land', lv: 6 },
    water: { name: '🌊 육지→물', t: T.SEA, h: 'water', lv: 8 },
    cliff: { name: '⛰️ 절벽(높이 +2)', t: null, h: 'up', lv: 12 },
    flat: { name: '🟩 평지(높이 낮춤)', t: null, h: 'down', lv: 4 },
    grass: { name: '🟩 잔디 바닥', t: T.GRASS, h: 'same', lv: 4 },
    dirt: { name: '🟫 흙 바닥', t: T.FARM, h: 'same', lv: 4 },
    sand: { name: '🏖️ 모래 바닥', t: T.SAND, h: 'same', lv: 4 },
    stone: { name: '🪨 돌길 바닥', t: T.PATH, h: 'same', lv: 4 }
  };
  /* 27차 — 건축 종류를 5종 → 20종으로 4배 확장.
     별·하트·달·원뿔·나비·꽃잎·구름·버섯처럼 귀여운 모양을 실제 3D 메쉬로 짓는다.
     모양마다 재료·난이도·소요 시간이 다르다(hard 가 높을수록 재료·시간이 늘어난다). */
  const BUILD_STYLES = [
    { id: 'leaf', name: '🍃 나뭇잎집', color: '#CFE8C0', roof: '#4FA86B', shape: 'dome', lv: 2,
      mats: { '나뭇잎': 30, '나뭇가지': 30, '진흙': 30 }, secs: 40, hard: 1 },
    { id: 'log', name: '🪵 통나무집', color: '#E8D0A8', roof: '#B06A3A', shape: 'gable', lv: 5,
      mats: { '목재': 25, '나무': 20, '나뭇잎': 10 }, secs: 60, hard: 2 },
    { id: 'brick', name: '🧱 벽돌집', color: '#E8C0A8', roof: '#8A4A3A', shape: 'box', lv: 8,
      mats: { '벽돌': 20, '석재': 15, '진흙': 10 }, secs: 80, hard: 3 },
    { id: 'glass', name: '🔷 유리온실', color: '#DDF2FA', roof: '#8AC8E0', shape: 'round', lv: 12,
      mats: { '유리': 20, '철광석': 10, '목재': 10 }, secs: 100, hard: 4 },
    { id: 'stone', name: '🪨 돌집', color: '#D8D2C8', roof: '#7A7468', shape: 'box', lv: 15,
      mats: { '석재': 25, '돌': 30, '벽돌': 10 }, secs: 120, hard: 5 },
    { id: 'star', name: '⭐ 별집', color: '#FFF2C8', roof: '#E8B84A', shape: 'star', lv: 6,
      mats: { '목재': 15, '나뭇잎': 12, '진흙': 10 }, secs: 55, hard: 2 },
    { id: 'heart', name: '💗 하트집', color: '#F8D8E4', roof: '#E8749A', shape: 'heart', lv: 7,
      mats: { '목재': 16, '진흙': 12, '나뭇잎': 10 }, secs: 60, hard: 2 },
    { id: 'moon', name: '🌙 달집', color: '#E8E4F8', roof: '#8A7AC8', shape: 'moon', lv: 9,
      mats: { '석재': 12, '유리': 8, '철광석': 6 }, secs: 85, hard: 3 },
    { id: 'cone', name: '⛺ 원뿔집', color: '#F8E0C0', roof: '#C8804A', shape: 'cone', lv: 5,
      mats: { '나무': 18, '나뭇잎': 16, '진흙': 10 }, secs: 50, hard: 2 },
    { id: 'butterfly', name: '🦋 나비집', color: '#F2E2FA', roof: '#B07AD0', shape: 'butterfly', lv: 11,
      mats: { '목재': 14, '유리': 10, '나뭇잎': 14 }, secs: 95, hard: 3 },
    { id: 'petal', name: '🌸 꽃잎집', color: '#FCE4EC', roof: '#E88AA8', shape: 'petal', lv: 10,
      mats: { '나뭇잎': 22, '진흙': 14, '목재': 10 }, secs: 90, hard: 3 },
    { id: 'cloud', name: '☁️ 구름집', color: '#EAF4FC', roof: '#9AC8E8', shape: 'cloud', lv: 13,
      mats: { '유리': 14, '석재': 10, '철광석': 8 }, secs: 105, hard: 4 },
    { id: 'mushroom', name: '🍄 버섯집', color: '#F2E0D0', roof: '#D85A4A', shape: 'mushroom', lv: 8,
      mats: { '진흙': 18, '나무': 12, '나뭇잎': 12 }, secs: 70, hard: 3 },
    { id: 'candy', name: '🍬 사탕집', color: '#FCE8F0', roof: '#E86A8A', shape: 'cyl', lv: 14,
      mats: { '벽돌': 14, '유리': 10, '진흙': 10 }, secs: 110, hard: 4 },
    { id: 'tower', name: '🗼 탑집', color: '#E8ECF4', roof: '#6A7AA8', shape: 'cyl', lv: 18,
      mats: { '석재': 24, '벽돌': 16, '철광석': 12 }, secs: 150, hard: 5 },
    { id: 'igloo', name: '🧊 이글루', color: '#F2FAFF', roof: '#BFE4F5', shape: 'dome', lv: 16,
      mats: { '석재': 18, '유리': 12, '진흙': 14 }, secs: 130, hard: 4 },
    { id: 'greenhouse', name: '🌿 온실집', color: '#E2F6E2', roof: '#5AA86A', shape: 'round', lv: 17,
      mats: { '유리': 24, '철광석': 12, '나뭇잎': 20 }, secs: 140, hard: 4 },
    { id: 'cottage', name: '🏡 오두막', color: '#F6E6D2', roof: '#B87A4A', shape: 'gable', lv: 4,
      mats: { '나무': 14, '목재': 10, '나뭇잎': 8 }, secs: 45, hard: 1 },
    { id: 'treehouse', name: '🌳 나무집', color: '#D8E8C8', roof: '#4A8A4A', shape: 'gable', lv: 20,
      mats: { '나무': 26, '목재': 22, '나뭇잎': 24 }, secs: 160, hard: 5 },
    { id: 'shell', name: '🐚 조개집', color: '#FCF2E8', roof: '#E8B8A0', shape: 'round', lv: 22,
      mats: { '석재': 20, '유리': 16, '벽돌': 10 }, secs: 170, hard: 5 },
    /* 33차 — 물 타입 가공 재료로 짓는 집(진흙·젖은 점토 / 이끼 낀 돌) */
    { id: 'mudhut', name: '🛖 진흙집', color: '#D8B98C', roof: '#8A6A48', shape: 'dome', lv: 3,
      mats: { '진흙': 24, '젖은 점토': 10, '나무': 10 }, secs: 40, hard: 1 },
    { id: 'moss', name: '🌿 이끼집', color: '#CFE0C8', roof: '#5E8E5A', shape: 'round', lv: 9,
      mats: { '이끼 낀 돌': 16, '목재': 8, '진흙': 8 }, secs: 80, hard: 2 }
  ];
  const BUILD_COLORS = [['', '기본'], ['#F2D9B0', '크림'], ['#F6D8EA', '분홍'], ['#DDE8F2', '하늘'], ['#E8F0D8', '연두'], ['#E8D8F0', '보라'], ['#F8E8C0', '노랑']];
  function editableBuilding(b) {
    return b && ['info', 'museum', 'shop', 'boutique', 'plaza'].indexOf(b.kind) < 0;
  }
  function nearEditable() {
    const b = nearBuilding();
    if (b && editableBuilding(b)) return b;
    let best = null, bd = 9;
    W.buildings.forEach(function (x) {
      if (!editableBuilding(x)) return;
      const d = Math.hypot(P.pos.x - x.cx, P.pos.z - x.cy);
      if (d < bd) { bd = d; best = x; }
    });
    return best;
  }
  function buildJobLeft() {
    const j = PS.buildJob;
    if (!j) return null;
    const left = Math.max(0, Math.ceil((j.endAt - Date.now()) / 1000));
    return { left: left, total: Math.max(1, Math.round((j.endAt - j.startAt) / 1000)), title: j.title };
  }
  function terraform(brushId) {
    const br = TERRA_BRUSH[brushId]; if (!br) return;
    if ((PS.level || 1) < br.lv) return toast('🔒 이 공사는 Lv.' + br.lv + '부터 할 수 있어요');
    if (INT.open) return toast('실내에서는 토목공사를 할 수 없어요');
    const bx = Math.floor(P.pos.x), bz = Math.floor(P.pos.z);
    let n = 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const x = bx + dx, z = bz + dz;
      const i = W.at(x, z); if (i < 0) continue;
      const base = Math.max(SEA + 0.4, W.h[i]);
      let t = W.type[i], h = W.h[i];
      if (br.t != null) t = br.t;
      if (br.h === 'water') { t = T.SEA; h = SEA - 0.9; }
      else if (br.h === 'land') { if (t === T.SEA || t === T.DEEP || t === T.RIVER || t === T.LAKE) t = T.GRASS; h = Math.max(SEA + 0.5, h); }
      else if (br.h === 'up') h = base + 2.0;
      else if (br.h === 'down') h = Math.max(SEA + 0.35, base - 2.0);
      W.type[i] = t; W.h[i] = h;
      /* 기록 — 세계를 다시 만들어도 유지 */
      PS.terra = (PS.terra || []).filter(function (e) { return !(e.x === x && e.y === z); });
      PS.terra.push({ x: x, y: z, t: t, h: Math.round(h * 100) / 100 });
      n++;
    }
    /* 지형 메시 다시 만들기 */
    try {
      TCH.forEach(function (mesh) { if (terrainGroup) terrainGroup.remove(mesh); if (mesh.geometry) mesh.geometry.dispose(); });
      TCH.clear();
      buildTerrainNow(P.pos.x, P.pos.z);
      updateTerrain(P.pos.x, P.pos.z, true);
    } catch (e) { }
    PS.stats.built = (PS.stats.built || 0) + 1;
    addExp(10); saveState();
    toast('🚧 ' + br.name + ' — ' + n + '칸을 바꿨어요');
  }
  function findBuilding(id) { return W.buildings.find(function (b) { return b.id === id; }); }
  function defaultState_edits(id) { if (!PS.edits) PS.edits = {}; return PS.edits[id] || (PS.edits[id] = {}); }
  function beginBuild(kind, data, title, mats, secs) {
    if (PS.buildJob) return toast('🏗️ 이미 공사 중이에요 — 완성될 때까지 기다려요 (' + buildJobLeft().left + '초)');
    if (!Object.keys(mats || {}).every(function (k) { return countItem(k) >= mats[k]; })) {
      return toast('재료가 부족해요 — ' + Object.keys(mats || {}).map(function (k) { return k + ' ' + mats[k]; }).join(' · '));
    }
    Object.keys(mats).forEach(function (k) { removeItem(k, mats[k]); });
    PS.buildJob = { kind: kind, data: data, title: title, startAt: Date.now(), endAt: Date.now() + secs * 1000 };
    saveState();
    /* 화면 루프가 느려지거나 탭이 잠깐 가려져도 제때 완성되도록 타이머도 함께 건다 */
    clearTimeout(beginBuild.tm);
    beginBuild.tm = setTimeout(function () { try { applyBuildJob(); } catch (e) { } }, secs * 1000 + 80);
    toast('🏗️ ' + title + ' 시작! 약 ' + secs + '초 걸려요');
  }
  /* 29차 — 건물을 새로 짓거나 늘리면 그 앞마당의 나무·바위·풀숲을 비운다
     (세계를 만들 때는 W.inEntry 로 비우지만, 나중에 지은 집은 이미 서 있기 때문) */
  function clearEntryProps(b) {
    if (!b) return 0;
    const fz = b.cy + (b.h * 0.86) / 2;
    const hw = (b.w * 0.86) / 2 + 1.9;
    const x0 = b.cx - hw, x1 = b.cx + hw, z0 = fz - 0.6, z1 = fz + 3.6;
    let n = 0;
    ['t', 'r', 'b'].forEach(function (kind) {
      const arr = propList(kind) || [];
      for (let i = 0; i < arr.length; i++) {
        const p = arr[i];
        if (!p || p.x < x0 || p.x > x1 || p.y < z0 || p.y > z1) continue;
        try { propShow(kind, i, true); } catch (e) { }
        const G2 = goneState();
        if (G2 && G2[kind]) G2[kind][i] = Date.now() + 1000 * 60 * 60 * 24 * 365;
        n++;
      }
    });
    return n;
  }
  function applyBuildJob() {
    const j = PS.buildJob; if (!j) return;
    clearTimeout(beginBuild.tm);
    PS.buildJob = null;
    try {
      if (j.kind === 'new') {
        const d = j.data;
        PS.town = PS.town || [];
        PS.town.push(d);
        const bx = Math.round(CX + d.x * SC), by = Math.round(CY + d.y * SC);
        const bw = Math.max(3, Math.round(d.w * 1.15)), bh = Math.max(3, Math.round(d.h * 1.15));
        flattenArea(bx, by, bw + 2, bh + 2, 4.0);
        for (let yy = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++) {
          const i = W.at(bx + xx, by + yy); if (i >= 0) W.type[i] = T.PATH;
        }
        W.buildings.push({ id: d.id, name: d.name, kind: 'custom', x: d.x, y: d.y, w: bw, h: bh,
          color: d.color, roof: d.roof, icon: '🏠', shape: d.shape, tx: bx, ty: by, cx: bx + bw / 2, cy: by + bh / 2 });
        /* 새 건물도 지나갈 수 없게 막는다 */
        for (let yy = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++) {
          const i = W.at(bx + xx, by + yy); if (i >= 0) W.block[i] = 1;
        }
        flattenArea(bx - 1, by + bh, bw + 2, 2, 4.0);  /* 앞마당 */
        clearEntryProps({ cx: bx + bw / 2, cy: by + bh / 2, w: bw, h: bh });
      } else if (j.kind === 'expand') {
        const b = findBuilding(j.data.id);
        if (b) {
          const e = PS.edits[b.id] || (PS.edits[b.id] = {});
          const nw = Math.round(b.w / 1.15) + 1, nh = Math.round(b.h / 1.15) + 1;
          e.w = nw; e.h = nh;
          const bw = Math.max(3, Math.round(nw * 1.15)), bh = Math.max(3, Math.round(nh * 1.15));
          b.tx = Math.round(b.cx - bw / 2); b.ty = Math.round(b.cy - bh / 2);
          b.w = bw; b.h = bh; b.cx = b.tx + bw / 2; b.cy = b.ty + bh / 2;
          flattenArea(b.tx, b.ty, bw + 2, bh + 2, 4.0);
          for (let yy = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++) {
            const i = W.at(b.tx + xx, b.ty + yy); if (i >= 0) W.type[i] = T.PATH;
          }
          clearEntryProps(b);
        }
      } else if (j.kind === 'style') {
        const b = findBuilding(j.data.id);
        if (b) {
          const st = BUILD_STYLES.find(function (x) { return x.id === j.data.style; }) || {};
          b.shape = st.shape || b.shape; b.roof = st.roof || b.roof;
          if (j.data.color) b.color = j.data.color;
          const e = PS.edits[b.id] || (PS.edits[b.id] = {});
          e.shape = b.shape; e.roof = b.roof; if (j.data.color) e.color = j.data.color;
          clearEntryProps(b);
        }
      }
      rebuildBuildings();
      buildSolids();
      PS.stats.built = (PS.stats.built || 0) + 1;
      addExp(40); saveState();
      SND.win && SND.win();
      toast('🏗️ ' + j.title + ' 완성!');
      try { autoFace('happy', 2600); } catch (e) { }
      if (curPanel === 'build') renderPanel();
    } catch (e) { }
    saveState();
  }
  function buildTick() {
    if (!PS.buildJob) return;
    if (Date.now() >= (PS.buildJob.endAt || 0)) applyBuildJob();
  }
  function panelBuild(body) {
    body.innerHTML = '';
    let tab = 'terra';
    const draw = function () {
      body.innerHTML = '';
      const bar = el('div', 'p3p-tools');
      bar.innerHTML = '<button class="p3p-tab' + (tab === 'terra' ? ' on' : '') + '" data-t="terra">⛰️ 토목공사</button>' +
        '<button class="p3p-tab' + (tab === 'bld' ? ' on' : '') + '" data-t="bld">🏠 건축</button>';
      bar.querySelectorAll('[data-t]').forEach(function (b) {
        b.onclick = function () { tab = b.dataset.t; draw(); };
      });
      body.appendChild(bar);
      const jb = buildJobLeft();
      if (jb) {
        const box = el('div', 'p3p-info');
        box.style.background = '#FFF6E0';
        box.innerHTML = '🏗️ <b>' + esc(jb.title) + '</b> 공사 중 — 남은 시간 <b>' + jb.left + '초</b> / ' + jb.total + '초';
        const pb = el('div', 'p3p-expbar');
        pb.innerHTML = '<i style="width:' + Math.round((1 - jb.left / jb.total) * 100) + '%"></i><em>' + Math.round((1 - jb.left / jb.total) * 100) + '%</em>';
        body.appendChild(box); body.appendChild(pb);
      }
      if (tab === 'terra') {
        body.appendChild(el('div', 'p3p-info', '⛰️ <b>토목공사</b> — 내 앞 3×3칸의 물길·높낮이·바닥재를 바꿔요. 레벨이 오르면 더 큰 공사가 열려요.'));
        const g = el('div', 'p3p-tools');
        Object.keys(TERRA_BRUSH).forEach(function (k) {
          const br = TERRA_BRUSH[k];
          const can = (PS.level || 1) >= br.lv;
          const b = el('button', 'p3p-tab' + (can ? '' : ''), br.name + (can ? '' : ' 🔒Lv.' + br.lv));
          b.onclick = function () { if (!can) return toast('🔒 Lv.' + br.lv + '부터 열려요'); terraform(k); };
          g.appendChild(b);
        });
        body.appendChild(g);
        body.appendChild(el('div', 'p3p-note', '공사한 칸은 저장돼요. 물로 바꾸면 헤엄쳐 건너거나 다리를 놓아야 해요.'));
      } else {
        /* 신축 */
        body.appendChild(el('div', 'p3p-sec', '🆕 새로 짓기 — 내 앞 빈 땅'));
        const g0 = el('div', 'p3p-list');
        BUILD_STYLES.forEach(function (st) {
          const row = el('div', 'p3p-row');
          const matTxt = Object.keys(st.mats).map(function (k) { return k + ' ' + st.mats[k]; }).join(' · ');
          const lvOK = (PS.level || 1) >= st.lv;
          row.innerHTML = '<span class="ic">' + st.name.split(' ')[0] + '</span><div class="tx"><b>' + st.name + (lvOK ? '' : ' 🔒Lv.' + st.lv) + '</b><small>' +
            matTxt + ' · 약 ' + st.secs + '초</small></div><button class="p3p-buy"' + (lvOK ? '' : ' disabled') + '>짓기</button>';
          if (lvOK) row.querySelector('button').addEventListener('click', function () {
            const spot = nearestFreeGround(P.pos.x + 4, P.pos.z + 2);
            if (!spot) return toast('지을 빈 땅이 없어요');
            const dx = (spot.x - CX) / SC, dy = (spot.y - CY) / SC;
            const scale = 1 + Math.round((st.hard - 1) * 0.25);
            const mats = {};
            Object.keys(st.mats).forEach(function (k) { mats[k] = st.mats[k] * scale; });
            const data = { id: 'town' + Date.now(), name: st.name.replace(/^\S+\s/, '') + ' 건물', x: Math.round(dx * 10) / 10, y: Math.round(dy * 10) / 10,
              w: 4, h: 4, color: st.color, roof: st.roof, shape: st.shape };
            /* 12번 — 모양·크기·난이도에 따라 소요 시간이 다르다 */
            /* 26차 28번 — 건축 기술 ★단계가 높으면 공사가 빨라진다 */
            const bMul = 1 - (skillLv('build') - 1) * 0.08;
            const secs = Math.max(8, Math.round(st.secs * scale * bMul));
            beginBuild('new', data, st.name + ' 신축', mats, secs);
            draw();
          });
          g0.appendChild(row);
        });
        body.appendChild(g0);
        /* 기존 건물 고치기 */
        const b = nearEditable();
        body.appendChild(el('div', 'p3p-sec', '🔧 가까운 건물 고치기'));
        if (!b) {
          body.appendChild(el('div', 'p3p-empty', '고칠 건물 근처로 가 보세요 (안내소·박물관·상점·의상실은 고칠 수 없어요)'));
        } else {
          const info = el('div', 'p3p-info', '지금 가까운 건물: <b>' + esc(b.name) + '</b> · 크기 ' + b.w + '×' + b.h + ' · 색 ' + (b.color || '기본'));
          body.appendChild(info);
          const g1 = el('div', 'p3p-tools');
          const lvOK = (PS.level || 1) >= 3;
          const ex = el('button', 'p3p-tab', '➕ 증축 (+1칸)');
          ex.onclick = function () {
            beginBuild('expand', { id: b.id }, b.name + ' 증축', { '목재': 10, '석재': 6, '나무': 8 }, 60 + Math.round((b.w + b.h) * 2));
            draw();
          };
          g1.appendChild(ex);
          BUILD_STYLES.forEach(function (st) {
            const sb = el('button', 'p3p-tab', st.name + ' 외형');
            sb.onclick = function () {
              if ((PS.level || 1) < st.lv) return toast('🔒 Lv.' + st.lv + '부터 바꿀 수 있어요');
              beginBuild('style', { id: b.id, style: st.id }, b.name + ' 외형 교체', st.mats, Math.round(st.secs * 0.8));
              draw();
            };
            g1.appendChild(sb);
          });
          body.appendChild(g1);
          const cg = el('div', 'p3p-tools');
          BUILD_COLORS.forEach(function (c) {
            const cb = el('button', 'p3p-tab', c[1]);
            if (c[0]) cb.style.borderLeft = '8px solid ' + c[0];
            cb.onclick = function () {
              b.color = c[0] || '#F2D9B0';
              const e = PS.edits[b.id] || (PS.edits[b.id] = {});
              e.color = b.color;
              rebuildBuildings(); buildSolids(); saveState();
              toast('🎨 ' + b.name + ' 색을 ' + c[1] + '(으)로 바꿨어요');
              draw();
            };
            cg.appendChild(cb);
          });
          body.appendChild(el('div', 'p3p-sec', '🎨 색 바꾸기'));
          body.appendChild(cg);
          const ib = el('button', 'btn wide', '🎨 실내 인테리어 꾸미기');
          ib.onclick = function () {
            if (b.kind === 'vhome') { closePanel(true); enterInterior('vhome:' + b.slot); }
            else if (INT_SPEC[b.kind]) { closePanel(true); enterInterior(b.kind); }
            else toast('이 건물은 실내 꾸미기를 할 수 없어요');
          };
          body.appendChild(ib);
        }
        body.appendChild(el('div', 'p3p-note', '재료는 기술 가공(점화·풀베기·바위깨기·물대포 — 포켓몬 타입별)으로 만든 벽돌·목재·석재·유리·진흙이 쓰여요.'));
      }
    };
    draw();
  }

  /* 31차 — 가공은 포켓몬의 집 안에서, 그 집 주인이 가진 가공 기술로만.
     32차 — 가공 기술은 '타입'으로 정한다(가공은 포켓몬 타입별로 하는 게 맞다).
     33차 — 물 타입도 가공을 한다(물대포). 물을 부어 반죽하고 진흙을 만든다.
       · 열을 내는 타입 — 불꽃·전기·드래곤 → 점화
       · 자르고 다듬는 타입 — 풀·벌레·노말·악·비행 → 풀베기
       · 부수고 캐는 타입 — 바위·땅·강철·격투 → 바위깨기
       · 물을 다루는 타입 — 물 → 물대포 (진흙·젖은 점토·소금·이끼 낀 돌)
       · 얼음·독·에스퍼·고스트·페어리 → 네 가공과 맞지 않아 집에서 가공 없음 */
  var TYPE_PROCESS = {
    '불꽃': 'fire', '전기': 'fire', '드래곤': 'fire',
    '풀': 'cut', '벌레': 'cut', '노말': 'cut', '악': 'cut', '비행': 'cut',
    '바위': 'crush', '땅': 'crush', '강철': 'crush', '격투': 'crush',
    '물': 'water'
  };
  /* 도감마다 타입 이름이 다르다(포코피아 '페어리' · 바이올렛 '요정') — 하나로 맞춘다 */
  var TYPE_ALIAS = { '요정': '페어리', '페어리': '페어리' };
  var TYPE_NO_PROCESS = '얼음·독·에스퍼·고스트·페어리';
  function typeCanon(t) { return TYPE_ALIAS[t] || t; }
  var MON_TYPE_FALLBACK = {
    naoha: ['풀'], narote: ['풀'], mascana: ['풀'],
    twater: ['불꽃'], aktwer: ['불꽃'], raudborn: ['불꽃'],
    kuwass: ['물'], akuwass: ['물'], weinival: ['물']
  };
  function monTypeOf(id) {
    try {
      if (MON_TYPE_FALLBACK[id]) return MON_TYPE_FALLBACK[id];
      var p = (window.POKOPIA_BY_ID || {})[id];
      if (p && p.t && p.t.length) return p.t;
      if (window.ART && ART.byId && ART.byId[id] && ART.byId[id].type) return ART.byId[id].type;
      var sp = (window.POKE_SPECIES || []).find(function (x) { return x.id === id; });
      if (sp && sp.type) return sp.type;
    } catch (e) { }
    return [];
  }
  function monProcessSkills(id) {
    var out = [];
    monTypeOf(id).forEach(function (tp) {
      var sk = TYPE_PROCESS[typeCanon(tp)];
      if (sk && out.indexOf(sk) < 0) out.push(sk);
    });
    return out;
  }
  /* 지금 들어와 있는 포켓몬의 집 — 주인 포켓몬과 그 집에서 할 수 있는 가공 */
  function processHomeNow() {
    if (!INT.open || String(INT.id || '').indexOf('vhome:') !== 0) return null;
    const slot = +String(INT.id).split(':')[1];
    const id = (PS.villagers || [])[slot];
    if (!id) return null;
    const v = VILLAGER_POOL.find(function (x) { return x.id === id; }) || {};
    return { slot: slot, id: id, name: v.name || '포켓몬', skills: monProcessSkills(id) };
  }
  function panelProcess(body) {
    body.innerHTML = '';
    const home = processHomeNow();
    body.appendChild(el('div', 'p3p-info', '🛠️ 가공은 <b>포켓몬의 집 안</b>에서만 — 그 집 주인의 <b>타입</b>에 맞는 가공만 해요.'));
    let tpTxt = '';
    if (!home) {
      body.appendChild(el('div', 'p3p-note', '⚠️ 지금은 집 밖이에요. <b>뜨아거(불꽃)·나오하(풀)·꾸왁스(물)</b> 같은 포켓몬의 집에 들어가면 그 포켓몬 타입에 맞는 가공을 할 수 있어요.<br><small>' + TYPE_NO_PROCESS + ' 타입은 네 가공과 맞지 않아 가공이 없어요.</small>'));
    } else {
      tpTxt = (monTypeOf(home.id) || []).join('·');
      const names = home.skills.map(function (k) { return (SKILL_DEF[k] ? SKILL_DEF[k].icon + SKILL_DEF[k].name : k); });
      body.appendChild(el('div', 'p3p-note', '🏠 <b>' + esc(home.name) + '의 집</b>' + (tpTxt ? ' (' + esc(tpTxt) + ' 타입)' : '') +
        ' — 이 포켓몬이 할 수 있는 가공: <b>' + (names.join(' · ') || '없음') + '</b>'));
      /* 32차 — 타입이 세 가공과 맞지 않는 집은 왜 안 되는지 분명히 알려 준다 */
      if (!home.skills.length) body.appendChild(el('div', 'p3p-note', '🔒 <b>' + esc(home.name) + '</b>' + (tpTxt ? '(' + esc(tpTxt) + ')' : '') +
        ' 타입은 점화·풀베기·바위깨기·물대포 가공을 하지 않아요 — 불꽃·풀·바위·물 계열 포켓몬의 집에서 가공해요.'));
    }
    const g = el('div', 'p3p-list');
    PROCESS.forEach(function (pr) {
      const homeOK = !!(home && home.skills.indexOf(pr.skill) >= 0);
      const have = Object.keys(pr.need).every(function (k) { return countItem(k) >= pr.need[k]; });
      const can = homeOK && have;
      const needName = SKILL_DEF[pr.skill] ? SKILL_DEF[pr.skill].name : pr.skill;
      const row = el('div', 'p3p-row');
      row.dataset.process = pr.id;
      row.innerHTML = '<span class="ic">' + pr.icon + '</span><div class="tx"><b>' + esc(pr.out) + '</b><small>' + esc(pr.desc) + ' · ' +
        (homeOK ? '✅ ' + esc(home.name) + '의 집' : (home ? (home.skills.length ? '🔒 이 집 주인은 ' + needName + ' 불가' : '🔒 ' + esc(tpTxt || '이 타입') + ' 타입은 ' + needName + ' 불가') : '🔒 ' + needName + ' 기술 포켓몬의 집에서')) +
        '</small></div><button class="p3p-buy"' + (can ? '' : ' disabled') + '>가공</button>';
      if (can) row.querySelector('button').addEventListener('click', function () {
        Object.keys(pr.need).forEach(function (k) { removeItem(k, pr.need[k]); });
        const outN = (pr.n || 1) * (1 + Math.floor((skillLv(pr.skill) - 1) / 2));
        addItem(pr.out, pr.icon, outN, {});
        PS.stats.processed = (PS.stats.processed || 0) + 1;
        addExp(8); saveState(); renderPanel();
        if (playerChar) playerChar.hold('hammer');
        playPose('craft', 0.9);
        toast('🛠️ ' + home.name + '이(가) ' + pr.out + ' ' + outN + '개를 만들었어요 (' + pr.desc + ')');
        try { autoFace('happy', 1800); } catch (e) { }
      });
      g.appendChild(row);
    });
    body.appendChild(g);
    body.appendChild(el('div', 'p3p-note', '가공한 재료(벽돌·목재·석재·유리·진흙·젖은 점토·소금·이끼 낀 돌)는 건축과 제작에 그대로 쓰여요. 가공 기술은 집 주인 포켓몬의 타입으로 정해져요(점화·풀베기·바위깨기·물대포).'));
  }

  /* ══════════ 26차 · 포켓몬 친구(채용)와 맡길 일 ══════════
     레벨이 오르면 친구를 더 채용할 수 있고, 어지르기·분류하기 특기를 가진 친구에게
     섬 운영(쓰레기 뿌리기·분류 수거·채집·가공)을 맡긴다. */
  function hireCap() { return Math.min(20, 2 + Math.floor((PS.level || 1) / 4)); }
  function hiredList() { if (!Array.isArray(PS.friends)) PS.friends = []; return PS.friends; }
  function jobList() { return hiredList().filter(function (f) { return f.job && f.job !== 'rest'; }); }
  function monSpecs(mon) {
    try { var p = (window.POKOPIA_BY_ID || {})[mon]; return (p && p.s) || []; } catch (e) { return []; }
  }
  /* 37차 — 맡길 일은 '원래 그 일을 하는 특기'를 가진 포켓몬만 할 수 있다.
     · 어지르기 = 특기 '어지르기' (나옹·치라미·질퍼이·모다피·덩쿠림보 …)
     · 분류하기 = 특기 '분류' (치라미·치라치노·야부엉·다부니·팬텀·알통몬 …)
     예전에는 분류하기를 '수납·어지르기' 특기로 판정해서 어지르기 친구와 분류 친구가
     뒤섞여 누가 무슨 일을 하는지 알 수 없었다. */
  function canDoJob(mon, job) {
    const sp = monSpecs(mon);
    if (job === 'scatter') return sp.indexOf('어지르기') >= 0;
    if (job === 'sort') return sp.indexOf('분류') >= 0 || sp.indexOf('수납') >= 0;
    /* 채집은 어떤 친구든 도울 수 있다(특기가 있으면 더 잘한다) */
    if (job === 'gather') return true;
    if (job === 'process') return sp.indexOf('점화') >= 0 || sp.indexOf('분쇄') >= 0 || sp.indexOf('절삭') >= 0 || sp.indexOf('급수') >= 0;
    return false;
  }
  /* 37차 — 그 일을 할 수 있는 포켓몬을 도감 데이터에서 이름으로 모아 준다 */
  function jobSpecies(job, limit) {
    var out = [];
    if (job !== 'scatter' && job !== 'sort') return out;
    var want = job === 'scatter' ? '어지르기' : '분류';
    (window.POKOPIA || []).forEach(function (p) {
      if (out.length >= (limit || 8)) return;
      if ((p.s || []).indexOf(want) < 0) return;
      if (out.some(function (x) { return x.k === p.k; })) return;
      out.push({ k: p.k, i: p.i });
    });
    return out;
  }
  function jobBadges(mon) {
    var sp = monSpecs(mon), b = [];
    if (sp.indexOf('어지르기') >= 0) b.push('🗑️ 어지르기');
    if (sp.indexOf('분류') >= 0 || sp.indexOf('수납') >= 0) b.push('🧺 분류하기');
    return b;
  }
  function panelFriend(body) {
    body.innerHTML = '';
    const list = hiredList();
    body.appendChild(el('div', 'p3p-info', '👥 친구 <b>' + list.length + ' / ' + hireCap() + '</b> (Lv.' + (PS.level || 1) + ' 기준) · 맡긴 일 <b>' + jobList().length + '</b>건'));
    /* 38차 — 어지르기·분류하기는 실제 월드에서 일한다(전용 판) */
    const bL = el('button', 'btn wide', '🗑️ 어지르기 · 🧺 분류하기 판 열기');
    bL.addEventListener('click', function () { closePanel(true); openPanel('litter'); });
    body.appendChild(bL);
    /* 채용 — 지금 섬에 있는 야생 포켓몬 중 친해진 친구 */
    const near = (typeof wilds !== 'undefined') ? wilds.slice(0, 8) : [];
    body.appendChild(el('div', 'p3p-sec', '🤝 지금 섬에 있는 포켓몬'));
    const g0 = el('div', 'p3p-list');
    if (!near.length) g0.appendChild(el('div', 'p3p-empty', '가까이에 포켓몬이 없어요 — 조금 기다리면 찾아와요'));
    near.forEach(function (w) {
      const p = w.p || {};
      const hired = list.some(function (f) { return f.mon === p.i; });
      const bond = (PS.bond && PS.bond[p.i]) || 0;
      const row = el('div', 'p3p-row');
      row.innerHTML = '<span class="ic">' + pokIcon(p.k, '🐾') + '</span><div class="tx"><b>' + esc(p.k) + '</b><small>특기 ' + ((p.s || []).join('·') || '-') +
        (jobBadges(p.i).length ? ' · <b style="color:#7C5CBF">' + jobBadges(p.i).join(' / ') + '</b>' : '') + ' · 친밀도 ' + bond + '</small></div>' +
        '<button class="p3p-buy"' + (hired || list.length >= hireCap() || bond < 2 ? ' disabled' : '') + '>' + (hired ? '친구' : '채용') + '</button>';
      if (!hired && list.length < hireCap() && bond >= 2) row.querySelector('button').addEventListener('click', function () {
        list.push({ mon: p.i, name: p.k, job: 'rest', since: dateKey() });
        PS.stats.hired = (PS.stats.hired || 0) + 1;
        addExp(10); saveState(); renderPanel();
        toast('🤝 ' + p.k + '이(가) 친구가 되었어요! — 맡길 일을 정해 주세요');
      });
      g0.appendChild(row);
    });
    body.appendChild(g0);
    if (list.length && list.length < hireCap()) body.appendChild(el('div', 'p3p-note', '친밀도 2 이상인 포켓몬을 쓰다듬거나 열매를 주면 친구로 채용할 수 있어요. <b>🗑️ 어지르기·🧺 분류하기</b> 표시가 있는 친구만 그 일을 맡을 수 있어요.'));
    else if (list.length >= hireCap()) body.appendChild(el('div', 'p3p-note', '지금 레벨의 채용 상한(' + hireCap() + '명)이에요. 레벨이 오르면 1명씩 늘어나요.'));
    /* 37차 — 누가 어지르기·분류하기를 하는지 한눈에 */
    body.appendChild(el('div', 'p3p-sec', '🔎 특기 안내 — 어지르기 / 분류하기'));
    const jb = el('div', 'p3p-list');
    [['scatter', '🗑️ 어지르기', '섬에 쓰레기를 뿌리는 일'], ['sort', '🧺 분류하기', '떨어진 물건을 종류별로 주워 정리하는 일']].forEach(function (jr) {
      const sp = jobSpecies(jr[0], 10);
      const row = el('div', 'p3p-row');
      row.innerHTML = '<span class="ic">' + jr[1].split(' ')[0] + '</span><div class="tx"><b>' + jr[1].replace(/^\S+\s/, '') + '</b><small>' + jr[2] + ' — ' +
        (sp.length ? sp.map(function (x) { return x.k; }).join(' · ') + ' 등' : '해당 포켓몬 없음') + '</small></div>';
      jb.appendChild(row);
    });
    body.appendChild(jb);
    /* 맡긴 친구 */
    body.appendChild(el('div', 'p3p-sec', '🛠️ 맡긴 일'));
    const g = el('div', 'p3p-list');
    if (!list.length) g.appendChild(el('div', 'p3p-empty', '아직 채용한 친구가 없어요'));
    const JOBS = [['rest', '😴 쉬기'], ['scatter', '🗑️ 어지르기'], ['sort', '🧺 분류하기'], ['gather', '🌿 채집'], ['process', '🛠️ 가공']];
    list.forEach(function (f, i) {
      const row = el('div', 'p3p-row');
      row.innerHTML = '<span class="ic">' + pokIcon(f.name, '🐾') + '</span><div class="tx"><b>' + esc(f.name) + '</b><small>맡긴 일: ' +
        ((JOBS.find(function (j) { return j[0] === f.job; }) || ['rest', '쉬기'])[1]) +
        (jobBadges(f.mon).length ? ' · ' + jobBadges(f.mon).join(' / ') : '') + '</small></div><button class="p3p-buy">바꾸기</button>';
      row.querySelector('button').addEventListener('click', function () {
        showDialog('🛠️ ' + f.name + '에게 맡길 일', '할 수 있는 일만 고를 수 있어요.<br><small>특기: ' + (monSpecs(f.mon).join('·') || '-') + '</small>',
          JOBS.map(function (j) {
            const okJob = j[0] === 'rest' || canDoJob(f.mon, j[0]);
            return { label: j[1] + (okJob ? '' : ' (특기 없음)'), run: function () {
              if (!okJob) return toast('이 친구의 특기로는 할 수 없는 일이에요');
              f.job = j[0]; saveState(); closeDialog(); renderPanel();
              toast(f.name + ' → ' + j[1]);
            } };
          }).concat([{ label: '🗑️ 내보내기', run: function () { list.splice(i, 1); saveState(); closeDialog(); renderPanel(); } },
                      { label: '닫기', run: closeDialog }]));
      });
      g.appendChild(row);
    });
    body.appendChild(g);
    /* 분류할 종류 */
    if (list.some(function (f) { return f.job === 'sort'; })) {
      body.appendChild(el('div', 'p3p-sec', '🧺 분류할 종류'));
      const kinds = ['쓰레기', '재료', '음식', '곤충', '꽃'];
      const kd = el('div', 'p3p-tools');
      kinds.forEach(function (k) {
        const b = el('button', 'p3p-tab' + ((PS.sortKind || '쓰레기') === k ? ' on' : ''), k);
        b.onclick = function () { PS.sortKind = k; saveState(); renderPanel(); toast('분류 기준: ' + k); };
        kd.appendChild(b);
      });
      body.appendChild(kd);
      body.appendChild(el('div', 'p3p-note', '38차부터는 「🗑️ 어지르기 · 🧺 분류하기」 판에서 <b>모을 물건 1가지</b>와 <b>모을 장소</b>를 정하면, 분류 친구가 실제로 걸어다니며 그 물건만 주워 지정한 곳에 모아요.'));
    }
    body.appendChild(el('div', 'p3p-note', '어지르기 친구는 섬에 쓰레기를 뿌리고, 분류 친구는 그 쓰레기를 종류별로 주워요. 채집·가공 친구는 재료를 모아 와요.'));
  }
  /* 친구들이 실제로 일한다 — 몇 초마다 한 번 */
  var FRIEND_T = 0;
  function friendTick(dt) {
    const list = jobList();
    if (!list.length) return;
    FRIEND_T += dt;
    if (FRIEND_T < 7) return;
    FRIEND_T = 0;
    const kind = PS.sortKind || '쓰레기';
    list.forEach(function (f) {
      /* 친구 위치 — 야생 목록에 있으면 그 자리, 없으면 광장 근처 */
      let pos = null;
      if (typeof wilds !== 'undefined') {
        const w = wilds.find(function (x) { return (x.p || {}).i === f.mon; });
        if (w) pos = { x: w.pos.x, z: w.pos.z };
      }
      if (!pos) { const pl = W.buildings.find(function (b) { return b.kind === 'plaza'; }); if (pl) pos = { x: pl.cx + 2, z: pl.cy + 2 }; }
      if (!pos) return;
      if (f.job === 'scatter' && Math.random() < 0.5) {
        const nm = Math.random() < 0.6 ? '깡통' : '쓰레기';
        dropToGround(nm, nm === '깡통' ? '🥫' : '🗑️', 1, '일반', { x: Math.round(pos.x + (Math.random() - 0.5) * 3), y: Math.round(pos.z + (Math.random() - 0.5) * 3) });
        PS.stats.scattered = (PS.stats.scattered || 0) + 1;
        saveState();
      } else if (f.job === 'sort') {
        const want = kind === '쓰레기' ? /깡통|쓰레기/ : kind === '재료' ? /돌|나뭇가지|나무|점토|모래|철광석|풀|진흙|소금|이끼 낀 돌/ : kind === '음식' ? /열매|과일|음식/ : kind === '곤충' ? /나비|벌|곤충|매미|잠자리/ : /꽃/;
        const hit = PS.ground.find(function (g) { return want.test(g.name) && Math.hypot(g.x - pos.x, g.y - pos.z) < 14; });
        if (hit) {
          const r = addItem(hit.name, hit.icon, 1, { cat: hit.cat });
          if (r.ok) {
            const i = PS.ground.indexOf(hit); if (i >= 0) PS.ground.splice(i, 1);
            refreshGroundMeshes(); PS.stats.sorted = (PS.stats.sorted || 0) + 1; saveState();
            toast('🧺 ' + f.name + '이(가) ' + hit.name + '을(를) 분류해 가방에 넣었어요');
          }
        }
      } else if (f.job === 'gather' && Math.random() < 0.6) {
        const it = pick(['나뭇가지', '풀', '돌', '점토', '모래']);
        const icon = it === '돌' ? '🪨' : it === '점토' ? '🧱' : it === '모래' ? '🏖️' : '🌿';
        const r = addItem(it, icon, 1, {});
        if (r.ok) { PS.stats.gathered++; saveState(); }
      } else if (f.job === 'process' && Math.random() < 0.5) {
        /* 친구가 가공 재료를 만들어 온다 */
        const L = learned();
        const cand = PROCESS.filter(function (pr) { return L[pr.skill]; });
        if (cand.length && Math.random() < 0.35) {
          const pr = pick(cand);
          if (Object.keys(pr.need).every(function (k) { return countItem(k) >= pr.need[k]; })) {
            Object.keys(pr.need).forEach(function (k) { removeItem(k, pr.need[k]); });
            addItem(pr.out, pr.icon, (pr.n || 1), {});
            PS.stats.processed = (PS.stats.processed || 0) + 1; saveState();
            toast('🛠️ ' + f.name + '이(가) ' + pr.out + '을(를) 가공했어요');
          }
        }
      }
    });
  }

  /* ══════════ 38차 · 어지르기 / 분류하기 실제 월드 동작 ══════════
     요구: 어지르기 포켓몬이 실제 쓰레기(깡통·빈병·해진 신발·타이어·쓰레기봉투)와
     과일·제작 재료를 섬 여기저기 뿌리고 다니고, 분류하기 포켓몬은 사용자가 지정한
     '한 가지 종류'만 주워 사용자가 지정한 '한 장소'에 차곡차곡 모은다.
     — 포켓몬은 실제로 3D 월드를 걸어 다니고, 물건은 머리 위에 들어 옮긴다.
     — 모인 물건은 그 자리에 쌓여 보이고(더미), 진행/완료를 알려 준다. */
  const LITTER_KINDS = [
    { k: '깡통', icon: '🥫', cat: '쓰레기' },
    { k: '빈병', icon: '🍾', cat: '쓰레기' },
    { k: '해진 신발', icon: '👟', cat: '쓰레기' },
    { k: '타이어', icon: '🛞', cat: '쓰레기' },
    { k: '쓰레기봉투', icon: '🗑️', cat: '쓰레기' },
    { k: '과일', icon: '🍎', cat: '음식' },
    { k: '제작 재료', icon: '🌿', cat: '재료' }
  ];
  const SCATTER_POOL = ['깡통', '빈병', '해진 신발', '타이어', '쓰레기봉투'];
  const FRUIT_POOL = ['사과', '나무열매'];
  const MAT_POOL = ['나뭇가지', '돌', '풀', '점토'];
  const LITTER_CAP = 100;   /* 바닥에 쌓이는 최대 개수(성능·가독성) */

  function litterGroup(name) {
    const n = String(name || '');
    if (/깡통/.test(n)) return '깡통';
    if (/빈병|유리병/.test(n)) return '빈병';
    if (/해진 신발|낡은 신발|신발|장화/.test(n)) return '해진 신발';
    if (/타이어/.test(n)) return '타이어';
    if (/쓰레기봉투|봉투|쓰레기/.test(n)) return '쓰레기봉투';
    if (/사과|나무열매|열매|과일|베리/.test(n)) return '과일';
    if (/나뭇가지|^돌$|^풀$|점토|진흙|모래/.test(n) || isMat(n)) return '제작 재료';
    return null;
  }
  function litterLabel(kind) {
    const d = LITTER_KINDS.find(function (x) { return x.k === kind; });
    return d ? d.icon + ' ' + d.k : kind;
  }
  function litterOnGround() { return PS.ground.filter(function (g) { return !!litterGroup(g.name); }); }
  function litterCounts() {
    const out = {};
    LITTER_KINDS.forEach(function (d) { out[d.k] = 0; });
    PS.ground.forEach(function (g) { const k = litterGroup(g.name); if (k) out[k] = (out[k] || 0) + 1; });
    return out;
  }
  /* 이름 → 그 종류의 대표 물건(뿌릴 때) */
  function litterItemFor(kind) {
    if (kind === '깡통') return { name: '깡통', icon: '🥫', cat: '쓰레기' };
    if (kind === '빈병') return { name: '빈병', icon: '🍾', cat: '쓰레기' };
    if (kind === '해진 신발') return { name: '해진 신발', icon: '👟', cat: '쓰레기' };
    if (kind === '타이어') return { name: '타이어', icon: '🛞', cat: '쓰레기' };
    if (kind === '쓰레기봉투') return { name: '쓰레기봉투', icon: '🗑️', cat: '쓰레기' };
    if (kind === '과일') { const f = pick(FRUIT_POOL); return { name: f, icon: f === '사과' ? '🍎' : '🍓', cat: '음식' }; }
    const m = pick(MAT_POOL);
    return { name: m, icon: m === '돌' ? '🪨' : m === '점토' ? '🧱' : m === '풀' ? '🌿' : '🪵', cat: '재료' };
  }
  function litterPlaceNear(cx, cz, radius) {
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2, r = 1.2 + Math.random() * (radius || 5);
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (x < 2 || z < 2 || x > SIZE - 3 || z > SIZE - 3) continue;
      if (W.isWater(x, z) || W.hAt(x, z) < SEA + 0.25) continue;
      if (blockedStep(x, z)) continue;
      const tx = Math.round(x), ty = Math.round(z);
      if (PS.ground.some(function (g) { return g.x === tx && g.y === ty; })) continue;
      return { x: tx, y: ty };
    }
    return null;
  }

  /* ── 포켓몬이 실제로 걷는다 ── */
  function makeJobWorker(monId, name, h) {
    if (!G || G.fallback || !worldRoot) return null;
    const obj = E3D.monSprite(monId, h || 1.35);
    if (E3D.monAnim) E3D.monAnim(obj, 'walk');
    const tag = E3D.nameTag(name || '', { scale: 0.0046 });
    tag.position.set(0, (h || 1.35) + 0.62, 0);
    obj.add(tag);
    worldRoot.add(obj);
    return obj;
  }
  function workerStep(w, dt, tx, tz, speed) {
    const dx = tx - w.pos.x, dz = tz - w.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.0001) return 0;
    const sp = Math.min(d, (speed || 3.2) * dt);
    let nx = w.pos.x + dx / d * sp, nz = w.pos.z + dz / d * sp;
    /* 물로 들어가려 하면 비켜서 걷는다 */
    if (W.isWater(nx, nz) && W.hAt(nx, nz) < SEA + 0.05) {
      w.side = w.side || (Math.random() < 0.5 ? 1 : -1);
      const ang = Math.atan2(dz, dx) + w.side * Math.PI / 2;
      nx = w.pos.x + Math.cos(ang) * sp; nz = w.pos.z + Math.sin(ang) * sp;
      if (W.isWater(nx, nz)) { nx = w.pos.x; nz = w.pos.z; }
    }
    w.pos.x = nx; w.pos.z = nz;
    const gy = Math.max(W.hAt(nx, nz), SEA);
    w.y = gy;
    if (w.obj) {
      w.obj.position.set(nx, gy, nz);
      w.obj.rotation.y = Math.atan2(dx, dz);
    }
    return d;
  }
  function workerHold(w, item) {
    if (!w.obj) return;
    if (w.hold && w.hold.parent) w.obj.remove(w.hold);
    w.hold = null;
    if (!item) return;
    const g = itemShape(item.name, item.cat);
    g.scale.setScalar(1.05);
    g.position.set(0, 1.35, 0);
    g.traverse(function (o) { if (o.isMesh) o.userData.noHalo = 1; });
    w.obj.add(g);
    w.hold = g;
  }

  /* ── 🗑️ 어지르기 — 포켓몬이 돌아다니며 실제로 뿌린다 ── */
  const SCAT = { list: [], on: false, t: 0 };
  function scatterSpecies() {
    const out = [];
    hiredList().forEach(function (f) { if (canDoJob(f.mon, 'scatter')) out.push({ mon: f.mon, name: f.name }); });
    if (!out.length) jobSpecies('scatter', 2).forEach(function (p) { out.push({ mon: p.i, name: p.k }); });
    return out.slice(0, 2);
  }
  function scatterSpawn() {
    scatterClear();
    const specs = scatterSpecies();
    const home = homeDoorPos();
    specs.forEach(function (sp, i) {
      const a = Math.random() * Math.PI * 2;
      const x = home.x + Math.cos(a) * (4 + i * 2), z = home.z + Math.sin(a) * (4 + i * 2);
      const obj = makeJobWorker(sp.mon, '🗑️ ' + sp.name, 1.3);
      if (!obj) return;
      obj.position.set(x, Math.max(W.hAt(x, z), SEA), z);
      SCAT.list.push({ mon: sp.mon, name: sp.name, obj: obj, pos: { x: x, z: z }, y: 0, home: { x: x, z: z }, tx: x, tz: z, t: 1.5 + Math.random() * 2, tt: 0, side: 1 });
    });
  }
  function scatterClear() {
    SCAT.list.forEach(function (w) { if (w.obj && w.obj.parent) w.obj.parent.remove(w.obj); });
    SCAT.list.length = 0;
    TOSS.length = 0;
  }
  /* 뿌리는 순간 — 물건이 포켓몬 손에서 바닥으로 포물선을 그리며 날아간다 */
  const TOSS = [];
  function tossTo(w, item, spot) {
    if (!G || G.fallback || !worldRoot) return;
    const g = itemShape(item.name, item.cat);
    g.scale.setScalar(0.9);
    const from = { x: w.pos.x, y: (w.y || 0) + 1.2, z: w.pos.z };
    const to = { x: spot.x + 0.5, y: Math.max(W.hAt(spot.x, spot.y), SEA), z: spot.y + 0.5 };
    g.position.set(from.x, from.y, from.z);
    worldRoot.add(g);
    TOSS.push({ obj: g, from: from, to: to, t: 0, dur: 0.45 });
  }
  function tossTick(dt) {
    for (let i = TOSS.length - 1; i >= 0; i--) {
      const s = TOSS[i];
      s.t += dt;
      const k = Math.min(1, s.t / s.dur);
      s.obj.position.x = s.from.x + (s.to.x - s.from.x) * k;
      s.obj.position.z = s.from.z + (s.to.z - s.from.z) * k;
      s.obj.position.y = s.from.y + (s.to.y - s.from.y) * k + Math.sin(k * Math.PI) * 1.1;
      s.obj.rotation.x += dt * 6; s.obj.rotation.z += dt * 4;
      if (k >= 1) { if (s.obj.parent) s.obj.parent.remove(s.obj); TOSS.splice(i, 1); }
    }
  }
  function scatterOne(w, n) {
    let made = 0;
    for (let i = 0; i < (n || 1); i++) {
      if (PS.ground.length >= LITTER_CAP + 20) break;
      const spot = litterPlaceNear(w.pos.x, w.pos.z, 5.5);
      if (!spot) continue;
      const kind = pick(SCATTER_POOL.concat(Math.random() < 0.28 ? ['과일'] : [], Math.random() < 0.28 ? ['제작 재료'] : []));
      const it = litterItemFor(kind);
      PS.ground.push({ name: it.name, icon: it.icon, cat: it.cat, x: spot.x, y: spot.y, n: 1 });
      tossTo(w, it, spot);
      PS.stats.scattered = (PS.stats.scattered || 0) + 1;
      made++;
    }
    if (made) { refreshGroundMeshes(); saveState(); }
    return made;
  }
  /* 어지르기 버튼 — 플레이어 주변에 바로 뿌린다 */
  function scatterBurst(n) {
    if (!G || G.fallback) return 0;
    const fake = { pos: { x: P.pos.x, z: P.pos.z }, y: P.y };
    let made = 0;
    for (let i = 0; i < (n || 5); i++) {
      if (PS.ground.length >= LITTER_CAP + 20) break;
      const spot = litterPlaceNear(P.pos.x, P.pos.z, 7);
      if (!spot) continue;
      const kind = pick(SCATTER_POOL);
      const it = litterItemFor(kind);
      PS.ground.push({ name: it.name, icon: it.icon, cat: it.cat, x: spot.x, y: spot.y, n: 1 });
      tossTo(fake, it, spot);
      PS.stats.scattered = (PS.stats.scattered || 0) + 1;
      made++;
    }
    if (made) { refreshGroundMeshes(); saveState(); toast('🗑️ 어질러 놓았어요 — ' + made + '개를 뿌렸어요'); }
    return made;
  }
  function scatterTick(dt) {
    const w = SCAT.list;
    if (!w.length) return;
    if (!SCAT.on) { scatterClear(); return; }
    w.forEach(function (m) {
      /* 배회 — 집 근처를 자유롭게 돌아다니며 */
      if (dist(m.pos.x, m.pos.z, m.tx, m.tz) < 1.2) {
        m.t -= dt;
        if (m.t <= 0) {
          const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 9;
          let nx = m.home.x + Math.cos(a) * r, nz = m.home.z + Math.sin(a) * r;
          if (W.isWater(nx, nz) || W.hAt(nx, nz) < SEA + 0.2) { nx = m.home.x; nz = m.home.z; }
          m.tx = nx; m.tz = nz; m.t = 2 + Math.random() * 2.5;
        }
      } else workerStep(m, dt, m.tx, m.tz, 2.4);
      /* 2.4~4초마다 1~2개 뿌리기 */
      m.tt += dt;
      if (m.tt > 2.4 + Math.random() * 1.6) {
        m.tt = 0;
        scatterOne(m, 1 + (Math.random() < 0.45 ? 1 : 0));
      }
    });
  }

  /* ── 🧺 분류하기 — 지정한 종류를 지정한 장소로 모은다 ── */
  let SORT_WORK = null;
  const PILE_OBJ = { group: null };
  function sortDestList() {
    const out = [];
    const hp = homeDoorPos();
    out.push({ id: 'home', label: '집 앞', x: hp.x, z: hp.z + 1.2 });
    const shop = W.buildings.find(function (b) { return b.kind === 'shop'; });
    if (shop) out.push({ id: 'shop', label: '나모상점 앞', x: shop.cx, z: shop.cy + shop.h / 2 + 1.6 });
    const plaza = W.buildings.find(function (b) { return b.kind === 'plaza'; });
    if (plaza) out.push({ id: 'plaza', label: '광장', x: plaza.cx, z: plaza.cy + 1.2 });
    const mu = W.buildings.find(function (b) { return b.kind === 'museum'; });
    if (mu) out.push({ id: 'museum', label: '박물관 앞', x: mu.cx, z: mu.cy + mu.h / 2 + 1.6 });
    out.push({ id: 'here', label: '지금 내 위치', x: P.pos.x, z: P.pos.z });
    return out;
  }
  function sortDest(id) {
    const list = sortDestList();
    const d = list.find(function (x) { return x.id === id; }) || list[0];
    return { id: d.id, label: d.label, x: Math.round(d.x), z: Math.round(d.z) };
  }
  function sortHelpers() {
    const out = [];
    hiredList().forEach(function (f) { if (canDoJob(f.mon, 'sort')) out.push({ mon: f.mon, name: f.name }); });
    return out;
  }
  function sortStart(kind, destId, monId) {
    if (!G || G.fallback) return { ok: false, why: 'no-world' };
    kind = kind || '깡통';
    const dest = sortDest(destId || 'home');
    let mon = monId, name = '';
    if (mon) {
      const f = hiredList().find(function (x) { return x.mon === mon; });
      name = f ? f.name : ((window.POKOPIA_BY_ID || {})[mon] || {}).k || '분류 친구';
    } else {
      const h = sortHelpers();
      if (h.length) { mon = h[0].mon; name = h[0].name; }
      else { const sp = jobSpecies('sort', 1)[0]; if (!sp) return { ok: false, why: 'no-sort-mon' }; mon = sp.i; name = sp.k; }
    }
    sortStop(true);
    const start = { x: dest.x + 2.2, z: dest.z + 2.2 };
    const obj = makeJobWorker(mon, '🧺 ' + name, 1.3);
    if (obj) obj.position.set(start.x, Math.max(W.hAt(start.x, start.z), SEA), start.z);
    SORT_WORK = {
      mon: mon, name: name, kind: kind, dest: dest, obj: obj,
      pos: { x: start.x, z: start.z }, y: 0, state: 'idle', target: null, scanT: 0,
      carried: 0, delivered: 0, total: litterOnGround().filter(function (g) { return litterGroup(g.name) === kind; }).length,
      t: 0, done: false, side: 1
    };
    PS.sortJob = { mon: mon, name: name, kind: kind, destId: dest.id, dest: dest, delivered: 0, active: true };
    saveState();
    toast('🧺 ' + name + '에게 분류를 맡겼어요 — ' + litterLabel(kind) + ' → ' + dest.label);
    return { ok: true, mon: mon, name: name, kind: kind, dest: dest, total: SORT_WORK.total };
  }
  function sortStop(silent) {
    if (SORT_WORK) {
      if (SORT_WORK.obj && SORT_WORK.obj.parent) SORT_WORK.obj.parent.remove(SORT_WORK.obj);
      SORT_WORK = null;
    }
    if (PS && PS.sortJob) { PS.sortJob = null; if (!silent) saveState(); }
  }
  function sortPickTarget(w) {
    let best = null, bd = 1e9;
    PS.ground.forEach(function (g) {
      if (litterGroup(g.name) !== w.kind) return;
      const d = dist(w.pos.x, w.pos.z, g.x + 0.5, g.y + 0.5);
      if (d < bd && d < 90) { bd = d; best = g; }
    });
    return best;
  }
  function sortTick(dt) {
    const w = SORT_WORK;
    if (!w) return;
    w.t += dt;
    if (w.state === 'idle' || w.state === 'wait') {
      w.scanT += dt;
      if (w.scanT < 0.5) return;
      w.scanT = 0;
      const tg = sortPickTarget(w);
      if (!tg) {
        if (!w.done) {
          w.done = true;
          if (w.delivered > 0) {
            toast('🧺 분류 완료! ' + litterLabel(w.kind) + ' ' + w.delivered + '개를 ' + w.dest.label + '에 모았어요 (+30 코인)');
            PS.coins = (PS.coins || 0) + 30;
            addExp(8); updateHUD(); saveState();
            if (window.SND && SND.ok) SND.ok();
          } else {
            toast('🧺 지금은 바닥에 ' + litterLabel(w.kind) + '이(가) 없어요 — 어지르기로 먼저 뿌려 보세요');
          }
        }
        return;
      }
      w.done = false;
      w.target = tg; w.state = 'toItem';
      return;
    }
    if (w.state === 'toItem') {
      const tg = w.target;
      if (!tg || PS.ground.indexOf(tg) < 0) { w.target = null; w.state = 'idle'; return; }
      const d = workerStep(w, dt, tg.x + 0.5, tg.y + 0.5, 3.6);
      if (d < 0.75) {
        /* 줍기 — 바닥에서 사라지고 머리 위로 올라간다 */
        const i = PS.ground.indexOf(tg);
        if (i >= 0) PS.ground.splice(i, 1);
        refreshGroundMeshes();
        w.carried = 1; w.carryItem = { name: tg.name, cat: tg.cat };
        workerHold(w, w.carryItem);
        w.state = 'toDest';
        PS.stats.sorted = (PS.stats.sorted || 0) + 1;
        bumpStat('sortHelp');
        toast('🧺 ' + w.name + '이(가) ' + tg.name + '을(를) 주웠어요 (' + (w.delivered + 1) + '/' + Math.max(w.total, w.delivered + 1) + ')');
        saveState();
      }
      return;
    }
    if (w.state === 'toDest') {
      const d = workerStep(w, dt, w.dest.x + 0.5, w.dest.z + 0.5, 3.4);
      if (d < 1.1) {
        workerHold(w, null);
        w.carried = 0;
        w.delivered++;
        addToPile(w.dest, w.kind, w.carryItem ? w.carryItem.name : w.kind);
        if (PS.sortJob) { PS.sortJob.delivered = w.delivered; }
        w.state = 'idle';
        const left = litterOnGround().filter(function (g) { return litterGroup(g.name) === w.kind; }).length;
        toast('🧺 ' + w.dest.label + '에 ' + (w.carryItem ? w.carryItem.name : w.kind) + '을(를) 모았어요 — ' + w.delivered + '개 (남은 ' + left + '개)');
        saveState();
      }
      return;
    }
  }

  /* ── 모인 더미 — 지정한 장소에 차곡차곡 쌓여 보인다 ── */
  function ensurePileGroup() {
    if (!G || G.fallback || !worldRoot) return null;
    if (!PILE_OBJ.group || !PILE_OBJ.group.parent) {
      PILE_OBJ.group = new THREE.Group();
      worldRoot.add(PILE_OBJ.group);
    }
    return PILE_OBJ.group;
  }
  function addToPile(dest, kind, itemName) {
    if (!Array.isArray(PS.sortPiles)) PS.sortPiles = [];
    let p = PS.sortPiles.find(function (x) { return x.kind === kind && Math.hypot(x.x - dest.x, x.z - dest.z) < 4; });
    if (!p) { p = { x: dest.x, z: dest.z, label: dest.label, kind: kind, count: 0 }; PS.sortPiles.push(p); }
    p.count++;
    p.last = itemName;
    refreshSortPiles();
  }
  function refreshSortPiles() {
    const grp = ensurePileGroup();
    if (!grp) return;
    while (grp.children.length) { const c = grp.children.pop(); grp.remove(c); }
    (PS.sortPiles || []).forEach(function (p) {
      const g = new THREE.Group();
      const it = litterItemFor(p.kind);
      const n = Math.min(16, p.count);
      for (let i = 0; i < n; i++) {
        const m = itemShape(it.name, it.cat);
        m.scale.setScalar(1.0);
        const row = Math.floor(i / 8), idx = i % 8;
        const a = idx / 8 * Math.PI * 2 + row * 0.35;
        m.position.set(Math.cos(a) * 0.42, row * 0.24, Math.sin(a) * 0.42);
        m.rotation.y = a;
        g.add(m);
      }
      g.position.set(p.x + 0.5, Math.max(W.hAt(p.x, p.z), SEA), p.z + 0.5);
      const tag = E3D.nameTag(litterLabel(p.kind) + ' ' + p.count + '개', { scale: 0.0042 });
      tag.position.set(0, 0.85 + Math.min(2.0, p.count * 0.06), 0);
      g.add(tag);
      grp.add(g);
    });
  }

  /* ── 매 프레임 ── */
  let LITTER_FROZEN = false;
  function updateLitterJobs(dt) {
    if (LITTER_FROZEN) return;
    try { tossTick(dt); } catch (e) { }
    try { scatterTick(dt); } catch (e) { }
    try { sortTick(dt); } catch (e) { }
  }
  /* 저장에서 돌아온 분류 작업 복원 */
  function restoreSortJob() {
    if (!PS || !PS.sortJob || !PS.sortJob.active) return;
    try {
      const j = PS.sortJob;
      const dest = j.dest && j.dest.x != null ? j.dest : sortDest(j.destId || 'home');
      const start = { x: dest.x + 2.2, z: dest.z + 2.2 };
      const obj = makeJobWorker(j.mon, '🧺 ' + j.name, 1.3);
      if (obj) obj.position.set(start.x, Math.max(W.hAt(start.x, start.z), SEA), start.z);
      SORT_WORK = { mon: j.mon, name: j.name, kind: j.kind, dest: dest, obj: obj, pos: start, y: 0,
        state: 'idle', target: null, scanT: 0, carried: 0, delivered: j.delivered || 0,
        total: 0, t: 0, done: false, side: 1 };
    } catch (e) { }
  }

  /* ── 패널: 🗑️ 어지르기 · 🧺 분류하기 ── */
  function panelLitter(body) {
    body.innerHTML = '';
    const cnt = litterCounts();
    const total = Object.keys(cnt).reduce(function (a, k) { return a + cnt[k]; }, 0);
    body.appendChild(el('div', 'p3p-info', '🧹 바닥에 어질러진 물건 <b>' + total + '</b>개 · ' +
      LITTER_KINDS.map(function (d) { return d.icon + ' ' + cnt[d.k]; }).join(' · ')));
    /* 어지르기 */
    body.appendChild(el('div', 'p3p-sec', '🗑️ 어지르기'));
    const g1 = el('div', 'p3p-tools');
    const bAuto = el('button', 'p3p-tab' + (SCAT.on ? ' on' : ''), SCAT.on ? '⏹️ 자동 어지르기 멈추기' : '▶️ 자동 어지르기 시작');
    bAuto.onclick = function () {
      SCAT.on = !SCAT.on; PS.scatterAuto = SCAT.on;
      if (SCAT.on) { scatterSpawn(); toast('🗑️ 어지르기 포켓몬이 섬을 어지르기 시작했어요'); }
      else { scatterClear(); toast('🗑️ 어지르기를 멈췄어요'); }
      saveState(); renderPanel();
    };
    g1.appendChild(bAuto);
    const bNow = el('button', 'p3p-tab', '💥 지금 6개 어지르기');
    bNow.onclick = function () { const n = scatterBurst(6); renderPanel(); return n; };
    g1.appendChild(bNow);
    body.appendChild(g1);
    const helpers = scatterSpecies();
    body.appendChild(el('div', 'p3p-note', '어지르기 포켓몬: <b>' + (helpers.map(function (h) { return h.name; }).join(' · ') || '없음') +
      '</b> — 자동으로 켜면 이 포켓몬들이 집 근처를 돌아다니며 2~4초마다 깡통·빈병·해진 신발·타이어·쓰레기봉투와 가끔 과일·재료를 뿌려요. 바닥의 물건은 걸어가서 주울 수 있어요.'));
    /* 분류하기 */
    body.appendChild(el('div', 'p3p-sec', '🧺 분류하기 — ① 모을 물건'));
    if (!PS.litterKind) PS.litterKind = '깡통';
    const kd = el('div', 'p3p-tools');
    LITTER_KINDS.forEach(function (d) {
      const b = el('button', 'p3p-tab' + (PS.litterKind === d.k ? ' on' : ''), d.icon + ' ' + d.k + ' ' + cnt[d.k]);
      b.onclick = function () { PS.litterKind = d.k; saveState(); renderPanel(); };
      kd.appendChild(b);
    });
    body.appendChild(kd);
    body.appendChild(el('div', 'p3p-sec', '🧺 ② 모을 장소'));
    if (!PS.litterDest) PS.litterDest = 'home';
    const dd = el('div', 'p3p-tools');
    sortDestList().forEach(function (d) {
      const b = el('button', 'p3p-tab' + (PS.litterDest === d.id ? ' on' : ''), '📍 ' + d.label);
      b.onclick = function () { PS.litterDest = d.id; saveState(); renderPanel(); };
      dd.appendChild(b);
    });
    body.appendChild(dd);
    /* 담당 */
    const sh = sortHelpers();
    if (!PS.litterMon || (sh.length && !sh.some(function (x) { return x.mon === PS.litterMon; }))) PS.litterMon = sh.length ? sh[0].mon : null;
    body.appendChild(el('div', 'p3p-sec', '🧺 ③ 맡길 친구'));
    const md = el('div', 'p3p-tools');
    if (sh.length) {
      sh.forEach(function (h) {
        const b = el('button', 'p3p-tab' + (PS.litterMon === h.mon ? ' on' : ''), pokIcon(h.name, '🐾') + ' ' + h.name);
        b.onclick = function () { PS.litterMon = h.mon; saveState(); renderPanel(); };
        md.appendChild(b);
      });
    } else {
      const sp = jobSpecies('sort', 3);
      md.appendChild(el('span', 'p3p-note', '분류 특기 친구가 아직 없어요 — 이웃 ' + (sp[0] ? sp[0].k : '분류 포켓몬') + '이(가) 도와주러 와요'));
    }
    body.appendChild(md);
    /* 시작 / 그만두기 */
    const run = el('div', 'p3p-tools');
    const bs = el('button', 'btn primary wide', '🧺 분류 시작 — ' + litterLabel(PS.litterKind) + ' → ' + sortDest(PS.litterDest).label);
    bs.onclick = function () {
      const r = sortStart(PS.litterKind, PS.litterDest, PS.litterMon);
      if (!r.ok) { toast('분류를 시작할 수 없어요 (' + r.why + ')'); return; }
      renderPanel();
    };
    run.appendChild(bs);
    if (SORT_WORK) {
      const bq = el('button', 'p3p-tab', '⏹️ 분류 그만두기');
      bq.onclick = function () { sortStop(); toast('분류를 그만두었어요'); renderPanel(); };
      run.appendChild(bq);
    }
    body.appendChild(run);
    /* 진행 상태 */
    if (SORT_WORK) {
      const w = SORT_WORK;
      const left = litterOnGround().filter(function (g) { return litterGroup(g.name) === w.kind; }).length;
      const stateTxt = { idle: '물건 찾는 중', wait: '기다리는 중', toItem: '주우러 가는 중', toDest: '옮기는 중' }[w.state] || w.state;
      body.appendChild(el('div', 'p3p-info', '🧺 <b>' + esc(w.name) + '</b> · ' + litterLabel(w.kind) + ' → <b>' + esc(w.dest.label) + '</b><br>' +
        '모은 <b>' + w.delivered + '</b>개 · 바닥에 남은 ' + left + '개 · 지금 ' + stateTxt +
        (w.done && w.delivered > 0 ? ' · ✅ 완료' : '')));
    } else if (PS.sortPiles && PS.sortPiles.length) {
      body.appendChild(el('div', 'p3p-info', '✅ 지금까지 모인 더미: ' + PS.sortPiles.map(function (p) { return litterLabel(p.kind) + ' ' + p.count + '개(' + p.label + ')'; }).join(' · ')));
    }
    /* 청소 */
    body.appendChild(el('div', 'p3p-sec', '🧹 직접 치우기'));
    const bClean = el('button', 'btn wide', '🧹 발밑의 쓰레기 줍기');
    bClean.onclick = function () {
      const g = nearestLitter(6);
      if (!g) { toast('가까이에 쓰레기가 없어요'); return; }
      pickupGround(g); renderPanel();
    };
    body.appendChild(bClean);
    body.appendChild(el('div', 'p3p-note', '쓰레기는 주우면 치운 것으로 쳐서 코인을 주고, 과일·제작 재료는 가방에 들어와요. 모인 더미는 지정한 장소에 그대로 쌓여 보여요.'));
  }
  function nearestLitter(maxd) {
    let best = null, bd = maxd || 2;
    PS.ground.forEach(function (g) {
      if (!litterGroup(g.name)) return;
      const d = dist(P.pos.x, P.pos.z, g.x + 0.5, g.y + 0.5);
      if (d < bd) { bd = d; best = g; }
    });
    return best;
  }

  function panelSkill(body) {
    /* 20차: 오늘 배울 수 있는 기술 수를 먼저 보여 준다 */
    try { skillEvolveCheck(true); } catch (e) { }   /* 31차 — 조건을 채운 기술은 창을 열 때 바로 진화 */
    body.innerHTML = '';
    /* 30차 — 창이 열리는 순간 같은 손가락(또는 늦게 도착한 click)이 첫 줄의 '사용'을
       눌러 창이 바로 닫히고 한 가지 기술로만 변신하던 문제를 막는다(0.45초 잠금). */
    const openedAt = performance.now();
    const L = learned();
    body.appendChild(el('div', 'p3p-info', '🟣 메타몽 포인트 <b>' + (PS.ditto.pts || 0) + '</b> · 배운 기술 <b>' + Object.keys(L).length + '</b>/' + Object.keys(SKILL_DEF).length +
      ' · <b>습득 제한 없음</b> — 조건을 채우면 바로 배워요 (Lv.' + (PS.level || 1) + ')'));
    const g = el('div', 'p3p-list');
    g.id = 'p3p-skill-list';
    Object.keys(SKILL_DEF).forEach(function (k) {
      const d = SKILL_DEF[k];
      const has = !!L[k];
      const row = el('div', 'p3p-row');
      row.dataset.skill = k;
      const lvTxt = has ? ('<b style="color:#7C5CBF">' + skillStars(k) + ' ★' + skillLv(k) + '</b> · 사용 ' + skillUses(k) + '회') : '';
      row.innerHTML = '<span class="ic">' + d.icon + '</span><div class="tx"><b>' + d.name + '</b><small>' +
        (has ? lvTxt + '<br>' + skillUpText(k) + ' · ' + skillEffectText(k) : d.use + ' · ' + d.spec + ' 특기 · <b>' + skillTypeHint(k) + '</b> 포켓몬에게 배워요') + '</small></div>' +
        (has ? '<button class="p3p-buy">사용</button>' : '<span class="p3p-note">미습득</span>');
      if (has) {
        const btn = row.querySelector('button');
        btn.dataset.skill = k;
        btn.addEventListener('click', function (ev) {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          if (performance.now() - openedAt < 450) return;   /* 창이 열리며 눌린 잔상 무시 */
          closePanel(); selectSkill(k);
        });
      } else {
        var lk = row.querySelector('.p3p-note');
        if (lk) {
          lk.textContent = '🔒 미습득';
          lk.style.cursor = 'pointer';
          lk.onclick = function () {
            toast('🔒 ' + d.name + ' — ' + skillTypeHint(k) + ' 중 ' + d.spec + ' 특기 포켓몬과 대화해 친해지면 배울 수 있어요');
          };
        }
      }
      g.appendChild(row);
    });
    body.appendChild(g);
    body.appendChild(el('div', 'p3p-note', '포켓몬과 대화하고 친해지면 그 포켓몬의 특기에 맞는 기술을 배울 수 있어요. <b>레벨·날짜·개수 제한 없이</b> 조건만 채우면 바로 배우고, 많이 쓸수록 ★1→★5로 진화해 효과가 강해져요.'));
  }
  function panelMission(body) {
    body.innerHTML = '';
    body.appendChild(el('div', 'p3p-info', '📋 오늘의 미션 — 매일 새로 바뀌어요'));
    const g = el('div', 'p3p-list');
    todayMissions().forEach(function (m) {
      const p = missionProgress(m);
      const row = el('div', 'p3p-row');
      row.innerHTML = '<span class="ic">' + (p >= m.goal ? '✅' : '•') + '</span><div class="tx"><b>' + m.text + '</b><small>' + p + ' / ' + m.goal + '</small></div>';
      g.appendChild(row);
    });
    body.appendChild(g);
    body.appendChild(el('div', 'p3p-note', '미션을 채우면 코인과 메타몽 포인트를 받아요'));
  }
  function panelTitle(n) {
    return { profile: '🧑 내 상태', bag: '🎒 가방', dex: '📕 도감', shop: '🏪 나모상점', boutique: '👗 두님 의상실',
      museum: '🏛️ 박물관', info: '🏛️ 안내소', home: '🏠 ' + homeName(), craft: '🔨 제작', cook: '🍳 요리',
      storage: '🗄️ 수납장', map: '🗺️ 섬 지도', custom: '🎨 꾸미기', dock: '⛵ 선착장', camp: '🏕️ 캠핑장',
      plaza: '🎪 광장', settings: '⚙️ 설정', guide: '📖 게임 안내', farm: '🌾 밭', cookstation: '🍳 조리대',
      roomdecor: '🎨 방 꾸미기', mail: '📬 우편함', skill: '✨ 메타몽 기술', mission: '📋 오늘의 미션',
      emote: '😊 제스쳐',
      status: '📊 상태창', album: '🖼️ 사진 앨범', process: '🛠️ 재료 가공', friend: '👥 포켓몬 친구',
      build: '🏗️ 토목·건축', dye: '🎨 루브도의 가구·물품 색 바꾸기',
      litter: '🗑️ 어지르기 · 🧺 분류하기' }[n] || n;
  }

  function listToolbar(box, opts) {
    const bar = el('div', 'p3p-tools');
    (opts.tabs || []).forEach(function (t, i) {
      const b = el('button', 'p3p-tab' + (i === 0 ? ' on' : ''), t[0]);
      b.addEventListener('click', function () {
        bar.querySelectorAll('.p3p-tab').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on'); if (opts.onTab) opts.onTab(t[1]);
      });
      bar.appendChild(b);
    });
    if (opts.search) {
      const inp = el('input', 'p3p-search'); inp.placeholder = '검색';
      inp.addEventListener('input', function () { opts.search(inp.value); });
      bar.appendChild(inp);
    }
    box.appendChild(bar);
    return bar;
  }
  function pager(box, total, per, onPage) {
    const pages = Math.max(1, Math.ceil(total / per));
    if (pages <= 1) return;
    const d = el('div', 'p3p-pager');
    const b1 = el('button', '', '◀'), b2 = el('span', '', (page + 1) + ' / ' + pages), b3 = el('button', '', '▶');
    b1.disabled = page <= 0; b3.disabled = page >= pages - 1;
    b1.addEventListener('click', function () { page = Math.max(0, page - 1); onPage(); });
    b3.addEventListener('click', function () { page = Math.min(pages - 1, page + 1); onPage(); });
    d.appendChild(b1); d.appendChild(b2); d.appendChild(b3); box.appendChild(d);
  }

  /* ── 가방 ── */
  function panelBag(body) {
    body.innerHTML = '';
    const info = el('div', 'p3p-info',
      '가방 <b>' + bagUsed() + ' / ' + PS.bagSlots + '</b>칸 · ' +
      '<button id="p3p-expand" class="p3p-link">칸 늘리기</button> · ' +
      '<button id="p3p-storage" class="p3p-link">수납장 열기</button>');
    body.appendChild(info);
    body.querySelector('#p3p-expand').addEventListener('click', expandBag);
    body.querySelector('#p3p-storage').addEventListener('click', function () { openPanel('storage'); });
    const grid = el('div', 'p3p-grid');
    /* 22차 — 장비창을 열자마자 보이던 첫 물품의 상세(들기 / 입기) 창이 자동으로 뜨지 않게.
       · 목록이 그려진 직후 0.4초 안의 탭(여는 탭의 잔상)은 무시
       · 코드로 만든 클릭(isTrusted=false)도 무시 — 사용자가 직접 고른 탭만 연다 */
    const openedAt = performance.now();
    PS.bag.forEach(function (s, i) {
      const c = el('button', 'p3p-item');
      c.innerHTML = '<span class="ic">' + pokIcon(s.name, s.icon) + '</span><span class="nm">' + esc(s.name) + '</span>' + (s.n > 1 ? '<span class="nn">' + s.n + '</span>' : '');
      c.addEventListener('click', function (ev) {
        if (ev && ev.isTrusted === false) return;
        if (performance.now() - openedAt < 400) return;
        openItemMenu(s, i);
      });
      grid.appendChild(c);
    });
    for (let i = bagUsed(); i < PS.bagSlots; i++) grid.appendChild(el('div', 'p3p-item empty', '<span class="ic">·</span>'));
    body.appendChild(grid);
    /* 24차 — 착용 중인 옷·모자·신발·가방: 옆에 벗기 버튼 */
    const eq = PS.equipped || {};
    const eqKeys = Object.keys(eq).filter(function (k) { return eq[k] && SLOT_NAME[k]; });
    if (eqKeys.length) {
      body.appendChild(el('div', 'p3p-sec', '👕 입고 있는 것'));
      const lst = el('div', 'p3p-list');
      eqKeys.forEach(function (k) {
        const row = el('div', 'p3p-row');
        row.innerHTML = '<span class="ic">' + (eq[k].icon || '👕') + '</span><div class="tx"><b>' + esc(eq[k].name) + '</b><small>' + SLOT_NAME[k] + ' 착용 중</small></div><button class="p3p-buy">벗기</button>';
        row.querySelector('button').addEventListener('click', function () { unequipSlot(k); });
        lst.appendChild(row);
      });
      body.appendChild(lst);
    }
    if (P.holding) {
      const hr = el('div', 'p3p-row');
      hr.style.background = '#F1F7FF';
      hr.innerHTML = '<span class="ic">' + (P.holding.icon || '✋') + '</span><div class="tx"><b>손에 든 것: ' + esc(P.holding.name) + '</b><small>들고 이동·회전·행동해도 계속 손에 있어요</small></div><button class="p3p-buy">🎒 가방에 넣기</button>';
      hr.querySelector('button').addEventListener('click', function () {
        const hn = putHeldInBag();
        renderPanel(); toast('🎒 ' + (hn || '물건') + '을(를) 가방에 넣었어요');
      });
      body.appendChild(hr);
    }
    body.appendChild(el('div', 'p3p-note', '나무·꺾은 꽃·음식·해양생물·곤충은 하나씩 1칸을 써요. 도구는 한 개 99개까지 쌓여요. 옷·모자·가방은 눌러서 입고 벗을 수 있어요.'));
  }
  function expandBag() {
    if (PS.bagSlots >= 100) return toast('가방은 이미 최대 100칸이에요');
    /* 장비창(가방)은 Lv.2부터 늘릴 수 있다 */
    if (PS.level < 2) return toast('가방 칸은 Lv.2부터 늘릴 수 있어요 (지금 Lv.' + PS.level + ')');
    const need = Math.max(2, Math.floor((PS.bagSlots - 20) / 5) + 1);
    if (PS.level < need) return toast('Lv.' + need + ' 이상이 되어야 늘릴 수 있어요');
    const cost = 800 + (PS.bagSlots - 20) * 120;
    if (PS.coins < cost) return toast('코인이 부족해요 (' + fmt(cost) + ' 필요)');
    PS.coins -= cost; PS.bagSlots = Math.min(100, PS.bagSlots + 5);
    saveState(); renderPanel(); toast('가방이 ' + PS.bagSlots + '칸이 되었어요!');
  }
  function isEdible(s) {
    if (!s) return false;
    if (s.cat === '음식' || s.cat === '작물') return true;
    return /열매|과일|베리|사과|토마토|당근|옥수수|감자|딸기|포도|빵|주스|수프|샐러드|케이크|쿠키|피자|우유|꿀/.test(s.name || '');
  }
  function openItemMenu(s, idx) {
    const edible = isEdible(s);
    const heldThis = !!(P.holding && P.holding.name === s.name);
    const menu = [];
    if (heldThis) menu.push({ label: '🎒 가방에 넣기', run: function () {
      putHeldInBag(); closeDialog(); renderPanel();
      toast('🎒 ' + s.name + '을(를) 가방에 넣었어요');
    } });
    else if (!edible) menu.push({ label: '✋ 손에 들기', run: function () { equipItem(s); } });
    showDialog(s.icon + ' ' + s.name, '무엇을 할까요?', menu.concat([
      { label: '내려놓기', run: function () {
        const i = PS.bag.indexOf(s); if (i < 0) return;
        const n = s.stack1 ? 1 : s.n;
        PS.bag.splice(i, 1);
        const placed = dropToGround(s.name, s.icon, n, s.cat);
        if (placed < n) { addItem(s.name, s.icon, n - placed, { cat: s.cat, stack1: s.stack1 }); toast('놓을 자리가 부족해 ' + (n - placed) + '개는 가방에 남았어요'); }
        else toast(s.name + ' ' + n + '개를 땅에 내려놓았어요. 걸어가서 직접 주워야 해요.');
        saveState(); renderPanel();
      } },
      edible ? { label: '😋 먹기', run: function () { eatItem(s); } }
             : { label: '👕 입기', run: function () { equipItem(s); } },
      { label: '놓기 / 설치하기', run: function () { installItem(s); } },
      { label: '버리기', run: function () {
        PS.bag.splice(PS.bag.indexOf(s), 1); saveState(); renderPanel(); toast('버렸어요');
      } },
      { label: '닫기', run: closeDialog }
    ]));
  }
  const PLACEABLE = ['가구', '주방용품', '욕실용품', '운동기구', '장식품', '전등', '음식', '도구', '일반'];
  function installItem(s) {
    if (PLACEABLE.indexOf(s.cat) < 0) return toast('이 물건은 설치할 수 없어요');
    // 음식·작은 소품은 가구/탁자 위에 올릴 수 있어요
    const small = (s.cat === '음식' || /인형|액자|화분|조각상|촛대|모빌|러그|쿠션/.test(s.name));
    if (small) {
      let best = null, bd = 2.2;
      PS.placed.forEach(function (pl) {
        if (pl.big && dist(P.pos.x, P.pos.z, pl.x + 0.5, pl.y + 0.5) < bd) { bd = dist(P.pos.x, P.pos.z, pl.x + 0.5, pl.y + 0.5); best = pl; }
      });
      if (best) {
        const spot = nearestFreeGround(best.x, best.y);
        const x = best.x + 0.5 + (Math.random() - 0.5) * 0.4, z = best.y + 0.5 + (Math.random() - 0.5) * 0.4;
        const h = W.hAt(best.x, best.y) + 0.95;
        addPlaceMesh(s, x, h, z, false);
        PS.placed.push({ name: s.name, icon: s.icon, x: Math.round(x), y: Math.round(z), big: false, onTop: true });
        removeItem(s.name, 1); saveState(); renderPanel(); closeDialog();
        toast(s.name + '을(를) ' + best.name + ' 위에 올렸어요');
        return;
      }
    }
    const spot = nearestFreeGround(P.pos.x + 1, P.pos.z);
    if (!spot) return toast('설치할 빈 땅이 없어요 (물 위에는 놓을 수 없어요)');
    const big = /가구|운동기구|욕실용품|주방용품/.test(s.cat);
    const h = W.hAt(spot.x, spot.y);
    addPlaceMesh(s, spot.x + 0.5, h, spot.y + 0.5, big);
    PS.placed.push({ name: s.name, icon: s.icon, x: spot.x, y: spot.y, big: big, seat: SEAT_RE.test(s.name) || undefined });
    /* 31차 — 바닥에 놓은 물건은 자리를 차지한다(깔개·러그 제외) */
    if (!FLAT_RE.test(s.name)) W.block[W.at(spot.x, spot.y)] = 1;
    removeItem(s.name, 1); saveState(); renderPanel(); closeDialog();
    if (big) bumpStat('habitat');
    toast(s.name + ' 설치 완료!' + (big ? ' — 서식지 환경이 바뀌었어요' : ''));
  }
  /* ══════════ 31차 — 설치한 침대·의자에 실제로 앉기 ══════════ */
  function seatNear(r) {
    const R = r || 2.1;
    let best = null, bd = R;
    (PS.placed || []).forEach(function (p) {
      if (!p || p.onTop || !SEAT_RE.test(String(p.name || ''))) return;
      const d = Math.hypot(P.pos.x - (p.x + 0.5), P.pos.z - (p.y + 0.5));
      if (d < bd) { bd = d; best = { name: p.name, x: p.x, z: p.y, placed: true }; }
    });
    if (INT.open && INT.id && PS.interiors && PS.interiors[INT.id]) {
      (PS.interiors[INT.id] || []).forEach(function (d0) {
        if (!d0 || !SEAT_RE.test(String(d0.name || ''))) return;
        const dd = Math.hypot(P.pos.x - d0.x, P.pos.z - d0.z);
        if (dd < bd) { bd = dd; best = { name: d0.name, x: d0.x, z: d0.z, inside: true }; }
      });
    }
    return best;
  }
  function sitOnSeat(seat) {
    if (!seat) return;
    const sx = seat.inside ? seat.x : seat.x + 0.5;
    const sz = seat.inside ? seat.z : seat.z + 0.5;
    const gy = seat.inside ? 0 : W.hAt(seat.x, seat.z);
    P.sitOn = { x: sx, z: sz, y: gy + 0.22, seat: seat };
    P.pos.x = sx; P.pos.z = sz; P.target = null; P.vx = 0; P.vz = 0;
    applyEmote('sit');
    toast('🪑 ' + seat.name + '에 앉았어요 — 조이스틱을 움직이면 일어나요');
  }
  function standUpFromSeat() {
    if (!P.sitOn) return false;
    const seat = P.sitOn.seat || {};
    P.sitOn = null;
    clearEmote(true);
    /* 앉아 있던 자리에서 한 걸음 앞으로 내려선다 */
    if (seat.inside) P.pos.z = seat.z + 0.9;
    else P.pos.z = (seat.z + 0.5) + 0.9;
    return true;
  }

  /* ══════════ 27차 — 점화로 피우는 1칸 모닥불 ══════════
     장작 3개 + 불꽃 2겹 + 따뜻한 불빛(PointLight)을 실제 3D로 세우고,
     놓은 자리는 PS.placed 에 남겨 다시 들어와도 그 자리에 다시 피운다. */
  var FIRES = [];
  function makeCampfire(x, z) {
    if (!window.THREE || !propRoot) return null;
    const h = W.hAt(x, z);
    const g = new THREE.Group(); g.name = 'campfire';
    g.position.set(x, h + 0.02, z);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), new THREE.MeshToonMaterial({ color: 0x9A9488 }));
      st.position.set(Math.cos(a) * 0.44, 0.08, Math.sin(a) * 0.44); g.add(st);
    }
    [0, 1.05, -1.05].forEach(function (a, i) {
      const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.74, 8), new THREE.MeshToonMaterial({ color: 0x8A5A32 }));
      lg.rotation.z = Math.PI / 2; lg.rotation.y = a; lg.position.y = 0.12 + i * 0.025; lg.castShadow = true; g.add(lg);
    });
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.62, 9), new THREE.MeshBasicMaterial({ color: 0xFF8A3C, transparent: true, opacity: 0.92 }));
    fl.position.y = 0.46; g.add(fl);
    const fl2 = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.44, 8), new THREE.MeshBasicMaterial({ color: 0xFFE07A }));
    fl2.position.y = 0.40; g.add(fl2);
    let light = null;
    try { light = new THREE.PointLight(0xFFA860, 1.4, 8, 2); light.position.y = 0.75; g.add(light); } catch (e) { }
    propRoot.add(g);
    FIRES.push({ g: g, fl: fl, fl2: fl2, light: light, t: Math.random() * 9 });
    return g;
  }
  function updateFires(dt) {
    for (let i = 0; i < FIRES.length; i++) {
      const f = FIRES[i];
      f.t += dt;
      const k = 0.88 + Math.sin(f.t * 9 + i) * 0.10 + Math.sin(f.t * 21 + i) * 0.05;
      if (f.fl) f.fl.scale.set(k, 1.06 - k * 0.08, k);
      if (f.fl2) f.fl2.scale.set(k, 1.1 - k * 0.1, k);
      if (f.light) f.light.intensity = 1.15 + Math.sin(f.t * 11 + i) * 0.45;
    }
  }
  function nearFire(r) {
    const R = r || 2.6;
    return (PS.placed || []).some(function (p) {
      return /모닥불|캠프파이어|화톳불/.test(String(p.name || '')) &&
        Math.hypot(P.pos.x - (p.x + 0.5), P.pos.z - (p.y + 0.5)) < R;
    });
  }
  /* 27차 — 가까운 모닥불 찾기 / 끄기(치우기) */
  function fireRecNear(r) {
    const R = r || 2.6;
    let best = null, bd = R;
    (PS.placed || []).forEach(function (p) {
      if (!/모닥불|캠프파이어|화톳불/.test(String(p.name || ''))) return;
      const d = Math.hypot(P.pos.x - (p.x + 0.5), P.pos.z - (p.y + 0.5));
      if (d < bd) { bd = d; best = p; }
    });
    return best;
  }
  function removeFire(rec) {
    if (!rec) return false;
    PS.placed = (PS.placed || []).filter(function (p) { return p !== rec; });
    for (let i = FIRES.length - 1; i >= 0; i--) {
      const f = FIRES[i];
      if (Math.abs(f.g.position.x - (rec.x + 0.5)) < 0.02 && Math.abs(f.g.position.z - (rec.y + 0.5)) < 0.02) {
        if (f.g.parent) f.g.parent.remove(f.g);
        FIRES.splice(i, 1); break;
      }
    }
    saveState();
    return true;
  }
  function restorePlaced() {
    FIRES.length = 0;
    try { Object.keys(PLACE_GROUPS).forEach(function (k) { delete PLACE_GROUPS[k]; }); } catch (e) { }
    (PS.placed || []).forEach(function (p) {
      if (!p) return;
      if (/모닥불|캠프파이어|화톳불/.test(String(p.name || ''))) { makeCampfire(p.x + 0.5, p.y + 0.5); return; }
      /* 31차 — 다시 들어와도 설치한 가구가 그 자리에 그 모양으로 서 있게 */
      try {
        const gh = W.hAt(p.x, p.y);
        addPlaceMesh({ name: p.name, icon: p.icon, cat: p.onTop ? '일반' : (/가구/.test(p.name) || p.big ? '가구' : '일반') }, p.x + 0.5, p.onTop ? gh + 0.95 : gh, p.y + 0.5, !!p.big);
        /* 37차 — 루브도에게 칠한 색을 다시 입힌다 */
        if (p.dye) { try { dyeApplyRec(p); } catch (e) { } }
      } catch (e) { }
    });
  }
  function addPlaceMesh(s, x, y, z, big) {
    if (!G || G.fallback) return null;
    /* 31차 — 네모 상자 대신 실제 물건 모양 3D 모델로 설치한다 */
    const g = itemShape(s.name, s.cat);
    g.position.set(x, y, z);
    if (big) g.scale.setScalar(1.22);
    g.userData.placedName = s.name;
    propRoot.add(g);
    /* 37차 — 루브도의 색 바꾸기: 설치물을 좌표로 찾을 수 있게 등록하고,
       각 조각의 원래 색을 기억해 둔다(색을 바꿔도 밝기 차이로 입체감 유지). */
    try {
      PLACE_GROUPS[placeKey(x, z)] = g;
      g.traverse(function (o) {
        if (!o.isMesh || !o.material || !o.material.color) return;
        o.userData.baseCol = o.material.color.getHex();
        o.userData.baseLum = 0.299 * o.material.color.r + 0.587 * o.material.color.g + 0.114 * o.material.color.b;
      });
    } catch (e) { }
    return g;
  }
  /* ══════════ 37차 — 루브도 선생: 설치한 가구·물품 색 바꾸기 ══════════
     · PS.placed 에 남은 설치물 목록을 보여 주고, 색을 고르면 월드의 3D 모델 색이 즉시 바뀐 뒤 저장된다.
     · 기본색(원래 색)으로 되돌리기도 있다. */
  const PLACE_GROUPS = {};
  function placeKey(x, z) { return (Math.round(x * 10) / 10) + ',' + (Math.round(z * 10) / 10); }
  const DYE_COLORS = [
    ['#F2D9B0', '크림'], ['#E8C070', '노랑'], ['#F0A050', '주황'], ['#E06A5A', '빨강'],
    ['#D86AA8', '분홍'], ['#A87AD8', '보라'], ['#7A8AD8', '남색'], ['#6AB8E8', '하늘'],
    ['#4A9AD8', '파랑'], ['#5AB8A8', '청록'], ['#7AC06A', '초록'], ['#C8C070', '올리브'],
    ['#A87A4A', '나무'], ['#8A6A5A', '밤색'], ['#B8B8C0', '은색'], ['#3A3A44', '먹색'], ['#FFFFFF', '흰색']
  ];
  function dyeGroup(g, hex) {
    if (!g) return 0;
    let n = 0;
    try {
      const col = new THREE.Color(hex);
      g.traverse(function (o) {
        if (!o.isMesh || !o.material || !o.material.color) return;
        const base = o.userData.baseCol;
        if (base == null) return;
        if (!o.material.userData) o.material.userData = {};
        if (!o.material.userData.dyeClone) { o.material = o.material.clone(); o.material.userData.dyeClone = 1; }
        const lum = o.userData.baseLum == null ? 0.5 : o.userData.baseLum;
        const k = Math.min(1.55, Math.max(0.42, lum / 0.5));
        o.material.color.setRGB(Math.min(1, col.r * k), Math.min(1, col.g * k), Math.min(1, col.b * k));
        o.material.needsUpdate = true;
        n++;
      });
    } catch (e) { }
    return n;
  }
  function dyeApplyRec(rec) {
    const g = PLACE_GROUPS[placeKey(rec.x + 0.5, rec.y + 0.5)];
    if (!g) return 0;
    if (!rec.dye) {
      /* 기본색 복원 */
      let n = 0;
      g.traverse(function (o) {
        if (!o.isMesh || !o.material || !o.material.color || o.userData.baseCol == null) return;
        o.material.color.setHex(o.userData.baseCol); o.material.needsUpdate = true; n++;
      });
      return n;
    }
    return dyeGroup(g, rec.dye);
  }
  function panelDye(body) {
    body.innerHTML = '';
    const sec = function (t) { body.appendChild(el('div', 'p3p-sec', t)); };
    const note = function (t) { body.appendChild(el('div', 'p3p-note', t)); };
    body.appendChild(el('div', 'p3p-info', '🎨 루브도 선생 — <b>섬에 놓은 가구·물품의 색</b>을 바꿔 드려요. 고른 색은 바로 3D 월드에 칠해지고 저장돼요.'));
    const list = (PS.placed || []).filter(function (p) { return p && !/모닥불|캠프파이어|화톳불/.test(String(p.name || '')); });
    if (!list.length) {
      body.appendChild(el('div', 'p3p-empty', '🎨 아직 섬에 놓은 가구가 없어요.<br>가방에서 가구를 꺼내 땅에 놓은 뒤 다시 와 주세요.'));
      return;
    }
    if (DYE_SEL.idx >= list.length) DYE_SEL.idx = 0;
    if (DYE_SEL.idx < 0) DYE_SEL.idx = 0;
    sec('🪑 설치한 가구·물품 (' + list.length + '개)');
    const g = el('div', 'p3p-list');
    list.forEach(function (p, i) {
      const row = el('div', 'p3p-row');
      if (i === DYE_SEL.idx) row.style.background = '#F3ECFF';
      const sw = p.dye ? '<i style="display:inline-block;width:14px;height:14px;border-radius:4px;border:1px solid #0002;background:' + p.dye + '"></i> ' : '';
      row.innerHTML = '<span class="ic">' + (p.icon || '🪑') + '</span><div class="tx"><b>' + esc(p.name) + '</b><small>' +
        sw + (p.dye ? '칠한 색' : '기본색') + ' · (' + p.x + ', ' + p.y + ')</small></div>' +
        (i === DYE_SEL.idx ? '<span class="p3p-note">선택됨</span>' : '<button class="p3p-buy">고르기</button>');
      const b = row.querySelector('button');
      if (b) b.addEventListener('click', function () { DYE_SEL.idx = i; renderPanel(); });
      g.appendChild(row);
    });
    body.appendChild(g);
    const cur = list[DYE_SEL.idx];
    sec('🎨 ' + (cur.name || '가구') + ' — 색 고르기');
    const pal = el('div', 'p3p-fxchips');
    DYE_COLORS.forEach(function (c) {
      const b = el('button', 'p3p-tab');
      b.style.background = c[0]; b.style.color = (c[0] === '#3A3A44' || c[0] === '#4A9AD8' || c[0] === '#A87AD8' || c[0] === '#8A6A5A' || c[0] === '#7A8AD8') ? '#fff' : '#4A3A2A';
      b.style.border = '2px solid ' + (cur.dye === c[0] ? '#7C5CBF' : '#0001');
      b.textContent = c[1];
      b.addEventListener('click', function () {
        cur.dye = c[0];
        const n = dyeApplyRec(cur);
        saveState(); renderPanel();
        toast('🎨 ' + cur.name + '을(를) ' + c[1] + '색으로 칠했어요' + (n ? '' : ' (모델을 다시 그리는 중이에요)'));
      });
      pal.appendChild(b);
    });
    body.appendChild(pal);
    const row2 = el('div', 'p3p-tools');
    const reset = el('button', 'btn wide', '↩️ 기본색으로 되돌리기');
    reset.addEventListener('click', function () {
      cur.dye = null; dyeApplyRec(cur); saveState(); renderPanel();
      toast('↩️ ' + cur.name + '을(를) 원래 색으로 돌렸어요');
    });
    row2.appendChild(reset);
    body.appendChild(row2);
    note('칸마다 색이 저장돼 섬을 나갔다 와도 그대로예요. 기본색은 원래 가구 색이에요 — 고른 색은 밝고 어두운 결을 살려 칠해요.');
  }
  const DYE_SEL = { idx: 0 };
  /* ── 동작 연출: 완성되면 자랑 포즈 후 평소 자세로 ── */
  function playPose(pose, sec) {
    P.pose = pose; P.poseT = sec;
    clearTimeout(playPose.tm);
    playPose.tm = setTimeout(function () {
      P.pose = 'proud'; P.poseT = 1.5;
      if (playerChar) playerChar.hold(null);
    }, sec * 1000);
  }
  /* ══════════ 31차 — 손에 든 물건은 가방과 이어진다 ══════════
     들 때 가방에서 1개를 꺼내 PS.holdItem 에 기억해 두고,
     '가방에 넣기'를 누르면 그 물건이 가방으로 그대로 돌아간다(사라지지 않음). */
  function holdOneFromBag(s) {
    if (!s) return false;
    const i = PS.bag.indexOf(s);
    if (i < 0) return false;
    const one = { name: s.name, icon: s.icon, cat: s.cat, stack1: !!s.stack1 };
    if (!s.stack1 && s.n > 1) s.n -= 1; else PS.bag.splice(i, 1);
    PS.holdItem = one;
    setHolding(s.name, s.icon, itemColor(s));
    return true;
  }
  function putHeldInBag() {
    if (!P.holding) return false;
    const h = PS.holdItem;
    if (h) {
      const r = addItem(h.name, h.icon || P.holding.icon, 1, { cat: h.cat, stack1: h.stack1 });
      if (!r.ok) { dropToGround(h.name, h.icon, 1, h.cat); toast('가방이 가득 차서 발밑에 내려놨어요'); }
      PS.holdItem = null;
    }
    const nm = P.holding.name;
    setHolding(null); saveState();
    return nm;
  }
  function setHolding(name, icon, color) {
    if (!name) { P.holding = null; if (playerChar) playerChar.hold(null); syncHeld3D(); updateHUD(); return; }
    P.holding = { name: name, icon: icon, color: color || null };
    if (playerChar) playerChar.hold('item', color || null);
    syncHeld3D(); updateHUD();
  }

  /* ══════════ 26차 · 손에 든 물건을 GLB 손에 쥐여 준다 ══════════
     r163 주인공(GLIB)은 손 뼈(wrist_1_pivot)가 있어서, 그 뼈에 도구 3D 를 붙이면
     걷기·달리기·회전·행동 애니메이션을 따라가며 계속 손에 들려 있다.
     '가방에 넣기'를 누르면 뼈에서 떼고 다시 장비창으로 돌아간다. */
  var HELD3D = { key: '', grp: null };
  function heldToolMesh(name) {
    if (!window.THREE) return null;
    const n = String(name || '');
    const g = new THREE.Group();
    const M = function (c) { return new THREE.MeshToonMaterial({ color: c }); };
    const cyl = function (r1, r2, h, c, seg) { return new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 7), M(c)); };
    if (/낚싯대/.test(n)) {
      const rod = cyl(0.012, 0.022, 1.05, 0x8A5A2E); rod.position.y = 0.5; rod.rotation.z = 0.22; g.add(rod);
      const reel = cyl(0.05, 0.05, 0.05, 0xC8C8D0); reel.rotation.x = Math.PI / 2; reel.position.set(0.06, 0.22, 0.02); g.add(reel);
      const line = cyl(0.003, 0.003, 0.55, 0xEAF6FF); line.position.set(-0.17, 0.34, 0); line.rotation.z = 0.22; g.add(line);
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 4, 8), M(0xD8D8E0)); hook.position.set(-0.23, 0.06, 0); g.add(hook);
    } else if (/잠자리채|채집망/.test(n)) {
      const pole = cyl(0.014, 0.02, 0.82, 0xC8A06A); pole.position.y = 0.38; g.add(pole);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.016, 6, 18), M(0xD8D8E0)); ring.position.y = 0.82; ring.rotation.x = 0.25; g.add(ring);
      const net = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xF4FBFF));
      net.material.transparent = true; net.material.opacity = 0.55; net.position.y = 0.82; net.rotation.x = Math.PI; g.add(net);
    } else if (/도끼/.test(n)) {
      const hd = cyl(0.018, 0.022, 0.52, 0x8A6134); hd.position.y = 0.22; g.add(hd);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.13, 0.035), M(0xB8C0C8)); bl.position.set(0.07, 0.50, 0); bl.rotation.z = 0.12; g.add(bl);
    } else if (/삽/.test(n)) {
      const hd = cyl(0.016, 0.016, 0.55, 0x8A6134); hd.position.y = 0.24; g.add(hd);
      const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.20, 0.02), M(0xB0B8C0)); sp2.position.y = -0.05; g.add(sp2);
    } else if (/새총/.test(n)) {
      const grip = cyl(0.016, 0.016, 0.20, 0x8A6134); grip.position.y = 0.06; g.add(grip);
      [-1, 1].forEach(function (sd) {
        const arm = cyl(0.012, 0.012, 0.18, 0x8A6134); arm.position.set(sd * 0.05, 0.22, 0); arm.rotation.z = sd * 0.5; g.add(arm);
      });
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.006, 4, 10, Math.PI), M(0xE4573D)); band.position.y = 0.28; band.rotation.x = Math.PI / 2; g.add(band);
    } else if (/곡괭이/.test(n)) {
      const hd = cyl(0.016, 0.018, 0.58, 0x8A6134); hd.position.y = 0.26; g.add(hd);
      const pk = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.05, 0.05), M(0xA8B0B8)); pk.position.y = 0.55; pk.rotation.z = 0.2; g.add(pk);
    } else if (/사다리/.test(n)) {
      [-1, 1].forEach(function (sd) {
        const rail = cyl(0.014, 0.014, 0.9, 0xC8A06A); rail.position.set(sd * 0.12, 0.4, 0); g.add(rail);
      });
      for (let i = 0; i < 4; i++) { const st = cyl(0.010, 0.010, 0.24, 0xC8A06A); st.rotation.z = Math.PI / 2; st.position.y = 0.12 + i * 0.22; g.add(st); }
    } else {
      const cc = (P.holding && P.holding.color) || 0xC8A06A;
      const bx = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.10), M(cc)); bx.position.y = 0.02; g.add(bx);
    }
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } });
    g.userData.held3d = true;
    g.scale.setScalar(1.0);
    return g;
  }
  function syncHeld3D() {
    if (!window.THREE) return;
    const inst = GLBH.inst;
    const rig = inst && inst.rig;
    const bone = rig && rig.bones ? rig.bones.wristR : null;
    if (!bone) {
      if (HELD3D.grp && HELD3D.grp.parent) HELD3D.grp.parent.remove(HELD3D.grp);
      HELD3D.grp = null; HELD3D.key = '';
      return;
    }
    const name = P.holding ? P.holding.name : '';
    if (!name) { if (HELD3D.grp) HELD3D.grp.visible = false; return; }
    if (!HELD3D.grp || HELD3D.key !== name) {
      if (HELD3D.grp && HELD3D.grp.parent) HELD3D.grp.parent.remove(HELD3D.grp);
      HELD3D.grp = heldToolMesh(name);
      HELD3D.key = name;
      /* 뼈 좌표계 — 손목에서 손바닥 쪽으로 조금 내려 쥐고, 손끝 방향으로 세운다 */
      HELD3D.grp.position.set(0.02, -0.10, 0.05);
      HELD3D.grp.rotation.set(0.2, 0, -0.35);
      HELD3D.grp.scale.setScalar(Math.max(0.55, Math.min(1.0, 0.8 / (rig.k || 1))));
    }
    if (HELD3D.grp.parent !== bone) bone.add(HELD3D.grp);
    HELD3D.grp.visible = true;
  }

  /* 24차 — 착용 중인 장비를 벗는다(가방으로 돌려주고 기본 모습으로) */
  function unequipSlot(slot) {
    const eq = PS.equipped || (PS.equipped = {});
    const rec = eq[slot];
    if (!rec) return toast('그 부위에 입고 있는 옷이 없어요');
    const r = addItem(rec.name, rec.icon || '👕', 1, { cat: rec.cat || SLOT_NAME[slot], data: rec.data || null });
    if (!r.ok) dropToGround(rec.name, rec.icon || '👕', 1, rec.cat || SLOT_NAME[slot]);
    delete eq[slot];
    if (slot === 'top') PS.ovTop = '';
    if (slot === 'bottom') PS.ovBot = '';
    if (slot === 'set') { PS.ovTop = ''; PS.ovBot = ''; }
    if (slot === 'shoes') PS.ovShoe = '';
    rebuildPlayerLook(); applyGlbEquips(); saveState(); renderPanel();
    toast(SLOT_NAME[slot] + '을(를) 벗었어요 — ' + rec.name + '은(는) 가방으로');
  }
  function equipItem(s) {
    if (s.cat === '음식') { eatItem(s); return; }
    if (isGoneName(s.name)) {
      /* 31차 — 바이크·물조리개는 포코피아에서 쓰지 않는다 */
      return toast('🏝️ 이 물건은 포코피아에서 쓰지 않아요');
    }
    const slot = slotOf(s);
    if (!slot) {
      /* 옷이 아니면 손에 들어서 계속 들고 다닐 수 있다 — 가방에서 1개를 꺼내 든다 */
      if (P.holding) putHeldInBag();
      holdOneFromBag(s);
      closeDialog(); saveState();
      toast(s.icon + ' ' + s.name + '을(를) 들었어요 — 들고 움직일 수 있어요');
      return;
    }
    const eq = PS.equipped || (PS.equipped = {});
    /* 같은 부위에 있던 옛 장비는 장비창(가방)으로 돌려준다 */
    const prev = eq[slot];
    if (prev) {
      const r = addItem(prev.name, prev.icon || '👕', 1, { cat: prev.cat || SLOT_NAME[slot], data: prev.data || null });
      if (!r.ok) dropToGround(prev.name, prev.icon || '👕', 1, prev.cat || SLOT_NAME[slot]);
    }
    const rec = { name: s.name, icon: s.icon, color: itemColor(s), cat: s.cat, data: s.data || null, slot: slot };
    eq[slot] = rec;
    if (slot === 'top') { PS.ovTop = rec.color; const b2 = eq.bottom; if (b2) { const r2 = addItem(b2.name, b2.icon || '👖', 1, { cat: b2.cat || '하의', data: b2.data || null }); if (!r2.ok) dropToGround(b2.name, b2.icon || '👖', 1, b2.cat || '하의'); delete eq.bottom; } PS.ovBot = ''; }
    if (slot === 'bottom') PS.ovBot = rec.color;
    if (slot === 'set') { PS.ovTop = rec.color; PS.ovBot = rec.color; const t2 = eq.top; if (t2) { const r3 = addItem(t2.name, t2.icon || '👕', 1, { cat: t2.cat || '상의', data: t2.data || null }); if (!r3.ok) dropToGround(t2.name, t2.icon || '👕', 1, t2.cat || '상의'); } delete eq.top; const b3 = eq.bottom; if (b3) { const r4 = addItem(b3.name, b3.icon || '👖', 1, { cat: b3.cat || '하의', data: b3.data || null }); if (!r4.ok) dropToGround(b3.name, b3.icon || '👖', 1, b3.cat || '하의'); } delete eq.bottom; }
    if (slot === 'shoes') PS.ovShoe = rec.color;
    const i = PS.bag.indexOf(s); if (i >= 0) PS.bag.splice(i, 1);
    rebuildPlayerLook(); saveState(); closeDialog();
    applyGlbEquips();
    toast(s.name + ' 착용! ' + SLOT_NAME[slot] + ' 모습이 바뀌었어요' + (prev ? ' · ' + prev.name + '은(는) 가방으로' : ''));
    if (playerChar) playerChar.emote('clap');
  }
  function eatItem(s) {
    if (!isEdible(s)) return toast('먹을 수 있는 것이 아니에요');
    /* 가방에서 1개를 먹는다 — 손에 들고 있던 것은 '먹어서 사라진' 것으로 처리(유령 아이템 방지) */
    const heldSame = !!(P.holding && P.holding.name === s.name);
    if (heldSame && PS.holdItem) { PS.holdItem = null; setHolding(null); }
    else { const i = PS.bag.indexOf(s); if (i >= 0) { if (!s.stack1 && s.n > 1) s.n -= 1; else PS.bag.splice(i, 1); } }
    const berry = /열매|베리|과일|사과|딸기|포도/.test(s.name);
    const pct = berry ? 18 : 25;
    addBuff({ name: s.name, pct: pct, min: berry ? 6 : 3, type: 'all' });
    PS.stamina = Math.min(100, PS.stamina + (berry ? 12 : 20));
    PS.hp = Math.min(PS.maxHp || 100, (PS.hp || 100) + (berry ? 6 : 8));
    if (PS.status && berry) cureStatus();
    playPose('eat', 1.6);
    closeDialog(); saveState(); renderPanel(); if (curPanel === 'bag') renderPanel();
    toast(s.icon + ' ' + s.name + '을(를) 냠냠 먹었어요! 체력 +' + (berry ? 6 : 8) + ' · 기력 +' + (berry ? 12 : 20) + ' · 버프 +' + pct + '% (먹어서 사라졌어요)');
    try { autoFace('happy', 1500); } catch (e) { }
  }
  function addBuff(b) {
    PS.buffs.push({ name: b.name, pct: b.pct, until: Date.now() + (b.min || 3) * 60000, type: b.type || 'all' });
  }
  function refreshBuffs() {
    const now = Date.now();
    PS.buffs = PS.buffs.filter(function (b) { return b.until > now; });
  }

  /* ── 도감 ── */
  function panelDex(body) {
    body.innerHTML = '';
    let tab = 'poko';
    const draw = function () {
      body.innerHTML = '';
      const PK = window.POKOPIA || [];
      if (tab === 'poko') {
        const bar0 = listToolbar(body, { tabs: [['🟣 포코피아 ' + PK.length + '종', 'poko'], ['🐛 곤충', 'insects'], ['🌸 식물', 'plants'], ['🐟 해양', 'sea'], ['🌳 나무', 'trees']], search: function (v) { filter = v; draw(); } });
        bar0.querySelectorAll('.p3p-tab').forEach(function (b, i) {
          b.classList.toggle('on', ['poko', 'insects', 'plants', 'sea', 'trees'][i] === tab);
          b.onclick = function () { tab = ['poko', 'insects', 'plants', 'sea', 'trees'][i]; page = 0; filter = ''; draw(); };
        });
        const envSel = el('div', 'p3p-row');
        envSel.style.cssText = 'gap:6px;flex-wrap:wrap;background:#F6EFFA;align-items:center';
        envSel.innerHTML = '<span class="tx" style="flex:0 0 auto;white-space:nowrap"><b>최적 환경</b></span>';
        ['전체'].concat(['밝음', '따뜻함', '촉촉함', '건조함', '어둠', '시원함']).forEach(function (e) {
          const b = el('button', 'p3p-tab' + ((PS.dexEnvFilter || '전체') === e ? ' on' : ''), e);
          b.onclick = function () { PS.dexEnvFilter = e; page = 0; draw(); };
          envSel.appendChild(b);
        });
        body.appendChild(envSel);
        /* 37차 — 특기로 찾기: 어지르기 / 분류하기 포켓몬만 보기 */
        const jobSel = el('div', 'p3p-row');
        jobSel.style.cssText = 'gap:6px;flex-wrap:wrap;background:#F3ECFF;align-items:center';
        jobSel.innerHTML = '<span class="tx" style="flex:0 0 auto;white-space:nowrap"><b>맡길 일</b></span>';
        [['', '전체'], ['어지르기', '🗑️ 어지르기'], ['분류', '🧺 분류하기']].forEach(function (jr) {
          const b = el('button', 'p3p-tab' + ((PS.dexJobFilter || '') === jr[0] ? ' on' : ''), jr[1]);
          b.onclick = function () { PS.dexJobFilter = jr[0]; page = 0; draw(); };
          jobSel.appendChild(b);
        });
        body.appendChild(jobSel);
        const jf = PS.dexJobFilter || '';
        const ef = PS.dexEnvFilter || '전체';
        const list0 = PK.filter(function (p) {
          if (ef !== '전체' && p.e !== ef) return false;
          if (jf && (p.s || []).indexOf(jf) < 0) return false;
          return !filter || p.k.indexOf(filter) >= 0 || (p.t || []).join('').indexOf(filter) >= 0;
        });
        const per0 = 48;
        const sl0 = list0.slice(page * per0, page * per0 + per0);
        const g0 = el('div', 'p3p-grid dex');
        sl0.forEach(function (p) {
          const seen = PS.bond && PS.bond[p.i];
          const c = el('button', 'p3p-item' + (seen ? '' : '') + (envTags()[p.e] ? ' active' : ''));
          c.innerHTML = '<span class="ic"><img src="' + (window.ARTLOAD ? ARTLOAD.url(p.i) : '') + '" alt="" style="width:34px;height:34px;object-fit:contain"></span>' +
            '<span class="nm">#' + ('00' + p.n).slice(-3) + ' ' + esc(p.k) + '</span><span class="nn">' + esc(p.e) + '</span>' +
            ((p.s || []).indexOf('어지르기') >= 0 ? '<span class="rr">🗑️</span>' : '') + ((p.s || []).indexOf('분류') >= 0 ? '<span class="rr">🧺</span>' : '');
          c.onclick = function () {
            showDialog('#' + ('00' + p.n).slice(-3) + ' ' + p.k,
              '<img src="' + (window.ARTLOAD ? ARTLOAD.url(p.i) : '') + '" style="width:96px;height:96px;object-fit:contain" alt=""><br>' +
              '타입 <b>' + ((p.t || []).join(' · ') || '-') + '</b><br>' +
              '최적 환경 <b>' + p.e + '</b><br>' +
              '특기 <b>' + ((p.s || []).join(' · ') || '-') + '</b><br>' +
              (jobBadges(p.i).length ? '맡길 수 있는 일 <b style="color:#7C5CBF">' + jobBadges(p.i).join(' / ') + '</b><br>' : '') +
              '서식지 <b>' + ((p.h || []).join(', ') || '-') + '</b>' +
              (p.b ? '<br>주요 서식지 ' + esc(p.b) : '') +
              '<br>친밀도 <b>' + ((PS.bond && PS.bond[p.i]) || 0) + '</b>',
              [{ label: '닫기', run: closeDialog }]);
          };
          g0.appendChild(c);
        });
        body.appendChild(g0);
        pager(body, list0.length, per0, draw);
        body.appendChild(el('div', 'p3p-note', '포코피아 도감 ' + PK.length + '종 · 지금 환경(' + Object.keys(envTags()).join('·') + ')과 맞는 종은 초록 테두리 · 🗑️=어지르기 · 🧺=분류하기 특기'));
        return;
      }
      const cnt = { insects: CAT.insects.length, plants: CAT.plants.length, sea: CAT.sea.length, trees: CAT.trees.length };
      const got = { insects: Object.keys(PS.dex.insects).length, plants: Object.keys(PS.dex.plants).length, sea: Object.keys(PS.dex.sea).length, trees: Object.keys(PS.dex.trees).length };
      const bar = listToolbar(body, {
        tabs: [['🟣 포코피아 덮어쓰기 방지', 'x'], ['🐛 곤충 ' + got.insects + '/' + cnt.insects, 'insects'], ['🌸 식물 ' + got.plants + '/' + cnt.plants, 'plants'],
          ['🐟 해양 ' + got.sea + '/' + cnt.sea, 'sea'], ['🌳 나무 ' + got.trees + '/' + cnt.trees, 'trees']],
        search: function (v) { filter = v; draw(); }
      });
      // 첫 탭 표시 동기화
      bar.querySelectorAll('.p3p-tab').forEach(function (b, i) { b.classList.toggle('on', ['insects', 'plants', 'sea', 'trees'][i] === tab); b.onclick = function () { tab = ['insects', 'plants', 'sea', 'trees'][i]; page = 0; draw(); }; });
      const list = CAT[tab].filter(function (x) { return !filter || x.name.indexOf(filter) >= 0; });
      const m = gameMonth();
      const per = 40;
      const slice = list.slice(page * per, page * per + per);
      const g = el('div', 'p3p-grid dex');
      slice.forEach(function (x) {
        const has = PS.dex[tab][x.id];
        const active = x.months[m - 1];
        const c = el('button', 'p3p-item' + (has ? '' : ' unknown') + (active ? ' active' : ''));
        c.innerHTML = '<span class="ic">' + (has ? x.icon : '❓') + '</span><span class="nm">' + (has ? esc(x.name) : '???') + '</span>' +
          (x.rarity >= 4 ? '<span class="rr">' + '★'.repeat(x.rarity - 3) + '</span>' : '');
        c.addEventListener('click', function () { dexDetail(x, has, tab); });
        g.appendChild(c);
      });
      body.appendChild(g);
      pager(body, list.length, per, draw);
      body.appendChild(el('div', 'p3p-note', '이번 달(' + m + '월) 활동 종: ' + list.filter(function (x) { return x.months[m - 1]; }).length + '종 · 초록 테두리=지금 잡을 수 있어요'));
    };
    draw();
  }
  function dexDetail(x, has, tab) {
    const m = gameMonth();
    showDialog((has ? x.icon + ' ' : '❓ ') + (has ? x.name : '아직 모르는 종'),
      (has ? x.desc : '아직 발견하지 못했어요. ' + (x.months[m - 1] ? '이번 달에 볼 수 있어요!' : '다른 계절에 다시 찾아보세요.')) +
      '<br><br>활동 시기: <b>' + CAT.monthText(x.months) + '</b><br>희귀도: <b>' + x.rarityName + '</b>' +
      (x.where ? '<br>서식지: ' + x.where : ''),
      [{ label: '닫기', run: closeDialog }]);
  }

  /* ── 상점 ── */
  function panelShop(body) {
    body.innerHTML = '';
    let tab = CAT.shopCats[0];
    const draw = function () {
      body.innerHTML = '';
      const info = el('div', 'p3p-info', '🪙 <b>' + fmt(PS.coins) + '</b> 코인 · 매주 5종씩 새로 들어와요 · <button class="p3p-link" id="p3p-sell">물건 팔기</button> · <button class="p3p-link" id="p3p-multi">🛒 여러 개 사고팔기</button> · <button class="p3p-link" id="p3p-barter">물물교환</button>');
      body.appendChild(info);
      body.querySelector('#p3p-sell').addEventListener('click', sellMenu);
      body.querySelector('#p3p-multi').addEventListener('click', function () { openMultiTrade(tab); });
      body.querySelector('#p3p-barter').addEventListener('click', barterMenu);
      /* 상비약 — 쏘임·물림 상태를 치료 */
      const med = el('div', 'p3p-row');
      med.style.background = '#FFF6E8';
      med.innerHTML = '<span class="ic">💊</span><div class="tx"><b>해독약</b><small>벌·전갈·타란튤라에 쏘였을 때 먹으면 상태가 사라져요</small></div><button class="p3p-buy">🪙 250</button>';
      med.querySelector('button').addEventListener('click', function () {
        if (PS.coins < 250) { try { autoFace('sad', 1500); } catch (e) { } return toast('코인이 부족해요'); }
        const r = addItem('약', '💊', 1, { cat: '일반' });
        if (!r.ok) return toast('가방이 가득 찼어요');
        PS.coins -= 250; saveState(); renderPanel(); toast('💊 해독약을 샀어요'); SND.coin && SND.coin();
      });
      body.appendChild(med);
      const bar = listToolbar(body, { tabs: CAT.shopCats.map(function (c) { return [c, c]; }) });
      bar.querySelectorAll('.p3p-tab').forEach(function (b, i) {
        b.classList.toggle('on', CAT.shopCats[i] === tab);
        b.onclick = function () { tab = CAT.shopCats[i]; page = 0; draw(); };
      });
      const weekly = CAT.rotation(CAT.shop[tab], 5, 'shop:' + tab, nowDate());
      const m = gameMonth();
      const list = weekly.filter(function (x) { return (!x.season || x.season === CAT.seasonOf(m)) && !isGoneName(x.name); });
      const g = el('div', 'p3p-list');
      list.forEach(function (it) {
        const row = el('div', 'p3p-row');
        row.innerHTML = '<span class="ic">' + pokIcon(it.name, it.icon) + '</span><div class="tx"><b>' + esc(it.name) + '</b><small>' + esc(it.desc) + '</small></div>' +
          '<button class="p3p-buy">🪙 ' + fmt(it.price) + '</button>';
        row.querySelector('.p3p-buy').addEventListener('click', function () { buyItem(it); });
        g.appendChild(row);
      });
      if (!list.length) g.appendChild(el('div', 'p3p-empty', '이번 주에는 이 계절 상품이 없어요'));
      body.appendChild(g);
      body.appendChild(el('div', 'p3p-note', '이번 주 ' + CAT.weekKey(nowDate()) + ' 진열 · 계절 상품은 해당 계절에만 살 수 있어요'));
    };
    draw();
  }
  /* ══════════ 26차 · 상점 여러 개(여러 종류·수량) 한 번에 사고팔기 ══════════
     31차 — ① 이름이 숫자로 바뀌던 버그(수량 칸 대신 이름 <b>를 찾던 것) 수정
            ② 판매가를 희귀도별로 차등 ③ 사기·팔기 모두 종류별 999개까지 */
  const MAX_TRADE = 999;
  const RARITY_SELL = [0, 10, 30, 80, 200, 500];
  /* 31차 — 가격표가 없는 재료도 희귀도에 따라 값이 다르게 */
  var MAT_RARITY = {
    '나뭇가지': 1, '돌': 1, '나무': 1, '풀': 1, '꽃잎': 1, '진흙': 1, '모래': 1, '점토': 1, '깡통': 1, '물': 1,
    '나뭇잎': 2, '철광석': 2, '구리': 2, '철사': 2, '유리': 2, '숯': 2, '석재': 2, '목재': 2, '벽돌': 2, '톱밥': 2, '단단한 나무': 2, '단단한 목재': 2,
    '젖은 점토': 2, '소금': 2, '이끼 낀 돌': 2,
    '은': 3, '조개껍질': 3, '산호': 3, '털실': 3, '옷감': 3,
    '금광석': 4, '수정': 4, '보석': 4,
    '별조각': 5, '화석': 5, '다이아': 5, '금화': 5
  };
  /* 이름으로 물건 정보 찾기 — 상점·도감 생물·제작·요리 순서 */
  function itemInfoOf(name) {
    const n = String(name || '');
    let hit = null;
    try {
      Object.keys(CAT.shop).forEach(function (k) {
        if (hit) return;
        hit = (CAT.shop[k] || []).find(function (x) { return x.name === n; }) || null;
      });
      if (hit) return { price: hit.price, rarity: hit.price >= 800 ? 5 : hit.price >= 600 ? 4 : hit.price >= 400 ? 3 : hit.price >= 200 ? 2 : 1, cat: hit.cat };
      hit = CAT.allCreatures().find(function (x) { return x.name === n; }) || null;
      if (hit) return { price: hit.price || 0, rarity: hit.rarity || 2, cat: '생물' };
      hit = (CAT.trees || []).find(function (x) { return x.name === n; }) || null;
      if (hit) return { price: hit.price || 0, rarity: hit.rarity || 2, cat: '나무' };
      hit = null;
      CAT.craftCats.forEach(function (k) {
        if (hit) return;
        hit = (CAT.craft[k] || []).concat(CAT.craftHidden[k] || []).find(function (x) { return x.name === n; }) || null;
      });
      if (hit) return { price: hit.price || 0, rarity: hit.diff >= 5 ? 5 : hit.diff >= 4 ? 4 : hit.diff >= 3 ? 3 : 2, cat: hit.cat };
      hit = null;
      CAT.cookCats.forEach(function (k) {
        if (hit) return;
        hit = (CAT.cook[k] || []).concat(CAT.cookHidden[k] || []).find(function (x) { return x.name === n; }) || null;
      });
      if (hit) return { price: hit.price || 0, rarity: 3, cat: '음식' };
    } catch (e) { }
    if (MAT_RARITY[n]) return { price: 0, rarity: MAT_RARITY[n], cat: '재료' };
    return null;
  }
  /* 되팔기 가격 — 구매가의 40%, 가격표가 없으면 희귀도(1~5)별 차등가 */
  function sellPriceOf(s) {
    const info = itemInfoOf(s && s.name);
    if (info && info.price) return Math.max(5, Math.floor(info.price * 0.4));
    return Math.max(5, RARITY_SELL[(info && info.rarity) || 2] || 30);
  }
  function rarityOfItem(s) {
    const info = itemInfoOf(s && s.name);
    return (info && info.rarity) || 2;
  }
  /* 수량 고르기 — 1 · 10 · 50 · 99 · 999 */
  function askQty(title, maxN, priceEach, mode, cb) {
    const max = Math.max(1, Math.min(MAX_TRADE, maxN || MAX_TRADE));
    const opts = [1, 10, 50, 99, 999].filter(function (v) { return v <= max; });
    if (!opts.length || opts[opts.length - 1] !== max) opts.push(max);
    const list = opts.map(function (v) {
      return { label: v + '개' + (priceEach ? ' (' + fmt(priceEach * v) + ' 코인)' : ''), run: function () { closeDialog(); cb(v); } };
    });
    showDialog(title, '<b>' + (mode === 'buy' ? '몇 개 살까요?' : '몇 개 팔까요?') + '</b> 최대 ' + max + '개까지 고를 수 있어요.', list.concat([{ label: '닫기', run: closeDialog }]));
  }
  function openMultiTrade(tab) {
    const old = document.getElementById('p3-trade'); if (old) old.remove();
    const wrap = el('div', 'p3-panel on'); wrap.id = 'p3-trade';
    wrap.style.zIndex = 60;
    wrap.innerHTML = '<div class="p3p-head"><b>🛒 여러 개 사고팔기</b><button class="p3p-x" id="p3tr-x" aria-label="닫기">✕</button></div><div class="p3p-body" id="p3tr-body"></div>';
    stage.appendChild(wrap);
    const body = wrap.querySelector('#p3tr-body');
    let mode = 'buy';
    const qty = {};
    const draw = function () {
      body.innerHTML = '';
      body.appendChild(el('div', 'p3p-tools', '')).innerHTML =
        '<button class="p3p-tab' + (mode === 'buy' ? ' on' : '') + '" data-m="buy">🛒 사기</button>' +
        '<button class="p3p-tab' + (mode === 'sell' ? ' on' : '') + '" data-m="sell">💰 팔기</button>';
      body.querySelectorAll('[data-m]').forEach(function (b) {
        b.onclick = function () { mode = b.dataset.m; Object.keys(qty).forEach(function (k) { delete qty[k]; }); draw(); };
      });
      let pool = [];
      if (mode === 'buy') {
        const m = gameMonth();
        const cat = tab || CAT.shopCats[0];
        const weekly = CAT.rotation(CAT.shop[cat], 5, 'shop:' + cat, nowDate());
        pool = weekly.filter(function (x) { return (!x.season || x.season === CAT.seasonOf(m)) && !isGoneName(x.name); })
          .map(function (x) { return { key: x.name, name: x.name, icon: x.icon, price: x.price, max: MAX_TRADE }; });
      } else {
        pool = PS.bag.filter(function (s) { return !isGoneName(s.name); }).map(function (s) {
          return { key: s.name, name: s.name, icon: s.icon, price: sellPriceOf(s), max: Math.min(MAX_TRADE, countItem(s.name)) };
        });
        const seen = {};
        pool = pool.filter(function (x) { if (seen[x.key]) return false; seen[x.key] = 1; return true; });
      }
      if (!pool.length) body.appendChild(el('div', 'p3p-empty', mode === 'buy' ? '이번 주 이 분류에는 살 수 있는 물건이 없어요' : '팔 물건이 없어요'));
      const list = el('div', 'p3p-list');
      pool.forEach(function (it) {
        const n = qty[it.key] || 0;
        const row = el('div', 'p3p-row');
        row.dataset.name = it.name;
        row.innerHTML = '<span class="ic">' + pokIcon(it.name, it.icon) + '</span>' +
          '<div class="tx"><b>' + esc(it.name) + '</b><small>🪙 ' + fmt(it.price) + ' · 최대 ' + it.max + '개</small></div>' +
          '<div class="p3p-tools" style="margin:0"><button class="p3p-tab" data-d="-10">−10</button><button class="p3p-tab" data-d="-1">−</button><b class="qty" style="min-width:28px;text-align:center">' + n + '</b><button class="p3p-tab" data-d="1">＋</button><button class="p3p-tab" data-d="10">＋10</button></div>';
        const qEl = row.querySelector('.qty');
        row.querySelectorAll('[data-d]').forEach(function (b) {
          b.onclick = function (ev) {
            if (ev && ev.stopPropagation) ev.stopPropagation();
            const d = +b.dataset.d;
            qty[it.key] = Math.max(0, Math.min(it.max, (qty[it.key] || 0) + d));
            qEl.textContent = qty[it.key];     /* 31차 — 이름이 아니라 수량 칸만 바꾼다 */
            total();
          };
        });
        list.appendChild(row);
      });
      body.appendChild(list);
      const sum = el('div', 'p3p-info');
      sum.id = 'p3tr-sum';
      body.appendChild(sum);
      const btn = el('button', 'btn primary wide', mode === 'buy' ? '🛒 한 번에 사기' : '💰 한 번에 팔기');
      btn.addEventListener('click', function () { confirmTrade(pool, mode, qty, wrap); });
      body.appendChild(btn);
      total();
      function total() {
        let t = 0, c = 0;
        pool.forEach(function (it) { const n = qty[it.key] || 0; if (n) { t += it.price * n; c += n; } });
        const el2 = document.getElementById('p3tr-sum');
        if (el2) el2.innerHTML = mode === 'buy'
          ? ('🪙 가진 코인 <b>' + fmt(PS.coins) + '</b> · 고른 물건 <b>' + c + '</b>개 · 합계 <b>' + fmt(t) + '</b> 코인' + (t > PS.coins ? ' <span style="color:#D8362E">(코인 부족)</span>' : ''))
          : ('고른 물건 <b>' + c + '</b>개 · 받을 코인 <b>' + fmt(t) + '</b>');
      }
    };
    draw();
    wrap.querySelector('#p3tr-x').addEventListener('click', function () { wrap.remove(); });
    if (window.NAV) { try { NAV.pushView('poko:trade'); } catch (e) { } }
  }
  function confirmTrade(pool, mode, qty, wrap) {
    const picked = pool.filter(function (it) { return (qty[it.key] || 0) > 0; });
    if (!picked.length) return toast('아무것도 고르지 않았어요');
    let totalPrice = 0, totalN = 0, out = [];
    picked.forEach(function (it) { totalPrice += it.price * qty[it.key]; totalN += qty[it.key]; out.push(it.name + ' ×' + qty[it.key]); });
    if (mode === 'buy') {
      if (PS.coins < totalPrice) return toast('코인이 부족해요 (' + fmt(totalPrice) + ' 필요)');
      /* 가방 칸이 모자라면 아무것도 사지 않는다 */
      let needSlots = 0;
      picked.forEach(function (it) {
        const has = PS.bag.some(function (s) { return s.name === it.name; });
        if (!has) needSlots += 1;
      });
      if (freeBagSlots() < needSlots) return toast('가방 칸이 모자라요 — 정리하고 다시 시도해요');
      PS.coins -= totalPrice;
      picked.forEach(function (it) {
        const r = addItem(it.name, it.icon, qty[it.key], { cat: it.cat });
        if (!r.ok) dropToGround(it.name, it.icon, qty[it.key], it.cat || '일반');
      });
      SND.coin && SND.coin();
      toast('🛒 ' + totalN + '개를 샀어요 — ' + fmt(totalPrice) + ' 코인');
      try { autoFace('joy', 1600); } catch (e) { }
    } else {
      picked.forEach(function (it) { removeItem(it.name, qty[it.key]); });
      PS.coins += totalPrice;
      SND.coin && SND.coin();
      toast('💰 ' + totalN + '개를 팔았어요 — +' + fmt(totalPrice) + ' 코인');
    }
    saveState();
    if (wrap) wrap.remove();
    renderPanel();
  }

  /* 한 가지 물건 사기 — 1개부터 999개까지 수량을 골라 산다 */
  function buyItem(it) {
    askQty('🛒 ' + it.name, MAX_TRADE, it.price, 'buy', function (n) {
      const cost = it.price * n;
      if (PS.coins < cost) { try { autoFace('sad', 1600); } catch (e) { } return toast('코인이 부족해요 (' + fmt(cost) + ' 필요)'); }
      const had = PS.bag.some(function (s) { return s.name === it.name; });
      if (!had && freeBagSlots() < 1) return toast('가방이 가득 찼어요');
      const res = addItem(it.name, it.icon, n, { cat: it.cat });
      if (res.full && res.added < n) {
        dropToGround(it.name, it.icon, n - res.added, it.cat || '일반');
        toast('가방이 차서 ' + (n - res.added) + '개는 발밑에 떨어졌어요');
      }
      PS.coins -= cost; saveState(); renderPanel();
      toast('🛒 ' + it.name + ' ' + n + '개를 샀어요 — ' + fmt(cost) + ' 코인');
      SND.coin && SND.coin();
    });
  }
  /* 한 가지 물건 팔기 — 희귀도별 가격으로 999개까지 */
  function sellMenu() {
    const sellable = PS.bag.filter(function (s) { return !isGoneName(s.name); });
    if (!sellable.length) return toast('팔 물건이 없어요');
    showDialog('물건 팔기', '무엇을 팔까요? (구매가의 40% · 가격표가 없는 물건은 희귀도에 따라 값이 달라요)', sellable.slice(0, 8).map(function (s) {
      const pr = sellPriceOf(s);
      return { label: s.name + ' ×1 (+' + fmt(pr) + ')', run: function () {
        closeDialog();
        askQty('💰 ' + s.name, Math.min(MAX_TRADE, countItem(s.name)), pr, 'sell', function (n) {
          removeItem(s.name, n); PS.coins += pr * n; saveState(); renderPanel();
          toast('💰 ' + s.name + ' ' + n + '개를 팔았어요 +' + fmt(pr * n));
          SND.coin && SND.coin();
        });
      } };
    }).concat([{ label: '닫기', run: closeDialog }]));
  }
  /* 가진 옷을 되팔기(사 온 값의 40%) */
  function sellClothesMenu() {
    const owned = PS.clothesOwned.slice(0, 6);
    const find = function (cid) {
      for (const k in CAT.clothes) {
        const hit = (CAT.clothes[k] || []).find(function (x) { return x.id === cid; });
        if (hit) return hit;
      }
      return null;
    };
    if (!owned.length) return toast('팔 옷이 없어요');
    showDialog('옷 팔기', '가진 옷을 되팔면 산 값의 40%를 받아요.', owned.map(function (cid) {
      const it = find(cid);
      if (!it) return null;
      return { label: it.icon + ' ' + it.name + ' (+' + fmt(Math.floor(it.price * 0.4)) + ')', run: function () {
        const i = PS.clothesOwned.indexOf(cid);
        if (i < 0) return closeDialog();
        PS.clothesOwned.splice(i, 1);
        PS.coins += Math.floor(it.price * 0.4);
        saveState(); renderPanel(); closeDialog();
        toast(it.name + '을(를) 팔았어요');
      } };
    }).filter(Boolean).concat([{ label: '닫기', run: closeDialog }]));
  }
  function barterMenu() {
    const opts = [['나뭇가지 5개 → 돌 3개', '나뭇가지', 5, '돌', 3], ['돌 5개 → 철광석 1개', '돌', 5, '철광석', 1], ['철광석 3개 → 금광석 1개', '철광석', 3, '금광석', 1]];
    showDialog('물물교환', '재료를 다른 재료로 바꿔요.', opts.map(function (o) {
      return { label: o[0], run: function () {
        if (countItem(o[1]) < o[2]) return toast(o[1] + '이(가) 부족해요');
        removeItem(o[1], o[2]); addItem(o[3], '🪨', o[4], {});
        saveState(); renderPanel(); closeDialog(); toast('교환 완료!');
      } };
    }).concat([{ label: '닫기', run: closeDialog }]));
  }

  /* ── 의상실 ── */
  function panelBoutique(body) {
    body.innerHTML = '';
    let tab = 'top';
    const cats = [['상의', 'top'], ['하의', 'bottom'], ['신발', 'shoes'], ['모자', 'hats'], ['장갑', 'gloves'], ['양말', 'socks'], ['액세서리', 'acc'], ['세트', 'sets']];
    const draw = function () {
      body.innerHTML = '';
      body.appendChild(el('div', 'p3p-info', '입고는 매주 5벌씩 · 계절 의상은 그 계절에만 살 수 있어요 · <button class="p3p-link" id="p3p-custom">맞춤 주문</button> · <button class="p3p-link" id="p3p-clsell">옷 팔기</button>'));
      body.querySelector('#p3p-custom').addEventListener('click', openCustomOrder);
      body.querySelector('#p3p-clsell').addEventListener('click', sellClothesMenu);
      const bar = listToolbar(body, { tabs: cats });
      bar.querySelectorAll('.p3p-tab').forEach(function (b, i) {
        b.classList.toggle('on', cats[i][1] === tab);
        b.onclick = function () { tab = cats[i][1]; page = 0; draw(); };
      });
      const list = CAT.rotation(CAT.clothes[tab], 5, 'cl:' + tab, nowDate());
      const m = gameMonth();
      const g = el('div', 'p3p-list');
      list.forEach(function (it) {
        const seasonOK = !it.season || it.season === CAT.seasonOf(m);
        const owned = PS.clothesOwned.indexOf(it.id) >= 0;
        const row = el('div', 'p3p-row');
        row.innerHTML = '<span class="ic" style="background:' + it.color + '22;border-color:' + it.color + '55">' + pokIcon(it.name, it.icon) + '</span>' +
          '<div class="tx"><b>' + esc(it.name) + '</b><small>' + (it.season || '사계절') + ' · ' + it.rarity + '성급</small></div>' +
          '<button class="p3p-buy"' + (seasonOK ? '' : ' disabled') + '>' + (owned ? '보유' : seasonOK ? '🪙 ' + fmt(it.price) : '계절 아님') + '</button>';
        if (!owned && seasonOK) row.querySelector('.p3p-buy').addEventListener('click', function () {
          if (PS.coins < it.price) return toast('코인이 부족해요');
          PS.coins -= it.price; PS.clothesOwned.push(it.id);
          addItem(it.name, it.icon, 1, { cat: it.catName, data: { color: it.color, style: it.style } });
          if (it.cat === 'top') PS.ovTop = it.color;
          if (it.cat === 'bottom') PS.ovBot = it.color;
          if (it.cat === 'shoes') PS.ovShoe = it.color;
          rebuildPlayerLook(); saveState(); renderPanel(); toast(it.name + '을(를) 샀어요');
        });
        g.appendChild(row);
      });
      body.appendChild(g);
      body.appendChild(el('div', 'p3p-note', '옷은 가방에서 눌러 바로 입을 수 있어요. 수납장에 넣은 옷은 꺼내야 입을 수 있어요.'));
    };
    draw();
  }
  const DESIGNS = ['민소매', '반팔', '긴팔', '후드', '원피스', '정장', '점프수트', '코트', '한복', '교복', '잠옷', '스포츠', '바람막이', '케이프', '조끼', '셔츠', '니트', '패딩', '작업복', '우주복'];
  const PATTERNS = ['민무늬', '줄무늬', '체크', '물방울', '꽃무늬', '별무늬', '하트', '구름', '잎사귀', '깃털', '물결', '기하학', '땡땡이', '그라데이션', '카모', '타이다이', '레이스', '자수', '프린트', '스팽글'];
  function openCustomOrder() {
    let design = 0, color = 0, pattern = 0;
    const draw = function () {
      const price = 2000 + design * 100 + color * 50 + pattern * 80;
      showDialog('맞춤 주문', '디자인 × 색 × 무늬를 골라 나만의 옷을 만들어요. 어려운 디자인일수록 문제도 어려워져요.' +
        '<div class="p3p-cust"><label>디자인 <select id="co-d">' + DESIGNS.map(function (d, i) { return '<option value="' + i + '"' + (i === design ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></label>' +
        '<label>색 <select id="co-c">' + CAT.colors.map(function (c, i) { return '<option value="' + i + '"' + (i === color ? ' selected' : '') + '>' + c[0] + '</option>'; }).join('') + '</select></label>' +
        '<label>무늬 <select id="co-p">' + PATTERNS.map(function (d, i) { return '<option value="' + i + '"' + (i === pattern ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></label>' +
        '<div class="co-price">가격 <b>' + fmt(price) + '</b> 코인 · 난이도 ' + (1 + Math.floor((design + pattern) / 8)) + '</div></div>',
        [{ label: '주문하기 (문제 풀기)', run: function () { orderCustom(design, color, pattern, price); } }, { label: '닫기', run: closeDialog }]);
      ['co-d', 'co-c', 'co-p'].forEach(function (id, i) {
        const s = document.getElementById(id); if (!s) return;
        s.onchange = function () { if (i === 0) design = +s.value; else if (i === 1) color = +s.value; else pattern = +s.value; closeDialog(true); draw(); };
      });
    };
    draw();
  }
  /* 지금 고른 과목·묶음 — 포코피아 문제도 같은 과목에서 낸다 */
  /* 26차 — 포코피아 흐름 안에서 한 문제를 낸다.
     제작·요리·기술 습득·라프라스 출항 직전에 불러, 맞히면 진행하고 틀리면 다시 도전한다. */
  function askQuiz(then, label) {
    const sid = curSubject();
    const go = function (q) {
      if (q && window.QUIZ && QUIZ.ask) {
        QUIZ.ask(q, function (ok) { then(!!ok); }, label || '포코피아 미션');
      } else then(true);
    };
    if (window.QUIZ && QUIZ.readyFor && QUIZ.nextAsync && !QUIZ.readyFor(sid)) {
      toast('📚 문제 은행 불러오는 중…');
      QUIZ.nextAsync(sid, { hard: (window.STORE && STORE.diff && STORE.diff() === 'hard'), gameId: 'poko' })
        .then(go).catch(function () { go(null); });
      return;
    }
    go(window.QUIZ && QUIZ.next ? QUIZ.next(sid, { hard: (window.STORE && STORE.diff && STORE.diff() === 'hard'), gameId: 'poko' }) : null);
  }
  function curSubject() {
    const ls = S.state && S.state.lastSubject;
    if (ls && (/^(kor|math|eng|hist|sci|soc|hanja)$/.test(ls) || (S.isGroup && S.isGroup(ls)))) return ls;
    return 'kor';
  }
  function orderCustom(d, c, p, price) {
    if (PS.coins < price) return toast('코인이 부족해요');
    const diff = 1 + Math.floor((d + p) / 8);
    const sid = curSubject();
    const start = function (q) {
      closeDialog();
      if (q && window.QUIZ && QUIZ.ask) {
        QUIZ.ask(q, function (ok) {
          if (!ok) { toast('문제를 틀려 주문이 취소됐어요. 다시 도전!'); return; }
          finishCustom(d, c, p, price);
        }, '맞춤 의상 주문 · 난이도 ' + diff);
      } else finishCustom(d, c, p, price);
    };
    /* 문제 은행이 아직이면 먼저 받아 둔 뒤 낸다(다른 학년 문제가 섞이지 않게) */
    if (window.QUIZ && QUIZ.readyFor && QUIZ.nextAsync && !QUIZ.readyFor(sid)) {
      closeDialog();
      toast('문제 은행 불러오는 중…');
      QUIZ.nextAsync(sid, { hard: S.diff() === 'hard', gameId: 'poko' })
        .then(start).catch(function () { start(null); });
      return;
    }
    start(window.QUIZ && QUIZ.next ? QUIZ.next(sid, { hard: S.diff() === 'hard', gameId: 'poko' }) : null);
  }
  function finishCustom(d, c, p, price) {
    PS.coins -= price;
    const name = CAT.colors[c][0] + ' ' + PATTERNS[p] + ' ' + DESIGNS[d];
    addItem(name, '👗', 1, { cat: '세트', data: { color: CAT.colors[c][1], design: DESIGNS[d], pattern: PATTERNS[p] } });
    PS.clothesOwned.push('custom_' + Date.now());
    saveState(); renderPanel(); toast(name + ' 완성!');
  }

  /* ── 제작 ── */
  /* 🎁 초반 기본 레시피 — 처음부터( Lv.1 ) 만들 수 있게 재료를 가볍게 둔 네 가지.
     제작대·잠자리채·낚싯대·새총은 초반 진행에 꼭 필요해서, 안내소 꾸러미로도 한 번에 받을 수 있다. */
  var STARTER_RECIPES = [
    { key: 'start_bench', name: '제작대', icon: '🔨', mats: { '나뭇가지': 2, '돌': 2 }, cat: '가구', lv: 1, desc: '어디서나 펼쳐 쓰는 휴대 제작대' },
    { key: 'start_net', name: '잠자리채', icon: '🦋', mats: { '나뭇가지': 2, '돌': 1 }, cat: '도구', lv: 1, desc: '곤충을 잡는 채 — 채집하기' },
    { key: 'start_rod', name: '낚싯대', icon: '🎣', mats: { '나뭇가지': 3, '돌': 1 }, cat: '도구', lv: 1, desc: '물가에서 낚시 — 채집하기' },
    { key: 'start_sling', name: '새총', icon: '🎯', mats: { '나뭇가지': 2, '돌': 1 }, cat: '도구', lv: 1, desc: '하늘의 선물풍선 터트리기 — 들기' }
  ];
  function starterRecipe(key) { return STARTER_RECIPES.find(function (r) { return r.key === key; }); }
  /* 20차 11번 — 제작·요리 창에는 처음부터 기본 레시피만 보이고,
     나머지는 레벨업·미션·상점·숨은 레시피로 '얻어야' 목록에 추가된다. */
  function openRecipes() { if (!PS.openRecipes) PS.openRecipes = []; return PS.openRecipes; }
  function hidRecipes() { if (!PS.hiddenRecipes) PS.hiddenRecipes = []; return PS.hiddenRecipes; }
  function recipeOpen(it) {
    if (!it) return false;
    if (it.hidden) return hidRecipes().indexOf(it.id) >= 0;
    return openRecipes().indexOf(it.id) >= 0;
  }
  function recipeCount(kind) {
    const all = kind === 'cook' ? CAT.cookCats.reduce(function (n, c) { return n + CAT.cook[c].length; }, 0)
      : CAT.craftCats.reduce(function (n, c) { return n + CAT.craft[c].length; }, 0);
    const have = openRecipes().filter(function (id) { return id.indexOf(kind === 'cook' ? 'ck_' : 'cr_') === 0; }).length;
    return { have: have, all: all };
  }
  function unlockRecipe(it, quiet) {
    if (!it) return false;
    if (recipeOpen(it)) return false;
    if (it.hidden) hidRecipes().push(it.id); else openRecipes().push(it.id);
    saveState();
    if (!quiet) toast('📖 새 레시피: ' + (it.icon || '') + ' ' + it.name + (it.hidden ? ' (숨은 레시피)' : ''));
    return true;
  }
  function unlockRandomRecipe(kind, n) {
    const pool = [];
    if (kind === 'cook') CAT.cookCats.forEach(function (c) { pool.push.apply(pool, CAT.cook[c]); });
    else CAT.craftCats.forEach(function (c) { pool.push.apply(pool, CAT.craft[c]); });
    const open = pool.filter(function (it) { return !recipeOpen(it); });
    let got = 0;
    for (let i = 0; i < (n || 1) && open.length; i++) {
      const it = open.splice(Math.floor(Math.random() * open.length), 1)[0];
      if (unlockRecipe(it, true)) got++;
    }
    return got;
  }
  /* 오늘의 미션을 하나 끝낼 때마다 레시피 하나 — 자주 불리는 저장 함수에서 8초에 한 번만 확인한다 */
  function recipeMissionTick() {
    const now = Date.now();
    if (recipeMissionTick.t && now - recipeMissionTick.t < 8000) return;
    recipeMissionTick.t = now;
    const k = dateKey();
    PS.mDone = PS.mDone || {};
    let got = 0;
    todayMissions().forEach(function (m) {
      const key = k + ':' + m.id;
      if (PS.mDone[key]) return;
      if (missionProgress(m) < m.goal) return;
      PS.mDone[key] = 1;
      got += unlockRandomRecipe(Math.random() < 0.5 ? 'cook' : 'craft', 1);
    });
    if (got) { saveState(); toast('📜 미션 완료 — 새 레시피 ' + got + '개를 얻었어요!'); }
  }
  function craftStarter(it) {
    /* 26차 — 기본 레시피도 물품 제작이므로 직전에 학습문제 */
    if (!it.quizPassed) {
      askQuiz(function (ok) {
        if (!ok) return toast('📚 문제를 틀려 제작이 취소됐어요 — 다시 도전!');
        var it2 = Object.assign({}, it, { quizPassed: true });
        addExp(4); saveState();
        craftStarter(it2);
      }, '제작 · ' + it.name);
      return;
    }
    if (!it) return;
    if (!nearCraftBench()) return toast('🔨 제작대 앞에서만 만들 수 있어요 — 우리 집 옆 제작대로 가세요');
    if (PS.level < (it.lv || 1)) return toast('🔒 Lv.' + it.lv + '부터 만들 수 있어요');
    var lack = Object.keys(it.mats).filter(function (k) { return countItem(k) < it.mats[k]; });
    if (lack.length) { try { autoFace('sad', 1600); } catch (e) { } return toast('재료가 부족해요 — ' + lack.map(function (k) { return k + ' ' + it.mats[k]; }).join(', ')); }
    if (P.crafting) return toast('이미 제작 중이에요');
    /* 26차: 기본 레시피도 망치·톱으로 뚝딱거린 뒤 완성된다 */
    P.crafting = true;
    if (playerChar) { playerChar.hold('hammer'); playerChar.hold('saw'); }
    playPose('craft', 1.2);
    try { sxBurst(P.pos.x, P.y + 1.0, P.pos.z, 0xFFE0A0, 10); } catch (e) { }
    if (SND.tap) SND.tap();
    toast('🔨 ' + it.icon + ' ' + it.name + ' 만드는 중… 뚝딱뚝딱');
    setTimeout(function () {
      P.crafting = false;
      if (!nearCraftBench()) { toast('제작대에서 멀어져 취소됐어요'); renderPanel(); return; }
      Object.keys(it.mats).forEach(function (k) { removeItem(k, it.mats[k]); });
      giveStarter(it);
      PS.stats.crafted = (PS.stats.crafted || 0) + 1;
      addExp(10); saveState(); renderPanel();
      toast('🎁 ' + it.icon + ' ' + it.name + ' 완성! (기본 레시피)');
      try { autoFace('happy', 2200); } catch (e) { }
      try { sxBurst(P.pos.x, P.y + 1.0, P.pos.z, 0xFFF2C0, 14); } catch (e) { }
      SND.win && SND.win();
    }, 1250);
  }
  /* 레시피를 보유로 만들고 도구·아이템을 실제로 준다 */
  function giveStarter(it) {
    if (!it) return;
    PS.recipes = PS.recipes || {};
    PS.recipes[it.key] = PS.recipes[it.key] || Date.now();
    if (it.key === 'start_bench') {
      PS.benchKit = true;
      addItem('제작대', '🔨', 1, { cat: '가구' });
    } else if (it.key === 'start_net') { PS.tools.net = (PS.tools.net || 0) + 40; addItem('잠자리채', '🦋', 1, { cat: '도구' }); }
    else if (it.key === 'start_rod') { PS.tools.rod = (PS.tools.rod || 0) + 40; addItem('낚싯대', '🎣', 1, { cat: '도구' }); }
    else if (it.key === 'start_sling') { addItem('새총', '🎯', 1, { cat: '도구' }); }
  }
  /* 안내소 — 초반 도구 꾸러미(한 번) */
  function grantStarterKit() {
    if (PS.starterKit) return toast('이미 받았어요 — 제작에서 다시 만들 수 있어요');
    PS.starterKit = true;
    STARTER_RECIPES.forEach(giveStarter);
    saveState();
    if (curPanel === 'info') renderPanel();
    toast('🎁 초반 도구 꾸러미를 받았어요 — 제작대·잠자리채·낚싯대·새총');
    SND.win && SND.win();
  }
  function panelCraft(body) {
    body.innerHTML = '';
    const bench = nearCraftBench();
    /* 26차 — 포코피아에서는 바이크를 없앴다(바이올렛 미라이돈 라이드는 유지) */
    const CATS = CAT.craftCats.filter(function (c) { return c !== '바이크'; });
    let cat = CATS[0];
    const draw = function () {
      body.innerHTML = '';
      body.appendChild(el('div', 'p3p-info', '🔨 제작대에서 한 번에 하나씩 · 재료: 나뭇가지·돌·철광석·금광석·별조각 · 숨은 레시피는 2% 확률로 발견'));
      /* 26차: 제작대 앞에서만 제작 — 멀면 목록만 보이고 버튼이 잠긴다 */
      if (!bench) body.appendChild(el('div', 'p3p-note', '⚠️ 제작은 <b>제작대 앞에서만</b> 할 수 있어요 — 우리 집 옆 기본 제작대(또는 서브섬 제작대)로 가세요'));
      else body.appendChild(el('div', 'p3p-note', '🔨 제작대 앞이에요 — 망치와 톱으로 뚝딱거리면 완성돼요'));
      /* 🎁 초반 기본 레시피 — Lv.1부터 */
      body.appendChild(el('div', 'p3p-info', '🎁 <b>초반 기본 레시피</b> — Lv.1부터 만들 수 있어요 · 제작대·잠자리채·낚싯대·새총'));
      const sg = el('div', 'p3p-list');
      STARTER_RECIPES.filter(function (x) { return !isGoneName(x.name); }).forEach(function (it) {
        const own = !!(PS.recipes && PS.recipes[it.key]);
        const can = !!bench && Object.keys(it.mats).every(function (k) { return countItem(k) >= it.mats[k]; });
        const row = el('div', 'p3p-row');
        row.style.background = '#F4F9EE';
        row.innerHTML = '<span class="ic">' + it.icon + '</span><div class="tx"><b>' + esc(it.name) + (own ? ' ✅' : '') + '</b><small>' +
          Object.keys(it.mats).map(function (k) { return k + ' ' + it.mats[k]; }).join(' · ') + ' · ' + esc(it.desc) + '</small></div>' +
          '<button class="p3p-buy"' + (can ? '' : ' disabled') + '>' + (own ? '더 만들기' : '제작') + '</button>';
        if (can) row.querySelector('button').addEventListener('click', function () { craftStarter(it); });
        sg.appendChild(row);
      });
      body.appendChild(sg);
      /* DIY 약 — 쏘임·물림 치료 */
      const med = el('div', 'p3p-row');
      med.style.background = '#EFF8EC';
      const canMed = countItem('풀') >= 3 && countItem('열매') >= 2;
      med.innerHTML = '<span class="ic">💊</span><div class="tx"><b>약 (해독제)</b><small>풀 3 · 열매 2 · 쏘임·물림 상태를 치료</small></div><button class="p3p-buy"' + (canMed ? '' : ' disabled') + '>제작</button>';
      if (canMed) med.querySelector('button').addEventListener('click', function () {
        removeItem('풀', 3); removeItem('열매', 2);
        addItem('약', '💊', 1, { cat: '일반' });
        if (playerChar) { playerChar.hold('hammer'); playerChar.hold('saw'); }
        playPose('craft', 1.2);
        saveState(); renderPanel(); toast('💊 약을 만들었어요');
      });
      body.appendChild(med);
      /* 33차 — 물 타입 가공으로 만든 소금의 쓰임: 소금절임(음식) */
      const salted = el('div', 'p3p-row');
      salted.style.background = '#EFF6FA';
      const canSalt = countItem('소금') >= 1 && countItem('열매') >= 2;
      salted.innerHTML = '<span class="ic">🥬</span><div class="tx"><b>소금절임</b><small>소금 1 · 열매 2 · 물 타입 집에서 만든 소금으로 절인 반찬</small></div><button class="p3p-buy"' + (canSalt ? '' : ' disabled') + '>제작</button>';
      if (canSalt) salted.querySelector('button').addEventListener('click', function () {
        removeItem('소금', 1); removeItem('열매', 2);
        addItem('소금절임', '🥬', 1, { cat: '음식' });
        if (playerChar) playerChar.hold('hammer');
        playPose('craft', 1.1);
        saveState(); renderPanel(); toast('🥬 소금절임을 만들었어요 — 먹으면 기력이 올라요');
      });
      body.appendChild(salted);
      const bar = listToolbar(body, { tabs: CATS.map(function (c) { return [c, c]; }) });
      bar.querySelectorAll('.p3p-tab').forEach(function (b, i) {
        b.classList.toggle('on', CATS[i] === cat);
        b.onclick = function () { cat = CATS[i]; page = 0; draw(); };
      });
      /* 20차 11번: 기본은 잠겨 있고, 얻은 레시피만 목록에 보인다 */
      const rc = recipeCount('craft');
      body.appendChild(el('div', 'p3p-note', '📖 보유 레시피 ' + rc.have + ' / ' + rc.all + ' — 레벨업·미션·상점·숨은 레시피로 더 얻어요'));
      const items = CAT.craft[cat].filter(recipeOpen).concat(CAT.craftHidden[cat].filter(recipeOpen)).filter(function (x) { return !isGoneName(x.name); });
      const per = 25;
      const g = el('div', 'p3p-list');
      items.slice(page * per, page * per + per).forEach(function (it) {
        /* 사다리는 Lv.5부터 — 절벽·언덕을 오르는 제작품 */
        const needLv = /사다리/.test(it.name) ? 5 : 1;
        const lvOK = PS.level >= needLv;
        const can = lvOK && Object.keys(it.mats).every(function (k) { return countItem(k) >= it.mats[k]; });
        const row = el('div', 'p3p-row');
        row.innerHTML = '<span class="ic">' + pokIcon(it.name, it.icon) + '</span><div class="tx"><b>' + esc(it.name) + (it.hidden ? ' ✨' : '') + (needLv > 1 ? ' <i style="color:#8A7AA0">Lv.' + needLv + '~</i>' : '') + '</b><small>' +
          Object.keys(it.mats).filter(function (k) { return it.mats[k] > 0; }).map(function (k) { return k + ' ' + it.mats[k]; }).join(' · ') +
          (it.durability ? ' · 내구도 ' + it.durability : '') + (lvOK ? '' : ' · 🔒 Lv.' + needLv + '부터') + '</small></div><button class="p3p-buy"' + (can ? '' : ' disabled') + '>' + (lvOK ? '제작' : '🔒') + '</button>';
        if (can) row.querySelector('.p3p-buy').addEventListener('click', function () { craftItem(it); });
        g.appendChild(row);
      });
      body.appendChild(g);
      pager(body, items.length, per, draw);
    };
    draw();
  }
  function craftItem(it) {
    if (!nearCraftBench()) return toast('🔨 제작대 앞에서만 만들 수 있어요 — 우리 집 옆 제작대로 가세요');
    if (P.crafting) return toast('이미 제작 중이에요');
    /* 26차 — 물품 제작 직전에 학습문제. 맞히면 보너스 경험치와 함께 완성 */
    if (!it.quizPassed) askQuiz(function (ok) {
      if (!ok) return toast('📚 문제를 틀려 제작이 취소됐어요 — 다시 도전!');
      var it2 = Object.assign({}, it, { quizPassed: true });
      addExp(6); saveState();
      craftItem(it2);
    }, '제작 · ' + it.name);
    if (!it.quizPassed) return;
    Object.keys(it.mats).forEach(function (k) { removeItem(k, it.mats[k]); });
    P.crafting = true;
    const sec = Math.min(4, it.duration / 1000);
    if (playerChar) { playerChar.hold('hammer'); playerChar.hold('saw'); }
    playPose('craft', sec);
    try { sxBurst(P.pos.x, P.y + 1.0, P.pos.z, 0xFFE0A0, 10); } catch (e) { }
    if (SND.tap) SND.tap();
    toast('🔨 ' + it.name + ' 제작 중… 뚝딱뚝딱 (' + Math.round(it.duration / 1000) + '초)');
    setTimeout(function () {
      P.crafting = false;
      try { sxBurst(P.pos.x, P.y + 1.0, P.pos.z, 0xFFF2C0, 14); } catch (e) { }
      const r = addItem(it.name, it.icon, 1, { cat: /도구|낚시|원예|채집/.test(it.cat) ? '도구' : '가구', data: { durability: it.durability, size: it.size, id: it.id } });
      if (!r.ok) dropToGround(it.name, it.icon, 1, '가구');
      PS.stats.crafted++;
      // 숨은 레시피 발견 2%
      if (Math.random() < 0.02 && PS.hiddenRecipes.length < 110) {
        const pool = CAT.craftHidden[it.cat];
        const h = pool[Math.floor(Math.random() * pool.length)];
        if (PS.hiddenRecipes.indexOf(h.id) < 0) { PS.hiddenRecipes.push(h.id); toast('✨ 숨은 레시피 발견! ' + h.name); }
      }
      addExp(10); saveState(); if (curPanel === 'craft') renderPanel();
      SND.win && SND.win();
      try { autoFace('happy', 2200); } catch (e) { }
    }, Math.min(4000, it.duration));
  }

  /* ── 요리 ── */
  function panelCook(body) {
    if (PS.level < 10) { body.innerHTML = '<div class="p3p-empty">🍳 요리는 <b>Lv.10</b>부터 열려요.<br>지금 Lv.' + PS.level + '</div>'; return; }
    const station = nearCookStation();
    body.innerHTML = '';
    let cat = CAT.cookCats[0];
    const draw = function () {
      body.innerHTML = '';
      body.appendChild(el('div', 'p3p-info', '조리대·전자렌지·가스렌지·오븐·에어프라이어·도마 앞에서만 요리할 수 있어요. (우리 집 주방)'));
      if (!station) body.appendChild(el('div', 'p3p-note', '⚠️ 조리대 앞에서만 요리할 수 있어요 — 우리 집 주방으로 가 보세요'));
      const bar = listToolbar(body, { tabs: CAT.cookCats.map(function (c) { return [c, c]; }) });
      bar.querySelectorAll('.p3p-tab').forEach(function (b, i) {
        b.classList.toggle('on', CAT.cookCats[i] === cat);
        b.onclick = function () { cat = CAT.cookCats[i]; page = 0; draw(); };
      });
      const rc = recipeCount('cook');
      body.appendChild(el('div', 'p3p-note', '📖 보유 요리 레시피 ' + rc.have + ' / ' + rc.all + ' — 레벨업·미션·상점으로 더 얻어요'));
      const items = CAT.cook[cat].filter(recipeOpen).concat(CAT.cookHidden[cat].filter(recipeOpen));
      const per = 25;
      const g = el('div', 'p3p-list');
      items.slice(page * per, page * per + per).forEach(function (it) {
        const can = station && Object.keys(it.mats).every(function (k) { return countItem(k) >= it.mats[k]; });
        const row = el('div', 'p3p-row');
        row.innerHTML = '<span class="ic">' + pokIcon(it.name, it.icon) + '</span><div class="tx"><b>' + esc(it.name) + (it.hidden ? ' ✨' : '') + '</b><small>' +
          Object.keys(it.mats).map(function (k) { return k + ' ' + it.mats[k]; }).join(' · ') + '</small></div><button class="p3p-buy"' + (can ? '' : ' disabled') + '>요리</button>';
        if (can) row.querySelector('.p3p-buy').addEventListener('click', function () {
          /* 26차 — 요리 직전 학습문제 */
          askQuiz(function (ok) {
            if (!ok) return toast('📚 문제를 틀려 요리가 취소됐어요 — 다시 도전!');
            Object.keys(it.mats).forEach(function (k) { removeItem(k, it.mats[k]); });
            if (playerChar) playerChar.hold('ladle');
            playPose('cook', 1.3);
            toast(it.name + ' 요리 중…');
            setTimeout(function () {
              const r = addItem(it.name, it.icon, 1, { cat: '음식' });
              if (!r.ok) dropToGround(it.name, it.icon, 1, '음식');
              PS.stats.cooked++; addExp(12); saveState(); if (curPanel === 'cook') renderPanel();
              toast(it.name + ' 완성! 먹으면 ' + it.buff + ' +' + it.buffPct + '%');
            }, 1200);
          }, '요리 · ' + it.name);
        });
        g.appendChild(row);
      });
      body.appendChild(g);
      pager(body, items.length, per, draw);
    };
    draw();
  }

  /* ── 박물관 ── */
  function panelMuseum(body) {
    body.innerHTML = '';
    body.appendChild(el('div', 'p3p-info', '🦉 야부엉 관장 · 기증한 생물 <b>' + PS.museum.length + '종</b> · 기증품 <b>' + PS.museumItems.length + '점</b><br>기증한 생물은 박물관 안 전시대에 실제로 전시돼요'));
    const donate = el('button', 'btn primary', '🎁 기증할 생물 고르기');
    donate.style.margin = '0 0 10px';
    donate.addEventListener('click', function () {
      const items = PS.bag.filter(function (s) { return s.cat === '곤충' || s.cat === '해양생물' || s.cat === '식물'; });
      if (!items.length) return toast('기증할 생물이 없어요');
      showDialog('기증하기', '박물관에 기증할 생물을 골라요.', items.slice(0, 8).map(function (s) {
        return { label: s.icon + ' ' + s.name, run: function () {
          removeItem(s.name, 1);
          if (PS.museum.indexOf(s.key) < 0) PS.museum.push(s.key);
          PS.museumItems.push({ name: s.name, icon: s.icon, date: dateKey() });
          PS.stats.donated++; addExp(20); saveState(); renderPanel(); closeDialog(); toast(s.name + ' 기증 완료!');
        } };
      }).concat([{ label: '닫기', run: closeDialog }]));
    });
    body.appendChild(donate);
    const halls = ['곤충관', '해양관', '식물관'];
    const g = el('div', 'p3p-halls');
    halls.forEach(function (h) {
      const box = el('div', 'p3p-hall');
      box.innerHTML = '<h4>' + h + '</h4>';
      const items = PS.museumItems.slice(-9);
      const row = el('div', 'p3p-grid');
      items.forEach(function (i) { row.appendChild(el('div', 'p3p-item', '<span class="ic">' + i.icon + '</span><span class="nm">' + esc(i.name) + '</span>')); });
      if (!items.length) row.appendChild(el('div', 'p3p-empty', '아직 비어 있어요'));
      box.appendChild(row); g.appendChild(box);
    });
    body.appendChild(g);
  }

  /* ── 안내소 ── */
  function panelInfo(body) {
    body.innerHTML = '';
    const m = PS.missions;
    body.appendChild(el('div', 'p3p-info', '섬 안내 · 임무 · 시설 구입을 도와드려요'));
    /* 🎁 초반 도구 꾸러미 — 제작대·잠자리채·낚싯대·새총을 한 번에 */
    if (!PS.starterKit) {
      const kit = el('button', 'btn primary wide', '🎁 초반 도구 꾸러미 받기 (제작대·잠자리채·낚싯대·새총)');
      kit.addEventListener('click', grantStarterKit);
      body.appendChild(kit);
    } else {
      body.appendChild(el('div', 'p3p-note', '✅ 초반 도구 꾸러미를 받았어요 — 🔨 제작에서 다시 만들 수 있어요'));
    }
    const shortcuts = el('div', 'p3p-tools');
    [['🛠️ 재료 가공', 'process'], ['👥 포켓몬 친구', 'friend'], ['🏗️ 토목·건축', 'build']].forEach(function (x) {
      const b = el('button', 'btn wide', x[0]);
      b.addEventListener('click', function () { openPanel(x[1]); });
      shortcuts.appendChild(b);
    });
    body.appendChild(shortcuts);
    const guide = el('div', 'p3p-quests');
    guide.innerHTML =
      '<div class="p3p-quest"><b>🏠 집 확장 임무</b><span>' + (m.house >= 2 ? '완료!' : '나뭇가지 10 · 돌 5 모으기 (' + Math.min(10, countItem('나뭇가지')) + '/10)') + '</span><button data-q="house">진행</button></div>' +
      '<div class="p3p-quest"><b>🌉 다리 건설 임무</b><span>' + (m.bridge >= 1 ? '완료!' : '나무 5 · 돌 10 모으기') + '</span><button data-q="bridge">진행</button></div>' +
      '<div class="p3p-quest"><b>🎪 시설 설치</b><span>설치 ' + PS.facilities.length + '개</span><button data-q="fac">구입</button></div>' +
      '<div class="p3p-quest"><b>🏕️ 캠핑장 주민 모시기</b><span>주민 ' + PS.villagers.length + ' / 10</span><button data-q="villager">보기</button></div>';
    body.appendChild(guide);
    guide.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        const q = b.dataset.q;
        if (q === 'house') {
          if (m.house >= 2) return toast('이미 완료했어요');
          if (countItem('나뭇가지') < 10 || countItem('돌') < 5) return toast('재료가 부족해요');
          removeItem('나뭇가지', 10); removeItem('돌', 5);
          m.house++; PS.coins += 800; addExp(30); saveState(); renderPanel(); toast('집 확장 완료! +800 코인');
        } else if (q === 'bridge') {
          if (m.bridge >= 1) return toast('이미 완료했어요');
          if (countItem('나무') < 5 || countItem('돌') < 10) return toast('재료가 부족해요');
          removeItem('나무', 5); removeItem('돌', 10);
          m.bridge++; PS.coins += 1000; addExp(35); saveState(); renderPanel(); toast('다리 완성!');
        } else if (q === 'fac') {
          openPanel('facility');
        } else if (q === 'villager') {
          openPanel('camp');
        }
      });
    });
    // 시설 목록 (300)
    const facBox = el('div', '');
    facBox.innerHTML = '<div class="p3p-sec">🏞️ 섬 시설 300종 — 눌러서 바로 구입·설치</div>';
    const bar = el('div', 'p3p-tools');
    const inp = el('input', 'p3p-search'); inp.placeholder = '시설 검색';
    bar.appendChild(inp); facBox.appendChild(bar);
    const grid = el('div', 'p3p-grid');
    const draw = function () {
      grid.innerHTML = '';
      const list = CAT.facilities.filter(function (f) { return !filter || f.name.indexOf(filter) >= 0; });
      const per = 60;
      list.slice(page * per, page * per + per).forEach(function (f) {
        const c = el('button', 'p3p-item');
        c.innerHTML = '<span class="ic">' + pokIcon(f.name, f.icon) + '</span><span class="nm">' + esc(f.name) + '</span><span class="nn">' + fmt(f.price) + '</span>';
        c.addEventListener('click', function () { placeFacility(f); });
        grid.appendChild(c);
      });
      facBox.querySelectorAll('.p3p-pager').forEach(function (x) { x.remove(); });
      pager(facBox, list.length, per, draw);
    };
    inp.addEventListener('input', function () { filter = inp.value; page = 0; draw(); });
    facBox.appendChild(grid);
    // 안내 문구
    const hints = el('div', 'p3p-note',
      '📖 게임 안내: 길게 눌러 이동 · 화면을 눌러 걸어가기 · ⚡기력은 음식으로 회복 · 밤에는 별과 은하수가 보여요 · 매주 광장에서 희귀 포켓몬 댄스 콘서트!');
    body.appendChild(facBox);
    body.appendChild(hints);
    draw();
  }
  function placeFacility(f) {
    if (PS.coins < f.price) return toast('코인이 부족해요');
    const spot = nearestFreeGround(P.pos.x + 1, P.pos.z + 1);
    if (!spot) return toast('설치할 빈 땅이 없어요');
    PS.coins -= f.price;
    PS.facilities.push({ id: f.id, name: f.name, icon: f.icon, x: spot.x, y: spot.y });
    addFacilityMesh(spot, f);
    saveState(); toast(f.name + ' 설치 완료!');
  }
  function addFacilityMesh(spot, f) {
    if (!G || G.fallback) return;
    const h = W.hAt(spot.x, spot.y);
    const g = new THREE.Group();
    g.position.set(spot.x + 0.5, h, spot.y + 0.5);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 6), new THREE.MeshToonMaterial({ color: 0x8a7a5a }));
    pole.position.y = 0.7; g.add(pole);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffc0 }));
    top.position.y = 1.45; g.add(top);
    propRoot.add(g);
    W.block[W.at(spot.x, spot.y)] = 1;
  }

  /* ── 집 (재민이의 집 · 증축) ── */
  const HOUSE_UP = {
    2: { to: 2, lv: 15, mats: { '나뭇가지': 15, '돌': 10, '나무': 5 }, coin: 1500, label: '2층 증축' },
    3: { to: 3, lv: 35, mats: { '나무': 10, '철광석': 5, '금광석': 1 }, coin: 4000, label: '3층 증축' },
    basement: { to: 'basement', lv: 50, mats: { '돌': 20, '철광석': 8 }, coin: 5000, label: '지하층 공사' }
  };
  function houseUpgrade() {
    if (PS.houseFloors < 2) return HOUSE_UP[2];
    if (PS.houseFloors < 3) return HOUSE_UP[3];
    if (!PS.houseBasement) return HOUSE_UP.basement;
    return null;
  }
  function doHouseUpgrade() {
    const up = houseUpgrade();
    if (!up) return toast('집은 이미 지하층 포함 최대 3층까지 완성됐어요!');
    if (PS.level < up.lv) return toast('Lv.' + up.lv + '부터 ' + up.label + '을 할 수 있어요 (지금 Lv.' + PS.level + ')');
    const miss = Object.keys(up.mats).filter(function (k) { return countItem(k) < up.mats[k]; });
    if (miss.length) return toast('재료가 부족해요: ' + miss.map(function (k) { return k + ' ' + countItem(k) + '/' + up.mats[k]; }).join(', '));
    if (PS.coins < up.coin) return toast('코인이 부족해요 (' + fmt(up.coin) + ' 필요)');
    Object.keys(up.mats).forEach(function (k) { removeItem(k, up.mats[k]); });
    PS.coins -= up.coin;
    if (up.to === 'basement') PS.houseBasement = true; else PS.houseFloors = up.to;
    PS.missions.house = Math.max(PS.missions.house || 0, PS.houseFloors - 1);
    rebuildBuildings();
    saveState(); renderPanel();
    toast('🏠 ' + up.label + ' 완료! 이제 ' + houseFloorText() + '예요');
    SND.fanfare && SND.fanfare();
    if (playerChar) { P.pose = 'proud'; P.poseT = 1.6; }
  }
  function houseFloorText() {
    let s = '지상 ' + (PS.houseFloors || 1) + '층';
    if (PS.houseBasement) s += ' + 지하 1층';
    return s;
  }
  function rebuildBuildings() {
    (W.buildings || []).forEach(function (b) { b._occBox = null; });
    if (!G || G.fallback) return;
    buildBuildings();
    buildSolids();
    if (INT.open && INT.id === 'home') { const id = INT.id, fl = INT.floor; leaveInterior(true); enterInterior(id); INT.floor = fl; }
  }
  /* 주민이 늘거나 줄면 이웃 집도 정확히 그 수만큼 다시 세운다(한 주민 = 한 집) */
  function syncVillagerHomes() {
    PS.villagers = uniqueVillagers(PS.villagers);
    const n = Math.min(VHOME_PLAN.length, PS.villagers.length);
    const others = W.buildings.filter(function (b) { return b.kind !== 'vhome'; });
    W.buildings = others.concat(VHOME_PLAN.slice(0, n));
    rebuildBuildings();
  }
  function panelHome(body) {
    body.innerHTML = '';
    body.appendChild(el('div', 'p3p-info', '🏠 <b>' + esc(homeName()) + '</b> — ' + houseFloorText() + ' · 수납장·제작대·주방·침대가 있어요'));
    const acts = [
      ['🧱 집 증축 (레벨 조건)', function () { panelHouseUpgrade(); }],
      ['🗄️ 수납장 열기 (50칸)', function () { openPanel('storage'); }],
      ['🔨 제작대 사용', function () { openPanel('craft'); }],
      ['🍳 주방에서 요리', function () { openPanel('cook'); }],
      ['🛏️ 침대에서 자기 (기력 회복)', function () { PS.stamina = 100; PS.hp = PS.maxHp; toast('푹 잤어요! 기력·체력 회복'); saveState(); }],
      ['🎨 집 꾸미기 (벽지·바닥)', function () { openPanel('decor'); }],
      ['🌾 밭 관리', function () { openPanel('farm'); }]
    ];
    const g = el('div', 'p3p-list');
    acts.forEach(function (a) {
      const row = el('div', 'p3p-row');
      row.innerHTML = '<div class="tx"><b>' + a[0] + '</b></div><button class="p3p-buy">열기</button>';
      row.querySelector('button').addEventListener('click', a[1]);
      g.appendChild(row);
    });
    body.appendChild(g);
  }
  function panelHouseUpgrade() {
    const up = houseUpgrade();
    if (!up) { showDialog('🏠 ' + homeName(), '이미 <b>' + houseFloorText() + '</b>까지 완성됐어요!<br>지하 창고·2층 침실·3층 다락방을 모두 쓸 수 있어요.', [{ label: '닫기', run: closeDialog }]); return; }
    const matTxt = Object.keys(up.mats).map(function (k) {
      return k + ' ' + Math.min(countItem(k), up.mats[k]) + '/' + up.mats[k];
    }).join(' · ');
    showDialog('🏠 ' + up.label, '지금 <b>' + houseFloorText() + '</b> → <b>' +
      (up.to === 'basement' ? '지하 1층 추가' : '지상 ' + up.to + '층') + '</b><br><br>' +
      '조건: <b>Lv.' + up.lv + '</b> (지금 Lv.' + PS.level + ')<br>' +
      '재료: ' + matTxt + '<br>비용: 🪙 ' + fmt(up.coin) + '<br><br>' +
      '증축하면 계단으로 올라가 쓸 수 있는 새 방이 생겨요.',
      [{ label: '증축하기', run: function () { closeDialog(); doHouseUpgrade(); } }, { label: '닫기', run: closeDialog }]);
  }

  /* ── 수납장 ── */
  function panelStorage(body) {
    body.innerHTML = '';
    body.appendChild(el('div', 'p3p-info', '🗄️ 수납장 <b>' + PS.storage.length + ' / ' + PS.storageMax + '</b>칸 · 같은 물건 99개까지 한 칸 · 꺼내야 입거나 쓸 수 있어요'));
    const grid = el('div', 'p3p-grid');
    const stOpenAt = performance.now();
    PS.storage.forEach(function (s, i) {
      const c = el('button', 'p3p-item');
      c.innerHTML = '<span class="ic">' + pokIcon(s.name, s.icon) + '</span><span class="nm">' + esc(s.name) + '</span>' + (s.n > 1 ? '<span class="nn">' + s.n + '</span>' : '');
      c.addEventListener('click', function (ev) {
        if (ev && ev.isTrusted === false) return;
        if (performance.now() - stOpenAt < 400) return;
        showDialog(s.name, '수납장에서 꺼낼까요?', [
          { label: '1개 꺼내기', run: function () { withdraw(s, 1); } },
          { label: '전부 꺼내기', run: function () { withdraw(s, s.n); } },
          { label: '닫기', run: closeDialog }
        ]);
      });
      grid.appendChild(c);
    });
    for (let i = PS.storage.length; i < Math.min(PS.storageMax, PS.storage.length + 10); i++) grid.appendChild(el('div', 'p3p-item empty', '<span class="ic">·</span>'));
    body.appendChild(grid);
    const add = el('button', 'btn wide', '🎒 가방에서 넣기');
    add.addEventListener('click', depositMenu);
    body.appendChild(add);
  }
  function withdraw(s, n) {
    n = Math.min(n, s.n);
    const res = addItem(s.name, s.icon, n, { cat: s.cat });
    if (!res.ok) {
      // 가방이 가득: 꺼내는 물건은 땅에 떨어짐
      const placed = dropToGround(s.name, s.icon, n, s.cat);
      s.n -= placed;
      if (s.n <= 0) PS.storage.splice(PS.storage.indexOf(s), 1);
      toast('가방이 가득! ' + placed + '개를 땅에 내려놓았어요');
    } else {
      s.n -= n;
      if (s.n <= 0) PS.storage.splice(PS.storage.indexOf(s), 1);
      toast(s.name + ' ' + n + '개를 꺼냈어요');
    }
    closeDialog(); saveState(); renderPanel();
  }
  function depositMenu() {
    if (!PS.bag.length) return toast('가방이 비어 있어요');
    showDialog('가방에서 넣기', '수납장에 넣을 물건을 골라요.', PS.bag.slice(0, 8).map(function (s) {
      return { label: s.icon + ' ' + s.name + ' ×' + s.n, run: function () {
        const n = s.n;
        const ok = addStorage(s.name, s.icon, n, s.cat);
        if (!ok) return toast('수납장이 가득 찼어요');
        PS.bag.splice(PS.bag.indexOf(s), 1);
        closeDialog(); saveState(); renderPanel(); toast(s.name + ' 보관 완료');
      } };
    }).concat([{ label: '닫기', run: closeDialog }]));
  }

  /* ── 밭(땅고르기) · 씨앗 심기 ────────────────────────────
     · 땅고르기로 만든 타일은 진한 브라운(FARM)으로 남고 저장에도 남는다
     · 그 위에서 행동하기를 누르면 가방의 씨앗·묘목·꽃씨를 골라 심는다 */
  function applyTilled() {
    if (!PS || !PS.tilled) return;
    PS.tilled.forEach(function (v) {
      const i = W.at(v.x, v.y);
      if (i >= 0) W.type[i] = T.FARM;
    });
  }
  function tilledUnder() {
    const cands = [
      [P.pos.x, P.pos.z],
      [P.pos.x + Math.sin(playerObj ? playerObj.rotation.y : 0) * 1.3, P.pos.z + Math.cos(playerObj ? playerObj.rotation.y : 0) * 1.3]
    ];
    for (let i = 0; i < cands.length; i++) {
      const x = Math.round(cands[i][0]), z = Math.round(cands[i][1]);
      const k = W.at(x, z);
      if (k >= 0 && W.type[k] === T.FARM) return { x: x, z: z };
    }
    return null;
  }
  function seedList() {
    return (PS.bag || []).filter(function (b) { return b && /씨앗|묘목|꽃씨|구근/.test(b.name); });
  }
  function openSeedPicker(x, z) {
    const seeds = seedList();
    let html = '<div style="font-size:13px;color:#556">' + x + ',' + z + ' 밭에 심을 씨앗을 골라 주세요.</div>';
    if (!seeds.length) html += '<div class="p3p-empty" style="margin-top:8px">가방에 씨앗·묘목·꽃씨가 없어요 — 프렌들리숍의 씨앗 코너에서 살 수 있어요</div>';
    else {
      html += '<div class="p3p-list" style="margin-top:8px">' + seeds.map(function (b, i) {
        return '<div class="p3p-row"><span class="ic">' + pokIcon(b.name, b.icon || '🌱') + '</span><div class="tx"><b>' + esc(b.name) + '</b><small>' + (b.n > 1 ? ('보유 ' + b.n) : '보유 1') + '</small></div><button class="seed-pick" data-i="' + i + '">심기</button></div>';
      }).join('') + '</div>';
    }
    const d = showDialog('🌱 씨앗 심기', html, [{ label: '닫기', run: function () { closeDialog(); } }]);
    if (d) d.querySelectorAll('.seed-pick').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const b = seeds[parseInt(btn.dataset.i, 10)];
        if (b) plantAt(x, z, b.name);
      });
    });
  }
  function plantAt(x, z, seedName) {
    const i = W.at(x, z);
    if (i < 0 || W.type[i] !== T.FARM) { toast('먼저 땅고르기로 밭을 만들어 주세요'); return false; }
    const slot = (PS.bag || []).find(function (b) { return b.name === seedName; });
    if (!slot) { toast('가방에 ' + seedName + '이(가) 없어요'); return false; }
    removeItem(seedName, 1);
    const sp = CAT.plants.find(function (p) { return seedName.indexOf(p.name) >= 0; }) || CAT.plants[0];
    PS.farm.push({ x: x, y: z, name: sp.name, icon: sp.icon, planted: Date.now(), grow: sp.growDays * 60000, watered: false });
    saveState(); renderPanel();
    closeDialog();
    toast('🌱 밭에 ' + sp.name + '을(를) 심었어요');
    return true;
  }

  /* ── 밭 ── */
  function panelFarm(body) {
    body.innerHTML = '';
    body.appendChild(el('div', 'p3p-info', '🌾 씨앗을 심고 물을 주면 시간이 지나 열매가 열려요'));
    const seeds = PS.bag.filter(function (s) { return /씨앗|묘목|구근/.test(s.name); });
    const g = el('div', 'p3p-list');
    if (!seeds.length) g.appendChild(el('div', 'p3p-empty', '상점에서 씨앗이나 묘목을 사 보세요'));
    seeds.forEach(function (s) {
      const row = el('div', 'p3p-row');
      row.innerHTML = '<span class="ic">' + pokIcon(s.name, s.icon) + '</span><div class="tx"><b>' + esc(s.name) + '</b><small>심기</small></div><button class="p3p-buy">심기</button>';
      row.querySelector('button').addEventListener('click', function () {
        const tl = tilledUnder();
        const spot = tl ? { x: tl.x, z: tl.z } : null;
        if (!spot) return toast('먼저 땅고르기로 밭을 만들어 주세요');
        plantAt(spot.x, spot.z, s.name);
      });
      g.appendChild(row);
    });
    // 자란 밭
    const crops = el('div', 'p3p-grid');
    PS.farm.forEach(function (f) {
      const ready = Date.now() - f.planted > f.grow;
      const c = el('button', 'p3p-item');
      c.innerHTML = '<span class="ic">' + pokIcon(f.name, ready ? f.icon : '🌱') + '</span><span class="nm">' + esc(f.name) + '</span><span class="nn">' + (ready ? '수확' : '자라는 중') + '</span>';
      c.addEventListener('click', function () {
        if (!ready) { f.watered = true; toast('물을 줬어요'); return; }
        addItem(f.name, f.icon, 2, { cat: '작물' });
        PS.farm.splice(PS.farm.indexOf(f), 1);
        addExp(8); saveState(); renderPanel(); toast(f.name + ' 수확!');
      });
      crops.appendChild(c);
    });
    body.appendChild(g); body.appendChild(crops);
  }

  /* ── 우편함: 편지·소포 주고받기 ── */
  function ensureMail() {
    const k = dateKey();
    if (!PS.mail) PS.mail = { inbox: [], outbox: [], day: '' };
    if (!PS.mail.inbox) PS.mail.inbox = [];
    if (!PS.mail.outbox) PS.mail.outbox = [];
    if (PS.mail.day === k) return;
    PS.mail.day = k;
    const r = mulberry32(hashStr('mail' + k));
    const namelist = PS.villagers.map(function (id) { const v = VILLAGER_POOL.find(function (x) { return x.id === id; }); return v ? v.name : null; }).filter(Boolean);
    if (!namelist.length) namelist.push('이브이');
    const kinds = [
      { text: '오늘 섬에 새 꽃이 피었어요! 같이 보러 갈래요?', gift: null },
      { text: '지난번에 준 요리 정말 맛있었어요. 이건 답례예요!', gift: { name: '열매', icon: '🍒', n: 2 } },
      { text: '내일 광장에서 작은 음악회가 있어요. 놀러 오세요!', gift: null },
      { text: '집을 새로 꾸몄어요. 구경 오면 차 한 잔 드릴게요.', gift: { name: '꽃', icon: '🌸', n: 1 } },
      { text: '섬 바깥 바다에 반짝이는 게 보였어요. 별조각일지도!', gift: { name: '별조각', icon: '⭐', n: 1 } }
    ];
    const n = 1 + (r() < 0.55 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const kk = kinds[Math.floor(r() * kinds.length)];
      PS.mail.inbox.push({ id: 'm' + k + i, from: namelist[Math.floor(r() * namelist.length)], text: kk.text, gift: kk.gift, read: false, day: k, replied: false });
    }
    // 내가 보낸 소포에 대한 답장
    PS.mail.outbox.forEach(function (o) {
      if (!o.replied) {
        o.replied = true;
        const g = [['조개껍질', '🐚'], ['철광석', '⛏️'], ['열매', '🍒'], ['꽃', '🌷']][Math.floor(r() * 4)];
        PS.mail.inbox.push({ id: 'r' + o.id, from: o.to, text: '소포 잘 받았어요! 정말 고마워요. 이건 내 마음이에요.', gift: { name: g[0], icon: g[1], n: 1 }, read: false, day: k, replied: true });
      }
    });
    saveState();
  }
  function panelMail(body) {
    ensureMail();
    body.innerHTML = '';
    const unread = PS.mail.inbox.filter(function (m) { return !m.read; }).length;
    body.appendChild(el('div', 'p3p-info', '📬 ' + esc(homeName()) + ' 우편함 · 받은 편지 <b>' + PS.mail.inbox.length + '</b>통(안 읽음 ' + unread + ') · 보낸 소포 <b>' + PS.mail.outbox.length + '</b>개'));
    const sendBtn = el('button', 'btn primary wide', '✉️ 편지·소포 보내기');
    sendBtn.style.margin = '0 0 10px';
    sendBtn.addEventListener('click', function () { mailCompose(); });
    body.appendChild(sendBtn);
    body.appendChild(el('div', 'p3p-sec', '📥 받은 편지·소포'));
    const g = el('div', 'p3p-list');
    if (!PS.mail.inbox.length) g.appendChild(el('div', 'p3p-empty', '아직 받은 편지가 없어요. 내일 다시 열어 보세요!'));
    PS.mail.inbox.slice().reverse().forEach(function (m) {
      const row = el('div', 'p3p-row');
      row.innerHTML = '<span class="ic">' + (m.gift ? '📦' : '✉️') + '</span><div class="tx"><b>' + esc(m.from) + (m.read ? '' : ' <span style="color:#E4573D">●</span>') +
        '</b><small>' + esc(m.text) + (m.gift ? ' · ' + m.gift.icon + ' ' + esc(m.gift.name) + ' ×' + m.gift.n : '') + '</small></div><button class="p3p-buy">' + (m.gift ? '받기' : '읽기') + '</button>';
      row.querySelector('button').addEventListener('click', function () { openLetter(m); });
      g.appendChild(row);
    });
    body.appendChild(g);
    if (PS.mail.outbox.length) {
      body.appendChild(el('div', 'p3p-sec', '📤 보낸 소포'));
      const g2 = el('div', 'p3p-list');
      PS.mail.outbox.slice().reverse().forEach(function (o) {
        g2.appendChild(el('div', 'p3p-row', '<span class="ic">' + o.icon + '</span><div class="tx"><b>' + esc(o.to) + '에게</b><small>' + esc(o.name) + ' ×' + o.n + ' · ' + (o.replied ? '답장 도착' : '배달 중') + '</small></div>'));
      });
      body.appendChild(g2);
    }
    body.appendChild(el('div', 'p3p-note', '편지·소포는 하루 한 번 새로 도착해요. 내가 보낸 소포에는 다음 날 답장이 와요.'));
  }
  function openLetter(m) {
    const acts = [];
    if (m.gift && !m.giftTaken) {
      acts.push({ label: m.gift.icon + ' ' + m.gift.name + ' 받기', run: function () {
        const r = addItem(m.gift.name, m.gift.icon, m.gift.n, { cat: '일반' });
        if (!r.ok) dropToGround(m.gift.name, m.gift.icon, m.gift.n, '일반');
        m.giftTaken = true; m.read = true;
        saveState(); closeDialog(); renderPanel(); toast(m.gift.name + '을(를) 받았어요!');
      } });
    }
    acts.push({ label: '닫기', run: function () { m.read = true; saveState(); closeDialog(); renderPanel(); } });
    m.read = true;
    showDialog('✉️ ' + m.from + '의 편지', esc(m.text) +
      (m.gift ? '<br><br>📦 동봉된 선물: ' + m.gift.icon + ' <b>' + esc(m.gift.name) + ' ×' + m.gift.n + '</b>' : ''), acts);
  }
  function mailCompose() {
    const names = PS.villagers.map(function (id) { const v = VILLAGER_POOL.find(function (x) { return x.id === id; }); return v ? v.name : null; }).filter(Boolean);
    if (!names.length) return toast('보낼 수 있는 주민이 없어요');
    showDialog('✉️ 누구에게 보낼까요?', '소포를 보낼 주민을 골라 주세요.',
      names.slice(0, 8).map(function (nm) {
        return { label: nm, run: function () { closeDialog(); mailPickItem(nm); } };
      }).concat([{ label: '닫기', run: closeDialog }]));
  }
  function mailPickItem(to) {
    const items = PS.bag.slice(0, 10);
    if (!items.length) return toast('보낼 물건이 없어요 — 가방을 채워 보세요');
    showDialog('📦 ' + to + '에게 보낼 소포', '가방에서 물건을 골라 주세요.',
      items.map(function (s) {
        return { label: s.icon + ' ' + s.name + (s.n > 1 ? ' ×' + s.n : ''), run: function () {
          removeItem(s.name, 1);
          PS.mail.outbox.push({ id: 'o' + Date.now(), to: to, name: s.name, icon: s.icon, n: 1, replied: false, day: dateKey() });
          addExp(8); saveState(); closeDialog(); renderPanel();
          toast('📮 ' + to + '에게 ' + s.name + ' 소포를 보냈어요');
        } };
      }).concat([{ label: '닫기', run: closeDialog }]));
  }

  /* ── 지도 ── */
  function panelMap(body) {
    body.innerHTML = '';
    /* 지도 캔버스 + 확대/축소 단추 — 두 손가락으로 확대하고, 확대한 상태에서는 끌어서 옮긴다 */
    const wrap = el('div', 'p3-mapwrap');
    const c = el('canvas', 'p3-map'); c.width = 720; c.height = 720;
    wrap.appendChild(c);
    const ctl = el('div', 'p3-zoomctl');
    ctl.innerHTML = '<button class="p3-zoomb" data-z="out" aria-label="축소">−</button>' +
      '<button class="p3-zoomb p3-zoomb-mid" data-z="reset" aria-label="처음 크기로">1x</button>' +
      '<button class="p3-zoomb" data-z="in" aria-label="확대">+</button>';
    wrap.appendChild(ctl);
    body.appendChild(wrap);

    const g = c.getContext('2d');
    const VW = c.width, VH = c.height, CX = VW / 2, CY = VH / 2;
    const ZMIN = 1, ZMAX = 3.5;               // 1배(화면에 꽉 참) ~ 3.5배
    const cell = VW / SIZE;
    const COL = { 0: '#14456e', 1: '#2a7fb8', 2: '#64bcdc', 3: '#f0dda6', 4: '#77c256', 5: '#8ad06a', 6: '#9ad86e', 7: '#4e9a48', 8: '#9a9488', 9: '#d8c49a', 10: '#e6dfd0', 11: '#a88456', 12: '#eef4f8', 13: '#3f9ad0', 14: '#4aa8d8', 15: '#8a8478' };
    let zoom = 1, panX = 0, panY = 0;

    /* 타일은 색깔별 Path2D 로 한 번만 만들어 두고, 확대·이동 때는 변환만 바꿔 다시 칠한다(빠르고 또렷하다) */
    const tilePaths = {};
    const usePaths = !!window.Path2D;
    if (usePaths) {
      for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
        const k = COL[W.type[y * SIZE + x]] || COL[4];
        if (!tilePaths[k]) tilePaths[k] = new Path2D();
        tilePaths[k].rect(x * cell, y * cell, cell + 0.6, cell + 0.6);
      }
    }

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
      c.dataset.zoom = zoom.toFixed(3);
      c.dataset.pan = panX.toFixed(1) + ',' + panY.toFixed(1);
      c.style.cursor = zoom > 1.001 ? 'grab' : 'pointer';
    }
    /* 화면(캔버스) 좌표 → 확대·이동이 반영된 월드 타일 좌표 */
    function screenToWorld(sx, sy) {
      return {
        x: Math.round(((sx - CX - panX) / zoom + CX) / cell),
        z: Math.round(((sy - CY - panY) / zoom + CY) / cell)
      };
    }
    function clientToCanvas(clientX, clientY) {
      const r = c.getBoundingClientRect();
      return { x: (clientX - r.left) / (r.width || 1) * VW, y: (clientY - r.top) / (r.height || 1) * VH };
    }
    function label(text, x, y, col, fs) {
      g.font = 'bold ' + (fs || 15) + 'px system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const w = g.measureText(text).width + 12, h = (fs || 15) + 5;
      g.fillStyle = 'rgba(255,255,255,.88)';
      g.beginPath();
      const rx = x - w / 2, ry = y - h / 2, r = 6;
      g.moveTo(rx + r, ry); g.lineTo(rx + w - r, ry); g.quadraticCurveTo(rx + w, ry, rx + w, ry + r);
      g.lineTo(rx + w, ry + h - r); g.quadraticCurveTo(rx + w, ry + h, rx + w - r, ry + h);
      g.lineTo(rx + r, ry + h); g.quadraticCurveTo(rx, ry + h, rx, ry + h - r);
      g.lineTo(rx, ry + r); g.quadraticCurveTo(rx, ry, rx + r, ry); g.fill();
      g.fillStyle = col || '#2B2B33'; g.fillText(text, x, y + 1);
    }
    function draw() {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, VW, VH);
      g.fillStyle = COL[0]; g.fillRect(0, 0, VW, VH);
      /* 땅·건물은 확대 배율을 캔버스 변환으로 준다 */
      g.save();
      g.translate(CX + panX, CY + panY); g.scale(zoom, zoom); g.translate(-CX, -CY);
      if (usePaths) {
        Object.keys(tilePaths).forEach(function (k) { g.fillStyle = k; g.fill(tilePaths[k]); });
      } else {
        for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
          g.fillStyle = COL[W.type[y * SIZE + x]] || COL[4];
          g.fillRect(x * cell, y * cell, cell + 1, cell + 1);
        }
      }
      W.buildings.forEach(function (b) {
        g.fillStyle = b.roof || '#fff';
        g.fillRect(b.tx * cell, b.ty * cell, b.w * cell, b.h * cell);
        g.strokeStyle = '#fff'; g.lineWidth = 1.5 / zoom;
        g.strokeRect(b.tx * cell, b.ty * cell, b.w * cell, b.h * cell);
      });
      g.restore();
      /* 글자·표시는 화면 좌표로 그려서 확대해도 또렷하게 */
      const sx = function (v) { return (v - CX) * zoom + CX + panX; };
      const sy = function (v) { return (v - CY) * zoom + CY + panY; };
      const fs = zoom > 1 ? Math.min(19, 15 + (zoom - 1) * 1.4) : 15;
      W.buildings.forEach(function (b) {
        if (b.kind !== 'vhome' && b.kind !== 'plaza') label(b.icon + ' ' + b.name, sx((b.tx + b.w / 2) * cell), sy(b.ty * cell - 12), '#2B2B33', fs);
        else if (b.kind === 'vhome') label(b.name, sx((b.tx + b.w / 2) * cell), sy(b.ty * cell - 10), '#5A4A2A', fs);
      });
      if (W.mailbox) {
        g.fillStyle = '#3B6FD4';
        g.beginPath(); g.arc(sx(W.mailbox.x * cell), sy(W.mailbox.z * cell), 6 * Math.sqrt(zoom), 0, 7); g.fill();
        label('📬', sx(W.mailbox.x * cell) + 14, sy(W.mailbox.z * cell), '#1A3A8A', fs);
      }
      g.fillStyle = '#E4573D'; g.strokeStyle = '#fff'; g.lineWidth = 3;
      g.beginPath(); g.arc(sx(P.pos.x * cell), sy(P.pos.z * cell), 8 * Math.sqrt(zoom), 0, 7); g.fill(); g.stroke();
      label(P.playerName || '나', sx(P.pos.x * cell), sy(P.pos.z * cell) - 18, '#B03020', fs);
    }

    /* ── 확대·이동 ── */
    function zoomAt(cx, cy, z) {
      z = Math.max(ZMIN, Math.min(ZMAX, z));
      const wx = (cx - CX - panX) / zoom + CX;
      const wy = (cy - CY - panY) / zoom + CY;
      zoom = z;
      panX = cx - CX - (wx - CX) * zoom;
      panY = cy - CY - (wy - CY) * zoom;
      clampPan(); syncZoomLabel(); draw();
    }
    let pinch = null;      // { d0, zoom0, wx, wy } — 두 손가락 시작 상태
    let panPt = null;      // 한 손가락(마우스)로 끄는 마지막 위치
    let tapInfo = null;    // { x, y, t, moved } — 톡 누른 자리

    function touchMid(a, b) { return clientToCanvas((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2); }
    function touchDist(a, b) { return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); }

    c.addEventListener('touchstart', function (e) {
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

    c.addEventListener('touchmove', function (e) {
      if (pinch && e.touches.length >= 2) {
        e.preventDefault();
        const a = e.touches[0], b = e.touches[1], m = touchMid(a, b);
        const z = Math.max(ZMIN, Math.min(ZMAX, pinch.zoom0 * (touchDist(a, b) / pinch.d0)));
        zoom = z;
        panX = m.x - CX - (pinch.wx - CX) * zoom;
        panY = m.y - CY - (pinch.wy - CY) * zoom;
        clampPan(); syncZoomLabel(); draw();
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
          clampPan(); syncZoomLabel(); draw();
        }
      }
    }, { passive: false });

    c.addEventListener('touchend', function (e) {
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
      /* 지도는 보기 전용 — 톡 눌러도 아무 일도 하지 않는다 */
      tapInfo = null; panPt = null;
    }, { passive: false });

    c.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;
      const p = clientToCanvas(e.clientX, e.clientY);
      panPt = zoom > 1.001 ? { x: p.x, y: p.y } : null;
      tapInfo = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
      try { c.setPointerCapture(e.pointerId); } catch (err) { }
    });
    c.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || !tapInfo) return;
      if (Math.abs(e.clientX - tapInfo.x) > 8 || Math.abs(e.clientY - tapInfo.y) > 8) tapInfo.moved = true;
      if (!tapInfo.moved || !panPt) return;
      const p = clientToCanvas(e.clientX, e.clientY);
      panX += p.x - panPt.x; panY += p.y - panPt.y; panPt = { x: p.x, y: p.y };
      clampPan(); syncZoomLabel(); draw();
    });
    c.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'touch') return;
      tapInfo = null; panPt = null;   // 지도는 보기 전용
    });
    c.addEventListener('pointercancel', function () { tapInfo = null; panPt = null; });
    /* 데스크톱: 마우스 휠로도 확대·축소 */
    c.addEventListener('wheel', function (e) {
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
        else { zoom = 1; panX = 0; panY = 0; syncZoomLabel(); draw(); }
      });
    });

    syncZoomLabel(); draw();

    body.appendChild(el('div', 'p3p-note', '🔴 빨간 점 = 나 · <b>두 손가락</b>으로 확대하고 한 손가락으로 끌어서 옮겨 볼 수 있어요 · 지도는 <b>보기 전용</b>이라 눌러도 움직이지 않아요(닫으면 하던 자리 그대로)'));

    /* 지도는 보기 전용 — 지도를 눌러도 플레이어는 움직이지 않는다(닫으면 하던 자리 그대로).
       장소로 가는 것은 언제나 직접 걸어서예요. */
  }

  /* ── 꾸미기 ── */
  function panelCustom(body) {
    body.innerHTML = '';
    const sec = function (t) { body.appendChild(el('div', 'p3p-sec', t)); };
    const note = function (t) { body.appendChild(el('div', 'p3p-note', t)); };

    /* 내 주인공 초상 — 실제 일러스트로 지금 모습을 보여 준다 */
    if (PS.gender !== '남' && PS.gender !== '여') PS.gender = '여';
    const hero = el('div', 'p3p-herocard');
    hero.innerHTML =
      '<div class="pic"><img src="' + heroPortraitArt(dittoFormOn()) + '" alt=""></div>' +
      '<div class="meta"><b>' + esc(PS.playerName) + '</b>' +
      '<span>' + (dittoFormOn() ? '🟣 메타몽 본모습' : (PS.gender === '남' ? '👦 남자 주인공' : '👧 여자 주인공')) + '</span>' +
      '<span>Lv.' + PS.level + ' · 🪙 ' + fmt(PS.coins) + '</span></div>';
    body.appendChild(hero);

    /* 성별 — 포코피아 남녀 주인공 그림을 그대로 보여 주고 고른다 */
    sec('🧑 성별 — 남자 / 여자 주인공');
    const gd = el('div', 'p3p-gender');
    [['여', '여자 주인공', (window.HEROIMG && HEROIMG.pokopiaGirl) || 'assets/chars/pokopia_girl.webp'],
     ['남', '남자 주인공', (window.HEROIMG && HEROIMG.pokopiaBoy) || 'assets/chars/pokopia_boy.webp']].forEach(function (o) {
      const b = el('button', 'p3p-gcard' + (PS.gender === o[0] ? ' on' : ''));
      b.innerHTML = '<span class="pic"><img src="' + o[2] + '" alt=""></span><span class="nm">' + o[1] + '</span><span class="ck">✓</span>';
      b.addEventListener('click', function () {
        if (PS.gender === o[0]) return;
        PS.gender = o[0]; saveState(); rebuildPlayerLook();
        syncHeroPortrait();
        toast(o[0] === '여' ? '👧 여자 주인공으로 바꿨어요' : '👦 남자 주인공으로 바꿨어요');
        renderPanel();
      });
      gd.appendChild(b);
    });
    body.appendChild(gd);

    /* 머리색 — 옷 색 대신 머리색을 고른다 */
    sec('💇 머리색');
    const sw = el('div', 'p3p-tools');
    const HAIRS = [['#7E4C38', '갈색'], ['#6B4A78', '자줏빛'], ['#2A2E4A', '검정'], ['#8A5A2E', '밤색'], ['#E0B84A', '금발'], ['#3A7BD5', '파랑'], ['#D8362E', '빨강'], ['#4FA86B', '초록'], ['#E8A0C8', '분홍'], ['#B8B8C8', '은발']];
    HAIRS.forEach(function (o) {
      const b = el('button', 'p3p-tab' + ((PS.hairColor || '#7E4C38') === o[0] ? ' on' : ''), o[1]);
      b.style.borderLeft = '8px solid ' + o[0];
      b.addEventListener('click', function () {
        PS.hairColor = o[0]; PS.hairTouched = true; saveState(); rebuildPlayerLook();
        /* 24차 — GLB 주인공(기본형·기술 변신형) 머리색도 바로 바꾼다 */
        try { applyHeroHair(); } catch (e) { }
        sw.querySelectorAll('.p3p-tab').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
      });
      sw.appendChild(b);
    });
    body.appendChild(sw);

    /* 이름 · 섬 */
    sec('🏝️ 이름과 섬');
    const form = el('div', 'p3p-form');
    form.innerHTML = '<label>섬 이름 <input id="cu-island" value="' + esc(PS.islandName) + '"></label>' +
      '<label>주인공 이름 <input id="cu-name" value="' + esc(PS.playerName) + '"></label>';
    body.appendChild(form);
    const apply = el('button', 'btn primary wide', '이름 적용');
    apply.addEventListener('click', function () {
      const i1 = $('#cu-island'), i2 = $('#cu-name');
      if (i1 && i1.value.trim()) PS.islandName = i1.value.trim().slice(0, 16);
      if (i2 && i2.value.trim()) PS.playerName = i2.value.trim().slice(0, 12);
      try { refreshHomeMeta(); } catch (e) { }
      saveState(); renderPanel(); toast('적용했어요!');
    });
    body.appendChild(apply);

    /* 시간 */
    sec('🕒 시간');
    const timeRow = el('div', 'p3p-form');
    timeRow.innerHTML = '<label>시간 <select id="cu-tmode"><option value="sync"' + ((PS.timeMode || 'sync') === 'sync' ? ' selected' : '') + '>기기 시간과 동기화</option><option value="custom"' + (PS.timeMode === 'custom' ? ' selected' : '') + '>직접 설정</option></select></label>' +
      '<label>날짜 <input type="date" id="cu-date" value="' + (PS.customDate || todayStr()) + '"></label>' +
      '<label>시각 <input type="number" min="0" max="23" id="cu-hour" value="' + (PS.customHour || 9) + '"></label>';
    body.appendChild(timeRow);
    const applyT = el('button', 'btn wide', '시간 적용');
    applyT.addEventListener('click', function () {
      PS.timeMode = ($('#cu-tmode') || {}).value || 'sync';
      PS.customDate = ($('#cu-date') || {}).value || PS.customDate;
      PS.customHour = +(($('#cu-hour') || {}).value || PS.customHour);
      saveState(); renderPanel(); toast('시간을 바꿨어요');
    });
    body.appendChild(applyT);

    /* 30차 — 표정·감정 표현은 꾸미기 창에서 빼고, 오른쪽 😊 버튼(전용 창)으로 옮겼다 */
    note('성별·머리색·이름을 바꿀 수 있어요. 제스쳐(앉기·눕기 등)는 오른쪽 <b>😊</b> 버튼에서 골라요. 남자 주인공은 삐죽 단발과 파란 신발, 여자 주인공은 양갈래와 노란 신발이에요.');
  }

  /* ══════════ 31차 — 제스쳐 전용 창 ══════════
     표정 칸은 없애고, 3D·사람 모델에서 확실히 동작하는 행동만 남겼다.
     누르면 바로 그 동작을 하고, 조이스틱(또는 이동 키)을 움직이면 기본 자세로 돌아와 걸어간다. */
  var GESTURES = [
    ['sit', '🪑', '앉기'],
    ['lie', '🛌', '눕기'],
    ['prone', '🐾', '엎드리기'],
    ['wave', '👋', '손흔들기'],
    ['cheer', '🙌', '만세']
  ];
  /* 표정은 자동 연출만 남긴다(31차 13번) — 아이콘과 사람 얼굴에 함께 뜬다 */
  var FACES = [['smile', '😊', '기쁨'], ['grin', '😄', '활짝'], ['sad', '😢', '슬픔'], ['open', '😮', '놀람'], ['calm', '😐', '평온']];
  function emoteDef(k) { for (var i = 0; i < GESTURES.length; i++) if (GESTURES[i][0] === k) return GESTURES[i]; return null; }
  function faceDef(k) { for (var i = 0; i < FACES.length; i++) if (FACES[i][0] === k) return FACES[i]; return null; }
  /* 제스쳐 적용 — 사람 모델(절차)과 GLB 주인공 모두 같은 동작이 보이게 */
  function applyEmote(k) {
    var e = emoteDef(k); if (!e) return;
    P.emoteHold = k; P.pose = null; P.poseT = 0;
    try { if (playerChar) playerChar.emote(k, true); } catch (err) { }
    try { if (GLBH.inst && GLBH.inst.pose) GLBH.inst.pose(k); } catch (err) { }
    try { if (E3D.emote && playerObj) E3D.emote(playerObj, e[1]); } catch (err) { }
    P.emoteAt = performance.now();
    toast(e[1] + ' ' + e[2] + ' — 조이스틱을 움직이면 바로 기본 자세로 돌아와요');
    updateHUD();
  }
  /* 표정 연출(자동) — GLB 주인공은 얼굴 텍스처가 없어 머리 위 아이콘으로 함께 보여 준다 */
  function applyFace(k) {
    var f = faceDef(k); if (!f) return;
    P.faceHold = k;
    try { if (playerChar) playerChar.setFace(k); } catch (err) { }
    try { if (E3D.emote && playerObj) E3D.emote(playerObj, f[1]); } catch (err) { }
    P.emoteAt = performance.now();
  }
  /* 상황별 자동 표정(31차 13번) — 제작·건축 완료=기쁨, 공격·위험=놀람, 실패·체력 부족=슬픔 */
  var AUTO_FACE = { happy: 'grin', joy: 'smile', surprise: 'open', sad: 'sad', calm: 'calm' };
  function autoFace(kind, ms) {
    var key = AUTO_FACE[kind] || (faceDef(kind) ? kind : null);
    if (!key) return;
    applyFace(key);
    clearTimeout(autoFace.tm);
    autoFace.tm = setTimeout(function () { if (P.faceHold) { P.faceHold = null; try { if (playerChar) playerChar.setFace('smile'); } catch (e) { } } }, ms || 2200);
  }
  /* 제스쳐만 풀기(이동할 때) */
  function clearEmote(quiet) {
    if (!P.emoteHold) return false;
    P.emoteHold = null;
    try { if (playerChar) playerChar.emote(null, false); } catch (e) { }
    try { if (GLBH.inst && GLBH.inst.pose) GLBH.inst.pose(null); } catch (e) { }
    try { glbPlayMode(P.mode); } catch (e) { }
    return true;
  }
  /* 제스쳐·표정 모두 풀고 기본으로 */
  function clearEmoteFace(quiet) {
    var had = !!(P.emoteHold || P.faceHold);
    clearEmote(true);
    if (P.faceHold) {
      P.faceHold = null;
      try { if (playerChar) playerChar.setFace(PS.mouthShape || 'smile'); } catch (e) { }
    }
    if (had) { try { glbPlayMode(P.mode); } catch (e) { } updateHUD(); }
    return had;
  }
  /* 걸어 둔 제스쳐 아이콘이 시간이 지나도 화면에서 사라지지 않도록 다시 띄운다 */
  function tickEmoteHold() {
    if (!P.emoteHold && !P.faceHold) return;
    var now = performance.now();
    if (now - (P.emoteAt || 0) < 2600) return;
    P.emoteAt = now;
    var icon = P.emoteHold ? (emoteDef(P.emoteHold) || [0, '✨'])[1] : (faceDef(P.faceHold) || [0, '🙂'])[1];
    try { if (E3D.emote && playerObj) E3D.emote(playerObj, icon); } catch (e) { }
  }
  function panelEmote(body) {
    body.innerHTML = '';
    const openedAt = performance.now();
    body.appendChild(el('div', 'p3p-info', '누르면 그 제스쳐를 <b>바로</b> 해요. <b>조이스틱을 움직이거나 걸어가면</b> 기본 자세로 돌아와요.'));
    body.appendChild(el('div', 'p3p-sec', '🎭 제스쳐'));
    const g1 = el('div', 'p3p-grid');
    GESTURES.forEach(function (x) {
      const b = el('button', 'p3p-item' + (P.emoteHold === x[0] ? ' on' : ''));
      b.dataset.emote = x[0];
      b.innerHTML = '<span class="ic">' + x[1] + '</span><span class="nm">' + x[2] + '</span>';
      b.addEventListener('click', function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        if (performance.now() - openedAt < 380) return;
        applyEmote(x[0]); closePanel();
      });
      g1.appendChild(b);
    });
    body.appendChild(g1);
    const row = el('div', 'p3p-tools');
    const b0 = el('button', 'btn wide', '🧍 기본으로 돌아가기');
    b0.addEventListener('click', function () { clearEmoteFace(false); closePanel(); toast('🧍 기본 모습으로 돌아왔어요'); });
    row.appendChild(b0);
    body.appendChild(row);
    body.appendChild(el('div', 'p3p-note', '앉기·눕기·엎드리기는 주인공이 그 자리에서 그 자세로 바뀌고, 손흔들기·만세는 팔 동작으로 나와요.'));
  }
  function openProtagSwitch() {
    if (!window.PICKER) return;
    closePanel(true);
    const host = stage || $('#p3-stage');
    if (!host) return;
    window.PICKER.open(host, {
      title: '🧑 주인공 바꾸기',
      sub: '지금은 ' + ((window.CHARS && window.CHARS.name(PS.protag)) || '리코') + '이에요. 누구로 바꿀까요?',
      initial: PS.protag || 'liko',
      footer: '이 주인공으로 바꾸기',
      onConfirm: function (id) {
        PS.protag = (window.CHARS && window.CHARS.byId(id)) ? id : 'liko';
        PS.playerName = window.CHARS.name(PS.protag);
        try { refreshHomeMeta(); } catch (e) { }
        saveState();
        window.PICKER.close();
        if (!G) { enterWorld(); return; }
        rebuildPlayerLook();
        toast(PS.playerName + '(으)로 바꿨어요');
      }
    });
  }
  /* 24차 — GLB 주인공(01_boy/02_girl/기술형)에 지금 착장·머리색을 입힌다.
     r163 GLB는 튜닉(보라)·바지(남색 계열)·신발·머리카락 재질 색으로 이루어져 있어
     착용한 옷·신발 색과 선택한 머리색을 그대로 덮어 쓴다. */
  /* 27차 — 머리색·옷 색은 사람 기본형에만. 메타몽·기술 변신형은 원래 색 유지 */
  function canTintHero() {
    return !dittoFormOn() && /^0[12]_/.test(String(GLBH.id || ''));
  }
  function applyHeroHair() {
    if (!GLBH.inst) return;
    if (!canTintHero()) { try { if (GLBH.inst.resetTints) GLBH.inst.resetTints(); } catch (e) { } return; }
    try { if (GLBH.inst.setHairColor) GLBH.inst.setHairColor(PS.hairColor); } catch (e) { }
  }
  function applyGlbEquips() {
    if (!GLBH.inst || !GLBH.inst.group) return;
    const eq = PS.equipped || {};
    const inst = GLBH.inst;
    /* 27차 — 색 덮어쓰기는 '사람 기본형(01_boy·02_girl)'에만.
       메타몽 본모습(03_blob)과 기술 변신형은 원래 색(보라)을 그대로 유지한다. */
    if (!/^0[12]_/.test(String(GLBH.id || '')) || dittoFormOn()) {
      try { if (inst.resetTints) inst.resetTints(); } catch (e) { }
      return;
    }
    if (inst.setHairColor) inst.setHairColor(PS.hairColor);
    if (inst.tintMats) {
      if (eq.top && eq.top.color) inst.tintMats('top', eq.top.color);
      if (eq.bottom && eq.bottom.color) inst.tintMats('bottom', eq.bottom.color);
      if (eq.set && eq.set.color) { inst.tintMats('top', eq.set.color); inst.tintMats('bottom', eq.set.color); }
      if (eq.shoes && eq.shoes.color) inst.tintMats('shoe', eq.shoes.color);
    }
  }

  function rebuildPlayerLook() {
    if (!playerObj || !worldRoot) return;
    const x = P.pos.x, z = P.pos.z, rot = playerObj.rotation.y;
    worldRoot.remove(playerObj);
    playerChar = E3D.buildCharacter(playerLook());
    playerObj = playerChar.group;
    decoratePokopiaHero(playerChar);
    ensureTransformRig(playerChar);
    GLBH.wrap = null; GLBH.inst = null; GLBH.id = '';
    surfReset();
    if (PS.mouthShape) playerChar.setFace(PS.mouthShape);
    if (P.holding) playerChar.hold('item', P.holding.color || null);
    if (PS.status && playerChar.status) playerChar.status(PS.status.icon);
    playerObj.rotation.y = rot;
    worldRoot.add(playerObj);
    placePlayerAt(x, z);
    DITTO_BLOB = null;
    applyDittoForm();
    if (TFX.kind) applyTransformScale(true);
    syncHeroPortrait();
  }

  /* ══════════ 라프라스 선장의 항해 (22차) ══════════
     · 메인섬 → 서브섬 출발은 KST 날짜 기준 하루 2회까지
     · 왕복 모두 20초 — 진행바·남은 초를 보여 주고 그동안 뱃노래 12곡 중 한 곡을 연주
     · 서브섬 → 메인섬 귀환은 횟수 제한 없음(섬에 갇히지 않게) */
  const VOYAGE_SECONDS = 20;
  const LAPRAS_DAILY = 2;
  const VOYAGING = { on: false, dir: '', t: 0, startAt: 0, target: null, song: -1, songName: '' };

  function seoulDayKey() {
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    } catch (e) { return dateKey(); }
  }
  function laprasDay() {
    const k = seoulDayKey();
    if (!PS.lapras || typeof PS.lapras !== 'object') PS.lapras = { day: k, n: 0, song: -1 };
    if (PS.lapras.day !== k) {
      PS.lapras = { day: k, n: 0, song: PS.lapras.song == null ? -1 : PS.lapras.song };
    }
    return PS.lapras;
  }
  function laprasLeftToday() { return Math.max(0, LAPRAS_DAILY - (laprasDay().n || 0)); }

  function buildVoyageOverlay(dir) {
    const old = document.getElementById('p3-voyage');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    const wrap = el('div', 'p3-voyage');
    wrap.id = 'p3-voyage';
    const title = dir === 'out' ? '서브섬으로 출항 중' : '포코피아 섬으로 귀항 중';
    let notes = '';
    for (let i = 0; i < 4; i++) {
      notes += '<span class="p3v-emo" style="left:' + (12 + i * 22) + '%;top:' + (14 + (i % 3) * 16) + '%;animation-delay:' + (i * 0.7).toFixed(1) + 's">' + ['♪', '♫', '🎵', '♪'][i] + '</span>';
    }
    wrap.innerHTML =
      '<div class="p3v-sun"></div>' + notes +
      '<div class="p3v-sea"></div>' +
      '<div class="p3v-card">' +
      '<div class="p3v-badge">🎵 라프라스 선장의 뱃노래</div>' +
      '<img class="p3v-lapras" src="assets/pokemon/0131.webp" alt="라프라스 선장">' +
      '<div class="p3v-title">' + title + '</div>' +
      '<div class="p3v-song" id="p3v-song"></div>' +
      '<div class="p3v-bar"><i id="p3-voyage-bar"></i></div>' +
      '<div class="p3v-cd"><b id="p3-voyage-cd">' + VOYAGE_SECONDS + '</b>초 남음</div>' +
      '</div>';
    stage.appendChild(wrap);
    return wrap;
  }

  function startVoyage(dir, target) {
    if (VOYAGING.on) return false;
    if (!startVoyage.quizzed) {
      startVoyage.quizzed = true;
      askQuiz(function (ok) {
        if (!ok) { startVoyage.quizzed = false; return toast('📚 문제를 틀려 출항하지 못했어요 — 선장에게 다시 말을 걸어요'); }
        startVoyage(dir, target);
      }, '라프라스 출항');
      return false;
    }
    startVoyage.quizzed = false;
    VOYAGING.on = true; VOYAGING.dir = dir; VOYAGING.target = target || null;
    VOYAGING.t = 0; VOYAGING.startAt = performance.now();
    VOYAGING.song = -1; VOYAGING.songName = '';
    try { if (dlgEl) closeDialog(true); } catch (e) { }
    try { if (curPanel) closePanel(true); } catch (e) { }
    buildVoyageOverlay(dir);
    let info = null;
    try {
      if (window.SND) {
        SND.stopBgm();
        info = SND.startVoyageSong(VOYAGE_SECONDS, null, null);
      }
    } catch (e) { info = null; }
    if (info && info.idx >= 0) {
      VOYAGING.song = info.idx;
      VOYAGING.songName = info.name || '';
      try { laprasDay().song = info.idx; saveState(); } catch (e) { }
    }
    const songEl = document.getElementById('p3v-song');
    if (songEl) songEl.textContent = VOYAGING.songName ? ('♪ ' + VOYAGING.songName) : '♪ 소리를 켜면 뱃노래가 흘러요';
    if (playerChar && playerChar.emote) playerChar.emote('♪');
    updateHUD();
    return true;
  }

  function updateVoyage() {
    if (!VOYAGING.on) return;
    const t = (performance.now() - VOYAGING.startAt) / 1000;
    VOYAGING.t = t;
    const pct = Math.max(0, Math.min(1, t / VOYAGE_SECONDS));
    const bar = document.getElementById('p3-voyage-bar');
    if (bar) bar.style.width = (pct * 100).toFixed(1) + '%';
    const cd = document.getElementById('p3-voyage-cd');
    if (cd) cd.textContent = String(Math.max(0, Math.ceil(VOYAGE_SECONDS - t)));
    if (t >= VOYAGE_SECONDS) finishVoyage();
  }

  function finishVoyage() {
    if (!VOYAGING.on) return;
    const dir = VOYAGING.dir, target = VOYAGING.target;
    VOYAGING.on = false; VOYAGING.t = 0;
    const ov = document.getElementById('p3-voyage');
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    try { if (window.SND) { SND.stopVoyageSong(); SND.startBgm(); } } catch (e) { }
    if (dir === 'out' && target && target.spot) {
      PS.currentIsland = target.id;
      const lp = islandLanding(target.spot);
      placePlayerAt(lp.x, lp.z);
      updateCamera(0, true); saveState(); updateHUD();
      const bio = target.spot.biome || biomeOf(target.id);
      const isl = CAT.islands.find(function (x) { return x.id === target.id; }) || { name: target.name || '바깥섬', mats: [] };
      showDialog('⛵ ' + esc(isl.name),
        '라프라스가 신나는 노래와 함께 ' + esc(isl.name) + '에 도착했어요!<br>' +
        '이 섬은 <b>' + esc(bio.theme) + '</b> (기후 ' + esc(bio.climate || '온화') + ') — ' + esc((bio.types || []).join('·')) + ' 타입 포켓몬과 ' + esc((bio.bug || []).slice(0, 2).join('·')) + ' 곤충이 살아요.<br>' +
        '기본 제작대에서 ' + (isl.mats || []).join('·') + '을(를) 모아 보세요.<br><br><i>(돌아가려면 남쪽 선착장의 라프라스 선장에게 말을 걸어요)</i>',
        [{ label: esc(isl.name) + ' 둘러보기', run: closeDialog }]);
      toast('⛵ ' + isl.name + '에 도착했어요!');
    } else {
      PS.currentIsland = null;
      placePlayerAt(CX, CY + 6);
      updateCamera(0, true); saveState(); updateHUD();
      showDialog('⛵ 포코피아 섬', '라프라스 선장이 노래하며 포코피아 섬으로 데려다줬어요!<br><small>오늘 남은 출항 ' + laprasLeftToday() + ' / ' + LAPRAS_DAILY + '회</small>',
        [{ label: '내리기', run: closeDialog }]);
      toast('⛵ 포코피아 섬에 돌아왔어요');
    }
  }

  /* ── 선착장 (라프라스) ── */
  function panelDock(body) {
    body.innerHTML = '';
    try { if (window.CRY) CRY.play('lapras', { mood: 'calm' }); } catch (e) { }
    const left = laprasLeftToday();
    if (PS.currentIsland) {
      const isl = CAT.islands.find(function (x) { return x.id === PS.currentIsland; }) || { name: '바깥섬' };
      body.appendChild(el('div', 'p3p-info', '⛵ 지금 <b>' + esc(isl.name) + '</b>의 선착장이에요'));
      body.appendChild(el('div', 'p3p-note', '라프라스 선장: "돌아가는 길은 저에게 맡기세요! 신나는 뱃노래와 함께 20초면 포코피아 섬이에요~♪"'));
      body.appendChild(el('div', 'p3p-info', '🎵 항해 20초 동안 12곡 중 한 곡을 노래해요 · <b>귀환은 횟수 제한 없이</b> 언제든 가능해요'));
      const back = el('button', 'btn primary wide', '🏝️ 포코피아 섬으로 돌아가기 (20초 항해)');
      back.addEventListener('click', function () { startVoyage('back'); });
      body.appendChild(back);
      return;
    }
    if (PS.level < 8) {
      body.innerHTML = '<div class="p3p-empty">⛵ 라프라스 선장은 <b>Lv.20</b>부터 만날 수 있어요.<br>지금 Lv.' + PS.level + ' — 모험을 더 즐겨 보세요!</div>';
      return;
    }
    body.appendChild(el('div', 'p3p-info', '🐢 라프라스 선장이 20개의 섬으로 데려다줘요 · 오늘 남은 출항 <b>' + left + ' / ' + LAPRAS_DAILY + '회</b>'));
    const g = el('div', 'p3p-list');
    CAT.islands.forEach(function (isl) {
      const row = el('div', 'p3p-row');
      const pct = (isl.p * 100).toFixed(1);
      row.innerHTML = '<span class="ic">' + isl.icon + '</span><div class="tx"><b>' + esc(isl.name) + '</b><small>' + esc(isl.desc) + ' · 출현율 ' + pct + '%</small></div><button class="p3p-buy"' + (left <= 0 ? ' disabled' : '') + '>' + (left <= 0 ? '오늘 마감' : '출발') + '</button>';
      row.querySelector('button').addEventListener('click', function () { sailTo(isl); });
      g.appendChild(row);
    });
    body.appendChild(g);
    body.appendChild(el('div', 'p3p-note',
      '라프라스 선장은 목록과 상관없이 <b>매번 랜덤한 섬</b>으로 데려다줘요. 섬에는 수영·잠수로는 갈 수 없고 선장의 배로만 갈 수 있어요.<br>' +
      '⏱️ 왕복 <b>20초</b> 항해 · 🎵 그동안 <b>뱃노래 12곡</b> 중 한 곡 · 🌙 출발은 <b>하루 2회</b>(한국 시간 자정에 새로 채워져요)'));
  }
  /* 섬 상륙 지점 — 물결 모양 해안에서도 반드시 육지(모래사장)에 내린다 */
  function islandLanding(sp) {
    for (let d = sp.r * 0.95; d >= 0; d -= 0.5) {
      const x = sp.x + 0.5, z = sp.y + d;
      if (dryGround(x, z) && !W.block[W.at(x, z)]) return { x: x, z: z };
      const x2 = sp.x - 0.5, z2 = sp.y + d;
      if (dryGround(x2, z2) && !W.block[W.at(x2, z2)]) return { x: x2, z: z2 };
    }
    return { x: sp.x, z: sp.y };
  }
  function sailTo(isl) {
    if (VOYAGING.on) return false;
    const left = laprasLeftToday();
    if (left <= 0) {
      toast('🌙 오늘은 라프라스 선장의 배를 2번 다 탔어요 — 내일 다시 만나요! (서브섬에서 돌아오는 길은 언제든 열려 있어요)');
      return false;
    }
    if (PS.coins < 500) { toast('뱃삯 500코인이 필요해요'); return false; }
    /* 20차 19번 — 라프라스 선장은 어느 섬이든 '랜덤'으로 데려다준다.
       (목록에서 고른 섬은 참고만 하고, 실제 도착지는 매번 달라진다) */
    const others = ISL_SPOTS.filter(function (x) { return x.id !== PS.currentIsland; });
    const pickSpot = others[Math.floor(Math.random() * others.length)] || ISL_SPOTS[0];
    if (!pickSpot) { toast('이 섬에는 아직 갈 수 없어요'); return false; }
    const isl2 = CAT.islands.find(function (x) { return x.id === pickSpot.id; }) || isl;
    PS.coins -= 500;
    laprasDay().n = (laprasDay().n || 0) + 1;
    saveState(); updateHUD();
    return startVoyage('out', { id: isl2.id, spot: pickSpot, name: isl2.name });
  }

  /* ── 캠핑장 ── */
  function panelCamp(body) {
    body.innerHTML = '';
    if (!PS.campsite.visitor) {
      body.innerHTML = '<div class="p3p-empty">🏕️ 지금은 캠핑장이 비어 있어요.<br>2~3일마다 새로운 포켓몬 손님이 찾아와요.<br><small>다음 방문: ' + nextCampsiteDay() + '일 뒤</small></div>';
      return;
    }
    const v = VILLAGER_POOL.find(function (x) { return x.id === PS.campsite.visitor; }) || VILLAGER_POOL[0];
    body.appendChild(el('div', 'p3p-info', '🏕️ 캠핑장 손님 <b>' + v.name + '</b> — 주민으로 모실 수 있어요 (주민 ' + PS.villagers.length + '/10)'));
    const b1 = el('button', 'btn primary wide', '💌 주민으로 모시기');
    b1.addEventListener('click', function () {
      if (PS.villagers.length < 10) {
        PS.villagers.push(v.id); PS.villagers = uniqueVillagers(PS.villagers); PS.campsite.visitor = null;
        syncVillagerHomes(); buildNPCs(); saveState(); renderPanel(); closePanel();
        try { if (window.CRY) CRY.play(v.id, { mood: 'happy' }); } catch (e) { }
        toast(v.name + '이(가) 주민이 되었어요!');
      } else {
        showDialog('주민이 가득 찼어요', '10명이 모두 있어요. 누구와 바꿀까요? (한 명은 이사를 가요)', PS.villagers.map(function (id, i) {
          const vv = VILLAGER_POOL.find(function (x) { return x.id === id; }) || VILLAGER_POOL[i];
          return { label: vv.name + ' 보내기', run: function () {
            PS.villagers.splice(i, 1); PS.villagers.push(v.id); PS.villagers = uniqueVillagers(PS.villagers); PS.campsite.visitor = null;
            syncVillagerHomes(); buildNPCs(); saveState(); closeDialog(); closePanel(); toast(vv.name + '이(가) 떠나고 ' + v.name + '이(가) 왔어요');
          } };
        }).concat([{ label: '그냥 두기 (사양)', run: function () { PS.campsite.visitor = null; saveState(); closeDialog(); renderPanel(); toast('사양했어요'); } }]));
      }
    });
    const b2 = el('button', 'btn wide', '👋 인사만 하기');
    b2.addEventListener('click', function () { toast(v.name + ': 반가워요! 섬이 정말 멋지네요.'); });
    body.appendChild(b1); body.appendChild(b2);
  }
  function nextCampsiteDay() { return Math.max(1, 3 - (PS.islandDay % 3)); }

  /* ── 광장 ── */
  function panelPlaza(body) {
    body.innerHTML = '';
    const wk = CAT.weekKey(nowDate());
    const r = mulberry32(hashStr('plaza' + wk));
    const mon = VILLAGER_POOL[Math.floor(r() * VILLAGER_POOL.length)];
    body.appendChild(el('div', 'p3p-info', '🎪 광장 — 이번 주 무대: <b>' + mon.name + '</b>의 댄스 콘서트'));
    body.appendChild(el('div', 'p3p-note', '매주 희귀 포켓몬이 광장에 모여 춤을 춰요. 공연을 보면 기운이 나요!'));
    const b = el('button', 'btn primary wide', '🎵 콘서트 보기');
    b.addEventListener('click', function () {
      if (PS.palaces[wk]) return toast('이번 주 공연은 이미 봤어요');
      PS.palaces[wk] = 1; PS.stamina = 100; addBuff({ name: '콘서트 기운', pct: 20, min: 10 });
      addExp(40); PS.coins += 500; saveState(); renderPanel();
      toast(mon.name + '의 공연! 기력 가득 +500 코인');
      if (playerChar) playerChar.emote('dance');
    });
    body.appendChild(b);
  }

  /* ── 설정 ── */
  function panelSettings(body) {
    body.innerHTML = '';
    body.appendChild(el('div', 'p3p-info', '⚙️ 게임 설정'));
    const exitRow = el('div', 'p3p-row');
    exitRow.innerHTML = '<span class="ic">💾</span><div class="tx"><b>저장하고 나가기</b><small>지금 상태를 저장하고 게임 선택 화면으로 나가요</small></div><button class="p3p-buy" id="p3-exit">나가기</button>';
    exitRow.querySelector('button').addEventListener('click', function () {
      /* 저장하고 나가기: 섬 진행을 저장한 뒤 3가지 게임 선택 화면으로 */
      commitState();
      closePanel(true);
      toast('💾 저장했어요 — 게임 선택 화면으로 돌아갑니다');
      if (window.NAV && NAV.home) setTimeout(function () { NAV.home(); }, 150);
    });
    body.appendChild(exitRow);
    const saveRow = el('div', 'p3p-row');
    saveRow.innerHTML = '<span class="ic">🗒️</span><div class="tx"><b>저장하기</b><small>지금 상태를 이 기기에 바로 저장해요</small></div><button class="p3p-buy" id="p3-save">저장</button>';
    saveRow.querySelector('button').addEventListener('click', function () { commitState(); toast('저장되었습니다!'); });
    body.appendChild(saveRow);
    body.appendChild(el('div', 'p3p-sec', '🎚️ 난이도 (곤충·물고기 속도·잡힐 확률·출현률)'));
    const diffs = [['easy', '🌱 쉬움', '느리고 잘 잡혀요'], ['normal', '🌤️ 보통', '기본 속도·확률'], ['hard', '🔥 도전', '빠르고 잘 도망가요']];
    const dbox = el('div', 'p3p-list');
    diffs.forEach(function (d) {
      const row = el('div', 'p3p-row');
      const on = (PS.settings.difficulty || 'normal') === d[0];
      row.innerHTML = '<span class="ic">' + d[1].split(' ')[0] + '</span><div class="tx"><b>' + d[1].split(' ')[1] + '</b><small>' + d[2] + '</small></div><button class="p3p-buy">' + (on ? '★ 선택' : '고르기') + '</button>';
      row.querySelector('button').addEventListener('click', function () {
        PS.settings.difficulty = d[0]; saveState(); renderPanel();
        toast('난이도: ' + d[1].split(' ')[1]);
      });
      dbox.appendChild(row);
    });
    body.appendChild(dbox);
    const rows = [
      ['그림자', PS.settings.shadow, function () { PS.settings.shadow = !PS.settings.shadow; if (G && !G.fallback) G.renderer.shadowMap.enabled = PS.settings.shadow; }]
    ];
    rows.forEach(function (r) {
      const row = el('div', 'p3p-row');
      row.innerHTML = '<div class="tx"><b>' + r[0] + '</b></div><button class="p3p-buy">' + (r[1] ? '켜짐' : '꺼짐') + '</button>';
      row.querySelector('button').addEventListener('click', function () { r[2](); saveState(); renderPanel(); });
      body.appendChild(row);
    });
    /* 24차 — 포코피아 설정: 배경음(BGM)·효과음(SFX)을 따로 끄고 켠다(게임별 저장) */
    body.appendChild(el('div', 'p3p-sec', '🔊 소리 (포코피아)'));
    [['bgm', '배경음 (BGM)', '섬·바다를 도는 배경 음악'], ['sfx', '효과음 (SFX)', '울음소리·채집·제작·UI 소리']].forEach(function (g) {
      const on = !!(window.SND && SND.gameOn ? SND.gameOn('poko', g[0]) : true);
      const row = el('div', 'p3p-row');
      row.innerHTML = '<span class="ic">' + (g[0] === 'bgm' ? '🎵' : '🔔') + '</span><div class="tx"><b>' + g[1] + '</b><small>' + g[2] + '</small></div><button class="p3p-buy">' + (on ? '🔊 켜짐' : '🔇 꺼짐') + '</button>';
      row.querySelector('button').addEventListener('click', function () {
        const v = SND.setGameSound('poko', g[0], !SND.gameOn('poko', g[0]));
        toast((g[0] === 'bgm' ? '🎵 배경음' : '🔔 효과음') + (v ? ' 켬' : ' 끔'));
        renderPanel();
      });
      body.appendChild(row);
    });
    const reset = el('button', 'btn wide', '🔄 초기화 (섬 처음부터)');
    reset.addEventListener('click', function () {
      showDialog('정말 초기화할까요?', '섬의 모든 진행과 만든 주인공이 사라져요.<br>다시 시작하면 <b>캐릭터 만들기 화면</b>부터 나와요. 되돌릴 수 없어요.', [
        { label: '취소', run: closeDialog },
        { label: '초기화', run: function () {
          try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
          PS = defaultState(); PS.charCreated = false; DIRTY = false; location.reload();
        } }
      ]);
    });
    body.appendChild(reset);
    body.appendChild(el('div', 'p3p-note', '💾 저장하기·저장하고 나가기를 누른 때만 이 기기에 저장돼요. 저장하지 않고 나가면 다음에 시작할 때 직전 저장 상태로 돌아가요.'));
  }
  function panelCookingStation(body) { panelCook(body); }
  function panelDecor(body) {
    body.innerHTML = '';
    body.appendChild(el('div', 'p3p-info', (PS.wallpaper || '기본 벽지') + ' · ' + (PS.flooring || '기본 바닥')));
    const walls = CAT.shop['벽지'].filter(function (x, i) { return i < 12; });
    const floors = CAT.shop['바닥'].filter(function (x, i) { return i < 12; });
    const g = el('div', 'p3p-list');
    walls.forEach(function (w) {
      const row = el('div', 'p3p-row');
      row.innerHTML = '<span class="ic">🧱</span><div class="tx"><b>' + w.name + '</b><small>벽지</small></div><button class="p3p-buy">적용</button>';
      row.querySelector('button').addEventListener('click', function () { PS.wallpaper = w.name; saveState(); renderPanel(); toast(w.name + ' 적용!'); });
      g.appendChild(row);
    });
    floors.forEach(function (f) {
      const row = el('div', 'p3p-row');
      row.innerHTML = '<span class="ic">🟫</span><div class="tx"><b>' + f.name + '</b><small>바닥</small></div><button class="p3p-buy">적용</button>';
      row.querySelector('button').addEventListener('click', function () { PS.flooring = f.name; saveState(); renderPanel(); toast(f.name + ' 적용!'); });
      g.appendChild(row);
    });
    body.appendChild(g);
  }
  function panelGuide(body) {
    body.innerHTML = '<div class="p3p-note" style="font-size:13px;line-height:1.7">' +
      '<b>이동</b> 화면을 눌러 걸어가기 · D-pad · 키보드 WASD/방향키<br>' +
      '<b>달리기</b> Shift(조이스틱 끝까지) · <b>잠수</b> F<br>' +
      '<b>행동</b> 오른쪽 아래(또는 Space/E) — 상황에 맞는 행동<br>' +
      '<b>도구</b> 가방(🎒)에서 낚싯대·잠자리채·새총을 눌러 <b>들기</b> — 손에 들면 채집하기/행동하기로 써요<br>' +
      '· 낚싯대 + 채집하기 = 물가에서 낚시 (바다·강·호수마다 다른 물고기)<br>' +
      '· 행동하기 = 꽃에 물 주기 · 잠자리채 + 채집하기 = 곤충 잡기<br>' +
      '· 손에 물건을 들면 물에 들어갈 수 없어요 — ✋로 내려놓으면 들어갈 수 있어요<br>' +
      '· 나무·바위는 같은 자리에서 9번 캘 수 있고, 다 캐면 5분 뒤 다른 자리에 새로 나요<br>' +
      '<b>가방</b> 🎒 · <b>도감</b> 📕 · <b>지도</b> 🗺️<br>' +
      '<b>계절</b> 실제 달에 따라 곤충·식물·해양생물이 달라져요<br>' +
      '<b>Lv.5</b> 실내 꾸미기 · <b>Lv.10</b> 요리 · <b>Lv.15</b> 2층 · <b>Lv.20</b> 라프라스 배 · <b>Lv.35</b> 3층 · <b>Lv.50</b> 지하</div>';
  }

  /* ══════════ 건물 안(실내) ══════════ */
  const ROOM = { w: 11, d: 9 };
  const INT = { open: false, id: null, root: null, npcs: [], outside: null, look: null, door: { x: 0, z: 3.9 }, floor: 1, stair: null, stairZone: null, stairCd: 0, colliders: [], reach: null };
  const INT_SPEC = {
    home: {
      name: '재민이의 집', floor: 0xE9CFA6, wall: 0xFFF3DD, deco: true, light: 0xfff1c8,
      ft: 'homeOak', wt: 'homeCream',
      props: ['rug:0:0.6', 'bed:-3.4:-2.6', 'table:1.6:-1.0', 'chair:1.6:0.2', 'shelf:4.2:-2.8', 'plant:-4.4:2.6', 'lamp:4.2:2.6', 'tv:0:-3.4'],
      npcs: [{ kind: 'mon', id: 'eevee', name: '이브이', x: 2.0, z: 1.4, lines: ['집에 오면 마음이 놓여!', '침대에서 푹 쉬어 가.'] }],
      floors: {
        1: { name: '재민이의 집 1층', ft: 'homeOak', wt: 'homeCream', props: ['rug:0:0.6', 'bed:-3.4:-2.6', 'table:1.6:-1.0', 'chair:1.6:0.2', 'plant:-4.4:2.6', 'shelf:4.2:-2.8', 'cookbench:0:-2.6'] },
        2: { name: '재민이의 집 2층 (침실)', floor: 0xE8D0F0, light: 0xffe8ff, ft: 'homeSkyWood', wt: 'homeSky', props: ['rug:0:1.0', 'bed:-3.2:-2.4', 'bed:0.6:-2.4', 'table:3.6:-0.6', 'chair:3.6:0.6', 'shelf:-4.6:-2.6', 'plant:4.4:2.8'] },
        3: { name: '재민이의 집 3층 (다락방)', floor: 0xDCC8A8, light: 0xffe0b0, ft: 'homeAttic', wt: 'homeStar', props: ['rug:0:0', 'table:0:-1.6', 'chair:0:-0.2', 'shelf:-4.2:-2.6', 'shelf:4.2:-2.6', 'plant:-4.4:2.6'] },
        '-1': { name: '재민이의 집 지하 창고', floor: 0x8A8A96, wall: 0xA8A8B4, light: 0xc8d8ff, ft: 'homeStone', wt: 'homeStoneW', props: ['shelf:-4.2:-2.8', 'shelf:-2.6:-2.8', 'shelf:2.6:-2.8', 'shelf:4.2:-2.8', 'table:0:0.4', 'lamp:4.4:2.6'] }
      }
    },
    museum: {
      name: '박물관', floor: 0xE6EEF6, wall: 0xFAFCFF, deco: true, light: 0xf0f6ff,
      ft: 'museumMarble', wt: 'museumNavy',
      /* 유리 전시함 · 화석 받침대 · 수족관 · 액자 · 붉은 카펫과 금줄 (문 앞 통로는 비워 둔다) */
      props: ['ceilight:0:-0.6', 'redcarpet:0:1.5',
        'displaycase:-3.6:-2.9', 'displaycase:0:-3.5', 'displaycase:3.6:-2.9',
        'fossilpedestal:-4.7:-0.5', 'fossilpedestal:4.7:-0.5',
        'aquarium:-4.8:1.9', 'aquarium:4.8:1.9',
        'artframe:-2.0:-4.35', 'artframe:2.0:-4.35',
        'stanchion:-2.4:-1.1', 'stanchion:2.4:-1.1',
        'bench:-2.9:2.7', 'bench:2.9:2.7', 'plantbig:-5.0:3.7', 'plantbig:5.0:3.7'],
      npcs: [{ kind: 'emoji', emoji: '🦉', name: '야부엉 관장', x: 0, z: 0.8, lines: ['어서 오세요! 박물관 관장 야부엉이에요.', '전시대의 생물과 화석을 자세히 볼 수 있어요.'] }]
    },
    shop: {
      name: '나모상점', floor: 0xF4E6C0, wall: 0xFFF8E4, deco: false, light: 0xffeec0,
      ft: 'shopWood', wt: 'shopCream',
      /* 진열장·계산대·나무 상자·따뜻한 조명으로 꾸민 가게 */
      props: ['ceilight:0:-0.6', 'rug:0:1.3',
        'shopcounter:0:-2.1',
        'goodshelf:-4.3:-3.65', 'goodshelf:-2.1:-3.75', 'goodshelf:2.1:-3.75', 'goodshelf:4.3:-3.65',
        'crate:-4.4:1.5', 'crate:-3.2:2.2', 'crate:4.4:1.5', 'crate:4.4:2.4',
        'signstand:-4.5:-0.5', 'plantbig:4.7:3.5', 'plant:-4.7:3.5'],
      npcs: [
        { kind: 'poke', id: 'meowth', name: '나옹 점장', role: '판매', x: -1.7, z: -1.0, lines: ['어서 옹~! 물건은 내가 팔아냥. 뭐 살까냥?', '구매는 나한테, 되팔기는 모으령한테 말해냥.'] },
        { kind: 'poke', id: 'gimmighoul', name: '모으령', role: '되팔기·물물교환', x: 1.9, z: -1.0, lines: ['동전... 코인... 내가 사 줄게...', '안 쓰는 물건은 나한테 팔거나 물물교환 해...'] }
      ]
    },
    boutique: {
      name: '두님 의상실', floor: 0xF6DCEC, wall: 0xFFF6FB, deco: false, light: 0xffe4f2,
      ft: 'boutiqueTile', wt: 'boutiqueRose',
      /* 옷걸이·마네킹·재봉 테이블·전신 거울·천 두루마리 */
      props: ['ceilight:0:-0.6', 'fabricrug:1.0:1.6',
        'rack:-4.2:-3.6', 'rack:-1.4:-3.7', 'rack:1.4:-3.7', 'rack:4.2:-3.6',
        'mannequin:-4.6:-0.9', 'mannequin:4.6:-0.9',
        'sewingtable:-3.4:1.4', 'chair:-3.4:2.4',
        'fullmirror:4.7:1.1',
        'fabricroll:3.3:2.9', 'fabricroll:3.9:3.4',
        'plantbig:-4.8:3.4'],
      npcs: [
        { kind: 'poke', id: 'sylveon', name: '님피아', x: 2.4, z: 0.2, lines: ['어서 오세요! 오늘은 어떤 옷을 입어 볼까요?', '제게 말을 걸면 나만의 옷을 직접 만들어 드려요.'] },
        { kind: 'poke', id: 'sewaddle', name: '두르보', x: -1.2, z: 0.4, lines: ['어서 오세요, 두님 의상실이에요.', '옷은 제가 골라 드릴게요 — 말을 걸어 보세요!'] }
      ]
    },
    /* 20차 16번 — 서브섬의 기능 건물: 스튜디오·벽지 상점·요리/제작 레시피 상점 */
    studio: {
      name: '스튜디오', floor: 0x3A3040, wall: 0x4E4258, deco: false, light: 0xffd8f0,
      ft: 'shopWood', wt: 'boutiqueRose',
      props: ['ceilight:0:-0.6', 'fabricrug:0:1.4', 'tv:0:-3.6', 'bench2:-3.0:1.6', 'bench2:3.0:1.6',
        'shelf:-4.4:-3.4', 'shelf:4.4:-3.4', 'artframe:-4.6:-0.4', 'plantbig:4.8:2.8', 'lamp:-4.6:2.6'],
      npcs: [{ kind: 'emoji', emoji: '🎤', name: '스튜디오 감독', x: 0, z: -1.2, lines: ['오늘 방송도 잘 부탁해!', '여기서 찍은 기록은 섬 전체에 퍼져.'] }]
    },
    wallshop: {
      name: '벽지 상점', floor: 0xFAECF2, wall: 0xFFF8FB, deco: false, light: 0xffe8f2,
      ft: 'boutiqueTile', wt: 'homeCream',
      props: ['ceilight:0:-0.6', 'rug:0:1.3', 'counter:0:-2.3', 'goodshelf:-4.4:-3.6', 'goodshelf:-2.2:-3.7',
        'goodshelf:2.2:-3.7', 'goodshelf:4.4:-3.6', 'crate:-4.5:1.8', 'fabricroll:4.4:2.2', 'plantbig:4.8:3.4'],
      npcs: [{ kind: 'emoji', emoji: '🧱', name: '벽지 장인', x: -1.2, z: -1.0, lines: ['벽지와 바닥을 골라 와요.', '집 인테리어가 확 달라질 거예요!'] }]
    },
    cookshop: {
      name: '요리 레시피 상점', floor: 0xFCEEDA, wall: 0xFFF8EE, deco: false, light: 0xffeec8,
      ft: 'shopCream', wt: 'shopWood',
      props: ['ceilight:0:-0.6', 'rug:0:1.2', 'shopcounter:0:-2.2', 'shelf:-4.4:-3.5', 'shelf:4.4:-3.5',
        'table:0:1.6', 'chair:0:2.6', 'crate:-4.6:2.0', 'plantbig:4.8:3.2'],
      npcs: [{ kind: 'poke', id: 'greedent', name: '요리 연구가', x: -1.4, z: -1.0, lines: ['새 요리 레시피를 팔아요.', '재료만 있으면 금방 만들어요!'] }]
    },
    craftshop: {
      name: '제작 레시피 상점', floor: 0xE8EEDA, wall: 0xF6FAEE, deco: false, light: 0xf0f8dc,
      ft: 'infoTerrazzo', wt: 'infoMint',
      props: ['ceilight:0:-0.6', 'rug:0:1.2', 'shopcounter:0:-2.2', 'goodshelf:-4.4:-3.6', 'goodshelf:4.4:-3.6',
        'crate:-4.5:1.8', 'crate:-3.3:2.4', 'terminal:4.4:1.8', 'plantbig:-4.8:3.2'],
      npcs: [{ kind: 'emoji', emoji: '🔨', name: '제작 장인', x: 1.4, z: -1.0, lines: ['제작 레시피를 전수해 줄게.', '새 도구와 가구를 만들 수 있어!'] }]
    },
    info: {
      name: '안내소', floor: 0xEFE7D2, wall: 0xFFFBF0, deco: false, light: 0xfff2d0,
      ft: 'infoTerrazzo', wt: 'infoMint',
      /* 긴 접수 카운터(직원 둘이 뒤에 섬) · 게시판 · 컴퓨터 · 기다리는 벤치 · 화분 */
      props: ['ceilight:0:-1.0', 'rug:0:1.6',
        'infocounter:0:-2.5',
        'bulletinboard:0:-4.35',
        'terminal:-4.5:-2.5',
        'bench2:-3.3:1.4', 'bench2:3.3:1.4',
        'plantbig:-4.9:3.6', 'plantbig:4.9:3.6', 'plant:-4.9:-0.6', 'plant:4.9:-0.6'],
      npcs: [
        { kind: 'human', char: 'staff_m', name: '로이', role: '시설·임무', x: -1.35, z: -3.25, rot: 0, lines: ['어서 오세요! 안내소 접수 담당 로이입니다.', '집 확장·다리 건설·시설 설치·토목공사는 제가 도와드려요.'] },
        { kind: 'human', char: 'staff_f', name: '로사', role: '기술·공략 안내', x: 1.35, z: -3.25, rot: 0, lines: ['안녕하세요! 기술·공략 안내 담당 로사예요.', '포켓몬 기술을 배우는 방법과 모험 공략을 알려 드릴게요.'] }
      ]
    }
  };
  /* ══════════ 주민 집 — 그 포켓몬의 타입·색에 맞춘 방 ══════════ */
  const VHOME_THEME = {
    '불꽃': { floor: 0xF6E0C8, wall: 0xFFF2E0, light: 0xffd8a0, rug: 'F2B48C',
      props: ['fireplace:0:-4.0', 'sofa:-2.8:1.9', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'shelf:4.6:-3.2', 'lamp:4.6:2.4', 'plant:2.4:2.4'] },
    '물': { floor: 0xE0F0F8, wall: 0xF4FBFF, light: 0xdff0ff, rug: 'BFE0F0',
      props: ['aquarium:0:-3.6', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'shelf:4.6:-3.2', 'plantbig:-4.6:2.4', 'lamp:4.6:2.4'] },
    '풀': { floor: 0xE6F2D8, wall: 0xF8FDEE, light: 0xeaf8d8, rug: 'C8E8A8',
      props: ['flowerbed:0:-3.8', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'plantbig:-4.6:2.6', 'plant:4.6:2.4', 'shelf:4.6:-3.2'] },
    '벌레': { floor: 0xEAF2D2, wall: 0xF8FDEC, light: 0xecf7d8, rug: 'D8E8A8',
      props: ['flowerbed:0:-3.8', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'plantbig:-4.6:2.6', 'plant:4.6:2.4', 'plant:-4.6:-0.6'] },
    '전기': { floor: 0xF8F0C8, wall: 0xFFFCE8, light: 0xfff2b0, rug: 'F2E08C',
      props: ['lamp:0:-3.9', 'tv:1.6:-3.9', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'shelf:4.6:-3.2', 'sofa:-2.8:1.9'] },
    '요정': { floor: 0xFCE8F2, wall: 0xFFF6FA, light: 0xffe8f2, rug: 'F6C8DC',
      props: ['artframe:0:-4.1', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'plant:4.6:2.4', 'lamp:-4.6:2.4', 'shelf:4.6:-3.2'] },
    '에스퍼': { floor: 0xF0E4F4, wall: 0xFBF4FF, light: 0xf0e0ff, rug: 'E0C8F0',
      props: ['artframe:0:-4.1', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'lamp:4.6:2.4', 'shelf:4.6:-3.2', 'plant:-4.6:2.4'] },
    '독': { floor: 0xECE4F2, wall: 0xF8F2FF, light: 0xe8d8ff, rug: 'D8C8E8',
      props: ['shelf:-4.2:-3.9', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'plant:4.6:2.4', 'lamp:-4.6:2.4'] },
    '고스트': { floor: 0xE0DCE8, wall: 0xF2F0F8, light: 0xe0d8f0, rug: 'C8C0D8',
      props: ['bookshelf:0:-4.0', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'lamp:4.6:2.4'] },
    '얼음': { floor: 0xE2F2FA, wall: 0xF6FDFF, light: 0xe2f6ff, rug: 'C8E8F4',
      props: ['shelf:0:-4.0', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'plantbig:-4.6:2.4', 'lamp:4.6:2.4'] },
    '바위': { floor: 0xE8DCC8, wall: 0xF8F2E6, light: 0xf6ecd8, rug: 'D8C8A8',
      props: ['shelf:0:-4.0', 'pedestal:0:2.0', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'plant:4.6:2.4'] },
    '땅': { floor: 0xE8DCC8, wall: 0xF8F2E6, light: 0xf6ecd8, rug: 'D8C8A8',
      props: ['flowerbed:0:-3.8', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'plant:4.6:2.4', 'shelf:4.6:-3.2'] },
    '격투': { floor: 0xF0E0D8, wall: 0xFFF4EE, light: 0xffe8d8, rug: 'F2C8B0',
      props: ['bench:0:-3.6', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'lamp:4.6:2.4', 'plant:-4.6:2.4'] },
    '비행': { floor: 0xE4F0FA, wall: 0xF6FCFF, light: 0xe8f6ff, rug: 'C8E0F0',
      props: ['bookshelf:0:-4.0', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'plant:4.6:2.4', 'lamp:-4.6:2.4'] },
    '드래곤': { floor: 0xDCDCF0, wall: 0xF2F2FF, light: 0xe0e0ff, rug: 'C0C0E8',
      props: ['artframe:0:-4.1', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'lamp:4.6:2.4', 'shelf:-4.6:-3.2'] },
    '강철': { floor: 0xE4E8EE, wall: 0xF6F8FA, light: 0xeaf0f6, rug: 'C8D2DC',
      props: ['shelf:0:-4.0', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'lamp:4.6:2.4', 'plant:-4.6:2.4'] },
    '악': { PICK: 0, floor: 0xE0DCE4, wall: 0xF6F4F8, light: 0xe8e4f0, rug: 'C8C0D0',
      props: ['bookshelf:0:-4.0', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'lamp:-4.6:2.4'] },
    '노말': { floor: 0xEFE2C8, wall: 0xFFF6E6, light: 0xfff0d0, rug: 'E8D0B0',
      props: ['bookshelf:0:-4.0', 'bed:-3.9:-2.9', 'table:2.4:-0.6', 'chair:2.4:0.4', 'plant:4.6:2.4', 'lamp:-4.6:2.4', 'shelf:4.6:-3.2'] }
  };
  const VHOME_LINES = {
    default: ['우리 집에 놀러 와 줘서 고마워!', '여기서는 마음이 편해져.', '같이 살면 재밌을 텐데!']
  };
  function villagerTypeOf(id) {
    const sp = ART && ART.byId ? ART.byId[id] : null;
    if (sp && sp.type && sp.type.length) return sp.type[0];
    if (id === 'sylveon' || id === 'togepi') return '요정';
    return '노말';
  }
  function vhomeSpec(slot) {
    const id = PS.villagers[slot];
    const v = VILLAGER_POOL.find(function (x) { return x.id === id; }) || VILLAGER_POOL[0];
    const tp = villagerTypeOf(v.id);
    const st = VHOME_THEME[tp] || VHOME_THEME['노말'];
    const vst = vhomeStyle(v.id);
    const props = ['ceilight:0:-0.8', 'rugc_' + st.rug + ':0:0.9']
      .concat(st.props.filter(function (p) { return p.indexOf(':') > 0; }))
      .concat(['plantbig:5.3:3.4', 'plant:-5.3:3.4', 'artframe:2.1:-4.35']);
    return {
      name: v.name + '의 집', floor: st.floor, wall: st.wall, light: st.light, deco: true,
      ft: vst.ft, wt: vst.wt,
      props: props,
      npcs: [{ kind: 'poke', id: v.id, name: v.name, x: 0.3, z: -0.6, lines: monLines(v.id, v.name, true) }]
    };
  }

  function intSpec(id) {
    if (typeof id === 'string' && id.indexOf('vhome:') === 0) return vhomeSpec(+id.split(':')[1]);
    return INT_SPEC[id] || null;
  }

  function enterInterior(id) {
    try { occReset(); } catch (e) { }
    const spec = intSpec(id);
    if (!spec || !G || G.fallback) { toast('건물 안으로 들어갈 수 없어요'); return; }
    if (INT.open) leaveInterior(true);
    INT.open = true; INT.id = id; INT.npcs = [];
    INT.floor = (spec.floors ? (INT.wantFloor || 1) : 0);
    INT.wantFloor = null;
    INT.outside = { x: P.pos.x, z: P.pos.z, y: P.y };
    INT.look = { yaw: LOOK.yaw, pitch: LOOK.pitch, dist: LOOK.dist };
    INT.root = new THREE.Group(); INT.root.name = 'interior';
    buildInteriorRoom(spec, id);
    if (id === 'museum') { try { buildMuseumDisplays(); } catch (e) { } }
    G.scene.add(INT.root);
    if (G.scene) { INT.bg = G.scene.background; G.scene.background = new THREE.Color(0xEDE6D6); if (G.scene.fog) G.scene.fog.color.setHex(0xEDE6D6); }
    if (worldRoot) worldRoot.visible = false;
    if (waterMesh) waterMesh.visible = false;
    if (playerObj && playerObj.parent) playerObj.parent.remove(playerObj);
    INT.root.add(playerObj);
    P.pos.x = 0; P.pos.z = 2.6; P.y = 0; P.vx = 0; P.vz = 0; P.target = null; P.swimming = false; P.diving = false;
    playerObj.position.set(0, 0, 2.6); playerObj.rotation.y = Math.PI;
    camTarget.x = 0; camTarget.z = 2.6;
    LOOK.yaw = 0; LOOK.pitch = 0.95; LOOK.dist = 20.5;
    updateCamera(0, true);
    closePanel(true);
    toast('🏠 ' + spec.name + '에 들어왔어요' + (canDecorate(id) && PS.level >= 5 ? ' · 🎨 꾸미기 가능' : ''));
    saveState();
  }
  function leaveInterior(quiet) {
    if (!INT.open) return;
    INT.open = false; INT.id = null; INT.npcs = [];
    if (INT.root && G) G.scene.remove(INT.root);
    INT.root = null;
    if (worldRoot) worldRoot.visible = true;
    if (waterMesh) waterMesh.visible = true;
    if (G && G.scene) { if (INT.bg) G.scene.background = INT.bg; if (G.scene.fog) G.scene.fog.color.setHex(0xcfeaff); applyWeatherVisual(); }
    if (playerObj && playerObj.parent) playerObj.parent.remove(playerObj);
    if (worldRoot && playerObj) worldRoot.add(playerObj);
    if (INT.outside) { P.pos.x = INT.outside.x; P.pos.z = INT.outside.z; P.y = INT.outside.y; }
    P.vx = 0; P.vz = 0; P.target = null;
    if (INT.look) { LOOK.yaw = INT.look.yaw; LOOK.pitch = INT.look.pitch; LOOK.dist = INT.look.dist; }
    INT.look = null; INT.outside = null;
    camTarget.x = P.pos.x; camTarget.z = P.pos.z;
    updateCamera(0, true);
    if (!quiet) { toast('밖으로 나왔어요'); saveState(); fitLater(); }
  }

  /* ══════════ 실내 무늬 — 캔버스로 그리는 벽지 · 바닥 ══════════
     건물마다, 층마다 다른 벽지/바닥을 절차 텍스처로 그린다(나무 판자·타일·테라조·대리석·돌벽·줄무늬 벽지…) */
  const INT_TEX = {}, INT_MAT = {};
  let INT_GRAD = null;
  function intGradMap() {
    if (INT_GRAD) return INT_GRAD;
    const c = document.createElement('canvas'); c.width = 4; c.height = 1;
    const g = c.getContext('2d');
    ['#6f7a94', '#a9b6cc', '#dfe8f5', '#ffffff'].forEach(function (col, i) { g.fillStyle = col; g.fillRect(i, 0, 1, 1); });
    INT_GRAD = new THREE.CanvasTexture(c);
    INT_GRAD.minFilter = THREE.NearestFilter; INT_GRAD.magFilter = THREE.NearestFilter;
    return INT_GRAD;
  }
  function h2r(h) { h = String(h).replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function r2h(a) { return '#' + a.map(function (v) { const n = Math.max(0, Math.min(255, Math.round(v))); return ('0' + n.toString(16)).slice(-2); }).join(''); }
  function mixC(a, b, t) { const A = h2r(a), B = h2r(b); return r2h([0, 1, 2].map(function (i) { return A[i] + (B[i] - A[i]) * t; })); }
  function shadeC(a, k) { return k >= 0 ? mixC(a, '#ffffff', k) : mixC(a, '#000000', -k); }
  function hueC(a, deg) {
    const c = h2r(a).map(function (v) { return v / 255; });
    const mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]), l = (mx + mn) / 2, d = mx - mn;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    let h = 0;
    if (d !== 0) {
      if (mx === c[0]) h = ((c[1] - c[2]) / d) % 6;
      else if (mx === c[1]) h = (c[2] - c[0]) / d + 2;
      else h = (c[0] - c[1]) / d + 4;
      h *= 60;
    }
    h = (h + deg + 720) % 360;
    const C = (1 - Math.abs(2 * l - 1)) * s, X = C * (1 - Math.abs((h / 60) % 2 - 1)), m = l - C / 2;
    let rgb;
    if (h < 60) rgb = [C, X, 0]; else if (h < 120) rgb = [X, C, 0]; else if (h < 180) rgb = [0, C, X];
    else if (h < 240) rgb = [0, X, C]; else if (h < 300) rgb = [X, 0, C]; else rgb = [C, 0, X];
    return r2h(rgb.map(function (v) { return (v + m) * 255; }));
  }

  /* 한 장의 무늬를 256px 캔버스에 그린다 — 가로로 이어 붙여도 이음매가 없게 */
  function paintSurface(g, W, H, st) {
    const rnd = mulberry32(((st.seed || 7) * 2654435761) % 4294967296);
    const k = st.k;
    g.fillStyle = st.b; g.fillRect(0, 0, W, H);
    if (k === 'planks' || k === 'planksV' || k === 'planksD') {
      const vert = k === 'planksV';
      const n = k === 'planksD' ? 3 : 4;
      const step = (vert ? W : H) / n;
      for (let i = 0; i < n; i++) {
        const t = 0.2 + 0.8 * rnd();
        g.fillStyle = mixC(st.b, st.a, 0.12 + 0.26 * t);
        if (vert) g.fillRect(i * step, 0, step + 1, H); else g.fillRect(0, i * step, W, step + 1);
        g.strokeStyle = 'rgba(60,40,20,0.075)'; g.lineWidth = 1.2;
        for (let j = 0; j < 6; j++) {
          g.beginPath();
          if (vert) {
            const x = i * step + 5 + rnd() * (step - 10);
            g.moveTo(x, 0); g.bezierCurveTo(x + 5, H * 0.33, x - 5, H * 0.66, x + 2, H);
          } else {
            const y = i * step + 5 + rnd() * (step - 10);
            g.moveTo(0, y); g.bezierCurveTo(W * 0.33, y + 5, W * 0.66, y - 5, W, y + 2);
          }
          g.stroke();
        }
        g.strokeStyle = st.l; g.globalAlpha = 0.5; g.lineWidth = 2;
        g.beginPath();
        if (vert) { g.moveTo(i * step, 0); g.lineTo(i * step, H); } else { g.moveTo(0, i * step); g.lineTo(W, i * step); }
        g.stroke();
        g.globalAlpha = 0.4;
        const m = 0.25 + 0.5 * (((i * 7) % 3) / 2);
        g.beginPath();
        if (vert) { g.moveTo(i * step, H * m); g.lineTo((i + 1) * step, H * m); }
        else { g.moveTo(W * m, i * step); g.lineTo(W * m, (i + 1) * step); }
        g.stroke();
        g.globalAlpha = 1;
      }
      return;
    }
    if (k === 'tile' || k === 'checker') {
      const n = k === 'checker' ? 4 : 3;
      const w = W / n, h = H / n;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const alt = (x + y) % 2 === 0;
        g.fillStyle = k === 'checker' ? (alt ? st.b : st.a) : mixC(st.b, st.a, 0.05 + 0.14 * rnd());
        g.fillRect(x * w, y * h, w, h);
        g.strokeStyle = mixC(st.b, '#ffffff', 0.55); g.globalAlpha = 0.35; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(x * w + 2, y * h + 2); g.lineTo(x * w + w - 2, y * h + 2); g.stroke();
        g.globalAlpha = 1;
      }
      g.strokeStyle = st.l; g.globalAlpha = 0.75; g.lineWidth = 2.4;
      for (let i = 0; i <= n; i++) {
        g.beginPath(); g.moveTo(i * w, 0); g.lineTo(i * w, H); g.stroke();
        g.beginPath(); g.moveTo(0, i * h); g.lineTo(W, i * h); g.stroke();
      }
      g.globalAlpha = 1;
      return;
    }
    if (k === 'terrazzo') {
      const cols = [st.a, st.l, shadeC(st.b, -0.12), mixC(st.b, '#ffffff', 0.62)];
      for (let i = 0; i < 240; i++) {
        const x = rnd() * W, y = rnd() * H, r = 1.2 + rnd() * 4.4;
        g.fillStyle = cols[i % 4]; g.globalAlpha = 0.32 + 0.45 * rnd();
        g.beginPath(); g.ellipse(x, y, r, r * (0.55 + 0.5 * rnd()), rnd() * 3, 0, 6.3); g.fill();
      }
      g.globalAlpha = 1;
      return;
    }
    if (k === 'marble') {
      for (let i = 0; i < 4; i++) {
        g.globalAlpha = 0.22; g.fillStyle = mixC(st.b, st.a, 0.3 + 0.45 * rnd());
        g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 40 + rnd() * 70, 20 + rnd() * 55, rnd() * 3, 0, 6.3); g.fill();
      }
      g.globalAlpha = 1;
      for (let i = 0; i < 6; i++) {
        g.strokeStyle = mixC(st.l, st.b, 0.25); g.globalAlpha = 0.45 + 0.3 * rnd(); g.lineWidth = 1 + rnd() * 1.8;
        g.beginPath();
        let x = rnd() * W, y = -10; g.moveTo(x, y);
        for (let s = 0; s < 4; s++) { x += (rnd() - 0.5) * 95; y += H / 3.2; g.lineTo(x, y); }
        g.stroke();
      }
      g.globalAlpha = 0.55; g.strokeStyle = st.l; g.lineWidth = 2;
      g.strokeRect(0.5, 0.5, W - 1, H - 1);
      g.globalAlpha = 1;
      return;
    }
    if (k === 'stone' || k === 'brick') {
      const rows = k === 'brick' ? 8 : 5;
      const rh = H / rows, bw = W / 3;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (bw / 2);
        for (let c = -1; c < 4; c++) {
          const x = c * bw + off, y = r * rh;
          g.fillStyle = mixC(st.b, st.a, 0.06 + 0.3 * rnd());
          g.fillRect(x + 2, y + 2, bw - 4, rh - 4);
          g.strokeStyle = shadeC(st.b, -0.22); g.globalAlpha = 0.55; g.lineWidth = 1.6;
          g.strokeRect(x + 2, y + 2, bw - 4, rh - 4);
          g.globalAlpha = 0.18; g.strokeStyle = '#ffffff'; g.lineWidth = 1;
          g.beginPath(); g.moveTo(x + 3, y + 3); g.lineTo(x + bw - 3, y + 3); g.stroke();
          g.globalAlpha = 1;
        }
      }
      g.strokeStyle = st.l; g.globalAlpha = 0.35; g.lineWidth = 2;
      g.strokeRect(0, 0, W, H); g.globalAlpha = 1;
      return;
    }
    if (k === 'carpet') {
      for (let i = 0; i < 1500; i++) {
        g.fillStyle = rnd() > 0.5 ? shadeC(st.b, -0.1) : mixC(st.b, st.a, 0.6);
        g.globalAlpha = 0.55; g.fillRect(rnd() * W, rnd() * H, 2, 2);
      }
      g.globalAlpha = 0.16; g.strokeStyle = st.l; g.lineWidth = 1;
      for (let i = 0; i < W; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H); g.stroke(); }
      for (let j = 0; j < H; j += 6) { g.beginPath(); g.moveTo(0, j); g.lineTo(W, j); g.stroke(); }
      g.globalAlpha = 1;
      return;
    }
    if (k === 'stripe') {
      const n = 8;
      for (let i = 0; i < n; i++) {
        g.fillStyle = i % 2 ? mixC(st.b, st.a, 0.6) : st.b;
        g.fillRect(i * W / n, 0, W / n + 1, H);
        if (i % 4 === 1) {
          g.fillStyle = mixC(st.l, '#ffffff', 0.25); g.globalAlpha = 0.5;
          g.fillRect(i * W / n + W / n / 2 - 1.5, 0, 3, H); g.globalAlpha = 1;
        }
      }
      g.fillStyle = mixC(st.l, '#ffffff', 0.45); g.globalAlpha = 0.25;
      for (let y = 0; y < H; y += H / 6) g.fillRect(0, y, W, 2);
      g.globalAlpha = 1;
      return;
    }
    if (k === 'wainscot') {
      const top = H * 0.62;
      g.fillStyle = st.b; g.fillRect(0, 0, W, top);
      g.fillStyle = mixC(st.b, st.a, 0.3); g.globalAlpha = 0.5;
      for (let i = 0; i < 8; i++) g.fillRect(i * W / 8 + W / 16, 0, W / 22, top);
      g.globalAlpha = 1;
      g.fillStyle = mixC(st.a, '#ffffff', 0.4); g.globalAlpha = 0.45;
      for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
        const x = (c + (r % 2) * 0.5) * W / 7 + 6, y = 22 + r * (top - 30) / 7;
        g.beginPath(); g.arc(x, y, 2.1, 0, 6.3); g.fill();
      }
      g.globalAlpha = 1;
      g.fillStyle = st.l; g.fillRect(0, top - 6, W, 8);
      g.fillStyle = mixC(st.l, '#ffffff', 0.45); g.fillRect(0, top - 10, W, 3);
      g.fillStyle = mixC(st.a, '#ffffff', 0.16); g.fillRect(0, top + 2, W, H - top - 2);
      g.strokeStyle = mixC(st.l, '#000000', 0.06); g.globalAlpha = 0.4; g.lineWidth = 3;
      for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * W / 8, top + 3); g.lineTo(i * W / 8, H); g.stroke(); }
      g.globalAlpha = 0.55; g.lineWidth = 5; g.strokeStyle = mixC(st.a, '#000000', 0.14);
      g.strokeRect(3, top + 4, W - 6, H - top - 8);
      g.globalAlpha = 1;
      return;
    }
    if (k === 'damask') {
      g.strokeStyle = st.a; g.globalAlpha = 0.75; g.lineWidth = 2.2;
      const n = 4;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const cx = c * W / n + (r % 2) * (W / n / 2), cy = r * H / n + H / (n * 2);
        g.save(); g.translate(cx, cy); g.rotate(Math.PI / 4);
        g.strokeRect(-W / 16, -W / 16, W / 8, W / 8);
        g.restore();
        g.fillStyle = st.l; g.globalAlpha = 0.85;
        g.beginPath(); g.arc(cx, cy, 3.2, 0, 6.3); g.fill();
        g.strokeStyle = st.a; g.globalAlpha = 0.75;
      }
      g.globalAlpha = 0.3; g.lineWidth = 1.2;
      for (let i = 0; i < n * 2; i++) {
        g.beginPath(); g.moveTo(i * W / (n * 2), 0); g.lineTo(i * W / (n * 2) + W, H); g.stroke();
      }
      g.globalAlpha = 1;
      return;
    }
    if (k === 'dots') {
      const n = 6;
      g.fillStyle = st.a; g.globalAlpha = 0.6;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const x = (c + (r % 2) * 0.5) * W / n + W / (n * 2), y = r * H / n + H / (n * 2);
        g.beginPath(); g.arc(x, y, W / (n * 4.4), 0, 6.3); g.fill();
        g.fillRect(x - W / (n * 3), y + H / (n * 2.6), W / (n * 1.5), 2);
      }
      g.globalAlpha = 1;
      return;
    }
    if (k === 'floral') {
      const n = 4;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const x = (c + (r % 2) * 0.5) * W / n + W / (n * 2), y = r * H / n + H / (n * 2);
        g.fillStyle = mixC(st.a, '#ffffff', 0.12); g.globalAlpha = 0.62;
        for (let p = 0; p < 4; p++) {
          const ang = p * Math.PI / 2 + Math.PI / 4;
          g.beginPath(); g.ellipse(x + Math.cos(ang) * 9, y + Math.sin(ang) * 9, 7, 4.4, ang, 0, 6.3); g.fill();
        }
        g.fillStyle = st.l; g.globalAlpha = 0.9;
        g.beginPath(); g.arc(x, y, 3.2, 0, 6.3); g.fill();
        g.globalAlpha = 1;
      }
      g.strokeStyle = mixC(st.b, st.a, 0.5); g.globalAlpha = 0.3; g.lineWidth = 2;
      for (let i = 0; i < n; i++) {
        g.beginPath(); g.moveTo(i * W / n, 0); g.lineTo(i * W / n, H); g.stroke();
      }
      g.globalAlpha = 1;
      return;
    }
    if (k === 'lattice') {
      g.strokeStyle = st.l; g.globalAlpha = 0.55; g.lineWidth = 4;
      for (let i = 0; i <= 4; i++) {
        g.beginPath(); g.moveTo(i * W / 4, 0); g.lineTo(i * W / 4, H); g.stroke();
        g.beginPath(); g.moveTo(0, i * H / 4); g.lineTo(W, i * H / 4); g.stroke();
      }
      g.strokeStyle = mixC(st.b, '#ffffff', 0.55); g.globalAlpha = 0.45; g.lineWidth = 6;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        g.strokeRect(i * W / 4 + 3, j * H / 4 + 3, W / 4 - 6, H / 4 - 6);
      }
      g.globalAlpha = 1;
      return;
    }
    if (k === 'stars') {
      g.fillStyle = st.l; g.globalAlpha = 0.1;
      g.beginPath(); g.ellipse(W * 0.3, H * 0.32, W * 0.5, H * 0.22, 0.5, 0, 6.3); g.fill();
      g.beginPath(); g.ellipse(W * 0.78, H * 0.72, W * 0.4, H * 0.18, -0.4, 0, 6.3); g.fill();
      g.globalAlpha = 1;
      for (let i = 0; i < 150; i++) {
        const x = rnd() * W, y = rnd() * H, r = 0.7 + rnd() * 1.9;
        g.fillStyle = rnd() > 0.35 ? st.a : mixC(st.a, st.l, 0.6);
        g.globalAlpha = 0.35 + 0.65 * rnd();
        g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill();
      }
      g.globalAlpha = 0.85;
      for (let i = 0; i < 7; i++) {
        const x = rnd() * W, y = rnd() * H, s = 3 + rnd() * 4;
        g.strokeStyle = st.a; g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(x - s, y); g.lineTo(x + s, y); g.moveTo(x, y - s); g.lineTo(x, y + s); g.stroke();
      }
      g.globalAlpha = 1;
      return;
    }
    if (k === 'panel') {
      g.fillStyle = mixC(st.a, '#ffffff', 0.18); g.fillRect(0, 0, W, H);
      g.strokeStyle = mixC(st.l, '#000000', 0.05); g.globalAlpha = 0.4; g.lineWidth = 3;
      for (let i = 0; i <= 12; i++) { g.beginPath(); g.moveTo(i * W / 12, 0); g.lineTo(i * W / 12, H); g.stroke(); }
      g.globalAlpha = 0.7; g.lineWidth = 5; g.strokeStyle = mixC(st.a, '#000000', 0.12);
      g.strokeRect(3, 3, W - 6, H - 6);
      g.fillStyle = st.l; g.globalAlpha = 0.85; g.fillRect(0, 0, W, 6);
      g.globalAlpha = 1;
      return;
    }
  }

  /* 건물·층별 바닥 무늬 */
  const INT_FLOOR = {
    shopWood: { k: 'planks', b: '#C99A62', l: '#8E6539', a: '#E7C592', tile: 1.9 },
    museumMarble: { k: 'marble', b: '#EAF0F6', l: '#B9C6D4', a: '#FFFFFF', tile: 2.6 },
    boutiqueTile: { k: 'checker', b: '#F8E2EE', l: '#E7B7D0', a: '#EFC6DC', tile: 1.5 },
    infoTerrazzo: { k: 'terrazzo', b: '#EFF3EC', l: '#9FB3AE', a: '#C9B79E', tile: 1.8 },
    homeOak: { k: 'planks', b: '#C99A66', l: '#8E6539', a: '#E8C89A', tile: 1.9 },
    homeSkyWood: { k: 'planks', b: '#E6CFAC', l: '#B99B74', a: '#F9EFDC', tile: 1.7, seed: 31 },
    homeAttic: { k: 'planksD', b: '#A87C50', l: '#6E4E2E', a: '#C99E6E', tile: 1.5, seed: 57 },
    homeStone: { k: 'stone', b: '#8E8E9A', l: '#585866', a: '#A8A8B6', tile: 1.8, seed: 13 }
  };
  /* 건물·층별 벽지 무늬 */
  const INT_WALL = {
    shopCream: { k: 'wainscot', b: '#F8E6BE', l: '#B07C48', a: '#E7CB94', seed: 3 },
    museumNavy: { k: 'damask', b: '#22304E', l: '#E4CE8C', a: '#C8A24A', seed: 5 },
    boutiqueRose: { k: 'stripe', b: '#FFF1F8', l: '#E58AB6', a: '#F7C6DD', seed: 9 },
    infoMint: { k: 'stripe', b: '#F2FCF7', l: '#7FC8B4', a: '#CBEEDF', seed: 11 },
    homeCream: { k: 'wainscot', b: '#FFF3E0', l: '#C08A52', a: '#F0D9B2', seed: 15 },
    homeSky: { k: 'stripe', b: '#EFF8FF', l: '#8FBEDC', a: '#D2EAF9', seed: 21 },
    homeStar: { k: 'stars', b: '#2B3452', l: '#8FA8D8', a: '#FFF0B8', seed: 27 },
    homeStoneW: { k: 'brick', b: '#9A9AA6', l: '#666672', a: '#B2B2BE', seed: 33 }
  };
  /* 주민 집 — 그 포켓몬 타입의 색으로, 집마다 조금씩 다른 무늬 */
  const VHOME_PAL = {
    '불꽃': [['#F6DCC8', '#E8A070', '#C07A46'], ['#FFF0E0', '#F3C79C', '#C4824E']],
    '물': [['#DCEEF8', '#8FC4E4', '#5A93B8'], ['#F0F9FF', '#BFE0F4', '#79AECE']],
    '풀': [['#E4F2D4', '#A8D88A', '#6AA45A'], ['#F6FDEC', '#CCE8B4', '#7FB46A']],
    '벌레': [['#EAF2D0', '#C4D888', '#8AA35A'], ['#F8FDEA', '#DCE8AE', '#95AC68']],
    '전기': [['#F8F0C0', '#F2DC7A', '#C8AC40'], ['#FFFCE6', '#FCEFA8', '#CBB654']],
    '요정': [['#FCE6F0', '#F2B8D4', '#D08AAE'], ['#FFF5FA', '#F8D0E4', '#DE9CBC']],
    '에스퍼': [['#F0E4F4', '#D0B0E8', '#9C7CC0'], ['#FBF4FF', '#E4D0F4', '#A98CCB']],
    '독': [['#ECE4F2', '#C0A8E0', '#8A70B0'], ['#F8F2FF', '#DCCCF4', '#9E86C4']],
    '고스트': [['#E0DCE8', '#A8A0C0', '#6E668C'], ['#F2F0F8', '#CDC6E0', '#7C7498']],
    '얼음': [['#E2F2FA', '#A8D8F0', '#6AA8C8'], ['#F6FDFF', '#D0ECFA', '#84B8D2']],
    '바위': [['#E8DCC8', '#C4AC84', '#8E7654'], ['#F8F2E6', '#DECAA8', '#9C8464']],
    '땅': [['#E8DCC8', '#CBB088', '#96785A'], ['#F8F2E6', '#E0CCA6', '#9E8460']],
    '격투': [['#F0E0D8', '#D8A88E', '#A87456'], ['#FFF4EE', '#ECC8B6', '#B08060']],
    '비행': [['#E4F0FA', '#B0D4EC', '#6F9EC0'], ['#F6FCFF', '#D4E8F8', '#84ACCA']],
    '드래곤': [['#DCDCF0', '#A8A8DC', '#6E6EB0'], ['#F2F2FF', '#CFCFF0', '#8484C0']],
    '강철': [['#E4E8EE', '#B8C4D0', '#7C8896'], ['#F6F8FA', '#D2DAE4', '#8C98A6']],
    '악': [['#E0DCE4', '#AEA6BC', '#6E6678'], ['#F6F4F8', '#D2CCDA', '#7C7488']],
    '노말': [['#EFE2C8', '#D8C09A', '#A08462'], ['#FFF6E6', '#E8D6B4', '#A88A66']]
  };
  const VHOME_FK = ['tile', 'planks', 'checker', 'carpet'];
  const VHOME_WK = ['wainscot', 'stripe', 'damask', 'dots', 'floral', 'lattice'];
  function vhomeStyle(id) {
    const tp = villagerTypeOf(id);
    const pal = VHOME_PAL[tp] || VHOME_PAL['노말'];
    const seed = hashStr(id || 'v');
    const dh = ((seed % 7) - 3) * 6;                     // 집마다 색조를 살짝 돌려 같은 타입이라도 다르게
    const dl = (((seed >>> 4) % 3) - 1) * 0.06;
    const f = pal[0], w = pal[1];
    const fk = VHOME_FK[seed % VHOME_FK.length], wk = VHOME_WK[(seed >>> 3) % VHOME_WK.length];
    const fAdj = function (c) { return hueC(shadeC(c, dl), dh); };
    const wAdj = function (c) { return hueC(shadeC(c, dl * 0.6), dh); };
    return {
      ft: { k: fk, b: fAdj(shadeC(mixC(f[0], f[1], 0.42), -0.05)), l: fAdj(f[2]), a: fAdj(f[1]), tile: fk === 'carpet' ? 2.2 : 1.7, seed: seed % 89 },
      wt: { k: wk, b: wAdj(mixC(w[0], w[1], 0.34)), l: wAdj(w[2]), a: wAdj(w[1]), seed: (seed >>> 2) % 83 }
    };
  }

  function intStyle(tab, v) {
    if (!v) return null;
    if (typeof v === 'string') return tab[v] || null;
    return v;
  }
  function intTexFor(st, rx, ry) {
    const key = [st.k, st.b, st.l, st.a, st.seed || 0, rx.toFixed(2), ry.toFixed(2)].join('|');
    if (INT_TEX[key]) return INT_TEX[key];
    const tall = st.k === 'wainscot' || st.k === 'stars' || st.k === 'brick' || st.k === 'damask' || st.k === 'floral';
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = tall ? 384 : 256;
    paintSurface(cv.getContext('2d'), cv.width, cv.height, st);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 4;
    INT_TEX[key] = t;
    return t;
  }
  function intMatFor(st, rx, ry) {
    const t = intTexFor(st, rx, ry);
    if (INT_MAT[t.uuid]) return INT_MAT[t.uuid];
    const m = new THREE.MeshToonMaterial({ map: t, gradientMap: intGradMap() });
    INT_MAT[t.uuid] = m;
    return m;
  }

  /* ══════════ 실내 가구 충돌 — 바닥에 놓인 단단한 것만 막는다 ══════════ */
  /* [가로 반폭, 세로 반폭]. 러그·카펫·벽걸이 액자·게시판·천장등은 통과(아래 FURN_FLAT) */
  const FURN_SOLID = {
    bed: [0.96, 0.56], table: [0.77, 0.52], chair: [0.33, 0.33], shelf: [0.82, 0.27],
    counter: [2.11, 0.42], pedestal: [0.52, 0.52], bench: [0.92, 0.30], plant: [0.26, 0.26],
    lamp: [0.22, 0.22], rack: [0.92, 0.28], tv: [0.72, 0.28], sofa: [1.19, 0.48],
    fireplace: [1.03, 0.38], flowerbed: [0.77, 0.37], bookshelf: [0.92, 0.24],
    shopcounter: [2.33, 0.46], goodshelf: [0.97, 0.23], crate: [0.47, 0.47],
    signstand: [0.47, 0.30], mannequin: [0.50, 0.50], sewingtable: [0.92, 0.50],
    fullmirror: [0.48, 0.21], fabricroll: [0.48, 0.21], infocounter: [2.82, 0.48],
    terminal: [0.57, 0.37], bench2: [0.97, 0.32], plantbig: [0.52, 0.52],
    displaycase: [0.77, 0.47], fossilpedestal: [0.56, 0.56], aquarium: [1.02, 0.42],
    stanchion: [0.28, 0.28]
  };
  const FURN_FLAT = { rug: 1, redcarpet: 1, fabricrug: 1, ceilight: 1, artframe: 1, board: 1, bulletinboard: 1, mirror: 1 };
  function intAddCollider(type, x, z, hw, hd) {
    if (!INT.colliders) return null;
    const b = (hw != null) ? [hw, hd] : FURN_SOLID[type];
    if (!b) return null;                       // 러그·카펫·벽장식 등은 통과
    const c = { type: type, x: x, z: z, hw: b[0], hd: b[1], x0: x - b[0], x1: x + b[0], z0: z - b[1], z1: z + b[1] };
    INT.colliders.push(c);
    return c;
  }
  function intHit(x, z, r) {
    const C = INT.colliders;
    if (!C || !C.length) return null;
    const R = r == null ? PLAYER_R : r;
    for (let i = 0; i < C.length; i++) {
      const c = C[i];
      if (x > c.x0 - R && x < c.x1 + R && z > c.z0 - R && z < c.z1 + R) return c;
    }
    return null;
  }

  /* ══════════ 통행 점검 — 문·계단·NPC 자리까지 막히지 않는지 확인하고, 막히면 그 가구를 뺀다 ══════════ */
  const INT_CELL = 0.2;
  function intRoomBox() {
    return { x0: -ROOM.w / 2 + 0.45, x1: ROOM.w / 2 - 0.45, z0: -ROOM.d / 2 + 0.45, z1: ROOM.d / 2 - 0.3 };
  }
  function intFree(x, z) { return inRoom(x, z) && !intHit(x, z); }
  function intSeenMap() {
    const b = intRoomBox();
    const nx = Math.floor((b.x1 - b.x0) / INT_CELL) + 1, nz = Math.floor((b.z1 - b.z0) / INT_CELL) + 1;
    const cx = function (i) { return b.x0 + i * INT_CELL; }, cz = function (j) { return b.z0 + j * INT_CELL; };
    const seen = new Uint8Array(nx * nz);
    let si = Math.round((0 - b.x0) / INT_CELL), sj = Math.round((2.6 - b.z0) / INT_CELL);
    if (!intFree(cx(si), cz(sj))) {
      let best = null;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        if (!intFree(cx(i), cz(j))) continue;
        const d = Math.abs(cz(j) - 2.6) + Math.abs(cx(i));
        if (!best || d < best.d) best = { i: i, j: j, d: d };
      }
      if (!best) return { nx: nx, nz: nz, seen: seen, cx: cx, cz: cz, count: 0, empty: true };
      si = best.i; sj = best.j;
    }
    const q = [];
    const push = function (i, j) {
      if (i < 0 || j < 0 || i >= nx || j >= nz) return;
      const id = j * nx + i;
      if (seen[id]) return;
      if (!intFree(cx(i), cz(j))) return;
      seen[id] = 1; q.push(id);
    };
    push(si, sj);
    for (let h = 0; h < q.length; h++) {
      const id = q[h], i = id % nx, j = (id - i) / nx;
      push(i - 1, j); push(i + 1, j); push(i, j - 1); push(i, j + 1);
    }
    return { nx: nx, nz: nz, seen: seen, cx: cx, cz: cz, count: q.length, empty: false };
  }
  function intSeenNear(M, x, z, d) {
    let best = null, bd = 1e9;
    for (let j = 0; j < M.nz; j++) for (let i = 0; i < M.nx; i++) {
      if (!M.seen[j * M.nx + i]) continue;
      const dd = Math.hypot(M.cx(i) - x, M.cz(j) - z);
      if (dd < bd) { bd = dd; best = { x: M.cx(i), z: M.cz(j), d: dd }; }
    }
    if (!best) return null;
    if (bd > d) best.tooFar = true;
    return best;
  }
  function intBlockerBetween(a, b) {
    const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.07));
    for (let i = 1; i <= n; i++) {
      const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n;
      const c = intHit(x, z, 0.02);
      if (c) return c;
    }
    return null;
  }
  function intClearance() {
    const npcs = INT.npcs.slice();
    const removed = [];
    let bad = [];
    for (let pass = 0; pass < 30; pass++) {
      const M = intSeenMap();
      bad = [];
      let doorOK = false;
      for (let j = 0; j < M.nz && !doorOK; j++) for (let i = 0; i < M.nx; i++) {
        if (M.seen[j * M.nx + i] && M.cz(j) > 3.05 && Math.abs(M.cx(i)) < 2.0) { doorOK = true; break; }
      }
      if (!doorOK) bad.push({ kind: '문', x: 0, z: 3.4 });
      if (INT.stair && inRoom(INT.stair.x, INT.stair.z)) {
        const s = intSeenNear(M, INT.stair.x, INT.stair.z, 1.55);
        if (!s || s.tooFar) bad.push({ kind: '계단', x: INT.stair.x, z: INT.stair.z });
      }
      npcs.forEach(function (n) {
        if (!inRoom(n.x, n.z)) return;
        const s = intSeenNear(M, n.x, n.z, 1.35);
        if (!s || s.tooFar) bad.push({ kind: 'npc:' + n.name, x: n.x, z: n.z });
      });
      if (!bad.length) break;
      let did = false;
      bad.forEach(function (t) {
        const from = intSeenNear(M, t.x, t.z, 99);
        const c = from ? intBlockerBetween(from, t) : null;
        if (!c) return;
        const i = INT.colliders.indexOf(c);
        if (i >= 0) { INT.colliders.splice(i, 1); removed.push(c.type); did = true; }
      });
      if (!did) break;
    }
    /* 문 앞 통로(들어오는 자리)에 가구가 놓였는지 — 화면 확인용 기록 */
    const doorProps = INT.colliders.filter(function (c) {
      return c.x1 > -1.2 && c.x0 < 1.2 && c.z1 > 2.1 && c.z0 < 4.5;
    }).map(function (c) { return c.type; });
    INT.reach = {
      ok: !bad.length, bad: bad.map(function (b) { return b.kind; }),
      removed: removed, doorProps: doorProps, cells: intSeenMap().count
    };
  }
  /* 테스트·검증용 — 실제 canWalk 로 한 칸씩 걸어 목표까지 간다 */
  function intNavField(tx, tz) {
    const b = intRoomBox();
    const nx = Math.floor((b.x1 - b.x0) / INT_CELL) + 1, nz = Math.floor((b.z1 - b.z0) / INT_CELL) + 1;
    const cx = function (i) { return b.x0 + i * INT_CELL; }, cz = function (j) { return b.z0 + j * INT_CELL; };
    const fld = new Int16Array(nx * nz).fill(-1);
    let ti = clamp(Math.round((tx - b.x0) / INT_CELL), 0, nx - 1), tj = clamp(Math.round((tz - b.z0) / INT_CELL), 0, nz - 1);
    if (!intFree(cx(ti), cz(tj))) {
      let best = null;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        if (!intFree(cx(i), cz(j))) continue;
        const d = Math.hypot(cx(i) - tx, cz(j) - tz);
        if (!best || d < best.d) best = { i: i, j: j, d: d };
      }
      if (!best) return null;
      ti = best.i; tj = best.j;
    }
    const q = [tj * nx + ti];
    fld[tj * nx + ti] = 0;
    for (let h = 0; h < q.length; h++) {
      const id = q[h], i = id % nx, j = (id - i) / nx, d = fld[id];
      const nb = [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]];
      for (let t = 0; t < 4; t++) {
        const a = nb[t][0], c = nb[t][1];
        if (a < 0 || c < 0 || a >= nx || c >= nz) continue;
        const nid = c * nx + a;
        if (fld[nid] >= 0) continue;
        if (!intFree(cx(a), cz(c))) continue;
        fld[nid] = d + 1; q.push(nid);
      }
    }
    return { nx: nx, nz: nz, fld: fld, cx: cx, cz: cz, x0: b.x0, z0: b.z0 };
  }
  function intStepOnce(tx, tz) {
    /* 발밑이 이미 막혀 있으면(장식품을 발밑에 놓은 경우) 목표 쪽으로 곧장 빠져나온다 */
    if (!intFree(P.pos.x, P.pos.z)) {
      const ddx = tx - P.pos.x, ddz = tz - P.pos.z, ddd = Math.hypot(ddx, ddz) || 1;
      const ss = Math.min(0.16, ddd);
      const bx = P.pos.x + ddx / ddd * ss, bz = P.pos.z + ddz / ddd * ss;
      if (canWalk(P.pos.x, P.pos.z, bx, bz)) { P.pos.x = bx; P.pos.z = bz; return true; }
      return false;
    }
    const F = intNavField(tx, tz);
    if (!F) return false;
    const ci = clamp(Math.round((P.pos.x - F.x0) / INT_CELL), 0, F.nx - 1);
    const cj = clamp(Math.round((P.pos.z - F.z0) / INT_CELL), 0, F.nz - 1);
    let best = null;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const i = ci + di, j = cj + dj;
      if (i < 0 || j < 0 || i >= F.nx || j >= F.nz) continue;
      const d = F.fld[j * F.nx + i];
      if (d < 0) continue;
      if (!best || d < best.d) best = { d: d, x: F.cx(i), z: F.cz(j) };
    }
    if (!best) return false;
    const dx = best.x - P.pos.x, dz = best.z - P.pos.z, dd = Math.hypot(dx, dz) || 1;
    const sp = Math.min(0.16, dd);
    const nx2 = P.pos.x + dx / dd * sp, nz2 = P.pos.z + dz / dd * sp;
    if (canWalk(P.pos.x, P.pos.z, nx2, nz2)) { P.pos.x = nx2; P.pos.z = nz2; return true; }
    if (canWalk(P.pos.x, P.pos.z, nx2, P.pos.z)) { P.pos.x = nx2; return true; }
    if (canWalk(P.pos.x, P.pos.z, P.pos.x, nz2)) { P.pos.z = nz2; return true; }
    return false;
  }
  function intWalkTo(x, z, maxSteps) {
    if (!INT.open) return { ok: false, why: '실내 아님' };
    let n = 0, ok = true;
    for (; n < (maxSteps || 1200); n++) {
      if (dist(P.pos.x, P.pos.z, x, z) < 0.3) break;
      if (!intStepOnce(x, z)) { ok = false; break; }
    }
    if (playerObj) playerObj.position.set(P.pos.x, P.y, P.pos.z);
    const d = dist(P.pos.x, P.pos.z, x, z);
    return { ok: ok && d < 0.45, x: +P.pos.x.toFixed(2), z: +P.pos.z.toFixed(2), d: +d.toFixed(2), steps: n };
  }

  /* ══════════ 26차 · 박물관 전시 — 기증한 생물을 전시대에 놓는다 ══════════ */
  var MUSEUM_SHOWN = 0;
  function buildMuseumDisplays() {
    if (!INT.root || !window.THREE) return;
    const items = (PS.museumItems || []).slice(-12);
    MUSEUM_SHOWN = items.length;
    const spots = [
      { x: -3.6, z: -2.9, y: 1.18 }, { x: 0, z: -3.5, y: 1.18 }, { x: 3.6, z: -2.9, y: 1.18 },
      { x: -4.8, z: 1.9, y: 1.05 }, { x: 4.8, z: 1.9, y: 1.05 },
      { x: -4.7, z: -0.5, y: 1.10 }, { x: 4.7, z: -0.5, y: 1.10 },
      { x: -2.0, z: -4.2, y: 1.75 }, { x: 2.0, z: -4.2, y: 1.75 },
      { x: -2.9, z: 2.7, y: 0.95 }, { x: 2.9, z: 2.7, y: 0.95 }, { x: 0, z: 1.4, y: 1.05 }
    ];
    items.forEach(function (it, i) {
      const sp = spots[i % spots.length];
      /* 유리 전시함 안의 받침 + 생물 그림(스프라이트) */
      const g = new THREE.Group();
      const podium = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 0.16, 12), E3D.toon(0xF2EFE8));
      podium.position.y = sp.y - 0.12; g.add(podium);
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const cx2 = cv.getContext('2d');
      cx2.font = '86px serif'; cx2.textAlign = 'center'; cx2.textBaseline = 'middle';
      cx2.fillText(it.icon || '🪶', 64, 70);
      const tx = new THREE.CanvasTexture(cv);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false }));
      spr.scale.set(0.72, 0.72, 1); spr.position.y = sp.y + 0.18; g.add(spr);
      /* 이름 팻말 */
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.16), new THREE.MeshBasicMaterial({ map: signTexture(String(it.name || '').slice(0, 8), '#FFFDF6', '#4A3A22'), transparent: true }));
      plate.position.set(0, sp.y - 0.02, 0.30); g.add(plate);
      g.position.set(sp.x, 0, sp.z);
      INT.root.add(g);
    });
  }

  function buildInteriorRoom(spec, id) {
    const root = INT.root;
    const fs = (spec.floors && spec.floors[INT.floor]) ? Object.assign({}, spec, spec.floors[INT.floor]) : spec;
    INT.stair = null;
    INT.colliders = [];
    INT.styleSig = (typeof fs.ft === 'string' ? fs.ft : (fs.ft && fs.ft.k) || '-') + '|' +
      (typeof fs.wt === 'string' ? fs.wt : (fs.wt && fs.wt.k) || '-') + '|' + (fs.floor || 0) + '|' + (fs.wall || 0) + '|' + (fs.light || 0);
    // 방 밖이 비어 보이지 않게 넓은 바닥을 깐다
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), E3D.toon(0xE8E2D4));
    outer.rotation.x = -Math.PI / 2; outer.position.y = -0.22; outer.receiveShadow = true; root.add(outer);
    /* 바닥 — 건물·층마다 다른 무늬(나무 판자·대리석·테라조·타일·돌…) */
    const ftab = intStyle(INT_FLOOR, fs.ft);
    let floor;
    if (ftab) {
      const tile = ftab.tile || 1.8;
      const fside = E3D.toon(fs.floor);
      const fmat = intMatFor(ftab, Math.max(1, ROOM.w / tile), Math.max(1, ROOM.d / tile));
      floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w, 0.3, ROOM.d), [fside, fside, fmat, fside, fside, fside]);
    } else {
      floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM.w, 0.3, ROOM.d), E3D.toon(fs.floor));
    }
    floor.position.y = -0.15; floor.receiveShadow = true; root.add(floor);
    const wmat = E3D.toon(fs.wall || spec.wall);
    function wall(w, h, d, x, y, z) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wmat);
      m.position.set(x, y, z); root.add(m); return m;
    }
    wall(ROOM.w, 3, 0.2, 0, 1.5, -ROOM.d / 2);
    wall(0.2, 3, ROOM.d, -ROOM.w / 2, 1.5, 0);
    wall(0.2, 3, ROOM.d, ROOM.w / 2, 1.5, 0);
    wall(ROOM.w / 2 - 0.7, 0.9, 0.2, -ROOM.w / 4 - 0.35, 0.45, ROOM.d / 2);
    wall(ROOM.w / 2 - 0.7, 0.9, 0.2, ROOM.w / 4 + 0.35, 0.45, ROOM.d / 2);
    /* 벽지 — 벽 안쪽 면에 무늬를 입힌다(줄무늬·판넬·다마스크·별…) */
    const wtab = intStyle(INT_WALL, fs.wt);
    if (wtab) {
      const wtLow = Object.assign({}, wtab, { k: 'panel' });
      const paper = function (w, h, x, y, z, ry, st) {
        const rx = Math.max(1, Math.round((w / 2.6) * 2) / 2);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), intMatFor(st, rx, 1));
        m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; root.add(m);
      };
      const pz = (ROOM.d / 2 - 0.106), px = (ROOM.w / 2 - 0.106);
      paper(ROOM.d - 0.24, 3, -px, 1.5, 0, Math.PI / 2, wtab);
      paper(ROOM.d - 0.24, 3, px, 1.5, 0, -Math.PI / 2, wtab);
      paper(ROOM.w - 0.24, 3, 0, 1.5, -pz, 0, wtab);
      paper(ROOM.w / 2 - 0.72, 0.88, -ROOM.w / 4 - 0.35, 0.44, pz, Math.PI, wtLow);
      paper(ROOM.w / 2 - 0.72, 0.88, ROOM.w / 4 + 0.35, 0.44, pz, Math.PI, wtLow);
    }
    const doorTop = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.10, 0.34), E3D.toon(0x8A6A4A));
    doorTop.position.set(0, 1.24, ROOM.d / 2); root.add(doorTop);
    const exit = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 2.2), new THREE.MeshBasicMaterial({ color: 0x9FD8FF, transparent: true, opacity: 0.35 }));
    exit.position.set(0, 1.1, ROOM.d / 2 - 0.12); exit.rotation.y = Math.PI; root.add(exit);
    const lamp = new THREE.PointLight(fs.light || spec.light || 0xfff2d0, 1.05, 26);
    lamp.position.set(0, 2.7, 0.5); root.add(lamp);
    root.add(new THREE.AmbientLight(0xffffff, 0.55));
    (fs.props || []).forEach(function (p) {
      const a = String(p).split(':');
      addFurniture(root, a[0], +a[1] || 0, +a[2] || 0, id);
    });
    /* 계단 — 31차: 넓고 완만하게(폭 2.3 · 9칸 · 층고 1.8m) 만들어 실제로 걸어 올라간다.
       계단 위에서는 발높이가 계단을 따라 올라가고, 꼭대기에 닿으면 다음 층으로 넘어간다. */
    if (spec.floors) {
      const SX = -ROOM.w / 2 + 1.55, SZ = -1.2;
      const N = 9, SW = 2.3, TREAD = 0.36, RISE = 0.20, H = N * RISE;
      const sg = new THREE.Group();
      for (let i = 0; i < N; i++) {
        const st = new THREE.Mesh(new THREE.BoxGeometry(SW, RISE, TREAD), E3D.toon(i % 2 ? 0xC8A06A : 0xD2AE78));
        st.position.set(0, RISE * (i + 0.5), i * TREAD); st.receiveShadow = true; st.castShadow = true; sg.add(st);
      }
      [-1, 1].forEach(function (sd) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, N * TREAD + 0.2), E3D.toon(0x8A6A4A));
        rail.position.set(sd * (SW / 2 + 0.05), 0.5 + H * 0.35, (N * TREAD) / 2 - 0.1); rail.rotation.x = -Math.atan2(H, N * TREAD);
        sg.add(rail);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.92, 0.1), E3D.toon(0x8A6A4A));
        post.position.set(sd * (SW / 2 + 0.05), 0.46, N * TREAD); sg.add(post);
      });
      const top2 = new THREE.Mesh(new THREE.BoxGeometry(SW, 0.16, 0.9), E3D.toon(0xB8935E));
      top2.position.set(0, H - 0.08, N * TREAD + 0.45); top2.receiveShadow = true; sg.add(top2);
      sg.position.set(SX, 0, SZ);
      root.add(sg);
      INT.stair = { x: SX, z: SZ + 0.9 };
      INT.stairZone = { x0: SX - SW / 2, x1: SX + SW / 2, z0: SZ, z1: SZ + N * TREAD, h: H };
      INT.stairCd = 0;
      const up = canGoUpFloor(), down = canGoDownFloor();
      const label = up ? '⬆︎' : down ? '⬇︎' : '↕';
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.44), new THREE.MeshBasicMaterial({ map: signTexture(label + ' 계단', '#FFF6E2', '#5A3A1A'), transparent: true }));
      sign.position.set(SX + SW / 2 + 0.5, 1.9, SZ + 0.4); root.add(sign);
    }
    function g2Add(parent, m) { parent.add(m); return m; }
    const placed = (PS.interiors && PS.interiors[id]) || [];
    placed.forEach(function (it) { addDecorMesh(root, it, id); });
    (fs.npcs || spec.npcs || []).forEach(function (n) {
      const o = n.kind === 'human' ? humanNPC(n) : (n.kind === 'emoji' ? emojiNPC(n.emoji) : (n.kind === 'poke' ? pokeNPC(n.id, 1.55) : E3D.monSprite(n.id, 1.5)));
      o.position.set(n.x, n.kind === 'mon' ? 0.02 : 0, n.z);
      if (n.kind === 'human') o.rotation.y = (n.rot != null ? n.rot : 0);   // +Z(들어온 사람 쪽)을 본다
      root.add(o);
      INT.npcs.push({ obj: o, name: n.name, id: n.id || null, kind: n.kind || null, lines: n.lines || [], x: n.x, z: n.z, ch: n._ch || null });
    });
    /* 문·계단·NPC 자리까지 통행이 막히지 않았는지 점검(막힌 가구는 여기서 정리) */
    intClearance();
  }
  function homeFloorList() {
    const out = [];
    if (PS.houseBasement) out.push(-1);
    out.push(1);
    if ((PS.houseFloors || 1) >= 2) out.push(2);
    if ((PS.houseFloors || 1) >= 3) out.push(3);
    return out;
  }
  function canGoUpFloor() { const l = homeFloorList(); return l.indexOf(INT.floor) < l.length - 1; }
  function canGoDownFloor() { const l = homeFloorList(); return l.indexOf(INT.floor) > 0; }
  function changeFloor(dir) {
    if (INT.id !== 'home') return false;
    const l = homeFloorList();
    const i = l.indexOf(INT.floor);
    const next = l[i + dir];
    if (next == null) { toast(dir > 0 ? '더 올라갈 층이 없어요 (증축이 필요해요)' : '더 내려갈 층이 없어요'); return false; }
    const id = INT.id;
    INT.wantFloor = next;
    leaveInterior(true);
    enterInterior(id);
    toast('🏠 ' + ((INT_SPEC.home.floors[next] || {}).name || '재민이의 집'));
    return true;
  }
  function humanNPC(n) {
    const id = n.char || (n.male ? 'staff_m' : 'staff_f');
    const cfg = (window.CHARS && window.CHARS.byId(id)) ? window.CHARS.look(id) : {};
    const c = E3D.buildCharacter(cfg);
    n._ch = c;
    return c.group;
  }
  /* ══════════ 직원 포켓몬 그림(나옹·두르보 등) ══════════ */
  /* art/ 에 일러스트가 없어 이모지로 보이던 직원은 게임 그림체에 맞춰 직접 그린다.
     ARTIMG 에 일러스트가 있는 종(님피아·모으령)은 그 일러스트를 그대로 쓴다. */
  const NPC_ART_SVG = {
    meowth:
      '<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">' +
      '<ellipse cx="60" cy="112" rx="25" ry="5" fill="#000" opacity=".08"/>' +
      '<path d="M90 98 q16 -6 12 -20 q-3 -10 -13 -7 q-7 2 -4 9" fill="none" stroke="#E8D0A0" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M33 41 L27 13 L50 30 Z" fill="#E8D0A0"/><path d="M27 13 L32 26 L42 30 Z" fill="#3B2E2A"/>' +
      '<path d="M87 41 L93 13 L70 30 Z" fill="#E8D0A0"/><path d="M93 13 L88 26 L78 30 Z" fill="#3B2E2A"/>' +
      '<ellipse cx="60" cy="78" rx="26" ry="27" fill="#E8D0A0"/>' +
      '<ellipse cx="60" cy="84" rx="16" ry="15" fill="#F7EBD2"/>' +
      '<ellipse cx="44" cy="105" rx="11" ry="6" fill="#E3C892"/><ellipse cx="76" cy="105" rx="11" ry="6" fill="#E3C892"/>' +
      '<circle cx="60" cy="47" r="24" fill="#F0DCB0"/>' +
      '<ellipse cx="60" cy="28" rx="7.4" ry="5.6" fill="#F2C43C" stroke="#BE942B" stroke-width="1.4"/>' +
      '<path d="M57 27 q3 -2 6 0" stroke="#BE942B" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="50" cy="49" rx="4.6" ry="6" fill="#2B2B33"/><ellipse cx="70" cy="49" rx="4.6" ry="6" fill="#2B2B33"/>' +
      '<circle cx="48.6" cy="46.6" r="1.8" fill="#fff"/><circle cx="68.6" cy="46.6" r="1.8" fill="#fff"/>' +
      '<path d="M57 57 q3 3 6 0" stroke="#8A6242" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<path d="M30 49 h13 M30 55 h13 M77 49 h13 M77 55 h13" stroke="#3B2E2A" stroke-width="1.5" stroke-linecap="round" opacity=".85"/>' +
      '</svg>',
    sewaddle:
      '<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">' +
      '<ellipse cx="60" cy="112" rx="25" ry="5" fill="#000" opacity=".08"/>' +
      '<path d="M52 30 q-3 -13 5 -18" stroke="#F2A03C" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M68 30 q3 -13 -5 -18" stroke="#F2A03C" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M60 14 C84 14 98 31 96 47 C94 61 82 67 70 63 L60 55 L50 63 C38 67 26 61 24 47 C22 31 36 14 60 14 Z" fill="#6FBF4A"/>' +
      '<path d="M60 17 L60 55" stroke="#4E9A34" stroke-width="2" opacity=".55"/>' +
      '<path d="M89 36 l7 -4 l-2 6 l7 1 l-9 4 z" fill="#F6FAE8" opacity=".95"/>' +
      '<circle cx="60" cy="54" r="16.5" fill="#F2C05A"/>' +
      '<ellipse cx="53" cy="54" rx="4.2" ry="5.6" fill="#2B2B33"/><ellipse cx="67" cy="54" rx="4.2" ry="5.6" fill="#2B2B33"/>' +
      '<circle cx="51.6" cy="51.6" r="1.6" fill="#fff"/><circle cx="65.6" cy="51.6" r="1.6" fill="#fff"/>' +
      '<path d="M57 63 q3 2.4 6 0" stroke="#B8822E" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="60" cy="85" rx="22" ry="23" fill="#E8D07A"/>' +
      '<path d="M40 76 q20 6 40 0" stroke="#C8A84A" stroke-width="2" fill="none" opacity=".65"/>' +
      '<path d="M41 90 q19 6 38 0" stroke="#C8A84A" stroke-width="2" fill="none" opacity=".65"/>' +
      '<path d="M44 101 q16 5 32 0" stroke="#C8A84A" stroke-width="2" fill="none" opacity=".65"/>' +
      '<ellipse cx="43" cy="106" rx="9" ry="5.4" fill="#F2A03C"/><ellipse cx="77" cy="106" rx="9" ry="5.4" fill="#F2A03C"/>' +
      '</svg>'
  };
  function npcArtURL(id) {
    if (window.ARTIMG && window.ARTIMG[id]) return window.ARTIMG[id];
    let svg = NPC_ART_SVG[id];
    if (!svg && ART && ART.art) {
      const a = ART.art(id);
      if (a) {
        if (a.indexOf('<svg') === 0) svg = a;
        else { const m = /src="([^"]+)"/.exec(a); if (m) return m[1]; }
      }
    }
    if (!svg) return null;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  /* 포켓몬 직원 — 일러스트를 256px 캔버스에 담아 또렷한 빌보드로 세운다 */
  function pokeNPC(id, size) {
    const g = new THREE.Group();
    const h = size || 1.55;
    const mat = new THREE.SpriteMaterial({ transparent: true, alphaTest: 0.04, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(h, h, 1); sp.center.set(0.5, 0.02);
    g.add(sp);
    const url = npcArtURL(id);
    if (url) {
      const img = new Image();
      img.onload = function () {
        const cv = document.createElement('canvas');
        cv.width = 256; cv.height = 256;
        const cg = cv.getContext('2d');
        cg.imageSmoothingEnabled = true; cg.imageSmoothingQuality = 'high';
        const s = Math.min(256 / img.width, 256 / img.height);
        cg.drawImage(img, (256 - img.width * s) / 2, (256 - img.height * s) / 2, img.width * s, img.height * s);
        const tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
        mat.map = tex; mat.needsUpdate = true;
      };
      img.src = url;
    }
    const sh = new THREE.Mesh(new THREE.CircleGeometry(h * 0.24, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.16, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; g.add(sh);
    g.userData.sprite = sp;
    return g;
  }

  function emojiNPC(emoji) {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
    const g = cv.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,0.88)';
    g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill();
    g.font = '72px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(emoji, 64, 70);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.scale.set(1.5, 1.5, 1); sp.center.set(0.5, 0.05);
    return sp;
  }
  function addFurniture(root, type, x, z, id) {
    const add = function (m, y) { m.position.y = y; m.position.x = x; m.position.z = z; root.add(m); return m; };
    intAddCollider(type, x, z);      // 단단한 가구는 충돌 상자 등록(러그·카펫·벽장식은 등록 안 됨)
    if (type === 'rug') {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.04, 26), E3D.toon(0xF2C8A8));
      add(r, 0.02); return;
    }
    if (type === 'bed') {
      add(E3D.box(1.9, 0.28, 1.1, 0x8A6A4A), 0.14);
      add(E3D.box(1.7, 0.22, 0.95, 0xF4F0FF), 0.36);
      add(E3D.box(0.7, 0.14, 0.7, 0xFFFFFF), 0.5);
      return;
    }
    if (type === 'table') {
      add(E3D.box(1.5, 0.1, 1.0, 0xC8A06A), 0.75);
      [[-0.6, -0.35], [0.6, -0.35], [-0.6, 0.35], [0.6, 0.35]].forEach(function (o) {
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), E3D.toon(0x8A6A4A));
        l.position.set(x + o[0], 0.35, z + o[1]); root.add(l);
      });
      return;
    }
    if (type === 'chair') {
      add(E3D.box(0.6, 0.08, 0.6, 0xC8A06A), 0.45);
      add(E3D.box(0.6, 0.55, 0.08, 0xC8A06A), 0.75);
      return;
    }
    if (type === 'shelf') {
      add(E3D.box(1.6, 2.1, 0.5, 0xA8865A), 1.05);
      [0.55, 1.15, 1.75].forEach(function (y) { add(E3D.box(1.4, 0.06, 0.42, 0xF4EAD2), y); });
      return;
    }
    if (type === 'counter') {
      add(E3D.box(4.2, 1.0, 0.8, 0xB48A5A), 0.5);
      add(E3D.box(4.4, 0.08, 0.9, 0xF2E6CC), 1.02);
      add(E3D.box(0.5, 0.22, 0.35, 0x5A6A7A), 1.16);
      return;
    }
    if (type === 'pedestal') {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 1.0, 16), E3D.toon(0xE8EEF6));
      add(p, 0.5);
      const it = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), E3D.toon([0xF2C43C, 0x64C8E8, 0xE88AB8][Math.abs(hashStr(id + x + z)) % 3]));
      add(it, 1.3);
      return;
    }
    if (type === 'bench') {
      add(E3D.box(1.8, 0.12, 0.55, 0xC8A06A), 0.45);
      add(E3D.box(1.8, 0.4, 0.1, 0xC8A06A), 0.68);
      return;
    }
    if (type === 'plant') {
      add(E3D.box(0.4, 0.4, 0.4, 0xB87A50), 0.2);
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.8, 8), E3D.toon(0x4F9A48));
      add(c, 0.85); return;
    }
    if (type === 'lamp') {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.9, 8), E3D.toon(0x8A8A96));
      add(p, 0.95);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshBasicMaterial({ color: 0xFFF2C0 }));
      add(b, 1.95); return;
    }
    if (type === 'rack') {
      add(E3D.box(1.8, 0.06, 0.5, 0x9AA0A8), 1.6);
      [-0.6, -0.2, 0.2, 0.6].forEach(function (o, i) {
        const cc = [0xE4573D, 0x3B8AD4, 0x6BBF6B, 0xF2D44F][i % 4];
        const cl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.9, 0.3), E3D.toon(cc));
        cl.position.set(x + o, 1.1, z); root.add(cl);
      });
      add(E3D.box(0.06, 1.6, 0.06, 0x9AA0A8), 0.8);
      return;
    }
    if (type === 'mirror') {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 20), new THREE.MeshBasicMaterial({ color: 0xD8EEF8 }));
      m.rotation.x = Math.PI / 2; m.position.set(x, 1.5, z - 2.6); root.add(m);
      return;
    }
    if (type === 'board') {
      add(E3D.box(2.4, 1.2, 0.08, 0xEFE0BE), 1.7);
      return;
    }
    if (type === 'tv') {
      add(E3D.box(1.4, 0.2, 0.5, 0x6A5A4A), 0.6);
      add(E3D.box(1.1, 0.7, 0.08, 0x2B2B33), 1.05);
      return;
    }
    if (type.indexOf('rugc_') === 0) {
      const c = parseInt(type.slice(5), 16) || 0xF2C8A8;
      const r = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.04, 28), E3D.toon(c));
      add(r, 0.02);
      const r2 = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.05, 24), E3D.toon(0xFFFFFF));
      r2.material.transparent = true; r2.material.opacity = 0.35;
      add(r2, 0.03);
      return;
    }
    if (type === 'sofa') {
      add(E3D.box(2.3, 0.38, 0.9, 0x8FB8D8), 0.3);
      add(E3D.box(2.3, 0.46, 0.22, 0x7AA8C8), 0.68);
      const l = E3D.box(0.24, 0.52, 0.9, 0x7AA8C8); l.position.set(x - 1.05, 0.42, z); root.add(l);
      const r = E3D.box(0.24, 0.52, 0.9, 0x7AA8C8); r.position.set(x + 1.05, 0.42, z); root.add(r);
      add(E3D.box(0.5, 0.18, 0.5, 0xF6E9D8), 0.52);
      return;
    }
    if (type === 'fireplace') {
      add(E3D.box(2.0, 1.7, 0.7, 0xB8876A), 0.85);
      add(E3D.box(1.1, 0.9, 0.24, 0x3A2A22), 0.5).position.z = z + 0.34;
      add(E3D.box(2.2, 0.14, 0.82, 0xD8C0A8), 1.75);
      add(E3D.box(1.5, 0.1, 0.4, 0x6A5A4A), 0.06);
      const fire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.6, 9), new THREE.MeshBasicMaterial({ color: 0xFF9A3C }));
      fire.position.set(x, 0.34, z + 0.28); root.add(fire);
      const fire2 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 8), new THREE.MeshBasicMaterial({ color: 0xFFD86A }));
      fire2.position.set(x, 0.3, z + 0.3); root.add(fire2);
      const pl = new THREE.PointLight(0xFFA850, 0.55, 7); pl.position.set(x, 0.8, z + 0.5); root.add(pl);
      return;
    }
    if (type === 'flowerbed') {
      add(E3D.box(1.5, 0.42, 0.7, 0xB87A50), 0.21);
      add(E3D.box(1.36, 0.12, 0.56, 0x5A4030), 0.45);
      for (let i = 0; i < 5; i++) {
        const c = [0xE86A8A, 0xF2D44F, 0x9A8AD8, 0xFFFFFF, 0xF29AB8][i];
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 6), E3D.toon(0x4F9A48));
        st.position.set(x - 0.52 + i * 0.26, 0.62, z + (i % 2 ? 0.1 : -0.1)); root.add(st);
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), E3D.toon(c));
        f.position.set(x - 0.52 + i * 0.26, 0.78, z + (i % 2 ? 0.1 : -0.1)); root.add(f);
      }
      return;
    }
    if (type === 'bookshelf') {
      add(E3D.box(1.8, 2.2, 0.44, 0x9A6A3E), 1.1);
      add(E3D.box(1.66, 2.0, 0.3, 0xE8D8B8), 1.1);
      [0.6, 1.1, 1.6].forEach(function (y, row) {
        add(E3D.box(1.7, 0.05, 0.38, 0xC8A05A), y);
        for (let i = 0; i < 5; i++) {
          const c = [0xE4573D, 0x3B8AD4, 0x6BBF6B, 0xE8C84A, 0x8A7AC8, 0xE88AB8][(row * 5 + i) % 6];
          const bk = E3D.box(0.13, 0.34, 0.24, c); bk.position.set(x - 0.58 + i * 0.28, y + 0.2, z); root.add(bk);
        }
      });
      return;
    }
    /* ── 가게·의상실·안내소·박물관 소품 ── */
    const glassMat = function (op) { return new THREE.MeshBasicMaterial({ color: 0xDCEEF8, transparent: true, opacity: op || 0.28, depthWrite: false }); };
    const woodMat = function (c) { return E3D.toon(c || 0xA87A4A); };
    if (type === 'ceilight') {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), E3D.toon(0x6A6A72));
      wire.position.set(x, 2.75, z); root.add(wire);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.32, 16, 1, true), E3D.toon(0xFFF0C8));
      shade.position.set(x, 2.4, z); root.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshBasicMaterial({ color: 0xFFF6D8 }));
      bulb.position.set(x, 2.28, z); root.add(bulb);
      const pl = new THREE.PointLight(0xFFE9B0, 0.5, 11); pl.position.set(x, 2.15, z); root.add(pl);
      return;
    }
    if (type === 'shopcounter') {
      add(E3D.box(4.6, 0.92, 0.86, 0xA87A4A), 0.46);
      add(E3D.box(4.8, 0.10, 0.98, 0xF6EEDC), 0.97);
      add(E3D.box(4.7, 0.08, 0.10, 0xC8934E), 0.16);
      /* 금전등록기 */
      const reg = new THREE.Group();
      const rb = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.42), E3D.toon(0x5E6A7A)); rb.position.y = 1.2; reg.add(rb);
      const rt = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 0.38), E3D.toon(0x8FA0B4)); rt.position.y = 1.41; reg.add(rt);
      const rs = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.02), new THREE.MeshBasicMaterial({ color: 0x9FE8C8 })); rs.position.set(0, 1.29, 0.22); reg.add(rs);
      reg.position.set(x + 1.1, 0, z); root.add(reg);
      /* 저울 · 봉투 · 상품 */
      const sc = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.3), E3D.toon(0xCFD6DE));
      sc.position.set(x - 0.7, 1.05, z); root.add(sc);
      const sc2 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 12), E3D.toon(0xB8C0C8));
      sc2.position.set(x - 0.7, 1.11, z); root.add(sc2);
      [[-1.75, 0xE4573D], [-1.32, 0x3B8AD4], [1.85, 0x6BBF6B], [2.1, 0xE8C84A]].forEach(function (o) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.28), E3D.toon(o[1]));
        b.position.set(x + o[0], 1.14, z); root.add(b);
      });
      return;
    }
    if (type === 'goodshelf') {
      add(E3D.box(1.9, 2.3, 0.42, 0xB98A5A), 1.15);
      add(E3D.box(1.72, 2.0, 0.26, 0xF6E7C8), 1.2);
      [0.55, 1.15, 1.75].forEach(function (y, row) {
        const w = E3D.box(1.86, 0.06, 0.46, 0xC89A62); w.position.set(x, y, z); root.add(w);
        for (let i = 0; i < 4; i++) {
          const col = [0xE4573D, 0x3B8AD4, 0xE8C84A, 0x6BBF6B, 0xE88AB8, 0x8A7AC8][(row * 4 + i) % 6];
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.26), E3D.toon(col));
          b.position.set(x - 0.66 + i * 0.44, y + 0.17, z + 0.16); root.add(b);
        }
      });
      return;
    }
    if (type === 'crate') {
      add(E3D.box(0.86, 0.7, 0.86, 0xB0824C), 0.35);
      add(E3D.box(0.92, 0.07, 0.92, 0xCFA06A), 0.71);
      add(E3D.box(0.88, 0.10, 0.10, 0x8A6236), 0.5);
      add(E3D.box(0.10, 0.10, 0.88, 0x8A6236), 0.5);
      [[-0.20, 0xE4573D], [0.10, 0xF2A03C], [0.26, 0x6BBF6B]].forEach(function (o) {
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), E3D.toon(o[1]));
        f.position.set(x + o[0], 0.83, z + 0.06); root.add(f);
      });
      return;
    }
    if (type === 'signstand') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.5, 8), E3D.toon(0x8A6236));
      pole.position.set(x, 0.75, z); root.add(pole);
      const board = E3D.box(0.9, 0.6, 0.08, 0xFFF6E2); board.position.set(x, 1.55, z); root.add(board);
      const mark = E3D.box(0.6, 0.10, 0.02, 0xE4573D); mark.position.set(x, 1.6, z + 0.05); root.add(mark);
      const mark2 = E3D.box(0.42, 0.08, 0.02, 0xB48A5A); mark2.position.set(x, 1.42, z + 0.05); root.add(mark2);
      return;
    }
    if (type === 'mannequin') {
      const col = [0xE88AB8, 0x8A7AC8, 0x6BBF6B, 0x3B8AD4][Math.abs(hashStr(id + x + z)) % 4];
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 16), woodMat(0x8A6A4A));
      base.position.set(x, 0.04, z); root.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.62, 8), E3D.toon(0x9AA0A8));
      pole.position.set(x, 0.4, z); root.add(pole);
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.92, 18), E3D.toon(col));
      skirt.position.set(x, 1.02, z); root.add(skirt);
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.62, 16), E3D.toon(0xF7E8F0));
      torso.position.set(x, 1.62, z); root.add(torso);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.16, 10), E3D.toon(0xF2D8BE));
      neck.position.set(x, 2.0, z); root.add(neck);
      return;
    }
    if (type === 'sewingtable') {
      add(E3D.box(1.8, 0.10, 0.96, 0xC8A06A), 0.76);
      [[-0.75, -0.36], [0.75, -0.36], [-0.75, 0.36], [0.75, 0.36]].forEach(function (o) {
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.72, 0.09), E3D.toon(0x8A6A4A));
        l.position.set(x + o[0], 0.36, z + o[1]); root.add(l);
      });
      const mb = E3D.box(0.62, 0.24, 0.42, 0x5E6A7A); mb.position.set(x - 0.3, 0.93, z); root.add(mb);
      const ma = E3D.box(0.10, 0.34, 0.14, 0x6E7A8A); ma.position.set(x - 0.52, 1.16, z); root.add(ma);
      const mw = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 10), E3D.toon(0xD8DEE4));
      mw.rotation.z = Math.PI / 2; mw.position.set(x - 0.05, 1.2, z); root.add(mw);
      const cloth = E3D.box(0.5, 0.09, 0.42, 0xE88AB8); cloth.position.set(x + 0.5, 0.85, z); root.add(cloth);
      const cloth2 = E3D.box(0.36, 0.08, 0.34, 0xF2D44F); cloth2.position.set(x + 0.52, 0.94, z + 0.02); root.add(cloth2);
      const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10), E3D.toon(0xE4573D));
      spool.position.set(x + 0.05, 0.87, z - 0.3); root.add(spool);
      return;
    }
    if (type === 'fullmirror') {
      const frame = E3D.box(0.92, 1.96, 0.10, 0xC89A62); frame.position.set(x, 1.05, z); root.add(frame);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.76, 0.04), glassMat(0.55));
      glass.position.set(x, 1.05, z + 0.07); root.add(glass);
      const shine = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.5, 0.02), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.45 }));
      shine.position.set(x - 0.18, 1.05, z + 0.1); root.add(shine);
      const stand = E3D.box(0.6, 0.08, 0.42, 0x8A6A4A); stand.position.set(x, 0.04, z); root.add(stand);
      return;
    }
    if (type === 'fabricroll') {
      const cols = [0xE88AB8, 0x8A7AC8, 0xF2D44F, 0x6BBF6B, 0x3B8AD4];
      for (let i = 0; i < 3; i++) {
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.92, 12), E3D.toon(cols[(Math.abs(hashStr(id + x + z)) + i) % cols.length]));
        r.rotation.z = Math.PI / 2;
        r.position.set(x, 0.17 + i * 0.3, z + (i - 1) * 0.05);
        root.add(r);
      }
      return;
    }
    if (type === 'fabricrug') {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.04, 30), E3D.toon(0xF6D8E8));
      add(r, 0.02);
      const r2 = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.05, 28), E3D.toon(0xE88AB8));
      add(r2, 0.03);
      const r3 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 24), E3D.toon(0xFFF0F6));
      add(r3, 0.04);
      return;
    }
    if (type === 'infocounter') {
      add(E3D.box(5.6, 0.94, 0.92, 0xA88A6A), 0.47);
      add(E3D.box(5.8, 0.10, 1.04, 0xF4ECD8), 0.99);
      add(E3D.box(5.62, 0.34, 0.06, 0x8A6A4A), 0.78);
      add(E3D.box(5.0, 0.14, 0.06, 0xF6EEDC), 0.66);
      /* 안내 팻말 · 종 · 서류함 */
      const plate = E3D.box(0.9, 0.32, 0.06, 0x3B6FD4); plate.position.set(x, 1.2, z - 0.2); root.add(plate);
      const plate2 = E3D.box(0.7, 0.06, 0.02, 0xFFFFFF); plate2.position.set(x, 1.22, z - 0.16); root.add(plate2);
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), E3D.toon(0xE8C84A));
      bell.position.set(x - 1.5, 1.11, z); root.add(bell);
      [[-2.3, 0xE4573D], [1.3, 0x6BBF6B], [2.2, 0x3B8AD4]].forEach(function (o) {
        const s = E3D.box(0.3, 0.08, 0.42, o[1]); s.position.set(x + o[0], 1.06, z); root.add(s);
      });
      return;
    }
    if (type === 'bulletinboard') {
      add(E3D.box(3.1, 1.6, 0.12, 0x9A6A3E), 1.8);
      const cork = E3D.box(2.9, 1.4, 0.06, 0xE4D6B4); cork.position.set(x, 1.8, z + 0.06); root.add(cork);
      /* 섬 지도 */
      const map = E3D.box(1.1, 0.85, 0.02, 0xBFE2F2); map.position.set(x - 0.75, 1.9, z + 0.12); root.add(map);
      const isl = E3D.box(0.5, 0.36, 0.02, 0x7FC98A); isl.position.set(x - 0.75, 1.9, z + 0.1); root.add(isl);
      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), new THREE.MeshBasicMaterial({ color: 0xE4573D }));
      pin.position.set(x - 0.62, 1.92, z + 0.13); root.add(pin);
      /* 쪽지들 */
      [[0.55, 2.05, 0xFFF6D8], [0.95, 1.85, 0xFFE0E8], [0.7, 1.6, 0xE2F2FF], [1.15, 2.1, 0xF2F2C8]].forEach(function (o) {
        const n = E3D.box(0.3, 0.34, 0.02, o[2]); n.position.set(x + o[0], o[1], z + 0.08); root.add(n);
        const t = E3D.box(0.2, 0.03, 0.02, 0x9A8A6A); t.position.set(x + o[0], o[1] + 0.06, z + 0.1); root.add(t);
      });
      return;
    }
    if (type === 'terminal') {
      const desk = E3D.box(1.1, 0.72, 0.7, 0xA88A6A); desk.position.set(x, 0.36, z); root.add(desk);
      const mon = E3D.box(0.8, 0.52, 0.08, 0x3A3A46); mon.position.set(x, 1.06, z - 0.05); root.add(mon);
      const scr = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.4, 0.02), new THREE.MeshBasicMaterial({ color: 0x8FD8E8 }));
      scr.position.set(x, 1.06, z + 0.01); root.add(scr);
      const stand = E3D.box(0.16, 0.14, 0.12, 0x5A5A66); stand.position.set(x, 0.79, z - 0.05); root.add(stand);
      const kb = E3D.box(0.72, 0.05, 0.24, 0xD8DEE4); kb.position.set(x, 0.74, z + 0.22); root.add(kb);
      return;
    }
    if (type === 'bench2') {
      add(E3D.box(1.9, 0.14, 0.6, 0xC89A62), 0.44);
      add(E3D.box(1.7, 0.10, 0.48, 0xF2C8A0), 0.54);
      add(E3D.box(1.9, 0.52, 0.1, 0xC89A62), 0.86);
      add(E3D.box(1.5, 0.32, 0.06, 0xF2C8A0), 0.9);
      [[-0.8, -0.22], [0.8, -0.22], [-0.8, 0.22], [0.8, 0.22]].forEach(function (o) {
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.44, 0.09), E3D.toon(0x8A6A4A));
        l.position.set(x + o[0], 0.22, z + o[1]); root.add(l);
      });
      return;
    }
    if (type === 'plantbig') {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.5, 12), E3D.toon(0xB87A50));
      pot.position.set(x, 0.25, z); root.add(pot);
      [[0, 0.9, 0.46, 0x4F9A48], [-0.24, 0.78, 0.34, 0x5FB058], [0.26, 0.8, 0.32, 0x449040]].forEach(function (o) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(o[2], 0.9, 9), E3D.toon(o[3]));
        c.position.set(x + o[0], o[1], z); root.add(c);
      });
      return;
    }
    if (type === 'displaycase') {
      const base = E3D.box(1.5, 0.86, 0.9, 0x8A6A4A); base.position.set(x, 0.43, z); root.add(base);
      const trim = E3D.box(1.6, 0.08, 1.0, 0xC89A62); trim.position.set(x, 0.88, z); root.add(trim);
      const g = new THREE.Mesh(new THREE.BoxGeometry(1.34, 1.0, 0.78), glassMat(0.24));
      g.position.set(x, 1.42, z); root.add(g);
      const lid = E3D.box(1.44, 0.06, 0.86, 0xC89A62); lid.position.set(x, 1.94, z); root.add(lid);
      /* 안에 든 전시물 */
      const col = [0xF2C43C, 0x64C8E8, 0xE88AB8, 0x8FD8A0][Math.abs(hashStr(id + x + z)) % 4];
      const it = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), E3D.toon(col));
      it.position.set(x, 1.16, z); root.add(it);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.2, 12), E3D.toon(0xE8EEF6));
      stand.position.set(x, 0.98, z); root.add(stand);
      return;
    }
    if (type === 'fossilpedestal') {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 1.0, 18), E3D.toon(0xE8EEF6));
      p.position.set(x, 0.5, z); root.add(p);
      const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.08, 18), E3D.toon(0xCFD8E4));
      p2.position.set(x, 1.02, z); root.add(p2);
      /* 뼈 화석 */
      const bone = new THREE.Group();
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 8), E3D.toon(0xEFE6D2));
      b1.rotation.z = 0.6; b1.position.set(0, 0.1, 0); bone.add(b1);
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.5, 8), E3D.toon(0xE4D9C2));
      b2.rotation.z = -0.5; b2.position.set(0.1, 0.16, 0.03); bone.add(b2);
      const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), E3D.toon(0xF6EEDC));
      b3.position.set(-0.24, 0.24, 0); bone.add(b3);
      bone.position.set(x, 1.06, z); root.add(bone);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.56, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), glassMat(0.22));
      dome.position.set(x, 1.06, z); root.add(dome);
      return;
    }
    if (type === 'aquarium') {
      const tank = E3D.box(2.0, 1.15, 0.8, 0x2A5A7A); tank.position.set(x, 1.25, z); root.add(tank);
      const water = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.92, 0.68), new THREE.MeshBasicMaterial({ color: 0x4FB4D8, transparent: true, opacity: 0.72 }));
      water.position.set(x, 1.26, z + 0.03); root.add(water);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.03, 0.74), glassMat(0.16));
      glass.position.set(x, 1.25, z + 0.02); root.add(glass);
      const frame = E3D.box(2.1, 0.12, 0.9, 0x8A6A4A); frame.position.set(x, 0.62, z); root.add(frame);
      const frame2 = E3D.box(2.1, 0.12, 0.9, 0x8A6A4A); frame2.position.set(x, 1.88, z); root.add(frame2);
      [[-0.6, 1.15, 0xE86A4A], [0.1, 1.05, 0xF2C43C], [0.62, 1.22, 0xE88AB8]].forEach(function (f) {
        const fish = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), E3D.toon(f[2]));
        fish.scale.set(1.5, 1, 1);
        fish.position.set(x + f[0], f[1], z + 0.18); root.add(fish);
      });
      const sand = E3D.box(1.8, 0.1, 0.6, 0xE8D8A8); sand.position.set(x, 0.85, z + 0.03); root.add(sand);
      return;
    }
    if (type === 'artframe') {
      const w = 1.5, h = 1.05;
      const fr = E3D.box(w, h, 0.10, 0xC8A05A); fr.position.set(x, 1.85, z); root.add(fr);
      const cv = E3D.box(w - 0.2, h - 0.2, 0.06, [0x9AD0E8, 0xF2C8A0, 0xC8E8B0][Math.abs(hashStr(id + x + z)) % 3]);
      cv.position.set(x, 1.85, z + 0.05); root.add(cv);
      const mt = E3D.box(w - 0.5, h - 0.55, 0.05, 0x5A8AC8); mt.position.set(x, 1.75, z + 0.07); root.add(mt);
      const sun = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xF2D44F }));
      sun.position.set(x - 0.3, 2.05, z + 0.09); root.add(sun);
      const lt = E3D.box(w + 0.12, 0.06, 0.14, 0xE8E0C8); lt.position.set(x, 1.85 + h / 2 + 0.06, z + 0.02); root.add(lt);
      return;
    }
    if (type === 'stanchion') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.07, 14), E3D.toon(0xC8A02E));
      base.position.set(x, 0.04, z); root.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.95, 10), E3D.toon(0xD8B23C));
      pole.position.set(x, 0.5, z); root.add(pole);
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), E3D.toon(0xF2D44F));
      top.position.set(x, 1.0, z); root.add(top);
      return;
    }
    if (type === 'redcarpet') {
      add(E3D.box(1.9, 0.03, 6.2, 0x9E2238), 0.02);
      add(E3D.box(1.5, 0.04, 6.0, 0xB8304A), 0.03);
      add(E3D.box(0.36, 0.05, 6.1, 0xD8A24A), 0.04);
      return;
    }
  }

  /* ── 실내 꾸미기 ── */
  const DECO_BLOCK = ['camp', 'info', 'boutique', 'shop', 'dock', 'plaza'];
  function canDecorate(id) { return !!(INT_SPEC[id] && INT_SPEC[id].deco) && DECO_BLOCK.indexOf(id) < 0; }
  function addDecorMesh(root, it, id) {
    /* 31차 — 실내 꾸미기도 실제 물건 모양으로(벽걸이는 벽 높이에, 깔개는 바닥에) */
    const g = itemShape(it.name, it.cat || '가구');
    const wall = WALL_RE.test(String(it.name || ''));
    const flat = FLAT_RE.test(String(it.name || ''));
    g.position.set(it.x, wall ? 1.35 : 0, it.z);
    if (wall && it.z != null && it.z < -3.4) g.rotation.y = 0;
    root.add(g);
    if (!flat) intAddCollider('decor:' + it.name, it.x, it.z, 0.34, 0.34);   // 놓은 가구도 통과하지 못하게
  }
  function nearestInteriorThing() {
    let best = null, bd = 1.9;
    INT.npcs.forEach(function (n) {
      const d = dist(P.pos.x, P.pos.z, n.x, n.z);
      if (d < bd) { bd = d; best = n; }
    });
    return best;
  }
  /* 직원과 대화 — 가게·의상실은 대화 속에서 바로 그 기능(구매·판매·맞춤 제작)이 열린다 */
  function talkInteriorNPC(id, n) {
    try { npcCry(n, 'happy'); } catch (e) { }
    const lines = (n.lines || []).join('<br>') || '반가워요!';
    const acts = [];
    /* 31차 — 포켓몬의 집 안에서도 대화 10가지·부탁·선물을 할 수 있다 */
    const inVHome = String(id || '').indexOf('vhome:') === 0;
    if (inVHome && n.kind === 'poke') {
      const fake = { id: n.id, name: n.name, mon: n.id, def: { name: n.name }, inside: true };
      const all2 = monLines(n.id, n.name, true);
      const lineNow = all2[Math.floor(Math.random() * all2.length)];
      acts.push({ label: '💬 대화하기', run: function () { closeDialog(); startConv(fake, null); } });
      acts.push({ label: '📋 부탁 들어주기', run: function () { villagerFavor(fake); } });
      acts.push({ label: '🎁 선물하기', run: function () { giftNPC(fake); } });
      showDialog('💬 ' + esc(n.name), esc(lineNow) + '<br><small>무엇을 할까요?</small>',
        acts.concat([{ label: '닫기', run: closeDialog }]));
      return;
    }
    /* 상점 — 두 NPC가 다른 일을 한다: 나옹=판매(구매), 모으령=되팔기·물물교환 */
    if (id === 'shop') {
      if (/모으령/.test(n.name)) {
        acts.push({ label: '💰 물건 팔기', run: function () { closeDialog(); openPanel('shop'); setTimeout(function () { try { sellMenu(); } catch (e) { } }, 30); } });
        acts.push({ label: '🔄 물물교환', run: function () { closeDialog(); openPanel('shop'); setTimeout(function () { try { barterMenu(); } catch (e) { } }, 30); } });
      } else {
        acts.push({ label: '🛒 상품 구매', run: function () { closeDialog(); openPanel('shop'); } });
        acts.push({ label: '💊 해독약 사기', run: function () { closeDialog(); openPanel('shop'); } });
      }
    }
    if (id === 'boutique') {
      if (/님피아/.test(n.name)) acts.push({ label: '🎨 의상 커스텀 제작', run: function () { closeDialog(); openCustomOrder(); } });
      if (/두르보/.test(n.name)) acts.push({ label: '👗 의상 구매 · 판매', run: function () { closeDialog(); openPanel('boutique'); } });
      if (!acts.length) acts.push({ label: '👗 의상 구매 · 판매', run: function () { closeDialog(); openPanel('boutique'); } });
    }
    /* 안내소 — 로이는 시설·임무, 로사는 기술 습득·공략 안내를 맡는다 */
    if (id === 'info') {
      if (/로사/.test(n.name)) {
        acts.push({ label: '✨ 기술 습득 안내', run: function () { closeDialog(); openPanel('skill'); } });
        acts.push({ label: '🛠️ 재료 가공 안내', run: function () { closeDialog(); openPanel('process'); } });
        acts.push({ label: '📖 게임 공략 보기', run: function () { closeDialog(); openPanel('guide'); } });
        acts.push({ label: '🏕️ 캠핑장 손님 · 주민 보기', run: function () { closeDialog(); openPanel('camp'); } });
        acts.push({ label: '🗺️ 섬 지도 보기', run: function () { closeDialog(); openPanel('map'); } });
      } else {
        acts.push({ label: '🏗️ 집 확장 · 다리 건설', run: function () { closeDialog(); openPanel('info'); } });
        acts.push({ label: '🎪 시설 설치', run: function () { closeDialog(); openPanel('facility'); } });
      }
    }
    /* 20차 16번 — 서브섬 기능 건물 */
    if (id === 'studio') acts.push({ label: '🎬 오늘의 방송 촬영', run: function () {
      const k = dateKey();
      PS.studioDone = PS.studioDone || {};
      if (PS.studioDone[k]) { closeDialog(); toast('오늘 촬영은 이미 끝났어요 — 내일 또 와요'); return; }
      PS.studioDone[k] = 1; PS.coins += 600; addExp(30); saveState(); closeDialog(); renderPanel();
      toast('🎬 촬영 완료! +600 코인, 경험치 30');
      if (playerChar) playerChar.emote('dance');
    } });
    if (id === 'wallshop') acts.push({ label: '🧱 벽지 · 바닥 사기', run: function () {
      closeDialog();
      const pool = CAT.shop['벽지'].concat(CAT.shop['바닥']);
      showDialog('🧱 벽지 · 바닥', '마음에 드는 벽지나 바닥을 골라요.', pool.slice(0, 8).map(function (it) {
        return { label: it.icon + ' ' + it.name + ' · ' + fmt(it.price), run: function () {
          if (PS.coins < it.price) return toast('코인이 부족해요');
          const r = addItem(it.name, it.icon, 1, { cat: it.cat });
          if (!r.ok) return toast('가방이 가득 찼어요');
          PS.coins -= it.price; saveState(); closeDialog(); toast(it.name + ' 구매!');
        } };
      }).concat([{ label: '닫기', run: closeDialog }]));
    } });
    if (id === 'cookshop' || id === 'craftshop') acts.push({ label: id === 'cookshop' ? '📖 요리 레시피 사기 (400)' : '📖 제작 레시피 사기 (400)', run: function () {
      if (PS.coins < 400) { closeDialog(); toast('코인이 부족해요'); return; }
      const n = unlockRandomRecipe(id === 'cookshop' ? 'cook' : 'craft', 1);
      if (!n) { closeDialog(); toast('이미 모든 레시피를 가지고 있어요'); return; }
      PS.coins -= 400; saveState(); closeDialog(); renderPanel();
      toast('📖 새 레시피를 배웠어요! (제작·요리 창에서 확인)');
    } });
    if (id === 'museum') {
      acts.push({ label: '🎁 생물 기증하기', run: function () { closeDialog(); openPanel('museum'); } });
      acts.push({ label: '🏛️ 전시 둘러보기', run: function () {
        closeDialog();
        showDialog('🏛️ 야부엉 관장의 박물관', '지금 전시된 생물 <b>' + PS.museum.length + '</b>점 · 기증품 <b>' + PS.museumItems.length + '</b>점<br>기증한 생물은 이 전시관의 전시대에 실제로 놓여요.', [{ label: '닫기', run: closeDialog }]);
      } });
    }
    acts.push({ label: '닫기', run: closeDialog });
    showDialog(n.name, lines, acts);
  }
  function interiorAction() {
    const id = INT.id;
    const n = nearestInteriorThing();
    if (n) return { label: n.name + '와 대화', icon: '💬', run: function () { talkInteriorNPC(id, n); } };
    if (INT.stair && dist(P.pos.x, P.pos.z, INT.stair.x, INT.stair.z) < 2.4) {
      return { label: '계단 오르내리기', icon: '🪜', run: function () {
        const acts = [];
        if (canGoUpFloor()) acts.push({ label: '⬆️ 위층으로', run: function () { closeDialog(); changeFloor(1); } });
        if (canGoDownFloor()) acts.push({ label: '⬇️ 아래층으로', run: function () { closeDialog(); changeFloor(-1); } });
        acts.push({ label: '닫기', run: closeDialog });
        showDialog('🪜 계단 — ' + houseFloorText(), '어디로 갈까요?', acts);
      } };
    }
    if (P.pos.z > ROOM.d / 2 - 1.5) return { label: '나가기', icon: '🚪', run: function () { leaveInterior(); } };
    if (id === 'shop') return { label: '상점 물건 보기', icon: '🏪', run: function () { openPanel('shop'); } };
    if (id === 'boutique') return { label: '옷 구경하기', icon: '👗', run: function () { openPanel('boutique'); } };
    if (id === 'info') return { label: '안내소 업무 보기', icon: '🏛️', run: function () { openPanel('info'); } };
    if (id === 'studio' || id === 'wallshop' || id === 'cookshop' || id === 'craftshop') {
      const nm = { studio: '스튜디오', wallshop: '벽지 상점', cookshop: '요리 레시피 상점', craftshop: '제작 레시피 상점' }[id] || '상점';
      return { label: nm + ' 이용하기', icon: '🏪', run: function () { const n2 = nearestInteriorThing(); if (n2) talkInteriorNPC(id, n2); else toast('직원에게 말을 걸어 보세요'); } };
    }
    if (id === 'museum') return { label: '전시 둘러보기', icon: '🏛️', run: function () {
      showDialog('박물관 전시', '지금 전시된 생물 <b>' + PS.museum.length + '</b>점 · 화석/유물 <b>' + PS.museumItems.length + '</b>점<br>밖에서 기증하면 이 전시관이 늘어나요.', [{ label: '닫기', run: closeDialog }]);
    } };
    if (canDecorate(id) && PS.level >= 5) return { label: '방 꾸미기', icon: '🎨', run: function () { openPanel('roomdecor'); } };
    return { label: '나가기', icon: '🚪', run: function () { leaveInterior(); } };
  }
  function panelRoomDecor(body) {
    body.innerHTML = '';
    const id = INT.id || 'home';
    if (!canDecorate(id)) { body.innerHTML = '<div class="p3p-empty">이 건물은 꾸미기를 할 수 없어요.</div>'; return; }
    if (PS.level < 5) { body.innerHTML = '<div class="p3p-empty">🎨 실내 꾸미기는 <b>Lv.5</b>부터 열려요.<br>지금 Lv.' + PS.level + '</div>'; return; }
    PS.interiors = PS.interiors || {};
    PS.interiors[id] = PS.interiors[id] || [];
    body.appendChild(el('div', 'p3p-info', '🎨 ' + (INT_SPEC[id] || {}).name + ' 꾸미기 — 가방의 가구를 지금 내 자리에 놓아요'));
    const g = el('div', 'p3p-grid');
    PS.bag.forEach(function (s) {
      if (!/가구|식물|장식|러그|조명|쿠션|액자|화분|칠기|인형/.test(s.cat + s.name)) return;
      const b = el('button', 'p3p-item');
      b.innerHTML = '<span class="ic">' + s.icon + '</span><span class="nm">' + esc(s.name) + '</span>' + (s.n > 1 ? '<span class="nn">' + s.n + '</span>' : '');
      b.addEventListener('click', function () {
        const x = clamp(P.pos.x, -ROOM.w / 2 + 0.6, ROOM.w / 2 - 0.6);
        const z = clamp(P.pos.z, -ROOM.d / 2 + 0.8, ROOM.d / 2 - 0.6);
        const it = { name: s.name, icon: s.icon, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 };
        PS.interiors[id].push(it);
        if (INT.root) addDecorMesh(INT.root, it, id);
        removeItem(s.name, 1); saveState(); renderPanel(); toast(s.name + '을(를) 놓았어요');
      });
      g.appendChild(b);
    });
    if (!g.children.length) body.appendChild(el('div', 'p3p-note', '가방에 가구·장식품이 없어요. 제작대나 나모상점에서 만들어 보세요.'));
    else body.appendChild(g);
    if (PS.interiors[id].length) {
      body.appendChild(el('div', 'p3p-sec', '놓은 것 ' + PS.interiors[id].length + '개'));
      const lst = el('div', 'p3p-list');
      PS.interiors[id].slice().forEach(function (it, i) {
        const row = el('div', 'p3p-row');
        row.innerHTML = '<span class="ic">' + it.icon + '</span><div class="tx"><b>' + esc(it.name) + '</b><small>(' + it.x + ', ' + it.z + ')</small></div><button class="p3p-buy">치우기</button>';
        row.querySelector('button').addEventListener('click', function () {
          PS.interiors[id].splice(i, 1); addItem(it.name, it.icon, 1, { cat: '가구' });
          saveState(); reenterInterior(); toast(it.name + '을(를) 가방에 넣었어요');
        });
        lst.appendChild(row);
      });
      body.appendChild(lst);
    }
  }
  function reenterInterior() {
    const id = INT.id; if (!id) { renderPanel(); return; }
    leaveInterior(true);
    enterInterior(id);
    renderPanel();
  }

  /* ══════════ 대화상자 ══════════ */
  let dlgEl = null;
  /* 대화 버튼을 붙인다. 대화창이 열린 직후 0.35초 안의 클릭은 무시한다 —
     대화를 걸 때 쓴 탭이 새로 뜬 버튼에 그대로 눌려 '집 구경'으로 넘어가던 오류(20차 13번)를 막는다. */
  function bindDialogActs(acts, actions, openedAt) {
    acts.innerHTML = '';
    (actions || []).forEach(function (a) {
      const b = el('button', '', a.label);
      b.addEventListener('click', function (ev) {
        if (Date.now() - (openedAt || 0) < 350) { ev.preventDefault(); ev.stopPropagation(); return; }
        a.run();
      });
      acts.appendChild(b);
    });
  }
  /* 26차 — 대화창이 열려 있는 동안 그 포켓몬이 말하듯 계속 운다(대사 분위기에 맞춘 억양) */
  function cryForDialog(title, bodyHtml, quiet) {
    try {
      if (!window.CRY) return;
      const t = String(title || '').replace(/<[^>]*>/g, '');
      const dex = CRY.dexOf(t.replace(/^[^가-힣A-Za-z]+/, '').trim());
      if (!dex) return;
      const txt = String(bodyHtml || '');
      const moods = /\?/.test(txt) ? ['ask', 'calm', 'ask'] : /!/.test(txt) ? ['happy', 'warn', 'happy'] : ['happy', 'calm'];
      CRY.talk(dex, quiet ? 3 : 26, { moods: moods });
    } catch (e) { }
  }
  function showDialog(title, bodyHtml, actions) {
    if (dlgEl) { closeDialog(true); if (window.NAV) window.NAV.popView(true); }
    dlgEl = el('div', 'p3-dialog');
    dlgEl.innerHTML = '<div class="dlg-card"><h3>' + title + '</h3><div class="dlg-body">' + bodyHtml + '</div><div class="dlg-acts"></div></div>';
    dlgEl.userData = { openedAt: Date.now() };
    bindDialogActs(dlgEl.querySelector('.dlg-acts'), actions, dlgEl.userData.openedAt);
    stage.appendChild(dlgEl);
    cryForDialog(title, bodyHtml);
    if (window.NAV) window.NAV.pushView('dialog');
    return dlgEl;
  }
  /* 같은 대화창 안에서 다음 대사로 넘긴다(창을 닫았다 다시 열지 않는다) */
  function renderDialog(title, bodyHtml, actions) {
    if (!dlgEl) return showDialog(title, bodyHtml, actions);
    const h = dlgEl.querySelector('h3'), b = dlgEl.querySelector('.dlg-body'), a = dlgEl.querySelector('.dlg-acts');
    if (h) h.innerHTML = title;
    if (b) b.innerHTML = bodyHtml;
    dlgEl.userData = dlgEl.userData || {};
    dlgEl.userData.openedAt = dlgEl.userData.openedAt || Date.now();
    bindDialogActs(a, actions, 0);
    return dlgEl;
  }
  function closeDialog(quiet) {
    try { if (window.CRY) CRY.talkStop(); } catch (e) { }
    if (dlgEl && dlgEl.parentNode) dlgEl.parentNode.removeChild(dlgEl);
    dlgEl = null;
    if (!quiet && window.NAV) window.NAV.popView();
  }

  /* ══════════ 첫 시작 · 섬과 주인공 만들기 ══════════ */
  const CR = {
    skins: ['#FCE8D8', '#F7D9BE', '#F2C8A0', '#E0AC80', '#C88A5A', '#9A6038'],
    hair: ['#3B2E2A', '#8A5A3C', '#C8A05A', '#F0D080', '#E86A4A', '#7C5CBF', '#3B6FD4', '#F2A8C8', '#9AA0A8', '#FFFFFF'],
    tops: ['#E4573D', '#3B8AD4', '#6BBF6B', '#F2A8C8', '#F2D44F', '#7C5CBF'],
    face: [['round', '둥근'], ['long', '긴'], ['wide', '넓은']],
    eye: [['big', '큰 눈'], ['normal', '보통'], ['thin', '가는 눈']],
    nose: [['small', '작은'], ['big', '큰'], ['none', '없음']],
    mouth: [['smile', '😊 미소'], ['happy', '😄 활짝'], ['sad', '😢 시무룩'], ['surprise', '😮 놀람'], ['angry', '😠 화남']],
    hairStyle: [['short', '짧은'], ['long', '긴'], ['twin', '양갈래'], ['bun', '묶음'], ['bob', '단발'], ['spiky', '뾰족'], ['curly', '곱슬']],
    emote: [['wave', '👋 손 흔들기'], ['clap', '👏 박수'], ['dance', '💃 춤추기'], ['sit', '🪑 앉기'], ['jump', '🦘 점프'], ['cheer', '🙌 만세']]
  };
  let crEl = null, crG = null, crChar = null, crRaf = 0, crT = 0, crLast = 0;

  function todayStr() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function crTag() {
    const a = $('#p3c-tag'), b = $('#p3c-tag2');
    if (a) a.textContent = PS.playerName;
    if (b) b.textContent = PS.islandName;
  }

  /* 첫 시작 화면 — 포코피아 남자·여자 주인공 고르기 + 섬 이름·시간·옷 색 */
  function openCreator() {
    if (crEl) closeCreator();
    const stageEl = stage || $('#p3-stage');
    if (!stageEl) return;
    stageEl.innerHTML = '';
    running = false; cancelAnimationFrame(raf);
    if (!window.PICKER) { PS.charCreated = true; commitState(); enterWorld(); return; }
    const startId = PS.gender === '남' ? 'boy' : 'girl';
    /* 25차 — 카드·큰 미리보기에 '변경 전 기존 3D'(artOld)와 '변경 후 r163'(art)을 나란히 보여 준다 */
    const pokoHeroes = [
      {
        id: 'girl', name: '여자 주인공', role: '양갈래 머리 · 노란 운동화',
        art: (window.HEROIMG && HEROIMG.pokopiaGirl) || 'assets/chars/pokopia_girl.webp',
        artOld: (window.HEROIMG && HEROIMG.pokopiaGirlOld) || 'assets/chars/pokopia_girl_old.webp'
      },
      {
        id: 'boy', name: '남자 주인공', role: '삐죽 단발 · 파란 운동화',
        art: (window.HEROIMG && HEROIMG.pokopiaBoy) || 'assets/chars/pokopia_boy.webp',
        artOld: (window.HEROIMG && HEROIMG.pokopiaBoyOld) || 'assets/chars/pokopia_boy_old.webp'
      }
    ];
    window.PICKER.open(stageEl, {
      title: '🏝️ 포코피아에 오신 것을 환영해요!',
      sub: '남자·여자 주인공 중 한 명을 고르고 섬 이름을 정하면 모험을 시작해요 (처음 한 번만)',
      heroes: pokoHeroes,
      initial: startId,
      no3d: true,           /* 24차 — 옛 절차 모델 대신 새 r163 남녀 이미지를 크게 */
      pairArt: true,        /* 25차 — 변경 전 기존 3D 그림 + 변경 후 r163 그림을 나란히 */
      lookFor: function (id, ov) {
        return pokopiaHeroLook(id === 'boy' ? '남' : '여', Object.assign({ topColor: PS.ovTop }, ov || {}), PS.hairColor);
      },
      footer: '이 주인공으로 모험 시작!',
      onSelect: function (id) {
        PS.gender = id === 'boy' ? '남' : '여';
        if (PS.playerName === '리코' || PS.playerName === '로드' || PS.playerName === '도트') PS.playerName = '메타몽';
        const ni = $('#pk-name-inp'); if (ni) ni.value = PS.playerName;
        saveState();
      },
      extra: function (box, api) {
        box.innerHTML =
          '<div class="pk-field"><label>섬 이름</label><input type="text" id="pk-island-inp" maxlength="16" value="' + esc(PS.islandName) + '"></div>' +
          '<div class="pk-field"><label>주인공 이름</label><input type="text" id="pk-name-inp" maxlength="12" value="' + esc(PS.playerName) + '"></div>' +
          '<div class="pk-field"><label>시간</label><div class="pk-chips" id="pk-time">' +
          '<button type="button" class="pk-chip' + ((PS.timeMode || 'sync') === 'sync' ? ' on' : '') + '" data-t="sync">🕒 기기 시간</button>' +
          '<button type="button" class="pk-chip' + (PS.timeMode === 'custom' ? ' on' : '') + '" data-t="custom">📅 직접 설정</button>' +
          '</div></div>' +
          '<div class="pk-field" id="pk-time2" style="' + (PS.timeMode === 'custom' ? '' : 'display:none') + '">' +
          '<label>날짜·시각</label><div class="pk-chips">' +
          '<input type="date" id="pk-date" value="' + esc(PS.customDate || todayStr()) + '" style="border:1.5px solid #DCD3EC;border-radius:9px;padding:5px 7px;font:inherit;font-size:11.5px">' +
          '<select id="pk-hour" style="border:1.5px solid #DCD3EC;border-radius:9px;padding:5px 7px;font:inherit;font-size:11.5px">' +
          (function () { let h = ''; for (let i = 0; i < 24; i++) h += '<option value="' + i + '"' + (+PS.customHour === i ? ' selected' : '') + '>' + String(i).padStart(2, '0') + ':00</option>'; return h; })() +
          '</select></div></div>' +
          '<div class="pk-note">의상·머리색은 게임 안 🎨 버튼에서 언제든 바꿀 수 있어요.</div>';

        box.querySelector('#pk-island-inp').addEventListener('input', function () { PS.islandName = this.value; saveState(); });
        box.querySelector('#pk-name-inp').addEventListener('input', function () { PS.playerName = this.value; saveState(); try { refreshHomeMeta(); } catch (e) { } });
        const t2 = box.querySelector('#pk-time2');
        box.querySelectorAll('#pk-time .pk-chip').forEach(function (bt) {
          bt.addEventListener('click', function () {
            PS.timeMode = bt.dataset.t; saveState();
            box.querySelectorAll('#pk-time .pk-chip').forEach(function (x) { x.classList.toggle('on', x === bt); });
            t2.style.display = PS.timeMode === 'custom' ? '' : 'none';
          });
        });
        box.querySelector('#pk-date').addEventListener('change', function () { PS.customDate = this.value; PS.timeMode = 'custom'; saveState(); });
        box.querySelector('#pk-hour').addEventListener('change', function () { PS.customHour = clamp(+this.value || 0, 0, 23); PS.timeMode = 'custom'; saveState(); });
      },
      onConfirm: function (id) {
        const ni = $('#pk-island-inp'), nn = $('#pk-name-inp');
        PS.gender = id === 'boy' ? '남' : '여';
        if (ni) PS.islandName = String(ni.value || '').trim().slice(0, 16) || '포코피아 섬';
        if (nn) PS.playerName = String(nn.value || '').trim().slice(0, 12) || '메타몽';
        try { refreshHomeMeta(); } catch (e) { }
        if (PS.timeMode === 'custom') {
          const dEl = $('#pk-date'), hEl = $('#pk-hour');
          if (dEl && dEl.value) PS.customDate = dEl.value;
          if (hEl) PS.customHour = clamp(+hEl.value || 0, 0, 23);
        } else PS.customDate = '';
        PS.charCreated = true; PS.tutorial = 0;
        commitState();   /* 22차 — 캐릭터 만들기 완료는 첫 세이브 파일로 남긴다 */
        window.PICKER.close();
        crEl = null;
        enterWorld();
        toast('🎉 ' + PS.playerName + '님, ' + PS.islandName + ' 모험을 시작해요!');
      }
    });
    crEl = $('#pk-root');
  }

  function closeCreator() {
    if (window.PICKER) window.PICKER.close();
    crEl = null;
  }
  function finishCreator() { /* PICKER 가 처리한다 */ }

  /* ══════════ 시작 / 종료 ══════════ */
  /* 22차 — 저장하지 않은 상태로 재입장할 때 세계를 저장본에 맞춰 새로 만든다 */
  function scrubWorldForReload() {
    try { running = false; cancelAnimationFrame(raf); } catch (e) { }
    try { if (INT.open) leaveInterior(true); } catch (e) { }
    try {
      W.buildings.length = 0; W.trees.length = 0; W.rocks.length = 0; W.flowers.length = 0;
      if (W.farmPlots) W.farmPlots.length = 0;
      ISL_SPOTS.length = 0;
      W.type.fill(0); W.h.fill(0); W.block.fill(0); W.ramp.fill(0);
      W.ready = false;
      npcObjs.forEach(function (n) { if (n.obj && n.obj.parent) n.obj.parent.remove(n.obj); });
      npcObjs = [];
      TCH.clear(); PCHUNKS.clear();
      Object.keys(PRE).forEach(function (k) { delete PRE[k]; });
    } catch (e) { }
    try {
      [[typeof wilds !== 'undefined' ? wilds : null], [typeof bugs !== 'undefined' ? bugs : null],
       [typeof fishes !== 'undefined' ? fishes : null], [typeof seabed !== 'undefined' ? seabed : null],
       [typeof balloons !== 'undefined' ? balloons : null]].forEach(function (grp) {
        const arr = grp[0];
        if (!Array.isArray(arr)) return;
        arr.forEach(function (o) { if (o && o.obj && o.obj.parent) o.obj.parent.remove(o.obj); });
        arr.length = 0;
      });
    } catch (e) { }
    try { if (G && G.renderer && G.renderer.dispose) G.renderer.dispose(); } catch (e) { }
    G = null; stage = null; worldRoot = null; terrainGroup = null; terrainMesh = null; waterMesh = null;
    playerObj = null; playerChar = null; propRoot = null; buildingRoot = null;
    /* groundObj 는 모듈 초기화 때 한 번만 만들기 때문에 null 로 두면 initStage 가 깨진다 — 새로 만든다 */
    try { groundObj = new THREE.Group(); } catch (e) { groundObj = null; }
    try { BUILT_ROOT.grp = null; } catch (e) { }
    try { DITTO_BLOB = null; } catch (e) { }
    try { TFX.rig = null; TFX.kind = null; TFX.target = 0; TFX.amp = 0; } catch (e) { }
    /* 23차 — GLB 주인공도 함께 정리(다음에 들어올 때 새 playerObj 에 다시 붙인다) */
    try { if (GLBH.inst) GLBH.inst.dispose(); } catch (e) { }
    try { GLBH.wrap = null; GLBH.inst = null; GLBH.id = ''; TF_RINGS.length = 0; } catch (e) { }
    try { surfReset(); } catch (e) { }
  }

  /* 22차 — 세계(지형·건물·자연물)에 영향을 주는 상태 서명 — 저장본과 다를 때만 세계를 다시 만든다 */
  function worldSig() {
    try {
      const g = PS && PS.gone ? JSON.stringify(PS.gone).length : 0;
      return [PS ? (PS.currentIsland || '') : '',
        (PS && PS.bridges || []).length, (PS && PS.ladders || []).length, (PS && PS.placed || []).length,
        (PS && PS.tilled || []).length, (PS && PS.farm || []).length,
        (PS && PS.villagers || []).slice().sort().join(','), (PS && PS.ground || []).length, g].join('|');
    } catch (e) { return ''; }
  }

  function open(sid) {
    /* 22차 — 저장하지 않고 나갔다가 다시 시작하면 직전 저장 파일 상태로 돌아간다.
       세계에 영향을 준 변경(다리·밭·놓은 물건·주민·채집 등)이 저장본과 다를 때만
       세계를 저장본 기준으로 다시 만든다. */
    let needWorld = false;
    try { needWorld = DIRTY && worldSig() !== WORLD_SIG; } catch (e) { needWorld = DIRTY; }
    if (needWorld) { try { scrubWorldForReload(); } catch (e) { } }
    loadState();
    try { WORLD_SIG = worldSig(); } catch (e) { }
    // 입장 코드 — 오늘의 코드(또는 세션 마스터 코드)를 넣기 전에는 열리지 않는다
    if (window.STORE && !window.STORE.gateUnlocked()) { UI.showGate(); return; }
    // 오늘 2시간을 다 썼으면 들어갈 수 없다(마스터 코드만 연장)
    if (window.STORE && window.STORE.timeUp()) { UI.showLocked(); return; }
    if (!W.ready) { genWorld(); W.ready = true; applyTilled(); }
    ensureDaily();
    // 화면 전환
    const scr = $('#scr-poko');
    if (!scr) return;
    document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('on'); });
    scr.classList.add('on');
    scr.classList.add('poko3d');
    if (!scr.querySelector('#p3-stage')) {
      const st = el('div', ''); st.id = 'p3-stage'; scr.appendChild(st);
    }
    stage = $('#p3-stage');
    closePanel(true); hideHUDOnPause(false);
    /* 22차 — 자주 만나는 포켓몬의 공식 울음소리를 미리 받아 둔다 */
    try {
      if (window.CRY) CRY.preload(['lapras', 'eevee', 'pikachu', 'naoha', 'twater', 'kuwass'].concat(PS.villagers || []));
    } catch (e) { }
    // 첫 시작이면 3D 섬에 들어가기 전에 캐릭터·섬 만들기 화면부터
    if (!PS.charCreated) { openCreator(); return; }
    enterWorld();
  }

  function enterWorld() {
    if (!PS.charCreated) return;
    if (!W.ready) { genWorld(); W.ready = true; applyTilled(); }
    ensureDaily();
    /* 들어올 때마다 항상 재민이의 집 앞에서 시작한다(레벨·가방·증축은 그대로) */
    const hpStart = homeDoorPos();
    placePlayerAt(hpStart.x, hpStart.z);
    P.target = null; P.vx = 0; P.vz = 0;
    const scr = $('#scr-poko');
    if (scr && !scr.classList.contains('on')) {
      document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('on'); });
      scr.classList.add('on'); scr.classList.add('poko3d');
    }
    if (!stage) stage = $('#p3-stage');
    if (stage) stage.classList.remove('v3-panel-open');
    running = true;
    lastT = performance.now();
    if (!G) {
      if (!initStage()) return;
      E3D.resize(G);
      applyWeatherVisual();
      refreshGroundMeshes();
      requestAnimationFrame(function () { if (G) E3D.resize(G); });
      setTimeout(function () { if (G) E3D.resize(G); }, 120);
    } else {
      const box = $('#p3-canvas-box');
      if (G.renderer && box && G.renderer.domElement.parentElement !== box) box.appendChild(G.renderer.domElement);
      E3D.resize(G);
      refreshGroundMeshes();
    }
    /* 다시 들어올 때 HUD(메뉴·장비창)가 없으면 반드시 다시 만든다(캐릭터 만들기 화면이 stage 를 비운 경우) */
    if (stage && !document.getElementById('p3-hud')) { closePanel(true); buildHUD(); }
    if (stage && !document.getElementById('p3-canvas-box') && G && G.renderer && G.renderer.domElement.parentElement) {
      const box = el('div', 'g3d-box'); box.id = 'p3-canvas-box';
      stage.insertBefore(box, stage.firstChild); box.appendChild(G.renderer.domElement);
    }
    cancelAnimationFrame(raf);
    tick.queued = 1; raf = requestAnimationFrame(tick);
    if (window.TK) TK.start();
    if (window.MP && MP.isOn() && MP.state.peer && !MP_ST.obj) mpJoin(MP.state.peer);
    fitLater();
    // 하루 갱신
    saveState();
    if (PS.tutorial === 0) {
      PS.tutorial = 1; saveState();
      setTimeout(function () { toast('섬에 오신 것을 환영해요! 화면을 눌러 걸어가고, 오른쪽 아래 버튼으로 행동해요'); }, 600);
    }
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    /* 22차 — 항해 중에 나가면 노래·화면을 정리한다 */
    if (VOYAGING.on) {
      VOYAGING.on = false;
      const ov = document.getElementById('p3-voyage');
      if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
      try { if (window.SND) SND.stopVoyageSong(); } catch (e) { }
    }
    if (crEl) closeCreator();
    /* 나갈 때 열려 있던 대화상자·패널을 닫는다 — 다시 들어왔을 때 예전 화면이 남지 않게 */
    if (dlgEl) closeDialog(true);
    if (curPanel) closePanel(true);
    saveState();
  }
  function hideHUDOnPause(v) {
    const hud = $('#p3-hud'); if (hud) hud.style.opacity = v ? '0.25' : '';
  }

  function ensureDaily() {
    const k = dateKey();
    if (PS.lastRealDay !== k) {
      const prev = PS.lastRealDay ? new Date(PS.lastRealDay) : nowDate();
      const diffDays = Math.max(1, Math.round((nowDate() - prev) / 86400000));
      PS.islandDay += diffDays;
      PS.lastRealDay = k;
      // 캠핑장: 2~3일마다 새 손님
      if (!PS.campsite.visitor) {
        const rr = mulberry32(hashStr(k + 'camp'));
        const due = (PS.islandDay % 2 === 0) || rr() < 0.5;
        if (due) {
          const pool = VILLAGER_POOL.filter(function (v) { return PS.villagers.indexOf(v.id) < 0; });
          if (pool.length) PS.campsite.visitor = pool[Math.floor(rr() * pool.length)].id;
        }
      }
      // 날씨
      weatherForDay();
      saveState();
    }
    if (!PS.lastRealDay) { PS.lastRealDay = k; saveState(); }
    /* 20차 20번 — 날짜가 바뀌었으면 약을 먹지 않아도 상태이상이 낫는다 */
    if (PS.status && PS.status.day && PS.status.day !== k) {
      PS.status = null;
      if (playerChar && playerChar.status) playerChar.status(null);
      toast('🌅 하루가 지나 상태이상이 저절로 나았어요');
      saveState();
    }
    refreshBuffs();
  }

  function applyWeatherVisual() {
    if (!G || G.fallback) return;
    let type = PS.weather === 'rain' ? 'rain' : PS.weather === 'snow' ? 'snow' : PS.weather === 'fog' ? 'fog' : null;
    const m = gameMonth();
    /* 20차 15번 — 벚꽃섬은 계절과 상관없이 꽃비가 내린다 */
    const bio = hereBiome();
    if (!type && bio && bio.petal) type = 'petal';
    if (!type && m >= 3 && m <= 4) type = 'petal';
    if (!type && m >= 9 && m <= 11) type = 'leaf';
    E3D.weatherFx(G, type || 'clear');
  }

  /* 주기적 생물·풍선 등장 */
  setInterval(function () {
    if (!running || INT.open) return;
    const d = diffCfg();
    if (bugs.length < 3 && Math.random() < d.bugSpawn) spawnBug();
    if (fishes.length < 4 && Math.random() < d.fishSpawn * 0.85) spawnFish();
    if (stingers.length < 2 && Math.random() < 0.20) spawnStinger();
    if (balloons.length < 2 && Math.random() < 0.30) spawnBalloon();
  }, 6000);
  setInterval(function () { if (running) { refreshBuffs(); saveState(); } }, 20000);

  /* ══════════ 공개 API ══════════ */

  /* ══════════════════════════════════════════════════
     포코피아 원작 시스템 — 메타몽 주인공 · 기술 습득 · 서식지 · 야생 포켓몬 · 미션
     ══════════════════════════════════════════════════ */
  /* ── 메타몽 주인공 ── */
  function dittoState() {
    if (!PS.ditto) PS.ditto = { form: 'human', pts: 30, learned: 0, skill: null };
    if (PS.ditto.form !== 'ditto') PS.ditto.form = 'human';
    if (PS.ditto.pts == null) PS.ditto.pts = 30;
    return PS.ditto;
  }
  function dittoFormOn() { return dittoState().form === 'ditto'; }
  var DITTO_BLOB = null;
  /* 본래 메타몽 모습 — 연보라 말랑한 물결 꼭대기(5개) · 넓은 아랫배 · 짧은 옆팔
     · 검은 점눈 · 넓은 일자 미소. 통통 튀는 모션은 updateDittoAnim 담당. */
  function ensureDittoBlob() {
    if (!playerObj || !G || G.fallback) return null;
    if (DITTO_BLOB && DITTO_BLOB.parent === playerObj) return DITTO_BLOB;
    var g = new THREE.Group();
    var mat = new THREE.MeshToonMaterial({ color: 0xC79AE0 });
    var matLight = new THREE.MeshToonMaterial({ color: 0xDDBBEF });
    var body = new THREE.Mesh(new THREE.SphereGeometry(0.50, 20, 16), mat);
    body.position.y = 0.54; body.scale.set(1.14, 0.90, 1.00); body.castShadow = true; g.add(body);
    var belly = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 14), matLight);
    belly.position.y = 0.33; belly.scale.set(1.20, 0.62, 1.04); belly.castShadow = true; g.add(belly);
    /* 물결 꼭대기 — 가운데가 가장 높고 양쪽으로 낮아진다 */
    [[-0.36, 0.80, 0.175], [-0.19, 0.90, 0.205], [0.02, 0.94, 0.215], [0.22, 0.89, 0.200], [0.38, 0.79, 0.170]].forEach(function (b) {
      var s = new THREE.Mesh(new THREE.SphereGeometry(b[2], 12, 10), matLight);
      s.position.set(b[0], b[1], 0.02); s.scale.set(1.02, 0.92, 0.96); s.castShadow = true; g.add(s);
    });
    /* 짧은 옆팔 */
    [-1, 1].forEach(function (s) {
      var arm = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), mat);
      arm.position.set(s * 0.52, 0.54, 0.06); arm.scale.set(1.25, 0.62, 0.95); arm.castShadow = true; g.add(arm);
    });
    /* 얼굴 — 점눈 · 넓은 일자 미소 */
    [-1, 1].forEach(function (s) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), new THREE.MeshBasicMaterial({ color: 0x2B2230 }));
      eye.position.set(s * 0.135, 0.66, 0.455); g.add(eye);
    });
    var mouth = new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.026, 0.02), new THREE.MeshBasicMaterial({ color: 0xB2505C }));
    mouth.position.set(0, 0.555, 0.472); g.add(mouth);
    [-1, 1].forEach(function (s) {
      var tip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.020, 0.018), new THREE.MeshBasicMaterial({ color: 0xB2505C }));
      tip.position.set(s * 0.135, 0.548, 0.474); tip.rotation.z = s * 0.22; g.add(tip);
    });
    g.userData.bobT = 0;
    g.userData.baseScale = 1.12;   /* 사람 캐릭터와의 비율 — 조금 더 크게 */
    g.scale.setScalar(1.12);
    playerObj.add(g);
    DITTO_BLOB = g;
    return g;
  }
  function updateDittoAnim(dt) {
    if (!DITTO_BLOB || !DITTO_BLOB.visible) return;
    DITTO_BLOB.userData.bobT = (DITTO_BLOB.userData.bobT || 0) + dt;
    var t = DITTO_BLOB.userData.bobT;
    var sq = Math.sin(t * 3.4);
    var b0 = DITTO_BLOB.userData.baseScale || 1;
    DITTO_BLOB.scale.set(b0 * (1 + sq * 0.035), b0 * (1 - sq * 0.045), b0 * (1 + sq * 0.035));
    DITTO_BLOB.position.y = Math.max(0, Math.abs(Math.sin(t * 3.4)) * 0.055);
    DITTO_BLOB.rotation.z = Math.sin(t * 1.7) * 0.035;
  }
  /* ══════════ 포코피아 주인공 3D 모델(ChatGPT 「포코피아 3D 모델 개발(46차~)」 120차 · 25종) ══════════
     · 남/여/메타몽 기본형 + 기술 변신 7종(남·여) + 공용 변신형 8종
     · 기본형은 바로, 기술·공용 변신형은 그 변신을 쓸 때 지연 로드한다(로드 전·실패 시 기존 절차 캐릭터 유지).
     · 변신할 때 보라·하늘색 이중 링이 퍼지며 올라간다. */
  var GLBH = { id: '', inst: null, wrap: null, req: 0, failed: {}, height: 1.46 };
  var GLB_DIR = 'assets/pokopia_models/';
  /* 기술 변신 종류 → 모델 이름(성별 접미사 _girl 은 따로 붙인다) */
  /* 변신 종류 → GLB 모델(성별 접미사 _girl 은 04~09·17 에만 붙는다) */
  var GLB_SKILL = {
    water: '04_water', leaf: '05_vine', cut: '06_cut', rock: '07_punch', dig: '08_dig',
    strength: '09_strength', surf: '10_surf', glide: '11_glide', roll: '12_roll',
    magnet: '13_magnet', dive: '14_dive', jump: '15_jump', crate: '16_crate',
    absorb: '17_absorb', waterfall: '18_waterfall'
  };
  /* 남/녀 두 벌이 없는 공용 모델 */
  var GLB_NOSEX = { '10_surf': 1, '11_glide': 1, '12_roll': 1, '13_magnet': 1, '14_dive': 1, '15_jump': 1, '16_crate': 1, '18_waterfall': 1 };
  var GLB_CLIP = {
    idle: 'Idle', walk: 'Walk', run: 'Run', bike: 'Run', swim: 'Walk', dive: 'Walk',
    carry: 'Walk', jump: 'Jump', craft: 'Skill', water: 'Skill', sit: 'Idle'
  };
  function glbGenderGirl() { return PS.gender !== '남'; }
  /* 26차 — 물 위 이동형은 한 번 물에 닿으면 잠깐 유지한다.
     물가·얕은 여울을 지날 때 물 타일과 땅 타일이 한 프레임씩 오가며
     수상형과 기본형이 깜빡이던 문제를 막는다. */
  /* 34차 — 수상이동형 유지 상태를 '단일 상태(WATER_MODE)'로 바꿨다.
     30·31차의 깜빡임은 두 가지가 서로 다른 시간을 쓰고 있어서 생겼다.
       · updatePlayer: 확실한 육지가 아니면 drySince 유예를 50초로 잡아 둠
       · heroFormId(waterFormOn): 물에서 나온 뒤 1.5초만 지나면 false → 기본형
     그래서 모래 물가(SAND)·물가(SHORE)를 스치기만 해도 1.5초 뒤 모델이 기본형으로
     튀었다가, 다시 물로 들어가면 수상이동형으로 돌아오는 깜빡임이 계속 났다.
     이제는 '물에 들어간 순간 켜지고, 확실한 육지로 올라와 backToLandForm()이 실행될
     때만 꺼지는' 한 가지 상태만 본다. 물가·모래톱·얕은 물은 이 상태를 끊지 않는다. */
  const WATER_LATCH = { t: 0, on: false };
  function waterFormOn() {
    if (P.swimming || P.diving) return true;
    return !!WATER_LATCH.on;
  }
  function setWaterMode(on) {
    WATER_LATCH.on = !!on;
    WATER_LATCH.t = on ? performance.now() : 0;
    return WATER_LATCH.on;
  }
  /* 34차 — 공중 이동 변신형(활공 11_glide · 자석 13_magnet).
     이 두 변신 중에는 물 타일로 들어가도 수영·수상이동으로 바뀌지 않고
     수면 위 공중 높이로 떠서 바다·강·호수를 건넌다. */
  var AIR_FORMS = { glide: 1, magnet: 1 };
  var AIR_ALT = 1.45;                       /* 수면 위로 떠 있는 높이 */
  function airFormKind() {
    try { return (TFX.kind && AIR_FORMS[TFX.kind] && TFX.target > 0) ? TFX.kind : null; } catch (e) { return null; }
  }
  function airFormOn() { return !!airFormKind(); }
  /* 수상이동·잠수 스킬을 배우기 전에는 사람 모습으로 헤엄치고 잠수한다 */
  function waterSkillOn() { try { return !!learned().surf; } catch (e) { return false; } }
  function diveSkillOn() { try { return !!learned().dive; } catch (e) { return false; } }
  function baseHeroId() { return glbGenderGirl() ? '02_girl' : '01_boy'; }
  function glbTargetId() {
    if (dittoFormOn()) return '03_blob';
    /* 30차 — 물속 이동 모습은 '물 기술을 배웠는지'로 정한다.
       · 🫧 잠수 버튼으로 잠수 중이고 잠수(14_dive)를 배웠으면 → 잠수형
       · 물 위(수영·수상이동)이고 수상이동(10_surf)을 배웠으면 → 수상이동형
       · 못 배웠으면 사람(01_boy/02_girl)이 눕혀 헤엄치고 잠수하는 자세(glbWaterPose)
       · 육지로 올라오면 24차 규칙대로 성별 기본형
       기술 변신은 '기술창에서 직접 고른 기술'일 때만 건다(27차 규칙 유지). */
    /* 34차 — 활공·자석 변신 중에는 물 위에서도 그 변신 모습 그대로 난다 */
    var air0 = airFormKind();
    if (air0) return GLB_SKILL[air0];
    if (P.diving) return diveSkillOn() ? '14_dive' : baseHeroId();
    if (P.swimming || waterFormOn()) return waterSkillOn() ? '10_surf' : baseHeroId();
    if (TFX.kind && TFX.target > 0) {
      /* 37차 — 수상이동·잠수 모습은 '물 위/물가'에서만. 육지에서 기술창으로 수상이동을 골라도
         땅 위를 라프라스 탄 모습으로 걸어다니지 않는다(기본형 유지). */
      if (TFX.kind === 'surf' || TFX.kind === 'dive') return baseHeroId();
      var base = GLB_SKILL[TFX.kind];
      if (base) return base + ((!GLB_NOSEX[base] && glbGenderGirl()) ? '_girl' : '');
    }
    return baseHeroId();
  }
  /* models.json(리비전 163) — 파일 이름·성별 매핑과 이동 클립 정보를 그대로 읽어 쓴다 */
  var GLBMETA = { ready: false, req: null, byId: {}, clips: {} };
  function loadGlbMeta() {
    if (GLBMETA.req) return GLBMETA.req;
    GLBMETA.req = fetch(GLB_DIR + 'models.json', { cache: 'force-cache' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        (j && j.models ? j.models : []).forEach(function (m) {
          var f = String(m.file || '').replace(/^models\//, '');
          var id = f.replace(/\.glb$/i, '');
          if (!id) return;
          GLBMETA.byId[id] = f;
          if (m.movementClips) GLBMETA.clips[id] = m.movementClips;
        });
        GLBMETA.ready = true;
        return GLBMETA;
      }).catch(function () { GLBMETA.ready = true; return GLBMETA; });
    return GLBMETA.req;
  }
  function glbUrl(id) {
    /* 기본형·공용형은 이름 그대로, 기술형은 성별 접미사가 이름에 포함된다 */
    return GLB_DIR + (GLBMETA.byId[id] || (id + '.glb'));
  }
  function glbWrap() {
    if (!playerObj) return null;
    if (!GLBH.wrap || GLBH.wrap.parent !== playerObj) {
      GLBH.wrap = new THREE.Group();
      GLBH.wrap.name = 'glbhero';
      GLBH.wrap.userData.keep = true;
      playerObj.add(GLBH.wrap);
    }
    return GLBH.wrap;
  }
  function procHide(hide) {
    if (!playerObj) return;
    playerObj.children.forEach(function (c) {
      if (c === GLBH.wrap || (c.userData && c.userData.keep)) return;
      if (c === DITTO_BLOB) { c.visible = !hide && dittoFormOn(); return; }
      c.visible = !hide && !dittoFormOn();
    });
  }
  function glbPlayMode(mode) {
    var inst = GLBH.inst;
    if (!inst) return;
    /* 31차 — 제스쳐는 클립 대신 관절 포즈로 얹는다(걷기·대기 클립 위에) */
    if (inst.pose) { try { inst.pose(P.emoteHold || null); } catch (e0) { } }
    var mv = GLBMETA.clips[GLBH.id] || null;
    var name = null;
    /* 공용 변신형(수상·구르기·활공·잠수)은 제자리 이동 클립을 쓴다 —
       원본 이동 클립은 모델 자체가 앞으로 나가므로 쓰지 않는다(미끄러짐 방지) */
    if (mv && mv.inPlace && (mode === 'idle' || mode === 'walk' || mode === 'run' || mode === 'swim' || mode === 'dive')) name = mv.inPlace;
    /* 27차 — 사람 모델로 헤엄칠 때는 Walk 클립 대신 Idle 위에 절차 젓기를 얹는다 */
    if (!name && (mode === 'swim' || mode === 'dive') && /^0[12]_/.test(String(GLBH.id || ''))) name = 'Idle';
    if (!name) name = GLB_CLIP[mode] || 'Idle';
    try { inst.play(name); } catch (e) { }
  }
  function syncGlbHero() {
    if (!playerObj || !G || G.fallback || !window.GLBCHAR) return;
    if (!GLBMETA.req) loadGlbMeta();
    var id = glbTargetId();
    var wrap = glbWrap();
    if (!wrap) return;
    /* 36차 — 수상이동형(10_surf)은 GLB 인스턴스(관절·클립·재질 장식)로 만들지 않는다.
       전용 고정 리그(SURF_RIG)만 보여 주고, 기본형 랩은 숨긴다(한 프레임도 섞이지 않게). */
    if (id === '10_surf') {
      ensureSurfRig();
      if (!SURF.failed) {
        if (wrap.visible) wrap.visible = false;
        procHide(true);
        return;
      }
      id = baseHeroId();          /* 굽기·로드 실패 → 평소 GLB 기본형으로(캐릭터가 사라지지 않게) */
    }
    if (GLBH.inst && GLBH.id === id) {
      wrap.visible = true;
      procHide(true);
      return;
    }
    if (GLBH.failed[id]) {           /* 이 모델을 못 불러왔으면 절차 캐릭터로 */
      if (GLBH.inst) { GLBH.inst.dispose(); GLBH.inst = null; }
      GLBH.id = '';
      if (wrap) wrap.visible = false;
      procHide(false);
      return;
    }
    var token = ++GLBH.req;
    GLBCHAR.load(glbUrl(id), THREE, { fit: true, height: GLBH.height, toon: E3D.toon }).then(function (src) {
      if (token !== GLBH.req) return;
      if (!playerObj) return;
      var inst = GLBCHAR.instance(src, THREE);
      inst.group.traverse(function (o) {
        if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.receiveShadow = false; }
      });
      if (GLBH.inst) GLBH.inst.dispose();
      glbWrap().add(inst.group);
      GLBH.inst = inst; GLBH.id = id;
      try { applyHeroHair(); } catch (e) { }
      try { applyGlbEquips(); } catch (e) { }
      glbWrap().visible = true;
      procHide(true);
      inst.play(GLB_CLIP[P.mode] || 'Idle');
      try { syncHeld3D(); } catch (e) { }
    }).catch(function (e) {
      GLBH.failed[id] = 1;
      try { console.warn('poko glb', id, e && e.message); } catch (x) { }
      if (token === GLBH.req) { if (GLBH.inst) { GLBH.inst.dispose(); GLBH.inst = null; } GLBH.id = ''; if (GLBH.wrap) GLBH.wrap.visible = false; procHide(false); }
    });
  }
  function prefetchGlbBase() {
    if (!window.GLBCHAR) return;
    loadGlbMeta();
    ['01_boy', '02_girl', '03_blob'].forEach(function (id) {
      GLBCHAR.load(glbUrl(id), THREE, { fit: true, height: GLBH.height, toon: E3D.toon, pin: true }).catch(function () { });
    });
    /* 36차 — 수상이동형 고정 리그는 미리 한 번 구워 둔다(바다에 처음 들어갈 때 끊김이 없게) */
    var warmSurf = function () { try { ensureSurfRig(); } catch (e) { } };
    if (window.requestIdleCallback) { try { requestIdleCallback(warmSurf, { timeout: 6000 }); } catch (e) { setTimeout(warmSurf, 3500); } }
    else setTimeout(warmSurf, 3500);
    prewarmGlbAll();
  }

  /* ══════════ 36차 — 수상이동형(10_surf) 전용 '고정 리그(SURF_RIG)' ══════════
     사용자: "수상이동형은 3d모델의 모양만 가져다 쓰고 니가 전부 다 다시 만들어서라도 깜박임 좀 없애"
     · 10_surf 는 108메시·48재질·관절 245개의 SkinnedMesh 다. GLBH(공용 GLB 주인공) 경로에서
       클립 재생·머리색/옷 재질 장식·모델 교체가 한 프레임이라도 엇갈리면 몸의 일부가 사라지거나
       기본형이 스치며 깜박였다.
     · 그래서 10_surf 는 GLBH 경로에서 완전히 빼고, 딱 한 번 구운(bake) 정적 리그 하나만 쓴다.
       - syncGlbHero: id==='10_surf' 면 GLB 를 만들지 않고 이 리그만 보여 준다
       - glbPlayMode/inst.play/applyHeroHair/applyGlbEquips 는 이 리그를 건드리지 않는다
       - 모든 하위 메시 frustumCulled=false · visible=true 고정, 매 프레임 재확인
       - 물 위에서는 리그 전체만 상하 부양·기울임(bobbing) */
  var SURF = {
    rig: null, list: [], req: 0, ready: false, failed: false, t: 0,
    frames: 0, wanted: 0, missing: 0, hidden: 0, repaired: 0, flips: 0, bakeMs: 0, verts: 0,
    parts: null, lastFin: null, log: []
  };
  /* 37차 — 수상이동형에서 살릴 부분과 지느러미 회전축.
     모델(10_surf)에는 'Transformed aquatic character'(물 포켓몬 본체)와
     'Character before aquatic transformation'·'Male/Female before surf'(사람 몸·팔·다리·신발),
     'Water transformation ring'(변신 링)이 같이 들어 있다.
     → 본체만 남기고 사람 몸은 굽지 않으며, 앞지느러미·꼬리·머리지느러미는
       각자의 뿌리를 회전축으로 분리해 물결에 맞춰 흔든다. */
  var SURF_KEEP = /Transformed aquatic character/i;
  var SURF_SKIP = /Water transformation ring|before (aquatic transformation|surf)/i;
  var SURF_PIVOTS = [
    { name: 'finL', re: /Left paddle fin/i, anchor: { x: 'max', y: 'mid', z: 'mid' } },
    { name: 'finR', re: /Right paddle fin/i, anchor: { x: 'min', y: 'mid', z: 'mid' } },
    { name: 'tail', re: /Water mount tail/i, anchor: { x: 'mid', y: 'mid', z: 'max' } },
    { name: 'headL', re: /Left rounded head fin/i, anchor: { x: 'max', y: 'min', z: 'mid' } },
    { name: 'headR', re: /Right rounded head fin/i, anchor: { x: 'min', y: 'min', z: 'mid' } }
  ];
  function surfWant() { return glbTargetId() === '10_surf'; }
  /* 세계를 나갔다 들어오면 playerObj 가 새로 만들어지므로, 고정 리그도 새로 붙인다 */
  function surfReset() {
    try { if (SURF.rig && SURF.rig.parent) SURF.rig.parent.remove(SURF.rig); } catch (e) { }
    SURF.rig = null; SURF.list = []; SURF.ready = false; SURF.req = 0; SURF.failed = false;
    SURF.parts = null; SURF.lastFin = null;
    SURF.frames = SURF.wanted = SURF.missing = SURF.hidden = SURF.repaired = SURF.flips = 0;
    SURF.log = [];
  }
  function surfMark(tag) {
    try {
      SURF.log.push(tag + '@' + Math.round(performance.now()));
      if (SURF.log.length > 60) SURF.log.shift();
    } catch (e) { }
  }
  function ensureSurfRig() {
    if (SURF.rig || SURF.req || SURF.failed || !window.GLBCHAR || !playerObj) return;
    var token = ++SURF.req;
    surfMark('load');
    GLBCHAR.load(glbUrl('10_surf'), THREE, { fit: true, height: GLBH.height, toon: E3D.toon, pin: true, keep: 40 })
      .then(function (src) {
        if (token !== SURF.req || !playerObj) return;
        var rig = GLBCHAR.staticRig(src, THREE, {
          clip: 'SurfInPlaceLoop', time: 0.35, name: 'SURF_RIG',
          keepPath: SURF_KEEP, skipPath: SURF_SKIP, pivots: SURF_PIVOTS
        });
        var list = [];
        rig.traverse(function (o) {
          if (!(o.isMesh || o.isSkinnedMesh)) return;
          o.frustumCulled = false; o.visible = true;
          o.castShadow = true; o.receiveShadow = false;
          list.push(o);
        });
        if (!list.length) throw new Error('no mesh');
        var verts = 0;
        list.forEach(function (m) { verts += (m.geometry && m.geometry.attributes.position ? m.geometry.attributes.position.count : 0); });
        SURF.list = list; SURF.verts = verts; SURF.bakeMs = rig.userData.bakeMs || 0;
        SURF.parts = rig.userData.parts || null;
        try { surfTint(rig); } catch (e) { }
        rig.userData.keep = true;
        rig.visible = false;
        playerObj.add(rig);
        SURF.rig = rig; SURF.ready = true;
        surfMark('ready:' + list.length + 'm/' + verts + 'v/' + SURF.bakeMs + 'ms');
        surfTick(0);
      }).catch(function (e) {
        SURF.failed = true;
        surfMark('fail');
        try { console.warn('poko surf rig', e && e.message); } catch (x) { }
      });
  }
  /* 머리색·옷 색은 리그를 만들 때 딱 한 번만 입힌다 — 그 뒤로 재질을 다시 만지지 않는다 */
  function surfTint(rig) {
    var eq = PS.equipped || {};
    var topHex = (eq.set && eq.set.color) || (eq.top && eq.top.color) || null;
    var botHex = (eq.set && eq.set.color) || (eq.bottom && eq.bottom.color) || null;
    function apply(m, hex) {
      if (!m || !m.color || !hex) return;
      try {
        var col = new THREE.Color(hex);
        var base = new THREE.Color(m.color.getHex());
        var lum = 0.299 * base.r + 0.587 * base.g + 0.114 * base.b;
        var k = Math.min(1.3, Math.max(0.7, lum / 0.42));
        m.color.setRGB(col.r * k, col.g * k, col.b * k);
        m.needsUpdate = true;
      } catch (e) { }
    }
    rig.traverse(function (o) {
      if (!(o.isMesh || o.isSkinnedMesh)) return;
      var ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach(function (m) {
        var u = m && m.userData;
        if (!u) return;
        if (u.hair) apply(m, PS.hairColor);
        else if (u.part === 'top') apply(m, topHex);
        else if (u.part === 'bottom') apply(m, botHex);
        else if (u.part === 'shoe') apply(m, eq.shoes && eq.shoes.color);
      });
    });
  }
  /* 매 프레임 — 보여야 할 때는 '보이는 상태'를 강제로 유지하고, 부양·기울임만 준다 */
  function surfTick(dt) {
    if (!playerObj) return;
    SURF.frames++;
    var want = surfWant();
    if (want) {
      SURF.wanted++;
      if (!SURF.ready && !SURF.failed) ensureSurfRig();
    }
    var rig = SURF.rig;
    /* 36차 — 세계를 다시 만들면 리그의 부모(playerObj)가 사라진다. 그대로 두면
       '보이지 않는 곳에 붙은 리그'를 켜기만 해서 수상이동형이 안 보인다 → 스스로 복구한다. */
    if (rig && rig.parent !== playerObj) { surfReset(); rig = SURF.rig; }
    if (!rig) return;
    var vis = !!(want && SURF.ready && !SURF.failed);
    if (want && !vis) SURF.missing++;
    if (rig.visible !== vis) {
      rig.visible = vis;
      if (vis) SURF.flips++;
      surfMark(vis ? 'show' : 'hide');
    }
    if (!vis) return;
    /* GLB 주인공 랩(기본형·기술형)은 이때 절대 보이면 안 된다 */
    if (GLBH.wrap && GLBH.wrap.visible) { GLBH.wrap.visible = false; SURF.repaired++; }
    var list = SURF.list;
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.frustumCulled) { m.frustumCulled = false; SURF.repaired++; }
      if (!m.visible) { m.visible = true; SURF.hidden++; }
    }
    SURF.t += (dt || 0);
    rig.position.y = Math.sin(SURF.t * 2.1) * 0.05;
    rig.rotation.z = Math.sin(SURF.t * 1.3) * 0.045;
    rig.rotation.x = Math.sin(SURF.t * 1.7) * 0.025;
    /* 37차 — 지느러미·꼬리 유영 애니메이션 (정적 메시 + 피벗 회전 → 깜박임 0%).
       앞지느러미는 노 젓듯 상하+앞뒤로, 꼬리지느러미는 좌우로 크게 흔든다.
       가만히 있을 때는 느리고 작게, 움직일 때는 빠르고 크게. */
    var pt = SURF.parts;
    if (pt) {
      var moving = !!(P.swimming || P.target || Math.abs(P.vx || 0) + Math.abs(P.vz || 0) > 0.15);
      var amp = moving ? 1 : 0.45;
      var sp = moving ? 1.25 : 0.82;
      var t2 = SURF.t * 3.2 * sp;
      if (pt.finL) {
        pt.finL.rotation.z = Math.sin(t2) * 0.30 * amp;
        pt.finL.rotation.y = Math.sin(t2 + 0.55) * 0.20 * amp;
      }
      if (pt.finR) {
        pt.finR.rotation.z = -Math.sin(t2) * 0.30 * amp;
        pt.finR.rotation.y = -Math.sin(t2 + 0.55) * 0.20 * amp;
      }
      if (pt.tail) {
        pt.tail.rotation.y = Math.sin(SURF.t * 2.3 * sp) * 0.36 * amp;
        pt.tail.rotation.x = Math.sin(SURF.t * 1.7 * sp + 1.1) * 0.14 * amp;
      }
      if (pt.headL) pt.headL.rotation.z = Math.sin(t2 + 1.2) * 0.10 * amp;
      if (pt.headR) pt.headR.rotation.z = -Math.sin(t2 + 1.2) * 0.10 * amp;
      SURF.lastFin = { finLZ: pt.finL ? pt.finL.rotation.z : 0, tailY: pt.tail ? pt.tail.rotation.y : 0 };
    }
  }

  /* ── 24차 · 변신 GLB 미리 준비(prewarm) ─────────────────────────────
     수상형(10_surf)은 108메시·48재질이라 첫 변신 때 내려받기·파싱·구축·셰이더 컴파일이
     한 프레임에 몰려 잠깐 끊겼다. 포코피아에 들어온 뒤 노는 시간(requestIdleCallback,
     없으면 setTimeout)에 하나씩 미리 만들어 두고 화면 밖에서 한 번 그려 셰이더까지 데운다. */
  var GLB_WARM = { on: false, done: 0 };
  function glbWarmList() {
    var g = glbGenderGirl() ? '_girl' : '';
    /* 물놀이 3종 중 수상이동형(10_surf)은 36차부터 전용 고정 리그로 따로 만들고,
       나머지 둘 + 가장 많이 쓰는 기술 변신 4종(현재 성별)만 미리 만든다 */
    var list = ['11_glide', '14_dive'];
    ['04_water', '05_vine', '06_cut', '07_punch'].forEach(function (b) { list.push(b + g); });
    return list;
  }
  function warmGlbOne(src) {
    try {
      var inst = GLBCHAR.instance(src, THREE);
      if (G && G.scene && G.camera) {
        inst.group.position.set(0, -80, 0);          /* 땅속 멀리 — 화면에 안 보이게 */
        G.scene.add(inst.group);
        try { if (G.renderer && G.renderer.compile) G.renderer.compile(G.scene, G.camera); } catch (e) { }
        G.scene.remove(inst.group);
      }
      inst.dispose();
    } catch (e) { }
  }
  function prewarmGlbAll() {
    if (GLB_WARM.on || !window.GLBCHAR) return;
    GLB_WARM.on = true;
    var list = glbWarmList(), i = 0;
    function sched(fn) {
      var go = function () { setTimeout(fn, 60); };
      if (window.requestIdleCallback) { try { requestIdleCallback(go, { timeout: 3000 }); return; } catch (e) { } }
      setTimeout(go, 1200);
    }
    function next() {
      if (!window.GLBCHAR || i >= list.length) return;
      var id = list[i++];
      GLBCHAR.load(glbUrl(id), THREE, { fit: true, height: GLBH.height, toon: E3D.toon, keep: 40 })
        .then(function (src) { warmGlbOne(src); GLB_WARM.done++; })
        .catch(function () { })
        .then(function () { setTimeout(function () { sched(next); }, 700); });   /* 한 번에 몰아 만들지 않는다 */
    }
    sched(next);
  }

  /* ── 변신 링 효과: 보라(#a855f7)·하늘색(#38bdf8) 이중 토러스 + 반짝이 ── */
  var TF_RINGS = [];
  function spawnTfRings(opt) {
    if (!playerObj || !G || G.fallback) return;
    opt = opt || {};
    var grp = new THREE.Group();
    grp.position.set(0, 0.02, 0);
    var cols = [0x9B4DFF, 0x22C3FF];
    var list = [];
    cols.forEach(function (col, ci) {
      for (var k = 0; k < 2; k++) {
        /* k=0 선명한 색 고리, k=1 부드러운 발광 고리 */
        var glow = k === 1;
        var m = new THREE.MeshBasicMaterial({
          color: col, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false,
          blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending
        });
        var ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, glow ? 0.10 : 0.045, 8, 44), m);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.05 + ci * 0.03;
        ring.scale.setScalar(0.5);
        ring.visible = false;
        grp.add(ring);
        list.push({ mesh: ring, glow: glow, delay: ci * 0.12 + k * 0.10, dur: 0.82 + k * 0.2, y0: 0.04 + ci * 0.02, rise: 1.15 + ci * 0.35, spin: (k ? 1 : -1) * (1.2 + ci * 0.6) });
      }
    });
    /* 반짝이 — 위로 떠오르며 사라지는 작은 마름모 */
    var sparks = [];
    for (var i = 0; i < 18; i++) {
      var col2 = i % 2 ? 0x38BDF8 : 0xA855F7;
      var sm = new THREE.MeshBasicMaterial({ color: col2, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      var sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.035 + (i % 3) * 0.012, 0), sm);
      var a = (i / 18) * Math.PI * 2 + Math.random() * 0.3;
      var rad = 0.32 + Math.random() * 0.22;
      sp.position.set(Math.cos(a) * rad, 0.12 + Math.random() * 0.5, Math.sin(a) * rad);
      grp.add(sp);
      sparks.push({ mesh: sp, a: a, rad: rad, rise: 0.9 + Math.random() * 0.8, t0: Math.random() * 0.18 });
    }
    grp.userData = { keep: true, t: 0, t0: performance.now(), list: list, sparks: sparks, life: opt.life || 1.45 };
    playerObj.add(grp);
    TF_RINGS.push(grp);
    window.__ringprobe = function () {
      return TF_RINGS.map(function (g) { return { t: +g.userData.t.toFixed(2), life: g.userData.life, rings: g.userData.list.map(function (r) { return { y: +r.mesh.position.y.toFixed(2), s: +r.mesh.scale.x.toFixed(2), op: +r.mesh.material.opacity.toFixed(2), vis: r.mesh.visible }; }) }; });
    };
    if (TF_RINGS.length > 4) { var old = TF_RINGS.shift(); if (old.parent) old.parent.remove(old); }
    if (window.SND && SND.tap && opt.sound !== false) { try { SND.tap(); } catch (e) { } }
  }
  function updateTfRings(dt) {
    for (var i = TF_RINGS.length - 1; i >= 0; i--) {
      var g = TF_RINGS[i];
      var u = g.userData;
      /* 프레임이 느린 기기에서도 같은 속도로 퍼지도록 실제 시간으로 센다 */
      u.t = (performance.now() - u.t0) / 1000;
      for (var j = 0; j < u.list.length; j++) {
        var r = u.list[j];
        var p = (u.t - r.delay) / r.dur;
        if (p < 0) { r.mesh.visible = false; continue; }
        if (p > 1) { r.mesh.visible = false; continue; }
        r.mesh.visible = true;
        var s = 0.5 + p * 2.3;
        r.mesh.scale.setScalar(s);
        r.mesh.position.y = r.y0 + p * r.rise;
        r.mesh.rotation.z = u.t * r.spin;
        r.mesh.material.opacity = (1 - p) * (p < 0.15 ? p / 0.15 : 1) * (r.glow ? 0.38 : 1.0);
      }
      for (var k = 0; k < u.sparks.length; k++) {
        var s2 = u.sparks[k];
        var q = (u.t - s2.t0) / Math.max(0.5, u.life - 0.2);
        if (q < 0) { s2.mesh.visible = false; continue; }
        if (q > 1) { s2.mesh.visible = false; continue; }
        s2.mesh.visible = true;
        var rr = s2.rad * (1 + q * 0.5);
        s2.mesh.position.set(Math.cos(s2.a + u.t * 1.2) * rr, 0.12 + q * s2.rise, Math.sin(s2.a + u.t * 1.2) * rr);
        s2.mesh.material.opacity = (1 - q) * 0.9;
        s2.mesh.rotation.y = u.t * 4; s2.mesh.rotation.x = u.t * 3;
      }
      if (u.t >= u.life) {
        if (g.parent) g.parent.remove(g);
        try { g.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } catch (e) { }
        TF_RINGS.splice(i, 1);
      }
    }
  }

  function applyDittoForm() {
    if (!playerObj) return;
    var on = dittoFormOn();
    var blob = ensureDittoBlob();
    /* 메타몽 모습일 때 사람 캐릭터의 몸통만 숨긴다 — playerObj 자체를 숨기면
       그 안에 붙인 메타몽까지 같이 사라져 캐릭터가 없어진다(예전 버그). */
    playerObj.children.forEach(function (c) {
      if (c === blob || c === GLBH.wrap || (c.userData && c.userData.keep)) return;
      c.visible = !on;
    });
    if (blob) { blob.visible = on; blob.userData.bobT = 0; }
    if (on) { dittoState().skill = null; TFX.persist = false; hideTransform(true); }
    syncGlbHero();
    syncHeroPortrait();
    updateHUD();
  }
  /* 🟣 메타몽 변신 버튼
     · 기술 변신 모드(기술창에서 '사용'을 누른 상태)이면 → 사람 모습으로 돌아온다(기술 변신 해제)
     · 그 밖에는 사람 ↔ 메타몽 본모습을 오간다. */
  function toggleDitto() {
    var d = dittoState();
    if (d.skill || TFX.kind || (!P.swimming && !P.diving && WATER_LATCH.on)) {
      var was = d.skill;
      d.skill = null;
      TFX.persist = false;
      hideTransform(true);
      /* 35차 — 물가·모래톱에서 🟣 를 누르면 수상이동 외형도 함께 풀어 기본형으로 돌아온다
         (물속에서는 이 버튼이 숨겨져 있다) */
      if (!P.swimming && !P.diving) { setWaterMode(false); P.waterT = 0; P.drySince = 0; P.wasWet = false; }
      d.form = 'human';
      applyDittoForm(); saveState();
      spawnTfRings();
      /* 24차 — 기술 변신을 풀면 지금 성별의 기본형(남 01_boy / 여 02_girl)으로 돌아온다 */
      var who = (PS.gender === '남') ? '👦 남자' : '👧 여자';
      toast('🧑 ' + who + ' 주인공 기본 모습으로 돌아왔어요' + (was ? ' — ' + (SKILL_DEF[was] ? SKILL_DEF[was].name : '기술') + ' 변신을 풀었어요' : ''));
      return;
    }
    d.form = d.form === 'ditto' ? 'human' : 'ditto';
    applyDittoForm(); saveState();
    spawnTfRings();
    toast(d.form === 'ditto' ? '🟣 메타몽 본모습 — 다시 사람으로 변신할 수 있어요' : '🧑 메타몽이 사람 모습으로 변신했어요!');
  }

  /* ══════════ 기술·능력 변신 연출 ══════════     배운 기술을 쓰면 메타몽이 몸의 일부를 그 기술의 포켓몬처럼 바꾼다.
     풀=머리·팔의 잎과 덩굴 / 물=등지느러미·물갈퀴 / 바위=거대 바위 주먹 /
     불꽃=머리 불꽃 / 전기=벼락 더듬이 / 활공=등의 날개 / 순간이동=몸을 두른 별빛 고리 */
  var TFX = { kind: null, t: 0, hold: 0, until: 0, amp: 0, target: 0, rig: null, burst: null };
  /* 기술 변신 종류 → 이것을 배워야 변신할 수 있는 기술들 */
  var FX_NEED = {
    water: ['water'], surf: ['surf'], dive: ['dive'], waterfall: ['waterfall'], leaf: ['leaf'], fire: ['fire'],
    rock: ['crush', 'build', 'till'], electric: ['power'], spark: ['teleport'], wing: ['glide'],
    dig: ['till'], cut: ['cut'], strength: ['strength'], roll: ['roll'], magnet: ['magnet'],
    glide: ['glide'], jump: ['jump'], crate: ['crate'], absorb: ['absorb']
  };
  var TFX_DEF = {
    leaf: { label: '잎날리기', icon: '🍃' },
    water: { label: '물대포', icon: '💧' },
    fire: { label: '불꽃', icon: '🔥' },
    rock: { label: '바위 주먹', icon: '🪨' },
    electric: { label: '전기', icon: '⚡' },
    wing: { label: '활공', icon: '🪶' },
    spark: { label: '순간이동', icon: '✨' },
    surf: { label: '수상이동', icon: '🌊' },
    dive: { label: '잠수', icon: '🫧' },
    dig: { label: '땅고르기', icon: '🪏' },
    cut: { label: '풀베기', icon: '🪓' },
    strength: { label: '괴력', icon: '💪' },
    roll: { label: '구르기', icon: '🌀' },
    magnet: { label: '자석', icon: '🧲' },
    glide: { label: '활공', icon: '🪶' },
    jump: { label: '도약', icon: '🦘' },
    crate: { label: '상자변신', icon: '📦' },
    absorb: { label: '액체흡입', icon: '🧽' },
    waterfall: { label: '폭포오르기', icon: '🏞️' }
  };
  function ensureTransformRig(ch) {
    ch = ch || playerChar;
    if (!ch || ch !== playerChar || !ch.parts || !ch.parts.head) return TFX.rig;
    if (TFX.rig && TFX.rig.ch === ch && TFX.rig.head && TFX.rig.head.parent) return TFX.rig;
    var rig = { ch: ch, head: null, back: null, hands: [], items: [] };
    var P2 = ch.parts;
    var white = new THREE.MeshToonMaterial({ color: 0xFFFFFF });
    var leafG = new THREE.MeshToonMaterial({ color: 0x5FBF4A });
    var leafD = new THREE.MeshToonMaterial({ color: 0x3E8F38 });
    var waterG = new THREE.MeshToonMaterial({ color: 0x5EC4F2 });
    var waterD = new THREE.MeshToonMaterial({ color: 0x2E86C8 });
    var rockG = new THREE.MeshToonMaterial({ color: 0x9A9488 });
    var rockD = new THREE.MeshToonMaterial({ color: 0x7A7468 });
    var fireG = new THREE.MeshToonMaterial({ color: 0xF2762E });
    var fireY = new THREE.MeshToonMaterial({ color: 0xFFD44F });
    var sparkG = new THREE.MeshBasicMaterial({ color: 0xFFE9A8 });
    var wingG = new THREE.MeshToonMaterial({ color: 0xF6FBFF });
    function item(kind, parent, obj) {
      obj.userData.fxKind = kind;
      obj.userData.fxBase = obj.scale.clone();
      obj.visible = false;
      if (parent) parent.add(obj);
      rig.items.push(obj);
      return obj;
    }
    /* 머리 장식 */
    var head = new THREE.Group(); P2.head.add(head); rig.head = head;
    var leafCrown = new THREE.Group();
    for (var i = 0; i < 5; i++) {
      var a = (i / 5) * Math.PI * 2;
      var lf = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.17, 5), i % 2 ? leafD : leafG);
      lf.position.set(Math.cos(a) * 0.14, 0.17, Math.sin(a) * 0.12 - 0.02);
      lf.rotation.z = -Math.cos(a) * 0.9; lf.rotation.x = Math.sin(a) * 0.7;
      leafCrown.add(lf);
    }
    item('leaf', head, leafCrown);
    var waterFin = new THREE.Group();
    var fin = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 4), waterG);
    fin.position.set(0, 0.20, -0.02); fin.scale.z = 0.45; waterFin.add(fin);
    item('water', head, waterFin);
    var fireCrest = new THREE.Group();
    [[-0.06, 0.16, 0.9], [0.02, 0.22, 1.15], [0.09, 0.14, 0.8]].forEach(function (f) {
      var fl = new THREE.Mesh(new THREE.ConeGeometry(0.055, f[1], 6), f[2] > 1 ? fireY : fireG);
      fl.position.set(f[0], 0.15 + f[1] / 2, 0.02); fireCrest.add(fl);
    });
    item('fire', head, fireCrest);
    var eAnt = new THREE.Group();
    [-1, 1].forEach(function (s) {
      var rod = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.13, 0.02), sparkG);
      rod.position.set(s * 0.08, 0.20, 0.02); rod.rotation.z = s * 0.35; eAnt.add(rod);
      var bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), sparkG);
      bolt.position.set(s * 0.11, 0.28, 0.02); eAnt.add(bolt);
    });
    item('electric', head, eAnt);
    /* 등·허리 */
    var bodyG = P2.torso ? P2.torso.parent : null;
    if (bodyG) {
      var back = new THREE.Group(); bodyG.add(back); rig.back = back;
      var dorsal = new THREE.Group();
      var df = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.30, 4), waterD);
      df.position.set(0, 1.00, -0.10); df.rotation.x = 0.5; df.scale.z = 0.35; dorsal.add(df);
      var tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.30, 4), waterG);
      tail.position.set(0, 0.80, -0.13); tail.rotation.x = Math.PI / 2; tail.scale.z = 0.3; dorsal.add(tail);
      item('water', back, dorsal);
      var wings = new THREE.Group();
      [-1, 1].forEach(function (s) {
        var w = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 4), wingG);
        w.position.set(s * 0.18, 1.00, -0.12);
        w.rotation.z = s * 1.05; w.rotation.x = -0.25; w.scale.y = 1.0; w.scale.z = 0.18;
        wings.add(w);
      });
      item('wing', back, wings);
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 6, 30), new THREE.MeshBasicMaterial({ color: 0xD8B0FF, transparent: true, opacity: 0.9 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.60; item('spark', back, ring);
      var aura = new THREE.Mesh(new THREE.RingGeometry(0.30, 0.42, 26), new THREE.MeshBasicMaterial({ color: 0xFFC46A, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
      aura.rotation.x = -Math.PI / 2; aura.position.y = 0.04; item('fire', back, aura);
      var eAura = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.02, 5, 26), sparkG);
      eAura.rotation.x = Math.PI / 2; eAura.position.y = 1.06; item('electric', back, eAura);
    }
    /* 손 — 바위 주먹·물갈퀴·덩굴 */
    [P2.handL, P2.handR].forEach(function (hand, hi) {
      if (!hand) return;
      var s = hi === 0 ? -1 : 1;
      var hg = new THREE.Group(); hand.add(hg); rig.hands.push(hg);
      var fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.115, 0), rockD);
      fist.position.set(0, -0.02, 0.02); fist.scale.set(1.1, 1.0, 1.1); item('rock', hg, fist);
      var knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), rockG);
      knuckle.position.set(0, 0.06, 0.02); item('rock', hg, knuckle);
      var web = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), waterG);
      web.position.set(0, -0.02, 0.02); web.scale.set(1.3, 0.35, 1.0); item('water', hg, web);
      var vine = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.018, 5, 12), leafD);
      vine.rotation.x = Math.PI / 2; vine.position.y = 0.02; item('leaf', hg, vine);
      var lf2 = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 4), leafG);
      lf2.position.set(s * 0.05, 0.06, 0.04); lf2.rotation.z = s * 0.7; item('leaf', hg, lf2);
    });
    TFX.rig = rig;
    return rig;
  }
  function applyTransformScale(instant) {
    var rig = TFX.rig;
    if (!rig) return;
    var amp = instant ? 1 : TFX.amp;
    rig.items.forEach(function (obj) {
      var on = obj.userData.fxKind === TFX.kind;
      if (!on) {
        if (obj.visible) obj.scale.set(0.001, 0.001, 0.001);
        obj.visible = false;
        return;
      }
      obj.visible = true;
      var b = obj.userData.fxBase;
      obj.scale.set(b.x * amp, b.y * amp, b.z * amp);
    });
  }
  function showTransform(kind, holdSec, persist) {
    if (!TFX_DEF[kind]) return;
    /* 24차 — 기술 변신은 그 기술을 배운 뒤에만. (수영·잠수 중 물 모습은 이동 모습이라 예외) */
    if (!(P.swimming || P.diving)) {
      var need = FX_NEED[kind];
      if (need && need.length) {
        var L0 = learned(), has = need.some(function (k) { return !!L0[k]; });
        if (!has) {
          var nm = need.map(function (k) { return (SKILL_DEF[k] ? SKILL_DEF[k].name : k); }).join('·');
          toast('🔒 ' + TFX_DEF[kind].label + ' 변신은 ' + nm + '을(를) 배운 뒤에 할 수 있어요 — 특기 포켓몬과 대화해 배워요');
          return;
        }
      }
    }
    ensureTransformRig();
    if (dittoFormOn()) return;   /* 메타몽 본모습일 때는 기술 변신을 겹치지 않는다 */
    /* persist = 메타몽 변신 버튼을 누를 때까지 계속 유지(기술 변신 모드) */
    var sec = persist ? 0 : (holdSec == null ? 6 : holdSec);
    TFX.persist = !!persist;
    TFX.kind = kind; TFX.t = 0; TFX.hold = sec; TFX.until = persist ? 0 : performance.now() + sec * 1000; TFX.target = 1;
    if (TFX.amp < 0.15) TFX.amp = 0.15;
    applyTransformScale();
    updateFxBadge();
    if (!TFX.burst) {
      TFX.burst = new THREE.Mesh(new THREE.RingGeometry(0.10, 0.22, 24), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
      TFX.burst.rotation.x = -Math.PI / 2; TFX.burst.visible = false; TFX.burst.userData.keep = true;
      if (playerObj) playerObj.add(TFX.burst);
    }
    TFX.burst.userData.t = 0; TFX.burst.visible = true; TFX.burst.position.y = 0.05;
    /* 23차 — 변신 순간 보라·하늘색 이중 링 */
    spawnTfRings();
    syncGlbHero();
  }
  function persistTransform(kind, sec) {
    if (TFX.kind !== kind || !TFX.target) showTransform(kind, sec);
    else { TFX.persist = true; TFX.until = 0; TFX.hold = 0; }
  }
  function hideTransform(quiet) {
    TFX.persist = false;
    TFX.target = 0;
    TFX.until = 0;
    TFX.hold = 0;
    if (quiet) { TFX.kind = null; TFX.amp = 0; applyTransformScale(true); updateFxBadge(); }
    syncGlbHero();
  }
  function updateTransformFx(dt) {
    if (!TFX.rig) { ensureTransformRig(); }
    /* 유지 시간은 화면 프레임과 무관하게 실제 시간으로 센다(저사양에서도 6초) */
    if (TFX.until && !TFX.persist) {
      TFX.hold = Math.max(0, (TFX.until - performance.now()) / 1000);
      if (performance.now() >= TFX.until) { TFX.until = 0; TFX.hold = 0; TFX.target = 0; }
    }
    var speed = TFX.target > TFX.amp ? 12 : 7;
    TFX.amp += (TFX.target - TFX.amp) * Math.min(1, dt * speed);
    if (TFX.target === 0 && TFX.amp < 0.03) { TFX.amp = 0; TFX.kind = null; updateFxBadge(); }
    TFX.t += dt;
    if (TFX.rig) {
      var bob = Math.sin(TFX.t * 5.0) * 0.10;
      TFX.rig.items.forEach(function (obj) {
        if (!obj.visible) return;
        obj.rotation.y += dt * (obj.userData.fxKind === 'spark' ? 2.4 : 0.8);
        if (obj.userData.fxKind === 'wing') obj.rotation.z = Math.sin(TFX.t * 6) * 0.16;
        if (obj.userData.fxKind === 'fire') obj.position.y = bob * 0.05;
      });
      applyTransformScale();
    }
    if (TFX.burst && TFX.burst.visible) {
      TFX.burst.userData.t += dt;
      var bt = TFX.burst.userData.t / 0.55;
      if (bt >= 1) { TFX.burst.visible = false; }
      else {
        var sc = 0.6 + bt * 3.4;
        TFX.burst.scale.set(sc, sc, sc);
        TFX.burst.material.opacity = 0.85 * (1 - bt);
      }
    }
  }
  function updateFxBadge() {
    var b = document.getElementById('p3-fxbadge');
    if (!b) return;
    var d = TFX.kind ? TFX_DEF[TFX.kind] : null;
    var inWater = !!(P.swimming || P.diving);
    if (d && !inWater) {
      b.innerHTML = '<span class="ic">' + d.icon + '</span> 변신 · ' + d.label;
      b.classList.add('on');
    } else b.classList.remove('on');
  }

  /* ── 기술 습득 ── */
  /* 24차 — r163 GLB 25종 중 변신 모델 15종과 1:1로 맞춘 기술 목록
     04_water 물대포 · 05_vine 덩굴팔 · 06_cut 풀베기 · 07_punch 바위깨기 · 08_dig 땅고르기
     09_strength 괴력 · 10_surf 수상이동 · 11_glide 활공 · 12_roll 구르기 · 13_magnet 자석
     14_dive 잠수 · 15_jump 도약 · 16_crate 상자변신 · 17_absorb 액체흡입 · 18_waterfall 폭포오르기
     (+ 모델이 없는 불꽃·전기·순간이동은 연출만) */
  var SKILL_DEF = {
    leaf: { name: '덩굴팔', use: '정원 가꾸기', icon: '🍃', spec: '재배' },
    water: { name: '물대포', use: '식물 물주기', icon: '💧', spec: '급수' },
    surf: { name: '수상이동', use: '물 위 달리기', icon: '🌊', spec: '급수' },
    dive: { name: '잠수', use: '물속 깊이 잠수', icon: '🫧', spec: '급수' },
    waterfall: { name: '폭포오르기', use: '폭포 타기', icon: '🏞️', spec: '급수' },
    fire: { name: '점화', use: '불 피우기', icon: '🔥', spec: '점화' },
    till: { name: '땅고르기', use: '밭 만들기', icon: '🪏', spec: '땅고르기' },
    cut: { name: '풀베기', use: '나무 베기', icon: '🪓', spec: '절삭' },
    crush: { name: '바위깨기', use: '바위 부수기', icon: '⛏️', spec: '분쇄' },
    build: { name: '건축', use: '다리 놓기', icon: '🧱', spec: '건축' },
    power: { name: '발전', use: '가로등 켜기', icon: '⚡', spec: '발전' },
    teleport: { name: '순간이동', use: '마을로 돌아가기', icon: '✨', spec: '순간이동' },
    strength: { name: '괴력', use: '무거운 것 밀기', icon: '💪', spec: '폭발' },
    roll: { name: '구르기', use: '굴러서 이동', icon: '🌀', spec: '어지르기' },
    magnet: { name: '자석', use: '멀리서 물건 끌기', icon: '🧲', spec: '수납' },
    glide: { name: '활공', use: '하늘을 날기', icon: '🪶', spec: '공중날기' },
    jump: { name: '도약', use: '높이 뛰기', icon: '🦘', spec: '공중날기' },
    crate: { name: '상자변신', use: '상자로 숨기', icon: '📦', spec: '변신' },
    absorb: { name: '액체흡입', use: '물·액체 빨아들이기', icon: '🧽', spec: '먹보' }
  };
  function skillOfSpec(spec) {
    /* 24차 — 물대포(급수)와 수상이동(급수)처럼 같은 특기에 기술이 둘이면
       아직 안 배운 쪽을 먼저 가르친다(서로 다른 기술로 따로 습득). */
    var first = null;
    for (var k in SKILL_DEF) {
      if (SKILL_DEF[k].spec !== spec) continue;
      if (!first) first = k;
      if (!learned()[k]) return k;
    }
    return first;
  }
  /* ══════════ 37차 — 기술은 '원래 그 기술을 쓸 수 있는 타입'에게만 배운다 ══════════
     사용자: "기술도 원래 오리지널 포켓몬 특성에 맞게 배울 수 있게 해줘 아무한테나 아무거나 배우게 하지 말고"
     · 특기(spec)만 보면 '급수'를 가진 아무 포켓몬에게서 물 기술을, '절삭'을 가진 아무에게서 풀베기를
       배울 수 있었다. 이제는 그 포켓몬의 **타입**까지 맞아야 가르쳐 준다.
     · 예: 물=물대포/수상이동/잠수/폭포오르기, 풀=덩굴팔/풀베기, 불꽃=점화,
       전기=발전/자석, 비행=활공/도약, 바위·땅·격투·강철=바위깨기/땅고르기/괴력,
       에스퍼·고스트=순간이동, 노말=구르기/상자변신 등. */
  var SKILL_TYPES = {
    water: ['물'], surf: ['물', '얼음'], dive: ['물'], waterfall: ['물', '드래곤'],
    leaf: ['풀', '벌레'], fire: ['불꽃', '고스트', '바위'], till: ['땅', '바위', '격투', '노말'],
    cut: ['풀', '벌레', '비행', '악', '드래곤', '강철'], crush: ['바위', '땅', '격투', '강철'],
    build: ['격투', '바위', '강철', '노말'], power: ['전기', '강철'],
    teleport: ['에스퍼', '고스트', '페어리'], strength: ['격투', '노말', '바위', '강철'],
    roll: ['노말', '바위', '땅', '벌레'], magnet: ['전기', '강철', '바위'],
    glide: ['비행', '드래곤', '벌레'], jump: ['격투', '노말', '벌레', '물'],
    crate: ['노말', '고스트', '악'], absorb: ['독', '물', '풀', '노말']
  };
  function monTypes(p) {
    if (!p) return [];
    var t = p.t || p.type || [];
    return Array.isArray(t) ? t : [t];
  }
  function skillTypeOk(k, types) {
    var allow = SKILL_TYPES[k];
    if (!allow) return true;
    for (var i = 0; i < types.length; i++) if (allow.indexOf(types[i]) >= 0) return true;
    return false;
  }
  /* 그 포켓몬이 가르쳐 줄 수 있는 기술(특기 + 타입 둘 다 맞는 것, 아직 안 배운 것) */
  function skillsForMon(mon) {
    var p = (window.POKOPIA_BY_ID || {})[mon] || null;
    if (!p) return [];
    var types = monTypes(p), out = [];
    for (var k in SKILL_DEF) {
      if (learned()[k]) continue;
      if ((p.s || []).indexOf(SKILL_DEF[k].spec) < 0) continue;
      if (!skillTypeOk(k, types)) continue;
      out.push(k);
    }
    return out;
  }
  /* 이 기술을 어떤 타입 포켓몬에게 배울 수 있는지 (안내 문구) */
  function skillTypeHint(k) {
    var a = SKILL_TYPES[k];
    return a ? (a.join('·') + ' 타입') : '여러 타입';
  }
  function learned() {
    if (!PS.skills) PS.skills = {};
    return PS.skills;
  }
  /* 20차 14번 — 하루에 배우는 기술 수 제한.
     레벨 1~29는 하루 1개, 30 이상은 하루 2개까지. (게임 날짜 기준, 자정에 새로 채워진다) */
  /* ══════════ 26차 28번 · 기술 숙련 ★1~★5 ══════════
     배운 기술은 사용할수록, 주인공 레벨이 오를수록 강해진다.
     · ★2: 사용 5회 + Lv.3   · ★3: 15회 + Lv.6   · ★4: 30회 + Lv.12   · ★5: 50회 + Lv.20
     단계가 오르면 이동 속도·채집량·가공 생산량·쿨타임·건축 시간이 실제로 좋아진다. */
  const SKILL_EVOLVE = [
    { lv: 1, uses: 0, plv: 1 },
    { lv: 2, uses: 5, plv: 3 },
    { lv: 3, uses: 15, plv: 6 },
    { lv: 4, uses: 30, plv: 12 },
    { lv: 5, uses: 50, plv: 20 }
  ];
  function skillBook() { if (!PS.skillBook || typeof PS.skillBook !== 'object') PS.skillBook = {}; return PS.skillBook; }
  function skillRec(k) {
    const b = skillBook();
    if (!b[k] || typeof b[k] !== 'object') b[k] = { uses: 0, lv: 1 };
    if (b[k].uses == null) b[k].uses = 0;
    if (b[k].lv == null) b[k].lv = 1;
    return b[k];
  }
  function skillLv(k) { return Math.max(1, Math.min(5, skillRec(k).lv | 0)); }
  function skillUses(k) { return skillRec(k).uses | 0; }
  function skillNext(k) { const l = skillLv(k); return l >= 5 ? null : SKILL_EVOLVE[l]; }
  function skillMul(k) { return 1 + (skillLv(k) - 1) * 0.25; }
  /* ══════════ 31차 · 쿨타임 규칙 ══════════
     쿨타임이 있는 기술은 ★1에서 0초로 시작하고, 진화(★)할 때마다 '한 단계(6초)'씩 늘어난다.
     표시(기술창)와 실제 적용(행동하기)이 같은 함수 skillCd() 를 쓰게 해 헷갈리지 않는다. */
  /* ══════════ 32차 · 이동 기술은 쿨타임 없음 ══════════
     수상이동·잠수·활공·구르기·도약·폭포오르기·순간이동처럼 '이동'이 목적인 기술은
     진화 단계(★1~★5)와 상관없이 쿨타임 0초로 고정한다 — 막힘없이 계속 쓸 수 있다.
     공격·가공·채집·특수 기술만 ★1=0초부터 ★마다 +6초 규칙을 그대로 따른다. */
  const SKILL_MOVE = { surf: 1, dive: 1, glide: 1, roll: 1, jump: 1, waterfall: 1, teleport: 1 };
  function isMoveSkill(k) { return !!SKILL_MOVE[k]; }
  const SKILL_CD_STEP = 6;
  const SKILL_CD = {};
  function skillCd(k) {
    if (isMoveSkill(k)) return 0;   /* 32차 — 이동 기술은 언제나 0초 */
    return Math.max(0, (skillLv(k) - 1) * SKILL_CD_STEP);
  }
  function skillCdLeft(k) { return Math.max(0, Math.ceil(((SKILL_CD[k] || 0) - Date.now()) / 1000)); }
  function skillCdStart(k) { const t = skillCd(k); if (t > 0) SKILL_CD[k] = Date.now() + t * 1000; return t; }
  /* 진화 조건(사용 횟수·레벨)을 채운 기술이 남아 있으면 즉시 진화시킨다.
     (사용 직후·레벨업 직후·기술창을 열 때 모두 점검 — '조건은 채웠는데 진화가 안 된다' 방지) */
  function skillEvolveCheck(quiet) {
    const L = learned();
    const ups = [];
    Object.keys(L).forEach(function (k) {
      const r = skillRec(k);
      let guard = 0;
      while ((r.lv | 0) < 5 && guard++ < 6) {
        const nx = SKILL_EVOLVE[r.lv | 0];
        if (nx && (r.uses | 0) >= nx.uses && (PS.level || 1) >= nx.plv) { r.lv = (r.lv | 0) + 1; ups.push(k); }
        else break;
      }
    });
    if (ups.length) {
      saveState();
      if (!quiet) { try { celebrateSkill(ups[ups.length - 1]); } catch (e) { } }
    }
    return ups;
  }
  function skillStars(k) { let out = ''; const l = skillLv(k); for (let i = 0; i < 5; i++) out += i < l ? '★' : '☆'; return out; }
  function skillEffectText(k) {
    const lv = skillLv(k), m = Math.round(skillMul(k) * 100);
    const d = SKILL_DEF[k] || {};
    const parts = [];
    if (k === 'surf' || k === 'waterfall') parts.push('수영 속도 ' + m + '%');
    if (k === 'cut') parts.push('벌목 드롭 ' + (100 + (lv - 1) * 30) + '%');
    if (k === 'crush') parts.push('채굴 드롭 ' + (100 + (lv - 1) * 30) + '%');
    if (k === 'leaf' || k === 'water') parts.push('채집량 ' + (100 + (lv - 1) * 25) + '%');
    if (k === 'fire' || k === 'crush' || k === 'cut' || k === 'water') parts.push('가공 산출 ' + (1 + Math.floor((lv - 1) / 2)) + '개');
    if (k === 'build') parts.push('건축 시간 −' + (lv - 1) * 8 + '%');
    if (k === 'strength' || k === 'rock') parts.push('기술 위력 ' + m + '%');
    if (!parts.length) parts.push('기술 효율 ' + m + '%');
    if (isMoveSkill(k)) parts.push('이동 기술 · 쿨타임 없음');
    else parts.push('쿨타임 ' + skillCd(k) + '초(★' + lv + ')');
    return parts.join(' · ');
  }
  function skillUpText(k) {
    const nx = skillNext(k); const r = skillRec(k);
    if (!nx) return '최고 단계 ★5';
    const needU = Math.max(0, nx.uses - r.uses);
    const needL = Math.max(0, nx.plv - (PS.level || 1));
    return '★' + nx.lv + '까지 사용 ' + r.uses + '/' + nx.uses + (needL > 0 ? ' · Lv.' + (PS.level || 1) + '/' + nx.plv : ' · 레벨 조건 충족' + (needU ? '' : ''));
  }
  function skillUse(k) {
    if (!k || !learned()[k]) return;
    const r = skillRec(k);
    r.uses = (r.uses | 0) + 1;
    let up = 0;
    while ((r.lv | 0) < 5) {
      const nx = SKILL_EVOLVE[r.lv | 0];
      if (nx && r.uses >= nx.uses && (PS.level || 1) >= nx.plv) { r.lv = (r.lv | 0) + 1; up++; }
      else break;
    }
    saveState();
    if (up) celebrateSkill(k);
    else skillEvolveCheck(true);   /* 31차 — 조건을 채웠는데 진화하지 않던 문제 방지 */
  }
  function celebrateSkill(k) {
    const d = SKILL_DEF[k] || { name: k, icon: '✨' };
    const lv = skillLv(k);
    try { SND.level ? SND.level() : (SND.win && SND.win()); } catch (e) { }
    if (playerChar) { try { playerChar.emote('clap'); } catch (e) { } }
    try { sxBurst(P.pos.x, P.y + 1.1, P.pos.z, 0xFFE066, 18); spawnTfRings(); } catch (e) { }
    toast('🌟 ' + d.name + ' ★' + lv + ' 진화!');
    showDialog('🌟 기술 진화 — ' + d.icon + ' ' + d.name + ' ★' + lv,
      '기술이 <b>★' + lv + '</b> 단계로 진화했어요!<br><br>' +
      '강화된 효과: <b>' + skillEffectText(k) + '</b><br>' +
      (skillNext(k) ? '<small>다음 단계: ' + skillUpText(k) + '</small>' : '<small>이 기술은 최고 단계(★5)예요!</small>'),
      [{ label: '✨ 기술창 보기', run: function () { closeDialog(); openPanel('skill'); } },
       { label: '닫기', run: closeDialog }]);
    if (curPanel === 'skill') renderPanel();
  }

  function skillDailyCap() { return (PS.level || 1) >= 30 ? 2 : 1; }
  function skillDay() {
    var k = dateKey();
    if (!PS.skillDay || PS.skillDay.day !== k) PS.skillDay = { day: k, n: 0 };
    return PS.skillDay;
  }
  function skillLeftToday() { return Math.max(0, skillDailyCap() - (skillDay().n || 0)); }
  function learnSkill(k, quiet) {
    var L = learned();
    if (!k || !SKILL_DEF[k] || L[k]) return false;
    /* 26차 28번 — 레벨·일자·개수 제한 없이, 조건만 채우면 바로 배운다 */
    if (!PS.skillDay) PS.skillDay = { day: dateKey(), n: 0 };
    PS.skillDay.day = dateKey();
    PS.skillDay.n = (PS.skillDay.n || 0) + 1;
    skillRec(k);
    L[k] = Date.now();
    PS.ditto.pts = (PS.ditto.pts || 0) + 5;
    saveState(); updateHUD();
    if (!quiet) {
      var d = SKILL_DEF[k];
      toast('✨ ' + d.icon + ' ' + d.name + '을(를) 배웠어요! — ' + d.use);
      if (playerChar) playerChar.emote && playerChar.emote('clap');
      SND.level && SND.level();
    }
    return true;
  }
  /* 대화로 기술을 배운다: 그 포켓몬의 특기와 타입에 맞는 기술, 친밀도 2 이상 */
  function tryLearnFrom(mon) {
    var list = skillsForMon(mon);
    if (!list.length) return null;
    P.pendingLearn = { k: list[0], mon: mon, list: list };
    return list[0];
  }
  /* 26차 — 기술 습득도 학습문제를 통과해야 한다 */
  function learnWithQuiz(k) {
    if (!k) return;
    askQuiz(function (ok) {
      if (!ok) return toast('📚 문제를 틀려 기술을 배우지 못했어요 — 포켓몬과 다시 대화해요');
      if (learnSkill(k)) toast('✨ ' + (SKILL_DEF[k] ? SKILL_DEF[k].name : k) + ' 습득! — ' + (SKILL_DEF[k] ? SKILL_DEF[k].use : ''));
    }, '기술 습득 · ' + (SKILL_DEF[k] ? SKILL_DEF[k].name : k));
  }
  var SKILL_FX = {
    water: 'water', surf: 'surf', dive: 'dive', waterfall: 'waterfall', leaf: 'leaf', fire: 'fire',
    till: 'dig', cut: 'cut', crush: 'rock', build: 'rock', power: 'electric',
    teleport: 'spark', strength: 'strength', roll: 'roll', magnet: 'magnet',
    glide: 'glide', jump: 'jump', crate: 'crate', absorb: 'absorb'
  };
  /* 기술창의 '사용' — 그 기술을 행동하기 버튼에 올린다.
     기술 변신 모드는 따로 🟣 메타몽 변신 버튼을 누르기 전까지 계속 유지된다. */
  function selectSkill(k) {
    var L = learned();
    if (!L[k]) return toast('아직 배우지 않은 기술이에요 — 포켓몬과 대화해 배워요');
    var d = dittoState();
    d.skill = k;
    if (d.form === 'ditto') d.form = 'human';
    /* 30차 — 물속에서 수상이동을 고르면 물 위로, 잠수를 고르면 그 자리에서 잠수한다 */
    if (P.swimming) {
      if (k === 'dive') P.diving = true;
      else if (k === 'surf') P.diving = false;
    }
    SKILL_APPLIED = k;
    applyDittoForm();
    var FXK = SKILL_FX[k];
    if (FXK) showTransform(FXK, 0, true);
    saveState(); updateHUD();
    var sd = SKILL_DEF[k];
    var inWaterNow = !!(P.swimming || P.diving);
    toast('✨ ' + sd.icon + ' ' + sd.name + ' 변신 — ' +
      (inWaterNow ? '지금 이 물속 모습으로 이동해요 (🟣를 누르면 사람 모습)' : '아래 행동하기 버튼으로 써요 (🟣를 누르면 사람 모습)'));
    updateFxBadge();
  }
  function activeSkill() {
    var d = dittoState();
    return (d.skill && learned()[d.skill]) ? d.skill : null;
  }
  function clearSkillMode() {
    var d = dittoState();
    d.skill = null; TFX.persist = false; hideTransform(true); saveState(); updateHUD();
  }
  /* 30차 — '고른 기술' 변신 모드를 프레임마다 안전하게 유지한다.
     같은 기술인데 링·소리를 다시 내면 ‘계속 변신하는' 것처럼 보이고,
     한 프레임씩 모델이 오가며 깜빡이기도 했다. 이미 그 기술로 변신해 있으면 형태만 살린다. */
  var SKILL_APPLIED = null;
  function syncSkillMode() {
    var sk = activeSkill();
    /* 물속·메타몽 본모습에서는 기술 변신 모드를 걸지 않는다(물 모습이 우선) */
    if (!sk || P.swimming || P.diving || dittoFormOn()) { SKILL_APPLIED = null; return; }
    /* 35차 — 물가·모래톱을 스치는 동안(P.swimming=false, WATER_MODE만 켜짐)에는
       수상이동 외형(WATER_MODE)이 우선한다. 여기서 기술 변신을 다시 걸면
       링·연출이 한 번 더 터지며 모습이 튈 수 있다. */
    if (waterFormOn()) return;
    var fx = SKILL_FX[sk];
    if (!fx) return;
    if (TFX.kind === fx && TFX.target) {
      TFX.persist = true; TFX.until = 0; TFX.hold = 0; SKILL_APPLIED = sk;
      var fb = document.getElementById('p3-fxbadge');
      if (fb && !fb.classList.contains('on')) fb.classList.add('on');
      return;
    }
    if (SKILL_APPLIED === sk) {
      /* 연출(링·소리) 없이 형태만 되돌린다 — 물에서 나왔거나 다른 연출이 변신을 지운 경우 */
      try {
        ensureTransformRig();
        TFX.persist = true; TFX.kind = fx; TFX.t = 0; TFX.until = 0; TFX.target = 1;
        if (TFX.amp < 0.15) TFX.amp = 0.15;
        applyTransformScale();
        syncGlbHero(); updateFxBadge();
      } catch (e) { }
      return;
    }
    SKILL_APPLIED = sk;
    showTransform(fx, 0, true);
  }
  /* 행동하기 버튼 = 선택한 기술의 실제 발동 (이펙트 + 대상 상호작용) */
  const SKILL_FXB = {
    water: ['#9EDEFF', 'water'], surf: ['#7FD8FF', 'water'], dive: ['#8FE0FF', 'water'], waterfall: ['#8FE0FF', 'water'],
    fire: ['#FF9A3C', 'fire'], crush: ['#BEB6A6', 'rock'], cut: ['#7ED06A', 'cut'],
    leaf: ['#8FD86A', 'leaf'], till: ['#A88456', 'rock'], power: ['#FFE066', 'power'],
    build: ['#D9A566', 'rock'], teleport: ['#D8B0FF', 'teleport'], strength: ['#FFB066', 'rock'],
    roll: ['#C8B0FF', 'rock'], magnet: ['#B0C8FF', 'power'], glide: ['#DFF4FF', 'cut'],
    jump: ['#FFE0A8', 'rock'], crate: ['#C8A06A', 'rock'], absorb: ['#B0F0E0', 'water']
  };
  function castSkill(k) {
    const sd = SKILL_DEF[k];
    if (!sd) return;
    if (!learned()[k]) return toast('아직 배우지 않은 기술이에요');
    const tx = P.pos.x + dirX() * 1.5, tz = P.pos.z + dirZ() * 1.5;
    const ty = Math.max(W.hAt(tx, tz), SEA - 0.3);
    const f = SKILL_FXB[k] || ['#FFFFFF', 'water'];
    fxBurst(tx, ty + 0.35, tz, f[0], 12, f[1]);
    if (k === 'water' || k === 'leaf') actPose('water', 0.9);
    else if (k === 'cut' || k === 'crush' || k === 'till' || k === 'build') actPose('craft', 0.9);
    else if (k === 'fire') actPose('craft', 0.9);
    else if (k === 'teleport') actPose('jump', 0.8);
    if (window.SND) { if (k === 'water') SND.splash && SND.splash(); else if (k === 'fire' || k === 'power') SND.ok && SND.ok(); else SND.tap && SND.tap(); }
    useSkill(k);
  }
  function useSkill(k) {
    var L = learned();
    if (!L[k]) return toast('아직 배우지 않은 기술이에요 — 포켓몬과 대화해 배워요');
    skillUse(k);
    var d = SKILL_DEF[k];
    /* 기술에 맞춰 몸의 일부가 변신한다(기술 변신 연출) — 24차부터 🟣를 누를 때까지 계속 유지 */
    var FXK = SKILL_FX[k];
    if (FXK) {
      var dk = dittoState();
      if (!dk.skill) { dk.skill = k; saveState(); updateHUD(); }
      showTransform(FXK, 0, true);
    }
    if (k === 'surf') {
      /* 수상이동 — 물대포와 다른 기술: 물 위를 달리는 이동 기술이다 */
      toast('🌊 수상이동! 물가로 가면 물 위를 달려요 (🟣를 누르면 원래 모습)');
      bumpStat('skillUse'); addExp(3); saveState();
      return;
    }
    if (k === 'water') {
      /* 27차 — 눈앞에 모닥불이 있으면 물대포로 끈다 */
      var fireW = fireRecNear(3.2);
      if (fireW) {
        var fx0 = fireW.x + 0.5, fz0 = fireW.y + 0.5, fy0 = W.hAt(fireW.x, fireW.y);
        removeFire(fireW);
        dropletFx(fx0, fy0 + 0.45, fz0, 18);
        try { fxBurst(fx0, fy0 + 0.4, fz0, '#EAF6FF', 12, 'water'); } catch (e) { }
        bumpStat('skillUse'); addExp(5); saveState();
        return toast('💧 물대포! 모닥불을 껐어요');
      }
      /* 가까운 꽃 → 밭 → 눈앞의 땅 순서로 물을 뿌린다 */
      var fl0 = nearFlower(3.0);
      if (fl0) {
        dropletFx(fl0.o.x, surfaceY(fl0.o.x, fl0.o.y) + 0.45, fl0.o.y, 14);
        PS.stats.watered = (PS.stats.watered || 0) + 1;
        bumpStat('skillUse'); addExp(5); saveState();
        return toast('💧 물대포! 꽃에 물을 뿌렸어요 — 싱싱해졌어요');
      }
      var farm0 = null, bd0 = 3.4;
      (PS.farm || []).forEach(function (f) { var d0 = dist(P.pos.x, P.pos.z, f.x, f.y); if (d0 < bd0) { bd0 = d0; farm0 = f; } });
      if (farm0) {
        farm0.watered = true; farm0.planted -= (farm0.grow || 60000) * 0.35;
        addExp(6); bumpStat('skillUse'); saveState(); renderPanel();
        return toast('💧 물대포! ' + farm0.name + ' 밭에 물을 줬어요 — 쑥쑥 자라요!');
      }
      var tx0 = P.pos.x + dirX() * 1.4, tz0 = P.pos.z + dirZ() * 1.4, tt0 = W.typeAt(tx0, tz0);
      dropletFx(tx0, Math.max(W.hAt(tx0, tz0), SEA - 0.3) + 0.35, tz0, 12);
      bumpStat('skillUse'); addExp(4); saveState();
      if (W.isWater(tx0, tz0)) return toast('💧 물대포! 물을 크게 튀겼어요');
      if (tt0 === T.GRASS || tt0 === T.MEADOW || tt0 === T.FLOWER || tt0 === T.FARM || tt0 === T.SAND) return toast('💧 물대포! 땅을 촉촉하게 적셨어요');
      return toast('💧 물대포!');
    }
    if (k === 'till') {
      /* 땅고르기 — 밭(진한 브라운 흙)만 만든다. 씨앗 심기는 그 위에서 '행동하기'로 고른다. */
      var spot = landSpotP(P.pos.x + dirX() * 1.4, P.pos.z + dirZ() * 1.4);
      var t = W.typeAt(spot.x, spot.z);
      var tx = Math.round(spot.x), tz = Math.round(spot.z);
      if (t === T.FARM) return openSeedPicker(tx, tz);
      if (t !== T.GRASS && t !== T.MEADOW && t !== T.FLOWER) return toast('밭을 만들 수 있는 풀밭이 아니에요');
      var ti = W.at(tx, tz);
      if (ti < 0) return toast('밭을 만들 자리가 아니에요');
      W.type[ti] = T.FARM;
      PS.tilled = PS.tilled || [];
      if (!PS.tilled.some(function (v) { return v.x === tx && v.y === tz; })) PS.tilled.push({ x: tx, y: tz });
      if (typeof updateTerrain === 'function') updateTerrain(P.pos.x, P.pos.z, true);
      bumpStat('skillUse'); addExp(4); saveState(); renderPanel();
      return toast('🪏 진한 흙밭을 만들었어요 — 그 위에서 행동하기로 씨앗을 심어 보세요');
    }
    if (k === 'cut') {
      var tr = nearTree(2.8);
      if (!tr) { bumpStat('skillUse'); return toast('🍃 풀베기! 나무·풀을 크게 베어 냈어요 — 가까이에 벨 나무가 있으면 나뭇가지·열매를 얻어요'); }
      gatherTree(tr); bumpStat('skillUse'); return;
    }
    if (k === 'crush') {
      var rk = nearRock(3.4);
      if (!rk) { bumpStat('skillUse'); return toast('🪨 바위 주먹! 바위를 내리쳤어요 — 가까이에 바위가 있으면 광석을 캐요'); }
      mineRock(rk); bumpStat('skillUse'); return;
    }
    if (k === 'fire') {
      /* 27차 — 주인공 앞 1칸(칸 중앙)에 장작+불꽃 3D 모닥불을 피운다 */
      var p2 = landSpotP(P.pos.x + dirX() * 1.5, P.pos.z + dirZ() * 1.5);
      var txF = Math.floor(p2.x), tzF = Math.floor(p2.z);   /* 발밑 칸(1칸) 기준 */
      var had = (PS.placed || []).some(function (q) { return /모닥불/.test(String(q.name || '')) && q.x === txF && q.y === tzF; });
      if (had) { bumpStat('skillUse'); return toast('🔥 여기엔 이미 모닥불이 있어요'); }
      makeCampfire(txF + 0.5, tzF + 0.5);
      PS.placed.push({ name: '모닥불', icon: '🔥', x: txF, y: tzF, big: false, warm: true, fire: 1 });
      bumpStat('skillUse'); addExp(4); saveState();
      return toast('🔥 앞 1칸에 모닥불을 피웠어요 — 가까이서 요리할 수 있어요');
    }
    if (k === 'leaf') {
      var p3 = landSpotP(P.pos.x + dirX() * 1.6, P.pos.z + dirZ() * 1.6);
      addPlaceMesh({ name: '꽃밭', icon: '🌸', cat: '일반' }, p3.x, W.hAt(p3.x, p3.z), p3.z, false);
      PS.placed.push({ name: '꽃밭', icon: '🌸', x: Math.round(p3.x), y: Math.round(p3.z), big: false, bright: true });
      bumpStat('skillUse'); saveState();
      return toast('🍃 꽃밭을 가꿨어요 — 밝음 +1');
    }
    if (k === 'build') return buildBridge();
    if (k === 'power') {
      PS.powered = true; bumpStat('skillUse'); saveState();
      return toast('⚡ 가로등에 불이 들어왔어요 — 오늘 밤은 밝아요');
    }
    if (k === 'teleport') {
      var hp = homeDoorPos(); placePlayerAt(hp.x, hp.z); bumpStat('skillUse');
      return toast('✨ 마을로 순간이동했어요');
    }
    /* 24차 — 나머지 변신 모델(15종) 기술의 동작 */
    if (k === 'jump') { actPose('jump', 0.9); bumpStat('skillUse'); addExp(4); saveState(); return toast('🦘 도약! 높이 뛰어올랐어요'); }
    if (k === 'roll') { actPose('jump', 0.7); bumpStat('skillUse'); addExp(4); saveState(); return toast('🌀 구르기! 몸을 굴려 앞으로 나아갔어요'); }
    if (k === 'strength') {
      var rk2 = nearRock(3.4);
      if (rk2) { mineRock(rk2); bumpStat('skillUse'); return; }
      bumpStat('skillUse'); addExp(4); saveState(); return toast('💪 괴력! 무거운 것을 번쩍 들어 냈어요');
    }
    if (k === 'magnet') {
      bumpStat('skillUse'); addExp(4); saveState();
      return toast('🧲 자석! 멀리 있는 물건이 끌려와요 — 가까운 아이템을 살짝 가져왔어요');
    }
    if (k === 'glide') { bumpStat('skillUse'); addExp(4); saveState(); return toast('🪶 활공! 바람을 타고 미끄러지듯 날아요'); }
    if (k === 'crate') { bumpStat('skillUse'); addExp(4); saveState(); return toast('📦 상자변신! 상자가 되어 숨었어요'); }
    if (k === 'absorb') {
      var tw = W.typeAt(P.pos.x + dirX() * 1.4, P.pos.z + dirZ() * 1.4);
      dropletFx(P.pos.x + dirX() * 1.2, P.pos.y + 0.4, P.pos.z + dirZ() * 1.2, 10);
      bumpStat('skillUse'); addExp(4); saveState();
      return toast(W.isWater(tw) ? '🧽 액체흡입! 물을 빨아들였어요' : '🧽 액체흡입! 액체를 빨아들였어요');
    }
    if (k === 'waterfall') { bumpStat('skillUse'); addExp(4); saveState(); return toast('🏞️ 폭포오르기! 물줄기를 타고 올라가요'); }
    toast(d.icon + ' ' + d.name + ' — ' + d.use);
  }
  function dirX() { return Math.sin(playerObj ? playerObj.rotation.y : 0); }
  function dirZ() { return Math.cos(playerObj ? playerObj.rotation.y : 0); }
  function bumpStat(k) { PS.stats[k] = (PS.stats[k] || 0) + 1; }

  /* ── 설치 가구가 만드는 환경(밝음·따뜻함 등) ── */
  var ENVS = ['밝음', '따뜻함', '촉촉함', '건조함', '어둠', '시원함'];
  function envTags() {
    var out = {};
    var hour = gameHour();
    if (hour >= 6 && hour < 18) out['밝음'] = 1; else out['어둠'] = 1;
    if (PS.weather === 'rain') out['촉촉함'] = 1;
    if (PS.weather === 'snow') out['시원함'] = 1;
    if (PS.weather === 'clear') out['따뜻함'] = (out['따뜻함'] || 0) + 1;
    if (PS.powered && hour >= 18) { out['밝음'] = (out['밝음'] || 0) + 1; delete out['어둠']; }
    (PS.placed || []).forEach(function (p) {
      if (p.warm) out['따뜻함'] = (out['따뜻함'] || 0) + 1;
      if (p.bright) out['밝음'] = (out['밝음'] || 0) + 1;
      var nm = p.name || '';
      if (/램프|전등|조명|가로등|캠프파이어|모닥불|티라이트/.test(nm)) out['밝음'] = (out['밝음'] || 0) + 1;
      if (/난로|히터|스토브|이불|담요/.test(nm)) out['따뜻함'] = (out['따뜻함'] || 0) + 1;
      if (/분수|수족관|어항|물통|비/.test(nm)) out['촉촉함'] = (out['촉촉함'] || 0) + 1;
      if (/선인장|모래|사막|건조/.test(nm)) out['건조함'] = (out['건조함'] || 0) + 1;
      if (/에어컨|선풍기|얼음|빙수/.test(nm)) out['시원함'] = (out['시원함'] || 0) + 1;
      if (/커튼|가림막|어두운/.test(nm)) out['어둠'] = (out['어둠'] || 0) + 1;
    });
    return out;
  }
  function envMatch(env) { var t = envTags(); return (t[env] || 3) > 0; }

  /* ── 서식지 가구 궁합(설치한 물건 이름 ↔ 도감 서식지 이름) ── */
  function habitatScore(p) {
    var placed = (PS.placed || []).map(function (x) { return x.name || ''; }).join('|');
    var sc = 0;
    (p.h || []).forEach(function (h) {
      var key = String(h).split(' ')[0];
      if (key && placed.indexOf(key) >= 0) sc += 1;
    });
    return sc;
  }

  /* ── 야생 포켓몬: 서식지·환경·시간에 따라 찾아온다 ── */
  var wilds = [], wildT = 0, WILD_MAX = 16;
  function forbiddenSpecies() {
    var set = {};
    (PS.villagers || []).forEach(function (v) { set[v] = 1; });
    VILLAGER_POOL.forEach(function (v) { set[v.id] = 1; });
    for (var k in FIXED_SPECIES) set[k] = 1;
    return set;
  }
  /* 오늘의 메인섬 야생 15종 — 날짜 시드로 매일 새로 뽑는다 */
  var DAILY_WILD = { day: '', set: null, list: [] };
  function dailyWildSet() {
    var dk = dateKey();
    if (DAILY_WILD.day === dk && DAILY_WILD.set) return DAILY_WILD.set;
    var r = mulberry32(hashStr('wild15:' + dk));
    var ban = forbiddenSpecies();
    var pool = (window.POKOPIA || []).filter(function (p) { return p && !ban[p.i]; });
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1)), t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    var pick15 = pool.slice(0, 15);
    var set = {};
    pick15.forEach(function (p) { set[p.i] = 1; });
    DAILY_WILD = { day: dk, set: set, list: pick15.map(function (p) { return p.k; }) };
    return set;
  }
  function spawnWild() {
    if (!G || G.fallback || !window.POKOPIA) return;
    var ban = forbiddenSpecies();
    var envs = envTags();
    var pool = window.POKOPIA.filter(function (p) {
      if (ban[p.i]) return false;
      if (wilds.some(function (w) { return w.id === p.i; })) return false;
      return true;
    });
    /* 바깥섬에서는 그 섬의 기후·타입에 맞는 포켓몬만 찾아온다(섬마다 다른 생태계) */
    var bio = hereBiome();
    /* 20차 17번 — 메인섬의 일반 방문 포켓몬은 '타입별로 하루 1마리'만.
       고정 NPC·요일/히든 방문·라프라스·캠핑장·주민은 forbiddenSpecies 로 이미 빠진다. */
    var mainIsland = !bio;
    if (mainIsland) {
      /* 26차 — 메인섬은 NPC·주민을 뺀 '오늘의 15종'만 찾아온다(날짜 시드로 매일 순환).
         서브섬은 지금처럼 그 섬의 생태계를 따른다. */
      var set15 = dailyWildSet();
      var fresh = pool.filter(function (p2) { return set15[p2.i]; });
      if (!fresh.length) return;
      pool = fresh;
    }
    if (bio && bio.types && bio.types.length) {
      var typed = pool.filter(function (p) {
        return (p.t || []).some(function (t) { return bio.types.indexOf(t) >= 0; });
      });
      if (typed.length >= 5) pool = typed;
    }
    if (!pool.length) return;
    /* 37차 — 섬에 이미 나와 있는 포켓몬의 타입을 세어, 적게 나온 타입을 먼저 뽑는다.
       (종류는 랜덤이되 불·물·풀·전기·바위·땅·비행·에스퍼… 가 고르게 섞이게) */
    var tc = {};
    wilds.forEach(function (w) { ((w.p && w.p.t) || []).forEach(function (t) { tc[t] = (tc[t] || 0) + 1; }); });
    var score = function (p2) {
      var ts = p2.t || [], s = 0;
      ts.forEach(function (t) { s += 1 / (1 + (tc[t] || 0)); });
      return ts.length ? s : 0.4;
    };
    pool.forEach(function (p2) { p2.__cw = score(p2) + Math.random() * 0.3; });
    pool.sort(function (a, b) { return b.__cw - a.__cw; });
    pool = pool.slice(0, Math.min(6, pool.length));
    /* 최적 환경이 지금과 맞는 종을 우선 */
    var good = pool.filter(function (p) { return (envs[p.e] || 0) > 0; });
    var cand = (good.length && Math.random() < 0.72) ? good : pool;
    var p = cand[Math.floor(Math.random() * cand.length)];
    var spot = null;
    for (var k = 0; k < 24; k++) {
      var a = Math.random() * Math.PI * 2, r = 7 + Math.random() * 26;
      var x = P.pos.x + Math.cos(a) * r, z = P.pos.z + Math.sin(a) * r;
      if (x < 3 || z < 3 || x > SIZE - 4 || z > SIZE - 4) continue;
      if (W.isWater(x, z) || blockedStep(x, z) || W.hAt(x, z) <= SEA + 0.2) continue;
      spot = { x: x, z: z }; break;
    }
    if (!spot) return;
    var obj = E3D.monSprite(p.i, 1.15 + Math.random() * 0.25);
    if (E3D.monAnim) E3D.monAnim(obj, Math.random() < 0.6 ? 'walk' : 'hop');
    obj.position.set(spot.x, Math.max(W.hAt(spot.x, spot.z), SEA), spot.z);
    worldRoot.add(obj);
    wilds.push({
      id: p.i, p: p, obj: obj, pos: { x: spot.x, z: spot.z }, home: { x: spot.x, z: spot.z },
      t: 0, life: 90 + Math.random() * 120, mode: 'idle', line: Math.floor(Math.random() * 1000),
      born: Date.now()
    });
  }
  function updateWilds(dt) {
    if (!G || G.fallback) return;
    wildT += dt;
    if (wildT > 3.5) {
      wildT = 0;
      for (var i = wilds.length - 1; i >= 0; i--) {
        var w = wilds[i];
        w.life -= 3.5;
        var far = dist(P.pos.x, P.pos.z, w.pos.x, w.pos.z) > 60;
        if (w.life <= 0 || far) { if (w.obj.parent) w.obj.parent.remove(w.obj); wilds.splice(i, 1); }
      }
      if (wilds.length < WILD_MAX) spawnWild();
      try { friendTick(7); } catch (e) { }
    }
    wilds.forEach(function (w) {
      w.t += dt;
      if (w.t > 2 + Math.random()) {
        w.t = 0;
        if (Math.random() < 0.55) {
          var nx = w.home.x + (Math.random() - 0.5) * 3, nz = w.home.z + (Math.random() - 0.5) * 3;
          if (!W.isWater(nx, nz) && !blockedStep(nx, nz)) { w.pos.x = nx; w.pos.z = nz; }
        }
      }
      if (w.obj) {
        /* 26차 — 야생 포켓몬도 건물을 통과하지 않는다: 막히면 되돌아가 다른 자리로 */
        const sx = (w.pos.x - w.obj.position.x) * dt * 1.2, sz = (w.pos.z - w.obj.position.z) * dt * 1.2;
        const wx = w.obj.position.x + sx, wz = w.obj.position.z + sz;
        if (!blockedStep(wx, wz) && !W.isWater(wx, wz)) { w.obj.position.x = wx; w.obj.position.z = wz; }
        else { w.pos.x = w.obj.position.x; w.pos.z = w.obj.position.z; w.home.x = w.pos.x; w.home.z = w.pos.z; }
        w.obj.position.y = Math.max(surfaceY(w.obj.position.x, w.obj.position.z), SEA);
        var sp2 = w.obj.userData.sprite;
        if (sp2 && Math.abs(w.pos.x - w.obj.position.x) > 0.08) sp2.scale.x = Math.abs(sp2.scale.x) * (w.pos.x > w.obj.position.x ? 1 : -1);
      }
    });
  }
  function nearestWild(maxd) {
    var best = null, bd = maxd || 2.6;
    wilds.forEach(function (w) {
      var d = dist(P.pos.x, P.pos.z, w.pos.x, w.pos.z);
      if (d < bd) { bd = d; best = w; }
    });
    return best;
  }
  /* 포켓몬 대사 — 특기·환경·시간·친밀도·날씨에 따라 달라진다 */
  function monLine(p, w) {
    var hour = gameHour(), rain = PS.weather === 'rain';
    var bond = (PS.bond && PS.bond[p.i]) || 0;
    var L = [];
    L.push('안녕! 나는 ' + p.k + '. 이 섬은 아직 조용하지?');
    L.push('오늘은 ' + (rain ? '비가 와서 촉촉해 — 빗방울이 참 좋아' : hour < 9 ? '아침 공기가 상쾌해' : hour < 17 ? '햇살이 따뜻해' : '밤 공기가 포근해') + '.');
    if (p.e) L.push('나는 ' + p.e + ' 환경이 제일 좋아. 여기가 딱 그렇네!');
    if (p.s && p.s.length) L.push('내 특기는 ' + p.s.join(', ') + '이야. 너도 배워 볼래?');
    if (p.h && p.h.length) L.push('이런 곳에서 자주 보여: ' + p.h.slice(0, 2).join(', '));
    if (bond >= 2) L.push('너랑 있으면 마음이 편안해져. 고마워!');
    if (bond >= 4) L.push('너는 내 제일 친한 친구야!');
    if (p.b) L.push('나는 ' + p.b + ' 쪽에서 왔어. 먼 길이었어.');
    L.push('인간이 떠난 뒤로 마을이 조용했는데, 네가 와서 다시 활기가 돌아오네.');
    L.push('편지나 기록이 남아 있으면 꼭 찾아봐. 옛날 사람들의 마음이 담겨 있어.');
    var idx = (w && w.line != null ? w.line + Math.floor(Date.now() / 45000) : Math.floor(Math.random() * 99)) % L.length;
    return L[idx];
  }
  function talkWild(w) {
    dittoState();
    var p = w.p;
    /* 22차 — 야생 포켓몬 고유 울음소리(개체마다 조금씩 다르게) */
    try { if (window.CRY && p.i) CRY.play(p.i, { variant: hashStr(String(w.id || p.i)) % 9, mood: 'happy' }); } catch (e) { }
    var bond = (PS.bond && PS.bond[p.i]) || 0;
    var teachList = skillsForMon(p.i);
    var acts = [];
    acts.push({ label: '💬 대화하기', run: function () { startConv(null, w); } });
    acts.push({ label: '🤍 쓰다듬기', run: function () {
      PS.bond = PS.bond || {}; PS.bond[p.i] = bond + 1;
      PS.ditto.pts = (PS.ditto.pts || 0) + 1;
      if (E3D.emote && w.obj) E3D.emote(w.obj, '♥');
      saveState(); closeDialog();
      toast(p.k + '이(가) 기뻐해요! 친밀도 ' + (bond + 1));
    } });
    acts.push({ label: '🍓 열매 주기', run: function () { giveBerry(w); } });
    /* 37차 — 이 포켓몬의 타입·특기에 맞는 기술만 가르쳐 준다 */
    teachList.slice(0, 3).forEach(function (k) {
      var d = SKILL_DEF[k];
      acts.push({ label: '✨ ' + d.icon + ' ' + d.name + ' 배우기 (문제 풀기)', run: function () { closeDialog(); learnWithQuiz(k); } });
    });
    /* 37차 — 어지르기·분류하기 특기가 있으면 그 일을 같이 한다 */
    if (canDoJob(p.i, 'scatter')) acts.push({ label: '🗑️ 같이 어지르기', run: function () { helpWithJob(p.k, p.i); } });
    if (canDoJob(p.i, 'sort')) acts.push({ label: '🧺 같이 분류하기', run: function () { helpWithJob(p.k, p.i); } });
    acts.push({ label: '닫기', run: closeDialog });
    var teachTxt = teachList.length
      ? '<br><small>가르쳐 줄 수 있는 기술: <b>' + teachList.slice(0, 4).map(function (k) { return SKILL_DEF[k].name; }).join(' · ') + '</b></small>'
      : '<br><small>지금은 새로 가르쳐 줄 기술이 없어요 — 기술은 그 기술을 쓸 수 있는 타입의 포켓몬에게 배워요</small>';
    showDialog('🟣 ' + p.k + ' (최적 환경 ' + p.e + ')', esc(monLine(p, w)) +
      '<br><small>특기: ' + (p.s.join(' · ') || '-') + ' · 서식지: ' + ((p.h || []).slice(0, 2).join(', ') || '-') + '</small>' + teachTxt, acts);
  }
  /* 37차 — 어지르기·분류하기 친구와 그 일을 같이 한다(부탁·친밀도와 자연스럽게 연결) */
  function helpWithJob(name, mon) {
    const scatter = canDoJob(mon, 'scatter');
    PS.bond = PS.bond || {};
    PS.bond[mon] = (PS.bond[mon] || 0) + 1;
    PS.coins = (PS.coins || 0) + 60;
    addExp(6); bumpStat(scatter ? 'scatterHelp' : 'sortHelp');
    saveState(); closeDialog(); updateHUD();
    if (!scatter) {
      /* 38차 — 분류는 실제로 종류·장소를 정해 맡긴다 */
      PS.litterMon = mon;
      toast('🧺 ' + name + '에게 분류를 맡길 수 있어요 — 모을 물건과 장소를 정해 주세요');
      openPanel('litter');
      return;
    }
    toast('🗑️ ' + name + '와(과) 같이 섬을 어질렀어요! (+60 코인 · 친밀도 +1)');
  }
  function giveBerry(w) {
    var berry = PS.bag.find(function (x) { return /열매|과일|베리|사과|토마토|당근/.test(x.name); });
    if (!berry) return toast('줄 열매가 없어요 — 농사나 상점에서 구해 보세요');
    removeItem(berry.name, 1);
    PS.bond = PS.bond || {};
    PS.bond[w.p.i] = (PS.bond[w.p.i] || 0) + 2;
    bumpStat('gift');
    if (E3D.emote && w.obj) E3D.emote(w.obj, '♪');
    addExp(5); saveState(); closeDialog();
    toast(w.p.k + '이(가) ' + berry.name + '을(를) 맛있게 먹었어요! 친밀도 +2');
    tryLearnFrom(w.p.i);
  }

  /* ── 오늘의 미션(매일 바뀐다) ── */
  /* 26차 — 부탁 미션을 12가지로 늘리고 매일 4개씩 돌린다.
     (아이템 구해오기 · 가공품 전달 · 분류/청소 돕기 · 특정 행동 등) */
  var MISSION_DEF = [
    { id: 'habitat', text: '서식지 가구 설치하기', goal: 2, get: function () { return PS.stats.habitat || 0; } },
    { id: 'skill', text: '포켓몬 기술 사용하기', goal: 3, get: function () { return PS.stats.skillUse || 0; } },
    { id: 'dive', text: '잠수해서 해양생물 채집', goal: 2, get: function () { return PS.stats.diveCatch || 0; } },
    { id: 'gift', text: '포켓몬에게 열매 주기', goal: 2, get: function () { return PS.stats.gift || 0; } },
    { id: 'bond', text: '포켓몬과 친해지기', goal: 3, get: function () { return PS.stats.bond || 0; } },
    { id: 'craft', text: '제작대로 물건 만들기', goal: 2, get: function () { return PS.stats.crafted || 0; } },
    { id: 'process', text: '기술로 재료 가공하기', goal: 2, get: function () { return PS.stats.processed || 0; } },
    { id: 'sort', text: '바닥 쓰레기 분류 돕기', goal: 2, get: function () { return PS.stats.sorted || 0; } },
    { id: 'hire', text: '포켓몬 친구 채용하기', goal: 1, get: function () { return PS.stats.hired || 0; } },
    { id: 'donate', text: '박물관에 생물 기증하기', goal: 2, get: function () { return PS.stats.donated || 0; } },
    { id: 'build', text: '건축·토목 공사 마치기', goal: 1, get: function () { return PS.stats.built || 0; } },
    { id: 'quiz', text: '학습 문제 맞히기 (제작·요리·기술)', goal: 3, get: function () { return PS.stats.quizOk || 0; } }
  ];
  function todayMissions() {
    var r = mulberry32(hashStr('ms' + dateKey()));
    var idx = [];
    while (idx.length < 4) { var k = Math.floor(r() * MISSION_DEF.length); if (idx.indexOf(k) < 0) idx.push(k); }
    return idx.map(function (i) { return MISSION_DEF[i]; });
  }
  function missionProgress(m) { return Math.min(m.goal, m.get()); }

  /* ── 깊이 잠수 채집 ── */
  var DIVE = { depth: 0, target: 0 };
  function diveDeep() {
    if (!P.diving) return toast('물속에서만 깊이 잠수할 수 있어요');
    var bed = nearestSeabed(4.2) || nearestFish(4.2);
    if (!bed) return toast('가까이에 해양생물이 없어요 — 조금 더 헤엄쳐 보세요');
    toast('🫧 깊이 잠수! 해양생물에게 다가갑니다');
    DIVE.target = -2.2;
    P.diveDeep = 1;
    setTimeout(function () {
      DIVE.target = 0;
      diveCatch();
      bumpStat('diveCatch');
      P.diveDeep = 0;
    }, 620);
  }

  /* ── 주민 대사 다양화 ── */
  function villagerLine(n) {
    var hour = gameHour();
    var v = n.def || {};
    var L = [
      '오늘 날씨 좋지! 같이 산책할래?',
      '네 집 정말 멋지다! 나도 꾸며 볼래.',
      '이 섬에 오니까 매일이 즐거워!',
      '혹시 내 부탁 하나 들어줄래?',
      '도감을 채우면 박물관이 더 풍성해져!',
      (hour < 11 ? '아침엔 역시 ' + (v.name || '친구') + '랑 마실이 최고야.' : hour < 17 ? '점심 먹고 광장에서 놀래?' : '저녁 노을이 정말 예뻐. 같이 볼래?'),
      '요즘 마을에 새로운 포켓몬이 자주 보여. 서식지 가구를 놓아 봐!',
      '덩쿠림보 박사님이 재건 계획을 세우고 계셔. 안내소에 가 봐.',
      '이끼만보는 아직 자고 있어… 맛있는 걸 주면 깨어날지도?',
      '창백카츄가 오늘 기분이 좋아 보였어.'
    ];
    return L[Math.abs(hashStr((n.id || '') + Math.floor(Date.now() / 45000))) % L.length];
  }

  window.POKO = {
    open: open, stop: stop,
    /* 검증용 — 게임이 실제로 쓰는 옵션 그대로 다음 문제를 뽑는다 */
    debugQuestion: function () {
      if (!window.QUIZ || !QUIZ.nextAsync) return Promise.resolve(null);
      return QUIZ.nextAsync(curSubject(), { hard: S.diff() === 'hard', gameId: 'poko' });
    },
    canWalk: function (fx, fz, nx, nz) { return canWalk(fx, fz, nx, nz); },
    npcList: function () { return npcObjs.map(function (n) { return { id: n.id, name: n.name, kind: n.kind, mon: n.mon }; }); },
    talkTest: function (name) {
      const n = npcObjs.find(function (x) { return x.name === name; }) || npcObjs.find(function (x) { return x.kind === 'villager'; });
      if (!n) return null;
      talkTo(n);
      return n.name;
    },
    dialogInfo: function () {
      if (!dlgEl) return null;
      return { title: (dlgEl.querySelector('h3') || {}).textContent, body: (dlgEl.querySelector('.dlg-body') || {}).textContent,
        acts: [...dlgEl.querySelectorAll('.dlg-acts button')].map(function (b) { return b.textContent; }) };
    },
    clickAct: function (label) {
      if (!dlgEl) return false;
      const b = [...dlgEl.querySelectorAll('.dlg-acts button')].find(function (x) { return x.textContent.indexOf(label) >= 0; });
      if (!b) return false;
      b.click(); return true;
    },
    interiorOpen: function () { return { open: INT.open, id: INT.id }; },
    wildInfo: function () { return { n: wilds.length, list: wilds.map(function (w) { return { name: w.p.k, types: w.p.t }; }) }; },
    spawnTest: function (n) { for (let i = 0; i < (n || 6); i++) spawnWild(); return wilds.length; },
    learnTest: function (k) { return learnSkill(k || 'water'); },
    sailTest: function (i) { const isl = CAT.islands[(i || 0) % CAT.islands.length]; const ok = sailTo(isl); return { ok: ok, current: PS.currentIsland || null, coins: PS.coins, left: laprasLeftToday(), voyaging: VOYAGING.on }; },
    /* 22차 — 라프라스 항해 검증용 */
    lapras: function () {
      const ld = laprasDay();
      const st = (window.SND && SND.voyageState) ? SND.voyageState() : null;
      return {
        day: ld.day, used: ld.n || 0, cap: LAPRAS_DAILY, left: laprasLeftToday(), lastSong: ld.song,
        voyaging: VOYAGING.on, t: +VOYAGING.t.toFixed(2), dir: VOYAGING.dir, seconds: VOYAGE_SECONDS,
        voyageSong: VOYAGING.song, voyageSongName: VOYAGING.songName, snd: st,
        totalSongs: (window.SND && SND.VOYAGE_SONGS) ? SND.VOYAGE_SONGS.length : 0
      };
    },
    voyageSkip: function () {
      if (!VOYAGING.on) return false;
      VOYAGING.startAt = performance.now() - (VOYAGE_SECONDS * 1000 + 60);
      updateVoyage();
      return true;
    },
    voyageStart: function (dir) {
      if (dir === 'back') return startVoyage('back');
      const sp = ISL_SPOTS[0], isl = CAT.islands[0];
      return startVoyage('out', { id: isl.id, spot: sp, name: isl.name });
    },
    goDock: function (islandId) {
      const sp = ISL_SPOTS.find(function (x) { return x.id === islandId; }) || ISL_SPOTS[0];
      if (!sp || !sp.dock) return null;
      PS.currentIsland = sp.id;
      placePlayerAt(sp.dock.x + 0.6, sp.dock.z - 1.0);
      updateCamera(0, true); saveState(); updateHUD();
      const cap = npcObjs.filter(function (n) { return n.kind === 'lapras' && n.island === sp.id; })[0];
      return { island: sp.id, dock: sp.dock, captain: cap ? { x: +cap.obj.position.x.toFixed(1), z: +cap.obj.position.z.toFixed(1), d: +dist(P.pos.x, P.pos.z, cap.obj.position.x, cap.obj.position.z).toFixed(2) } : null };
    },
    dockCaptains: function () {
      return npcObjs.filter(function (n) { return n.kind === 'lapras'; }).map(function (n) {
        return { id: n.id, island: n.island || null, x: +n.obj.position.x.toFixed(1), z: +n.obj.position.z.toFixed(1) };
      });
    },
    docks: function () {
      return ISL_SPOTS.map(function (sp) { return { id: sp.id, dock: sp.dock || null, bench: sp.bench }; });
    },
    hud: function () {
      const d = $('#p3-ditto'), f = $('#p3-fxbadge'), a = $('#p3-act'), h = $('#p3-hint');
      return {
        ditto: d ? { display: d.style.display || '', vis: d.offsetParent !== null } : null,
        fxbadge: f ? { on: f.classList.contains('on'), display: f.style.display || '', text: f.textContent } : null,
        act: a ? a.querySelector('.lab').textContent : null,
        hint: h ? h.textContent : ''
      };
    },
    cry: function (id) { return window.CRY ? CRY.play(id) : null; },
    walkWhy: function (x, z) {
      const here = hereIsland();
      return {
        here: here ? { id: PS.currentIsland, x: here.x, y: here.y, r: here.r } : null,
        dist: here ? +Math.hypot(x - here.x, z - here.y).toFixed(1) : null,
        limit: here ? +(here.r * 1.35 + 4).toFixed(1) : null,
        islandSpot: !!islandSpotAt(x, z),
        wall: wallNear(x, z), blocked: blockedStep(x, z), solid: !!solidAt(x, z, 0),
        surf: { t: W.typeAt(x, z), water: W.isWater(x, z), h: +W.hAt(x, z).toFixed(2) },
        can: canWalk(P.pos.x, P.pos.z, x, z), toast: ($('#p3-toast') || {}).textContent
      };
    },
    cryState: function () { return window.CRY ? CRY.stats() : null; },
    setWeather: function (w) { PS.weather = w; PS.weatherDay = dateKey(); applyWeatherVisual(); return PS.weather; },
    nearBench: function () { return !!nearCraftBench(); },
    benchInfo: function () { return W.homeBench ? { x: W.homeBench.x, z: W.homeBench.z } : null; },
    waterNear: function (r) {
      const R = r || 40;
      for (let rr = 2; rr <= R; rr += 2) for (let a = 0; a < 24; a++) {
        const x = P.pos.x + Math.cos(a / 24 * Math.PI * 2) * rr, z = P.pos.z + Math.sin(a / 24 * Math.PI * 2) * rr;
        const t = W.typeAt(x, z);
        if (t === T.SEA || t === T.DEEP || t === T.RIVER || t === T.LAKE) return { x: x, z: z, type: t };
      }
      return null;
    },
    doorProps: function () {
      let bad = 0;
      (W.doors || []).forEach(function (d) {
        W.trees.forEach(function (t) { if (Math.hypot(t.x - d.x, t.y - d.z) < 3.6) bad++; });
        W.rocks.forEach(function (r2) { if (Math.hypot(r2.x - d.x, r2.y - d.z) < 3.6) bad++; });
      });
      return bad;
    },
    panelInfo: function () {
      const p = $('#p3-panel');
      return p ? { on: p.classList.contains('on'), text: p.innerText.slice(0, 600) } : null;
    },
    panelButtons: function () { return [...document.querySelectorAll('#p3-panel button')].map(function (b) { return { t: b.textContent.trim().slice(0, 30), dis: !!b.disabled }; }); },
    openTest: function (n) { openPanel(n); return !!curPanel; },
    debug20: function () {
      return {
        islands: ISL_SPOTS.map(function (s0) { return { id: s0.id, x: s0.x, y: s0.y, r: s0.r, theme: s0.biome.theme, feature: s0.feature ? s0.feature.kind : null, pond: s0.pond }; }),
        buildings: W.buildings.map(function (b) { return { id: b.id, kind: b.kind, name: b.name, w: b.w, h: b.h, shape: b.shape || '', island: b.island || '' }; }),
        recipes: { open: openRecipes().length, craftAll: recipeCount('craft').all, cookAll: recipeCount('cook').all },
        skill: { left: skillLeftToday(), cap: skillDailyCap() },
        status: PS.status, visitorDay: PS.visitorDay || null, currentIsland: PS.currentIsland || null,
        interiors: Object.keys(INT_SPEC), doors: (W.doors || []).length,
        icons: { 풀: pokIcon('풀'), 수박씨앗: pokIcon('수박 씨앗', '🌱'), 민트벽지: pokIcon('민트 벽지', '🧱'), 딸기케이크: pokIcon('딸기 케이크', '🍰') }
      };
    },
    unlockRecipeTest: function (kind) { return unlockRandomRecipe(kind || 'craft', 1); },
    weatherInfo: function () { return G && G.wfx ? { type: G.wfx.userData.type, size: G.wfx.material.size, map: !!G.wfx.material.map } : null; },
    skyInfo: function () { return G ? { stars: !!(G.stars && G.stars.visible), galaxy: !!(G.galaxy && G.galaxy.visible), moon: !!(G.skyMoon && G.skyMoon.visible), hasStars: !!G.stars, hasGalaxy: !!G.galaxy, hasMoon: !!G.skyMoon } : null; },
    setHour: function (h) { if (G) E3D.applySky(G, h, { rain: PS.weather === 'rain', snow: PS.weather === 'snow', fog: PS.weather === 'fog' }, gameMonth()); return !!(G && G.galaxy && G.galaxy.visible); },
    clearWilds: function () { wilds.forEach(function (w) { if (w.obj && w.obj.parent) w.obj.parent.remove(w.obj); }); wilds.length = 0; PS.visitorDay = null; return 0; },
    /* 20차: 메인 설정의 초기화 — 저장소를 지우고 메모리·세계·NPC까지 처음 상태로 되돌린다 */
    hardReset: function () {
      try { if (running) stop(); } catch (e) { }
      try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
      PS = defaultState(); PS.charCreated = false; DIRTY = false;
      try {
        W.buildings.length = 0; W.trees.length = 0; W.rocks.length = 0; W.flowers.length = 0; W.farmPlots.length = 0;
        ISL_SPOTS.length = 0;
        W.type.fill(0); W.h.fill(0); W.block.fill(0); W.ramp.fill(0);
        W.ready = false;
        npcObjs.forEach(function (n) { if (n.obj && n.obj.parent) n.obj.parent.remove(n.obj); });
        npcObjs = [];
        TCH.clear(); PCHUNKS.clear();
        Object.keys(PRE).forEach(function (k) { delete PRE[k]; });
        if (typeof wilds !== 'undefined') wilds.length = 0;
      } catch (e) { }
      if (G && G.renderer && G.renderer.dispose) { try { G.renderer.dispose(); } catch (e) { } }
      G = null; stage = null; worldRoot = null; terrainGroup = null; terrainMesh = null; waterMesh = null;
      playerObj = null; playerChar = null; propRoot = null; buildingRoot = null; groundObj = null;
      try { surfReset(); } catch (e) { }
      try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
      return true;
    },
    closeTop: closeTop, closeAll: closeAll,
    mpJoin: mpJoin, mpLeave: mpLeave, mpMove: mpMove, mpEmote: mpEmote, mpSay: mpSay,
    mpState: function () { return MP_ST.obj ? { name: MP_ST.name, x: MP_ST.obj.position.x, z: MP_ST.obj.position.z, msg: !!MP_ST.msg } : null; },
    isPlaying: function () { return !!running && !INT.open; },
    back: function () {
      if (dlgEl) { closeDialog(); return true; }
      if (curPanel) { return backPanel(); }
      return false;
    },
    hasPanel: function () { return !!curPanel; },
    state: function () { return PS; },
    world: W,
    player: P,
    enter: function (id) { enterInterior(id); },
    interior: function () { return { open: INT.open, id: INT.id, npcs: INT.npcs.map(function (n) { return n.name; }) }; },
    look: LOOK,
    charLook: function () {
      if (!playerChar) return null;
      const c = playerChar.cfg || {};
      return {
        top: c.outfit && c.outfit.topColor, hair: c.hair && c.hair.color,
        leg: c.outfit && c.outfit.botColor, skin: c.skin,
        protag: (playerChar.cfg && PS.protag) || null
      };
    },
    panel: function (n) { openPanel(n); },
    /* 26차 검증용 — 머리색·손에 든 3D·NPC 이름·물놀이 폼·제작대·토목 상태 */
    dbg26: function () {
      const hair = [];
      try {
        if (GLBH.inst && GLBH.inst.rig) { /* 뼈 정보 */ }
        const src = GLBH.inst;
        if (src && src.group) {
          src.group.traverse(function (o) {
            if (!o.isMesh || !o.material || !o.material.color) return;
            if (o.material.userData && o.material.userData.hair) hair.push('#' + o.material.color.getHexString());
          });
        }
      } catch (e) { }
      const bone = GLBH.inst && GLBH.inst.rig && GLBH.inst.rig.bones ? GLBH.inst.rig.bones.wristR : null;
      let heldInHand = false;
      try { if (HELD3D.grp && bone) heldInHand = (HELD3D.grp.parent === bone) && HELD3D.grp.visible; } catch (e) { }
      let hairDetail = [];
      try {
        const seen = {};
        if (GLBH.inst) GLBH.inst.group.traverse(function (o) {
          if (!o.isMesh || !o.material || !o.material.color) return;
          const m = o.material;
          if (!m.userData || !m.userData.hair) return;
          if (seen[m.uuid]) return;
          seen[m.uuid] = 1;
          hairDetail.push({ hex: '#' + m.color.getHexString(), base: m.userData.hairBase, name: o.name, mesh: !!o.isSkinnedMesh });
        });
      } catch (e) { }
      return {
        glbId: GLBH.id, hair: hair, hairDetail: hairDetail, held: P.holding ? P.holding.name : null, heldInHand: heldInHand,
        dailyN: (DAILY_WILD.list || []).length, pokoN: (window.POKOPIA || []).length,
        npcs: npcObjs.map(function (n) { return n.name; }),
        infoBench: W.infoBench || null, homeBench: W.homeBench || null,
        swimming: !!P.swimming, diving: !!P.diving, waterSkill: waterSkillOn(), formId: glbTargetId(),
        waterY: +P.y.toFixed(2), seaY: SEA, depthBelow: +(SEA - P.y).toFixed(2),
        pose: GLBH.wrap ? { rx: +GLBH.wrap.rotation.x.toFixed(2), y: +GLBH.wrap.position.y.toFixed(2), z: +GLBH.wrap.position.z.toFixed(2) } : null,
        rings: WFX.rings.filter(function (r) { return r.on; }).length,
        bubbles: WFX.bubs.filter(function (b) { return b.mesh.visible; }).length,
        tint: (function () { const t = document.getElementById('p3-dive-tint'); return t ? { on: t.classList.contains('on'), deep: t.classList.contains('deep') } : null; })(),
        buildJob: PS.buildJob ? { left: buildJobLeft().left, title: PS.buildJob.title } : null,
        friends: hiredList().length, cap: hireCap(), jobs: jobList().length,
        museum: (PS.museumItems || []).length, museumShown: MUSEUM_SHOWN, album: (PS.album || []).length,
        benchSolid: !!(W.solids || []).find(function (x) { return x.id === 'infoBench'; }),
        badge: !!(HERO_BADGE.spr && HERO_BADGE.spr.visible), status: PS.status ? PS.status.icon : null,
        quizOpen: !!document.getElementById('qz-wrap'),
        terra: (PS.terra || []).length, town: (PS.town || []).length,
        daily: (dailyWildSet(), (DAILY_WILD.list || []).slice(0, 15))
      };
    },
    hold: function (n) { setHolding(n || null, '🎣', null); return P.holding; },
    setHair: function (hex) { PS.hairColor = hex; PS.hairTouched = true; try { applyHeroHair(); } catch (e) { } saveState(); return hex; },
    buildBridge: function () { return buildBridge(); },
    tillAt: function (x, z) { const i = W.at(Math.round(x), Math.round(z)); if (i < 0) return null; W.type[i] = T.FARM; PS.tilled = PS.tilled || []; if (!PS.tilled.some(function (v) { return v.x === Math.round(x) && v.y === Math.round(z); })) PS.tilled.push({ x: Math.round(x), y: Math.round(z) }); updateTerrain(P.pos.x, P.pos.z, true); saveState(); return true; },
    tilledUnder: tilledUnder,
    seeds: seedList,
    plant: plantAt,
    farmColor: function () { return '#' + (TYPE_COLOR[T.FARM] || 0).toString(16).padStart(6, '0'); },
    face: function (rot) { if (playerObj) { playerObj.rotation.y = rot; } return playerObj ? playerObj.rotation.y : null; },
    closePanel: function () { closePanel(); },
    snapshot: function () {
      return { pos: { x: P.pos.x, z: P.pos.z }, panel: curPanel, stack: panelStack.slice(), page: page,
        diving: P.diving, biking: P.biking, tool: P.tool || null, at: Date.now() };
    },
    restore: function (s) {
      open();
      if (!PS || !PS.charCreated) return;   // 주인공을 만들기 전에는 이어하기 없음
      /* '홈으로'를 누른 뒤 바로 돌아오면 그 자리에서 이어진다(처음 들어올 때만 재민이의 집 앞) */
      const at = (s && s.pos) ? s.pos : homeDoorPos();
      placePlayerAt(at.x, at.z);
      P.diving = false; P.biking = false; P.tool = null;
      P.swimming = W.isWater(P.pos.x, P.pos.z);
      updateCamera(0, true);
      if (s && s.panel) { panelStack = s.stack || []; curPanel = s.panel; page = s.page || 0; renderPanel(); }
    },
    toast: toast,
    addItem: addItem,
    counts: function () {
      return {
        mapW: SIZE, mapH: SIZE, bagSlots: PS.bagSlots, bagUsed: bagUsed(),
        storage: PS.storage.length, storageMax: PS.storageMax,
        villagers: PS.villagers.length, islands: CAT.islands.length,
        facilitiesPlaced: PS.facilities.length, charCreated: !!PS.charCreated
      };
    },
    leave: function () { leaveInterior(); },
    debug: {
      setTime: function (h) { PS.timeMode = 'custom'; PS.customHour = h | 0; applyWeatherVisual(); updateHUD(); return PS.customHour; },
      /* 27차 — 물높이·자세·연출 확인 */
      waterPose: function () {
        return { swimming: !!P.swimming, diving: !!P.diving, waterSkill: waterSkillOn(), formId: glbTargetId(), glbId: GLBH.id,
          y: +P.y.toFixed(2), sea: SEA, depthBelow: +(SEA - P.y).toFixed(2),
          poseOn: WPOSE.on, rx: GLBH.wrap ? +GLBH.wrap.rotation.x.toFixed(2) : null,
          rings: WFX.rings.filter(function (r) { return r.on; }).length, bubbles: WFX.bubs.filter(function (b) { return b.mesh.visible; }).length };
      },
      goWaterNow: function (deep) {
        /* 검증용 — 바다 한가운데로 옮긴다 */
        for (let t = 0; t < 400; t++) {
          const x = 8 + Math.random() * 484, z = 8 + Math.random() * 484;
          if (W.isWater(x, z) && (deep ? W.isDeep(x, z) : true)) {
            P.pos.x = x; P.pos.z = z; P.y = SEA - 0.4; P.target = null; P.vx = 0; P.vz = 0;
            if (playerObj) playerObj.position.set(x, P.y, z);
            try { camPos.x = x; camPos.z = z; } catch (e) { }
            P.swimming = true; P.diving = false;
            return { x: +x.toFixed(1), z: +z.toFixed(1), deep: W.isDeep(x, z) };
          }
        }
        return null;
      },
      setDive: function (on) { if (on && !P.swimming) P.swimming = true; P.diving = !!on; updateHUD(); return !!P.diving; },
      setLook: function (yaw, pitch, dist) {
        if (yaw != null) LOOK.yaw = yaw;
        if (pitch != null) LOOK.pitch = clamp(pitch, LOOK.minPitch, LOOK.maxPitch);
        if (dist != null) LOOK.dist = dist;
        updateCamera(0, true);
        return { yaw: LOOK.yaw, pitch: LOOK.pitch, dist: LOOK.dist };
      },
      geoTypes: function (id) {
        const b = W.buildings.find(function (x) { return x.id === id; });
        if (!b || !b.obj) return null;
        const t = [];
        b.obj.traverse(function (o) { if (o.isMesh && o.geometry) t.push(o.geometry.type); });
        return t;
      },
      bldList: function () {
        return { root: buildingRoot ? buildingRoot.children.length : -1,
          list: W.buildings.map(function (b) { return { id: b.id, kind: b.kind, shape: b.shape, cx: +b.cx.toFixed(1), cy: +b.cy.toFixed(1), obj: !!b.obj }; }) };
      },
      /* 29차 — 카메라 시야각(위아래) 검증용 */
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
        LOOK.pitch = clamp(p, LOOK.minPitch, LOOK.maxPitch);
        updateCamera(0, true);
        return this.camInfo();
      },
      /* 29차 — 집 앞 푯말(집주인 포켓몬) 상태 */
      signposts: function () {
        return (W.buildings || []).filter(function (b) { return !!b.postSign; }).map(function (b) {
          const ps = b.postSign;
          return {
            id: b.id, kind: b.kind, name: b.name, slot: b.slot, dex: ps.dex,
            x: +(b.cx + ps.grp.position.x).toFixed(2), z: +(b.cy + ps.grp.position.z).toFixed(2),
            face: ps.face.visible, boardW: +ps.face.geometry.parameters.width.toFixed(2),
            boardH: +ps.face.geometry.parameters.height.toFixed(2)
          };
        });
      },
      /* 29차 — 건물 정면에서 문·이름판이 가려지지 않는지 확인
         · 문 앞에서 문 쪽으로 광선을 쏘아, 첫 충돌이 그 건물 자신인지 본다
         · 나무·바위·풀숲(인스턴스)은 좌표로 직접 확인한다 */
      entryCheck: function (id) {
        const b = W.buildings.find(function (x) { return x.id === id; });
        if (!b || !b.obj || !G || G.fallback) return null;
        const front = b.cy + (b.entryZ || (b.h * 0.86) / 2);
        const yBase = b.obj.position.y;
        const rc = new THREE.Raycaster();
        const meshTargets = [];
        buildingRoot.traverse(function (o) { if (o.isMesh && !o.isInstancedMesh && o !== b.obj) meshTargets.push(o); });
        const out = [];
        [[0.9, 0], [1.55, 0], [1.86, 0]].forEach(function (pt) {
          const from = new THREE.Vector3(b.cx, yBase + pt[0] + 1.2, front + 6.5);
          const to = new THREE.Vector3(b.cx, yBase + pt[0], front + 0.12);
          rc.set(from, to.clone().sub(from).normalize());
          rc.far = from.distanceTo(to) + 0.3;
          let first = null;
          meshTargets.forEach(function (o) {
            let h = null;
            try { h = rc.intersectObject(o, false); } catch (e) { h = null; }
            if (h && h.length && (!first || h[0].distance < first.distance)) first = h[0];
          });
          let selfHit = null;
          try { const hs = rc.intersectObject(b.obj, true); if (hs.length) selfHit = hs[0]; } catch (e) { }
          let binfo = null;
          if (first) {
            const wp = new THREE.Vector3(); first.object.getWorldPosition(wp);
            let nm = '', p = first.object, chain = [];
            while (p && chain.length < 4) { chain.push(p.name || p.type); p = p.parent; }
            binfo = { dist: +first.distance.toFixed(2), type: first.object.geometry.type,
              pos: [+wp.x.toFixed(1), +wp.y.toFixed(1), +wp.z.toFixed(1)], chain: chain.join('<') };
          }
          out.push({
            y: pt[0],
            blockedBy: binfo,
            self: selfHit ? +selfHit.distance.toFixed(2) : null,
            ok: !!selfHit && (!first || selfHit.distance <= first.distance + 0.05)
          });
        });
        /* 앞마당에 나무·바위·풀숲이 서 있는지 */
        function near(arr, r) {
          if (!arr) return 0;
          let n = 0;
          for (let i = 0; i < arr.length; i++) {
            const o = arr[i];
            if (Math.abs(o.x - b.cx) < 1.6 && o.y > front - 0.6 && o.y < front + 3.2) n++;
          }
          return n;
        }
        return {
          id: id, kind: b.kind, shape: b.shape || '', front: +front.toFixed(2), probes: out,
          props: { trees: near(W.trees, 0), bushes: near(W.bushes, 0), rocks: near(W.rocks, 0) }
        };
      },
      /* 29차 — 이웃 집 이름·간판·푯말 한번에 */
      homesInfo: function () {
        return (W.buildings || []).filter(function (b) { return b.kind === 'home' || b.kind === 'vhome'; }).map(function (b) {
          return {
            id: b.id, slot: b.slot, name: b.name, shape: b.shape || '',
            signTex: !!(b.sign && b.sign.material && b.sign.material.map),
            post: b.postSign ? { dex: b.postSign.dex, face: b.postSign.face.visible } : null,
            owner: (b.kind === 'vhome') ? (CRY.nameOf((PS.villagers || [])[b.slot], CRY.dexOf((PS.villagers || [])[b.slot])) || '') : ''
          };
        });
      },
      styles: function () { return BUILD_STYLES.map(function (s2) { return { id: s2.id, name: s2.name, shape: s2.shape, lv: s2.lv, mats: s2.mats, secs: s2.secs }; }); },
      cast: function (k) { castSkill(k); return { fires: FIRES.length }; },
      fires: function () {
        return { n: FIRES.length, light: FIRES.map(function (f) { return f.light ? +f.light.intensity.toFixed(2) : null; }),
          kids: FIRES.map(function (f) { return f.g.children.length; }),
          pos: FIRES.map(function (f) { return [+f.g.position.x.toFixed(2), +f.g.position.y.toFixed(2), +f.g.position.z.toFixed(2)]; }) };
      },
      cookReady: function () { return !!nearCookStation(); },
      colors: function () {
        if (!GLBH.inst || !GLBH.inst.group) return null;
        const out = [];
        GLBH.inst.group.traverse(function (o) {
          if (!o.isMesh && !o.isSkinnedMesh) return;
          const arr = Array.isArray(o.material) ? o.material : [o.material];
          arr.forEach(function (m) {
            if (!m || !m.color) return;
            const u = m.userData || {};
            out.push({ hex: '#' + m.color.getHexString(), part: u.part || '', hair: !!u.hair });
          });
        });
        return { id: GLBH.id, ditto: dittoFormOn(), list: out };
      },
      equipColor: function (part, hex) {
        PS.equipped = PS.equipped || {};
        PS.equipped[part] = { name: part, color: hex };
        applyGlbEquips(); saveState();
        return PS.equipped[part].color;
      },
      selectSkill: function (k) { selectSkill(k); return { skill: activeSkill(), kind: TFX.kind, formId: glbTargetId() }; },
      /* 30차 검증용 — 기술창 상태·기술 선택·물가 이동 */
      /* 30차 검증용 — 기술창 상태·기술 선택·물가 이동 */
      skillPanel: function () {
        const p = $('#p3-panel');
        const open = !!(p && p.classList.contains('on') && curPanel === 'skill');
        return {
          open: open, panel: curPanel,
          title: open ? ((p.querySelector('.p3p-head b') || {}).textContent || '') : '',
          rows: open ? Array.prototype.map.call(p.querySelectorAll('.p3p-row'), function (r) {
            const b = r.querySelector('button');
            return { k: r.dataset.skill || '', name: ((r.querySelector('b') || {}).textContent || ''), has: !!b };
          }) : []
        };
      },
      pickSkill: function (k) {
        const p = $('#p3-panel');
        if (!p) return false;
        const btn = p.querySelector('.p3p-row[data-skill="' + k + '"] button');
        if (!btn) return false;
        btn.click(); return true;
      },
      panelOpen: function () { const p = $('#p3-panel'); return !!(p && p.classList.contains('on')); },
      /* 30차 검증용 — 표정·감정 표현 */
      emoteInfo: function () {
        return {
          emote: P.emoteHold, face: P.faceHold, mode: P.mode, held: !!(P.emoteHold || P.faceHold),
          charEmote: playerChar && playerChar.state ? playerChar.state.emote : null,
          charFace: playerChar && playerChar.state ? playerChar.state.face : null,
          mouth: PS.mouthShape || '', glbClip: (GLBH.inst && GLBH.inst.cur && GLBH.inst.cur._clip) ? GLBH.inst.cur._clip.name : null
        };
      },
      applyEmote: function (k) { applyEmote(k); return this.emoteInfo(); },
      applyFace: function (k) { applyFace(k); return this.emoteInfo(); },
      clearEmoteFace: function () { const h = clearEmoteFace(false); return { had: h, info: this.emoteInfo() }; },
      shore: function () {
        /* 검증용 — 행동 버튼이 '바다에 들어가기'가 되는 물가로 옮긴다 */
        for (let t = 0; t < 4000; t++) {
          const x = 12 + Math.random() * 476, z = 12 + Math.random() * 476;
          if (W.isWater(x, z)) continue;
          P.pos.x = x; P.pos.z = z; P.target = null; P.vx = 0; P.vz = 0;
          P.swimming = false; P.diving = false;
          let lab = '';
          try { lab = contextAction().label; } catch (e) { }
          if (lab !== '바다에 들어가기') continue;
          if (playerObj) playerObj.position.set(x, P.y, z);
          try { camPos.x = x; camPos.z = z; } catch (e) { }
          return { x: +x.toFixed(1), z: +z.toFixed(1), action: lab };
        }
        return null;
      },
      resetHeroForm: function () {
        var d = dittoState();
        d.skill = null; d.form = 'human'; SKILL_APPLIED = null;
        TFX.persist = false; hideTransform(true); applyDittoForm(); saveState();
        return this.formNow();
      },
      timing: function () { return { wt: P.waterT ? Math.round(performance.now() - P.waterT) : -1, dry: P.drySince ? Math.round(performance.now() - P.drySince) : -1 }; },
      /* 30차 검증용 — 탭 이동처럼 목표 지점으로 걸어가게 한다 */
      walkTo: function (x, z) {
        P.target = { x: x, z: z }; P.vx = 0; P.vz = 0;
        return { target: P.target, tile: W.typeAt(x, z) };
      },
      tileAt: function (x, z) { return W.typeAt(x === undefined ? P.pos.x : x, z === undefined ? P.pos.z : z); },
      closeAny: function () { try { closePanel(true); } catch (e) { } try { closeDialog(true); } catch (e) { } return true; },
      formNow: function () {
        return { formId: glbTargetId(), glbId: GLBH.id, skill: activeSkill(), kind: TFX.kind,
          diving: !!P.diving, swimming: !!P.swimming, poseOn: WPOSE.on, rings: TF_RINGS.length };
      },
      tfx: function () { return { skill: activeSkill(), kind: TFX.kind, target: +TFX.target.toFixed(2), form: dittoState().form, formId: glbTargetId(), glbId: GLBH.id }; },
      dittoBtn: function () { toggleDitto(); return { skill: activeSkill(), kind: TFX.kind, form: dittoState().form, formId: glbTargetId() }; },
      actionLabel: function () { try { return contextAction().label; } catch (e) { return ''; } },
      doAction: function () { try { contextAction().run(); return true; } catch (e) { return false; } },
      fireNear: function () { const f = fireRecNear(3.2); return f ? { x: f.x, y: f.y } : null; },
      place: function (x, z, yaw) { P.pos.x = x; P.pos.z = z; if (playerObj) playerObj.rotation.y = yaw == null ? 0 : yaw; P.target = null; return true; },
      save: function () { commitState(); return true; },
      placedInfo: function () { return (PS.placed || []).slice(-6); },
      restorePlaced: function () { restorePlaced(); return FIRES.length; },
      buildDemo: function (shape, dx, dz) {
        /* 검증용 — 새 모양 건물을 지금 자리 근처에 바로 세운다(저장에는 남기지 않음) */
        const x = Math.round((P.pos.x - CX) / SC + (dx || 0)), z = Math.round((P.pos.z - CY) / SC + (dz || 0));
        const bx = Math.round(CX + x * SC), by = Math.round(CY + z * SC);
        const bw = 5, bh = 5;
        const id = 'demo_' + shape + '_' + Math.floor(Math.random() * 9999);
        flattenArea(bx - 1, by - 1, bw + 2, bh + 2, 4.0);
        for (let yy = 0; yy < bh; yy++) for (let xx = 0; xx < bw; xx++) {
          const i = W.at(bx + xx, by + yy); if (i >= 0) { W.type[i] = T.PATH; W.block[i] = 1; }
        }
        const nb = { id: id, name: '데모 ' + shape, kind: 'custom', x: x, y: z, w: bw, h: bh,
          color: '#F8E0C0', roof: '#C8804A', icon: '🏠', shape: shape,
          tx: bx, ty: by, cx: bx + bw / 2, cy: by + bh / 2 };
        W.buildings.push(nb);
        clearEntryProps(nb);
        rebuildBuildings(); buildSolids();
        return { id: id, x: x, z: z, wx: bx + bw / 2, wy: by + bh / 2 };
      },
      homesList: function () {
        return (W.buildings || []).filter(function (b) { return b.kind === 'home' || b.kind === 'vhome'; }).map(function (b) {
          return { kind: b.kind, name: b.name, slot: b.slot, sign: !!b.sign,
            x: +b.cx.toFixed(1), z: +b.cy.toFixed(1), tx: b.tx, ty: b.ty, w: b.w, h: b.h };
        });
      },
      benchSolids: function () { return (W.solids || []).filter(function (s) { return /Bench/.test(String(s.id || '')); }).map(function (s) { return { id: s.id, x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1 }; }); },
      setVillagers: function (ids) { PS.villagers = (ids || []).slice(); syncVillagerHomes(); buildNPCs(); saveState(); return PS.villagers.slice(); },
      nearBench: function () { return !!nearCraftBench(); },
      playerName: function () { return PS.playerName; },
      setPlayerName: function (n) { PS.playerName = String(n || '').trim().slice(0, 12) || '리코'; refreshHomeMeta(); saveState(); return PS.playerName; },
      indoorNpcs: function () { return (INT_SPEC.info && INT_SPEC.info.npcs || []).map(function (n) { return n.name; }); },
      hours: function () { return gameHour(); },
      chunks: function () { return { terrain: TCH.size, props: PCHUNKS.size, queue: Math.max(0, T_QUEUE.length - tqIdx) }; },
      frames: function () { return { n: tick.n || 0, errs: tick.errs || 0, running: running }; },
      /* 루프 생존 확인용 — 호출할 때마다 1씩 늘어난다 */
      loopAlive: function () { return { queued: tick.queued || 0, errs: tick.errs || 0 }; },
      wilds: function () { return wilds.map(function (w) { return { id: w.id, name: w.p.k, x: +w.pos.x.toFixed(1), z: +w.pos.z.toFixed(1) }; }); },
      skills: function () { return Object.keys(learned()); },
      glb: function () {
        const box = new THREE.Box3();
        let h = 0;
        try { if (playerObj) box.setFromObject(playerObj); h = box.max.y - box.min.y; } catch (e) { }
        return {
          id: GLBH.id, loaded: !!GLBH.inst, failed: Object.keys(GLBH.failed),
          clips: GLBH.inst ? Object.keys(GLBH.inst.actions) : [],
          rings: TF_RINGS.length, worldHeight: +h.toFixed(2),
          wrap: !!(GLBH.wrap && GLBH.wrap.parent), procVisible: !!(playerChar && playerChar.group && playerChar.group.visible)
        };
      },
      glbRing: function () { spawnTfRings(); return TF_RINGS.length; },
      /* 24차 — 팔·다리 관절이 지금 얼마나 돌아가 있는지(도) */
      glbRig: function () { return GLBH.inst && GLBH.inst.rigInfo ? GLBH.inst.rigInfo() : null; },
      glbWarm: function () { return { on: GLB_WARM.on, done: GLB_WARM.done, list: glbWarmList() }; },
      /* 24차 — 기술 목록과 GLB 매칭 확인용 */
      skillDefs: function () {
        var out = [];
        Object.keys(SKILL_DEF).forEach(function (k) {
          var fx = SKILL_FX[k] || null, base = fx ? (GLB_SKILL[fx] || null) : null;
          out.push({ key: k, name: SKILL_DEF[k].name, spec: SKILL_DEF[k].spec, fx: fx,
            model: base ? base + ((!GLB_NOSEX[base] && glbGenderGirl()) ? '_girl' : '') : null,
            learned: !!learned()[k] });
        });
        return out;
      },
      setGender: function (g) { PS.gender = (g === '남' || g === 'boy') ? '남' : '여'; saveState(); rebuildPlayerLook(); return PS.gender; },
      setDitto: function (on) { dittoState().form = on ? 'ditto' : 'human'; applyDittoForm(); return dittoState().form; },
      glbMeta: function () { return { ready: GLBMETA.ready, ids: Object.keys(GLBMETA.byId), clips: Object.keys(GLBMETA.clips) }; },
      glbTarget: function () { return glbTargetId(); },
      learn: function (k) { return learnSkill(k); },
      useSkill: useSkill,
      selectSkill: selectSkill,
      activeSkill: activeSkill,
      placeLadder: placeLadder,
      placeBridge: buildBridge,
      bridges: function () { return (PS.bridges || []).map(function (b, i) { return { x: b.x, z: b.z, dir: +b.dir.toFixed(2), len: b.len, mesh: !!BUILD_OBJ.b[i] }; }); },
      ladders: function () { return (PS.ladders || []).map(function (l, i) { return { x: +l.x.toFixed(1), z: +l.z.toFixed(1), h0: +l.h0.toFixed(2), h1: +l.h1.toFixed(2), mesh: !!BUILD_OBJ.l[i] }; }); },
      starter: function () { return { kit: !!PS.starterKit, bench: !!PS.benchKit, recipes: Object.keys(PS.recipes || {}) }; },
      grantKit: grantStarterKit,
      nearObjs: function (x, z, r) {
        const out = [];
        if (!G || !G.scene) return out;
        const RR = r || 6;
        G.scene.traverse(function (o) {
          if (!o.isMesh || !o.geometry) return;
          const p = new THREE.Vector3(); o.getWorldPosition(p);
          if (Math.hypot(p.x - x, p.z - z) > RR) return;
          out.push({ type: o.type, geo: o.geometry.type, x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1),
            color: (o.material && o.material.color) ? o.material.color.getHexString() : null,
            par: o.parent && o.parent.name ? o.parent.name : (o.parent && o.parent.type) });
        });
        return out.slice(0, 60);
      },
      islands: function () {
        return ISL_SPOTS.map(function (sp) {
          return { id: sp.id, x: sp.x, z: sp.y, r: sp.r, area: Math.round(Math.PI * sp.r * sp.r),
            theme: sp.biome.theme, climate: sp.biome.climate, types: sp.biome.types, bug: sp.biome.bug, plant: sp.biome.plant,
            trees: sp.biome.trees, flowers: sp.biome.flowers, rocks: sp.biome.rocks };
        });
      },
      gotoIsland: function (id) {
        var sp = ISL_SPOTS.find(function (x) { return x.id === id; });
        if (!sp) return false;
        PS.currentIsland = id;
        placePlayerAt(sp.x + 0.5, sp.y + sp.r - 1.4);
        updateCamera(0, true); saveState();
        return true;
      },
      islandHere: function () { return { id: PS.currentIsland, theme: hereBiome() ? hereBiome().theme : null }; },
      spawnBug: spawnBug,
      spawnWild: spawnWild,
      missions: function () { return todayMissions().map(function (m) { return { id: m.id, text: m.text, p: missionProgress(m), goal: m.goal }; }); },
      ditto: function () { return dittoState(); },
      perf: function () {
        if (!G || G.fallback) return null;
        const i = G.renderer.info;
        return { ema: G.perf ? +G.perf.ema.toFixed(1) : null, tier: G.perf ? G.perf.tier : null,
          pr: G.renderer.__pr, calls: i.render.calls, tris: i.render.triangles,
          geos: i.memory.geometries, tex: i.memory.textures, shadow: G.renderer.shadowMap.enabled };
      },
      fx: function () { return { kind: TFX.kind, amp: +TFX.amp.toFixed(3), hold: +TFX.hold.toFixed(2), target: TFX.target, swimming: !!P.swimming, diving: !!P.diving, items: TFX.rig ? TFX.rig.items.filter(function (o) { return o.visible; }).length : -1 }; },
    dittoView: function () { return { blob: !!DITTO_BLOB, blobVis: !!(DITTO_BLOB && DITTO_BLOB.visible), vis: playerObj ? playerObj.children.map(function (c) { return c.visible; }) : null, mode: playerChar ? playerChar.state.mode : null }; },
      toggleDitto: toggleDitto,
      env: envTags,
      npcList: function () { return npcObjs.map(function (n) { return { kind: n.kind, id: n.id, name: n.name, mon: n.mon }; }); },
      villagersFixed: function () { return { pool: VILLAGER_POOL.map(function (v) { return v.id; }), fixed: Object.keys(FIXED_SPECIES), named: NAMED_NPC.map(function (n) { return n.mon; }) }; },
      findWild: function (id) { return wilds.filter(function (w) { return w.id === id; }).length; },
      giveItem: function (name, icon, cat) { addItem(name, icon || '🍓', 1, { cat: cat || '작물' }); return PS.bag.length; },
      itemMenu: function (name) { const s = PS.bag.find(function (x) { return x.name === name; }); if (!s) return false; openItemMenu(s, PS.bag.indexOf(s)); return true; },
      edible: function (name) { const s = PS.bag.find(function (x) { return x.name === name; }); return s ? isEdible(s) : null; },
      diveReady: function () { return { diving: !!P.diving, swimming: !!P.swimming, deep: !!P.diveDeep }; },
      bond: function (id) { return (PS.bond && PS.bond[id]) || 0; },
      spawnWild: spawnWild,
      walkTo: function (x, z) { P.pos.x = x; P.pos.z = z; if (playerObj) playerObj.position.set(x, Math.max(W.hAt(x, z), SEA), z); updateTerrain(x, z, true); updateProps(x, z); },
      findWater: function (kind) {
        const want = kind === 'sea' ? [T.SEA, T.DEEP] : kind === 'river' ? [T.RIVER] : [T.LAKE];
        let best = null;
        for (let y = 3; y < SIZE - 3; y += 2) {
          for (let x = 3; x < SIZE - 3; x += 2) {
            if (want.indexOf(W.type[y * SIZE + x]) < 0) continue;
            const d = dist(x, y, P.pos.x, P.pos.z);
            if (best && d > best.d) continue;
            const dx = [1, -1, 0, 0, 1, 1, -1, -1], dz = [0, 0, 1, -1, 1, -1, 1, -1];
            for (let k = 0; k < 8; k++) {
              const nx = x + dx[k], nz = y + dz[k];
              if (!W.isWater(nx, nz) && !blockedStep(nx, nz) && !wallNear(nx, nz)) { best = { x: nx, z: nz, wx: x, wz: y, d: d }; break; }
            }
          }
        }
        return best ? { x: best.x, z: best.z, wx: best.wx, wz: best.wz, d: +best.d.toFixed(1) } : null;
      },
      goBug: function () {
        const b = nearestBug(200);
        if (!b) return null;
        const x = b.obj.position.x + 1.1, z = b.obj.position.z + 1.1;
        this.walkTo(x, z);
        return { name: b.sp.name, x: x, z: z };
      },
      goFlower: function () {
        const fl = nearList(W.flowers, 'f', 1e9);
        if (!fl) return null;
        this.walkTo(fl.o.x + 0.8, fl.o.y + 0.8);
        return { x: fl.o.x, z: fl.o.y };
      },
      bugNear: function () {
        const b = nearestBug(50);
        return b ? { name: b.sp.name, d: +dist(P.pos.x, P.pos.z, b.obj.position.x, b.obj.position.z).toFixed(2) } : null;
      },
      bugInfo: function () { return bugs.map(function (b) { return { name: b.sp.name, x: +b.obj.position.x.toFixed(2), z: +b.obj.position.z.toFixed(2) }; }); },
      spawnBug: function () { spawnBug(); return bugs.length; },
      canWalkTo: function (x, z) { return canWalk(P.pos.x, P.pos.z, x, z); },
      posFull: function () { return { x: +P.pos.x.toFixed(2), z: +P.pos.z.toFixed(2), swimming: !!P.swimming, diving: !!P.diving, holding: P.holding ? P.holding.name : null }; },
      aim: function (yaw) { LOOK.yaw = yaw; return LOOK.yaw; },
      stats: function () { return { gathered: PS.stats.gathered, caught: PS.stats.caught, watered: PS.stats.watered || 0 }; },
      toastText: function () { const t = $('#p3-toast'); return t ? t.textContent : ''; },
      bagNames: function () { return PS.bag.map(function (s) { return s.name + 'x' + s.n; }); },
      goWater: function (kind) {
        const s = this.findWater(kind || 'lake');
        if (!s) return null;
        this.walkTo(s.x, s.z);
        return s;
      },
      surface: function (x, z) { return { h: W.hAt(x, z), type: W.typeAt(x, z), water: W.isWater(x, z) }; },
      intStyles: function () { return { id: INT.id, floor: INT.floor, sig: INT.styleSig || null }; },
      /* 자연물 — 지면 붙임·채집 제거·10분 리스폰 검증용 */
      propInfo: function (kind, i) {
        const list = kind === 'r' ? W.rocks : kind === 't' ? W.trees : kind === 'f' ? W.flowers : PROP_BUSH_LIST;
        const o = list[i]; if (!o) return null;
        const g2 = goneState();
        const meshY = (function () {
          if (o.m1) return new THREE.Vector3().setFromMatrixPosition(o.m1).y;
          if (o.m2) return new THREE.Vector3().setFromMatrixPosition(o.m2).y;
          if (o.m) return new THREE.Vector3().setFromMatrixPosition(o.m).y;
          return null;
        })();
        return {
          kind: kind, i: i, x: o.x, z: o.y || o.z, ground: +surfaceY(o.x, o.y).toFixed(3),
          meshY: meshY == null ? null : +meshY.toFixed(3), hidden: !!g2[kind][i],
          respawnIn: g2[kind][i] ? Math.round((g2[kind][i] - Date.now()) / 1000) : 0, count: list.length
        };
      },
      propNearest: function (kind) {
        const list = kind === 'r' ? W.rocks : kind === 't' ? W.trees : kind === 'f' ? W.flowers : PROP_BUSH_LIST;
        const g2 = goneState();
        let best = null, bd = 1e9;
        for (let i = 0; i < list.length; i++) {
          if (g2[kind][i]) continue;
          const d = dist(P.pos.x, P.pos.z, list[i].x, list[i].y);
          if (d < bd) { bd = d; best = i; }
        }
        return best == null ? null : { i: best, d: +bd.toFixed(2) };
      },
      /* 9회 채집 · 5분 다른 자리 리스폰 검증용 */
      node: function (kind, i) {
        const list = kind === 'r' ? W.rocks : W.trees;
        const o = list[i]; if (!o) return null;
        const g2 = goneState();
        const rel = PS.reloc && PS.reloc[kind] && PS.reloc[kind][i];
        return { kind: kind, i: i, hits: nodeHits(kind, i), max: NODE_MAX, x: +o.x.toFixed(2), z: +o.y.toFixed(2),
          ck: o.ck, sl: o.sl, hidden: !!g2[kind][i], respawnIn: g2[kind][i] ? Math.round((g2[kind][i] - Date.now()) / 1000) : 0,
          reloc: !!rel };
      },
      nodeForceDone: function (kind, i) {
        const nb = nodeBook(kind);
        nb[i] = NODE_MAX - 1;
        return nb[i];
      },
      relocateNow: function (kind, i) { return relocateNode(kind, i); },
      pre: function (key) { const e = PRE[key]; return e ? { t: e.t.length, r: e.r.length, f: e.f.length, b: e.b.length } : null; },
      chunk: function (key) { const c = PCHUNKS.get(key); return c ? { group: !!c.group, rocks: c.rocks ? c.rocks.count : null, trees: c.trunk ? c.trunk.count : null, empty: !!c.empty } : null; },
      chunkKeys: function () { return Array.from(PCHUNKS.keys()); },
      forceChunk: function (key) { dropPropChunk(key); makePropChunk(key); return this.chunk(key); },
      chunkHere: function () { return { x: P.pos.x, z: P.pos.z, key: pkey(P.pos.x, P.pos.z), PCH: PCH, SIZE: SIZE, SC: SC, queue: Math.max(0, P_QUEUE.length - pqIdx) }; },
      tool: function () { return { held: P.holding ? P.holding.name : null, tool: heldTool(), water: waterKindNear(3.8) }; },
      hold: function (name, icon) {
        if (!name) { setHolding(null); return null; }
        setHolding(name, icon || (name.indexOf('낚시') >= 0 ? '🎣' : name.indexOf('물') >= 0 ? '💧' : name.indexOf('새총') >= 0 ? '🎯' : name.indexOf('잠자리') >= 0 ? '🦋' : name.indexOf('곡괭') >= 0 ? '⛏️' : name.indexOf('도끼') >= 0 ? '🪓' : name.indexOf('삽') >= 0 ? '🪏' : '📦'));
        updateHUD();
        return P.holding;
      },
      action: function () { return contextAction(); },
      fishPools: function () {
        const out = {};
        Object.keys(FRESH_FISH).forEach(function (k) { out[k] = FRESH_FISH[k].map(function (r) { return r[0]; }); });
        out.sea = pickFishSeaNames();
        return out;
      },
      propGather: function (kind, i) {
        if (kind === 't') { gatherTree(W.trees[i]); return true; }
        if (kind === 'r') { mineRock({ o: W.rocks[i], i: i, d: 0 }); return true; }
        if (kind === 'f') { propHide('f', i); return true; }
        propHide('p', i); return true;
      },
      propForceRespawn: function () {
        const g2 = goneState();
        let n = 0;
        ['t', 'r', 'f', 'p'].forEach(function (k) {
          Object.keys(g2[k]).forEach(function (key) { g2[k][key] = 1; n++; });
        });
        propRevive(Date.now());
        return n;
      },
      propGone: function () { return JSON.parse(JSON.stringify(goneState())); },
      occ: function () {
        const out = [];
        Object.keys(OCC.on).forEach(function (k) { const r = OCC.on[k]; out.push({ key: k, kind: r.kind, i: r.i, op: r.kind === 'b' && r.obj ? (r.obj.userData.__fadeList || []).map(function (o) { return +o.material.opacity.toFixed(2); })[0] : null }); });
        return out;
      },
      bagAdd: function (name, n, cat) { return addItem(name, '🪵', n || 1, cat ? { cat: cat } : {}); },
      bag: function () { return PS.bag.map(function (s) { return { name: s.name, n: s.n, cat: s.cat, stack1: !!s.stack1 }; }); },
      bagUsed: function () { return { used: bagUsed(), slots: PS.bagSlots }; },
      intFloorTo: function (n) {
        INT.wantFloor = n;
        const id = INT.id || 'home';
        if (INT.open) leaveInterior(true);
        enterInterior(id);
        return INT.floor;
      },
      intColliders: function () {
        return (INT.colliders || []).map(function (c) { return { type: c.type, x: +c.x.toFixed(2), z: +c.z.toFixed(2), hw: c.hw, hd: c.hd }; });
      },
      intReach: function () { return INT.reach || null; },
      intAt: function (x, z) { const c = intHit(x, z, 0); return c ? c.type : null; },
      intWalkTo: intWalkTo,
      intAct: function () { try { return contextAction().label; } catch (e) { return 'ERR'; } },
      intCan: function (fx, fz, nx, nz) { return canWalk(fx, fz, nx, nz); },
      intTexCount: function () { return Object.keys(INT_TEX).length; },
      floor: function () { return INT.floor; },
      interior: function () {
        return {
          id: INT.id, open: INT.open, floor: INT.floor,
          stair: INT.stair ? { x: INT.stair.x, z: INT.stair.z, d: +dist(P.pos.x, P.pos.z, INT.stair.x, INT.stair.z).toFixed(2) } : null,
          npcs: INT.npcs.map(function (n) {
            const sp = n.obj && n.obj.userData ? n.obj.userData.sprite : null;
            return { name: n.name, x: n.x, z: n.z, sprite: !!(sp && sp.material && sp.material.map) };
          }),
          objs: INT.root ? INT.root.children.length : 0
        };
      },
      homes: function () {
        const hs = W.buildings.filter(function (b) { return b.kind === 'vhome'; });
        return { villagers: PS.villagers.slice(), houses: hs.length, names: hs.map(function (b) { return b.name; }) };
      },
      info: function () { return G && G.renderer ? { calls: G.renderer.info.render.calls, tris: G.renderer.info.render.triangles, geos: G.renderer.info.memory.geometries, tex: G.renderer.info.memory.textures } : null; },
      viewSpan: function () {
        if (!G || G.fallback) return null;
        const rc = new THREE.Raycaster();
        const w = G.renderer.domElement.clientWidth, h = G.renderer.domElement.clientHeight;
        function hit(px, py) {
          rc.setFromCamera({ x: px, y: py }, G.camera);
          const hs = rc.intersectObjects(terrainMesh.children, false);
          return hs.length ? hs[0].point : null;
        }
        const L = hit(-1, -0.6), R = hit(1, -0.6);
        const T = hit(0, 0.9), B = hit(0, -0.9);
        return { w: L && R ? Math.abs(R.x - L.x) : null, d: T && B ? Math.abs(B.z - T.z) : null, pxw: w, pxh: h };
      },
      shootBalloon: shootBalloon,
      hiddenToday: function () { return hiddenNPCsToday().length; },
      toggle: function (what, on) {
        if (!G || G.fallback) return;
        if (what === 'shadow') { G.renderer.shadowMap.enabled = !!on; }
        if (what === 'water') { if (waterMesh) waterMesh.visible = !!on; }
        if (what === 'sky') { if (G.skyDome) G.skyDome.visible = !!on; }
        if (what === 'clouds') { if (G.clouds) G.clouds.visible = !!on; }
        if (what === 'props' && propRoot) propRoot.visible = !!on;
      },
      teleport: function (x, z) { placePlayerAt(x, z); updateCamera(0, true); },
      tap: function (cx, cy) { tapToMove(cx, cy); },
      rayInfo: function (cx, cy) {
        const rect = G.renderer.domElement.getBoundingClientRect();
        const nx = ((cx - rect.left) / rect.width) * 2 - 1;
        const ny = -((cy - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera({ x: nx, y: ny }, G.camera);
        const hits = raycaster.intersectObjects(terrainMesh.children, false);
        return { rect: [rect.left, rect.top, rect.width, rect.height], n: hits.length, p: hits[0] ? hits[0].point : null, cam: [G.camera.position.x, G.camera.position.y, G.camera.position.z] };
      },
      spawnBug: spawnBug, catchBug: catchBug, fit: fitView, look: LOOK,
      dive: function () { toggleDive(); return { swimming: !!P.swimming, diving: !!P.diving }; },
      diving: function () { return !!P.diving; },
      seabed: function () { return seabed.map(function (s) { return { name: s.sp.name, group: s.sp.group, x: +s.obj.position.x.toFixed(1), z: +s.obj.position.z.toFixed(1) }; }); },
      spawnSeabed: function () { return !!spawnSeabed(); },
      critters: function () {
        return {
          bugs: bugs.map(function (b) { return { name: b.sp.name, group: b.sp.group, kids: b.obj.children.length, wings: (b.obj.userData.wings || []).length }; }),
          fish: fishes.map(function (f) { return { name: f.sp.name, group: f.sp.group, kids: f.obj.children.length, fins: (f.obj.userData.fins || []).length }; })
        };
      },
      /* 검증·촬영용 — 대표 곤충/해양생물을 앞에 세워 본다 */
      cam: function (d, p, yaw) {
        LOOK.dist = d; LOOK.pitch = p; if (yaw != null) LOOK.yaw = yaw;
        tick.fitT = 0; clearTimeout(fitLater.tm); clearTimeout(fitLater.tm2);
        updateCamera(0, true);
        return { dist: LOOK.dist, pitch: LOOK.pitch, yaw: LOOK.yaw };
      },
      /* 검증용 — 카메라 거리·각도를 매 프레임 고정(3초마다 fitView에 풀리지 않게) */
      /* 38차 — 지점 지정 시점: 플레이어 대신 그 좌표를 비춘다 */
      frameAt: function (x, y, z, d, p, yaw) {
        CAMLOOK.on = x != null;
        if (CAMLOOK.on) {
          CAMLOOK.x = x; CAMLOOK.y = y || Math.max(W.hAt(x, z), SEA); CAMLOOK.z = z;
          CAMLOOK.d = d || 12; CAMLOOK.p = (p == null ? 0.9 : p); CAMLOOK.yaw = (yaw == null ? 0 : yaw);
          CAMLOCK.on = false;
          updateCamera(0, true);
        }
        return { on: CAMLOOK.on, x: CAMLOOK.x, y: CAMLOOK.y, z: CAMLOOK.z, d: CAMLOOK.d, p: CAMLOOK.p, yaw: CAMLOOK.yaw };
      },
      camLock: function (d, p, yaw) {
        CAMLOOK.on = false;
        CAMLOCK.on = d != null; CAMLOCK.d = d || 0; CAMLOCK.p = p || 0; CAMLOCK.yaw = (yaw == null ? null : yaw);
        if (CAMLOCK.on) { LOOK.dist = CAMLOCK.d; LOOK.pitch = CAMLOCK.p; if (CAMLOCK.yaw != null) LOOK.yaw = CAMLOCK.yaw; updateCamera(0, true); }
        return { on: CAMLOCK.on, d: CAMLOCK.d, p: CAMLOCK.p, yaw: CAMLOCK.yaw };
      },
      critterRow: function (kind) {
        const names = kind === 'sea'
          ? ['물고기', '갑각류', '조개', '극피동물', '자포동물', '연체동물', '해조류']
          : ['나비', '잠자리', '사슴벌레', '벌', '무당벌레', '메뚜기', '거미'];
        const out = [];
        names.forEach(function (g, i) {
          const sp = (kind === 'sea' ? CAT.sea : CAT.insects).find(function (x) { return x.group === g; });
          if (!sp) return;
          const o = kind === 'sea' ? seaMesh(sp) : bugMesh(sp);
          const x = P.pos.x - 3.6 + i * 1.2, z = P.pos.z - 2.4;
          o.position.set(x, kind === 'sea' ? P.y + 0.25 : surfaceY(x, z) + 0.25, z);
          o.rotation.y = Math.PI;
          if (kind === 'sea') worldRoot.add(o); else worldRoot.add(o);
          if (kind === 'sea') fishes.push({ obj: o, sp: sp, life: 600, t: 0, dir: 0, flee: 0 });
          else bugs.push({ obj: o, sp: sp, kind: 'cricket', life: 600, t: 0, chirpT: 99, dir: 0, danger: false, flee: 0 });
          out.push(sp.name + '(' + g + ')');
        });
        return out;
      },
      critterSample: function (g) {
        const sp = (String(g).indexOf('sea') === 0) ? CAT.sea.find(function (s) { return s.group === g.slice(3); }) : CAT.insects.find(function (s) { return s.group === g; });
        if (!sp) return null;
        const o = String(g).indexOf('sea') === 0 ? seaMesh(sp) : bugMesh(sp);
        return { name: sp.name, group: sp.group, kids: o.children.length, scale: o.scale.x };
      },
      scene: function () {
        if (!G || G.fallback) return null;
        return {
          kids: G.scene.children.map(function (c) { return (c.name || c.type) + ':' + c.children.length; }),
          cam: G.camera.position.toArray().map(function (n) { return Math.round(n * 10) / 10; }),
          int: { open: INT.open, id: INT.id, floor: INT.floor, rootKids: INT.root ? INT.root.children.length : 0, rootInScene: !!(INT.root && INT.root.parent === G.scene) },
          worldVis: worldRoot ? worldRoot.visible : null,
          stair: INT.stair
        };
      },
      makeMail: function () { ensureMail(); return PS.mail.inbox.length; },
      leave: function () { leaveInterior(true); },
      homeFloor: function () { return houseFloorText(); },
      sting: function () { stingPlayer('벌'); },
      spawnFish: spawnFish, spawnStinger: spawnStinger, spawnBalloon: function () { return !!spawnBalloon(true); },
      bugs: function () { return bugs.length; }, fishes: function () { return fishes.length; }, balloons: function () { return balloons.length; },
      balloonInfo: function () { return balloons.map(function (b) { return { x: +b.obj.position.x.toFixed(1), z: +b.obj.position.z.toFixed(1), y: +b.obj.position.y.toFixed(1) }; }); },
      groundItems: function () { return PS.ground.map(function (g) { return { name: g.name, x: g.x, z: g.y }; }); },
      mode: function () {
        if (!playerChar) return null;
        return { mode: playerChar.state.mode, hold: playerChar.state.holdKind, status: PS.status ? PS.status.icon : null,
          pose: P.pose, swimming: P.swimming, diving: P.diving, holding: P.holding ? P.holding.name : null, sprint: !!P.sprint };
      },
      equipNow: function () { return Object.keys(PS.equipped || {}).map(function (k) { return k + ':' + (PS.equipped[k].name || ''); }); },
      npcs: function () { return npcObjs.filter(function (n) { return n.obj; }).map(function (n) { return { id: n.id, name: n.name, kind: n.kind, x: n.obj.position.x, z: n.obj.position.z }; }); },
      equip: function (name) {
        const s = PS.bag.find(function (x) { return x.name === name; });
        if (!s) return 'none';
        equipItem(s); return 'ok';
      },
      pose: function (p, sec) { playPose(p, sec || 1.2); return p; },
      windLevel: function () { return window.SND && SND.wind ? SND.wind.level : -1; },
      waterTile: function () {
        for (let r = 2; r < 60; r++) {
          for (let a = 0; a < 16; a++) {
            const x = Math.round(P.pos.x + Math.cos(a / 16 * Math.PI * 2) * r);
            const z = Math.round(P.pos.z + Math.sin(a / 16 * Math.PI * 2) * r);
            if (W.isWater(x, z) && W.isDeep(x, z)) return { x: x, z: z };
          }
        }
        return null;
      },
      setWeather: function (w) { PS.weather = w; PS.weatherDay = dateKey(); applyWeatherVisual(); },
      addCoins: function (n) { PS.coins += n; saveState(); updateHUD(); },
      setLevel: function (n) { PS.level = Math.max(1, Math.min(100, n | 0)); saveState(); updateHUD(); },
      visitHouse: function (i) {
        const list = npcObjs.filter(function (x) { return x.kind === 'villager' && x.obj; });
        const n = list[i || 0];
        if (!n) return false;
        visitHome(n); return true;
      },
      pos: function () { return { x: P.pos.x, z: P.pos.z, dlg: !!dlgEl, panel: curPanel, swimming: P.swimming }; },
      addExp: function (n) { const u = addExp(n | 0); saveState(); updateHUD(); return u; },
      needExp: function (lv) { return needExp(lv); },
      viewportTiles: function () {
        if (!G || G.fallback) return 0;
        const w = G.renderer.domElement.clientWidth, h = G.renderer.domElement.clientHeight;
        return { w: w, h: h };
      },
      /* ══════════ 31차 검증용 ══════════ */
      d31: {
        cam: function () {
          const camY = (G && !G.fallback) ? +G.camera.position.y.toFixed(2) : null;
          return { yaw: +LOOK.yaw.toFixed(3), pitch: +LOOK.pitch.toFixed(3), minPitch: LOOK.minPitch, maxPitch: +LOOK.maxPitch.toFixed(3), dist: +LOOK.dist.toFixed(2), camY: camY, py: +P.y.toFixed(2) };
        },
        pitch: function (v) { LOOK.pitch = clamp(v, LOOK.minPitch, LOOK.maxPitch); updateCamera(0, true); return this.cam(); },
        yawSpin: function () { LOOK.yaw += 3.2; updateCamera(0, true); return this.cam(); },
        gestures: function () { return GESTURES.map(function (g) { return { id: g[0], icon: g[1], name: g[2] }; }); },
        gesturePanel: function () {
          openPanel('emote');
          const b = document.getElementById('p3p-body');
          const t = (document.querySelector('.p3p-head b') || {}).textContent || '';
          const items = b ? Array.prototype.map.call(b.querySelectorAll('[data-emote]'), function (x) { return x.getAttribute('data-emote'); }) : [];
          const faces = b ? Array.prototype.map.call(b.querySelectorAll('[data-face]'), function (x) { return x.getAttribute('data-face'); }) : [];
          return { title: t, items: items, faces: faces, text: b ? b.textContent.slice(0, 120) : '' };
        },
        gesture: function (k) { applyEmote(k); return { emote: P.emoteHold, glb: (GLBH.inst && GLBH.inst.poseInfo) ? GLBH.inst.poseInfo() : null, human: playerChar && playerChar.state ? playerChar.state.emote : null }; },
        gestureClear: function () { const h = clearEmote(false); return { had: h, emote: P.emoteHold, glb: (GLBH.inst && GLBH.inst.poseInfo) ? GLBH.inst.poseInfo() : null }; },
        autoFace: function (k) { autoFace(k); return { face: P.faceHold }; },
        shoeMeshes: function () {
          const out = [];
          if (!playerObj) return out;
          playerObj.traverse(function (o) {
            if (!(o.isMesh || o.isSkinnedMesh)) return;
            const nm = String((o.userData && o.userData.glbMeshName) || '');
            if (!/sneaker|shoe/i.test(nm)) return;
            const p = o.geometry.attributes.position;
            let mn = 1e9, mx = -1e9;
            for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < mn) mn = y; if (y > mx) mx = y; }
            out.push({ h: +(mx - mn).toFixed(3), visible: o.visible !== false, parent: !!o.parent });
          });
          return out;
        },
        shopRows: function (tab) { openMultiTrade(tab || CAT.shopCats[0]); const rows = document.querySelectorAll('#p3-trade .p3p-row'); return { n: rows.length, first: rows.length ? rows[0].textContent.slice(0, 40) : '' }; },
        qtyClick: function (name, times, d) {
          const rows = document.querySelectorAll('#p3-trade .p3p-row');
          for (const r of rows) {
            if (r.dataset.name !== name) continue;
            const btns = r.querySelectorAll('[data-d]');
            const b = Array.prototype.find.call(btns, function (x) { return +x.dataset.d === (d || 1); });
            for (let i = 0; i < (times || 1); i++) b.click();
            return { name: r.querySelector('.tx b').textContent, qty: r.querySelector('.qty') ? r.querySelector('.qty').textContent : null, sum: (document.getElementById('p3tr-sum') || {}).textContent };
          }
          return null;
        },
        tradeNames: function () { return Array.prototype.map.call(document.querySelectorAll('#p3-trade .p3p-row .tx b'), function (x) { return x.textContent; }); },
        closeTrade: function () { const w = document.getElementById('p3-trade'); if (w) w.remove(); },
        sellPrice: function (name) { return sellPriceOf({ name: name }); },
        rarity: function (name) { return rarityOfItem({ name: name }); },
        buyQtyOptions: function (name) {
          const ss = document.querySelectorAll('#dlg .dlg-btn, #dialog .dlg-btn, .p3-dlg button');
          return Array.prototype.map.call(ss, function (x) { return x.textContent; });
        },
        maxTrade: MAX_TRADE,
        buyOptions: function (name) {
          const info = itemInfoOf(name) || { price: 100, cat: '일반' };
          buyItem({ name: name, icon: '📦', price: info.price || 100, cat: info.cat || '일반' });
          const d = dlgEl;
          const btns = d ? Array.prototype.map.call(d.querySelectorAll('button'), function (b) { return b.textContent; }) : [];
          return { price: info.price, buttons: btns };
        },
        processHome: function () { return processHomeNow(); },
        enterHome: function () { if (INT.open) leaveInterior(true); enterInterior('home'); return { id: INT.id, zone: INT.stairZone }; },
        bagAdd2: function (name, icon, n, cat) { return addItem(name, icon || '📦', n || 1, { cat: cat || '일반' }); },
        shopText: function () { openPanel('shop'); const t = (document.getElementById('p3p-body') || {}).textContent || ''; const has = /물조리개|물뿌리개|바이크|자전거/.test(t); return { has: has, sample: t.slice(0, 80) }; },
        craftText: function () {
          openPanel('craft');
          const t = (document.getElementById('p3p-body') || {}).textContent || '';
          return { has: /물조리개|물뿌리개|바이크|자전거/.test(t), sample: t.slice(0, 80) };
        },
        processRows: function () {
          openPanel('process');
          const rows = document.querySelectorAll('#p3p-body .p3p-row[data-process]');
          return Array.prototype.map.call(rows, function (r) {
            const btn = r.querySelector('button');
            const sm = (r.querySelector('small') || {}).textContent || '';
            return { id: r.dataset.process, disabled: !!(btn && btn.disabled), homeOk: sm.indexOf('✅') >= 0, label: (btn || {}).textContent, small: sm };
          });
        },
        skillCd: function (k) { return { cd: skillCd(k), left: skillCdLeft(k), lv: skillLv(k) }; },
        setSkill: function (k, uses, lv) { learned()[k] = Date.now(); const r = skillRec(k); r.uses = uses; r.lv = lv || 1; saveState(); return { lv: skillLv(k), uses: skillUses(k) }; },
        evolve: function () { return skillEvolveCheck(true); },
        skillText: function (k) { return skillEffectText(k); },
        holding: function () { return { hand: P.holding ? P.holding.name : null, saved: PS.holdItem ? PS.holdItem.name : null, bag: countItem(PS.holdItem ? PS.holdItem.name : '__none__') }; },
        holdFromBag: function (name) {
          const it = PS.bag.find(function (s) { return s.name === name; });
          if (!it) return null;
          holdOneFromBag(it);
          return this.holding();
        },
        putInBag: function () { const n = putHeldInBag(); return { put: n, holding: this.holding() }; },
        eat: function (name) { const it = PS.bag.find(function (s) { return s.name === name; }); if (!it) return null; const hp0 = PS.hp; eatItem(it); return { hp0: hp0, hp: PS.hp, stam: PS.stamina, bag: countItem(name), hand: P.holding ? P.holding.name : null }; },
        watering: function () {
          const can = STARTER_RECIPES.some(function (r) { return /물조리개|물뿌리개/.test(r.name); });
          const shop = Object.keys(CAT.shop).some(function (k) { return (CAT.shop[k] || []).some(function (x) { return /물조리개|물뿌리개/.test(x.name); }); });
          const craft = CAT.craftCats.some(function (k) { return (CAT.craft[k] || []).some(function (x) { return /물조리개|물뿌리개|바이크|자전거/.test(x.name); }); });
          return { starterCan: can, shopCan: shop, craftGone: !craft, heldTools: HELD_TOOL.map(function (x) { return x[0]; }) };
        },
        placedMeshes: function () { return (propRoot ? propRoot.children.length : 0); },
        placeOne: function (name, cat) {
          const s = { name: name, icon: '🪑', cat: cat || '가구', n: 1, stack1: false };
          PS.bag.push(s); installItem(s);
          return { placed: (PS.placed || []).length, meshes: this.placedMeshes(), seats: (PS.placed || []).filter(function (p) { return SEAT_RE.test(p.name); }).length };
        },
        seatAction: function () { return (contextAction() || {}).label; },
        sitTest: function () { const s = seatNear(4); if (!s) return null; const before = P.y; sitOnSeat(s); return { y: P.y, emote: P.emoteHold, seat: s.name, before: before }; },
        standUp: function () { const r = standUpFromSeat(); return { r: r, y: P.y, emote: P.emoteHold }; },
        tilCol: function () { return '#' + (TYPE_COLOR[T.FARM] || 0).toString(16).padStart(6, '0'); },
        till: function () { const x = Math.round(P.pos.x) + 1, z = Math.round(P.pos.z); const i = W.at(x, z); W.type[i] = T.FARM; updateTerrain(P.pos.x, P.pos.z, true); return { x: x, z: z, type: W.type[i] }; },
        hide: function (k) { TFX.kind = k; const r = inFullTransform(); TFX.kind = null; return r; },
        monLines: function (id) { return monLines(id, '테스트', false); },
        homeFavor: function () { return (PS.villagers || []).slice(0, 5); },
        stair: function () { return { zone: INT.stairZone, y: P.y, floor: INT.floor, id: INT.id }; },
        stairWalk: function (t) {
          const z = INT.stairZone;
          if (!z) return null;
          P.pos.x = (z.x0 + z.x1) / 2;
          P.pos.z = z.z0 + (z.z1 - z.z0) * t;
          return { x: P.pos.x, z: P.pos.z };
        },
        rosa: function () { try { talkRosa(); } catch (e) { return String(e); } const d = dlgEl; return { text: d ? d.textContent.replace(/\s+/g, ' ').slice(0, 200) : null, pages: rosaPages().length, hasBike: rosaPages().some(function (x) { return /바이크|자전거/.test(x); }) }; },
        vhomeTalk: function () {
          const D = this;
          const list = npcObjs.filter(function (x) { return x.kind === 'villager' && x.obj; });
          const n = list[0]; if (!n) return null;
          visitHome(n);
          const np = INT.npcs[0]; if (!np) return null;
          talkInteriorNPC(INT.id, np);
          const d = dlgEl;
          const btns = d ? Array.prototype.map.call(d.querySelectorAll('button'), function (b) { return b.textContent; }) : [];
          return { id: INT.id, name: np.name, text: d ? d.textContent.replace(/\s+/g, ' ').slice(0, 160) : null, buttons: btns };
        },
        dryFor: function () { return P.drySince ? Math.round(performance.now() - P.drySince) : null; },
        setDry: function (ms) { P.drySince = performance.now() - (ms || 0); return this.dryFor(); },
        timeTick: function (ms) { const before = STORE.state.time.playedMs; TK.tick(true); return { before: before, after: STORE.state.time.playedMs }; },
        mastery: function () { return { master: !!(window.__MASTER_SESSION || STORE.isMaster()) }; }
      },
      /* ══════════ 32차 검증용 ══════════ */
      d32: {
        moveSkills: function () { return Object.keys(SKILL_MOVE); },
        isMove: function (k) { return isMoveSkill(k); },
        cd: function (k) { return { cd: skillCd(k), left: skillCdLeft(k), move: isMoveSkill(k), lv: skillLv(k), text: skillEffectText(k) }; },
        cdTable: function () {
          var out = {};
          Object.keys(SKILL_DEF).forEach(function (k) { out[k] = { move: isMoveSkill(k), cd: skillCd(k), text: skillEffectText(k) }; });
          return out;
        },
        setSkill: function (k, uses, lv) { learned()[k] = Date.now(); const r = skillRec(k); r.uses = uses || 0; r.lv = lv || 1; saveState(); return { k: k, lv: skillLv(k), uses: skillUses(k) }; },
        /* 행동하기 버튼 경로 그대로 — 고른 기술로 doAction() 을 두 번 부르고 결과를 본다 */
        act: function (k, learn) {
          if (learn !== false) { learned()[k] = Date.now(); skillRec(k); }
          const dk = dittoState(); dk.skill = k;
          P.actionCd = 0; SKILL_CD[k] = 0;
          const T = function () { const e = document.getElementById('p3-toast') || document.getElementById('v3-toast'); return e ? e.textContent : ''; };
          const t0 = T();
          let err = null;
          try { doAction(); } catch (e) { err = String(e); }
          const after1 = skillCdLeft(k);
          const toast1 = T();
          P.actionCd = 0;
          let err2 = null;
          try { doAction(); } catch (e) { err2 = String(e); }
          const toast2 = T();
          return {
            k: k, cd: skillCd(k), after1: after1, after2: skillCdLeft(k),
            toast1: toast1, toast2: toast2, blocked: /쿨타임 .*남았어요/.test(toast2), err: err || err2, before: t0
          };
        },
        typesOf: function (id) { return monTypeOf(id); },
        item: function (name) { return countItem(name); },
        craft: function (id) { return monProcessSkills(id); },
        typeMap: function () { return TYPE_PROCESS; },
        alias: function (t) { return typeCanon(t); },
        villagers: function () {
          return (PS.villagers || []).map(function (id, i) {
            const v = VILLAGER_POOL.find(function (x) { return x.id === id; }) || {};
            return { slot: i, id: id, name: v.name || '', types: monTypeOf(id), skills: monProcessSkills(id) };
          });
        },
        setVillagers: function (ids) { PS.villagers = ids.slice(); saveState(); return this.villagers(); },
        enterHome: function (slot) { INT.wantFloor = null; enterInterior('vhome:' + slot); return { id: INT.id, home: processHomeNow() }; },
        leaveHome: function () { leaveInterior(true); return { open: INT.open, id: INT.id }; },
        processRows: function () {
          openPanel('process');
          const body = document.getElementById('p3p-body');
          const rows = document.querySelectorAll('#p3p-body .p3p-row[data-process]');
          return {
            notes: Array.prototype.map.call(body ? body.querySelectorAll('.p3p-info, .p3p-note') : [], function (x) { return x.textContent.replace(/\s+/g, ' ').trim(); }),
            rows: Array.prototype.map.call(rows, function (r) {
              const btn = r.querySelector('button');
              const sm = (r.querySelector('small') || {}).textContent || '';
              return { id: r.dataset.process, disabled: !!(btn && btn.disabled), homeOk: sm.indexOf('✅') >= 0, small: sm };
            })
          };
        },
        clickProcess: function (id) {
          const r = document.querySelector('#p3p-body .p3p-row[data-process="' + id + '"]');
          if (!r) return null;
          const b = r.querySelector('button');
          if (!b || b.disabled) return { clicked: false };
          b.click();
          return { clicked: true };
        }
      },
      /* ══════════ 33차 검증용 — 물 타입 가공·새 재료·건축 쓰임 ══════════ */
      d33: {
        typeMap: function () { return TYPE_PROCESS; },
        noProcess: function () { return TYPE_NO_PROCESS; },
        recipes: function () {
          return PROCESS.map(function (pr) {
            return { id: pr.id, out: pr.out, icon: pr.icon, skill: pr.skill, need: pr.need, n: pr.n || 1, desc: pr.desc };
          });
        },
        waterRecipes: function () { return this.recipes().filter(function (r) { return r.skill === 'water'; }); },
        skillsOf: function (id) { return monProcessSkills(id); },
        item: function (n) { return countItem(n); },
        add: function (n, icon, k) { return addItem(n, icon || '📦', k || 1, {}); },
        isMat: function (n) { return !!MAT_ITEMS[n]; },
        sell: function (n) { return { price: sellPriceOf({ name: n }), rarity: rarityOfItem({ name: n }) }; },
        icon: function (n) { return pokIcon(n); },
        styles: function () {
          return BUILD_STYLES.map(function (s) { return { id: s.id, name: s.name, lv: s.lv, mats: s.mats, shape: s.shape }; });
        },
        styleOf: function (id) { return this.styles().filter(function (s) { return s.id === id; })[0] || null; },
        bagUsed: function () { return { used: bagUsed(), slots: PS.bagSlots }; },
        buildText: function () {
          openPanel('build');
          const bar = document.querySelector('#p3p-body .p3p-tab[data-t="bld"]');
          if (bar) bar.click();
          const t = (document.getElementById('p3p-body') || {}).textContent || '';
          return { mud: t.indexOf('진흙집') >= 0, moss: t.indexOf('이끼집') >= 0, rows: document.querySelectorAll('#p3p-body .p3p-row').length };
        },
        craftText: function () {
          openPanel('craft');
          const t = (document.getElementById('p3p-body') || {}).textContent || '';
          return { salt: t.indexOf('소금절임') >= 0, saltReady: this.saltReady() };
        },
        saltReady: function () {
          const rows = document.querySelectorAll('#p3p-body .p3p-row');
          for (let i = 0; i < rows.length; i++) {
            if (rows[i].textContent.indexOf('소금절임') >= 0) {
              const b = rows[i].querySelector('button');
              return { found: true, disabled: !!(b && b.disabled) };
            }
          }
          return { found: false };
        },
        saltMake: function () {
          const rows = document.querySelectorAll('#p3p-body .p3p-row');
          for (let i = 0; i < rows.length; i++) {
            if (rows[i].textContent.indexOf('소금절임') >= 0) {
              const b = rows[i].querySelector('button');
              if (!b || b.disabled) return { clicked: false };
              b.click();
              return { clicked: true };
            }
          }
          return { clicked: false };
        },
        rosaText: function () { return rosaPages(); },
        setLevel: function (n) { PS.level = Math.max(1, n | 0); saveState(); return PS.level; },
        buildClick: function (name) {
          try { if (INT.open) leaveInterior(true); } catch (e) { }
          PS.buildJob = null;
          openPanel('build');
          const tab = document.querySelector('#p3p-body .p3p-tab[data-t="bld"]');
          if (tab) tab.click();
          const rows = document.querySelectorAll('#p3p-body .p3p-row');
          for (let i = 0; i < rows.length; i++) {
            const nm = (rows[i].querySelector('.tx b') || {}).textContent || '';
            if (nm.indexOf(name) < 0) continue;
            const b = rows[i].querySelector('button');
            if (!b || b.disabled) return { clicked: false, disabled: true, row: nm };
            b.click();
            const e = document.getElementById('p3-toast') || document.getElementById('v3-toast');
            return { clicked: true, row: nm, toast: e ? e.textContent : '', job: !!PS.buildJob };
          }
          return { clicked: false, found: false };
        },
        clearBuildJob: function () { PS.buildJob = null; return true; },
        finishBuild: function () {
          if (!PS.buildJob) return { done: false };
          const title = PS.buildJob.title;
          const n0 = (W.buildings || []).length;
          PS.buildJob.endAt = Date.now() - 1;
          buildTick();
          return { done: true, title: title, before: n0, after: (W.buildings || []).length };
        },
        townShapes: function () {
          return (W.buildings || []).filter(function (b) { return b.kind === 'custom'; }).map(function (b) { return { name: b.name, shape: b.shape }; });
        },
        townList: function () {
          return (W.buildings || []).filter(function (b) { return b.kind === 'custom'; }).map(function (b) { return { name: b.name, shape: b.shape, cx: b.cx, cy: b.cy }; });
        },
        buildJob: function () { const j = PS.buildJob; return j ? { kind: j.kind, title: j.title, mat: null } : null; }
      },
      /* ══════════ 34차 검증용 ══════════ */
      d34: {
        waterForm: function () {
          return {
            swimming: !!P.swimming, diving: !!P.diving, waterMode: !!WATER_LATCH.on,
            formId: glbTargetId(), glbId: GLBH.id, wetFoot: !!P.wetFoot, y: +P.y.toFixed(2),
            waterT: !!P.waterT, air: airFormKind(), airLift: +(P.airLift || 0).toFixed(2),
            dryFor: P.drySince ? Math.round(performance.now() - P.drySince) : null,
            tile: W.typeAt(P.pos.x, P.pos.z), x: +P.pos.x.toFixed(1), z: +P.pos.z.toFixed(1)
          };
        },
        tileAt: function (x, z) { return W.typeAt(x, z); },
        heightAt: function (x, z) { return +W.hAt(x, z).toFixed(2); },
        sea: SEA, types: { DEEP: T.DEEP, SEA: T.SEA, SHORE: T.SHORE, SAND: T.SAND, GRASS: T.GRASS, RIVER: T.RIVER, LAKE: T.LAKE },
        /* 바다→(물가)→모래→육지 한 줄을 찾아 준다 — 왕복 검증용.
           포코피아 본섬 해안선은 대부분 물가(SHORE) 없이 바다→모래(SAND)→풀 로 이어진다. */
        coast: function () {
          const LAND = { 4: 1, 5: 1, 6: 1, 7: 1, 9: 1, 10: 1, 11: 1, 12: 1, 15: 1 };
          for (let z = 10; z < SIZE - 10; z++) {
            for (let x = 11; x < SIZE - 30; x++) {
              if (W.typeAt(x, z) !== T.SEA) continue;
              /* 섬 중심에서 너무 먼 모서리(바깥 바다)는 피한다 — 걸어갈 수 있는 범위 */
              if (Math.hypot(x + 4 - CX, z - CY) > 165) continue;
              const ts = [];
              for (let k = 0; k < 10; k++) ts.push(W.typeAt(x + k, z));
              if (ts.some(function (t) { return t === T.RIVER || t === T.LAKE; })) continue;
              let sand = -1;
              for (let k = 1; k < ts.length; k++) if (ts[k] === T.SAND) { sand = k; break; }
              if (sand < 0) continue;
              let land = -1;
              for (let k = sand + 1; k < ts.length; k++) if (LAND[ts[k]]) { land = k; break; }
              if (land < 0) continue;
              /* 바다 쪽에 물이 2칸 이상 있어야 수영 상태로 시작할 수 있다 */
              if (!(ts[1] === T.SEA || W.typeAt(x - 1, z) === T.SEA)) continue;
              return ts.map(function (t, k) { return { x: x + k, z: z, t: t }; });
            }
          }
          return null;
        },
        place: function (x, z) {
          /* 검증용 — freeSpot 으로 밀려나지 않게 그 자리에 그대로 둔다 */
          P.pos.x = x; P.pos.z = z;
          P.y = Math.max(W.hAt(x, z), SEA - 0.35);
          if (playerObj) playerObj.position.set(x, P.y, z);
          try { camPos.x = x; camPos.z = z; } catch (e) { }
          P.target = null; P.vx = 0; P.vz = 0;
          return this.waterForm();
        },
        enterWater: function () { const s = this.goWaterNow(false); return { spot: s, form: this.waterForm() }; },
        goWaterNow: function (deep) {
          for (let k = 0; k < 800; k++) {
            const x = 20 + Math.random() * 460, z = 20 + Math.random() * 460;
            if (W.isWater(x, z) && (!deep || W.isDeep(x, z))) {
              this.place(x, z);
              P.swimming = true; P.diving = false; P.waterT = performance.now(); setWaterMode(true);
              return { x: +x.toFixed(1), z: +z.toFixed(1) };
            }
          }
          return null;
        },
        target: function (x, z) { P.target = { x: x, z: z }; P.vx = 0; P.vz = 0; return { target: P.target }; },
        stop: function () { P.target = null; P.vx = 0; P.vz = 0; return this.waterForm(); },
        swimAt: function (x, z) {
          this.place(x, z);
          P.swimming = true; P.diving = false; P.waterT = performance.now(); P.wasWet = true; setWaterMode(true);
          return this.waterForm();
        },
        /* 검증용 — 육지에 내려놓기(물 상태를 모두 끈다) */
        placeDry: function (x, z) {
          this.place(x, z);
          P.swimming = false; P.diving = false; P.wasWet = false; P.waterT = 0; P.drySince = 0;
          setWaterMode(false);
          return this.waterForm();
        },
        campVisit: function (id) {
          PS.campsite = PS.campsite || {};
          PS.campsite.visitor = id || (VILLAGER_POOL[0] && VILLAGER_POOL[0].id) || 'eevee';
          saveState(); buildNPCs();
          return this.npcList().filter(function (n) { return n.kind === 'camp'; });
        },
        npcScreen: function (name) {
          const n = npcObjs.find(function (x) { return x.name === name; }) || npcObjs[0];
          if (!n || !G || G.fallback) return null;
          try { G.camera.updateMatrixWorld(true); } catch (e) { }
          const v = new THREE.Vector3(); n.obj.getWorldPosition(v); v.y += 0.9;
          v.project(G.camera);
          const rect = G.renderer.domElement.getBoundingClientRect();
          return { x: rect.left + (v.x * 0.5 + 0.5) * rect.width, y: rect.top + (-v.y * 0.5 + 0.5) * rect.height, ndc: [+v.x.toFixed(2), +v.y.toFixed(2)], name: n.name };
        },
        faceNpc: function (name) {
          const n = npcObjs.find(function (x) { return x.name === name; }) || npcObjs[0];
          if (!n) return null;
          const dx = n.obj.position.x - P.pos.x, dz = n.obj.position.z - P.pos.z;
          LOOK.yaw = Math.atan2(-dx, -dz);
          camTarget.x = P.pos.x; camTarget.z = P.pos.z;
          updateCamera(0, true);
          return this.npcScreen(name);
        },
        actionLabel: function () { const a = contextAction(); return { label: a.label, icon: a.icon }; },
        runAction: function () { const a = contextAction(); a.run(); return true; },
        learn: function (k, lv) { learned()[k] = Date.now(); const r2 = skillRec(k); r2.uses = 12; r2.lv = lv || 2; saveState(); return skillLv(k); },
        select: function (k) { selectSkill(k); return { skill: activeSkill(), kind: TFX.kind, target: TFX.target, form: glbTargetId() }; },
        clearSkill: function () { clearSkillMode(); return { skill: activeSkill(), kind: TFX.kind, form: glbTargetId() }; },
        npcList: function () { return npcObjs.map(function (n) { return { kind: n.kind, name: n.name, mon: n.mon, x: +n.obj.position.x.toFixed(1), z: +n.obj.position.z.toFixed(1) }; }); },
        /* NPC 이름(또는 종류)으로 그 앞에 서서 행동 버튼이 무엇인지 본다 */
        gotoNpc: function (name) {
          const n = npcObjs.find(function (x) { return x.name === name; }) || npcObjs.find(function (x) { return x.kind === (name || 'villager'); }) || npcObjs[0];
          if (!n) return null;
          placePlayerAt(n.obj.position.x + 1.2, n.obj.position.z + 0.8);
          P.target = null; P.vx = 0; P.vz = 0;
          return { name: n.name, kind: n.kind, mon: n.mon, dist: +Math.hypot(P.pos.x - n.obj.position.x, P.pos.z - n.obj.position.z).toFixed(2), action: this.actionLabel() };
        },
        talkNpc: function (name) {
          const n = npcObjs.find(function (x) { return x.name === name; }) || npcObjs.find(function (x) { return x.kind === 'villager'; });
          if (!n) return { err: 'no npc' };
          let err = null;
          try { talkTo(n); } catch (e) { err = String(e); }
          const d = dlgEl;
          return { name: n.name, kind: n.kind, err: err, title: d ? (d.querySelector('h3') || {}).textContent : null, buttons: d ? Array.prototype.map.call(d.querySelectorAll('button'), function (b) { return b.textContent; }) : [] };
        }
      },
      /* ══════════ 35차 검증용 ══════════
         · P.swimming(물리) 과 WATER_MODE(외형) 를 따로 읽는다.
         · 🟣 메타몽 버튼이 화면에 보이는지(display)까지 함께 본다. */
      d35: {
        state: function () {
          const el = document.querySelector('#p3-ditto');
          const dv = document.querySelector('#p3-dive');
          const cs = el && window.getComputedStyle ? window.getComputedStyle(el) : null;
          return {
            swimming: !!P.swimming, diving: !!P.diving, waterMode: !!WATER_LATCH.on,
            formId: glbTargetId(), tile: W.typeAt(P.pos.x, P.pos.z),
            x: +P.pos.x.toFixed(1), z: +P.pos.z.toFixed(1), y: +P.y.toFixed(2),
            dryFor: P.drySince ? Math.round(performance.now() - P.drySince) : null,
            dittoDisplay: el ? (el.style.display || (cs ? cs.display : '')) : 'no-el',
            dittoVisible: !!(el && cs && cs.display !== 'none' && cs.visibility !== 'hidden'),
            diveShown: dv ? (dv.style.display !== 'none') : null,
            sureLand: isSureLand(P.pos.x, P.pos.z), waterDist: waterNear(10, P.pos.x, P.pos.z)
          };
        },
        sureAt: function (x, z) { return { sure: isSureLand(x, z), waterDist: waterNear(10, x, z), tile: W.typeAt(x, z) }; },
        /* 바다 → 물가(SHORE) → 모래 → 육지 한 줄 — 물가가 낀 해안선 */
        shoreCoast: function () {
          const LAND = { 4: 1, 5: 1, 6: 1, 7: 1, 9: 1, 10: 1, 11: 1, 12: 1, 15: 1 };
          for (let z = 10; z < SIZE - 10; z++) {
            for (let x = 8; x < SIZE - 24; x++) {
              if (W.typeAt(x, z) !== T.SEA) continue;
              if (Math.hypot(x + 4 - CX, z - CY) > 165) continue;
              const line = []; for (let k = 0; k < 10; k++) line.push(W.typeAt(x + k, z));
              const iShore = line.indexOf(T.SHORE);
              if (iShore < 1) continue;
              if (!line.slice(iShore).some(function (t) { return LAND[t]; })) continue;
              return line.map(function (t, k) { return { x: x + k, z: z, t: t }; });
            }
          }
          return null;
        },
        press: function (id) { const b = document.querySelector('#' + id); if (!b) return { err: 'no #' + id }; b.click(); return { click: true }; },
        /* 검증용 — 타일 종류를 잠깐 바꾼다(이 맵에는 SHORE 타일이 생성되지 않아 물가 경로를 직접 만든다) */
        setTile: function (x, z, t) {
          const i = W.at(Math.round(x), Math.round(z));
          if (i < 0) return null;
          const old = W.type[i];
          W.type[i] = t;
          try { updateTerrain(P.pos.x, P.pos.z, true); } catch (e) { }
          return old;
        }
      },
      /* ══════════ 37차 검증용 ══════════ */
      d37: {
        skills: function (mon) {
          var p = (window.POKOPIA_BY_ID || {})[mon] || null;
          return { mon: mon, name: p ? p.k : '', types: p ? p.t : [], specs: p ? p.s : [], learn: skillsForMon(mon) };
        },
        skillTypes: function (k) { return SKILL_TYPES[k] || null; },
        canJob: function (mon, job) { return { mon: mon, job: job, ok: canDoJob(mon, job), specs: monSpecs(mon), badges: jobBadges(mon) }; },
        jobSpecies: function (job, n) { return jobSpecies(job, n || 10); },
        wildTypes: function () {
          var c = {};
          wilds.forEach(function (w) { ((w.p && w.p.t) || []).forEach(function (t) { c[t] = (c[t] || 0) + 1; }); });
          return { n: wilds.length, counts: c, list: wilds.map(function (w) { return { id: w.id, t: (w.p && w.p.t) || [] }; }) };
        },
        respawn: function (k) {
          for (var i = 0; i < (k || 10); i++) { try { spawnWild(); } catch (e) { } }
          return this.wildTypes();
        },
        placeFurn: function (name) {
          var spot = nearestFreeGround(P.pos.x + 1, P.pos.z);
          if (!spot) return null;
          var rec = { name: name || '의자', icon: '🪑', x: spot.x, y: spot.y, big: true };
          PS.placed.push(rec);
          addPlaceMesh({ name: rec.name, icon: rec.icon, cat: '가구' }, spot.x + 0.5, W.hAt(spot.x, spot.y), spot.y + 0.5, true);
          saveState();
          return rec;
        },
        placed: function () { return (PS.placed || []).map(function (p) { return { name: p.name, x: p.x, y: p.y, dye: p.dye || null }; }); },
        modelColors: function (x, y) {
          var g = PLACE_GROUPS[placeKey(x, y)];
          if (!g) return null;
          var out = [];
          g.traverse(function (o) { if (o.isMesh && o.material && o.material.color) out.push('#' + o.material.color.getHexString()); });
          return out;
        },
        openDye: function () { closePanel(true); openPanel('dye'); return true; },
        dyeRows: function () {
          var p = $('#p3-panel');
          if (!p) return null;
          var rows = Array.prototype.map.call(p.querySelectorAll('.p3p-row'), function (r) { return ((r.querySelector('b') || {}).textContent || '').trim(); });
          var sw = Array.prototype.map.call(p.querySelectorAll('.p3p-tab'), function (b) { return b.textContent; });
          return { title: ((p.querySelector('.p3p-head b') || {}).textContent || ''), rows: rows, swatches: sw };
        },
        clickSwatch: function (label) {
          var p = $('#p3-panel');
          if (!p) return false;
          var b = Array.prototype.find.call(p.querySelectorAll('.p3p-tab'), function (x) { return x.textContent === label; });
          if (!b) return false;
          b.click(); return true;
        },
        selectFurn: function (i) {
          var p = $('#p3-panel');
          if (!p) return false;
          var rows = p.querySelectorAll('.p3p-row');
          var b = rows[i] && rows[i].querySelector('button');
          if (!b) return false;
          b.click(); return true;
        }
      },
      /* ══════════ 38차 검증용 — 어지르기/분류하기 실동작 ══════════ */
      d38: {
        kinds: function () { return LITTER_KINDS.slice(); },
        ground: function () { return litterCounts(); },
        litterList: function () { return litterOnGround().map(function (g) { return { name: g.name, kind: litterGroup(g.name), x: g.x, z: g.y, icon: g.icon }; }); },
        burst: function (n) { return scatterBurst(n || 6); },
        auto: function (on) {
          SCAT.on = !!on; PS.scatterAuto = SCAT.on;
          if (SCAT.on) scatterSpawn(); else scatterClear();
          saveState(); return { on: SCAT.on, workers: SCAT.list.length };
        },
        workers: function () {
          return SCAT.list.map(function (w) { return { name: w.name, mon: w.mon, x: +w.pos.x.toFixed(1), z: +w.pos.z.toFixed(1), tx: +w.tx.toFixed(1), tz: +w.tz.toFixed(1) }; });
        },
        dests: function () { return sortDestList().map(function (d) { return { id: d.id, label: d.label, x: Math.round(d.x), z: Math.round(d.z) }; }); },
        start: function (kind, destId, mon) { return sortStart(kind, destId, mon); },
        stop: function () { sortStop(); return true; },
        state: function () {
          var w = SORT_WORK;
          if (!w) return { active: false, piles: (PS.sortPiles || []).map(function (p) { return { kind: p.kind, count: p.count, label: p.label, x: p.x, z: p.z }; }) };
          return {
            active: true, name: w.name, mon: w.mon, kind: w.kind, dest: w.dest, state: w.state,
            x: +w.pos.x.toFixed(2), z: +w.pos.z.toFixed(2), carried: w.carried, delivered: w.delivered,
            total: w.total, done: w.done, objKids: w.obj ? w.obj.children.length : 0,
            hold: w.hold ? (w.hold.children.length) : 0,
            piles: (PS.sortPiles || []).map(function (p) { return { kind: p.kind, count: p.count, label: p.label, x: p.x, z: p.z }; })
          };
        },
        setKind: function (k) { PS.litterKind = k; saveState(); return PS.litterKind; },
        setDest: function (d) { PS.litterDest = d; saveState(); return PS.litterDest; },
        setMon: function (m) { PS.litterMon = m; saveState(); return PS.litterMon; },
        open: function () { closePanel(true); openPanel('litter'); return true; },
        piles: function () { return (PS.sortPiles || []).map(function (p) { return { kind: p.kind, count: p.count, label: p.label, x: p.x, z: p.z }; }); },
        pileMeshes: function () { return PILE_OBJ.group ? PILE_OBJ.group.children.length : 0; },
        workerNearPile: function () {
          var w = SORT_WORK; if (!w || !PS.sortPiles || !PS.sortPiles.length) return null;
          var p = PS.sortPiles[0];
          return +Math.hypot(w.pos.x - p.x, w.pos.z - p.z).toFixed(2);
        },
        pickNearest: function (d) {
          var g = nearestLitter(d || 8);
          if (!g) return null;
          pickupGround(g); return { name: g.name, coins: PS.coins, cleaned: PS.stats.cleaned || 0 };
        },
        /* 촬영용 — 건물이 없는 넓은 풀밭으로 플레이어를 옮긴다 */
        clearing: function () {
          for (var r = 10; r < 80; r += 3) {
            for (var a = 0; a < 16; a++) {
              var x = P.pos.x + Math.cos(a / 16 * Math.PI * 2) * r;
              var z = P.pos.z + Math.sin(a / 16 * Math.PI * 2) * r;
              if (x < 6 || z < 6 || x > SIZE - 7 || z > SIZE - 7) continue;
              if (W.isWater(x, z) || W.hAt(x, z) < SEA + 0.5) continue;
              if (blockedStep(x, z)) continue;
              var near = false;
              for (var i = 0; i < W.buildings.length; i++) {
                var b = W.buildings[i];
                if (x > b.tx - 12 && x < b.tx + b.w + 12 && z > b.ty - 12 && z < b.ty + b.h + 12) { near = true; break; }
              }
              if (near) continue;
              try { POKO.debug.d34.place(x, z); } catch (e) { }
              return { x: x, z: z };
            }
          }
          return null;
        },
        /* 촬영용 — 일곱 종류를 플레이어 둘레에 늘어놓는다 */
        row: function () {
          var kinds = ['깡통', '빈병', '해진 신발', '타이어', '쓰레기봉투', '과일', '제작 재료'];
          kinds.forEach(function (k, i) {
            var it = litterItemFor(k);
            var x = Math.round(P.pos.x) - 3 + (i % 4) * 2;
            var z = Math.round(P.pos.z) - 1 + Math.floor(i / 4) * 2;
            PS.ground.push({ name: it.name, icon: it.icon, cat: it.cat, x: x, y: z, n: 1 });
          });
          refreshGroundMeshes(); saveState();
          return kinds;
        },
        /* 종류별 바닥 물건의 무게중심(촬영·검증용) */
        centerOf: function (kind) {
          var list = litterOnGround().filter(function (g) { return kind ? litterGroup(g.name) === kind : true; });
          if (!list.length) return null;
          var sx = 0, sz = 0;
          list.forEach(function (g) { sx += g.x + 0.5; sz += g.y + 0.5; });
          return { x: sx / list.length, z: sz / list.length, n: list.length };
        },
        frameGround: function (kind, d, p, yaw) {
          var c = this.centerOf(kind);
          if (!c) return null;
          return POKO.debug.frameAt(c.x, Math.max(W.hAt(c.x, c.z), SEA), c.z, d || 12, p == null ? 0.9 : p, yaw || 0);
        },
        freeze: function (on) { LITTER_FROZEN = !!on; return LITTER_FROZEN; },
        frameWorker: function (d, p, yaw) {
          var w = SORT_WORK;
          if (!w) return null;
          return POKO.debug.frameAt(w.pos.x, w.y || Math.max(W.hAt(w.pos.x, w.pos.z), SEA), w.pos.z, d || 8, p == null ? 0.9 : p, yaw || 0);
        },
        framePile: function (d, p, yaw) {
          var pl = (PS.sortPiles || [])[0];
          if (!pl) return null;
          return POKO.debug.frameAt(pl.x + 0.5, Math.max(W.hAt(pl.x, pl.z), SEA), pl.z + 0.5, d || 7, p == null ? 0.85 : p, yaw || 0);
        },
        dropKind: function (kind, n) {
          var made = 0;
          for (var i = 0; i < (n || 3); i++) {
            var spot = litterPlaceNear(P.pos.x, P.pos.z, 8);
            if (!spot) continue;
            var it = litterItemFor(kind || '깡통');
            PS.ground.push({ name: it.name, icon: it.icon, cat: it.cat, x: spot.x, y: spot.y, n: 1 });
            made++;
          }
          refreshGroundMeshes(); saveState(); return made;
        },
        shape: function (name) {
          var g = itemShape(name, litterGroup(name) === '과일' ? '음식' : litterGroup(name) === '제작 재료' ? '재료' : '쓰레기');
          var names = [];
          g.traverse(function (o) { if (o.isMesh) names.push(o.geometry.type); });
          return { name: name, meshes: names.length, types: names.slice(0, 6), kids: g.children.length };
        }
      },
      /* ══════════ 36차 검증용 ══════════
         · 수상이동형 전용 고정 리그(SURF_RIG)가 물·물가·모래에서 '단 한 프레임도' 꺼지지 않는지
           프레임 단위로 세는 카운터를 그대로 보여 준다.
         · 리그의 메시가 전부 visible=true · frustumCulled=false 인지도 함께 본다. */
      d36: {
        state: function () {
          const el = document.querySelector('#p3-ditto');
          const cs = el && window.getComputedStyle ? window.getComputedStyle(el) : null;
          const rig = SURF.rig, list = SURF.list || [];
          let vis = 0, culled = 0, hiddenMesh = 0;
          for (let i = 0; i < list.length; i++) {
            if (list[i].visible) vis++;
            if (list[i].frustumCulled) culled++;
            if (!list[i].visible) hiddenMesh++;
          }
          return {
            formId: glbTargetId(), swimming: !!P.swimming, diving: !!P.diving, waterMode: !!WATER_LATCH.on,
            tile: W.typeAt(P.pos.x, P.pos.z), x: +P.pos.x.toFixed(1), z: +P.pos.z.toFixed(1),
            surfReady: !!SURF.ready, surfFailed: !!SURF.failed,
            surfVisible: !!(rig && rig.visible), surfMeshes: list.length, meshVisible: vis,
            meshCulled: culled, meshHidden: hiddenMesh,
            glbId: GLBH.id, glbWrapVisible: !!(GLBH.wrap && GLBH.wrap.visible),
            baseShown: !!(GLBH.wrap && GLBH.wrap.visible),
            frames: SURF.frames, wanted: SURF.wanted, missing: SURF.missing,
            fixedHidden: SURF.hidden, repaired: SURF.repaired, flips: SURF.flips,
            dryFor: P.drySince ? Math.round(performance.now() - P.drySince) : null,
            dittoVisible: !!(el && cs && cs.display !== 'none' && cs.visibility !== 'hidden'),
            dittoDisplay: el ? (el.style.display || (cs ? cs.display : '')) : 'no-el',
            verts: SURF.verts, bakeMs: SURF.bakeMs, log: SURF.log.slice(-8),
            /* 37차 — 사람 팔·다리·몸통 메시가 리그에 하나도 없는지, 지느러미 피벗이 있는지 */
            parts: Object.keys(SURF.parts || {}),
            humanMeshes: (function () {
              let n = 0;
              (SURF.list || []).forEach(function (o) {
                const pth = String((o.userData && o.userData.glbPath) || '');
                if (/before surf|before aquatic|transformation ring|sneaker|jersey|sleeve|leg-1_|leg1_|arm-1_|arm1_/i.test(pth)) n++;
              });
              return n;
            })(),
            meshPaths: (SURF.list || []).map(function (o) { return String((o.userData && o.userData.glbPath) || '').split(' / ').slice(-1)[0]; }),
            rigMeshes: rig ? rig.userData.meshes : 0, ski: rig ? rig.userData.skipped : 0,
            fin: SURF.lastFin
          };
        },
        /* 리그가 실제로 화면에 그려졌는지 — renderer.info 로 한 프레임 그린 메시 수까지 본다 */
        render: function () {
          if (!G || !G.renderer) return null;
          const i = G.renderer.info;
          return { calls: i.render.calls, tris: i.render.triangles, meshes: i.memory ? i.memory.geometries : null };
        },
        reset: function () {
          SURF.frames = SURF.wanted = SURF.missing = SURF.hidden = SURF.repaired = SURF.flips = 0;
          SURF.log = [];
          return this.state();
        },
        probe: function () {
          const rig = SURF.rig;
          if (!rig) return { err: 'no rig' };
          rig.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(rig);
          return {
            min: box.min.toArray().map(function (v) { return +v.toFixed(2); }),
            max: box.max.toArray().map(function (v) { return +v.toFixed(2); }),
            height: +(box.max.y - box.min.y).toFixed(2),
            pos: rig.position.toArray().map(function (v) { return +v.toFixed(3); }),
            playerY: +P.y.toFixed(2), visible: rig.visible
          };
        },
        /* 고정 리그의 신발 메시 상태(진단) */
        shoe: function () {
          const out = [];
          (SURF.list || []).forEach(function (o) {
            const nm = String((o.userData && o.userData.glbMeshName) || '');
            if (!/sneaker|shoe/i.test(nm)) return;
            const p = o.geometry.attributes.position;
            let mn = 1e9, mx = -1e9; const ys = [];
            for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < mn) mn = y; if (y > mx) mx = y; if (i < 3) ys.push(+y.toFixed(3)); }
            out.push({ n: p.count, h: +(mx - mn).toFixed(3), mn: +mn.toFixed(2), mx: +mx.toFixed(2), ys: ys });
          });
          return out;
        },
        /* 지정한 ms 동안 rAF 마다 상태를 모아 프레임 단위 위반을 센다 */
        watch: function (ms) {
          return new Promise(function (resolve) {
            const out = { frames: 0, wantButHidden: 0, baseShown: 0, meshHidden: 0, meshCulled: 0, forms: {}, rigVisible: 0, want: 0 };
            const t0 = performance.now();
            const step = function () {
              const want = surfWant();
              out.frames++;
              if (want) {
                out.want++;
                if (!SURF.rig || !SURF.rig.visible) out.wantButHidden++;
                if (SURF.rig && SURF.rig.visible) out.rigVisible++;
                if (GLBH.wrap && GLBH.wrap.visible) out.baseShown++;
                for (let i = 0; i < SURF.list.length; i++) {
                  if (!SURF.list[i].visible) out.meshHidden++;
                  if (SURF.list[i].frustumCulled) out.meshCulled++;
                }
              }
              const f = glbTargetId();
              out.forms[f] = (out.forms[f] || 0) + 1;
              if (performance.now() - t0 < ms) requestAnimationFrame(step); else resolve(out);
            };
            requestAnimationFrame(step);
          });
        }
      }
    }
  };
})();
