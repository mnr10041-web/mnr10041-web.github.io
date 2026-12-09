/* 포켓몬 고유 울음소리 — 22차 · 26차 · 29차 · 34차 · 35차 · 36차 · 37차 · 38차 개편
   ─────────────────────────────────────────────────────────────
   38차: 원작 애니메이션의 울음 방식을 따라 대본·억양·후처리를 다시 만들었다.
   · 포켓몬은 이름 전체를 또박또박 반복하지 않고 조각(음절)을 되풀이하거나 늘이고,
     괴수형은 이름 대신 포효를 낸다(피카츄 "피카피카! 츄우~", 리자몽 "그아아~!").
     그래서 assets/cries/*.mp3 를 38차 대본으로 전부 다시 만들었다(기분별 6종).
   ─────────────────────────────────────────────────────────────
   36차: "포켓몬 소리가 여전히 기계음이다 — 오리지널에 맞춰 하나씩 새로 만들어내는 한이 있더라도"
   · 근본 원인은 안드로이드의 speechSynthesis(TTS) 엔진 자체가 로봇처럼 들리는 것이었다.
     아무리 pitch·rate 를 다듬어도 기계음이라는 평가는 바뀌지 않았다.
   · 그래서 TTS 를 1순위에서 내리고, 자연스러운 신경망 한국어 음성(edge-tts
     ko-KR-SunHiNeural · InJoonNeural)으로 미리 만들어 둔 **실제 오디오 파일(.mp3)** 을
     <audio> 로 재생한다. 전국도감 1~1025 전부 + 타입·체급 폴백 54종.
       assets/cries/{도감번호}.mp3 · assets/cries/type_{타입}_{체급}.mp3
   · 2순위: 위 파일이 없는 포켓몬(도감번호 없음 등)만 한국어 TTS 로 말한다.
   · WebAudio 합성음(사각파·삼각파)으로 떨어지는 경로는 완전히 없앴다.
   · 사람 캐릭터 대사(SND.speak)는 그대로 TTS 를 쓴다.
   · 호출: CRY.play('lapras') / CRY.play(131) / CRY.play('pikachu', {variant:7, mood:'battle'})
     반환: 'mp3' | 'tts' | 'none' | 'muted'                                     */
