/* ═══════════════════════════════════════════════════════════════════════════
   재민이의 공부 아지트 — ⑦ 동영상 탭
   · 방식 ① 공식 youtube-nocookie 임베드 (임베드 허용 확인 영상만)
       - iframe 은 pointer-events:none + 투명 터치 방지막으로 외부 이탈 0
       - 영상 아래 앱 자체 컨트롤바(재생/일시정지·시간·진행바·전체화면)를 YT IFrame API 로 연동
       - IFrame API 로드 실패·재생 불가 오류(150·101 등) 시 안내 + 자체 제작 영상 추천
   · 방식 ② 자체 제작 인터랙티브 Canvas 애니메이션 학습 영상 (오프라인 100%)
       - 재생/일시정지 · 진행바(드래그 즉시 이동) · 시간 표시 · 전체화면 · TTS/WebAudio 해설 ON/OFF
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var W = 960, H = 540;
  var FONT = '"Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",system-ui,sans-serif';
  var EMOJI_FONT = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';

  /* ── 주제 · 학년 · 방식 ─────────────────────────────── */
  var TOPICS = {
    sci_exp:  { sub: 'sci', label: '과학 · 실험',    short: '실험',     icon: '🧪' },
    sci_nat:  { sub: 'sci', label: '과학 · 자연',    short: '자연',     icon: '🌿' },
    sci_bio:  { sub: 'sci', label: '과학 · 생물',    short: '생물',     icon: '🦋' },
    sci_space:{ sub: 'sci', label: '과학 · 우주',    short: '우주',     icon: '🪐' },
    his_kr:   { sub: 'his', label: '역사 · 한국사',   short: '한국사',   icon: '🏯' },
    his_world:{ sub: 'his', label: '역사 · 세계사',   short: '세계사',   icon: '🏛️' },
    his_fig:  { sub: 'his', label: '역사 · 인물·사건', short: '인물·사건', icon: '👑' },
    eng_chant:{ sub: 'eng', label: '영어 · 챈트',    short: '챈트',     icon: '🎵' },
    eng_gram: { sub: 'eng', label: '영어 · 그래머',  short: '그래머',   icon: '📝' }
  };
  var TOPIC_ORDER = ['sci_exp','sci_nat','sci_bio','sci_space','his_kr','his_world','his_fig','eng_chant','eng_gram'];
  var GRADE_FILTERS = [
    { id: 'all', label: '전체' }, { id: 'elem13', label: '초1~3' }, { id: 'elem46', label: '초4~6' },
    { id: 'mid13', label: '중1~3' }, { id: 'high13', label: '고1~3' }
  ];
  var GRADE_LABEL = { elem13: '초1~3', elem46: '초4~6', mid13: '중1~3', high13: '고1~3' };
  var SOURCE_FILTERS = [
    { id: 'all', label: '전체' },
    { id: 'self', label: '⭐ 학습 영상' },
    { id: 'embed', label: '🌐 유튜브 영상' }
  ];

  /* ── 주제별 지연 로드 메타 ──────────────────────────────
     · 임베드 영상(151+신규)은 assets/videos/{topic}.json 에 나눠 담고, 사용자가 주제를 고르거나 검색·전체 보기를 누를 때만 fetch 로 불러와 메모리 캐시에 둡니다.
     · 아래 TOPIC_META 는 주제별 임베드 편수·시리즈 이름만 담은 가벼운 인덱스입니다(영상 데이터 없음).
     · 기본 재생: youtube-nocookie.com/embed/{id}?controls=0&rel=0&modestbranding=1&disablekb=1&fs=0&playsinline=1&enablejsapi=1&cc_load_policy=0
     · cc: true = 영어(챈트·그래머) 외 주제의 영어 음성 영상 → cc_load_policy=1&cc_lang_pref=ko&hl=ko 로 한국어 자막 기본 켜짐
       (sub: 'official' 공식 한국어 자막 트랙 · 'auto' 한국어 자동 번역 · 'cc' 자막 강제 + 아래 한글 핵심 요약(sum) 병행)
     · 2026-12-22: 유튜브 자체 한글 자막(CC)이 나오는 cc:true 영상은 아래 #svSubBar 를 기본 접힘(슬림 토글)으로 두고,
       유튜브에 자막 트랙이 없어 자체 cues 를 넣은 영상만 #svSubBar(구간별 해석 자막)를 기본 펼침으로 보여 준다.
     · 2026-12-23: 자막 트랙이 없어 자체 제작한 영어·한글 선택 자막(cues_en · cues_ko)이 있는 9편은
       #svCc 토글로 끔 / 영어 / 한글 자막을 재생 시간에 맞춰 전환한다(영어 주제=기본 끔, 과학·역사 cc=true=기본 한글).
     · 자막 토글(#svCc · 자체 컨트롤바): 자막 끔 → 영어 자막 → 한글 자막 → 자막 끔
       - 영어 주제(eng_chant·eng_gram)의 풀영어 음성 채널 영상 = 기본 '자막 끔' (FULL_EN_CHANNELS · EBSe 초등 영어 포함)
       - 과학·역사 주제의 영어 음성 영상(cc: true) = 기존처럼 '한글 자막' 기본 + 같은 토글로 끔·영어 전환
       - 한국어 음성 영상(올리버쌤·EBSlang 등 한국어 설명 영상 포함) = 토글 숨김 + cc_load_policy=0 + disableCaptions()
     · cc 가 아닌 영상(한국어 음성 등)은 cc_load_policy=0 + playerVars.cc_load_policy=0 + onReady·첫 PLAYING 시 자막 끔 으로
       유튜브/브라우저 자동 자막이 강제로 뜨지 않게 끈다. */
  var TOPIC_META = {
    sci_exp: { count: 73, series: [] },
    sci_nat: { count: 156, series: [] },
    sci_bio: { count: 121, series: ["명탐정 피트"] },
    sci_space: { count: 165, series: [] },
    his_kr: { count: 212, series: ["한국사 대모험 애니메이션", "최태성 초등 한국사 별개념4", "초등 한국사 근현대", "5대 궁궐 어드벤처", "무빙툰 조선왕조실록", "백제코드: 사리함의 주인"] },
    his_world: { count: 126, series: ["시간을 달리는 세계사", "이야기 세계사", "2026 중2 역사①"] },
    his_fig: { count: 66, series: ["역사가 술술", "백제코드: 사리함의 주인"] },
    eng_chant: { count: 94, series: [] },
    eng_gram: { count: 98, series: [] }
  };
  var EMBED_TOTAL = 1111;
  /* ═══════════════════════════════════════════════════════════════════════
     Canvas 애니메이션 도우미
     ═══════════════════════════════════════════════════════════════════════ */
  function clamp01(x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }
  function ease(u) { u = clamp01(u); return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
  function pop(u) { u = clamp01(u); return 1 - Math.pow(1 - u, 3); }
  function seg(u, a, b) { return clamp01((u - a) / (b - a)); }

  function T(c, s, x, y, size, color, weight, align) {
    c.save();
    c.font = (weight || 800) + ' ' + size + 'px ' + FONT;
    c.fillStyle = color || '#1c2532';
    c.textAlign = align || 'center';
    c.textBaseline = 'middle';
    c.fillText(String(s), x, y);
    c.restore();
  }
  function E(c, e, x, y, size, rot) {
    c.save();
    c.translate(x, y);
    if (rot) c.rotate(rot);
    c.font = (size || 40) + 'px ' + EMOJI_FONT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(e, 0, 0);
    c.restore();
  }
  function RR(c, x, y, w, h, r, fill, stroke, lw) {
    r = Math.max(0, Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r);
    else {
      c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
      c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
      c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
    }
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
  }
  function BG(c, a, b) {
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, a); g.addColorStop(1, b);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function CI(c, x, y, r, fill, stroke, lw) {
    c.beginPath(); c.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
  }
  function LN(c, x1, y1, x2, y2, color, lw, dash) {
    c.save(); c.beginPath(); if (dash) c.setLineDash(dash);
    c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.strokeStyle = color || '#94a3b8'; c.lineWidth = lw || 2; c.lineCap = 'round'; c.stroke(); c.restore();
  }
  function AR(c, x1, y1, x2, y2, color, lw) {
    color = color || '#64748b'; lw = lw || 3;
    LN(c, x1, y1, x2, y2, color, lw);
    var a = Math.atan2(y2 - y1, x2 - x1), s = 11 + lw;
    c.beginPath(); c.moveTo(x2, y2);
    c.lineTo(x2 - s * Math.cos(a - 0.45), y2 - s * Math.sin(a - 0.45));
    c.lineTo(x2 - s * Math.cos(a + 0.45), y2 - s * Math.sin(a + 0.45));
    c.closePath(); c.fillStyle = color; c.fill();
  }
  function tag(c, text, x, y, bg, fg, size) {
    size = size || 18;
    c.save(); c.font = '800 ' + size + 'px ' + FONT;
    var w = c.measureText(String(text)).width + 26, h = size + 16;
    RR(c, x - w / 2, y - h / 2, w, h, h / 2, bg || '#5b6ff0');
    T(c, text, x, y + 1, size, fg || '#fff', 800);
    c.restore();
  }
  function topBar(c, label, accent) {
    RR(c, 0, 0, W, 46, 0, 'rgba(255,255,255,.72)');
    CI(c, 30, 23, 7, accent || '#5b6ff0');
    T(c, label, 46, 24, 18, '#475569', 800, 'left');
    T(c, '공부 아지트', W - 24, 24, 14, '#8592ab', 700, 'right');
  }
  function capBar(c, text) {
    RR(c, 24, H - 70, W - 48, 48, 16, 'rgba(255,255,255,.88)', '#ffffff', 1);
    T(c, text, W / 2, H - 45, 21, '#334155', 800);
  }
  function wrapText(c, text, x, y, size, color, weight, maxW, lh, align) {
    c.save();
    c.font = (weight || 700) + ' ' + size + 'px ' + FONT;
    c.fillStyle = color || '#334155';
    c.textAlign = align || 'left';
    c.textBaseline = 'middle';
    String(text).split('\n').forEach(function (para) {
      var line = '';
      for (var i = 0; i < para.length; i++) {
        var test = line + para[i];
        if (c.measureText(test).width > maxW && line) {
          c.fillText(line, x, y); y += lh; line = para[i];
        } else line = test;
      }
      if (line) { c.fillText(line, x, y); y += lh; }
    });
    c.restore();
    return y;
  }
  function beaker(c, x, y, w, h, level, color) {
    RR(c, x, y, w, h, 16, 'rgba(255,255,255,.55)', '#93b4e8', 4);
    var wh = (h - 12) * level;
    if (wh > 0) {
      c.save();
      RR(c, x + 6, y + 6 + (h - 12 - wh), w - 12, wh, 10, color || 'rgba(96,165,250,.55)');
      c.restore();
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════
     공용 장면 만들기
     ═══════════════════════════════════════════════════════════════════════ */
  function titleScene(emoji, title, sub, opts) {
    opts = opts || {};
    var dur = opts.dur || 6;
    return {
      dur: dur, title: title, say: opts.say || (title + '. ' + sub),
      draw: function (c, u, t) {
        BG(c, opts.c1 || '#eef4ff', opts.c2 || '#f7efff');
        if (opts.dark) {
          RR(c, 0, 0, W, 46, 0, 'rgba(15,23,42,.55)');
          CI(c, 30, 23, 7, opts.accent || '#fbbf24'); T(c, title, 46, 24, 18, '#e2e8f0', 800, 'left');
          T(c, '공부 아지트', W - 24, 24, 14, '#94a3b8', 700, 'right');
          for (var k = 0; k < 46; k++) { var sx = (k * 137) % W, sy = 60 + (k * 89) % (H - 80); c.save(); c.globalAlpha = (0.35 + 0.35 * Math.sin(t * 2 + k)) * 0.8 + 0.2; CI(c, sx, sy, (k % 3) ? 1.3 : 2.2, '#e0e7ff'); c.restore(); }
          CI(c, 110, 110, 120, 'rgba(255,255,255,.05)'); CI(c, 870, 470, 150, 'rgba(251,191,36,.07)');
          var scd = 0.86 + 0.14 * pop(u * 4);
          c.save(); c.translate(W / 2, 176); c.scale(scd, scd);
          E(c, emoji, 0, Math.sin(t * 2.2) * 8, 116);
          c.restore();
          T(c, title, W / 2, 322, 50, '#f5f3ff', 900);
          T(c, sub, W / 2, 392, 25, '#c7d2fe', 800);
          for (var j = 0; j < 3; j++) CI(c, W / 2 - 30 + j * 30, 452, 7, opts.accent || '#fbbf24');
          return;
        }
        CI(c, 92, 96, 150, 'rgba(255,255,255,.5)');
        CI(c, 886, 468, 180, 'rgba(255,255,255,.42)');
        var sc = 0.86 + 0.14 * pop(u * 4);
        c.save(); c.translate(W / 2, 168); c.scale(sc, sc);
        E(c, emoji, 0, Math.sin(t * 2.2) * 8, 118);
        c.restore();
        T(c, title, W / 2, 318, 54, '#1e2a4a', 900);
        T(c, sub, W / 2, 390, 25, '#5b6b8c', 800);
        for (var i = 0; i < 3; i++) CI(c, W / 2 - 30 + i * 30, 450, 7, opts.accent || '#9db0ff');
      }
    };
  }
  function outroScene(lines, opts) {
    opts = opts || {};
    return {
      dur: opts.dur || 6.4, title: '정리',
      say: opts.say || ('오늘 배운 것을 정리해 볼까요? ' + lines.join('. ') + '. 정말 잘했어요!'),
      draw: function (c, u) {
        BG(c, '#eefaf3', '#e8f1ff');
        T(c, '🎉 오늘 배운 것 정리', W / 2, 76, 36, '#14532d', 900);
        lines.forEach(function (s, i) {
          var a = pop(clamp01((u - i * 0.14) * 3));
          if (a <= 0) return;
          var y = 148 + i * 70;
          c.save(); c.globalAlpha = a;
          RR(c, 80, y, 800, 56, 16, 'rgba(255,255,255,.92)', '#cde7d8', 2);
          CI(c, 116, y + 28, 15, '#34b37e'); T(c, '✓', 116, y + 29, 20, '#fff', 900);
          T(c, s, 148, y + 29, 22, '#1f3b4d', 800, 'left');
          c.restore();
        });
      }
    };
  }

  /* 역사 — 연표 따라가기 영상 */
  function timelineVideo(meta, items) {
    var accent = meta.accent || '#5b6ff0';
    var scenes = [titleScene(meta.emoji, meta.title, meta.sub, { dur: 6, c1: meta.c1, c2: meta.c2, accent: accent, say: meta.sayIntro })];
    items.forEach(function (it, idx) {
      scenes.push({
        dur: it.dur || 7.2, title: it.name,
        say: it.say || (it.year + '. ' + it.name + '. ' + (it.desc || '').replace(/\n/g, ' ')),
        draw: function (c, u, t) {
          BG(c, meta.c1, meta.c2);
          topBar(c, meta.title, accent);
          var n = items.length, x0 = 96, x1 = W - 96, ty = 474;
          LN(c, x0, ty, x1, ty, '#cfd8ec', 6);
          for (var i = 0; i < n; i++) {
            var px = x0 + (x1 - x0) * (n === 1 ? 0.5 : i / (n - 1));
            var active = i === idx, done = i < idx;
            CI(c, px, ty, active ? 12 : 7, active ? accent : (done ? '#9bb0ff' : '#dfe6f5'));
            T(c, items[i].short || items[i].year, px, ty + 27, 13, active ? '#1e2a4a' : '#7b88a1', active ? 800 : 600);
          }
          var curX = x0 + (x1 - x0) * (n === 1 ? 0.5 : idx / (n - 1));
          CI(c, curX, ty, 17, null, accent, 3);
          var a = pop(clamp01(u * 4));
          c.save(); c.globalAlpha = 0.15 + 0.85 * a; c.translate(0, (1 - a) * 18);
          RR(c, 72, 76, W - 144, 330, 28, 'rgba(255,255,255,.95)', '#ffffff', 2);
          E(c, it.emoji || '⭐', 190, 242, 118, Math.sin(t * 1.8) * 0.06);
          RR(c, 314, 112, 240, 46, 23, accent);
          T(c, it.year, 434, 136, 22, '#fff', 900);
          T(c, it.name, 314, 202, 38, '#1e2a4a', 900, 'left');
          wrapText(c, it.desc || '', 314, 256, 22, '#44546d', 700, 540, 34);
          c.restore();
        }
      });
    });
    scenes.push(outroScene(meta.outro, { dur: 6, say: meta.sayOutro }));
    return { id: meta.id, title: meta.title, topic: meta.topic, grades: meta.grades, desc: meta.desc, emoji: meta.emoji, c1: meta.c1, c2: meta.c2, scenes: scenes, lang: 'ko-KR' };
  }

  /* 영어 — 따라 부르는 챈트 영상 */
  function chantVideo(meta, lines) {
    var accent = meta.accent || '#7c5cff';
    var scenes = [titleScene(meta.emoji, meta.title, meta.sub, { dur: 5.2, c1: meta.c1, c2: meta.c2, accent: accent, say: meta.sayIntro })];
    lines.forEach(function (ln, idx) {
      scenes.push({
        dur: ln.dur || 5.2, title: ln.en, lang: 'en-US',
        say: ln.say || (ln.en + '. ' + ln.ko),
        draw: function (c, u, t) {
          BG(c, meta.c1, meta.c2);
          topBar(c, meta.title, accent);
          var beat = Math.abs(Math.sin(t * Math.PI * 2));  /* 1초에 두 번(0.5초 비트) */
          for (var i = 0; i < lines.length; i++) CI(c, W / 2 - (lines.length - 1) * 15 + i * 30, 110, i === idx ? 9 : 5, i === idx ? accent : '#d8e0f0');
          E(c, ln.emoji || '🎵', 200, 236 - beat * 20, 96, Math.sin(t * 2) * 0.08);
          var sc = 1 + 0.04 * beat;
          c.save(); c.translate(W / 2 + 60, 218); c.scale(sc, sc);
          T(c, ln.en, 0, 0, ln.en.length > 16 ? 52 : 66, '#1e2a4a', 900);
          c.restore();
          T(c, ln.ko, W / 2 + 60, 312, 34, accent, 900);
          RR(c, W / 2 - 110, 372, 340, 10, 5, '#e2e8f5');
          RR(c, W / 2 - 110, 372, 340 * clamp01(u), 10, 5, accent);
          if (ln.extra) T(c, ln.extra, W / 2 + 60, 428, 24, '#5b6b8c', 800);
          /* 박수 리듬 점 */
          CI(c, 850, 236 - beat * 12, 14 + beat * 4, 'rgba(124,92,255,.25)');
          E(c, '👏', 850, 236 - beat * 12, 34);
        }
      });
    });
    scenes.push(outroScene(meta.outro, { dur: 5.4, say: meta.sayOutro }));
    return { id: meta.id, title: meta.title, topic: meta.topic, grades: meta.grades, desc: meta.desc, emoji: meta.emoji, c1: meta.c1, c2: meta.c2, scenes: scenes, chant: true, lang: 'en-US' };
  }

  /* ═══════════════════════════════════════════════════════════════════════
     자체 제작 학습 영상 15편
     ═══════════════════════════════════════════════════════════════════════ */

  /* ① 물의 상태 변화 (과학·실험) */
  function videoWaterState() {
    var c1 = '#e8f3ff', c2 = '#eefaff', accent = '#2f7cf6';
    function solidGrid(c, cx, cy, s, t) {
      for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
        var jx = Math.sin(t * 9 + i * 2 + j) * 1.4, jy = Math.cos(t * 8 + i + j * 2) * 1.4;
        CI(c, cx - s * 1.5 + i * s + jx, cy - s * 1.5 + j * s + jy, 8, '#7cc4ff');
      }
    }
    return {
      id: 'sv_water_state', title: '물의 상태 변화 실험실 — 얼음·물·수증기', topic: 'sci_exp', grades: ['elem46'],
      desc: '얼음(고체)이 물(액체), 수증기(기체)로 변하는 모습을 분자 움직임과 함께 관찰해요.', emoji: '🧊', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('🧊', '물의 상태 변화', '얼음 · 물 · 수증기로 변신!', { c1: c1, c2: c2, accent: accent, say: '물은 얼음, 물, 수증기로 모습을 바꿔요. 물의 상태 변화를 함께 실험해 볼까요?' }),
        { dur: 8, title: '고체 — 얼음', say: '고체인 얼음은 모양과 부피가 일정해요. 분자들이 제자리에 단단하게 모여 있어요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '물의 상태 변화', accent);
          beaker(c, 290, 120, 260, 330, 0.82, 'rgba(147,197,253,.35)');
          E(c, '🧊', 420, 300 - Math.sin(t * 2) * 5, 120);
          solidGrid(c, 420, 296, 24, t);
          E(c, '❄️', 220, 150, 54);
          tag(c, '고체', 660, 170, accent, '#fff', 24);
          T(c, '모양과 부피가 일정!', 660, 232, 26, '#1e2a4a', 900);
          T(c, '분자가 제자리에 빽빽하게', 660, 284, 20, '#5b6b8c', 800);
          capBar(c, '얼음은 고체 — 분자가 거의 움직이지 않아요');
        } },
        { dur: 8.4, title: '액체 — 물', say: '열을 받으면 얼음이 녹아 액체인 물이 돼요. 액체는 모양은 변해도 부피는 그대로예요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '물의 상태 변화', accent);
          beaker(c, 290, 120, 260, 330, 0.82, 'rgba(96,165,250,.55)');
          var melt = 1 - clamp01(u * 1.4);
          if (melt > 0.02) { c.save(); c.globalAlpha = melt; E(c, '🧊', 420, 380 - melt * 40, 90); c.restore(); }
          for (var i = 0; i < 22; i++) {
            var px = 330 + ((i * 53) % 180) + Math.sin(t * 2.2 + i) * 14;
            var py = 250 + ((i * 37) % 150) + Math.cos(t * 1.8 + i * 3) * 12;
            CI(c, px, py, 7, '#3b82f6');
          }
          E(c, '🔥', 220, 400, 58);
          tag(c, '액체', 660, 170, '#2f7cf6', '#fff', 24);
          T(c, '모양은 변해도', 660, 232, 26, '#1e2a4a', 900);
          T(c, '부피는 그대로!', 660, 284, 26, '#1e2a4a', 900);
          capBar(c, '액체 — 분자가 자유롭게 미끄러져요');
        } },
        { dur: 8.4, title: '기체 — 수증기', say: '물을 계속 데우면 수증기가 돼요. 수증기는 눈에 보이지 않고 공기 속으로 넓게 퍼져요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '물의 상태 변화', accent);
          RR(c, 140, 130, 520, 320, 22, 'rgba(255,255,255,.5)', '#a5c7f5', 3);
          beaker(c, 200, 300, 170, 140, 0.55, 'rgba(96,165,250,.5)');
          E(c, '🔥', 285, 452 - Math.sin(t * 8) * 4, 46);
          for (var i = 0; i < 30; i++) {
            var sx = 215 + (i * 29) % 440, sy = 390 - ((t * (40 + (i % 5) * 12) + i * 47) % 250);
            CI(c, sx + Math.sin(t * 2 + i) * 12, sy, 5 + (i % 3), 'rgba(125,190,255,.75)');
          }
          tag(c, '기체', 770, 170, '#0ea5e9', '#fff', 24);
          T(c, '눈에 안 보이고', 770, 232, 26, '#1e2a4a', 900);
          T(c, '넓게 퍼져요!', 770, 284, 26, '#1e2a4a', 900);
          capBar(c, '기체 — 분자가 사방으로 자유롭게 날아요');
        } },
        { dur: 8.6, title: '상태 변화의 이름', say: '얼음이 물이 되는 것을 융해, 물이 수증기가 되는 것을 증발, 반대는 응고와 응결이라고 해요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '상태 변화의 이름', accent);
          var boxes = [{ x: 110, e: '🧊', n: '고체', s: '얼음' }, { x: 395, e: '💧', n: '액체', s: '물' }, { x: 680, e: '☁️', n: '기체', s: '수증기' }];
          boxes.forEach(function (b, i) {
            var a = pop(clamp01((u - i * 0.15) * 4));
            if (a <= 0) return;
            c.save(); c.globalAlpha = a; c.translate(0, (1 - a) * 16);
            RR(c, b.x, 150, 170, 190, 24, 'rgba(255,255,255,.95)', '#b9d4f7', 2);
            E(c, b.e, b.x + 85, 215, 70); T(c, b.n, b.x + 85, 283, 26, '#1e2a4a', 900); T(c, b.s, b.x + 85, 315, 18, '#5b6b8c', 800);
            c.restore();
          });
          var p1 = seg(u, 0.18, 0.36), p2 = seg(u, 0.42, 0.60);
          if (p1 > 0) { AR(c, 285, 210, 285 + 105 * p1, 210, '#2f7cf6', 4); T(c, '융해', 338, 190, 20, '#2f7cf6', 900); }
          if (p2 > 0) { AR(c, 570, 210, 570 + 105 * p2, 210, '#0ea5e9', 4); T(c, '증발', 622, 190, 20, '#0ea5e9', 900); }
          if (u > 0.45) { AR(c, 675, 290, 570, 290, '#f59e0b', 3); T(c, '응결', 622, 314, 20, '#d97706', 900); }
          if (u > 0.55) { AR(c, 390, 290, 285, 290, '#f59e0b', 3); T(c, '응고', 338, 314, 20, '#d97706', 900); }
          capBar(c, '융해 · 증발 · 응결 · 응고 — 방향이 다르면 이름도 달라요');
        } },
        outroScene(['고체: 모양·부피 일정 (얼음)', '액체: 모양은 변해요 (물)', '기체: 눈에 안 보여요 (수증기)'], { say: '고체는 모양과 부피가 일정하고, 액체는 모양이 변하며, 기체는 눈에 보이지 않아요. 오늘 실험 정말 잘했어요!' })
      ]
    };
  }

  /* ② 용해와 용액 (과학·실험) */
  function videoSolution() {
    var c1 = '#eef7ff', c2 = '#f5f0ff', accent = '#7c5cff';
    return {
      id: 'sv_solution', title: '용해와 용액 — 설탕은 물에 어디로 갔을까?', topic: 'sci_exp', grades: ['elem46'],
      desc: '설탕이 물에 녹는 용해 현상과 용질·용매·용액, 따뜻한 물과 차가운 물의 차이를 실험해요.', emoji: '🥄', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('🥄', '용해와 용액', '설탕은 물에 어디로 갔을까?', { c1: c1, c2: c2, accent: accent, say: '설탕을 물에 넣으면 어떻게 될까요? 용해와 용액에 대해 함께 실험해 봐요.' }),
        { dur: 8.4, title: '설탕이 사라진다?', say: '설탕을 물에 넣고 저으면 설탕 알갱이가 눈에 보이지 않게 되는데, 이 현상을 용해라고 해요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '용해와 용액', accent);
          beaker(c, 330, 130, 300, 320, 0.78, 'rgba(147,197,253,.45)');
          var drop = ease(seg(u, 0.02, 0.3));
          var sy = 90 + drop * 220;
          if (u < 0.34) E(c, '🧂', 480, sy, 48);
          var spread = clamp01(seg(u, 0.3, 0.95));
          for (var i = 0; i < 28; i++) {
            var ang = i * 0.9 + t * 0.8, rad = 20 + spread * (50 + (i % 5) * 16);
            var px = 480 + Math.cos(ang + i) * rad * 0.9, py = 300 + Math.sin(ang + i * 2) * rad * 0.65;
            CI(c, px, py, 4, 'rgba(255,255,255,.95)');
          }
          E(c, '🥄', 690 + Math.sin(t * 3) * 10, 260 + Math.cos(t * 3) * 8, 66, -0.4);
          capBar(c, '설탕이 눈에 보이지 않게 사라져요 — 이게 용해!');
        } },
        { dur: 8.8, title: '용질 · 용매 · 용액', say: '녹는 물질인 설탕은 용질, 녹이는 물질인 물은 용매, 둘이 녹아 만들어진 설탕물은 용액이라고 해요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '용해와 용액', accent);
          var cards = [{ e: '🧂', n: '용질', d: '녹는 물질 (설탕)', x: 80, col: '#f59e0b' }, { e: '💧', n: '용매', d: '녹이는 물질 (물)', x: 355, col: '#3b82f6' }, { e: '🥛', n: '용액', d: '녹아서 만들어진 것 (설탕물)', x: 630, col: accent }];
          cards.forEach(function (cd, i) {
            var a = pop(clamp01((u - i * 0.18) * 4));
            if (a <= 0) return;
            c.save(); c.globalAlpha = a; c.translate(0, (1 - a) * 18);
            RR(c, cd.x, 130, 250, 290, 24, 'rgba(255,255,255,.96)', '#d9d6ff', 2);
            E(c, cd.e, cd.x + 125, 215, 76);
            RR(c, cd.x + 70, 272, 110, 40, 20, cd.col); T(c, cd.n, cd.x + 125, 293, 22, '#fff', 900);
            wrapText(c, cd.d, cd.x + 125, 346, 19, '#4b5a72', 800, 210, 28, 'center');
            c.restore();
          });
          capBar(c, '용질 + 용매 = 용액');
        } },
        { dur: 9, title: '따뜻한 물 vs 차가운 물', say: '따뜻한 물에서는 입자들이 더 활발하게 움직여서 설탕이 더 빨리 녹아요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '용해와 용액', accent);
          [[210, '🔥 뜨거운 물', '#f97316', 1.6], [560, '❄️ 차가운 물', '#3b82f6', 0.55]].forEach(function (b, bi) {
            beaker(c, b[0], 130, 220, 270, 0.78, bi === 0 ? 'rgba(251,146,60,.28)' : 'rgba(147,197,253,.4)');
            E(c, bi === 0 ? '🔥' : '❄️', b[0] + 110, 275, 46);
            var dissolve = clamp01((u * 1.15 - bi * 0.08) * b[3] * 0.9);
            for (var i = 0; i < 24; i++) {
              if (i / 24 > dissolve) continue;
              var px = b[0] + 30 + ((i * 53) % 160) + Math.sin(t * (bi === 0 ? 4 : 1.2) + i) * 16;
              var py = 220 + ((i * 41) % 140) + Math.cos(t * (bi === 0 ? 3 : 1) + i * 2) * 14;
              CI(c, px, py, 5, '#fff');
            }
            T(c, b[1], b[0] + 110, 440, 24, bi === 0 ? '#c2410c' : '#1d4ed8', 900);
            RR(c, b[0] + 10, 462, 200, 10, 5, '#e2e8f5'); RR(c, b[0] + 10, 462, 200 * dissolve, 10, 5, bi === 0 ? '#f97316' : '#60a5fa');
          });
          capBar(c, '따뜻할수록 입자가 활발 → 더 빨리 녹아요');
        } },
        { dur: 8.2, title: '용해도', say: '용해도는 물 100그램에 녹을 수 있는 용질의 최대 양이에요. 한계를 넘으면 녹지 않고 가라앉아요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '용해와 용액', accent);
          beaker(c, 300, 120, 280, 310, 0.8, 'rgba(147,197,253,.45)');
          E(c, '🧂', 360, 220, 40); E(c, '🧂', 470, 260, 36); E(c, '🧂', 420, 330, 34);
          var pile = pop(clamp01(u * 2.2));
          c.save(); c.globalAlpha = pile;
          RR(c, 330, 380, 220, 36 * pile + 8, 12, '#f8fafc', '#cbd5e1', 2);
          T(c, '녹지 않고 가라앉은 설탕', 440, 418, 16, '#64748b', 800);
          c.restore();
          tag(c, '용해도', 700, 160, accent, '#fff', 22);
          T(c, '물 100g에 녹는', 700, 222, 23, '#1e2a4a', 900);
          T(c, '최대 양', 700, 258, 23, '#1e2a4a', 900);
          capBar(c, '용해도 한계를 넘으면 더 이상 녹지 않아요');
        } },
        outroScene(['설탕은 물에 녹아요 (용해)', '녹는 물질 = 용질, 녹이는 물질 = 용매', '따뜻한 물이 더 빨리 녹여요'], { say: '설탕은 물에 녹고, 녹는 물질은 용질, 녹이는 물질은 용매, 결과는 용액이에요. 따뜻한 물에서 더 빨리 녹는다는 것도 기억해요!' })
      ]
    };
  }

  /* ③ 물의 순환 (과학·자연) */
  function videoWaterCycle() {
    var c1 = '#e6f4ff', c2 = '#eafaf3', accent = '#1e88e5';
    function sceneBase(c, title, accent2) { BG(c, c1, c2); topBar(c, title || '물의 순환', accent2 || accent); }
    function landscape(c, seaLvl) {
      /* 하늘 */
      c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, 46, W, H - 46);
      /* 산 */
      c.beginPath(); c.moveTo(560, 400); c.lineTo(700, 200); c.lineTo(790, 330); c.lineTo(850, 250); c.lineTo(920, 400); c.closePath();
      c.fillStyle = '#a7c7a1'; c.fill();
      c.beginPath(); c.moveTo(660, 258); c.lineTo(700, 200); c.lineTo(740, 258); c.closePath(); c.fillStyle = '#f8fafc'; c.fill();
      /* 바다 */
      c.fillStyle = '#60a5fa'; c.fillRect(0, seaLvl || 410, 560, H - (seaLvl || 410));
      c.fillStyle = 'rgba(255,255,255,.25)';
      for (var i = 0; i < 5; i++) { c.beginPath(); c.ellipse(70 + i * 110, (seaLvl || 410) + 32 + (i % 2) * 26, 48, 7, 0, 0, Math.PI * 2); c.fill(); }
      /* 땅 */
      c.beginPath(); c.moveTo(520, 420); c.lineTo(560, 400); c.lineTo(920, 400); c.lineTo(960, 540); c.lineTo(500, 540); c.closePath(); c.fillStyle = '#cfe7b8'; c.fill();
    }
    return {
      id: 'sv_water_cycle', title: '물의 순환 — 바다에서 하늘을 거쳐 다시 바다로', topic: 'sci_nat', grades: ['elem46'],
      desc: '증발 → 응결 → 강수 → 지표 유출까지, 물이 끊임없이 돌아오는 순환을 따라가요.', emoji: '🌧️', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('🌧️', '물의 순환', '바다에서 하늘을 거쳐 다시 바다로', { c1: c1, c2: c2, accent: accent, say: '비는 어디에서 오고, 바닷물은 왜 줄어들지 않을까요? 물의 순환을 함께 따라가 봐요.' }),
        { dur: 8.6, title: '① 증발', say: '해가 바다를 데우면 물이 수증기로 바뀌어 하늘로 올라가요. 이것을 증발이라고 해요.', draw: function (c, u, t) {
          sceneBase(c); landscape(c, 410);
          E(c, '☀️', 130, 140, 84, Math.sin(t) * 0.1);
          for (var i = 0; i < 3; i++) { var a = 0.4 + 0.2 * Math.sin(t * 2 + i); c.save(); c.globalAlpha = a; LN(c, 190, 150 + i * 10, 300 + i * 20, 220 + i * 20, '#fbbf24', 4, [10, 8]); c.restore(); }
          for (var k = 0; k < 22; k++) {
            var cyc = ((t * 0.28 + k * 0.045) % 1);
            var px = 60 + (k * 37) % 420, py = 400 - cyc * 230;
            c.save(); c.globalAlpha = 0.25 + 0.7 * Math.sin(cyc * Math.PI);
            AR(c, px, py + 30, px + Math.sin(t + k) * 8, py, '#7dd3fc', 3); c.restore();
          }
          tag(c, '증발', 300, 110, accent, '#fff', 26);
          T(c, '물 → 수증기 ☁️', 300, 168, 24, '#0f3d75', 900);
          capBar(c, '① 해가 데워서 물이 수증기로 — 증발!');
        } },
        { dur: 8.4, title: '② 응결', say: '올라간 수증기가 높은 곳에서 차가워지면 작은 물방울로 모여 구름이 돼요. 이것을 응결이라고 해요.', draw: function (c, u, t) {
          sceneBase(c); landscape(c, 410);
          var grow = ease(clamp01(u * 1.3));
          c.save(); c.globalAlpha = 0.95;
          CI(c, 520, 170, 50 * grow, '#ffffff'); CI(c, 580, 150, 62 * grow, '#ffffff'); CI(c, 650, 170, 50 * grow, '#ffffff'); CI(c, 590, 195, 46 * grow, '#f8fafc');
          c.restore();
          for (var k = 0; k < 16; k++) { var cyc = ((t * 0.22 + k * 0.06) % 1); var px = 470 + (k * 41) % 220; CI(c, px, 400 - cyc * 200, 4, 'rgba(125,211,252,.9)'); }
          tag(c, '응결', 300, 110, '#0ea5e9', '#fff', 26);
          T(c, '수증기 → 작은 물방울', 300, 168, 24, '#0f3d75', 900);
          capBar(c, '② 차가워진 수증기가 모여 구름으로 — 응결!');
        } },
        { dur: 8.6, title: '③ 강수', say: '구름 속 물방울이 무거워지면 비나 눈이 되어 내려와요. 이것을 강수라고 해요.', draw: function (c, u, t) {
          sceneBase(c); landscape(c, 410);
          CI(c, 520, 150, 54, '#ffffff'); CI(c, 585, 130, 66, '#ffffff'); CI(c, 655, 150, 54, '#ffffff'); CI(c, 590, 176, 48, '#eef6ff');
          for (var k = 0; k < 34; k++) {
            var cyc = ((t * 0.75 + (k * 0.077) % 1) % 1);
            var px = 455 + (k * 43) % 250, py = 190 + cyc * 235;
            c.save(); c.globalAlpha = 0.85 * (1 - cyc * 0.4);
            if (px > 690 && cyc > 0.55) E(c, '❄️', px, py, 20);
            else LN(c, px, py, px - 4, py + 18, '#3b82f6', 4);
            c.restore();
          }
          tag(c, '강수', 300, 110, '#2563eb', '#fff', 26);
          T(c, '구름 → 비 · 눈 🌧️', 300, 168, 24, '#0f3d75', 900);
          capBar(c, '③ 무거워진 물방울이 비·눈으로 — 강수!');
        } },
        { dur: 8.6, title: '④ 지표 유출', say: '산과 땅에 내린 물은 개울과 강을 따라 다시 바다로 흘러가요. 물은 이렇게 계속 돌고 돌아요.', draw: function (c, u, t) {
          sceneBase(c); landscape(c, 410);
          /* 강 */
          c.save(); c.beginPath(); c.moveTo(700, 300); c.bezierCurveTo(640, 360, 600, 400, 540, 432); c.lineTo(500, 448); c.strokeStyle = '#3b82f6'; c.lineWidth = 16; c.lineCap = 'round'; c.stroke(); c.restore();
          var flow = (t * 0.8) % 1;
          AR(c, 640, 356, 590 + flow * 30, 414, '#1d4ed8', 4);
          AR(c, 520, 446, 300, 470, '#60a5fa', 4);
          tag(c, '지표 유출', 300, 110, '#0891b2', '#fff', 26);
          T(c, '산 → 개울 → 강 → 바다', 300, 168, 24, '#0f3d75', 900);
          capBar(c, '④ 땅에 내린 물은 강을 따라 다시 바다로!');
        } },
        outroScene(['증발 → 응결 → 강수 → 지표 유출', '물은 늘지도 줄지도 않고 계속 돌아요', '순환 덕분에 우리는 늘 물을 만나요'], { say: '증발, 응결, 강수, 지표 유출. 물은 늘지도 줄지도 않고 계속 돌고 돌아요. 정말 멋진 순환이죠?' })
      ]
    };
  }

  /* ④ 계절이 생기는 까닭 (과학·자연) */
  function videoSeasons() {
    var c1 = '#eef3ff', c2 = '#fdf2e9', accent = '#f0803c';
    function earth(c, x, y, r, tilt, t) {
      c.save(); c.translate(x, y); c.rotate(tilt);
      CI(c, 0, 0, r, '#3b82f6');
      c.save(); c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.clip();
      /* 대륙 느낌 */
      CI(c, -r * 0.35, -r * 0.2, r * 0.42, '#4ade80'); CI(c, r * 0.4, r * 0.25, r * 0.36, '#34d399'); CI(c, r * 0.15, -r * 0.5, r * 0.22, '#22c55e');
      c.restore();
      LN(c, 0, -r - 18, 0, r + 18, '#b45309', 4);
      CI(c, 0, -r, r * 0.22, '#ef4444'); T(c, '북', 0, -r - 28, 15, '#b45309', 900);
      CI(c, 0, r, r * 0.18, '#fef3c7');
      c.restore();
    }
    return {
      id: 'sv_seasons', title: '계절은 왜 생길까? — 기울어진 지구의 비밀', topic: 'sci_nat', grades: ['elem46'],
      desc: '지구 자전축이 기울어진 채 태양을 돌기 때문에 여름과 겨울의 햇빛 세기가 달라져요.', emoji: '🌍', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('🌍', '계절은 왜 생길까?', '기울어진 지구의 비밀', { c1: c1, c2: c2, accent: accent, say: '여름에는 덥고 겨울에는 추운 이유가 뭘까요? 기울어진 지구의 비밀을 함께 살펴봐요.' }),
        { dur: 8.2, title: '지구는 햇빛을 받아요', say: '지구는 태양 빛을 받아요. 그런데 지구는 똑바로 서 있지 않고 조금 기울어져 있어요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '계절은 왜 생길까?', accent);
          E(c, '☀️', 180, 270, 150, t * 0.2);
          for (var i = 0; i < 5; i++) LN(c, 270, 220 + i * 26, 480, 220 + i * 26, '#fbbf24', 3);
          earth(c, 680, 270, 110, -23.5 * Math.PI / 180, t);
          capBar(c, '태양 빛이 지구를 비춰요');
        } },
        { dur: 8.4, title: '자전축이 23.5° 기울어져 있어요', say: '지구의 자전축은 약 23.5도 기울어진 채 태양 주위를 돌아요. 이 기울기가 계절을 만드는 열쇠예요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '계절은 왜 생길까?', accent);
          earth(c, 480, 280, 140, -23.5 * Math.PI / 180, t);
          AR(c, 690, 150, 610, 150, '#b45309', 4);
          T(c, '자전축', 760, 130, 22, '#b45309', 900);
          tag(c, '23.5° 기울어짐', 480, 480, accent, '#fff', 24);
          capBar(c, '지구는 떡 이렇게 기울어진 채 돌아요');
        } },
        { dur: 8.6, title: '여름 — 햇빛이 더 곧게', say: '여름에는 우리나라가 태양 쪽으로 기울어져 햇빛이 더 곧게 들어와요. 그래서 더 뜨거워요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '계절은 왜 생길까?', accent);
          E(c, '☀️', 140, 250, 120, t * 0.2);
          for (var i = 0; i < 4; i++) LN(c, 220, 230 + i * 14, 600, 170 + i * 30, '#fbbf24', 3);
          earth(c, 680, 260, 110, -23.5 * Math.PI / 180, t);
          E(c, '🇰🇷', 640, 215 + Math.sin(t * 2) * 4, 34);
          for (var k = 0; k < 13; k++) CI(c, 560 + (k * 29) % 130, 380 + (k % 3) * 18, 3, '#fbbf24');
          tag(c, '여름', 480, 428, '#f97316', '#fff', 26);
          capBar(c, '여름 — 햇빛이 곧게 들어와 더워요 ☀️');
        } },
        { dur: 8.6, title: '겨울 — 햇빛이 비스듬히', say: '겨울에는 우리나라가 태양 반대쪽으로 기울어져 햇빛이 비스듬하게 들어와요. 그래서 추워요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '계절은 왜 생길까?', accent);
          E(c, '☀️', 140, 250, 120, t * 0.2);
          for (var i = 0; i < 4; i++) LN(c, 220, 250 - i * 16, 600, 300 + i * 18, '#fbbf24', 3);
          earth(c, 680, 260, 110, 23.5 * Math.PI / 180, t);
          E(c, '❄️', 640, 330 + Math.sin(t * 2) * 4, 30);
          tag(c, '겨울', 480, 428, '#3b82f6', '#fff', 26);
          capBar(c, '겨울 — 햇빛이 비스듬해 추워요 ❄️');
        } },
        outroScene(['지구는 23.5° 기울어진 채 공전해요', '햇빛이 곧게 오면 여름, 비스듬하면 겨울', '그래서 계절이 생겨요!'], { say: '지구가 기울어진 채 태양 주위를 돌기 때문에 햇빛이 들어오는 각도가 달라지고, 그래서 여름과 겨울 같은 계절이 생겨요!' })
      ]
    };
  }

  /* ⑤ 식물의 한살이 (과학·생물) */
  function videoPlantCycle() {
    var c1 = '#f0fdf4', c2 = '#ecfeff', accent = '#16a34a';
    function soil(c) { RR(c, 0, 430, W, 110, 0, '#92613a'); RR(c, 0, 430, W, 22, 0, '#a9744a'); for (var i = 0; i < 12; i++) CI(c, 60 + i * 78, 460 + (i % 3) * 18, 5, '#7a4e2c'); }
    return {
      id: 'sv_plant_cycle', title: '식물의 한살이 — 씨앗에서 꽃과 열매까지', topic: 'sci_bio', grades: ['elem46'],
      desc: '씨앗이 싹을 틔우고 자라서 꽃을 피우고 열매를 맺는 과정을 순서대로 따라가요.', emoji: '🌱', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('🌱', '식물의 한살이', '씨앗에서 꽃과 열매까지', { c1: c1, c2: c2, accent: accent, say: '작은 씨앗 하나가 어떻게 꽃을 피울까요? 식물의 한살이를 함께 따라가 봐요.' }),
        { dur: 7.4, title: '① 씨앗', say: '흙 속에 심은 씨앗은 물을 먹고 부풀어요. 그리고 아래로 뿌리가, 위로 싹이 나와요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '식물의 한살이', accent); soil(c);
          var sw = 1 + 0.15 * clamp01(u * 1.6);
          c.save(); c.translate(480, 420); c.scale(sw, sw); E(c, '🌰', 0, 0, 56); c.restore();
          var root = clamp01(seg(u, 0.25, 0.9));
          if (root > 0) { LN(c, 480, 438, 480 + Math.sin(t) * 6, 438 + 46 * root, '#a3e635', 5); LN(c, 480, 452, 458, 470, '#a3e635', 3); LN(c, 480, 456, 504, 474, '#a3e635', 3); }
          T(c, '💧 물 · 🌬️ 공기', 480, 130, 26, '#15803d', 900);
          capBar(c, '① 씨앗이 물을 먹고 부풀어요');
        } },
        { dur: 8.2, title: '② 싹과 잎', say: '싹이 자라 줄기가 되고, 햇빛을 받아 잎이 점점 커져요. 잎은 스스로 양분을 만들어요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '식물의 한살이', accent); soil(c);
          var g = pop(clamp01(u * 1.15));
          var stemH = 220 * g;
          LN(c, 480, 432, 480, 432 - stemH, '#22c55e', 9);
          for (var i = 0; i < 2; i++) {
            var ly = 400 - i * 70 * g, dir = i % 2 ? 1 : -1;
            c.save(); c.translate(480 + dir * 46 * g, ly); c.rotate(dir * 0.5); c.scale(g, g);
            c.beginPath(); c.ellipse(0, 0, 52, 22, 0, 0, Math.PI * 2); c.fillStyle = '#4ade80'; c.fill(); c.strokeStyle = '#16a34a'; c.lineWidth = 3; c.stroke(); c.restore();
          }
          E(c, '☀️', 150, 140, 76, Math.sin(t) * 0.1);
          for (var k = 0; k < 7; k++) { var cyc = ((t * 0.5 + k * 0.14) % 1); c.save(); c.globalAlpha = 1 - cyc; E(c, '💧', 700 + (k * 31) % 120, 100 + cyc * 180, 22); c.restore(); }
          capBar(c, '② 싹이 자라 줄기와 잎이 돼요');
        } },
        { dur: 8.2, title: '③ 꽃', say: '잎이 충분히 자라면 꽃이 피어요. 꽃가루가 옮겨지면서 씨를 만들 준비를 해요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '식물의 한살이', accent); soil(c);
          LN(c, 480, 432, 480, 250, '#22c55e', 10);
          c.save(); c.translate(480 + 46, 340); c.rotate(0.5); c.beginPath(); c.ellipse(0, 0, 52, 22, 0, 0, Math.PI * 2); c.fillStyle = '#4ade80'; c.fill(); c.restore();
          c.save(); c.translate(480 - 46, 320); c.rotate(-0.5); c.beginPath(); c.ellipse(0, 0, 52, 22, 0, 0, Math.PI * 2); c.fillStyle = '#4ade80'; c.fill(); c.restore();
          var bloom = pop(clamp01(u * 1.5));
          c.save(); c.translate(480, 220); c.scale(bloom, bloom);
          for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4 + t * 0.3; c.save(); c.translate(Math.cos(a) * 42, Math.sin(a) * 42); c.rotate(a + Math.PI / 2); c.beginPath(); c.ellipse(0, 0, 34, 18, 0, 0, Math.PI * 2); c.fillStyle = '#f472b6'; c.fill(); c.restore(); }
          CI(c, 0, 0, 26, '#fde047'); c.restore();
          E(c, '🐝', 640 + Math.sin(t * 2) * 24, 170 + Math.cos(t * 3) * 12, 46);
          capBar(c, '③ 꽃이 활짝 피어요 🌸');
        } },
        { dur: 8.6, title: '④ 열매와 씨앗', say: '꽃이 지고 열매가 열려요. 열매 속에는 새 씨앗이 들어 있고, 다시 땅에 심으면 새로운 한살이가 시작돼요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '식물의 한살이', accent); soil(c);
          LN(c, 480, 432, 480, 250, '#22c55e', 10);
          var f = pop(clamp01(u * 1.6));
          c.save(); c.translate(480, 240); c.scale(f, f); CI(c, 0, 0, 54, '#ef4444'); CI(c, -18, -18, 14, 'rgba(255,255,255,.45)'); LN(c, 0, -52, 6, -68, '#16a34a', 6); c.restore();
          c.save(); c.translate(480 + 58, 300); c.rotate(0.5); c.beginPath(); c.ellipse(0, 0, 46, 20, 0, 0, Math.PI * 2); c.fillStyle = '#4ade80'; c.fill(); c.restore();
          if (u > 0.35) { for (var i = 0; i < 3; i++) { var cyc = clamp01((u - 0.35 - i * 0.08) * 2); E(c, '🌰', 430 + i * 50, 300 + cyc * 110, 30); } }
          var r = 64;
          c.save(); c.translate(830, 130); c.rotate(-0.2);
          ['🌰', '🌱', '🌸', '🍎'].forEach(function (e, i) { var a = i * Math.PI / 2 - Math.PI / 2; E(c, e, Math.cos(a) * r, Math.sin(a) * r, 32); });
          c.restore();
          capBar(c, '④ 열매 속 씨앗으로 다시 시작!');
        } },
        outroScene(['씨앗 → 싹 → 꽃 → 열매', '열매 속 씨앗으로 한살이가 이어져요', '식물은 햇빛·물·공기가 필요해요'], { say: '씨앗이 싹을 틔우고, 꽃을 피우고, 열매를 맺어요. 열매 속 씨앗에서 다시 새로운 한살이가 시작돼요!' })
      ]
    };
  }

  /* ⑥ 배추흰나비의 한살이 (과학·생물) */
  function videoButterfly() {
    var c1 = '#fffdf0', c2 = '#f0fdf4', accent = '#eab308';
    function leaf(c, x, y, s) {
      c.save(); c.translate(x, y); c.scale(s, s);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(90, -70, 200, -40, 250, 20); c.bezierCurveTo(180, 80, 70, 80, 0, 0); c.closePath();
      c.fillStyle = '#4ade80'; c.fill(); c.strokeStyle = '#16a34a'; c.lineWidth = 4; c.stroke();
      LN(c, 10, 6, 220, 14, '#16a34a', 3); c.restore();
    }
    return {
      id: 'sv_butterfly', title: '배추흰나비의 한살이 — 알·애벌레·번데기·나비', topic: 'sci_bio', grades: ['elem46'],
      desc: '배추흰나비가 알 → 애벌레 → 번데기 → 나비로 변하는 과정을 따라가요.', emoji: '🦋', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('🦋', '배추흰나비의 한살이', '알 · 애벌레 · 번데기 · 나비', { c1: c1, c2: c2, accent: accent, say: '작은 알 하나가 어떻게 예쁜 나비가 될까요? 배추흰나비의 한살이를 함께 보아요.' }),
        { dur: 7.4, title: '① 알', say: '나비는 잎 뒤에 작은 알을 낳아요. 알은 며칠 뒤 부화해서 애벌레가 돼요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '배추흰나비의 한살이', accent); leaf(c, 140, 300, 1.9);
          for (var i = 0; i < 5; i++) CI(c, 330 + i * 46, 300 + Math.sin(t * 2 + i) * 3 - i * 6, 11, '#fef08a', '#ca8a04', 2);
          var w = pop(clamp01(u * 2));
          if (w > 0.2) { c.save(); c.globalAlpha = (w - 0.2) * 1.2; E(c, '🐛', 360, 270, 30 + w * 14); c.restore(); }
          capBar(c, '① 잎 뒤에 알을 낳아요');
        } },
        { dur: 9, title: '② 애벌레', say: '깨어난 애벌레는 배추 잎을 열심히 먹으며 몸집을 크게 키워요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '배추흰나비의 한살이', accent); leaf(c, 120, 340, 2);
          var cx = 250 + clamp01(u) * 420, y = 380 + Math.sin(t * 8) * 5;
          for (var i = 0; i < 7; i++) CI(c, cx - i * 28, y + Math.sin(t * 8 - i * 0.7) * 6, 19 - (i === 6 ? 3 : 0), '#86efac', '#16a34a', 3);
          CI(c, cx + 12, y - 8, 3, '#1f2937'); E(c, '🍃', cx + 48, y + 4, 34);
          T(c, '뿌직 뿌직!', cx, y - 56, 24, '#15803d', 900);
          /* 성장 자 눈금 */
          RR(c, 90, 120, 320, 14, 7, '#e2e8f5'); RR(c, 90, 120, 320 * clamp01(u), 14, 7, accent);
          T(c, '몸집이 점점 커져요', 250, 100, 20, '#71600a', 800);
          capBar(c, '② 애벌레는 잎을 먹고 계속 자라요');
        } },
        { dur: 8.2, title: '③ 번데기', say: '애벌레가 충분히 자라면 몸을 단단한 번데기로 바꿔요. 번데기 안에서 나비의 몸이 만들어져요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '배추흰나비의 한살이', accent);
          LN(c, 480, 0, 480, 180, '#92400e', 8); LN(c, 480, 150, 520, 200, '#92400e', 5);
          c.save(); c.translate(480, 270 + Math.sin(t * 2) * 4); c.rotate(Math.sin(t * 3) * 0.04 + 0.1);
          RR(c, -36, -84, 72, 168, 36, '#d9f99d', '#4d7c0f', 4);
          CI(c, 0, -120, 22, '#bef264', '#4d7c0f', 4);
          c.restore();
          if (u > 0.55) { c.save(); c.globalAlpha = (u - 0.55) * 2; CI(c, 480, 280, 70, 'rgba(250,204,21,.28)'); c.restore(); }
          capBar(c, '③ 번데기 안에서 나비로 변신 중!');
        } },
        { dur: 8.8, title: '④ 나비', say: '번데기를 뚫고 나비가 나와요. 날개를 펼치고 꽃을 찾아 날아가요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '배추흰나비의 한살이', accent);
          var fly = pop(clamp01(u * 1.4));
          var bx = 340 + clamp01(u) * 300, by = 320 - Math.sin(t * 1.6) * 22 + (1 - fly) * 30;
          if (u < 0.35) { E(c, '🌸', 180, 400, 56); E(c, '🌼', 800, 420, 52); }
          var flap = Math.abs(Math.sin(t * 7)) * 0.8 + 0.2;
          c.save(); c.translate(bx, by);
          c.save(); c.scale(flap, 1);
          c.beginPath(); c.ellipse(-52, -22, 54, 38, -0.4, 0, Math.PI * 2); c.fillStyle = '#f1f5f9'; c.fill(); c.strokeStyle = '#94a3b8'; c.lineWidth = 3; c.stroke();
          c.beginPath(); c.ellipse(-44, 30, 40, 30, 0.3, 0, Math.PI * 2); c.fillStyle = '#fef9c3'; c.fill(); c.stroke();
          c.restore();
          c.save(); c.scale(flap, 1);
          c.beginPath(); c.ellipse(52, -22, 54, 38, 0.4, 0, Math.PI * 2); c.fillStyle = '#f1f5f9'; c.fill(); c.strokeStyle = '#94a3b8'; c.lineWidth = 3; c.stroke();
          c.beginPath(); c.ellipse(44, 30, 40, 30, -0.3, 0, Math.PI * 2); c.fillStyle = '#fef9c3'; c.fill(); c.stroke();
          c.restore();
          RR(c, -8, -42, 16, 86, 8, '#334155');
          CI(c, 0, -58, 4, '#f97316'); CI(c, 8, -58, 4, '#f97316');
          c.restore();
          capBar(c, '④ 날개를 활짝 펴고 날아가요 🦋');
        } },
        outroScene(['알 → 애벌레 → 번데기 → 나비', '번데기 안에서 몸이 완전히 바뀌어요', '이런 과정을 탈바꿈이라고 해요'], { say: '알, 애벌레, 번데기, 나비. 번데기 안에서 몸이 완전히 바뀌는 것을 탈바꿈이라고 해요. 정말 신기하죠?' })
      ]
    };
  }

  /* ⑦ 태양계 8개 행성 (과학·우주) */
  function videoSolar() {
    var c1 = '#0f172a', c2 = '#1e1b4b', accent = '#fbbf24';
    var inner = [
      { n: '수성', e: '🪨', col: '#cbd5e1', r: 100, p: 0.0 }, { n: '금성', e: '🌕', col: '#fcd34d', r: 135, p: 0.35 },
      { n: '지구', e: '🌍', col: '#38bdf8', r: 172, p: 0.7 }, { n: '화성', e: '🔴', col: '#f87171', r: 208, p: 0.15 }
    ];
    var outer = [
      { n: '목성', e: '🟠', col: '#fdba74', r: 104, p: 0.1 }, { n: '토성', e: '🪐', col: '#fde68a', r: 142, p: 0.55 },
      { n: '천왕성', e: '🔵', col: '#67e8f9', r: 178, p: 0.85 }, { n: '해왕성', e: '🔷', col: '#818cf8', r: 212, p: 0.3 }
    ];
    function starfield(c, t) {
      for (var i = 0; i < 60; i++) {
        var x = (i * 137) % W, y = 60 + (i * 89) % (H - 80);
        c.save(); c.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + i); CI(c, x, y, (i % 3) ? 1.4 : 2.4, '#e0e7ff'); c.restore();
      }
    }
    function orbitScene(list, title, sayTxt, tagTxt) {
      return { dur: 9.4, title: title, say: sayTxt, draw: function (c, u, t) {
        BG(c, c1, c2); starfield(c, t); topBarDark(c, '태양계 8개 행성');
        var sx = 352, sy = 300;
        var glow = 58 + Math.sin(t * 2) * 5;
        CI(c, sx, sy, glow + 18, 'rgba(251,191,36,.25)'); CI(c, sx, sy, glow, '#fbbf24');
        T(c, '태양', sx, sy, 26, '#78350f', 900);
        list.forEach(function (p, i) {
          var a = p.p * Math.PI * 2 + t * 0.25 * (1 / (1 + i * 0.15));
          var px = sx + Math.cos(a) * p.r, py = sy + Math.sin(a) * p.r * 0.52;
          c.save(); c.globalAlpha = 0.55; c.beginPath(); c.ellipse(sx, sy, p.r, p.r * 0.52, 0, 0, Math.PI * 2); c.strokeStyle = 'rgba(148,163,184,.4)'; c.lineWidth = 1.5; c.setLineDash([6, 6]); c.stroke(); c.restore();
          CI(c, px, py, 19, p.col); CI(c, px - 5, py - 6, 6, 'rgba(255,255,255,.55)');
          T(c, p.n, px, py - 32, 17, '#e2e8f0', 900);
        });
        RR(c, 560, 90, 350, 70, 18, 'rgba(15,23,42,.6)', 'rgba(148,163,184,.35)', 1.5);
        T(c, tagTxt, 735, 114, 19, accent, 900); T(c, title, 735, 140, 18, '#e2e8f0', 800);
      } };
    }
    function topBarDark(c, label) {
      RR(c, 0, 0, W, 46, 0, 'rgba(15,23,42,.55)');
      CI(c, 30, 23, 7, accent); T(c, label, 46, 24, 18, '#e2e8f0', 800, 'left');
      T(c, '공부 아지트', W - 24, 24, 14, '#94a3b8', 700, 'right');
    }
    return {
      id: 'sv_solar', title: '태양계 8개 행성 여행', topic: 'sci_space', grades: ['elem46'],
      desc: '태양을 중심으로 수성·금성·지구·화성, 그리고 목성·토성·천왕성·해왕성이 도는 모습을 보며 순서를 익혀요.', emoji: '🪐', c1: '#141b3a', c2: '#1e1b4b', dark: true, lang: 'ko-KR',
      scenes: [
        titleScene('🪐', '태양계 8개 행성 여행', '수 · 금 · 지 · 화 · 목 · 토 · 천 · 해', { c1: '#141b3a', c2: '#1e1b4b', accent: accent, dark: true, say: '태양계에는 여덟 개의 행성이 태양 주위를 돌고 있어요. 함께 여행해 볼까요?' }),
        { dur: 8, title: '태양', say: '태양계의 중심에는 아주 뜨겁고 큰 태양이 있어요. 모든 행성은 태양의 둘레를 돌아요.', draw: function (c, u, t) {
          BG(c, c1, c2); for (var i = 0; i < 60; i++) { var x = (i * 137) % W, y = 60 + (i * 89) % (H - 80); CI(c, x, y, (i % 3) ? 1.4 : 2.4, '#e0e7ff'); } topBarDark(c, '태양계 8개 행성');
          var g = 150 + Math.sin(t * 3) * 8;
          CI(c, W / 2, 280, g + 44, 'rgba(251,191,36,.18)'); CI(c, W / 2, 280, g + 20, 'rgba(251,191,36,.3)'); CI(c, W / 2, 280, g, '#fbbf24');
          T(c, '태양', W / 2, 280, 52, '#78350f', 900);
          for (var k = 0; k < 12; k++) { var a = k * Math.PI / 6 + t * 0.4; LN(c, W / 2 + Math.cos(a) * (g + 26), 280 + Math.sin(a) * (g + 26), W / 2 + Math.cos(a) * (g + 58), 280 + Math.sin(a) * (g + 58), '#fbbf24', 5); }
          T(c, '태양계의 중심 — 모든 행성이 태양 둘레를 돌아요', W / 2, 494, 22, '#fde68a', 800);
        } },
        orbitScene(inner, '안쪽 행성 4개', '태양과 가까운 안쪽 행성은 수성, 금성, 지구, 화성 순서예요. 단단한 땅이 있어요.', '안쪽 행성 · 지구형'),
        orbitScene(outer, '바깥 행성 4개', '태양과 먼 바깥 행성은 목성, 토성, 천왕성, 해왕성 순서예요. 크기가 아주 커요.', '바깥 행성 · 목성형'),
        { dur: 9, title: '행성 순서', say: '수성, 금성, 지구, 화성, 목성, 토성, 천왕성, 해왕성. 태양에서 가까운 순서대로 기억해요!', draw: function (c, u, t) {
          BG(c, c1, c2); for (var i = 0; i < 60; i++) { var x = (i * 137) % W, y = 60 + (i * 89) % (H - 80); CI(c, x, y, 1.4, '#e0e7ff'); } topBarDark(c, '태양계 8개 행성');
          T(c, '태양에서 가까운 순서', W / 2, 92, 26, accent, 900);
          var names = ['수성', '금성', '지구', '화성', '목성', '토성', '천왕성', '해왕성'];
          var cols = ['#cbd5e1', '#fcd34d', '#38bdf8', '#f87171', '#fdba74', '#fde68a', '#67e8f9', '#818cf8'];
          names.forEach(function (n, i) {
            var a = pop(clamp01((u - i * 0.08) * 5));
            if (a <= 0) return;
            var px = 84 + i * 113, py = 250;
            c.save(); c.globalAlpha = a; c.translate(0, (1 - a) * 16);
            var rr = i === 4 ? 42 : (i === 5 ? 40 : (i === 7 ? 34 : 26));
            CI(c, px, py, rr, cols[i]);
            if (i === 5) { c.save(); c.translate(px, py); c.rotate(-0.35); c.beginPath(); c.ellipse(0, 0, 58, 12, 0, 0, Math.PI * 2); c.strokeStyle = '#fef3c7'; c.lineWidth = 5; c.stroke(); c.restore(); }
            T(c, n, px, py + 76, 20, '#e2e8f0', 900);
            c.restore();
          });
          T(c, '수 · 금 · 지 · 화 · 목 · 토 · 천 · 해', W / 2, 420, 32, '#fde68a', 900);
          T(c, '이 순서를 외워 두면 태양계 박사!', W / 2, 476, 22, '#c7d2fe', 800);
        } },
        { dur: 6.2, title: '정리', say: '태양계의 여덟 행성은 수성, 금성, 지구, 화성, 목성, 토성, 천왕성, 해왕성이에요. 정말 잘 따라왔어요!', draw: function (c, u) {
          BG(c, c1, c2); topBarDark(c, '태양계 8개 행성');
          T(c, '🎉 오늘 배운 것 정리', W / 2, 100, 34, '#fde68a', 900);
          ['태양은 태양계의 중심!', '행성은 태양 둘레를 돌아요', '수·금·지·화·목·토·천·해'].forEach(function (s, i) {
            var a = pop(clamp01((u - i * 0.15) * 3)); if (a <= 0) return;
            c.save(); c.globalAlpha = a; RR(c, 100, 170 + i * 84, 760, 62, 18, 'rgba(30,41,90,.75)', 'rgba(148,163,184,.35)', 1.5);
            T(c, s, W / 2, 202 + i * 84, 26, '#e2e8f0', 800); c.restore();
          });
        } }
      ]
    };
  }

  /* ⑧ 달의 모양 변화 (과학·우주) */
  function videoMoon() {
    var c1 = '#101935', c2 = '#1e1b4b', accent = '#c4b5fd';
    function topDark(c, label) {
      RR(c, 0, 0, W, 46, 0, 'rgba(15,23,42,.55)');
      CI(c, 30, 23, 7, accent); T(c, label, 46, 24, 18, '#e2e8f0', 800, 'left');
      T(c, '공부 아지트', W - 24, 24, 14, '#94a3b8', 700, 'right');
    }
    function moonPhase(c, x, y, r, p) {
      p = ((p % 1) + 1) % 1;
      CI(c, x, y, r, '#273449');
      var mirror = p > 0.5 ? -1 : 1, q = p > 0.5 ? 1 - p : p;
      c.save(); c.translate(x, y); c.scale(mirror, 1);
      c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
      var k = Math.cos(q * Math.PI * 2), rx = Math.max(0.01, r * Math.abs(k));
      if (k >= 0) c.ellipse(0, 0, rx, r, 0, Math.PI / 2, -Math.PI / 2, true);
      else c.ellipse(0, 0, rx, r, 0, Math.PI / 2, Math.PI * 1.5, false);
      c.closePath(); c.fillStyle = '#f8fafc'; c.fill();
      c.restore();
      CI(c, x, y, r, null, '#94a3b8', 1.5);
    }
    var phases = ['삭', '초승달', '상현달', '보름달', '하현달', '그믐달'];
    return {
      id: 'sv_moon', title: '달의 모양은 왜 바뀔까?', topic: 'sci_space', grades: ['elem46'],
      desc: '달이 지구 둘레를 돌면서 햇빛을 받는 면 중 우리가 보는 부분이 달라져요. 삭·초승달·상현달·보름달을 그려요.', emoji: '🌕', c1: '#141b3a', c2: '#1e1b4b', lang: 'ko-KR',
      scenes: [
        { dur: 6, title: '달의 모양 변화', say: '달의 모양은 왜 매일 바뀌는 걸까요? 달의 모양이 변하는 까닭을 함께 살펴봐요.', draw: function (c, u, t) {
          BG(c, c1, c2); topDark(c, '달의 모양은 왜 바뀔까?');
          CI(c, 90, 90, 130, 'rgba(255,255,255,.06)'); CI(c, 870, 470, 170, 'rgba(196,181,253,.08)');
          E(c, '🌕', W / 2, 170, 110, Math.sin(t * 2) * 0.08);
          T(c, '달의 모양은 왜 바뀔까?', W / 2, 318, 52, '#f5f3ff', 900);
          T(c, '지구 둘레를 도는 달의 여행', W / 2, 390, 24, '#c7d2fe', 800);
        } },
        { dur: 8.2, title: '달은 빛을 내지 않아요', say: '달은 스스로 빛을 내지 않아요. 태양 빛을 받아 반사하는 부분만 우리에게 보여요.', draw: function (c, u, t) {
          BG(c, c1, c2); topDark(c, '달의 모양은 왜 바뀔까?');
          E(c, '☀️', 110, 270, 96);
          for (var i = 0; i < 4; i++) AR(c, 190, 240 + i * 20, 400, 240 + i * 20, '#fbbf24', 3);
          CI(c, 520, 280, 64, '#3b82f6'); CI(c, 500, 260, 24, '#4ade80'); T(c, '지구', 520, 360, 20, '#bfdbfe', 800);
          CI(c, 760, 280, 46, '#334155'); c.save(); c.beginPath(); c.arc(760, 280, 46, 0, Math.PI * 2); c.clip(); c.fillStyle = '#f8fafc'; c.fillRect(714, 234, 46, 92); c.restore();
          CI(c, 760, 280, 46, null, '#94a3b8', 2);
          T(c, '달이 스스로 빛을 내지 않아요', W / 2, 470, 24, '#fde68a', 900);
          T(c, '☀️ 태양 빛을 반사!', W / 2, 508, 20, '#c7d2fe', 800);
        } },
        { dur: 8.8, title: '달의 공전', say: '달은 지구 둘레를 한 달에 한 바퀴 돌아요. 달의 반은 늘 햇빛을 받고, 반대쪽은 어두워요.', draw: function (c, u, t) {
          BG(c, c1, c2); topDark(c, '달의 모양은 왜 바뀔까?');
          var cx = 480, cy = 300, R = 170;
          E(c, '☀️', 70, cy, 76);
          c.save(); c.beginPath(); c.ellipse(cx, cy, R, R, 0, 0, Math.PI * 2); c.strokeStyle = 'rgba(148,163,184,.45)'; c.lineWidth = 2; c.setLineDash([7, 7]); c.stroke(); c.restore();
          CI(c, cx, cy, 54, '#3b82f6'); CI(c, cx - 18, cy - 16, 20, '#4ade80'); T(c, '지구', cx, cy + 6, 20, '#fff', 900);
          var a = -Math.PI / 2 + t * 0.5;
          var mx = cx + Math.cos(a) * R, my = cy + Math.sin(a) * R;
          var litLeft = Math.cos(a) < 0; /* 태양이 왼쪽 → 왼쪽 반이 밝음 */
          CI(c, mx, my, 30, '#334155');
          c.save(); c.beginPath(); c.arc(mx, my, 30, 0, Math.PI * 2); c.clip();
          c.fillStyle = '#f8fafc'; c.fillRect(litLeft ? mx - 30 : mx, my - 30, 30, 60); c.restore();
          CI(c, mx, my, 30, null, '#cbd5e1', 2);
          T(c, '달', mx, my - 44, 18, '#e2e8f0', 800);
          T(c, '달은 한 달에 한 바퀴 지구 둘레를 돌아요', W / 2, 500, 21, '#fde68a', 900);
        } },
        { dur: 10.4, title: '보이는 모양이 달라져요', say: '달의 위치가 바뀌면서 우리가 보는 밝은 부분의 모양도 삭, 초승달, 상현달, 보름달, 하현달, 그믐달 순서로 바뀌어요.', draw: function (c, u, t) {
          BG(c, c1, c2); topDark(c, '달의 모양은 왜 바뀔까?');
          T(c, '지구에서 보는 달의 모양', W / 2, 92, 26, accent, 900);
          var vals = [0, 0.12, 0.25, 0.5, 0.75, 0.9];
          vals.forEach(function (p, i) {
            var a = pop(clamp01((u - i * 0.1) * 5)); if (a <= 0) return;
            var px = 100 + i * 152, py = 268;
            c.save(); c.globalAlpha = a; c.translate(0, (1 - a) * 14);
            moonPhase(c, px, py, 52, p);
            T(c, phases[i], px, py + 84, 22, '#f1f5f9', 900);
            c.restore();
          });
          /* 전체 흐름 화살표 */
          AR(c, 60, 388, 900, 388, 'rgba(148,163,184,.6)', 3);
          T(c, '삭 → 초승달 → 상현달 → 보름달 → 하현달 → 그믐달 → 다시 삭', W / 2, 420, 19, '#c7d2fe', 800);
          T(c, '보름달이 되기까지 약 15일!', W / 2, 466, 22, '#fde68a', 900);
        } },
        { dur: 6.6, title: '정리', say: '달은 스스로 빛을 내지 않고, 지구 둘레를 약 한 달에 한 번 돌면서 모양이 바뀌어 보여요. 정말 잘했어요!', draw: function (c, u) {
          BG(c, c1, c2); topDark(c, '달의 모양은 왜 바뀔까?');
          T(c, '🎉 오늘 배운 것 정리', W / 2, 96, 34, '#fde68a', 900);
          ['달은 태양 빛을 반사해요', '달은 약 한 달(29.5일)에 한 바퀴 공전', '그래서 삭→보름달→삭으로 모양이 바뀌어요'].forEach(function (s, i) {
            var a = pop(clamp01((u - i * 0.15) * 3)); if (a <= 0) return;
            c.save(); c.globalAlpha = a; RR(c, 90, 166 + i * 84, 780, 62, 18, 'rgba(30,41,90,.75)', 'rgba(148,163,184,.35)', 1.5);
            T(c, s, W / 2, 198 + i * 84, 24, '#e2e8f0', 800); c.restore();
          });
        } }
      ]
    };
  }

  /* ⑨ 한국사 5천 년 (역사·한국사) */
  var VIDEO_HISTORY_KR = timelineVideo({
    id: 'sv_history_kr', title: '한국사 5천 년 한눈에', sub: '고조선에서 대한민국까지', emoji: '🏯',
    topic: 'his_kr', grades: ['elem46', 'mid13'],
    desc: '고조선 → 삼국 → 남북국 → 고려 → 조선 → 대한민국까지, 한국사 큰 흐름을 연표로 따라가요.',
    c1: '#fff7e8', c2: '#eef4ff', accent: '#b45309',
    sayIntro: '우리 역사 오천 년을 한눈에 따라가 볼까요? 고조선부터 대한민국까지 큰 흐름을 연표로 정리해요.',
    sayOutro: '고조선, 삼국 시대, 통일신라와 발해, 고려, 조선, 그리고 대한민국. 큰 흐름이 잡히나요?'
  }, [
    { year: '기원전 2333년', short: '고조선', name: '고조선', emoji: '🐻', desc: '단군이 세운 우리나라 최초의 나라\n8개 조항의 법률로 백성을 다스렸어요' },
    { year: '기원 전후~7세기', short: '삼국', name: '삼국 시대', emoji: '⚔️', desc: '고구려 · 백제 · 신라가 겨루며 성장\n고구려 광개토대왕은 영토를 넓혔어요' },
    { year: '676년 · 698년', short: '남북국', name: '통일신라와 발해', emoji: '🏛️', desc: '신라가 삼국을 통일하고, 대조영이 발해를 세웠어요\n불국사 · 석굴암 같은 문화유산이 남았어요' },
    { year: '918년', short: '고려', name: '고려', emoji: '🏺', desc: '왕건이 세운 나라 · 거란과 몽골의 침입을 이겨 냈어요\n세계 최고의 금속 활자, 고려청자, 팔만대장경' },
    { year: '1392년', short: '조선', name: '조선', emoji: '👑', desc: '이성계가 세운 나라 · 500년 이상 이어졌어요\n세종대왕의 훈민정음, 거북선과 이순신 장군' },
    { year: '1897년 · 1948년', short: '대한민국', name: '대한제국과 대한민국', emoji: '🇰🇷', desc: '일제에 맞서 독립을 외치고, 1948년 대한민국 정부가 섰어요\n지금 우리가 사는 나라' }
  ], 6.6);

  /* ⑩ 세계사: 4대 문명에서 로마까지 (역사·세계사) */
  var VIDEO_HISTORY_WORLD = timelineVideo({
    id: 'sv_history_world', title: '세계사 한 바퀴 — 4대 문명에서 로마까지', sub: '문명이 태어나고 제국이 세워진 이야기', emoji: '🏛️',
    topic: 'his_world', grades: ['elem46', 'mid13'],
    desc: '나일강·티그리스강의 4대 문명에서 그리스, 알렉산드로스 제국, 로마 제국의 흥망까지 따라가요.',
    c1: '#eef5ff', c2: '#fff4e6', accent: '#1d4ed8',
    sayIntro: '세계의 큰 역사를 한 바퀴 돌아볼까요? 네 개의 큰 문명에서 로마 제국까지 함께 가요.',
    sayOutro: '4대 문명, 고대 그리스, 알렉산드로스 제국, 로마 제국. 세계사의 큰 물줄기가 보이나요?'
  }, [
    { year: '기원전 3500년경', short: '4대 문명', name: '4대 문명의 탄생', emoji: '🏜️', desc: '이집트 · 메소포타미아 · 인도 · 중국\n큰 강가에서 문자와 도시가 태어났어요' },
    { year: '기원전 8~5세기', short: '그리스', name: '고대 그리스', emoji: '🏛️', desc: '아테네의 민주정치, 철학과 올림픽\n파르테논 신전 같은 아름다운 건축' },
    { year: '기원전 4세기', short: '알렉산드로스', name: '알렉산드로스 제국', emoji: '⚔️', desc: '동서양을 잇는 대제국을 세웠어요\n그리스 문화가 널리 퍼졌어요' },
    { year: '기원전 509년', short: '로마', name: '로마 공화정과 제국', emoji: '🏟️', desc: '지중해를 하나로 묶은 대제국\n콜로세움, 도로, 법률이 남았어요' },
    { year: '476년', short: '로마 멸망', name: '로마의 분열과 멸망', emoji: '🛡️', desc: '동·서로 나뉜 뒤 서로마가 멸망했어요\n그 뒤 중세 유럽이 시작됐어요' }
  ], 7);

  /* ⑪ 세종대왕과 훈민정음 (역사·인물·사건) */
  var VIDEO_KING_SEJONG = timelineVideo({
    id: 'sv_sejong', title: '세종대왕과 훈민정음', sub: '백성을 위해 만든 우리 글자', emoji: '👑',
    topic: 'his_fig', grades: ['elem46', 'mid13'],
    desc: '세종대왕이 훈민정음을 만들고 반포한 이야기와, 그때 만든 과학 발명품을 따라가요.',
    c1: '#fff7e0', c2: '#f2f7ff', accent: '#a16207',
    sayIntro: '세종대왕은 왜 훈민정음을 만들었을까요? 세종대왕의 이야기를 시간 순서대로 따라가요.',
    sayOutro: '세종대왕이 만든 훈민정음이 오늘날 우리가 쓰는 한글이었어요. 글자를 만든 마음, 정말 멋지죠?'
  }, [
    { year: '1418년', short: '즉위', name: '왕이 된 세종', emoji: '👑', desc: '조선의 네 번째 왕이 되었어요\n겨레와 공부를 좋아하는 왕자였어요' },
    { year: '1420년', short: '집현전', name: '집현전과 과학 발명', emoji: '🔭', desc: '학자들과 함께 공부하고 측우기 · 해시계 · 물시계를 만들었어요' },
    { year: '1443년', short: '훈민정음', name: '훈민정음 창제', emoji: '📜', desc: '누구나 쉽게 배울 수 있는 새 글자를 만들었어요\n자음 14자와 모음 10자' },
    { year: '1446년', short: '반포', name: '훈민정음 반포', emoji: '📖', desc: '온 백성에게 널리 알렸어요\n「백성을 가르치는 바른 소리」라는 뜻이에요' },
    { year: '오늘날', short: '한글', name: '오늘날의 한글', emoji: '🇰🇷', desc: '우리 국어를 적는 우리 글자\n배우기 쉬워 세상에 자랑할 만한 문화유산' }
  ], 7);

  /* ⑫ 요일 챈트 (영어·챈트) */
  var VIDEO_DAYS_CHANT = chantVideo({
    id: 'sv_chant_days', title: 'Days of the Week Chant — 요일 챈트', sub: '일요일부터 토요일까지 따라 불러요', emoji: '🎵',
    topic: 'eng_chant', grades: ['elem13', 'elem46'],
    desc: 'Sunday부터 Saturday까지, 일주일 요일을 리듬에 맞춰 반복하며 익혀요.',
    c1: '#eef4ff', c2: '#f6efff', accent: '#7c5cff',
    sayIntro: 'Let us sing the days of the week together! 요일 챈트를 함께 불러 봐요.',
    sayOutro: 'Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday! 잘 불렀어요!',
    outro: ['Sunday · Monday · Tuesday', 'Wednesday · Thursday · Friday', 'Saturday — 일주일 완성!']
  }, [
    { en: 'Sunday', ko: '일요일', emoji: '☀️', extra: 'Sun + day', say: 'Sunday. 일요일. Sunday, it is Sunday!' },
    { en: 'Monday', ko: '월요일', emoji: '🌙', extra: 'Moon + day', say: 'Monday. 월요일. Monday, it is Monday!' },
    { en: 'Tuesday', ko: '화요일', emoji: '🎒', extra: 'Tues + day', say: 'Tuesday. 화요일. Tuesday, it is Tuesday!' },
    { en: 'Wednesday', ko: '수요일', emoji: '📚', extra: 'Wednes + day', say: 'Wednesday. 수요일. Wednesday, it is Wednesday!' },
    { en: 'Thursday', ko: '목요일', emoji: '⚡', extra: 'Thurs + day', say: 'Thursday. 목요일. Thursday, it is Thursday!' },
    { en: 'Friday', ko: '금요일', emoji: '🎉', extra: 'Fri + day', say: 'Friday. 금요일. Friday, it is Friday!' },
    { en: 'Saturday', ko: '토요일', emoji: '🎮', extra: 'Sat + day', say: 'Saturday. 토요일. Saturday, it is Saturday!' }
  ]);

  /* ⑬ 인사 챈트 (영어·챈트) */
  var VIDEO_GREET_CHANT = chantVideo({
    id: 'sv_chant_greet', title: 'Hello! Greetings Chant — 인사 챈트', sub: '만났을 때 · 헤어질 때 인사 표현', emoji: '👋',
    topic: 'eng_chant', grades: ['elem13', 'elem46'],
    desc: 'Hello, Good morning, How are you?, Thank you, Goodbye — 하루 인사 표현을 챈트로 익혀요.',
    c1: '#fff7e6', c2: '#eefaff', accent: '#e07b00',
    sayIntro: 'Hello! Let us chant our greetings together. 인사 챈트를 함께 불러 봐요.',
    sayOutro: 'Hello! Good morning! How are you? I am fine, thank you! Goodbye! 잘했어요!',
    outro: ['Hello! 👋 안녕', 'How are you? 😊 잘 지내?', 'Thank you! · Goodbye! 🙌']
  }, [
    { en: 'Hello!', ko: '안녕!', emoji: '👋', extra: '만났을 때', say: 'Hello! 안녕! Hello, hello!' },
    { en: 'Good morning!', ko: '좋은 아침!', emoji: '☀️', extra: '아침 인사', say: 'Good morning! 좋은 아침!' },
    { en: 'Good afternoon!', ko: '좋은 오후!', emoji: '🌤️', extra: '오후 인사', say: 'Good afternoon! 좋은 오후!' },
    { en: 'How are you?', ko: '어떻게 지내?', emoji: '😊', extra: '기분 묻기', say: 'How are you? 어떻게 지내?' },
    { en: "I'm fine, thank you!", ko: '잘 지내요, 고마워!', emoji: '🙌', extra: '대답하기', say: "I'm fine, thank you! 잘 지내요, 고마워!" },
    { en: 'Goodbye!', ko: '안녕히 가세요!', emoji: '👋', extra: '헤어질 때', say: 'Goodbye! 안녕히 가세요!' }
  ]);

  /* ⑭ be동사 am·is·are (영어·그래머) */
  function videoBeVerb() {
    var c1 = '#eef4ff', c2 = '#f3f0ff', accent = '#4f46e5';
    function block(c, text, x, y, bg, fg, w, size) {
      w = w || (String(text).length * (size || 30) * 0.66 + 44); size = size || 30;
      RR(c, x, y - 34, w, 68, 16, bg || '#ffffff', '#cbd5e1', 2);
      T(c, text, x + w / 2, y + 1, size, fg || '#1e2a4a', 900);
      return x + w;
    }
    function sentence(c, parts, y, a, hi) {
      var widths = [], total = 0, i, sz = 30;
      c.save(); c.font = '900 ' + sz + 'px ' + FONT;
      parts.forEach(function (p) { var w = c.measureText(p).width + 44; widths.push(w); total += w + 12; });
      c.restore();
      var x = W / 2 - (total - 12) / 2;
      parts.forEach(function (p, k) {
        if (a > k) {
          var isHi = (k === hi);
          RR(c, x, y - 34, widths[k], 68, 16, isHi ? accent : '#ffffff', isHi ? accent : '#cbd5e1', 2);
          T(c, p, x + widths[k] / 2, y + 1, sz, isHi ? '#fff' : '#1e2a4a', 900);
        }
        x += widths[k] + 12;
      });
    }
    return {
      id: 'sv_grammar_be', title: 'be동사 am · is · are 완전 정복', topic: 'eng_gram', grades: ['elem46', 'mid13'],
      desc: '주어에 따라 am, is, are를 고르는 규칙과 줄임말(I\'m, he\'s)을 문장으로 배워요.', emoji: '📝', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('📝', 'be동사 am · is · are', '주어에 따라 골라 쓰는 be동사', { c1: c1, c2: c2, accent: accent, say: '영어 문장에서 아주 자주 쓰는 be동사, am, is, are를 함께 정복해 봐요.' }),
        { dur: 8.4, title: 'I am', say: '나는 학생이에요! I am a student. 나(I)에는 am을 써요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, 'be동사 am · is · are', accent);
          T(c, '주어가 I 일 때 → am', W / 2, 130, 28, accent, 900);
          sentence(c, ['I', 'am', 'a student'], 250, u * 4, 1);
          var a = pop(clamp01((u - 0.35) * 3)); if (a > 0) { c.save(); c.globalAlpha = a; T(c, '나는 학생이에요.', W / 2, 340, 30, '#334155', 800); E(c, '🙋', 800, 250, 66, Math.sin(t * 2) * 0.06); c.restore(); }
          capBar(c, 'I am = 나는 ~이에요 (I\'m)');
        } },
        { dur: 9.2, title: 'You are · He is · She is', say: '너는 내 친구야! You are my friend. 그는 선생님이야! He is my teacher. 그녀는 의사야! She is a doctor.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, 'be동사 am · is · are', accent);
          sentence(c, ['You', 'are', 'my friend'], 160, clamp01((u - 0.02) * 6), 1);
          sentence(c, ['He', 'is', 'my teacher'], 280, clamp01((u - 0.28) * 6), 1);
          sentence(c, ['She', 'is', 'a doctor'], 400, clamp01((u - 0.52) *6), 1);
          T(c, 'You → are   ·   He / She → is', W / 2, 492, 24, accent, 900);
        } },
        { dur: 8.4, title: 'We are · They are', say: '우리는 친구들이야! We are friends. 그들은 축구선수들이야! They are soccer players. 여럿에는 are를 써요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, 'be동사 am · is · are', accent);
          sentence(c, ['We', 'are', 'friends'], 185, clamp01((u - 0.02) * 6), 1);
          sentence(c, ['They', 'are', 'soccer players'], 330, clamp01((u - 0.35) * 6), 1);
          T(c, '여럿(We · They) → are', W / 2, 480, 26, accent, 900);
        } },
        { dur: 8.4, title: '줄임말', say: '빠르게 말할 때는 줄여서 말해요. I am은 I\'m, he is는 he\'s, she is는 she\'s, they are는 they\'re예요.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, 'be동사 am · is · are', accent);
          var rows = [['I am', "I'm"], ['He is', "He's"], ['She is', "She's"], ['They are', "They're"]];
          rows.forEach(function (r, i) {
            var a = pop(clamp01((u - i * 0.14) * 4)); if (a <= 0) return;
            var y = 150 + i * 82; c.save(); c.globalAlpha = a;
            RR(c, 200, y - 28, 220, 56, 14, '#ffffff', '#cbd5e1', 2); T(c, r[0], 310, y, 30, '#1e2a4a', 900);
            AR(c, 440, y, 530, y, accent, 4);
            RR(c, 550, y - 28, 240, 56, 14, accent); T(c, r[1], 670, y, 30, '#fff', 900);
            c.restore();
          });
          capBar(c, "I'm · he's · she's · they're — 아주 자주 써요!");
        } },
        { dur: 8.4, title: '확인 문제', say: '확인해 봐요! She blank my teacher. 알맞은 be동사는 무엇일까요? 정답은 is예요. She is my teacher.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, 'be동사 am · is · are', accent);
          T(c, '빈칸에 알맞은 be동사는?', W / 2, 122, 28, '#334155', 900);
          sentence(c, ['She', '___', 'my teacher'], 230, 3, 1);
          var opts = ['am', 'is', 'are'];
          var reveal = u > 0.58;
          opts.forEach(function (o, i) {
            var x = 290 + i * 190, y = 380;
            var ok = o === 'is';
            RR(c, x - 70, y - 36, 140, 72, 18, reveal && ok ? '#16a34a' : '#ffffff', reveal && ok ? '#16a34a' : '#cbd5e1', 2);
            T(c, o, x, y + 1, 32, reveal && ok ? '#fff' : '#1e2a4a', 900);
            if (reveal && ok) T(c, '✓', x + 46, y - 20, 24, '#fff', 900);
          });
          if (reveal) T(c, '정답은 is! She is my teacher.', W / 2, 466, 25, '#16a34a', 900);
        } }
      ]
    };
  }

  /* ⑮ 전치사 in·on·under (영어·그래머) */
  function videoPrepositions() {
    var c1 = '#eefaf5', c2 = '#fff7ef', accent = '#0d9488';
    function box(c, x, y, s, col) {
      RR(c, x, y, 220, 150, 16, col || '#fcd9a8', '#b45309', 4);
      LN(c, x, y + 12, x + 220, y + 12, '#b45309', 3);
      LN(c, x + 110, y, x + 110, y + 150, '#d6a26a', 2, [6, 6]);
    }
    function sceneDraw(where) {
      return function (c, u, t) {
        BG(c, c1, c2); topBar(c, '전치사 in · on · under', accent);
        var bx = 360, by = 230;
        var catX = 470, catY = where === 'in' ? 300 : (where === 'on' ? 170 : 420);
        if (where === 'in') { /* 상자 앞면을 살짝 투명하게 보여 주기 */
          box(c, bx, by, null, 'rgba(253,217,168,.65)');
        } else box(c, bx, by);
        var a = pop(clamp01((u - 0.1) * 4));
        c.save(); c.globalAlpha = a;
        E(c, '🐱', catX, catY + Math.sin(t * 3) * 4, 74);
        c.restore();
        var word = where, ko = where === 'in' ? '안에' : (where === 'on' ? '위에' : '아래에');
        tag(c, word + ' — ' + ko, 780, 150, accent, '#fff', 26);
        var sent = where === 'in' ? 'The cat is in the box.' : (where === 'on' ? 'The cat is on the box.' : 'The cat is under the box.');
        var kor = where === 'in' ? '고양이는 상자 안에 있어요.' : (where === 'on' ? '고양이는 상자 위에 있어요.' : '고양이는 상자 아래에 있어요.');
        T(c, sent, W / 2, 470, 30, '#1e2a4a', 900);
        T(c, kor, W / 2, 508, 21, '#5b6b8c', 800);
      };
    }
    return {
      id: 'sv_grammar_prep', title: '전치사 in · on · under — 위치 말하기', topic: 'eng_gram', grades: ['elem46'],
      desc: 'in(안에) · on(위에) · under(아래에)를 고양이 그림과 문장으로 익혀요.', emoji: '🐱', c1: c1, c2: c2, lang: 'ko-KR',
      scenes: [
        titleScene('🐱', '전치사 in · on · under', '위치를 말하는 세 가지 전치사', { c1: c1, c2: c2, accent: accent, say: '고양이가 상자 안에, 위에, 아래에 있어요. 위치를 말하는 in, on, under를 배워 봐요.' }),
        { dur: 8, title: 'in — 안에', say: 'in은 안에라는 뜻이에요. The cat is in the box. 고양이는 상자 안에 있어요.', draw: sceneDraw('in') },
        { dur: 8, title: 'on — 위에', say: 'on은 위에라는 뜻이에요. The cat is on the box. 고양이는 상자 위에 있어요.', draw: sceneDraw('on') },
        { dur: 8, title: 'under — 아래에', say: 'under는 아래에라는 뜻이에요. The cat is under the box. 고양이는 상자 아래에 있어요.', draw: sceneDraw('under') },
        { dur: 9, title: '한 번에 정리', say: 'in은 안에, on은 위에, under는 아래에. 세 문장을 함께 읽어 봐요. The cat is in the box. The cat is on the box. The cat is under the box.', draw: function (c, u, t) {
          BG(c, c1, c2); topBar(c, '전치사 in · on · under', accent);
          [{ w: 'in', k: '안에', e: '📦', y: 170, cat: '상자 안' }, { w: 'on', k: '위에', e: '⬆️', y: 270, cat: '상자 위' }, { w: 'under', k: '아래에', e: '⬇️', y: 370, cat: '상자 아래' }].forEach(function (r, i) {
            var a = pop(clamp01((u - i * 0.14) * 4)); if (a <= 0) return;
            c.save(); c.globalAlpha = a;
            RR(c, 140, r.y - 36, 680, 72, 18, 'rgba(255,255,255,.95)', '#cde7e0', 2);
            TT(c, r.w, 210, r.y, 32, '#fff', accent); T(c, r.k, 400, r.y + 1, 28, '#1e2a4a', 900);
            T(c, 'The cat is ' + r.w + ' the box.', 640, r.y + 1, 23, '#334155', 800);
            c.restore();
          });
          function TT(c2, s, x, y, size, fg, bg) { RR(c2, x - 46, y - 26, 92, 52, 14, bg); T(c2, s, x, y + 1, size, fg, 900); }
          capBar(c, 'in 안에 · on 위에 · under 아래에');
        } },
        outroScene(['in — 상자 안에 📦', 'on — 상자 위에 ⬆️', 'under — 상자 아래에 ⬇️'], { say: 'in은 안에, on은 위에, under는 아래에! 이제 위치를 영어로 말할 수 있어요. 정말 잘했어요!' })
      ]
    };
  }

  var SELF = [
    videoWaterState(), videoSolution(), videoWaterCycle(), videoSeasons(), videoPlantCycle(), videoButterfly(),
    videoSolar(), videoMoon(), VIDEO_HISTORY_KR, VIDEO_HISTORY_WORLD, VIDEO_KING_SEJONG,
    VIDEO_DAYS_CHANT, VIDEO_GREET_CHANT, videoBeVerb(), videoPrepositions()
  ];



  /* ═══════════════════════════════════════════════════════════════════════
     주제별 지연 로드(lazy-load) · 대주제/소주제 2단 주제 필터
     · 첫 진입: 자체 제작 15편 + 주제 카드만 표시(임베드 JSON 요청 0)
     · 대주제(과학·역사·영어) 선택 → 소주제 줄 표시 + 그 대주제의 주제 JSON만 병렬로 불러오기
     · 소주제 선택 → 해당 주제 JSON만 불러오기(이미 불러온 주제는 메모리 캐시로 즉시 표시)
     · 검색·전체 보기 → 9개 주제 JSON을 진행률 표시와 함께 병렬로 불러오기
     ═══════════════════════════════════════════════════════════════════════ */
  var SUBJECT_META = {
    sci: { label: '🔬 과학', short: '과학' },
    his: { label: '🏛️ 역사', short: '역사' },
    eng: { label: '🔤 영어', short: '영어' }
  };
  var SUBJECT_ORDER = ['sci', 'his', 'eng'];
  var SUBJECT_TOPICS = {
    sci: ['sci_exp', 'sci_nat', 'sci_bio', 'sci_space'],
    his: ['his_kr', 'his_world', 'his_fig'],
    eng: ['eng_chant', 'eng_gram']
  };
  var VIDEOS_BASE = './assets/videos/';

  /* ── 자막 토글 분류 ────────────────────────────────────────────
     · 영어 주제(영어·챈트 / 영어·그래머) 임베드 중 풀영어 음성 채널 = 자막 토글(기본 자막 끔)
       EBS ENGLISH 안에서도 EBSe 초등 영어(원어민 교사 진행 · 제목에 'EBSe 초등')는 풀영어로 포함하고,
       올리버쌤·지나킴·왕초보 영어·EBS 초등문법(초목달)처럼 한국어 설명이 주인 영상은 제외(토글 없음 · 자막 끔 유지)
     · 과학·역사 주제의 영어 음성 영상(cc: true) = 기존 한글 자막 기본 켜짐 유지 + 같은 토글로 끔·영어 전환
     · 한국어 음성 영상 = 토글 없음 (cc_load_policy=0) */
  var FULL_EN_CHANNELS = {
    'English Singsing': 1, 'Super Simple Songs': 1, 'Super Simple Songs - Kids Songs': 1, 'Alphablocks': 1,
    'British Council': 1, 'Numberblocks': 1, 'Peppa Pig - Official Channel': 1,
    'Scratch Garden': 1, 'BBC Learning English': 1, 'Maple Leaf Learning': 1,
    'Learn English With TV Series': 1, 'English with Lucy': 1
  };
  function isFullEnglishVideo(v) {
    if (!v) return false;
    var t = TOPICS[v.topic];
    if (!t || t.sub !== 'eng') return false;
    var ch = String(v.ch || '').trim();
    if (FULL_EN_CHANNELS[ch]) return true;
    if (ch === 'EBS ENGLISH' && /EBSe\s*초등/.test(String(v.title || ''))) return true;
    return false;
  }
  /* 'en' = 영어 주제 풀영어(기본 자막 끔) · 'ko' = 과학·역사 영어 음성(기본 한글 자막) · null = 자막 토글 없음 */
  function ccToggleKind(v) {
    if (!v || v.kind !== 'embed') return null;
    if (isFullEnglishVideo(v)) return 'en';
    /* 2026-12-23: 자체 영어·한글 선택 자막(cues_en·cues_ko)이 있는 cc 영상은 끔/영어/한글 토글을 연다.
       예전 단일 언어 cues 영상은 끌 유튜브 자막이 없으므로 토글 숨김(회귀 방지).
       2026-12-25: 한국어 설명 영상(EBS 올리버쌤·지나킴·왕초보 영어·액티비티 영어 등)에도 실제 자동 자막으로 만든
       한 문장씩 싱크 자막(cues_en·cues_ko)이 있으면 끔/영어/한글 토글을 열고 한글 자막을 기본으로 보여 준다. */
    var cg = cueLangsOf(v);
    if (cg && cg.en && cg.ko) return 'ko';
    if (v.cc) {
      if (cg && !(cg.en && cg.ko)) return null;
      return 'ko';
    }
    return null;
  }
  function ccModeLabel(mode) {
    return mode === 'en' ? '💬 영어 자막' : (mode === 'ko' ? '💬 한글 자막' : '💬 자막 끔');
  }
  function ccButtonHtml(v) {
    var kind = ccToggleKind(v);
    if (!kind) return '';
    var mode = kind === 'ko' ? 'ko' : 'off';
    return '<button class="vid-cbtn" id="svCc" type="button" aria-pressed="' + (mode === 'off' ? 'false' : 'true') +
      '" aria-label="자막 바꾸기" title="누르면 자막 끔 → 영어 자막 → 한글 자막">' + ccModeLabel(mode) + '</button>';
  }

  var EMBED_CACHE = {};     /* topic -> [video,...] 메모리 캐시 */
  var loadPromises = {};    /* topic -> Promise (진행 중 중복 요청 방지) */
  var loadErrors = {};      /* topic -> 오류 메시지 */
  var allLoaded = false;
  var loading = { active: false, done: 0, total: 0, failed: 0 };
  var loadGen = 0;

  var ALL = {};
  var selfByTopic = {}, selfBySub = {};
  SELF.forEach(function (v) {
    v.kind = 'self';
    v.dur = v.scenes.reduce(function (a, s) { return a + s.dur; }, 0);
    v.ch = '공부 아지트';
    ALL[v.id] = v;
    selfByTopic[v.topic] = (selfByTopic[v.topic] || 0) + 1;
    selfBySub[TOPICS[v.topic].sub] = (selfBySub[TOPICS[v.topic].sub] || 0) + 1;
  });

  function prepEmbed(v) {
    v.kind = 'embed';
    v.yt = 'https://www.youtube-nocookie.com/embed/' + v.ytid + '?controls=0&rel=0&modestbranding=1&disablekb=1&fs=0&playsinline=1&enablejsapi=1' +
      (v.cc ? '&cc_load_policy=1&cc_lang_pref=ko&hl=ko' : '&cc_load_policy=0');
    ALL[v.id] = v;
    return v;
  }

  function loadTopic(topic) {
    if (EMBED_CACHE[topic]) return Promise.resolve(EMBED_CACHE[topic]);
    if (loadPromises[topic]) return loadPromises[topic];
    delete loadErrors[topic];
    var p = fetch(VIDEOS_BASE + topic + '.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      var list = (j.videos || []).map(prepEmbed);
      EMBED_CACHE[topic] = list;
      return list;
    }).catch(function (err) {
      loadErrors[topic] = (err && err.message) || '불러오기 실패';
      delete loadPromises[topic];
      throw err;
    });
    loadPromises[topic] = p;
    return p;
  }

  function loadedEmbeds() {
    var out = [];
    TOPIC_ORDER.forEach(function (t) { if (EMBED_CACHE[t]) out = out.concat(EMBED_CACHE[t]); });
    return out;
  }
  function embedsForTopic(t) { return EMBED_CACHE[t] || []; }
  function embedsForSubject(sub) {
    var out = [];
    (SUBJECT_TOPICS[sub] || []).forEach(function (t) { out = out.concat(EMBED_CACHE[t] || []); });
    return out;
  }
  function subjectTotal(sub) {
    var n = selfBySub[sub] || 0;
    (SUBJECT_TOPICS[sub] || []).forEach(function (t) { n += (TOPIC_META[t] ? TOPIC_META[t].count : 0); });
    return n;
  }
  function topicTotal(t) {
    return (TOPIC_META[t] ? TOPIC_META[t].count : 0) + (selfByTopic[t] || 0);
  }

  function ensureStyle() {
    if (document.getElementById('svLazyCss')) return;
    var st = document.createElement('style');
    st.id = 'svLazyCss';
    st.textContent = [
      '.sv-chip-n{font-size:10.5px;font-weight:800;opacity:.62;margin-left:3px;font-variant-numeric:tabular-nums}',
      '.vid-chip[aria-pressed="true"] .sv-chip-n{opacity:.9}',
      '.sv-topic-groups{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:4px}',
      '.sv-topic-group{border:1px solid var(--line);border-radius:14px;background:#fff;padding:10px 10px 11px}',
      '.sv-topic-group h4{margin:2px 2px 8px;font-size:13.5px;font-weight:900;color:var(--ink)}',
      '.sv-topic-list{display:flex;flex-direction:column;gap:6px}',
      '.sv-topic-card{display:flex;align-items:center;gap:8px;width:100%;text-align:left;border:1px solid var(--line);border-radius:11px;background:#fbfcff;padding:8px 10px;cursor:pointer;font:inherit;color:inherit}',
      '.sv-topic-card:hover{border-color:#c3d0ff;background:var(--brand-l)}',
      '.sv-topic-card .ico{font-size:20px;line-height:1}',
      '.sv-topic-card .nm{display:block;font-size:12.8px;font-weight:800;color:var(--ink)}',
      '.sv-topic-card .sub{display:block;font-size:10.8px;color:var(--muted);font-weight:600;line-height:1.35}',
      '.sv-topic-card .cnt{margin-left:auto;font-size:11px;font-weight:800;color:#3b4fb8;white-space:nowrap}',
      '.sv-progress{display:flex;align-items:center;gap:9px;margin:8px 0 4px;padding:9px 12px;border:1px solid #dbe6ff;border-radius:12px;background:#f5f8ff;font-size:12.4px;font-weight:800;color:#1e3a8a}',
      '.sv-progress .bar{flex:1 1 120px;height:7px;border-radius:999px;background:#dbe6ff;overflow:hidden}',
      '.sv-progress .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#5b6ff0,#8f7bf5);border-radius:999px;transition:width .18s}',
      '.vid-pill.series{background:#fff4e0;color:#9a5a00}',
      '.sv-loadall-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0 2px}',
      '@media(max-width:640px){.sv-topic-groups{grid-template-columns:1fr;gap:8px}.sv-topic-card{padding:7px 9px}}'
    ].join('\n');
    document.head.appendChild(st);
  }

  /* ── 유틸 ─────────────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }
  function $(sel) { return document.querySelector(sel); }

  /* ── 상태 · 플레이어 ───────────────────────────────── */
  var state = { source: 'all', grade: 'all', subject: 'all', topic: 'all', q: '', open: null, loadAll: false };
  var activePlayer = null;
  var bodyRef = null;

  /* ── 오늘 동영상 시청 완료 기록 (공부 스케줄러의 🎬 동영상 3개 미션 연동) ──
     영상을 끝까지 보면 공부 아지트 기록(jaemin_study_completions_v1)에 kind:'video'로 남기고,
     오늘 서로 다른 영상 3편을 보면 스케줄러의 '동영상 3개' 미션이 자동 체크됩니다. */
  function reportVideoWatched(v) {
    try {
      if (!v || !v.id) return false;
      if (typeof recordStudyCompletion !== 'function') return false;
      var label = String(v.id) + '|' + String(v.title || '');
      var ok = recordStudyCompletion('동영상', 'video', label);
      if (ok && typeof toast === 'function') {
        var n = 0;
        try {
          var db = (typeof readStudyShare === 'function') ? readStudyShare() : (JSON.parse(localStorage.getItem('jaemin_study_completions_v1') || 'null') || { days:{} });
          var day = (typeof todayStr === 'function') ? todayStr() : new Date().toISOString().slice(0,10);
          var arr = (db.days && db.days[day]) || [];
          var seen = {}; arr.forEach(function (c) { if (c && c.kind === 'video') seen[String(c.label || c.id || '')] = true; });
          n = Object.keys(seen).length;
        } catch (e) {}
        toast(n >= 3 ? ('🎬 오늘 동영상 ' + n + '편 시청 완료! 스케줄러의 동영상 3개 미션이 체크돼요.') : ('🎬 동영상 1편을 끝까지 봤어요! 오늘 3편을 보면 동영상 미션이 체크돼요. (' + n + '/3)'), 'ok');
      }
      return ok;
    } catch (e) { return false; }
  }

  function stopPlayer() {
    if (activePlayer) {
      try { activePlayer.destroy(); } catch (e) {}
      activePlayer = null;
    }
    try { if (typeof window.safeSpeakStop === 'function') window.safeSpeakStop(); else if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    document.body.classList.remove('sv-fs-lock');
  }

  function speak(text, lang, rate) {
    if (!text) return;
    if (typeof window.safeSpeak === 'function') {
      try { window.safeSpeak(text, { lang: lang || 'ko-KR', rate: rate || 1, pitch: 1, report: false }); return; } catch (e) {}
    }
    try {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text); u.lang = lang || 'ko-KR'; u.rate = rate || 1;
        window.speechSynthesis.speak(u);
      }
    } catch (e) {}
  }
  function speakStop() {
    try { if (typeof window.safeSpeakStop === 'function') window.safeSpeakStop(); else if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  }

  /* ── 목록 필터 ───────────────────────────────────── */
  function matches(v) {
    if (state.source !== 'all' && v.kind !== state.source) return false;
    if (state.grade !== 'all' && v.grades.indexOf(state.grade) < 0) return false;
    if (state.topic !== 'all') {
      if (v.topic !== state.topic) return false;
    } else if (state.subject !== 'all') {
      if (TOPICS[v.topic].sub !== state.subject) return false;
    }
    if (state.q) {
      var hay = (v.title + ' ' + (v.ch || '') + ' ' + (v.desc || '') + ' ' + TOPICS[v.topic].label).toLowerCase();
      if (hay.indexOf(state.q.toLowerCase()) < 0) return false;
    }
    return true;
  }


  function cardHtml(v) {
    var t = TOPICS[v.topic];
    var grades = v.grades.map(function (g) { return '<span class="vid-pill g">' + esc(GRADE_LABEL[g] || g) + '</span>'; }).join('');
    var seriesPill = v.series ? '<span class="vid-pill series">📺 ' + esc(v.series) + (v.epLabel ? ' ' + esc(v.epLabel) : (v.ep ? ' ' + v.ep + '화' : '')) + '</span>' : '';
    var thumb;
    if (v.kind === 'self') {
      thumb = '<div class="vid-thumb" style="background:linear-gradient(135deg,' + v.c1 + ',' + v.c2 + ')">' +
        '<span class="big">' + v.emoji + '</span>' +
        '<span class="vid-badge self">' + fmtTime(v.dur) + '</span>' +
        '<span class="vid-playic">▶</span></div>';
    } else {
      thumb = '<div class="vid-thumb" style="background:linear-gradient(135deg,#28345c,#4a3b7a)">' +
        '<span class="big">' + t.icon + '</span>' +
        '<img loading="lazy" src="https://i.ytimg.com/vi/' + esc(v.ytid) + '/hqdefault.jpg" alt="" onerror="this.style.display=\'none\'">' +
        '<span class="vid-badge">유튜브</span>' +
        '<span class="vid-playic">▶</span></div>';
    }
    return '<button type="button" class="vid-card" data-vid-id="' + esc(v.id) + '">' + thumb +
      '<div class="vid-cbody"><div class="vid-ctitle">' + esc(v.title) + '</div>' +
      '<div class="vid-cmeta">' + esc(v.ch) + '</div>' +
      '<div class="vid-cpills"><span class="vid-pill">' + t.icon + ' ' + esc(t.short) + '</span>' + grades + seriesPill +
      (v.cc ? '<span class="vid-pill sub" style="background:#e8f1ff;color:#1d4ed8">🇰🇷 한국어 자막</span>' : '') + '</div>' +
      '</div></button>';
  }

  /* ── 정렬 규칙 ────────────────────────────────────────
     · 역사 주제(한국사·세계사·인물·사건): 시대순
         한국사 — 선사·고조선 → 삼국·가야 → 남북국·통일신라·발해 → 고려 → 조선 → 일제강점기·근대 → 현대·대한민국
         세계사 — 고대 문명·제국 → 그리스·로마 → 중세 → 근대 → 현대·근현대
       시대 키워드가 없으면 맨 뒤로 보내 가나다순·알파벳순으로 정렬.
     · 과학·영어 등 그 외 주제: 제목(시리즈는 시리즈명) 기준 한글 가나다순 → 영문 알파벳순 → 숫자 자연순.
     · 시리즈 묶음은 한 덩어리로 모으고, 안에서는 화수·번호 오름차순(1→2→3…).
  */
  var KR_ERA_WORDS = [
    ['고조선', '고조선', '단군', '선사 문화', '선사문화', '선사 시대', '선사시대', '구석기', '신석기', '청동기', '고인돌', '빗살무늬', '뗀석기', '간석기', '최초의 국가', '여러 나라의 성장', '부여', '옥저', '동예', '삼한', '8조법', '홍익인간', '마한', '진한', '변한', '영고', '무천', '계루부', '8개 조항'],
    ['삼국·가야', '삼국시대', '삼국 시대', '삼국의', '(삼국)', '삼국 건국', '고구려', '백제', '신라', '가야', '금관가야', '대가야', '광개토', '을지문덕', '살수', '안시성', '계백', '황산벌', '의자왕', '김유신', '삼국통일', '박혁거세', '석탈해', '선덕여왕', '첨성대', '이차돈', '불교 전래', '무령왕', '근초고왕', '미천왕', '소서노', '온달', '장수왕', '이사부', '내물', '지증왕', '석빙고', '법흥왕', '진흥왕', '화랑', '원효', '연개소문', '수나라', '당나라', '매소성', '기벌포', '안승', '검모잠', '부여태후', '명림답부', '을파소', '칠지도', '송산리', '웅진', '사비', '한성', '아차산', '한강 유역', '신라 왕', '건국신화', '알에서 태어난 왕들', '진덕여왕', '무열왕', '문무왕', '신문왕', '경덕왕', '혜공왕', '원성왕', '백제코드', '사리함', '불국사', '석굴암', '고대문화사', '고대 문화사'],
    ['남북국·통일신라·발해', '남북국', '통일신라', '발해', '대조영', '대무예', '대흠무', '대인수', '장보고', '청해진', '완도', '최치원', '마의태자', '견훤', '궁예', '후백제', '태봉', '후삼국'],
    ['고려', '고려', '왕건', '광종', '거란', '여진', '팔만대장경', '고려청자', '무신', '최씨 정권', '몽골', '삼별초', '공민왕', '신돈', '최영', '지눌', '의천', '별무반', '윤관', '서희', '강감찬', '귀주', '처인성', '김윤후', '문익점', '최무선', '정몽주', '이색', '묘청', '김부식', '삼국사기', '삼국유사', '일연', '만적', '망이', '망소이', '고려시대', '고려 문화', '고려문화', '태조 왕건', '고려 왕', '고려의'],
    ['조선', '조선', '세종', '훈민정음', '한글', '이순신', '임진왜란', '병자호란', '정묘호란', '정조', '영조', '사도세자', '성종', '세조', '단종', '연산군', '중종', '조광조', '명종', '인종', '문종', '예종', '효종', '현종', '숙종', '경종', '인조', '선조', '광해군', '태종', '태조', '이성계', '정도전', '왕조실록', '궁궐', '경복궁', '창덕궁', '창경궁', '덕수궁', '경희궁', '수라상', '수라간', '어좌', '궁녀', '양반', '붕당', '사림', '사화', '기묘사화', '을사사화', '실학', '정약용', '수원화성', '정약전', '박지원', '홍대용', '박제가', '김홍도', '신윤복', '김정호', '대동여지도', '장영실', '허준', '유성룡', '곽재우', '김시민', '율곡', '허난설헌', '황희', '신빈 김씨', '안평대군', '한명회', '경혜공주', '임꺽정', '박문수', '김만덕', '홍경래', '임상옥', '김정희', '전란 이후', '조선 전기', '조선 후기', '조선시대', '조선사', '조선 왕', '조선왕', '왕과사는남자', '장희빈', '인현왕후', '영의정', '암행어사', '세종대왕', '충무공', '남한산성', '고산자', '목민심서', '유배', '6조직계제', '의정부서사제', '정순왕후', '왕릉'],
    ['일제강점기·근대', '개항', '개항기', '개화', '강화도 조약', '강화도조약', '갑신정변', '갑오', '을미', '임오군란', '동학', '농민운동', '대한제국', '흥선대원군', '대원군', '고종', '순종', '국권 피탈', '을사조약', '을사늑약', '경술국치', '외교권', '아관파천', '독립협회', '만민공동회', '서재필', '독립신문', '1880년대', '1894', '1897', '임시정부', '1910년대', '1920년대', '1930년대', '일제', '일제강점기', '식민지', '식민 통치', '식민지배', '항일', '의열단', '한인애국단', '3.1운동', '3·1운동', '삼일운동', '만세운동', '유관순', '안중근', '윤봉길', '김구', '백범', '이회영', '홍범도', '봉오동', '청산리', '광복군', '독립운동', '국채보상운동', '헤이그', '특사', '주시경', '나운규', '안창호', '신민회', '애국계몽', '근대 문물', '동도서기', '하얼빈', '러일전쟁', '청일전쟁', '갑오개혁', '대한 독립 만세', '의사와 열사', '을사', '광무', '대한매일신보', '독립문', '독립관', '서대문형무소', '유관순 열사'],
    ['현대·대한민국', '광복 후', '광복절', '광복과', '8.15', '8·15', '815', '해방', '6.25', '6·25', '한국전쟁', '한국 전쟁', '분단', '대한민국 정부', '정부 수립', '이승만', '박정희', '전두환', '민주주의', '민주화', '5.18', '5·18', '광주', '택시운전사', '야간통행금지', '제4땅굴', '땅굴', '한국은행', '서울의 봄', '서울 점령', '흥남', '크리스마스의 기적', '연평해전', '남북', '통일 정책', '경제 발전', '새마을', '한강의 기적', '올림픽', '88서울', '노벨평화상', '김대중', '남북단일팀', '지바 세계탁구', '박종철', '고문치사', '6월 민주항쟁', '유신', '민주항쟁', '대통령', '북한', '남침', '정전', '휴전', '새마을운동', '수출', '중화학', '경제 개발', '5공화국', '6공화국', '노태우', '김영삼', '전쟁 범죄', '평화 유지', '민주주의의 발전']
  ];
  var WORLD_ERA_WORDS = [
    ['고대 문명·고대 제국', '4대 문명', '4대문명', '문명의 탄생', '이집트', '메소포타미아', '티그리스', '유프라테스', '나일', '피라미드', '파라오', '투탕카멘', '황금마스크', '황금 마스크', '미라', '인더스', '아리아', '카스트', '부처', '불교의 탄생', '불교', '굽타', '마우리아', '아소카', '쿠샨', '간다라', '진시황', '중국 최초의 통일', '중국 통일', '통일 이야기', '항우', '유방', '전한', '한 제국', '춘추전국', '위진남북조', '상나라', '주나라', '고대 동아시아', '고대 문명', '페르시아 제국', '사산 왕조', '고대 인도', '고대 이집트', '고대 중국', 'ancient civilizations', 'ancient egypt', 'ancient china', 'ancient india', 'pyramid', 'giza', 'egypt', 'terracotta', 'mesopotamia', 'indus', 'sumer', '중국 문명', '황하', '선사 문화', '선사문화'],
    ['고대 그리스·로마', '그리스', '아테네', '스파르타', '폴리스', '알렉산드로스', '헬레니즘', '로마', '카이사르', '옥타비아누스', '트로이', '오디세이', '오디세우스', '올림피아', '한니발', '포에니', '스파르타쿠스', '콜로세움', '판테온', '고대 로마', '로마 제국', '로마 공화정', 'athenian', 'alexander the great', 'roman', 'greek', 'greece', 'julius caesar', 'caesar', 'trojan'],
    ['중세', '중세', '십자군', '봉건', '장원', '비잔틴', '동로마', '콘스탄티노폴리스', '콘스탄티노플', '이슬람', '크리스트교', '크리스천', '기독교', '교황', '성직', '수도사', '아라비아', '칼리프', '셀주크', '튀르크', '카노사', '아비뇽', '잔 다르크', '백년 전쟁', '백년전쟁', '장미 전쟁', '장미전쟁', '튜더', '칭기즈 칸', '칭기즈칸', '몽골', '바이킹', '마르코 폴로', '예수', '부활', '유대', '유스티니아누스', '피사의 사탑', '피사', '교역', '송, 원', '송·원', '원나라', '수, 당', '수·당', '당나라', '고대 일본', '중세 서유럽', '유럽 사회의 위기', '크리스트교 문화', '이슬람 문화', '중세 유럽', '봉건 사회', '비잔티움', '이슬람교'],
    ['근대', '르네상스', '종교 개혁', '종교개혁', '루터', '신항로', '대항해', '콜럼버스', '이사벨', '엘리자베스', '청교도', '명예혁명', '영국혁명', '절대왕정', '표트르', '마리아 테레지아', '프리드리히', '계몽', '미국 독립', '미국 혁명', '미국혁명', '독립 전쟁', '남북 전쟁', '남북전쟁', '링컨', '프랑스 혁명', '프랑스혁명', '나폴레옹', '루이16세', '루이 16세', '비스마르크', '독일 통일', '산업 혁명', '산업혁명', '산업화', '제국주의', '아편 전쟁', '아편전쟁', '크림 전쟁', '크림전쟁', '라틴 아메리카', '라틴아메리카', '국민 국가', '국민국가', '무굴 제국', '무굴제국', '인도 무굴', '북인도', '타지마할', '오스만', '빈 체제', '자유주의', '민족주의', '이탈리아 통일', '러시아 개혁', '19세기', '프랑스 대혁명', '명나라', '청나라', '주원장', '명·청', '명,청', '증기기관', 'napoleon', 'french revolution', 'industrial revolution', 'renaissance', 'columbus', 'lincoln', 'mughal'],
    ['현대·근현대', '제1차 세계대전', '제1차 세계 대전', '1차 세계대전', '제2차 세계대전', '제2차 세계 대전', '2차 세계대전', '2차대전', '1차대전', '세계대전', '세계 대전', '러시아 혁명', '베르사유 체제', '베르사유 조약', '전체주의', '히틀러', '냉전', '제3세계', '세계화', '민주주의의 확산', '민주주의 발전', '인권 회복', '아시아와 아프리카의 민족 운동', '아프리카의 민족 운동', '민족 운동', '민족운동', '동남아시아의 민족운동', '국민 국가 건설 운동', '국민국가 건설', '근대화 운동', '제국주의 질서', '일제의 식민통치', '카미카제', '나토', '칼리닌그라드', '반차오댐', '댐 붕괴', '인권의 의미', '민주주의', '참정권', '파리 카타콤', 'catacombs', 'world war', 'cold war', 'hitler', 'nazi']
  ];
  function foldText(s) {
    s = String(s == null ? '' : s);
    try { if (s.normalize) s = s.normalize('NFC'); } catch (e) {}
    return s.toLowerCase();
  }
  function eraRankOfText(text, rules, isKr) {
    var low = foldText(text);
    if (isKr && low.indexOf('예비문화유산') >= 0) return 7;
    if (!isKr && low.indexOf('근대화') >= 0) return 4;   /* 이집트·오스만 등 '근대화 운동'은 근대 */
    for (var i = 0; i < rules.length; i++) {
      var ws = rules[i];
      for (var j = 0; j < ws.length; j++) if (low.indexOf(ws[j]) >= 0) return i + 1;
    }
    return 99;
  }
  function historyEra(v) {
    var txt = String(v.title || '') + ' ' + String(v.desc || '');
    if (v.topic === 'his_kr' || v.topic === 'his_fig') return { domain: 0, era: eraRankOfText(txt, KR_ERA_WORDS, true) };
    if (v.topic === 'his_world') return { domain: 1, era: eraRankOfText(txt, WORLD_ERA_WORDS, false) };
    return null;
  }
  function subjectRankOf(v) {
    var sub = TOPICS[v.topic] ? TOPICS[v.topic].sub : 'sci';
    return sub === 'sci' ? 0 : (sub === 'his' ? 1 : 2);
  }
  function alphaKeyOf(s) {
    s = String(s == null ? '' : s);
    try { if (s.normalize) s = s.normalize('NFC'); } catch (e) {}
    s = s.trim();
    var i = 0;
    while (i < s.length) {
      var c = s.charCodeAt(i);
      var hangul = (c >= 0xAC00 && c <= 0xD7A3) || (c >= 0x1100 && c <= 0x11FF) || (c >= 0x3130 && c <= 0x318F);
      var latin = (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
      var digit = c >= 48 && c <= 57;
      if (hangul || latin || digit) break;
      i++;
    }
    return s.slice(i).replace(/\s+/g, ' ');
  }
  function alphaRankOf(key) {
    if (!key) return 4;
    var c = key.charCodeAt(0);
    if ((c >= 0xAC00 && c <= 0xD7A3) || (c >= 0x1100 && c <= 0x11FF) || (c >= 0x3130 && c <= 0x318F)) return 0;
    if ((c >= 65 && c <= 90) || (c >= 97 && c <= 122)) return 1;
    if (c >= 48 && c <= 57) return 2;
    return 3;
  }
  var KO_COLLATOR = null;
  function koCollator() {
    if (KO_COLLATOR) return KO_COLLATOR;
    try { KO_COLLATOR = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' }); } catch (e) { KO_COLLATOR = null; }
    return KO_COLLATOR;
  }
  function cmpAlpha(a, b) {
    var ka = alphaKeyOf(a), kb = alphaKeyOf(b);
    var ra = alphaRankOf(ka), rb = alphaRankOf(kb);
    if (ra !== rb) return ra - rb;
    var col = koCollator();
    var c = col ? col.compare(ka, kb) : (ka < kb ? -1 : ka > kb ? 1 : 0);
    return c;
  }
  var JOSEON_KINGS = ['태조', '정종', '태종', '세종', '문종', '단종', '세조', '예종', '성종', '연산군', '중종', '인종', '명종', '선조', '광해군', '인조', '효종', '현종', '숙종', '경종', '영조', '정조', '순조', '헌종', '철종', '고종', '순종'];
  function kingOrderIn(text) {
    var t = foldText(text);
    if (t.indexOf('완결') >= 0) return 999;
    for (var i = 0; i < JOSEON_KINGS.length; i++) if (t.indexOf(foldText(JOSEON_KINGS[i])) >= 0) return i;
    return 999;
  }
  function lessonNumsOf(title) {
    var t = foldText(title).replace(/^2026\s*/, '');
    t = t.replace(/^\[?중2\s*역사\s*[①1]?\]?\s*\|?\s*/, '');
    var m = t.match(/\d+/g);
    if (!m || !m.length) return null;
    return m.slice(0, 6).map(function (x) { return Number(x); });
  }
  function cmpNumArr(a, b) {
    var n = Math.min(a.length, b.length);
    for (var i = 0; i < n; i++) if (a[i] !== b[i]) return a[i] - b[i];
    return a.length - b.length;
  }
  function seriesInnerCompare(seriesName, a, b, ia, ib) {
    var ea = (a.ep == null ? null : Number(a.ep)), eb = (b.ep == null ? null : Number(b.ep));
    var hasEa = ea != null && isFinite(ea), hasEb = eb != null && isFinite(eb);
    if (hasEa || hasEb) {
      if (hasEa && hasEb && ea !== eb) return ea - eb;
      if (hasEa !== hasEb) return hasEa ? -1 : 1;
    }
    var sname = foldText(seriesName || '');
    if (sname.indexOf('무빙툰') >= 0 || foldText(a.title).indexOf('무빙툰') >= 0 || foldText(b.title).indexOf('무빙툰') >= 0) {
      var ka = kingOrderIn(a.title), kb = kingOrderIn(b.title);
      if (ka !== kb) return ka - kb;
    }
    if (sname.indexOf('역사') >= 0) {
      var la = lessonNumsOf(a.title), lb = lessonNumsOf(b.title);
      if (la && lb) { var c = cmpNumArr(la, lb); if (c !== 0) return c; }
    }
    return ia - ib;
  }
  function sortVideoList(list) {
    var arr = (list || []).slice();
    var groups = [], gmap = {};
    arr.forEach(function (v, idx) {
      var g;
      if (v.series) {
        g = gmap[v.series];
        if (!g) { g = gmap[v.series] = { series: v.series, items: [], idx: idx }; groups.push(g); }
      } else {
        g = { series: null, items: [], idx: idx };
        groups.push(g);
      }
      g.items.push({ v: v, idx: idx });
    });
    groups.forEach(function (g) {
      var first = g.items[0].v;
      g.subj = subjectRankOf(first);
      g.key = g.series ? g.series : first.title;
      var hist = historyEra(first);
      if (hist) {
        g.domain = hist.domain;
        var minEra = 99;
        g.items.forEach(function (it) { var h = historyEra(it.v); if (h && h.domain === hist.domain && h.era < minEra) minEra = h.era; });
        g.era = minEra;
      } else { g.domain = 0; g.era = 0; }
      if (g.series && g.items.length > 1) {
        g.items.sort(function (a, b) { return seriesInnerCompare(g.series, a.v, b.v, a.idx, b.idx); });
      }
    });
    groups.sort(function (ga, gb) {
      if (ga.subj !== gb.subj) return ga.subj - gb.subj;
      if (ga.domain !== gb.domain) return ga.domain - gb.domain;
      if (ga.era !== gb.era) return ga.era - gb.era;
      var c = cmpAlpha(ga.key, gb.key);
      if (c !== 0) return c;
      return ga.idx - gb.idx;
    });
    var out = [];
    groups.forEach(function (g) { g.items.forEach(function (it) { out.push(it.v); }); });
    return out;
  }

  function progressHtml() {
    var pct = loading.total ? Math.round((loading.done / loading.total) * 100) : 0;
    var label = state.topic !== 'all' ? (TOPICS[state.topic].label + ' 영상 불러오는 중…')
      : state.subject !== 'all' ? (SUBJECT_META[state.subject].short + ' 주제 영상 불러오는 중…')
      : '전체 주제 영상 불러오는 중…';
    return '<div class="sv-progress" id="svProgress"><span>' + esc(label) + ' ' + loading.done + '/' + loading.total + '</span>' +
      '<div class="bar"><i style="width:' + pct + '%"></i></div></div>';
  }

  function topicCardHtml(t) {
    var tp = TOPICS[t], m = TOPIC_META[t] || {};
    var series = (m.series && m.series.length) ? ('📺 ' + m.series.slice(0, 2).join(' · ') + (m.series.length > 2 ? ' 외' : '')) : esc(tp.label);
    return '<button type="button" class="sv-topic-card" data-topic-open="' + t + '">' +
      '<span class="ico">' + tp.icon + '</span><span style="min-width:0"><span class="nm">' + esc(tp.label) + '</span>' +
      '<span class="sub">' + series + '</span></span>' +
      '<span class="cnt">' + topicTotal(t) + '편</span></button>';
  }

  function landingHtml() {
    var groups = SUBJECT_ORDER.map(function (sub) {
      return '<div class="sv-topic-group"><h4>' + SUBJECT_META[sub].label + ' <span class="tiny muted" style="font-weight:700">' + subjectTotal(sub) + '편</span></h4>' +
        '<div class="sv-topic-list">' + SUBJECT_TOPICS[sub].map(topicCardHtml).join('') + '</div></div>';
    }).join('');
    return '<div class="vid-sec-head"><h3>🌐 유튜브 영상</h3><span class="tiny muted">총 ' + EMBED_TOTAL + '편</span></div>' +
      '<div class="card pad" style="margin-bottom:8px">' +
        '<div class="sv-loadall-row"><button type="button" class="btn sm primary" id="svLoadAll">전체 영상 보기 (' + EMBED_TOTAL + '편)</button>' +
        '<span class="tiny muted">주제를 고르면 그 주제 영상이 열려요</span></div>' +
      '</div>' +
      '<div class="sv-topic-groups">' + groups + '</div>';
  }

  function afterChunk() {
    if (!bodyRef || state.open != null || !document.body.contains(bodyRef)) return;
    if (!(state.loadAll || state.subject !== 'all' || state.topic !== 'all')) return;
    /* 주제 파일이 도착할 때마다 결과 영역만 갱신한다 — 검색창에 입력 중이어도 입력창·IME 조합을 건드리지 않는다 */
    renderList(bodyRef, false, true, { resultsOnly: true });
  }

  function loadTopics(topics) {
    var gen = ++loadGen;
    var list = topics.slice();
    loading.active = true; loading.total = list.length;
    loading.done = list.filter(function (t) { return !!EMBED_CACHE[t]; }).length;
    loading.failed = 0;
    if (loading.done >= loading.total) { loading.active = false; return Promise.resolve(); }
    return Promise.all(list.map(function (t) {
      return loadTopic(t).then(function () {
        if (gen === loadGen) { loading.done++; afterChunk(); }
      }, function () {
        if (gen === loadGen) { loading.done++; loading.failed++; afterChunk(); }
      });
    })).then(function () {
      if (gen !== loadGen) return;
      loading.active = false;
      allLoaded = TOPIC_ORDER.every(function (t) { return !!EMBED_CACHE[t]; });
      afterChunk();
    });
  }

  var searchTimer = null;

  function bindFilterEvents(body) {
    Array.prototype.forEach.call(body.querySelectorAll('[data-fset]'), function (b) {
      b.addEventListener('click', function () {
        state[b.getAttribute('data-fset')] = b.getAttribute('data-fval');
        renderList(body, false);
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-fsub]'), function (b) {
      b.addEventListener('click', function () {
        var sub = b.getAttribute('data-fsub');
        state.subject = sub; state.topic = 'all';
        if (sub === 'all') state.loadAll = true; else state.loadAll = false;
        renderList(body, false);
      });
    });
    Array.prototype.forEach.call(body.querySelectorAll('[data-fsubtopic]'), function (b) {
      b.addEventListener('click', function () {
        state.topic = b.getAttribute('data-fsubtopic');
        renderList(body, false);
      });
    });
    var si = body.querySelector('#svSearch');
    if (si) {
      /* 검색어를 입력하는 동안에는 필터 카드(#svFilters)와 이 입력창을 다시 그리지 않고 결과(#svResults)만 바꾼다.
         입력창 DOM이 유지되어야 한글 IME 조합·포커스·모바일 키보드가 끊기지 않는다. */
      si.addEventListener('input', function () {
        state.q = this.value.trim();
        if (state.q && state.subject === 'all' && !state.loadAll) state.loadAll = true;
        if (searchTimer) clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          searchTimer = null;
          if (bodyRef !== body || !body.querySelector('#svResults')) return;
          renderList(body, false, true, { resultsOnly: true });
        }, 120);
      });
    }
  }

  function bindResultEvents(body) {
    var root = body.querySelector('#svResults') || body;
    Array.prototype.forEach.call(root.querySelectorAll('[data-topic-open]'), function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-topic-open');
        state.subject = TOPICS[t].sub; state.topic = t; state.loadAll = false;
        renderList(body, false);
      });
    });
    var la = root.querySelector('#svLoadAll');
    if (la) la.addEventListener('click', function () { state.subject = 'all'; state.topic = 'all'; state.loadAll = true; renderList(body, false); });
    var rt = root.querySelector('#svRetry');
    if (rt) rt.addEventListener('click', function () { delete loadErrors[state.topic]; delete loadPromises[state.topic]; renderList(body, false); });
    Array.prototype.forEach.call(root.querySelectorAll('[data-vid-id]'), function (b) {
      b.addEventListener('click', function () { openPlayer(body, b.getAttribute('data-vid-id')); });
    });
  }

  function renderList(body, refocus, keepScroll, opts) {
    opts = opts || {};
    var resultsHost = opts.resultsOnly ? body.querySelector('#svResults') : null;
    if (!resultsHost) {
      state.open = null;
      bodyRef = body;
      stopPlayer();
      ensureStyle();
    }
    var showSelf = true, showEmb = true;   /* '방식' 필터 제거 — 자체 제작 15편 + 공식 임베드를 항상 함께 표시 */
    var selfList = sortVideoList(SELF.filter(matches));

    var embMode = 'none', embList = [], topicErrs = [];
    if (showEmb) {
      if (state.topic !== 'all') {
        if (EMBED_CACHE[state.topic]) { embMode = 'list'; embList = embedsForTopic(state.topic); }
        else if (loadErrors[state.topic] && !loadPromises[state.topic]) { embMode = 'error'; topicErrs = [state.topic]; }
        else {
          embMode = 'loading';
          loading = { active: true, done: 0, total: 1, failed: 0 };
          loadTopic(state.topic).then(afterChunk, afterChunk);
        }
      } else if (state.subject !== 'all') {
        var need = SUBJECT_TOPICS[state.subject];
        var missing = need.filter(function (t) { return !EMBED_CACHE[t]; });
        if (missing.length) {
          embMode = 'loading';
          if (!loading.active) loadTopics(need);
        } else { embMode = 'list'; embList = embedsForSubject(state.subject); }
      } else if (state.loadAll) {
        if (!allLoaded) {
          embMode = 'loading';
          if (!loading.active) loadTopics(TOPIC_ORDER.slice());
        } else { embMode = 'list'; embList = loadedEmbeds(); }
      } else {
        embMode = 'landing';
      }
    }
    if (embMode === 'list') embList = sortVideoList(embList.filter(matches));

    var gradeChips = GRADE_FILTERS.map(function (g) {
      return '<button type="button" class="vid-chip" data-fset="grade" data-fval="' + g.id + '" aria-pressed="' + (state.grade === g.id) + '">' + esc(g.label) + '</button>';
    }).join('');
    /* 1줄 — 대주제 4개만 (전체 · 과학 · 역사 · 영어) */
    var subjectChips = '<button type="button" class="vid-chip" data-fsub="all" aria-pressed="' + (state.subject === 'all') + '">전체</button>' +
      SUBJECT_ORDER.map(function (sub) {
        return '<button type="button" class="vid-chip" data-fsub="' + sub + '" aria-pressed="' + (state.subject === sub) + '">' + SUBJECT_META[sub].label + '</button>';
      }).join('');
    /* 2줄 — 소주제 (대주제를 골랐을 때만 표시) */
    var subChipsRow = '';
    if (state.subject !== 'all') {
      var subChips = '<button type="button" class="vid-chip" data-fsubtopic="all" aria-pressed="' + (state.topic === 'all') + '">전체</button>' +
        SUBJECT_TOPICS[state.subject].map(function (k) {
          var t = TOPICS[k];
          return '<button type="button" class="vid-chip" data-fsubtopic="' + k + '" aria-pressed="' + (state.topic === k) + '">' + t.icon + ' ' + esc(t.short) +
            '<span class="sv-chip-n">' + topicTotal(k) + '</span></button>';
        }).join('');
      subChipsRow = '<div class="vid-frow sv-subrow"><span class="vid-flabel">소주제</span>' + subChips + '</div>';
    }

    var filterHtml = '<div class="card pad vid-filters no-print" id="svFilters">' +
        '<div class="vid-frow"><span class="vid-flabel">학년</span>' + gradeChips + '</div>' +
        '<div class="vid-frow"><span class="vid-flabel">주제</span>' + subjectChips + '</div>' +
        subChipsRow +
        '<div class="vid-frow"><span class="vid-flabel">찾기</span><input type="search" class="vid-search" id="svSearch" placeholder="예: 물의 순환, 세종대왕, 전치사, NASA" value="' + esc(state.q) + '"></div>' +
      '</div>';

    var results = '';
    if (showSelf) {
      results += '<div class="vid-sec-head"><h3>⭐ 학습 영상</h3><span class="tiny muted">' + selfList.length + '편</span></div>';
      results += selfList.length ? '<div class="vid-grid">' + selfList.map(cardHtml).join('') + '</div>' : '<div class="card empty">조건에 맞는 학습 영상이 없어요.</div>';
    }
    if (showEmb) {
      if (embMode === 'landing') {
        results += landingHtml();
      } else if (embMode === 'loading') {
        var headLabel = state.topic !== 'all' ? (TOPICS[state.topic].icon + ' ' + esc(TOPICS[state.topic].label))
          : state.subject !== 'all' ? (SUBJECT_META[state.subject].short + ' 전체') : '전체 주제';
        results += '<div class="vid-sec-head"><h3>🌐 유튜브 영상</h3><span class="tiny muted">' + headLabel + '</span></div>' + progressHtml() +
          '<div class="card empty">영상을 불러오는 중이에요…</div>';
      } else if (embMode === 'error') {
        results += '<div class="vid-sec-head"><h3>🌐 유튜브 영상</h3></div>' +
          '<div class="card empty">영상을 불러오지 못했어요. 인터넷 연결을 확인해 주세요. <div style="margin-top:8px"><button type="button" class="btn sm" id="svRetry">다시 시도</button></div></div>';
      } else {
        var listLabel = state.topic !== 'all' ? (TOPICS[state.topic].icon + ' ' + esc(TOPICS[state.topic].label))
          : state.subject !== 'all' ? (SUBJECT_META[state.subject].short + ' 전체') : '전체 주제';
        results += '<div class="vid-sec-head"><h3>🌐 유튜브 영상</h3><span class="tiny muted">' + listLabel + ' · ' + embList.length + '편</span></div>';
        results += embList.length ? '<div class="vid-grid">' + embList.map(cardHtml).join('') + '</div>' : '<div class="card empty">조건에 맞는 영상이 없어요. 검색어나 필터를 바꿔 보세요.</div>';
      }
    }
    if (!(showSelf && selfList.length) && embMode !== 'list' && embMode !== 'landing' && embMode !== 'loading') {
      if (!(showEmb && embList.length)) results += '<div class="card empty">조건에 맞는 영상이 없어요. 검색어나 필터를 바꿔 보세요.</div>';
    }

    /* 검색어 입력·지연 로드 갱신 때는 결과 영역만 다시 그린다 (입력창·필터 카드는 유지) */
    if (resultsHost) {
      resultsHost.innerHTML = results;
      bindResultEvents(body);
      return;
    }

    body.innerHTML = '<div class="section-head"><div class="grow"><h2>📺 동영상</h2></div></div>' + filterHtml +
      '<div id="svResults">' + results + '</div>';
    bindFilterEvents(body);
    bindResultEvents(body);
    if (refocus) { var s2 = body.querySelector('#svSearch'); if (s2) { try { s2.focus(); s2.setSelectionRange(s2.value.length, s2.value.length); } catch (e) {} } }
    if (!keepScroll) window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ── 플레이어 화면 열기 ───────────────────────────── */
  function openPlayer(body, id) {
    var v = ALL[id]; if (!v) return;
    state.open = id; bodyRef = body;
    stopPlayer();
    if (v.kind === 'self') renderSelfPlayer(body, v);
    else renderEmbedPlayer(body, v);
    var bk = body.querySelector('#svBack');
    if (bk) bk.addEventListener('click', function () { state.open = null; renderList(body, false); });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function relatedHtml(v) {
    var rel = [];
    var same = sortVideoList(SELF.concat(loadedEmbeds()).filter(function (x) { return x.id !== v.id && x.topic === v.topic; })).slice(0, 4);
    if (!same.length) return '';
    return '<div class="vid-sec-head" style="margin-top:18px"><h3>같은 주제 영상</h3></div><div class="vid-grid">' + same.map(cardHtml).join('') + '</div>';
  }
  function bindRelated(body) {
    Array.prototype.forEach.call(body.querySelectorAll('[data-vid-id]'), function (b) {
      b.addEventListener('click', function () { openPlayer(body, b.getAttribute('data-vid-id')); });
    });
  }
  /* 영상과 컨트롤바 사이의 '한글 자막 · 핵심 요약' 콤팩트 박스.
     · 요약·자막이 없으면 아예 그리지 않는다(0px) — 한글 음성 영상 등.
     · 2026-12-22 나라님 원칙: 유튜브 자체에서 한글 자막(CC)이 나오는 영상(cc: true · cues 없음)은
       자막박스를 기본으로 접어 둔다(sv-sub-collapsed — 머리줄의 '펼치기' 슬림 토글만 남김).
       영상 속 유튜브 한글 자막과 이중으로 겹쳐 보이지 않게 하기 위함.
     · 유튜브에 한글 자막 지원이 없어 자체 cues 를 넣은 영상만 기본 펼침(위 cuebar 경로).
     · 영어 주제 풀영어 영상(자막 토글 기본 '자막 끔')은 처음에 접힘(sv-sub-hidden) —
       토글로 자막을 켜고 유튜브 CC 트랙이 실제로 있을 때만 펼친다(빈 박스 노출 0). */
  /* 영상 데이터에 선택 필드 cues: [{t: 초, text: '...', ch?: '구간 제목'}] 가 있으면
     현재 재생 시간에 맞춰 현재 구간 해석(굵게) + 다음 구간 미리보기(작게·연하게)를 자동 갱신한다.
     · 2026-12-23: 같은 모양의 cues_en(영어) · cues_ko(한글)를 함께 넣으면 #svCc 토글로 언어를 바꿔 가며
       재생 시간에 맞춰 자동 전환한다(예전 단일 cues 는 cues_ko 로 취급).
     cues 가 없는 영상은 기존 4줄 고정 요약(subBarHtml 아래 기본 경로)을 100% 그대로 쓴다. */
  function normalizeCues(arr) {
    if (!arr || !arr.length) return null;
    var out = arr.filter(function (c) { return c && typeof c.t === 'number' && c.text; })
      .slice().sort(function (a, b) { return a.t - b.t; });
    return out.length ? out : null;
  }
  function cueLangsOf(v) {
    if (!v) return null;
    var en = normalizeCues(v.cues_en), ko = normalizeCues(v.cues_ko);
    if (!en && !ko) {
      var legacy = normalizeCues(v.cues);
      if (legacy) ko = legacy;
    }
    if (!en && !ko) return null;
    return { en: en, ko: ko };
  }
  function cueListOf(v) {
    var l = cueLangsOf(v);
    return l ? (l.ko || l.en) : null;
  }
  function hasBilingualCues(v) {
    var l = cueLangsOf(v);
    return !!(l && l.en && l.ko);
  }
  function subBarHtml(v) {
    if (!v) return '';
    var kind = ccToggleKind(v);
    var langs = cueLangsOf(v);
    if (langs) {
      var bilingual = !!(langs.en && langs.ko);
      var initialList = (kind === 'en' || !langs.ko) ? (langs.en || langs.ko) : (langs.ko || langs.en);
      var c0 = initialList[0];
      var hiddenAtStart = bilingual && kind === 'en';
      var title = bilingual
        ? (kind === 'ko' ? '🇰🇷 한글 해석 자막' : '🇬🇧 영어 자막')
        : (langs.en && !langs.ko ? '🇬🇧 영어 자막' : '🇰🇷 한글 해석 자막');
      return '<section class="sv-subbar sv-cuebar' + (hiddenAtStart ? ' sv-sub-hidden' : '') + '" id="svSubBar" aria-label="' + (bilingual ? '구간별 영어·한글 자막' : '구간별 해석 자막') + '">' +
        '<div class="sv-subbar-head"><span class="sv-subbar-title" id="svCueTitle">' + title + '</span>' +
          '<span class="sv-subbar-pill">⏱ 구간별 자동 전환</span>' +
          '<button type="button" class="sv-subbar-toggle" id="svSubToggle" aria-expanded="true" aria-controls="svSubList">접기</button></div>' +
        '<div class="sv-subbar-list sv-cue-list" id="svSubList">' +
          '<div class="sv-cue-ch" id="svCueCh">' + esc(c0.ch || '') + '</div>' +
          '<div class="sv-cue-now" id="svCueNow" aria-live="polite"><span class="sv-cue-t" id="svCueT">' + fmtTime(c0.t) + '</span>' +
            '<span class="sv-cue-txt" id="svCueTxt">' + esc(c0.text) + '</span></div>' +
          '<div class="sv-cue-next" id="svCueNext"></div>' +
          '<div class="sv-subbar-foot sv-cue-foot" title="' + esc(v.cueSrc || '') + '">' + esc(v.cueNote || '유튜브 공식 스크립트 타임스탬프 기준 · 구간별 핵심 해석(대사 전문 아님)') + '</div>' +
        '</div>' +
        '</section>';
    }
    var lines = (v.sum && v.sum.length) ? v.sum : ((v.desc && (v.cc || kind === 'en')) ? [v.desc] : []);
    if (!lines.length) return '';
    if (!v.cc && !(v.sum && v.sum.length) && kind !== 'en') return '';
    var subLabel = '한국어 자막';
    var hiddenAtStart = (kind === 'en');
    /* 유튜브 자체 한글 자막이 지원되는 cc:true 영상은 기본 접힘(슬림 토글) — 이중 자막 방지 */
    var collapsedAtStart = (kind === 'ko' && !!v.cc);
    var headTitle = collapsedAtStart ? '📝 핵심 요약' : '🇰🇷 한글 자막 · 핵심 요약';
    var headPill = collapsedAtStart ? '유튜브 한글 자막 제공' : ('🔤 ' + esc(subLabel));
    return '<section class="sv-subbar' + (hiddenAtStart ? ' sv-sub-hidden' : '') + (collapsedAtStart ? ' sv-sub-collapsed' : '') + '" id="svSubBar" aria-label="한글 자막 · 핵심 요약">' +
      '<div class="sv-subbar-head"><span class="sv-subbar-title">' + headTitle + '</span>' +
        '<span class="sv-subbar-pill">' + headPill + '</span>' +
        '<button type="button" class="sv-subbar-toggle" id="svSubToggle" aria-expanded="' + (collapsedAtStart ? 'false' : 'true') + '" aria-controls="svSubList">' + (collapsedAtStart ? '펼치기' : '접기') + '</button></div>' +
      '<ul class="sv-subbar-list" id="svSubList">' + lines.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>' +
      '<div class="sv-subbar-foot">영상을 보며 핵심 요약을 함께 읽어 보세요.</div>' +
      '</section>';
  }
  function bindSubBarToggle(body) {
    var tg = body.querySelector('#svSubToggle'), bar = body.querySelector('#svSubBar');
    if (!tg || !bar) return;
    tg.addEventListener('click', function () {
      var collapsed = bar.classList.toggle('sv-sub-collapsed');
      tg.textContent = collapsed ? '펼치기' : '접기';
      tg.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    });
  }
  function descHtml(v, extra) {
    var t = TOPICS[v.topic];
    var grades = v.grades.map(function (g) { return '<span class="vid-pill g">' + esc(GRADE_LABEL[g] || g) + '</span>'; }).join('');
    var subPill = hasBilingualCues(v)
      ? '<span class="vid-pill sub" style="background:#e8f1ff;color:#1d4ed8">🇬🇧 영어 · 🇰🇷 한글 자막</span>'
      : (v.cc ? '<span class="vid-pill sub" style="background:#e8f1ff;color:#1d4ed8">🇰🇷 한국어 자막</span>' : '');
    var serPill = v.series ? '<span class="vid-pill series">📺 ' + esc(v.series) + (v.epLabel ? ' ' + esc(v.epLabel) : (v.ep ? ' ' + v.ep + '화' : '')) + '</span>' : '';
    return '<div class="card pad vid-desc">' +
      '<div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px"><span class="vid-pill">' + t.icon + ' ' + esc(t.label) + '</span>' + grades + subPill + serPill +
      (v.kind === 'self' ? '<span class="pill teal">⏱ ' + fmtTime(v.dur) + '</span>' : '<span class="pill blue">' + esc(v.ch) + '</span>') + '</div>' +
      '<b style="font-size:15px">' + esc(v.title) + '</b>' +
      '<div class="small muted" style="margin-top:4px">' + esc(v.desc || '') + '</div>' + (extra || '') + '</div>';
  }
  function backRowHtml(v) {
    return '<div class="vid-backrow"><button type="button" class="btn sm" id="svBack">← 동영상 목록</button><div class="grow"></div>' +
      (v.kind === 'self' ? '<span class="pill teal">⏱ ' + fmtTime(v.dur) + '</span>' : '<span class="pill blue">' + esc(v.ch) + '</span>') + '</div>';
  }
  function controlBarHtml(extraBtnHtml) {
    return '<div class="vid-ctrls">' +
      '<button class="vid-cbtn primary" id="svPlay" type="button" aria-label="재생">▶ 재생</button>' +
      '<span class="vid-time" id="svTime">0:00 / 0:00</span>' +
      '<input class="vid-range" id="svRange" type="range" min="0" max="100" step="0.1" value="0" aria-label="재생 위치">' +
      '<button class="vid-cbtn" id="svSound" type="button" aria-pressed="true">🔊 해설 ON</button>' +
      (extraBtnHtml || '') +
      '<button class="vid-cbtn" id="svFs" type="button" aria-label="전체화면">⛶ 전체화면</button>' +
      '</div>';
  }
  function bindFullscreen(playerEl, btn) {
    function label() {
      var on = (document.fullscreenElement === playerEl) || playerEl.classList.contains('sv-fs-fallback');
      /* 실제 전체화면(:fullscreen)·가짜 전체화면 모두 같은 클래스(sv-fs-on)로 스타일을 입힌다 */
      try { playerEl.classList.toggle('sv-fs-on', on); } catch (e) {}
      btn.textContent = on ? '✕ 닫기' : '⛶ 전체화면';
      btn.setAttribute('aria-label', on ? '전체화면 닫기' : '전체화면');
    }
    function fallbackOn() {
      playerEl.classList.add('sv-fs-fallback'); document.body.classList.add('sv-fs-lock'); label();
    }
    function toggle() {
      if (document.fullscreenElement === playerEl) { try { document.exitFullscreen(); } catch (e) {} return; }
      if (playerEl.classList.contains('sv-fs-fallback')) { playerEl.classList.remove('sv-fs-fallback'); document.body.classList.remove('sv-fs-lock'); label(); return; }
      if (typeof playerEl.requestFullscreen === 'function') {
        try { var p = playerEl.requestFullscreen(); if (p && p.catch) p.catch(fallbackOn); } catch (e) { fallbackOn(); }
      } else fallbackOn();
    }
    btn.addEventListener('click', toggle);
    document.addEventListener('fullscreenchange', label);
    label();
    return { label: label, unbind: function () { document.removeEventListener('fullscreenchange', label); } };
  }

  /* ═══════════ 방식 ② 자체 제작 Canvas 플레이어 ═══════════ */
  function renderSelfPlayer(body, v) {
    var starts = [], acc = 0;
    v.scenes.forEach(function (s) { starts.push(acc); acc += s.dur; });
    var html = '<div class="vid-player-wrap">' + backRowHtml(v) +
      '<div class="vid-fs-scope" id="svFsScope">' +
        '<div class="vid-player" id="svPlayer" data-kind="self">' +
          '<div class="vid-stage" id="svStage">' +
            '<canvas id="svCanvas" width="' + W + '" height="' + H + '" aria-label="' + esc(v.title) + ' 애니메이션"></canvas>' +
            '<div class="vid-cover" id="svCover" role="button" tabindex="0" aria-label="재생 또는 일시정지"></div>' +
            '<div class="vid-bigplay" id="svBigPlay" aria-hidden="true">▶</div>' +
          '</div>' + subBarHtml(v) + controlBarHtml() +
        '</div>' +
      '</div>' + descHtml(v) +
      '<div id="svRelated">' + relatedHtml(v) + '</div></div>';
    body.innerHTML = html;
    bindRelated(body);
    bindSubBarToggle(body);

    var canvas = body.querySelector('#svCanvas'), ctx = canvas.getContext('2d');
    var playerEl = body.querySelector('#svPlayer'), stage = body.querySelector('#svStage');
    var btnPlay = body.querySelector('#svPlay'), btnSound = body.querySelector('#svSound'), btnFs = body.querySelector('#svFs');
    var range = body.querySelector('#svRange'), timeEl = body.querySelector('#svTime'), cover = body.querySelector('#svCover');
    var bigPlay = body.querySelector('#svBigPlay');
    var total = v.dur;
    var st = { t: 0, playing: false, sound: true, raf: null, last: 0, sceneIdx: -1, dragging: false, ended: false, played: 0 };
    var videoReported = false;
    var audioCtx = null, nextBeat = 0;

    range.max = String(total); range.step = '0.05'; range.value = '0';
    timeEl.textContent = '0:00 / ' + fmtTime(total);

    function sceneAt(t) {
      for (var i = v.scenes.length - 1; i >= 0; i--) if (t >= starts[i]) return i;
      return 0;
    }
    function draw() {
      var idx = sceneAt(st.t), s = v.scenes[idx], lt = st.t - starts[idx], u = clamp01(lt / s.dur);
      ctx.save(); ctx.clearRect(0, 0, W, H);
      try { s.draw(ctx, u, st.t, lt); } catch (e) {
        BG(ctx, '#eef4ff', '#f7efff'); T(ctx, v.title, W / 2, H / 2, 40, '#1e2a4a', 900);
      }
      ctx.restore();
      return idx;
    }
    function paintTime() {
      if (!st.dragging) range.value = String(st.t);
      timeEl.textContent = fmtTime(st.t) + ' / ' + fmtTime(total);
    }
    function paintButtons() {
      playerEl.classList.toggle('playing', st.playing);
      btnPlay.textContent = st.playing ? '⏸ 일시정지' : (st.ended ? '▶ 다시 재생' : '▶ 재생');
      btnPlay.setAttribute('aria-label', st.playing ? '일시정지' : '재생');
      bigPlay.textContent = st.ended ? '↻' : '▶';
      btnSound.textContent = st.sound ? '🔊 해설 ON' : '🔇 해설 OFF';
      btnSound.setAttribute('aria-pressed', st.sound ? 'true' : 'false');
    }
    function ensureAudio() {
      if (audioCtx || !v.chant) return;
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) { audioCtx = new AC(); nextBeat = 0; }
      } catch (e) { audioCtx = null; }
    }
    function beat() {
      if (!audioCtx || st.sound === false || !v.chant) return;
      if (st.t < nextBeat) return;
      nextBeat = st.t + 0.5;
      try {
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.value = 660;
        g.gain.setValueAtTime(0.05, audioCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.12);
        o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.13);
      } catch (e) {}
    }
    function narrate(idx) {
      if (!st.sound) return;
      var s = v.scenes[idx]; if (!s) return;
      speak(s.say, s.lang || v.lang || 'ko-KR', v.chant ? 0.95 : 1);
    }
    function tick(now) {
      if (!st.playing) return;
      var dt = Math.min(0.1, (now - st.last) / 1000); st.last = now;
      st.t += dt;
      /* 실제로 재생된 누적 시간만 센다 — 진행바를 끝으로 끌면 이 값은 늘지 않는다(N-4) */
      st.played = (st.played || 0) + dt;
      if (st.t >= total) {
        st.t = total; st.playing = false; st.ended = true; paintTime(); draw(); paintButtons(); speakStop();
        /* 유튜브 임베드와 같은 기준 — 자연 재생 누적이 전체 길이의 85% 이상일 때만 시청 완료(M-5·N-4) */
        if (!videoReported && (st.played || 0) >= total * 0.85) { videoReported = true; reportVideoWatched(v); }
        return;
      }
      var idx = draw();
      if (idx !== st.sceneIdx) { st.sceneIdx = idx; narrate(idx); }
      beat();
      paintTime();
      st.raf = requestAnimationFrame(tick);
    }
    function play() {
      if (st.playing) return;
      if (st.ended || st.t >= total - 0.02) { st.t = 0; st.sceneIdx = -1; st.ended = false; }
      st.playing = true; st.last = performance.now();
      ensureAudio();
      if (audioCtx && audioCtx.state === 'suspended') { try { audioCtx.resume(); } catch (e) {} }
      var idx = draw(); st.sceneIdx = idx; narrate(idx);
      paintButtons(); paintTime();
      st.raf = requestAnimationFrame(tick);
    }
    function pause() {
      if (!st.playing) return;
      st.playing = false;
      if (st.raf) { cancelAnimationFrame(st.raf); st.raf = null; }
      speakStop(); paintButtons();
    }
    function toggle() { if (st.playing) pause(); else play(); }
    function seek(t) {
      st.t = Math.max(0, Math.min(total, +t || 0));
      st.ended = false;
      var idx = draw(); paintTime();
      if (idx !== st.sceneIdx) st.sceneIdx = idx;
      if (st.playing) { st.last = performance.now(); speakStop(); narrate(idx); }
      else speakStop();
    }
    function destroy() {
      st.playing = false;
      if (st.raf) cancelAnimationFrame(st.raf);
      speakStop();
      try { if (audioCtx && audioCtx.close) audioCtx.close(); } catch (e) {}
      audioCtx = null;
      if (fs && fs.unbind) fs.unbind();
      window.removeEventListener('keydown', onKey);
    }

    btnPlay.addEventListener('click', toggle);
    cover.addEventListener('click', toggle);
    cover.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    btnSound.addEventListener('click', function () {
      st.sound = !st.sound; paintButtons();
      if (!st.sound) speakStop();
      else if (st.playing) { narrate(sceneAt(st.t)); beat(); }
    });
    range.addEventListener('input', function () { st.dragging = true; timeEl.textContent = fmtTime(+this.value) + ' / ' + fmtTime(total); });
    range.addEventListener('change', function () { st.dragging = false; seek(+this.value); });
    range.addEventListener('pointerup', function () { if (st.dragging) { st.dragging = false; seek(+range.value); } });
    var fs = bindFullscreen(body.querySelector('#svFsScope') || playerEl, btnFs);
    function onKey(e) {
      if (!document.body.contains(playerEl)) return;
      var tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === ' ' || e.key === 'k') { if (playerEl.contains(document.activeElement) || document.fullscreenElement === playerEl) { e.preventDefault(); toggle(); } }
      else if (e.key === 'ArrowRight') { seek(st.t + 5); }
      else if (e.key === 'ArrowLeft') { seek(st.t - 5); }
    }
    window.addEventListener('keydown', onKey);

    draw(); paintTime(); paintButtons();
    activePlayer = { destroy: destroy, kind: 'self', video: v };
  }

  /* ═══════════ 방식 ① 공식 youtube-nocookie 임베드 플레이어 ═══════════ */
  var ytApiPromise = null;
  function loadYT() {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; reject(new Error('yt-api-timeout')); } }, 9000);
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () {
        if (typeof prev === 'function') { try { prev(); } catch (e) {} }
        if (!done) { done = true; clearTimeout(timer); resolve(window.YT); }
      };
      try {
        var s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        s.async = true;
        s.onerror = function () { if (!done) { done = true; clearTimeout(timer); reject(new Error('yt-api-error')); } };
        document.head.appendChild(s);
      } catch (e) { if (!done) { done = true; clearTimeout(timer); reject(e); } }
    });
    return ytApiPromise;
  }

  function renderEmbedPlayer(body, v) {
    var html = '<div class="vid-player-wrap">' + backRowHtml(v) +
      '<div class="vid-fs-scope" id="svFsScope">' +
        '<div class="vid-player" id="svPlayer" data-kind="embed">' +
          '<div class="vid-stage" id="svStage">' +
            '<div id="svYtHost"></div>' +
            '<div class="vid-cover" id="svYtCover" role="button" tabindex="0" aria-label="재생 또는 일시정지"></div>' +
            '<div class="vid-bigplay" id="svBigPlay" aria-hidden="true">▶</div>' +
            '<div class="vid-loading" id="svLoading">영상을 준비하는 중…</div>' +
            '<div class="vid-fallback" id="svFallback" hidden><div class="msg" id="svFallbackMsg"></div>' +
              '<button class="vid-cbtn primary" id="svFallbackBtn" type="button">⭐ 다른 학습 영상 보기</button></div>' +
          '</div>' + subBarHtml(v) + controlBarHtml(ccButtonHtml(v)) +
        '</div>' +
      '</div>' + descHtml(v) +
      '<div id="svRelated">' + relatedHtml(v) + '</div></div>';
    body.innerHTML = html;
    bindRelated(body);
    bindSubBarToggle(body);

    var playerEl = body.querySelector('#svPlayer');
    var btnPlay = body.querySelector('#svPlay'), btnSound = body.querySelector('#svSound'), btnFs = body.querySelector('#svFs');
    var range = body.querySelector('#svRange'), timeEl = body.querySelector('#svTime');
    var cover = body.querySelector('#svYtCover'), loading = body.querySelector('#svLoading');
    var fallback = body.querySelector('#svFallback'), fbMsg = body.querySelector('#svFallbackMsg'), fbBtn = body.querySelector('#svFallbackBtn');
    var ccKind = ccToggleKind(v);                 /* 'en' | 'ko' | null */
    var ccMode = ccKind === 'ko' ? 'ko' : 'off';  /* 자막 토글: 끔 → 영어 → 한글 → 끔 */
    var ccBtn = body.querySelector('#svCc');
    var st = { yt: null, ready: false, playing: false, dragging: false, destroyed: false, timer: null, dur: 0, t: 0, failed: false, ccApplied: false, cueIdx: -1, watched: 0, lastT: -1 };
    var videoReported = false;
    /* 시청 인정 기준 — 실제로 재생된 누적 시간이 영상 길이의 85%(최대 90초) 이상이어야 시청 완료(M-5) */
    function ytWatchEnough() {
      if (!(st.dur > 0)) return false;
      return st.watched >= Math.min(st.dur * 0.85, 90);
    }
    /* 구간별 해석 자막(cues / cues_en·cues_ko) — 있는 영상만 활성, 없으면 아래 함수들이 전부 no-op */
    var cueLangs = cueLangsOf(v);                 /* {en:[...], ko:[...]} | null */
    var bilingual = !!(cueLangs && cueLangs.en && cueLangs.ko);  /* 끔/영어/한글 자체 자막 전환 */
    function activeCuesFor(mode) {
      if (!cueLangs) return null;
      if (mode === 'en') return cueLangs.en || cueLangs.ko;
      return cueLangs.ko || cueLangs.en;
    }
    var cueList = cueLangs ? activeCuesFor(ccMode) : null;
    var cueBar = body.querySelector('#svSubBar'), cueChEl = body.querySelector('#svCueCh'),
        cueTEl = body.querySelector('#svCueT'), cueTxtEl = body.querySelector('#svCueTxt'), cueNextEl = body.querySelector('#svCueNext'),
        cueTitleEl = body.querySelector('#svCueTitle');

    function cueIndexAt(t) {
      if (!cueList) return -1;
      var lo = 0, hi = cueList.length - 1, ans = 0;
      while (lo <= hi) {
        var mid = (lo + hi) >> 1;
        if (cueList[mid].t <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1;
      }
      return ans;
    }
    /* 현재 시간(초)에 맞는 구간으로 자막칸을 갱신 — 구간이 바뀔 때만 DOM을 건드린다 */
    function paintCue(t) {
      if (!cueList || !cueTxtEl) return;
      var idx = cueIndexAt(Math.max(0, t || 0));
      if (idx === st.cueIdx) return;
      var firstPaint = st.cueIdx < 0;
      st.cueIdx = idx;
      var c = cueList[idx];
      var ch = '';
      for (var i = idx; i >= 0; i--) { if (cueList[i].ch) { ch = cueList[i].ch; break; } }
      if (cueChEl) { cueChEl.textContent = ch; cueChEl.style.display = ch ? '' : 'none'; }
      if (cueTEl) cueTEl.textContent = fmtTime(c.t);
      cueTxtEl.textContent = c.text;
      var nx = cueList[idx + 1];
      if (cueNextEl) {
        cueNextEl.textContent = nx ? ('다음 ▸ ' + nx.text) : '마지막 구간이에요.';
        cueNextEl.classList.toggle('sv-cue-end', !nx);
      }
      if (cueBar && !firstPaint) {
        cueBar.classList.remove('sv-cue-flash');
        void cueBar.offsetWidth;   /* 애니메이션 재시작용 리플로우 */
        cueBar.classList.add('sv-cue-flash');
      }
    }
    /* 2026-12-23: 영어·한글 자체 자막 전환 — ccMode 에 맞는 언어 목록으로 바꾸고 박스를 보이거나 숨긴다 */
    function syncCueLang() {
      if (!cueLangs) return;
      if (bilingual) {
        var useEn = (ccMode === 'en');
        cueList = useEn ? (cueLangs.en || cueLangs.ko) : (cueLangs.ko || cueLangs.en);
        if (cueTitleEl) cueTitleEl.textContent = useEn ? '🇬🇧 영어 자막' : '🇰🇷 한글 해석 자막';
      }
      if (cueBar) cueBar.classList.toggle('sv-sub-hidden', ccMode === 'off');
      st.cueIdx = -1;
      if (ccMode !== 'off') paintCue(st.t || 0);
    }

    range.max = '1000'; range.step = '0.1'; range.value = '0';
    timeEl.textContent = '0:00 / 0:00';
    btnSound.textContent = '🔊 소리 ON'; btnSound.setAttribute('aria-pressed', 'true');

    function captionsAvailable(target) {
      if (!target) return false;
      try {
        var tl = (typeof target.getOption === 'function') ? target.getOption('captions', 'tracklist') : null;
        return !!(tl && tl.length);
      } catch (e) { return false; }
    }
    /* 영어 주제 풀영어 영상: 자막을 켜고(EN/KO) 실제 CC 트랙이 있을 때만 자막·요약 박스를 펼친다.
       자막 끔이거나 트랙이 없으면 접힘 유지(빈 박스 0). cc:true 영상의 요약 박스는 이 규칙과 무관(기본 펼침·수동 접기). */
    function syncSubBar() {
      /* 자체 영어·한글 선택 자막이 있으면 유튜브 CC 트랙 유무와 상관없이 토글 상태로 박스를 보인다 */
      if (bilingual) {
        if (cueBar) cueBar.classList.toggle('sv-sub-hidden', ccMode === 'off');
        if (cueTitleEl && ccMode !== 'off') cueTitleEl.textContent = ccMode === 'en' ? '🇬🇧 영어 자막' : '🇰🇷 한글 해석 자막';
        return;
      }
      if (ccKind !== 'en') return;
      var bar = body.querySelector('#svSubBar'); if (!bar) return;
      var show = (ccMode !== 'off') && captionsAvailable(st.yt);
      bar.classList.toggle('sv-sub-hidden', !show);
    }
    function applyCaptionMode(target, mode) {
      if (!target) return;
      if (mode === 'en' || mode === 'ko') {
        try { if (typeof target.loadModule === 'function') target.loadModule('captions'); } catch (e) {}
        try { if (typeof target.setOption === 'function') target.setOption('captions', 'track', { languageCode: mode }); } catch (e) {}
        return;
      }
      /* 자막 끔 */
      try { if (typeof target.unloadModule === 'function') target.unloadModule('captions'); } catch (e) {}
      try { if (typeof target.unloadModule === 'function') target.unloadModule('cc'); } catch (e) {}
      try { if (typeof target.setOption === 'function') target.setOption('captions', 'track', {}); } catch (e) {}
    }

    function paint() {
      playerEl.classList.toggle('playing', st.playing);
      btnPlay.textContent = st.playing ? '⏸ 일시정지' : '▶ 재생';
      btnPlay.setAttribute('aria-label', st.playing ? '일시정지' : '재생');
      if (!st.dragging && st.dur > 0) range.value = String(Math.round((st.t / st.dur) * 1000));
      timeEl.textContent = fmtTime(st.t) + ' / ' + fmtTime(st.dur);
      if (ccBtn) {
        ccBtn.textContent = ccModeLabel(ccMode);
        ccBtn.setAttribute('aria-pressed', ccMode === 'off' ? 'false' : 'true');
      }
    }
    function showFallback(msg) {
      if (st.destroyed) return;
      st.failed = true; st.playing = false; st.ready = false;
      loading.hidden = true;
      fbMsg.textContent = msg;
      fallback.hidden = false;
      paint();
    }
    function failMsg() {
      return '이 영상은 지금 재생할 수 없어요. 바로 볼 수 있는 다른 학습 영상을 추천해요!';
    }
    function toggle() {
      if (st.failed) return;
      if (!st.ready || !st.yt) return;
      try {
        if (st.playing) st.yt.pauseVideo(); else st.yt.playVideo();
      } catch (e) {}
    }
    fbBtn.addEventListener('click', function () {
      var host = bodyRef || body;
      state.open = null; renderList(host, false);
      var sc = host.querySelector('.vid-badge.self');
      if (sc) { var card = sc.closest ? sc.closest('.vid-card') : null; if (card && card.scrollIntoView) card.scrollIntoView({ block: 'center' }); }
    });
    cover.addEventListener('click', toggle);
    cover.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    btnPlay.addEventListener('click', toggle);
    btnSound.addEventListener('click', function () {
      if (!st.ready || !st.yt) return;
      var on = btnSound.getAttribute('aria-pressed') === 'true';
      try { if (on) st.yt.mute(); else st.yt.unMute(); } catch (e) {}
      btnSound.setAttribute('aria-pressed', on ? 'false' : 'true');
      btnSound.textContent = on ? '🔇 소리 OFF' : '🔊 소리 ON';
    });
    if (ccBtn) ccBtn.addEventListener('click', function () {
      ccMode = ccMode === 'off' ? 'en' : (ccMode === 'en' ? 'ko' : 'off');
      if (bilingual) {
        syncCueLang();           /* 자체 영어·한글 자막: 끔/영어/한글 전환 */
      } else {
        if (st.ready && st.yt) applyCaptionMode(st.yt, ccMode);
        syncSubBar();
        /* 트랙 목록은 loadModule 직후 비동기로 채워질 수 있어 잠시 뒤 한 번 더 확인한다 */
        if (ccKind === 'en' && ccMode !== 'off') setTimeout(syncSubBar, 700);
      }
      paint();
    });
    range.addEventListener('input', function () {
      st.dragging = true;
      var tt = (+this.value / 1000) * st.dur;
      timeEl.textContent = fmtTime(tt) + ' / ' + fmtTime(st.dur);
      if (cueList && st.dur > 0) paintCue(tt);   /* 스크러버를 끌는 순간에도 해당 구간 자막으로 점프 */
    });
    range.addEventListener('change', function () {
      st.dragging = false;
      if (st.ready && st.yt && st.dur > 0) {
        var tt = (+this.value / 1000) * st.dur;
        try { st.yt.seekTo(tt, true); } catch (e) {}
        if (cueList) paintCue(tt);                /* seekTo 직후 즉시 자막 점프 */
      }
    });
    var fs = bindFullscreen(body.querySelector('#svFsScope') || playerEl, btnFs);

    loadYT().then(function (YT) {
      if (st.destroyed) return;
      try {
        st.yt = new YT.Player('svYtHost', {
          videoId: v.ytid,
          host: 'https://www.youtube-nocookie.com',
          width: '100%', height: '100%',
          playerVars: (function () {
            var pv = { controls: 0, rel: 0, modestbranding: 1, disablekb: 1, fs: 0, playsinline: 1, enablejsapi: 1, iv_load_policy: 3, origin: location.origin };
            if (v.cc) { pv.cc_load_policy = 1; pv.cc_lang_pref = 'ko'; pv.hl = 'ko'; }
            else { pv.cc_load_policy = 0; }
            return pv;
          })(),
          events: {
            onReady: function (ev) {
              if (st.destroyed) return;
              st.ready = true; loading.hidden = true;
              try { st.dur = ev.target.getDuration() || 0; } catch (e) {}
              try { ev.target.cueVideoById(v.ytid); } catch (e) {}
              if (!bilingual) applyCaptionMode(ev.target, ccKind ? ccMode : 'off');
              syncSubBar();
              if (bilingual) syncCueLang();
              if (cueList) { try { paintCue(ev.target.getCurrentTime() || 0); } catch (e) {} }
              paint();
            },
            onStateChange: function (ev) {
              if (st.destroyed) return;
              st.playing = (ev.data === 1);
              try { if (ev.data === 5) { st.dur = ev.target.getDuration() || st.dur; } } catch (e) {}
              if (ev.data === 0 && !videoReported && ytWatchEnough()) { videoReported = true; reportVideoWatched(v); }
              if (ev.data === 1 && !st.ccApplied) { st.ccApplied = true; if (!bilingual) applyCaptionMode(ev.target, ccKind ? ccMode : 'off'); syncSubBar(); }
              paint();
            },
            onError: function () { showFallback(failMsg()); }
          }
        });
      } catch (e) { showFallback(failMsg()); }
      st.timer = setInterval(function () {
        if (st.destroyed || !st.ready || !st.yt || st.failed) return;
        try {
          st.t = st.yt.getCurrentTime() || 0;
          var d = st.yt.getDuration() || 0; if (d > 0) st.dur = d;
          var s = st.yt.getPlayerState();
          st.playing = (s === 1);
          /* 실제로 재생된 시간만 누적한다 — 진행바를 끝으로 끌었다고 시청 완료가 되지 않게(M-5).
             재생 중 시각이 자연스럽게(0<dt<=1.5초) 흐른 경우만 더하고, 건너뛰기·드래그는 세지 않는다. */
          if (st.playing && st.lastT >= 0) {
            var dt = st.t - st.lastT;
            if (dt > 0 && dt <= 1.5) st.watched += dt;
          }
          st.lastT = st.t;
          if (!videoReported && st.dur > 0 && st.t >= Math.max(3, st.dur - 1) && ytWatchEnough()) { videoReported = true; reportVideoWatched(v); }
          if (cueList) paintCue(st.t);
          paint();
        } catch (e) {}
      }, 250);
    }).catch(function () {
      ytApiPromise = null;
      showFallback('지금은 영상을 불러오지 못했어요. 바로 볼 수 있는 다른 학습 영상을 추천해요!');
    });

    activePlayer = {
      kind: 'embed', video: v,
      destroy: function () {
        st.destroyed = true;
        if (st.timer) clearInterval(st.timer);
        try { if (st.yt && st.yt.destroy) st.yt.destroy(); } catch (e) {}
        if (fs && fs.unbind) fs.unbind();
      }
    };
  }

  /* ── 공개 API ─────────────────────────────────────── */
  function render(body) {
    ensureStyle();
    bodyRef = body;
    if (state.open && ALL[state.open]) { openPlayer(body, state.open); return; }
    renderList(body, false);
  }
  function stop() { if (searchTimer) { clearTimeout(searchTimer); searchTimer = null; } stopPlayer(); bodyRef = null; }

  window.StudyVideosTab = {
    render: render, stop: stop,
    _state: state,
    _data: {
      self: SELF, topics: TOPICS, topicMeta: TOPIC_META, subjectTopics: SUBJECT_TOPICS,
      cache: EMBED_CACHE, errors: loadErrors,
      embeds: loadedEmbeds, loadTopic: loadTopic,
      get all() { return ALL; }
    },
    _debug: {
      get loading() { return loading; },
      isAllLoaded: function () { return allLoaded; }
    }
  };
})();