(function () {
  'use strict';

  const RETRY_MS = 10 * 60 * 1000;
  const cache = {};                     /* dexNo -> { st, el, t } (공식 음원 캐시 — 29차부터 기본 경로 아님) */
  const dexMemo = {}, typeMemo = {};
  let last = { id: null, dex: 0, via: null, types: null, name: null, word: '', mood: null, text: '', pitch: 0, rate: 0 };
  const stats = { calls: 0, sample: 0, synth: 0, tts: 0, blocked: 0, fail: 0, pending: 0, mp3: 0, mp3start: 0, mp3fail: 0 };

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function r2(v) { return Math.round(v * 100) / 100; }

  /* ── 도감 번호 찾기 ───────────────────────────────────────── */
  function dexOf(id) {
    if (id == null) return 0;
    if (typeof id === 'number') return id > 0 && id < 100000 ? id : 0;
    const k = String(id).trim();
    if (!k) return 0;
    if (dexMemo[k] != null) return dexMemo[k];
    let no = 0;
    if (/^\d+$/.test(k)) no = parseInt(k, 10);
    else if (/^s\d+$/.test(k)) no = parseInt(k.slice(1), 10);
    if (!no) {
      try {
        const by = window.POKE && window.POKE.byId;
        if (by && by[k] && by[k].no) no = by[k].no;
      } catch (e) { }
    }
    if (!no) {
      try {
        const kp = window.POKOPIA_BY_ID && window.POKOPIA_BY_ID[k];
        if (kp && kp.d) no = kp.d;
      } catch (e) { }
    }
    if (!no) {
      try { if (window.ART_NO && window.ART_NO[k]) no = window.ART_NO[k]; } catch (e) { }
    }
    if (!no) {
      try {
        const sf = window.SPECIES_FULL;
        if (sf) for (let i = 0; i < sf.length; i++) if (sf[i].k === k) { no = sf[i].i; break; }
      } catch (e) { }
    }
    if (!no) {
      try {
        const sp = window.POKE_SPECIES;
        if (sp) for (let i = 0; i < sp.length; i++) if (sp[i].id === k || sp[i].name === k) { no = sp[i].no; break; }
      } catch (e) { }
    }
    dexMemo[k] = no;
    return no;
  }
  function nameOf(id, dex) {
    try {
      const k = String(id);
      const kp = window.POKOPIA_BY_ID && window.POKOPIA_BY_ID[k];
      if (kp && kp.k) return kp.k;
      const by = window.POKE && window.POKE.byId;
      if (by && by[k] && by[k].name) return by[k].name;
      const f = window.SPECIES_FULL && window.SPECIES_FULL[dex - 1];
      if (f && f.k) return f.k;
    } catch (e) { }
    return null;
  }
  function typesOf(id, dex) {
    const k = String(id);
    if (typeMemo[k]) return typeMemo[k];
    let t = null;
    try {
      const by = window.POKE && window.POKE.byId;
      if (by && by[k] && by[k].type) t = by[k].type;
    } catch (e) { }
    if (!t) {
      try {
        const kp = window.POKOPIA_BY_ID && window.POKOPIA_BY_ID[k];
        if (kp && kp.t) t = kp.t;
      } catch (e) { }
    }
    if (!t) {
      try {
        const f = window.SPECIES_FULL && window.SPECIES_FULL[dex - 1];
        if (f && f.t) t = f.t;
      } catch (e) { }
    }
    t = Array.isArray(t) && t.length ? t : ['노말'];
    typeMemo[k] = t;
    return t;
  }

  /* ══════════ 29차 — 포켓몬별 고유 울음말 ══════════
     실제 애니 성우 음원은 저작권·용량 때문에 넣을 수 없으므로,
     한국어 음성 합성으로 그 울음말을 말하게 한다.
     · 사람이 정한 대표종은 "피카 피카! 피카츄!"처럼 자연스러운 두 마디로 적는다
     · 나머지 1,025종은 이름에서 어색하게 자르지 않고 만든다(genWord) */
  const CRY_WORD = {
    /* 1세대 인기종 */
    '이상해씨': '이상해~ 씨!', '이상해풀': '이상해~ 풀!', '이상해꽃': '이상해~ 꽃!',
    '파이리': '파이! 파이리!', '리자드': '리자! 리자드!', '리자몽': '리자몽! 그아아!',
    '꼬부기': '꼬북! 꼬부기!', '어니부기': '어니! 어니부기!', '거북왕': '거북! 거북왕!',
    '캐터피': '캐터! 캐터피!', '버터플': '버터! 버터플!', '꼬렛': '꼬렛! 꼬꼬!',
    '피카츄': '피카 피카! 피카츄!', '라이츄': '라이! 라이츄!', '피츄': '피츄! 피츄!',
    '식스테일': '식스! 식스테일!', '나인테일': '나인! 나인테일!', '푸린': '푸린~ 푸린!',
    '푸크린': '푸크린~ 크린!', '주뱃': '주뱃! 뱃뱃!', '모래두지': '모래! 모래두지!',
    '디그다': '디그! 디그다!', '고라파덕': '파덕~ 파덕! 파덕!', '마임맨': '마임! 마임맨!',
    '가디': '가디! 가디!', '윈디': '윈디! 디디!', '야돈': '야돈~ 야돈~', '야도란': '야도~ 야도란!',
    '구구': '구구! 구구!', '피죤': '피죤! 피죤!', '피죤투': '피죤! 피죤투!',
    '삐삐': '삐삐! 삐삐!', '픽시': '픽시! 픽시!', '롱스톤': '롱! 롱스톤!',
    '메타몽': '메타몽! 메타!', '이브이': '이브이~! 브이!',
    '부스터': '부스! 부스터!', '샤미드': '샤미! 샤미드!', '쥬피썬더': '쥬피! 쥬피!',
    '에브이': '에브이! 브이!', '블래키': '블래! 블래키!', '리피아': '리피! 리피아!',
    '프리져': '프리져! 져져!', '썬더': '썬더! 썬썬!', '파이어': '파이어! 어어!',
    '미뇽': '미뇽! 미뇽!', '망나뇽': '망나! 망나뇽!', '잠만보': '잠만~ 잠만보~',
    '갸라도스': '갸라! 갸라도스!', '라프라스': '라프~ 라프라스!',
    '뮤츠': '뮤츠! 츠!', '뮤': '뮤~ 뮤!', '팬텀': '팬텀! 텀텀!', '잉어킹': '잉어! 잉어!',
    '야부엉': '부엉! 야부엉!', '코뿌리': '코뿌! 코뿌리!', '갱도라': '갱도! 갱도라!',
    /* 2~5세대 */
    '치코리타': '치코! 치코리타!', '베이리프': '베이! 베이리프!', '메가니움': '메가! 메가니움!',
    '브케인': '브케! 브케인!', '리아코': '리아! 리아코!', '토게피': '토게! 토게피!',
    '랄토스': '랄토! 랄토스!', '킬리아': '킬리! 킬리아!', '가디안': '가디! 가디안!',
    '꼬마돌': '꼬마! 꼬마돌!', '데구리': '데구! 데구리!', '딱구리': '딱구! 딱구리!',
    '삼삼드래': '삼삼! 드래!', '한카리아스': '한카! 리아스!', '보만다': '보만! 보만다!',
    '마기라스': '마기! 마기라스!', '앱솔': '앱솔! 솔솔!', '강철톤': '강철! 톤톤!',
    '무장조': '무장! 무장조!', '보스로라': '보스! 보스로라!', '핫삼': '핫삼! 핫!',
    '메탕': '메탕! 탕탕!', '메타그로스': '메타! 그로스!', '그란돈': '그란~ 돈!',
    '가시오가': '가이! 오가!', '가이오가': '가이! 오가!', '레쿠쟈': '레쿠! 쟈아!',
    '디아루가': '디아! 루가!', '펄기아': '펄! 기아!', '기라티나': '기라! 티나!',
    '칠색조': '칠색! 조아!', '루기아': '루기! 아아!', '카이리어스': '카이! 리어스!',
    /* 6~9세대 스타터·인기종 */
    '개굴닌자': '개굴! 닌자!', '님피아': '님프! 님피아!', '니프티아': '니프! 니프티아!',
    '글레이시아': '글레이! 시아!', '에이스번': '에이스! 번!', '고릴타': '고릴! 고릴타!',
    '우라오스': '우라! 우라오스!', '마호이': '마호! 마호이!', '사마요': '사마! 사마요!',
    '나오하': '나오~ 하!', '나로테': '나로! 나로테!', '마스카나': '마스카나! 나나!',
    '뜨아거': '뜨아~ 거!', '악뜨거': '악뜨! 악뜨거!', '라우드본': '라우드! 본!',
    '꾸왁스': '꾸왁! 꾸왁스!', '아꾸왁': '아꾸왁! 꾸왁!', '웨이니발': '웨이! 니발!',
    '빠르모트': '빠르! 모트!'
  };
  /* 이름에서 울음말 만들기 — 첫 두 음절을 살짝 되풀이하고 마지막에 이름을 온전히 부른다.
     모음으로 끝나는 이름은 늘임(~), 받침으로 끝나면 짧게 끊는다. */
  function genWord(name) {
    const s = String(name || '').replace(/[^가-힣]/g, '');
    if (!s) return String(name || '') + '!';
    const n = s.length;
    if (n === 1) return s + '~ ' + s + '!';
    if (n === 2) return s + '! ' + s + '!';
    const head = s.slice(0, 2);
    const soft = /[아야어여오요우유으이애에워]/.test(s.slice(-1)) ? '~' : '!';
    return head + ' ' + head + '! ' + s + soft;
  }
  function cryWord(name, types, dex) {
    if (name && CRY_WORD[name]) return CRY_WORD[name];
    /* 이름이 없으면 타입별 기본 울음말 */
    if (!name) {
      const t = (types && types[0]) || '노말';
      const base = { '전기': '피카 피카!', '물': '파덕 파덕!', '불꽃': '파이 파이!', '풀': '샤샤!', '비행': '푸우 푸우!', '바위': '우우우!', '고스트': '흐으으~', '드래곤': '그르릉!', '격투': '하압!', '벌레': '지지직!', '얼음': '시이이~', '에스퍼': '삐이~', '페어리': '라라라~' };
      return base[t] || '라라!';
    }
    return genWord(name);
  }

  /* ══════════ 체급(몸집)으로 목소리 높낮이 ══════════ */
  const TINY_MON = ['피카츄', '피츄', '라이츄', '이브이', '꼬렛', '푸린', '캐터피', '구구', '주뱃', '삐삐', '픽시', '토게피', '랄토스', '메타몽', '나오하', '꾸왁스', '뜨아거', '꼬부기', '파이리', '이상해씨', '잉어킹', '야부엉', '고라파덕', '식스테일', '모래두지', '디그다', '피죤', '버터플', '에브이', '리피아', '니프티아', '마스카나', '나로테', '빠르모트', '님피아', '글레이시아', '치라미', '치라치노', '빠모', '빠모트', '마릴', '루리리', '토게틱', '푸크린', '미뇽', '에레키드', '마그비', '파치리스', '미니브', '쫀도기', '바우첼', '키요공', '누리공', '코산호', '해너츠'];
  const BIG_MON = ['잠만보', '롱스톤', '라프라스', '망나뇽', '거북왕', '코뿌리', '갱도라', '딱구리', '무장조', '보스로라', '핫삼', '강철톤', '메탕', '메타그로스', '그란돈', '가이오가', '레쿠쟈', '디아루가', '펄기아', '기라티나', '칠색조', '루기아', '마기라스', '보만다', '한카리아스', '삼삼드래', '우라오스', '리자몽', '이상해꽃', '카이리어스', '쥬피썬더', '윈디', '나인테일', '야도란', '팬텀', '앱솔', '데구리', '덩쿠림보', '히드런', '토대부기', '초염몽', '엠페르트', '찌르호크', '렌트라', '휘가로', '대짱이', '번치코', '나무킹', '쌍검킬', '대검귀', '노보청', '토쇠골', '자시안', '자마젠타', '무한다이노', '타부자고', '제르네아스', '이벨타르', '지가르데', '레시라무', '제크로무', '큐레무', '코라이돈', '미라이돈'];
  function bodyClass(name, dex) {
    /* 38차 — 도감번호는 몸집과 무관하다(님피아 700 = 작은 종). 이름 목록으로 판정한다.
       파일에 이미 체급별 피치가 들어 있어 재생 속도 보정은 ±3%로만 준다. */
    const n = String(name || '');
    if (BIG_MON.indexOf(n) >= 0) return 'large';
    if (TINY_MON.indexOf(n) >= 0) return 'small';
    const s = n.replace(/[^가-힣]/g, '');
    if (s.length >= 5) return 'large';
    if (s.length > 0 && s.length <= 2) return 'small';
    return 'normal';
  }

  /* ══════════ 상황별 억양 ══════════
     같은 울음말이라도 반가움·부탁·주의·전투에서 말투가 달라진다. */
  const MOODS = {
    happy: { pitch: 0.03, rate: 0.03, vol: 1.0 },     /* 반가움·기쁨 */
    ask: { pitch: 0.01, rate: -0.04, vol: 0.96 },     /* 궁금함·부탁 */
    warn: { pitch: 0.04, rate: 0.05, vol: 1.05 },     /* 주의·놀람 */
    battle: { pitch: 0.05, rate: 0.07, vol: 1.1 },    /* 기합·공격 */
    calm: { pitch: -0.03, rate: -0.05, vol: 0.93 },   /* 차분함 */
    sad: { pitch: -0.02, rate: -0.07, vol: 0.9 },     /* 시무룩 */
    greet: { pitch: 0.04, rate: 0.02, vol: 1.02 },    /* 인사·반가움 */
    curious: { pitch: 0.02, rate: -0.02, vol: 0.98 }  /* 궁금함 */
  };
  function stripWord(w) { return String(w || '').replace(/[!~?…,.]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function moodWord(word, mood, name) {
    const toks = stripWord(word).split(' ').filter(Boolean);
    if (!toks.length) return word;
    const lastW = toks[toks.length - 1] || name || '';
    const first = toks[0] || lastW;
    if (!lastW) return word;
    switch (mood) {
      case 'happy': return first + '~ ' + first + '! ' + lastW + '!';
      case 'ask': return first + '? ' + lastW + '?';
      case 'warn': return first + '! ' + first + '! ' + lastW + '!!';
      case 'battle': return first + '! ' + lastW + '!!';
      case 'calm': return first + '… ' + lastW + '…';
      case 'sad': return first + '… ' + lastW + '…';
      default: return word;
    }
  }

  /* ══════════ 타입별 목소리 높낮이·속도 ───────────────────────────────
     26차 값은 전기 1.78·페어리 1.86까지 올라가 pitch 한계(2.0)에 붙어
     기계음처럼 깨졌고, 29차의 0.82~1.18 도 여전히 로봇처럼 들렸다.
     34차는 사람 목소리 억양 범위(0.94~1.08) 안에서만 움직인다. */
  const TYPE_VOICE = {
    '노말': { pitch: 1.00, rate: 1.00 }, '불꽃': { pitch: 0.97, rate: 1.02 },
    '물': { pitch: 1.03, rate: 0.98 }, '전기': { pitch: 1.06, rate: 1.03 },
    '풀': { pitch: 1.04, rate: 0.98 }, '얼음': { pitch: 1.05, rate: 1.00 },
    '격투': { pitch: 0.94, rate: 1.00 }, '독': { pitch: 0.96, rate: 0.97 },
    '땅': { pitch: 0.94, rate: 0.96 }, '비행': { pitch: 1.05, rate: 1.03 },
    '에스퍼': { pitch: 1.04, rate: 0.96 }, '벌레': { pitch: 1.05, rate: 1.03 },
    '바위': { pitch: 0.94, rate: 0.96 }, '고스트': { pitch: 0.97, rate: 0.95 },
    '드래곤': { pitch: 0.96, rate: 0.99 }, '악': { pitch: 0.97, rate: 1.00 },
    '강철': { pitch: 1.00, rate: 1.02 }, '페어리': { pitch: 1.06, rate: 1.02 }
  };

  /* ══════════ 36차 — 미리 만든 울음 오디오 파일(.mp3) ══════════
     · assets/cries/index.json 에 어떤 파일이 있는지 적혀 있다(도감번호·타입 폴백).
     · 파일이 있으면 <audio> 로 재생하고, 없을 때만 TTS 로 간다.
     · 작은 포켓몬은 재생 속도를 올려 목소리를 높이고(피치 보존 끔 → 다람쥐 같은 높은 소리),
       큰 포켓몬은 낮춘다. 기분(mood)에 따라 속도·음량만 살짝 바꾼다. */
  const CRYDIR = 'assets/cries/';
  const AU = {
    ready: false, failed: false, req: null, dex: {}, types: {}, moods: {},
    pool: [], cur: null, queue: [], unlocked: false, lastEl: null,
    played: 0, fail: 0, blocked: 0, lastUrl: '', lastErr: '', waitT: 0, starts: 0,
    /* 37차 — 소리 겹침 방지: 지금 울리고 있는 엘리먼트를 전부 기억하고,
       새 소리가 시작될 때 즉시 멈춘다(한 번에 하나의 포켓몬 소리만). */
    all: [], lastAt: 0, stopped: 0, skipped: 0, moodHits: 0
  };
  const TYPE_SLUG = {
    '노말': 'normal', '불꽃': 'fire', '물': 'water', '전기': 'electric', '풀': 'grass',
    '얼음': 'ice', '격투': 'fighting', '독': 'poison', '땅': 'ground', '비행': 'flying',
    '에스퍼': 'psychic', '벌레': 'bug', '바위': 'rock', '고스트': 'ghost', '드래곤': 'dragon',
    '악': 'dark', '강철': 'steel', '페어리': 'fairy'
  };
  function loadCryIndex() {
    if (AU.req) return AU.req;
    AU.req = fetch(CRYDIR + 'index.json', { cache: 'force-cache' }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (j) {
      (j && j.dex ? j.dex : []).forEach(function (n) { AU.dex[n] = 1; });
      (j && j.types ? j.types : []).forEach(function (k) { AU.types[k] = 1; });
      /* 37차 — 기분별로 미리 만든 파일 목록 { "25": ["happy","battle",...] } */
      var mm = (j && j.moods) || {};
      Object.keys(mm).forEach(function (k) {
        AU.moods[k] = {};
        (mm[k] || []).forEach(function (m) { AU.moods[k][m] = 1; });
      });
      AU.ready = true;
      flushQueue();
      return AU;
    }).catch(function (e) {
      AU.failed = true; AU.lastErr = String(e && e.message || e);
      flushQueue();
      return AU;
    });
    return AU.req;
  }
  function audioUrl(s) {
    if (!AU.ready) return null;
    /* 37차 — 그 포켓몬의 기분별 파일(예: 25_battle.mp3)이 있으면 그것을 먼저 쓴다 */
    if (s.dex && s.mood && AU.moods[s.dex] && AU.moods[s.dex][s.mood] &&
      ['happy', 'battle', 'hurt', 'sleepy', 'greet', 'curious'].indexOf(s.mood) >= 0) {
      AU.moodHits++;
      return CRYDIR + s.dex + '_' + s.mood + '.mp3';
    }
    if (s.dex && AU.dex[s.dex]) return CRYDIR + s.dex + '.mp3';
    const t = (s.types && s.types[0]) || '노말';
    const slug = TYPE_SLUG[t] || 'normal';
    const size = bodyClass(s.name, s.dex);
    const key = 'type_' + slug + '_' + size;
    if (AU.types[key]) return CRYDIR + key + '.mp3';
    const kn = 'type_' + slug + '_normal';
    if (AU.types[kn]) return CRYDIR + kn + '.mp3';
    return null;
  }
  function audioEl() {
    /* 한 번에 하나만 — 새 소리가 시작될 때 기존 소리는 stopAll() 이 즉시 멈춘다 */
    for (let i = 0; i < AU.pool.length; i++) {
      const a = AU.pool[i];
      if (a.paused || a.ended) return a;
    }
    if (AU.pool.length < 3) {
      try {
        const a = new Audio();
        a.preload = 'auto';
        a.setAttribute('playsinline', '');
        AU.pool.push(a);
        return a;
      } catch (e) { return null; }
    }
    return AU.pool[0];
  }
  /* 37차 — 지금 울리는 소리를 전부 즉시 멈춘다(pause + currentTime=0).
     주민들이 동시에 울거나 연속으로 탭해도 소리가 겹치지 않게 하는 핵심. */
  function stopAudio(keep) {
    let n = 0;
    for (let i = 0; i < AU.all.length; i++) {
      const a = AU.all[i];
      if (!a || a === keep) continue;
      try {
        if (!a.paused) { a.pause(); n++; }
        a.currentTime = 0;
      } catch (e) { }
    }
    AU.all = AU.all.filter(function (a) { return a && a !== keep && !a.paused; });
    if (keep && AU.all.indexOf(keep) < 0) AU.all.push(keep);
    AU.stopped += n;
    return n;
  }
  /* 사람 목소리(TTS)도 새 소리 앞에서는 끊는다 — 두 소리가 겹치지 않게 */
  function stopTts() {
    try {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch (e) { }
    try { TTS.q.length = 0; TTS.active.length = 0; TTS.dummy = null; TTS.dummySpeaking = false; } catch (e) { }
  }
  function unlockAudio() {
    if (AU.unlocked) return;
    AU.unlocked = true;
    try {
      /* 재생 풀과 분리된 전용 엘리먼트로 잠금만 푼다 — 풀의 엘리먼트를 건드리면
         방금 시작한 울음이 끊긴다. */
      const a = new Audio();
      AU.unlockEl = a;
      a.muted = true;
      a.src = 'data:audio/mpeg;base64,/+MYxAAAAANIAAAAAExBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq';
      const p = a.play();
      if (p && p.catch) p.catch(function () { });
      setTimeout(function () { try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) { } }, 80);
    } catch (e) { }
  }
  try {
    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, function () { unlockAudio(); }, { passive: true });
    });
  } catch (e) { }
  /* 파일을 실제로 튼다 — 성공하면 true, 실패(없음·차단)하면 false 로 알려 TTS 로 넘긴다 */
  function playFile(s, done, onFail) {
    const url = audioUrl(s);
    if (!url) { if (onFail) onFail(); return false; }
    const a = audioEl();
    if (!a) { if (onFail) onFail(); return false; }
    let finished = false;
    const finish = function (ok) {
      if (finished) return;
      finished = true;
      a.onended = null; a.onerror = null;
      if (ok) { stats.mp3++; AU.played++; last.via = 'mp3'; }
      else { stats.mp3fail++; AU.fail++; }
      if (done) { try { done(); } catch (e) { } }
    };
    try { a.pause(); } catch (e) { }
    /* 37차 — 새 울음이 시작되면 이전 울음·TTS 를 즉시 끊는다(겹침 0) */
    stopAudio(a);
    stopTts();
    AU.lastEl = a; AU.lastAt = Date.now();
    if (AU.all.indexOf(a) < 0) AU.all.push(a);
    a.onended = function () { finish(true); };
    a.onerror = function () {
      AU.lastErr = 'audio error';
      if (!finished) { finished = true; a.onended = null; a.onerror = null; if (onFail) onFail(); }
    };
    try {
      a.src = url;
      AU.lastUrl = url;
      /* 작은 포켓몬은 높은 목소리, 큰 포켓몬은 낮은 목소리 — 파일은 그대로 두고 재생 속도만 바꾼다 */
      const bc = bodyClass(s.name, s.dex);
      const m = MOODS[s.mood] || { rate: 0, vol: 1 };
      let rate = 1 + (bc === 'small' ? 0.03 : bc === 'large' ? -0.03 : 0) + (m.rate || 0) * 0.4;
      /* 37차 — 같은 종·같은 기분이라도 부를 때마다 억양이 조금씩 달라지게(±0.07) */
      rate += (Math.random() - 0.5) * 0.14;
      rate = Math.max(0.80, Math.min(1.20, rate));
      try {
        a.preservesPitch = false; a.mozPreservesPitch = false; a.webkitPreservesPitch = false;
      } catch (e) { }
      a.playbackRate = rate;
      a.volume = Math.max(0.25, Math.min(1, (s.vol || 1) * (m.vol || 1)));
      try { a.currentTime = 0; } catch (e0) { }
      const pr = a.play();
      stats.mp3start++;          /* 파일 재생을 시작했다(끝까지 간 것은 mp3 로 센다) */
      if (pr && pr.catch) {
        pr.catch(function (err) {
          AU.blocked++; AU.lastErr = String(err && err.name || err);
          if (!finished) { finished = true; a.onended = null; a.onerror = null; if (onFail) onFail(); }
        });
      }
    } catch (e) {
      AU.lastErr = String(e && e.message || e);
      if (onFail) onFail();
      return false;
    }
    return true;
  }
  /* 파일 목록을 아직 못 읽었으면 잠깐 기다렸다가 튼다(첫 울음이 TTS 로 새지 않게) */
  function flushQueue() {
    const q = AU.queue.splice(0, AU.queue.length);
    q.forEach(function (job) { job(); });
  }
  function withIndex(cb) {
    if (AU.ready || AU.failed) { cb(); return; }
    loadCryIndex();
    let ran = false;
    const run = function () { if (!ran) { ran = true; cb(); } };
    AU.queue.push(run);
    if (!AU.waitT) AU.waitT = setTimeout(run, 700);   /* 목록이 안 와도 0.7초 뒤엔 TTS 로라도 */
  }
  loadCryIndex();

  /* ══════════ 한국어 음성 합성(TTS) ══════════
     30차 — "아직도 기계음"의 원인을 없앴다.
     · 예전에는 not-allowed·synthesis-failed·900ms 무응답 한 번에 TTS.ok=false 로
       세션 전체 TTS 를 영구히 꺼 버려, 그 뒤로는 모든 울음이 WebAudio 기계음으로 떨어졌다.
       → 이제 speechSynthesis 객체 자체가 없는 브라우저에서만 기계음으로 간다.
     · 안드로이드 크롬/웹뷰는 첫 터치 전에 발화를 막고(not-allowed), 첫 엔진 초기화에
       1~2초가 걸린다 → 첫 사용자 터치에서 resume()+무음 워밍업으로 잠금을 풀고,
       응답이 늦으면 끄지 않고 한 번 더 말해 본다. */
  const TTS = {
    supported: null, voice: null, voicePicked: false, unlocked: false,
    spoken: 0, fails: 0, silent: 0, lastErr: '', lastStartAt: 0, tmr: 0, warm: 0,
    q: [], busy: false,
    /* 34차 — 발화 중인 utterance 를 붙잡아 둔다(크롬 안드로이드 GC 로 소리가 끊기는 문제) */
    active: [], primed: false, started: 0, ended: 0, lastWord: '',
    /* 35차 — unlockTTS 의 무음 워밍업 발화를 추적한다.
       실제 울음이 들어올 때 이 더미가 아직 말하고 있으면 지우고 말한다
       (더미가 큐에 남아 첫 울음을 지연·차단하던 문제). */
    dummy: null, dummySpeaking: false
  };
  function ttsSupported() {
    if (TTS.supported != null) return TTS.supported;
    try { TTS.supported = !!(window.speechSynthesis && window.SpeechSynthesisUtterance); }
    catch (e) { TTS.supported = false; }
    return TTS.supported;
  }
  function voices() {
    try { return window.speechSynthesis.getVoices() || []; } catch (e) { return []; }
  }
  function isKo(v) {
    const lg = String(v.lang || '').toLowerCase().replace('_', '-');
    return lg.indexOf('ko') === 0 || /korean|한국/i.test(v.name || '');
  }
  /* 한국어 음성만 쓴다 — 영어 음성으로 한글을 읽으면 괴상한 소리가 난다 */
  function pickVoice() {
    if (TTS.voicePicked) return TTS.voice;
    const vs = voices();
    if (!vs.length) return null;
    let best = null, bestScore = 0;
    vs.forEach(function (v) {
      if (!isKo(v)) return;
      let sc = 20;
      const nm = String(v.name || '');
      if (/ko-kr/i.test(String(v.lang || '').replace('_', '-'))) sc += 6;
      if (v.default) sc += 1;
      /* 35차 — 가장 자연스러운 한국어 음성을 먼저 고른다.
         구글(Google 한국의)·삼성(Samsung)·Yuna·Sora·Natural·Neural 계열을 크게 앞세우고,
         espeak·compact·pico 같은 기계적 음성은 확실히 뒤로 밀어 낸다(기계음의 실질 원인). */
      if (/google|samsung|yuna|sora|siri|natural|neural|enhanced|premium/i.test(nm)) sc += 8;
      if (/\bko\)/i.test(nm) || /한국의|한국어/i.test(nm)) sc += 2;
      if (/espeak|compact|pico|robot|novelty|whisper/i.test(nm)) sc -= 12;
      if (sc > bestScore) { bestScore = sc; best = v; }
    });
    TTS.voice = best;
    TTS.voicePicked = true;
    return best;
  }
  try {
    if (window.speechSynthesis && window.speechSynthesis.addEventListener) {
      window.speechSynthesis.addEventListener('voiceschanged', function () {
        TTS.voicePicked = false; TTS.voice = null;
        pickVoice();
      });
    }
  } catch (e) { }

  /* 지금 TTS로 말할 수 있는가
     30차 — speechSynthesis 객체가 있으면 언제나 말해 본다.
     · 음성 목록이 비어 있어도(안드로이드 크롬 첫 로딩) u.lang='ko-KR' 만으로 한국어로 읽힌다
     · 목록에 한국어 음성이 있으면 그 음성을 고른다(pickVoice)
     · 목록에 한국어가 없어도 포기하지 않는다 — 기계음으로 떨어지는 것보다 낫다 */
  function ttsUsable() {
    return ttsSupported();
  }

  /* ── 안드로이드 브라우저의 음성 잠금 풀기 ──
     첫 터치/클릭에서 resume() 을 부르고, 아주 짧고 조용한 발화를 한 번 흘려
     엔진을 깨워 둔다. (이 워밍업이 없으면 첫 울음이 통째로 무시되는 기기가 있다) */
  function unlockTTS() {
    try {
      const sy = window.speechSynthesis;
      if (!sy) return;
      try { sy.resume && sy.resume(); } catch (e) { }
      if (TTS.unlocked) return;
      TTS.unlocked = true;
      try {
        const u = new window.SpeechSynthesisUtterance(' ');
        const v = pickVoice();
        u.lang = (v && v.lang) || 'ko-KR';
        if (v) { try { u.voice = v; } catch (e) { } }
        u.volume = 0.01; u.rate = 1.5; u.pitch = 1;
        /* 35차 — 더미 발화는 TTS.dummy 로 추적해 두고, 실제 울음이 들어오면 걷어 낸다 */
        TTS.dummy = u; TTS.dummySpeaking = false;
        const drop = function () {
          const wi = TTS.active.indexOf(u); if (wi >= 0) TTS.active.splice(wi, 1);
          if (TTS.dummy === u) { TTS.dummy = null; TTS.dummySpeaking = false; }
        };
        try {
          u.onstart = function () { if (TTS.dummy === u) TTS.dummySpeaking = true; };
          u.onend = drop; u.onerror = drop;
          TTS.active.push(u);
        } catch (e2) { }
        sy.speak(u);
        TTS.warm++;
      } catch (e) { }
    } catch (e) { }
  }
  try {
    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, function () { unlockTTS(); }, { passive: true });
    });
  } catch (e) { }

  /* ── 음성 목록이 늦게 오는 기기 대응(34차) ──
     안드로이드 크롬·삼성 인터넷은 첫 로딩에서 getVoices() 가 [] 이고,
     voiceschanged 가 0.1~0.5초 뒤에 온다. 그전에 말하면 한국어 음성 없이
     기본(영어) 음성으로 읽혀 기계음처럼 들린다.
     → 첫 발화 전에 voiceschanged 를 최대 400ms 기다렸다가 음성을 고른다.
     목록이 끝내 비어 있어도 u.lang='ko-KR' 로 그대로 말한다(포기하지 않음). */
  function primeVoices(cb) {
    if (!ttsSupported()) return cb(false);
    if (voices().length) { pickVoice(); return cb(true); }
    if (TTS.primed) return cb(voices().length > 0);
    TTS.primed = true;
    let done = false;
    const fin = function (ok) {
      if (done) return;
      done = true;
      try { window.speechSynthesis.removeEventListener('voiceschanged', onch); } catch (e) { }
      cb(ok);
    };
    const onch = function () {
      TTS.voicePicked = false; TTS.voice = null; pickVoice();
      fin(voices().length > 0);
    };
    try { window.speechSynthesis.addEventListener('voiceschanged', onch); } catch (e) { }
    setTimeout(function () { fin(voices().length > 0); }, 400);
  }

  /* 한 번에 하나만 — 앞 울음이 끝난 뒤 다음 울음을 잇는다(끊김 방지) */
  function makeUtter(s) {
    let u;
    try { u = new window.SpeechSynthesisUtterance(s.text); }
    catch (e) { TTS.lastErr = String(e && e.message || e); return null; }
    const voice = pickVoice();
    u.lang = (voice && voice.lang) || 'ko-KR';
    if (voice) { try { u.voice = voice; } catch (e) { } }
    u.pitch = s.pitch;
    u.rate = s.rate;
    u.volume = s.vol;
    return u;
  }
  /* 30차 — 실패해도 TTS 를 끄지 않는다.
     · 한 번에 하나씩 '줄을 세워' 말한다 → 대화·배틀 발화가 서로 씹히지 않는다.
     · 응답이 늦으면(모바일 엔진 초기화) 한 번 더 말해 보고,
       그래도 안 되면 이번 울음만 조용히 넘긴다(기계음으로 떨어지지 않게). */
  function attemptSpeak(s, onDone) {
    let started = 0, finished = false, watchdog = 0, attempt = 0, utt = null;
    function release() {
      try {
        if (utt) { const i = TTS.active.indexOf(utt); if (i >= 0) TTS.active.splice(i, 1); }
      } catch (e) { }
    }
    function finish() {
      if (finished) return;
      finished = true;
      if (watchdog) { clearTimeout(watchdog); watchdog = 0; }
      if (!started) last.via = 'silent';
      release();
      if (onDone) onDone();
    }
    function scheduleRetry() {
      attempt++;
      if (watchdog) { clearTimeout(watchdog); watchdog = 0; }
      release();
      try { window.speechSynthesis.cancel(); } catch (e) { }
      try { window.speechSynthesis.resume && window.speechSynthesis.resume(); } catch (e) { }
      setTimeout(function () { if (!started && !finished) go(); }, 150);
    }
    function speakNow() {
      if (finished) return;
      const u = makeUtter(s);
      if (!u) { TTS.fails++; finish(); return; }
      utt = u;
      /* 34차 — 발화가 끝날 때까지 모듈 배열에 붙잡아 둔다(GC 방지).
         크롬 안드로이드에서는 지역변수만 두면 발화 중에 수거되어
         소리가 끊기거나 onend 가 오지 않는다. */
      try { TTS.active.push(u); } catch (e) { }
      u.onstart = function () {
        started = Date.now(); TTS.lastStartAt = started; TTS.spoken++; TTS.silent = 0; TTS.started++;
        stats.tts++; last.via = 'tts';
      };
      u.onend = function () { TTS.ended++; finish(); };
      u.onerror = function (ev) {
        const err = String((ev && ev.error) || '');
        TTS.lastErr = err; TTS.fails++;
        if (/interrupted|canceled|cancelled/i.test(err)) { finish(); return; }
        /* not-allowed·synthesis-failed·language-unavailable 은 대개 일시적이다
           (첫 터치 전 잠금, 엔진 초기화 지연). 끄지 않고 한 번 더 시도한다. */
        if (!started && attempt < 1) { scheduleRetry(); return; }
        finish();
      };
      try {
        const sy = window.speechSynthesis;
        /* 35차 — unlockTTS 의 무음 더미(' ')가 아직 말하고 있거나 큐에 남아 있으면 걷어 낸다.
           더미는 volume 0.01 이지만 onend 가 늦게 오는 기기에서는 실제 울음이 그 뒤로 밀려
           '울음이 안 들린다'로 보였다. (지금 이 시점에 말할 것은 이 울음 하나뿐이다) */
        try {
          if (TTS.dummy && (TTS.dummySpeaking || sy.speaking || sy.pending)) {
            TTS.dummySpeaking = false;
            const dm = TTS.dummy; TTS.dummy = null;
            const di = TTS.active.indexOf(dm); if (di >= 0) TTS.active.splice(di, 1);
            sy.cancel();
          }
        } catch (e3) { TTS.dummy = null; TTS.dummySpeaking = false; }
        try { sy.resume && sy.resume(); } catch (e) { }
        /* 안드로이드 크롬은 cancel() 직후 바로 speak() 하면 무음이 되는 경우가 있어
           한 박자 뒤에 말한다 */
        setTimeout(function () {
          if (finished) return;
          try { sy.speak(u); } catch (e) { TTS.lastErr = String(e && e.message || e); finish(); }
        }, attempt ? 90 : 30);
      } catch (e) {
        TTS.lastErr = String(e && e.message || e);
        TTS.fails++;
        finish();
        return;
      }
      if (watchdog) clearTimeout(watchdog);
      /* 첫 발화가 2.2초 안에 시작하지 않으면(모바일 엔진 초기화) 한 번 더 말해 본다 */
      watchdog = setTimeout(function () {
        if (started || finished) return;
        if (attempt < 1) { scheduleRetry(); return; }
        TTS.silent++;
        try { window.speechSynthesis.cancel(); } catch (e) { }
        finish();
      }, 2200);
    }
    function go() {
      if (finished) return;
      TTS.lastWord = String(s.text || '');
      /* 첫 발화 전에 음성 목록을 잠깐 기다렸다가 고른다 */
      if (ttsSupported() && !voices().length && !TTS.primed) {
        let waited = false;
        const startOnce = function () { if (!waited) { waited = true; if (!finished) speakNow(); } };
        primeVoices(startOnce);
        return;
      }
      speakNow();
    }
    go();
  }

  /* 말할 거리를 줄 세운다 — 앞 울음이 끝나면 다음 울음이 이어서 나온다 */
  function say(s, done) {
    TTS.q.push({ s: s, done: done });
    /* 너무 밀리면 오래된 것부터 버린다(화면 전환·연속 공격에서 발화가 끝없이 늘어지지 않게) */
    while (TTS.q.length > 3) {
      const d = TTS.q.shift();
      if (d && d.done) { try { setTimeout(d.done, 0); } catch (e) { } }
    }
    pump();
  }
  function pump() {
    if (TTS.busy || !TTS.q.length) return;
    const item = TTS.q.shift();
    if (!item) return;
    TTS.busy = true;
    attemptSpeak(item.s, function () {
      TTS.busy = false;
      if (item.done) { try { item.done(); } catch (e) { } }
      setTimeout(pump, 24);
    });
  }
  function speakCry(s, done) {
    if (!ttsSupported()) return false;
    say(s, done);
    return true;
  }

  /* 36차 — WebAudio 합성음(softVoice·8비트 비프) 폴백은 완전히 삭제했다.
     울음은 ①미리 만든 mp3 ②한국어 TTS 둘로만 난다(사각파·삼각파 기계음 0). */

  /* ── 공식 음원(Audio) 캐시 — 29차부터 기본 경로가 아니다(opts.sample 일 때만) ── */
  function online() {
    try { return navigator.onLine !== false; } catch (e) { return true; }
  }
  function entry(dex) {
    const BASE = 'https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/';
    let e = cache[dex];
    if (e) return e;
    e = cache[dex] = { st: 'load', el: null, t: Date.now() };
    if (!online()) { e.st = 'fail'; return e; }
    try {
      const a = new Audio();
      a.preload = 'auto';
      a.volume = 0.5;
      a.addEventListener('canplaythrough', function () { e.st = 'ready'; }, { once: true });
      a.addEventListener('error', function () { e.st = 'fail'; e.t = Date.now(); stats.fail++; }, { once: true });
      a.src = BASE + dex + '.ogg';
      e.el = a;
      try { a.load(); } catch (e2) { }
    } catch (err) { e.st = 'fail'; e.t = Date.now(); stats.fail++; }
    return e;
  }
  function stOf(dex) {
    const e = cache[dex];
    if (!e) return 'none';
    if (e.st === 'fail' && Date.now() - e.t > RETRY_MS) { delete cache[dex]; return 'none'; }
    return e.st;
  }
  function playSample(dex) {
    const e = entry(dex);
    if (!e || !e.el || stOf(dex) === 'fail') return null;
    const el = e.el;
    try { el.currentTime = 0; const pr = el.play(); return pr && pr.catch ? pr : Promise.resolve(); }
    catch (err) { return null; }
  }

  /* ── 공개 API ────────────────────────────────────────────── */
  function buildCry(id, opts) {
    const dex = dexOf(id);
    const types = typesOf(id, dex);
    const nm = nameOf(id, dex);
    const variant = (opts.variant | 0) || 0;
    const mood = opts.mood || null;
    const baseWord = cryWord(nm, types, dex);
    const word = mood ? moodWord(baseWord, mood, nm) : baseWord;
    const tv = TYPE_VOICE[(types[0])] || TYPE_VOICE['노말'];
    const bc = bodyClass(nm, dex);
    const bPitch = bc === 'small' ? 0.04 : bc === 'large' ? -0.04 : 0;
    const m = MOODS[mood] || { pitch: 0, rate: 0, vol: 1 };
    const rnd = mulberry32(hashStr(String(dex || 0) + '|' + String(id) + '|' + word + '|' + (mood || '')));
    const vv = ((variant % 9) + 9) % 9;
    const text = String(word).replace(/\s+/g, ' ').trim();
    const parts = Math.max(2, Math.min(4, text.split(' ').length));
    return {
      id: id, dex: dex, types: types, name: nm, mood: mood, text: text, parts: parts,
      pitch: r2(clamp(tv.pitch * (0.98 + rnd() * 0.04) + (vv - 4) * 0.005 + bPitch + m.pitch, 0.88, 1.10)),
      rate: r2(clamp(tv.rate * (0.98 + rnd() * 0.04) + (vv - 4) * 0.003 + m.rate, 0.90, 1.08)),
      vol: r2(clamp(0.95 * (m.vol || 1), 0.5, 1))
    };
  }

  function play(id, opts) {
    opts = opts || {};
    stats.calls++;
    /* 37차 — 주변·자동 울음(ambient): 이미 소리가 나고 있거나 직전 울음에서 0.9초가 안 지났으면
       조용히 건너뛴다(주민들이 동시에 울어 겹치는 일이 없다). 직접 탭·대화는 이 옵션을 쓰지 않는다. */
    if (opts.ambient) {
      let busy = false;
      for (let ai = 0; ai < AU.all.length; ai++) { const a = AU.all[ai]; if (a && !a.paused) { busy = true; break; } }
      if (busy || Date.now() - AU.lastAt < 900) { AU.skipped++; return 'skip'; }
    }
    const s = buildCry(id, opts);
    last = {
      id: id, dex: s.dex, types: s.types, name: s.name, via: null, requested: null, word: s.text, mood: s.mood,
      text: s.text, pitch: s.pitch, rate: s.rate
    };
    const done = typeof opts.done === 'function' ? opts.done : null;
    /* 34차 — 경로·문구·억양을 콘솔에 남긴다(기계음 문의 때 원인을 바로 보기 위해) */
    const logRoute = function (via) {
      try {
        console.debug('[CRY] ' + (s.name || s.id) + ' via=' + via + ' word="' + s.text + '" file=' + (AU.lastUrl || '-') +
          ' dex=' + s.dex + ' koVoice=' + (pickVoice() ? pickVoice().lang : 'none'));
      } catch (e) { }
    };
    let spoke = false, startedFile = false;
    /* 2순위 — 한국어 TTS. 파일이 없거나 재생이 막혔을 때만. */
    const speakTts = function () {
      if (spoke || startedFile) return;
      spoke = true;
      last.requested = 'tts';
      try { stopAudio(null); } catch (e) { }
      if (speakCry(s, done)) { logRoute('tts'); return; }
      last.via = 'none';
      if (done) setTimeout(done, 200);
    };
    /* 1순위(36차) — 미리 만든 울음 파일(.mp3). 사람 성우 목소리 그대로 난다. */
    const tryFile = function () {
      if (spoke || startedFile) return;
      if (!audioUrl(s)) { if (!opts.noTts) speakTts(); else if (done) setTimeout(done, 200); return; }
      startedFile = true;
      last.via = 'mp3';
      const ok = playFile(s, done, function () {
        startedFile = false; last.via = null;
        if (!opts.noTts) speakTts(); else if (done) setTimeout(done, 200);
      });
      if (ok) logRoute('mp3');
      else {
        startedFile = false; last.via = null;
        if (!opts.noTts) speakTts(); else if (done) setTimeout(done, 200);
      }
    };
    if (!opts.noFile) {
      last.requested = 'mp3';
      if (AU.ready || AU.failed) tryFile();
      else { withIndex(tryFile); return 'mp3'; }   /* 목록 오는 대로 파일로 튼다 */
      return last.via === 'mp3' ? 'mp3' : (spoke ? 'tts' : 'none');
    }
    if (!opts.noTts) { speakTts(); return last.via === 'tts' ? 'tts' : 'none'; }
    last.via = 'none';
    if (done) setTimeout(done, 200);
    return 'none';
  }

  /* ── 효과음 OFF면 울음소리도 내지 않는다 ── */
  function soundOn() {
    try { if (window.SND && window.SND.sfxOn === false) return false; } catch (e) { }
    return true;
  }

  /* ── 포켓몬이 말하듯 울음소리를 되풀이한다 ──
     대화창이 열려 있는 동안 앞 울음이 끝난 뒤 0.7~1.1초 쉬고 다시 울리고, 창을 닫으면 멈춘다. */
  var talk = { t: null, id: null, n: 0, on: false };
  function talkStop() {
    talk.on = false;
    if (talk.t) { clearTimeout(talk.t); talk.t = null; }
    /* 30차 — 창을 닫으면 줄 서 있던 울음도 비운다 */
    try { TTS.q.length = 0; } catch (e) { }
    talk.id = null; talk.n = 0;
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { }
    try { stopAudio(null); } catch (e) { }
  }
  function talkStart(id, maxN, opts) {
    opts = opts || {};
    talkStop();
    talk.on = true;
    talk.id = id; talk.n = 0;
    talk.moods = opts.moods || null; talk.mood = opts.mood || null;
    var limit = maxN || 40;
    /* 대사가 이어지는 동안 반가움 → 차분 → 궁금 → 기쁨 순으로 억양을 바꿔 실제 대화처럼 */
    var cycle = ['greet', 'happy', 'curious', 'calm', 'ask', 'happy', 'sad', 'happy'];
    function step() {
      if (!talk.on || !talk.id || talk.n >= limit) { if (!talk.on || talk.n >= limit) talkStop(); return; }
      talk.n++;
      var md = talk.mood || (talk.moods && talk.moods.length ? talk.moods[(talk.n - 1) % talk.moods.length] : cycle[(talk.n - 1) % cycle.length]);
      var next = false;
      var go = function () {
        if (next || !talk.on) return;
        next = true;
        talk.t = setTimeout(step, 700 + Math.random() * 420);
      };
      try { play(talk.id, { variant: talk.n, mood: md, done: go }); } catch (e) { go(); }
      /* done 이 오지 않는 환경(무음·차단)에서도 다음 울음이 계속되게 하는 안전장치 */
      talk.t = setTimeout(go, 2600);
    }
    step();
  }

  function preload(list) {
    (list || []).slice(0, 16).forEach(function (id) {
      const dex = dexOf(id);
      if (dex && !cache[dex]) entry(dex);
    });
    stats.pending = Object.keys(cache).filter(function (k) { return cache[k].st === 'load'; }).length;
    return Object.keys(cache).length;
  }

  window.CRY = {
    play: function (id, opt) {
      if (!soundOn()) return 'muted';
      return play(id, opt);
    },
    talk: talkStart,
    talkStop: talkStop,
    /* 37차 — 지금 울리는 소리를 즉시 멈춘다(화면 전환·대화 닫기·사람 목소리 시작 때) */
    stopAll: function () { const n = stopAudio(null); try { stopTts(); } catch (e) { } return n; },
    playing: function () {
      let n = 0; for (let i = 0; i < AU.all.length; i++) { const a = AU.all[i]; if (a && !a.paused) n++; }
      return n;
    },
    isTalking: function () { return !!talk.on; },
    preload: preload,
    /* 36차 — 울음 파일 목록·재생 상태(검증·진단용) */
    audio: function () {
      const a = AU.lastEl;
      return {
        ready: AU.ready, failed: AU.failed, dexFiles: Object.keys(AU.dex).length,
        typeFiles: Object.keys(AU.types).length, played: AU.played, fail: AU.fail, blocked: AU.blocked,
        lastUrl: AU.lastUrl, lastErr: AU.lastErr,
        src: a ? String(a.currentSrc || a.src || '') : '',
        curTime: a ? +(+a.currentTime || 0).toFixed(2) : 0,
        dur: a && isFinite(a.duration) ? +a.duration.toFixed(2) : 0,
        paused: a ? !!a.paused : null, rate: a ? a.playbackRate : 0, vol: a ? a.volume : 0,
        moods: Object.keys(AU.moods).length, moodHits: AU.moodHits,
        stopped: AU.stopped, skipped: AU.skipped, playing: (function () {
          let n = 0; for (let i = 0; i < AU.all.length; i++) { const x = AU.all[i]; if (x && !x.paused) n++; }
          return n;
        })()
      };
    },
    /* 검증용 — 이 포켓몬이 어떤 파일로 울릴지 */
    file: function (id) { try { return audioUrl(buildCry(id, {})); } catch (e) { return null; } },
    dexOf: dexOf,
    typesOf: typesOf,
    nameOf: nameOf,
    /* 검증용: 그 포켓몬이 말할 울음말 */
    word: function (id) {
      const dex = dexOf(id);
      return cryWord(nameOf(id, dex), typesOf(id, dex), dex);
    },
    ttsReady: function () { return ttsUsable(); },
    moodWord: function (id, mood) {
      const dex = dexOf(id);
      return moodWord(cryWord(nameOf(id, dex), typesOf(id, dex), dex), mood, nameOf(id, dex));
    },
    bodyClass: function (id) { return bodyClass(nameOf(id, dexOf(id)), dexOf(id)); },
    voices: function () { return voices().map(function (v) { return v.name + '(' + v.lang + ')'; }); },
    /* 29차 검증용 — 방금 울린 소리의 경로·문구·억양 */
    last: function () {
      return {
        id: last.id, dex: last.dex, name: last.name, via: last.via, requested: last.requested,
        word: last.word, mood: last.mood, text: last.text, pitch: last.pitch, rate: last.rate, types: last.types
      };
    },
    /* 29차 검증용 — 어떤 포켓몬이 어떤 문구·억양으로 울릴지 미리 계산 */
    preview: function (id, mood) { return buildCry(id, { mood: mood }); },
    ttsInfo: function () {
      const vs = voices();
      return {
        supported: ttsSupported(), usable: ttsUsable(), unlocked: TTS.unlocked, warm: TTS.warm, silent: TTS.silent,
        voices: vs.length, ko: vs.filter(isKo).length,
        chosen: pickVoice() ? (pickVoice().name + '(' + pickVoice().lang + ')') : '',
        spoken: TTS.spoken, fails: TTS.fails, err: TTS.lastErr
      };
    },
    /* 34차 검증용 — 실제로 어떤 경로로 발화됐는지(콘솔 진단과 같은 값) */
    diag: function () {
      const vs = voices();
      const v = pickVoice();
      return {
        supported: ttsSupported(), voices: vs.length, ko: vs.filter(isKo).length,
        chosen: v ? (v.name + '(' + v.lang + ')') : '', lang: 'ko-KR',
        active: TTS.active.length, started: TTS.started, ended: TTS.ended,
        spoken: TTS.spoken, fails: TTS.fails, silent: TTS.silent, err: TTS.lastErr,
        lastWord: TTS.lastWord, via: last.via, requested: last.requested, pitch: last.pitch, rate: last.rate,
        voicesList: vs.map(function (x) { return x.name + '(' + x.lang + ')'; })
      };
    },
    /* 30차 검증용 — 음성 잠금 풀기·현재 경로 */
    unlock: function () { unlockTTS(); return TTS.unlocked; },
    state: function (id) {
      const dex = dexOf(id);
      const e = dex ? cache[dex] : null;
      return { id: id, dex: dex, st: dex ? stOf(dex) : 'none', ready: !!(e && e.st === 'ready') };
    },
    stats: function () {
      stats.pending = Object.keys(cache).filter(function (k) { return cache[k].st === 'load'; }).length;
      return {
        calls: stats.calls, sample: stats.sample, synth: stats.synth, tts: stats.tts,
        mp3: stats.mp3, mp3start: stats.mp3start, mp3fail: stats.mp3fail,
        blocked: stats.blocked, fail: stats.fail,
        pending: stats.pending, cached: Object.keys(cache).length,
        ready: Object.keys(cache).filter(function (k) { return cache[k].st === 'ready'; }).length,
        ttsSupported: ttsSupported(), ttsSpoken: TTS.spoken, ttsErr: TTS.lastErr,
        mp3Ready: AU.ready, mp3Files: Object.keys(AU.dex).length,
        voice: (pickVoice() || {}).name || '',
        last: last ? { id: last.id, dex: last.dex, via: last.via, types: last.types, name: last.name, word: last.word } : null
      };
    },
    reset: function () { stats.calls = stats.sample = stats.synth = stats.tts = stats.blocked = stats.fail = stats.mp3 = stats.mp3start = stats.mp3fail = 0; }
  };
})();
