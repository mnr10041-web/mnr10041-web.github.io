/* 🧩 뿌요뿌요 테트리스 2S — 설정 데이터
   ─────────────────────────────────────────────────────────────
   · 주인공 7인(링고·아르르·아미티·티·에스·마르·스퀘어스)의 자체 제작 SVG 초상화
     (플레이 화면 좌우·선택 화면·컷신에 쓴다)와 연쇄 컷인 대사, 고유 스킬
   · 20층 스토리: 스즈란 중학교(1~5) → 프림프 타운(6~10) → 테트 호 함교(11~15)
     → 차원 융합 공간(16~20) 의 층별 배경·대화(만담 컷신)
   · 모든 그림은 data URI SVG 라서 오프라인 단일 HTML 에도 그대로 들어간다. */
(function () {
  'use strict';

  function enc(s) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); }
  function svg(w, h, body, defs) {
    /* 얼굴이 작게 보이지 않도록 상반신을 살짝 확대해 담는다(선택 화면·플레이·컷신 공용) */
    const zoom = '<g transform="translate(' + (w / 2) + ' ' + (h * 0.52) + ') scale(1.13) translate(' + (-w / 2) + ' ' + (-h * 0.52) + ')">';
    return enc('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' +
      '<defs>' + (defs || '') + '</defs>' + zoom + body + '</g></svg>');
  }
  function lg(id, c1, c2, x1, y1, x2, y2) {
    return '<linearGradient id="' + id + '" x1="' + (x1 == null ? 0 : x1) + '" y1="' + (y1 == null ? 0 : y1) +
      '" x2="' + (x2 == null ? 0 : x2) + '" y2="' + (y2 == null ? 1 : y2) + '">' +
      '<stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient>';
  }
  function rg(id, c1, c2, c3) {
    return '<radialGradient id="' + id + '" cx="46%" cy="34%" r="70%">' +
      '<stop offset="0" stop-color="' + c1 + '"/><stop offset=".62" stop-color="' + c2 + '"/><stop offset="1" stop-color="' + c3 + '"/></radialGradient>';
  }

  /* ══════════════════════════════════════════════════════════
     초상화 부품 — 귀여운 2D 버스트(가슴 위) 일러스트
     ══════════════════════════════════════════════════════════ */
  const INK = '#40203A';

  function headShape(skin, id) {
    return '<path d="M61 122c0-36 26-64 59-64s59 28 59 64c0 26-8 46-24 59-11 9-22 13-35 13s-24-4-35-13c-16-13-24-33-24-59z" fill="url(#' + id + ')"/>' +
      '<ellipse cx="120" cy="150" rx="44" ry="30" fill="rgba(255,170,150,.22)"/>' +
      '<ellipse cx="61" cy="132" rx="8" ry="12" fill="' + skin + '"/><ellipse cx="179" cy="132" rx="8" ry="12" fill="' + skin + '"/>';
  }

  function eyePair(x1, x2, cy, gradId, o) {
    o = o || {};
    const rx = o.rx || 14, ry = o.ry || 17.5;
    function one(x) {
      return '<g>' +
        '<ellipse cx="' + x + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="#fff"/>' +
        '<ellipse cx="' + x + '" cy="' + (cy + 1.5) + '" rx="' + (rx * .8) + '" ry="' + (ry * .86) + '" fill="url(#' + gradId + ')"/>' +
        '<ellipse cx="' + x + '" cy="' + (cy + 4) + '" rx="' + (rx * .38) + '" ry="' + (ry * .46) + '" fill="#2A1226"/>' +
        '<circle cx="' + (x - rx * .30) + '" cy="' + (cy - ry * .38) + '" r="' + (rx * .33) + '" fill="#fff"/>' +
        '<circle cx="' + (x + rx * .34) + '" cy="' + (cy + ry * .40) + '" r="' + (rx * .15) + '" fill="#fff" opacity=".9"/>' +
        '<path d="M' + (x - rx - 1.5) + ' ' + (cy - ry * .72) + ' q' + (rx * .8) + ' ' + (-ry * .36) + ' ' + (rx * 1.55) + ' ' + (-ry * .04) + '" stroke="' + INK + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
        '<path d="M' + (x - rx * .95) + ' ' + (cy - ry * .92) + ' q' + (rx * .8) + ' ' + (-ry * .26) + ' ' + (rx * 1.6) + ' ' + (-ry * .02) + '" stroke="' + INK + '" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".9"/>' +
        '</g>';
    }
    return one(x1) + one(x2);
  }

  function mouth(cx, cy, kind) {
    if (kind === 'open') return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="9" ry="7" fill="#8A3244"/><ellipse cx="' + cx + '" cy="' + (cy + 3) + '" rx="6" ry="4" fill="#F0708A"/>';
    if (kind === 'grin') return '<path d="M' + (cx - 11) + ' ' + (cy - 2) + ' q11 12 22 0" stroke="#8A3244" stroke-width="3" fill="none" stroke-linecap="round"/>';
    if (kind === 'calm') return '<path d="M' + (cx - 6) + ' ' + cy + ' q6 3 12 0" stroke="#8A3244" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
    return '<path d="M' + (cx - 9) + ' ' + (cy - 2) + ' q9 8 18 0" stroke="#8A3244" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
  }

  function blush(x1, x2, y, op) {
    return '<ellipse cx="' + x1 + '" cy="' + y + '" rx="11" ry="6" fill="rgba(255,120,150,' + (op || .38) + ')"/>' +
      '<ellipse cx="' + x2 + '" cy="' + y + '" rx="11" ry="6" fill="rgba(255,120,150,' + (op || .38) + ')"/>';
  }

  function shoulders(inner, id) {
    return '<path d="M24 300c2-40 26-62 62-70l34-3 34 3c36 8 60 30 62 70z" fill="url(#' + id + ')"/>' + (inner || '');
  }

  function neck(skin) {
    return '<path d="M104 166h32v34c0 10-32 10-32 0z" fill="' + skin + '"/>' +
      '<path d="M104 176q16 12 32 0v9q-16 12-32 0z" fill="rgba(120,60,60,.16)"/>';
  }

  function bossGlow(c) {
    return '<circle cx="120" cy="128" r="104" fill="' + c + '" opacity=".18"/><circle cx="120" cy="128" r="78" fill="' + c + '" opacity=".16"/>';
  }

  /* ── 링고 ───────────────────────────────────────── */
  function ringo() {
    const d = lg('rgHs', '#FF8A4A', '#C62F22') + lg('rgSk', '#FFE3CB', '#F1BC96') +
      lg('rgOut', '#FFFFFF', '#D9E4F2') + rg('rgIr', '#FFC24A', '#D9861E', '#8A4A08');
    const hairBack =
      '<path d="M52 132c0-52 30-86 68-86s68 34 68 86c0 22 4 60-8 92-8 22-26 30-40 30h-40c-14 0-32-8-40-30-12-32-8-70-8-92z" fill="url(#rgHs)"/>' +
      '<path d="M60 150c-6 34-2 62 8 78" stroke="#A8261C" stroke-width="7" fill="none" stroke-linecap="round" opacity=".55"/>' +
      '<path d="M180 150c6 34 2 62-8 78" stroke="#A8261C" stroke-width="7" fill="none" stroke-linecap="round" opacity=".55"/>';
    const hairFront =
      '<path d="M62 116c4-34 28-58 58-58 30 0 54 24 58 58-10-6-18-16-22-26-8 14-18 20-30 22 2-10-2-18-8-24-6 12-16 20-30 24-8 2-18 4-26 4z" fill="#F26A3C"/>' +
      '<path d="M74 108c8-22 26-36 46-38-14 8-24 20-30 36-4 10-10 16-16 18z" fill="#FF9C6A" opacity=".8"/>' +
      '<path d="M64 96c14-30 34-46 56-48" stroke="#FFC9A8" stroke-width="4" fill="none" opacity=".55" stroke-linecap="round"/>' +
      '<path d="M136 62c12 4 22 14 28 26" stroke="#FFC9A8" stroke-width="4" fill="none" opacity=".45" stroke-linecap="round"/>' +
      /* 링고의 사과 머리핀 */
      '<g transform="translate(164 82) rotate(10)">' +
      '<path d="M0-13c9 0 15 7 15 15S9 16 0 16s-15-6-15-14S-9-13 0-13z" fill="#E8465C"/>' +
      '<path d="M-9-8c3-4 8-5 12-3" stroke="#FF8A9A" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>' +
      '<path d="M0-13c1-5 4-8 8-9-1 5-3 8-8 9z" fill="#5FBF5A" stroke="#2E8B3A" stroke-width="1.2"/>' +
      '<path d="M0-14v-4" stroke="#7A4A1E" stroke-width="2" stroke-linecap="round"/></g>';
    const outfit =
      /* 세라복 — 흰 상의 위에 남색 큰 깃, 빨간 스카프 */
      '<path d="M96 208l24 14 24-14 10 8-12 84h-44l-12-84z" fill="#F7F8FC"/>' +
      '<path d="M94 206c14 10 26 16 26 16s12-6 26-16l10 10-16 20-20 12-20-12-16-20z" fill="#2C3E70"/>' +
      '<path d="M120 224l-11 16 11 12 11-12z" fill="#E8465C"/>' +
      '<path d="M120 236l-7 12 7 20 7-20z" fill="#C83048"/>' +
      '<path d="M78 226c10-8 22-12 34-14" stroke="#2C3E70" stroke-width="9" fill="none" stroke-linecap="round"/>' +
      '<path d="M162 226c-10-8-22-12-34-14" stroke="#2C3E70" stroke-width="9" fill="none" stroke-linecap="round"/>' +
      '<path d="M104 274h32" stroke="#D6DEEA" stroke-width="3" stroke-linecap="round"/>';
    return svg(240, 300,
      bossGlow('#FF9A5A') + hairBack + shoulders('', 'rgOut') + neck('#F3C5A2') +
      '<path d="M84 292h72l6 8H78z" fill="#2C3E70" opacity=".25"/>' +
      headShape('#F7CDAE', 'rgSk') + blush(88, 152, 148, .42) +
      eyePair(98, 142, 128, 'rgIr') + '<path d="M96 108q10-6 20-2M144 106q10-4 20 2" stroke="#8A3A2A" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
      mouth(120, 160, 'smile') + outfit + hairFront,
      d);
  }

  /* ── 아르르 ─────────────────────────────────────── */
  function arle() {
    const d = lg('rgHs2', '#E08A3C', '#A44D18') + lg('rgSk2', '#FFE0C4', '#EDB98F') +
      lg('rgOut2', '#3E7BE0', '#1D3F9E') + rg('rgIr2', '#7FE1FF', '#2A9BD8', '#0C4E86');
    const hairBack =
      '<path d="M58 126c0-48 28-80 62-80s62 32 62 80c0 20 6 44 2 66-3 18-14 28-26 30l-14-6 6-30-8-4-6 34-16 6-16-6-6-34-8 4 6 30-14 6c-12-2-23-12-26-30-4-22 2-46 2-66z" fill="url(#rgHs2)"/>' +
      '<path d="M148 58c22 8 36 28 40 52 2 12 0 24-4 34 10-2 16-10 18-22 3-14 0-28-8-38-10-16-28-24-46-26z" fill="#C4702C"/>';
    const hairFront =
      '<path d="M62 118c2-34 26-60 58-60 30 0 54 24 58 56-10-8-16-18-18-28-10 12-22 18-36 20 4-10 2-18-4-24-8 10-18 16-30 18-10 2-20 4-28 4z" fill="#D9752C"/>' +
      '<path d="M70 104c10-24 28-38 48-40-14 8-24 20-30 34-4 10-10 18-18 22z" fill="#EE9552" opacity=".75"/>' +
      '<path d="M66 92c14-28 34-42 54-44" stroke="#FFD2A8" stroke-width="4" fill="none" opacity=".5" stroke-linecap="round"/>' +
      '<path d="M146 66c10 4 18 12 22 22" stroke="#FFD2A8" stroke-width="3.5" fill="none" opacity=".45" stroke-linecap="round"/>';
    const outfit =
      '<path d="M94 206l26 16 26-16 12 10-10 82H92l-10-82z" fill="url(#rgOut2)"/>' +
      '<path d="M94 206l26 16 26-16-6 12-20 10-20-10z" fill="#F4F7FF"/>' +
      '<path d="M120 226l-10 16 10 10 10-10z" fill="#FFD84D"/>' +
      '<path d="M84 222c8-10 16-14 26-16M156 222c-8-10-16-14-26-16" stroke="#FFD84D" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<circle cx="120" cy="262" r="11" fill="#E8465C" stroke="#FFD84D" stroke-width="3"/>' +
      '<circle cx="116" cy="259" r="3" fill="#fff" opacity=".85"/>';
    /* 카방클 */
    const carbuncle =
      '<g transform="translate(180 218)">' +
      '<ellipse cx="0" cy="34" rx="24" ry="7" fill="rgba(0,0,0,.25)"/>' +
      '<path d="M-20 6c0-14 9-24 20-24S20-8 20 6c0 8-4 14-10 17v9h-20v-9C-16 20-20 14-20 6z" fill="#FFE066" stroke="#C9A227" stroke-width="2"/>' +
      '<path d="M-14-14l-8-14 14 6M14-14l8-14-14 6" fill="#FFE066" stroke="#C9A227" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="0" cy="-2" r="4.5" fill="#E8465C"/><circle cx="-0.5" cy="-3.5" r="1.6" fill="#fff"/>' +
      '<circle cx="-8" cy="6" r="2.6" fill="#5A3A10"/><circle cx="8" cy="6" r="2.6" fill="#5A3A10"/>' +
      '<path d="M-4 12q4 4 8 0" stroke="#8A5A10" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '</g>';
    return svg(240, 300,
      bossGlow('#63B8FF') + hairBack + shoulders('', 'rgOut2') + neck('#EDBE93') +
      headShape('#FBD9BC', 'rgSk2') + blush(88, 152, 148, .40) +
      eyePair(98, 142, 128, 'rgIr2') + '<path d="M98 106q10-5 19-1M143 105q10-4 19 1" stroke="#8A5A2A" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      mouth(120, 160, 'grin') + outfit + hairFront + carbuncle,
      d);
  }

  /* ── 아미티 ─────────────────────────────────────── */
  function amitie() {
    const d = lg('rgHs3', '#FFE066', '#E0A81E') + lg('rgSk3', '#FFE6CE', '#F2BE98') +
      lg('rgOut3', '#FFF3C4', '#E8C25A') + rg('rgIr3', '#A8F0FF', '#3EB0D8', '#115C86');
    const hairBack =
      '<path d="M60 124c0-46 27-78 60-78s60 32 60 78c0 16 2 34-4 44-4 8-12 12-20 12l-6-24-10 6v22h-40v-22l-10-6-6 24c-8 0-16-4-20-12-6-10-4-28-4-44z" fill="url(#rgHs3)"/>';
    const hairFront =
      '<path d="M64 116c2-32 26-56 56-56 28 0 52 22 56 54-8-4-14-10-18-18-6 10-14 16-24 18-2-8-6-14-12-18-4 10-12 16-22 18-8 2-16 2-24 2z" fill="#F7C93C"/>' +
      '<path d="M72 104c8-20 24-34 42-38-12 8-20 18-26 30-4 8-10 14-16 16z" fill="#FFE182" opacity=".8"/>' +
      '<path d="M70 88c12-24 30-36 48-40" stroke="#FFF2B0" stroke-width="4" fill="none" opacity=".6" stroke-linecap="round"/>';
    /* 빨간 뿌요 모자 */
    const hat =
      '<g transform="translate(0 -6)">' +
      '<path d="M70 76c0-30 22-52 50-52s50 22 50 52c0 10-6 16-16 16H86c-10 0-16-6-16-16z" fill="#E8404E"/>' +
      '<path d="M78 78c0-26 18-46 42-46 10 0 18 3 24 8-8-2-16 0-22 6-8 8-8 18-12 24-4 8-12 12-22 12-6 0-10-2-10-4z" fill="#FF7A86" opacity=".85"/>' +
      '<ellipse cx="102" cy="70" rx="7" ry="9" fill="#fff"/><ellipse cx="138" cy="70" rx="7" ry="9" fill="#fff"/>' +
      '<ellipse cx="102" cy="72" rx="3.2" ry="4.4" fill="#3A1020"/><ellipse cx="138" cy="72" rx="3.2" ry="4.4" fill="#3A1020"/>' +
      '<path d="M112 84q8 6 16 0" stroke="#7A1020" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M70 76c-6-2-10 2-10 8s6 8 12 6M170 76c6-2 10 2 10 8s-6 8-12 6" fill="#E8404E"/>' +
      '<path d="M86 62c6-14 18-24 32-26" stroke="#FFB0B8" stroke-width="3.5" fill="none" opacity=".7" stroke-linecap="round"/>' +
      '</g>';
    const outfit =
      '<path d="M96 208l24 14 24-14 12 10-10 82H92l-10-82z" fill="url(#rgOut3)"/>' +
      '<path d="M92 250h56l2 12H90z" fill="#E8683C"/>' +
      '<path d="M96 208l24 14 24-14-4 10-20 10-20-10z" fill="#FFFFFF"/>' +
      '<path d="M120 224l-8 12 8 8 8-8z" fill="#6FBF4A"/>';
    return svg(240, 300,
      bossGlow('#FFE066') + hairBack + shoulders('', 'rgOut3') + neck('#F4C69C') +
      headShape('#FFE1C6', 'rgSk3') + blush(88, 152, 148, .44) +
      eyePair(98, 142, 128, 'rgIr3') + '<path d="M98 107q10-6 19-1M143 106q9-5 19 1" stroke="#C08A18" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      mouth(120, 160, 'open') + outfit + hairFront + hat,
      d);
  }

  /* ── 티 (테트 호 함장) ──────────────────────────── */
  function tee() {
    const d = lg('rgSk4', '#D9A277', '#B97C50') + lg('rgHs4', '#2A2C3C', '#12131C') +
      lg('rgOut4', '#FFFFFF', '#D5DEEA') + rg('rgIr4', '#9FD8FF', '#3E7AC8', '#123C74');
    const hairBack =
      '<path d="M62 122c0-40 26-68 58-68s58 28 58 68c0 10-2 20-6 28l-12-8-6-16-12 10-10-20-12 20-12-10-10 20-10-10-8 18-10 8c-4-8-6-18-6-28z" fill="url(#rgHs4)"/>';
    const hairFront =
      '<path d="M64 116c4-32 26-54 56-54 28 0 50 22 56 52-10-2-16-8-22-16-6 12-16 18-28 18 0-10-4-18-10-22-6 12-16 18-28 20-8 2-16 2-24 2z" fill="#33364A"/>' +
      '<path d="M74 104c8-20 22-32 40-36-10 8-18 18-22 28-4 8-10 14-18 16z" fill="#4A4E66" opacity=".8"/>' +
      '<path d="M96 74c10-8 22-12 34-12" stroke="#7A80A0" stroke-width="3.5" fill="none" opacity=".55" stroke-linecap="round"/>';
    /* 파란 포인트 (이마 밴드) */
    const band = '<path d="M64 108c14-10 36-16 56-16s42 6 56 16l-4 10c-14-8-34-12-52-12s-38 4-52 12z" fill="#2C6BE0"/>' +
      '<path d="M62 112c16-10 36-14 58-14s42 4 58 14" stroke="#7FD8FF" stroke-width="3" fill="none" opacity=".85"/>';
    const outfit =
      '<path d="M92 206l28 18 28-18 14 12-8 60H86l-8-60z" fill="url(#rgOut4)"/>' +
      '<path d="M92 206l28 18 28-18-6 12-22 12-22-12z" fill="#1E3A6E"/>' +
      '<path d="M120 228v72" stroke="#2C6BE0" stroke-width="5"/>' +
      '<path d="M78 216l-8 18 12 6 8-18zM162 216l8 18-12 6-8-18z" fill="#2C6BE0"/>' +
      '<path d="M76 218l-8 16M164 218l8 16" stroke="#FFD84D" stroke-width="3"/>' +
      '<circle cx="92" cy="244" r="4" fill="#FFD84D"/><circle cx="148" cy="244" r="4" fill="#FFD84D"/>' +
      '<rect x="106" y="252" width="28" height="16" rx="4" fill="#1E3A6E"/>' +
      '<path d="M110 260h20" stroke="#7FD8FF" stroke-width="2.4"/>';
    return svg(240, 300,
      bossGlow('#6FC8FF') + hairBack + shoulders('', 'rgOut4') + neck('#C9905F') +
      headShape('#D9A277', 'rgSk4') + '<path d="M96 150q24 10 48 0" stroke="rgba(120,60,30,.25)" stroke-width="3" fill="none"/>' +
      eyePair(98, 142, 128, 'rgIr4', { rx: 13.5, ry: 15.5 }) +
      '<path d="M95 104q11-4 21 0M142 104q11-4 21 0" stroke="#101018" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
      mouth(120, 160, 'calm') + outfit + band + hairFront,
      d);
  }

  /* ── 에스 (테트 호 항법사) ──────────────────────── */
  function ess() {
    const d = lg('rgSk5', '#FFDDC2', '#EDB58C') + lg('rgHs5', '#FFA24A', '#D9691E') +
      lg('rgOut5', '#FFFFFF', '#D2DEEA') + rg('rgIr5', '#B8F0C8', '#38A870', '#0C5A3C');
    const hairBack =
      '<path d="M62 120c0-42 26-72 58-72s58 30 58 72c0 14 0 28-4 40l-14-8v-22l-12 8-6-30-12 12-8-16-8 16-12-12-6 30-12-8v22l-14 8c-4-12-4-26-4-40z" fill="url(#rgHs5)"/>' +
      '<path d="M56 132c-12 10-18 28-16 46 2 16 10 26 22 30l10-8c-10-8-14-20-12-34 2-12 0-24-4-34zM184 132c12 10 18 28 16 46-2 16-10 26-22 30l-10-8c10-8 14-20 12-34-2-12 0-24 4-34z" fill="#F0902E"/>';
    const hairFront =
      '<path d="M64 114c4-32 26-54 56-54 28 0 50 20 56 50-10-2-18-8-24-16-6 12-16 18-28 18 0-10-4-18-10-22-6 12-16 18-28 20-8 2-16 4-22 4z" fill="#FFAE55"/>' +
      '<path d="M72 102c8-20 24-32 42-36-12 8-20 18-24 28-4 8-10 16-18 18z" fill="#FFC98A" opacity=".8"/>';
    const cap =
      '<path d="M70 78c0-26 22-44 50-44s50 18 50 44v4H70z" fill="#F6F9FF"/>' +
      '<path d="M96 42c16-8 34-8 48 0" stroke="#2C6BE0" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<path d="M70 82h100l-4 8H74z" fill="#2C6BE0"/>' +
      '<circle cx="120" cy="58" r="7" fill="#FFD84D" stroke="#C9A227" stroke-width="2"/>';
    const outfit =
      '<path d="M94 208l26 16 26-16 12 10-10 82H92l-10-82z" fill="url(#rgOut5)"/>' +
      '<path d="M94 208l26 16 26-16-5 11-21 11-21-11z" fill="#2C6BE0"/>' +
      '<path d="M120 228v72" stroke="#8FD8FF" stroke-width="3"/>' +
      '<path d="M84 232h18M138 232h18" stroke="#2C6BE0" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="120" cy="262" r="8" fill="#2C6BE0"/><circle cx="120" cy="262" r="3.5" fill="#B8F0FF"/>';
    return svg(240, 300,
      bossGlow('#FFB86B') + hairBack + shoulders('', 'rgOut5') + neck('#EBB98F') +
      headShape('#FFE2CA', 'rgSk5') + blush(88, 152, 148, .36) +
      eyePair(98, 142, 128, 'rgIr5') + '<path d="M97 106q10-6 20-1M143 105q10-5 20 1" stroke="#B06A28" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      mouth(120, 160, 'smile') + outfit + hairFront + cap,
      d);
  }

  /* ── 마르 (차원 관리자) ─────────────────────────── */
  function mar() {
    const d = lg('rgSk6', '#FFE0EC', '#F0B6CE') + lg('rgHs6', '#FF9BD8', '#A24AC8') +
      lg('rgOut6', '#FFFFFF', '#DCC8F2') + rg('rgIr6', '#E8B8FF', '#A24AC8', '#4E166E');
    const hairBack =
      '<path d="M54 130c0-52 30-88 66-88s66 36 66 88c0 30 2 66-10 94-8 18-26 26-42 26h-28c-16 0-34-8-42-26-12-28-10-64-10-94z" fill="url(#rgHs6)"/>' +
      '<path d="M58 150c-8 40-4 76 8 96M182 150c8 40 4 76-8 96" stroke="#C86EE0" stroke-width="10" fill="none" opacity=".45" stroke-linecap="round"/>';
    const hairFront =
      '<path d="M62 120c2-38 26-64 58-64 30 0 54 24 58 62-10-4-18-12-22-22-8 14-20 22-34 22 2-10 0-18-6-24-6 12-16 20-30 22-8 2-16 2-24 4z" fill="#FF9BD8"/>' +
      '<path d="M70 106c10-24 26-38 46-42-14 8-24 20-28 34-4 10-10 16-18 20z" fill="#FFC2E8" opacity=".8"/>' +
      '<path d="M66 96c14-30 34-46 54-48" stroke="#FFE0F4" stroke-width="4" fill="none" opacity=".6" stroke-linecap="round"/>';
    const outfit =
      '<path d="M94 208l26 16 26-16 12 10-10 82H92l-10-82z" fill="url(#rgOut6)"/>' +
      '<path d="M94 208l26 16 26-16-6 14-20 10-20-10z" fill="#B06ADC"/>' +
      '<path d="M120 230l-12 18 12 12 12-12z" fill="#FFF0A0"/>' +
      '<path d="M84 230c-6 14-6 30 2 44M156 230c6 14 6 30-2 44" stroke="#D8A8F0" stroke-width="4" fill="none"/>';
    const squares =
      '<g opacity=".95">' +
      '<rect x="38" y="86" width="18" height="18" rx="4" fill="#FFF0A0" stroke="#FFC2E8" stroke-width="2" transform="rotate(-14 47 95)"/>' +
      '<rect x="192" y="110" width="14" height="14" rx="3" fill="#B8F0FF" stroke="#FFF" stroke-width="2" transform="rotate(18 199 117)"/>' +
      '<rect x="186" y="60" width="10" height="10" rx="2" fill="#FFC2E8" stroke="#FFF" stroke-width="1.6" transform="rotate(30 191 65)"/>' +
      '<rect x="46" y="150" width="11" height="11" rx="2" fill="#E8B8FF" stroke="#FFF" stroke-width="1.6" transform="rotate(-22 51 155)"/>' +
      '</g>';
    return svg(240, 300,
      bossGlow('#C86EE0') + squares + hairBack + shoulders('', 'rgOut6') + neck('#F0BCD4') +
      headShape('#FFE6F2', 'rgSk6') + blush(88, 152, 148, .34) +
      eyePair(98, 142, 128, 'rgIr6', { rx: 13, ry: 16.5 }) +
      '<path d="M97 105q10-7 20-2M143 103q10-5 20 2" stroke="#A24AC8" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      mouth(120, 160, 'calm') + outfit + hairFront,
      d);
  }

  /* ── 스퀘어스 (네모 정령) ───────────────────────── */
  function squares() {
    const d = rg('rgSq', '#E8D8FF', '#8A5AD8', '#3A1E6E') + lg('rgOut6', '#FFFFFF', '#DCC8F2');
    const body =
      '<g transform="translate(120 150)">' +
      '<rect x="-62" y="-62" width="124" height="124" rx="26" fill="url(#rgSq)" stroke="#FFFFFF" stroke-width="7"/>' +
      '<rect x="-52" y="-52" width="104" height="104" rx="20" fill="none" stroke="#C8A8FF" stroke-width="3" opacity=".8"/>' +
      '<ellipse cx="-22" cy="-10" rx="15" ry="19" fill="#fff"/><ellipse cx="22" cy="-10" rx="15" ry="19" fill="#fff"/>' +
      '<ellipse cx="-22" cy="-8" rx="8" ry="11" fill="#3A1E6E"/><ellipse cx="22" cy="-8" rx="8" ry="11" fill="#3A1E6E"/>' +
      '<circle cx="-26" cy="-14" r="3.4" fill="#fff"/><circle cx="18" cy="-14" r="3.4" fill="#fff"/>' +
      '<path d="M-12 24q12 10 24 0" stroke="#3A1E6E" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="-38" cy="16" rx="10" ry="6" fill="rgba(255,150,200,.5)"/><ellipse cx="38" cy="16" rx="10" ry="6" fill="rgba(255,150,200,.5)"/>' +
      /* 작은 네모 팔 */
      '<rect x="-86" y="-6" width="18" height="18" rx="5" fill="#B08AF0" stroke="#fff" stroke-width="3" transform="rotate(-18 -77 3)"/>' +
      '<rect x="68" y="-6" width="18" height="18" rx="5" fill="#B08AF0" stroke="#fff" stroke-width="3" transform="rotate(18 77 3)"/>' +
      '</g>';
    const sparkle =
      '<g fill="#FFF0A0">' +
      '<path d="M44 70l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/><path d="M196 96l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>' +
      '<path d="M188 216l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>' +
      '</g>';
    return svg(240, 300, bossGlow('#A87AF0') + sparkle + body +
      '<ellipse cx="120" cy="238" rx="58" ry="12" fill="rgba(60,20,110,.28)"/>', d);
  }

  const PORTRAITS = { ringo: ringo, arle: arle, amitie: amitie, tee: tee, ess: ess, mar: mar, squares: squares };

  /* 공식 2D 일러스트 — assets/chars/{id}.webp(전신) · {id}_f.webp(얼굴).
     작은 초상은 얼굴 크롭, 만담 컷신은 전신을 쓴다. 파일이 없으면 SVG 로 대체. */
  const ART = {
    ringo: 'assets/chars/ringo_f.webp',
    arle: 'assets/chars/arle_f.webp',
    amitie: 'assets/chars/amitie_f.webp',
    tee: 'assets/chars/tee_f.webp',
    ess: 'assets/chars/ess_f.webp',
    mar: 'assets/chars/mar_f.webp',
    squares: 'assets/chars/squares_f.webp'
  };
  const ART_FULL = {
    ringo: 'assets/chars/ringo.webp',
    arle: 'assets/chars/arle.webp',
    amitie: 'assets/chars/amitie.webp',
    tee: 'assets/chars/tee.webp',
    ess: 'assets/chars/ess.webp',
    mar: 'assets/chars/mar.webp',
    squares: 'assets/chars/squares.webp'
  };

  /* ══════════════════════════════════════════════════════════
     캐릭터 정의
     ══════════════════════════════════════════════════════════ */
  const CHARS = [
    {
      id: 'ringo', name: '링고', side: 'puyo', accent: '#FF6B4A',
      title: '스즈란 중학교 · 빨간 머리 별 머리핀',
      desc: '각도와 계산에 강한 동급생. 연쇄를 수학처럼 설계해요.',
      cutins: ['사인!', '코사인!', '탄젠트!'],
      win: '계산대로야!', lose: '계산이… 틀렸어…',
      skills: [
        { id: 'sin', name: '사인!', cost: 40, desc: '가장 많은 색 뿌요를 한꺼번에 정리' },
        { id: 'cos', name: '코사인!', cost: 70, desc: '아래 두 줄을 지우고 연쇄를 만든다' }
      ]
    },
    {
      id: 'arle', name: '아르르', side: 'puyo', accent: '#3E7BE0',
      title: '파란 모험가 · 카방클과 함께',
      desc: '차원을 넘나드는 마법 소녀. 카방클이 늘 곁에 있어요.',
      cutins: ['바요엔!', '파이어!', '아이스 스톰!'],
      win: '바요엔! 이겼다!', lose: '카방클… 미안해…',
      skills: [
        { id: 'bayo', name: '바요엔!', cost: 40, desc: '상대에게 방해 블록을 크게 날린다' },
        { id: 'ice', name: '아이스 스톰!', cost: 70, desc: '쌓인 방해 블록을 얼려 모두 없앤다' }
      ]
    },
    {
      id: 'amitie', name: '아미티', side: 'puyo', accent: '#FFC93C',
      title: '빨간 뿌요 모자 · 밝은 마법 소녀',
      desc: '실수도 웃음으로 넘기는 분위기 메이커.',
      cutins: ['발파레!', '페어리 파이어!', '매지컬!'],
      win: '이야! 이겼다!', lose: '에헤헤… 졌네!',
      skills: [
        { id: 'fairy', name: '페어리 파이어!', cost: 40, desc: '위쪽 절반을 정리하고 자리를 만든다' },
        { id: 'bomb', name: '발파레!', cost: 70, desc: '가운데 3×3을 통째로 터뜨린다' }
      ]
    },
    {
      id: 'tee', name: '티', side: 'tetro', accent: '#5FB8FF',
      title: '테트 호 함장 · 하얀 우주 함장복',
      desc: '차원 균열을 조사하러 온 냉정한 함장. 블록은 정확하게.',
      cutins: ['테트리스!', '테트로미노!', '롱록!'],
      win: '예상대로다.', lose: '…계산 밖이군.',
      skills: [
        { id: 'tetris', name: '테트리스!', cost: 40, desc: '가운데 한 줄을 통째로 지운다' },
        { id: 'tetro', name: '테트로미노!', cost: 70, desc: '상대에게 2줄을 보내고 실드를 건다' }
      ]
    },
    {
      id: 'ess', name: '에스', side: 'tetro', accent: '#4FD97D',
      title: '테트 호 항법사 · 주황 트윈테일',
      desc: '궤도 계산의 달인. 위기일수록 침착하다.',
      cutins: ['록온!', '델타!', '샤프!'],
      win: '궤도대로야.', lose: '재계산이 필요해…',
      skills: [
        { id: 'lockon', name: '록온!', cost: 40, desc: '방해 블록을 조준해 모두 제거' },
        { id: 'delta', name: '델타!', cost: 70, desc: '다음 공격을 막는 실드를 만든다' }
      ]
    },
    {
      id: 'mar', name: '마르', side: 'dim', accent: '#C86EE0',
      title: '차원 관리자 · 분홍빛 소녀',
      desc: '두 세계가 갈라진 틈을 관리하는 소녀. 진짜 속내는 아직 비밀.',
      cutins: ['차원 융합!', '차원 균열!', '리버스!'],
      win: '역시… 강하구나.', lose: '아직… 포기하지 않아.',
      skills: [
        { id: 'fusion', name: '차원 융합!', cost: 40, desc: '보드의 색을 정리해 큰 연쇄를 만든다' },
        { id: 'rift', name: '차원 균열!', cost: 70, desc: '상대에게 3줄을 보낸다' },
        { id: 'stop', name: '타임 스톱!', cost: 60, desc: '상대를 5초 동안 멈춘다' }
      ]
    },
    {
      id: 'squares', name: '스퀘어스', side: 'dim', accent: '#8A5AD8',
      title: '네모 정령 · 보라와 흰색의 큐브',
      desc: '차원의 틈을 지키는 정령. 말버릇은 "네모!".',
      cutins: ['네모네모!', '스퀘어 웨이브!', '융합!'],
      win: '네모! 인정!', lose: '네모… 아직이다!',
      skills: [
        { id: 'square', name: '네모네모!', cost: 40, desc: '빈 칸을 네모로 채워 줄을 만든다' },
        { id: 'guard', name: '네모 실드!', cost: 70, desc: '실드를 두 겹 만들어 방해를 막는다' }
      ]
    }
  ];
  const BY = {};
  CHARS.forEach(function (c) { BY[c.id] = c; });
  const PIC = {};
  CHARS.forEach(function (c) { PIC[c.id] = ART[c.id] || PORTRAITS[c.id](); });
  const PIC_FULL = {};
  CHARS.forEach(function (c) { PIC_FULL[c.id] = ART_FULL[c.id] || PIC[c.id]; });

  /* ══════════════════════════════════════════════════════════
     층별 배경 — SVG 장면
     ══════════════════════════════════════════════════════════ */
  function bgSchool() {
    const d = lg('skSky', '#CFEEFF', '#8CC8F0', 0, 0, 0, 1) + lg('skWall', '#F6E7CF', '#E2C49E') +
      lg('skFloor', '#A07850', '#6A4A2E') + lg('skDesk', '#F0D3A8', '#C79A62');
    function windowPane(x, y, w, h) {
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="url(#skSky)" stroke="#FBF6EA" stroke-width="7"/>' +
        '<circle cx="' + (x + w * .62) + '" cy="' + (y + h * .3) + '" r="' + (w * .1) + '" fill="#FFFDF2" opacity=".9"/>' +
        '<path d="M' + (x + w * .12) + ' ' + (y + h * .72) + 'q' + (w * .2) + ' -' + (h * .18) + ' ' + (w * .4) + ' 0t' + (w * .4) + ' 0" stroke="#7FBF7A" stroke-width="5" fill="none" opacity=".8"/>' +
        '<path d="M' + (x + w / 2) + ' ' + y + 'v' + h + 'M' + x + ' ' + (y + h / 2) + 'h' + w + '" stroke="#FBF6EA" stroke-width="6"/>';
    }
    let desk = '';
    for (let r = 0; r < 3; r++) {
      const y = 640 + r * 92, w = 252 - r * 26, x = 215 - w / 2;
      desk += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="16" rx="6" fill="url(#skDesk)" stroke="#A87A46" stroke-width="3"/>' +
        '<rect x="' + (x + w - 26) + '" y="' + (y + 16) + '" width="12" height="58" rx="4" fill="#9A7448"/>' +
        '<rect x="' + (x + 18) + '" y="' + (y + 16) + '" width="12" height="58" rx="4" fill="#9A7448"/>' +
        '<rect x="' + (x + w / 2 - 30) + '" y="' + (y - 24) + '" width="56" height="26" rx="3" fill="#FFFDF4" stroke="#C9B08A" stroke-width="2" transform="rotate(-3 ' + (x + w / 2) + ' ' + (y - 12) + ')"/>' +
        '<path d="M' + (x + w / 2 - 22) + ' ' + (y - 13) + 'h30M' + (x + w / 2 - 22) + ' ' + (y - 6) + 'h20" stroke="#B9A88A" stroke-width="1.6"/>' +
        '<rect x="' + (x + w / 2 - 34) + '" y="' + (y + 74) + '" width="66" height="12" rx="5" fill="#8A5F38"/>';
    }
    return svg(430, 932,
      '<rect width="430" height="932" fill="url(#skWall)"/>' +
      '<rect x="0" y="0" width="430" height="70" fill="#F4E9D6"/>' +
      '<rect x="0" y="70" width="430" height="12" fill="#C9AE86"/>' +
      '<rect x="0" y="540" width="430" height="20" fill="#C9AE86"/>' +
      '<rect x="0" y="560" width="430" height="372" fill="url(#skFloor)"/>' +
      windowPane(22, 120, 92, 190) +
      windowPane(316, 120, 92, 190) +
      /* 칠판 */
      '<rect x="130" y="118" width="170" height="196" rx="8" fill="#2F5C46" stroke="#A87A46" stroke-width="8"/>' +
      '<path d="M146 150h138M146 176h104M146 202h128M146 228h82" stroke="rgba(255,255,255,.42)" stroke-width="3" stroke-linecap="round"/>' +
      '<text x="146" y="140" font-size="13" font-weight="900" fill="#EAF7E4" font-family="system-ui, sans-serif">오늘의 목표</text>' +
      '<rect x="124" y="314" width="182" height="12" rx="4" fill="#A87A46"/>' +
      /* 창밖 광선 */
      '<path d="M22 150L330 560h-90L22 300z" fill="#FFF8DC" opacity=".18"/>' +
      '<path d="M408 150L210 560h-70L408 300z" fill="#FFF8DC" opacity=".13"/>' +
      '<rect x="0" y="330" width="430" height="14" fill="#D8BC92" opacity=".7"/>' +
      desk +
      '<rect x="0" y="870" width="430" height="62" fill="#3E2A18" opacity=".45"/>',
      d);
  }

  function bgPrimp() {
    const d = lg('ppSky', '#FFD6F0', '#A8E8FF', 0, 0, 0, 1) + lg('ppHill', '#B8E86A', '#5FA83E') +
      lg('ppHill2', '#D8F79A', '#8CCB5A') + lg('ppHouse', '#FFB8D8', '#E86AA8');
    let houses = '';
    const hs = [[22, 516, 122, 168, '#FFB86B', '#E8683C'], [168, 498, 96, 186, '#9AD8FF', '#3E8AE0'], [286, 530, 118, 154, '#FFC2E0', '#D860A8']];
    hs.forEach(function (h) {
      const cx = h[0] + h[2] / 2;
      houses += '<rect x="' + h[0] + '" y="' + h[1] + '" width="' + h[2] + '" height="' + h[3] + '" rx="10" fill="' + h[4] + '" stroke="#FFFFFF" stroke-width="4"/>' +
        '<path d="M' + (h[0] - 18) + ' ' + h[1] + ' L' + cx + ' ' + (h[1] - 70) + ' L' + (h[0] + h[2] + 18) + ' ' + h[1] + ' Z" fill="' + h[5] + '" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/>' +
        '<circle cx="' + cx + '" cy="' + (h[1] + 58) + '" r="20" fill="#FFF9E8" stroke="' + h[5] + '" stroke-width="4"/>' +
        '<path d="M' + (cx - 10) + ' ' + (h[1] + 58) + 'h20M' + cx + ' ' + (h[1] + 48) + 'v20" stroke="' + h[5] + '" stroke-width="3"/>' +
        '<rect x="' + (cx - 18) + '" y="' + (h[1] + h[3] - 54) + '" width="36" height="54" rx="18" fill="#FFF6E0" stroke="' + h[5] + '" stroke-width="3"/>' +
        '<circle cx="' + (cx + 10) + '" cy="' + (h[1] + h[3] - 26) + '" r="3" fill="' + h[5] + '"/>';
    });
    let stars = '';
    for (let i = 0; i < 26; i++) {
      const x = (i * 97) % 420 + 5, y = (i * 61) % 300 + 40;
      stars += '<path d="M' + x + ' ' + y + 'l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#FFF6B8" opacity="' + (0.4 + (i % 3) * 0.2) + '"/>';
    }
    const sign =
      '<g transform="translate(214 452)">' +
      '<rect x="-3" y="-60" width="6" height="66" fill="#8A5A2A"/>' +
      '<rect x="-58" y="-96" width="116" height="40" rx="10" fill="#FFF6E0" stroke="#D860A8" stroke-width="4"/>' +
      '<text x="0" y="-70" font-size="18" font-weight="900" text-anchor="middle" fill="#D860A8" font-family="system-ui, sans-serif">MAGIC</text>' +
      '</g>';
    return svg(430, 932,
      '<rect width="430" height="932" fill="url(#ppSky)"/>' +
      stars +
      '<path d="M-20 470q120-140 240-40t230 20v500H-20z" fill="url(#ppHill)"/>' +
      '<path d="M-20 620q150-120 280-20t190 10v340H-20z" fill="url(#ppHill2)"/>' +
      '<path d="M30 560a190 190 0 0 1 380 0" stroke="#FFB8D8" stroke-width="12" fill="none" opacity=".55"/>' +
      '<path d="M60 560a160 160 0 0 1 320 0" stroke="#FFE066" stroke-width="10" fill="none" opacity=".5"/>' +
      houses + sign,
      d);
  }

  function bgTetship() {
    const d = lg('ttWall', '#1A2748', '#0A1024') + rg('ttGlow', '#7FD8FF', '#1E4A8A', '#0A1428') +
      lg('ttFloor', '#233A66', '#0A1226');
    let stars = '';
    for (let i = 0; i < 70; i++) {
      const x = (i * 73) % 420, y = (i * 157) % 500;
      stars += '<circle cx="' + x + '" cy="' + y + '" r="' + (0.6 + (i % 4) * 0.6) + '" fill="#DFF6FF" opacity="' + (0.35 + (i % 5) * 0.13) + '"/>';
    }
    let console_ = '';
    for (let i = 0; i < 5; i++) {
      const x = 20 + i * 82;
      console_ += '<rect x="' + x + '" y="660" width="70" height="54" rx="8" fill="#16223E" stroke="#3E8AE0" stroke-width="2"/>' +
        '<circle cx="' + (x + 18) + '" cy="678" r="4" fill="#7FD8FF"/><circle cx="' + (x + 34) + '" cy="678" r="4" fill="#FFE066"/>' +
        '<rect x="' + (x + 10) + '" y="690" width="50" height="6" rx="3" fill="#2C6BE0" opacity=".8"/>';
    }
    return svg(430, 932,
      '<rect width="430" height="932" fill="url(#ttWall)"/>' +
      /* 함교 뷰포트 */
      '<rect x="26" y="120" width="378" height="380" rx="40" fill="#050A18" stroke="#4A7AC8" stroke-width="7"/>' +
      '<rect x="38" y="132" width="354" height="356" rx="32" fill="url(#ttGlow)"/>' +
      stars +
      '<path d="M110 330a64 64 0 1 0 128 0 30 30 0 0 0-128 0z" fill="#8FD8A8" opacity=".9"/>' +
      '<ellipse cx="174" cy="330" rx="92" ry="18" fill="none" stroke="#FFE0A0" stroke-width="7" transform="rotate(-16 174 330)" opacity=".85"/>' +
      '<rect x="38" y="132" width="354" height="356" rx="32" fill="url(#ttGlow)" opacity=".18"/>' +
      /* 천장 조명 */
      '<path d="M0 40h430v18H0z" fill="#2C4A80"/><path d="M60 58v34M215 58v28M370 58v34" stroke="#3E8AE0" stroke-width="5"/>' +
      '<rect x="40" y="92" width="60" height="10" rx="5" fill="#B8F0FF" opacity=".8"/><rect x="185" y="86" width="60" height="10" rx="5" fill="#B8F0FF" opacity=".8"/><rect x="340" y="92" width="60" height="10" rx="5" fill="#B8F0FF" opacity=".8"/>' +
      /* 바닥 */
      '<path d="M0 560h430v372H0z" fill="url(#ttFloor)"/>' +
      '<path d="M215 560L40 932h350z" fill="#1A2E52" opacity=".8"/>' +
      '<path d="M215 560L40 932M215 560L390 932M215 560v372" stroke="#4A7AC8" stroke-width="2" opacity=".5"/>' +
      console_,
      d);
  }

  function bgFusion() {
    const d = rg('fuBg', '#7A3AA8', '#341A5E', '#0A0618') + lg('fuPink', '#FF9BD8', '#A24AC8') + lg('fuBlue', '#9FD8FF', '#3E7BE0');
    let stars = '';
    for (let i = 0; i < 90; i++) {
      const x = (i * 89) % 430, y = (i * 137) % 932;
      stars += '<circle cx="' + x + '" cy="' + y + '" r="' + (0.5 + (i % 4) * 0.55) + '" fill="#FFF" opacity="' + (0.2 + (i % 5) * 0.14) + '"/>';
    }
    let shapes = '';
    const sq = [[70, 240, 44, -14], [330, 180, 34, 22], [370, 430, 52, -8], [60, 520, 30, 14], [300, 700, 40, 30], [110, 760, 34, -20]];
    sq.forEach(function (s, i) {
      shapes += '<rect x="' + (s[0] - s[2] / 2) + '" y="' + (s[1] - s[2] / 2) + '" width="' + s[2] + '" height="' + s[2] + '" rx="' + (s[2] / 5) + '" fill="' + (i % 2 ? 'url(#fuPink)' : 'url(#fuBlue)') + '" opacity=".5" stroke="#FFFFFF" stroke-width="2" transform="rotate(' + s[3] + ' ' + s[0] + ' ' + s[1] + ')"/>';
    });
    return svg(430, 932,
      '<rect width="430" height="932" fill="url(#fuBg)"/>' +
      stars +
      /* 나선 은하 */
      '<g opacity=".55" transform="translate(215 430)">' +
      '<path d="M0 0c60-30 140-10 150 60s-60 130-150 120-140-80-100-150S-40 20 0 0z" fill="none" stroke="#FFB8F0" stroke-width="16" stroke-linecap="round"/>' +
      '<path d="M0 0c40-50 130-40 150 20s-50 100-130 90" fill="none" stroke="#9FD8FF" stroke-width="10" stroke-linecap="round" opacity=".8"/>' +
      '</g>' +
      shapes +
      /* 두 세계의 문 */
      '<g transform="translate(215 300)">' +
      '<ellipse cx="0" cy="0" rx="120" ry="150" fill="none" stroke="#FF9BD8" stroke-width="3" opacity=".7"/>' +
      '<ellipse cx="0" cy="0" rx="96" ry="126" fill="none" stroke="#9FD8FF" stroke-width="2" opacity=".6"/>' +
      '<circle cx="-28" cy="-10" r="14" fill="#FF7A86" opacity=".9"/><circle cx="-4" cy="18" r="14" fill="#7AB8FF" opacity=".9"/>' +
      '<rect x="14" y="-46" width="20" height="20" rx="4" fill="#7FD8FF" opacity=".9"/>' +
      '<path d="M-60-60C-30-10 30-10 60-60" stroke="#FFF0A0" stroke-width="2" fill="none" opacity=".8"/>' +
      '</g>' +
      /* 바닥 */
      '<path d="M0 700h430v232H0z" fill="#1A0E30" opacity=".55"/>' +
      '<path d="M0 700h430" stroke="#C89AF0" stroke-width="2" opacity=".6"/>' +
      '<path d="M215 700L40 932h350z" fill="#2A1650" opacity=".5"/>' +
      '<path d="M215 700L40 932M215 700L390 932" stroke="#A87AF0" stroke-width="1.5" opacity=".4"/>',
      d);
  }

  const TIERS = [
    {
      id: 'school', name: '스즈란 중학교', sub: '1~5층 · 교실과 운동장',
      tone: '#FFC98A', ink: '#5A3A20', from: 1, to: 5, bg: bgSchool
    },
    {
      id: 'primp', name: '프림프 타운', sub: '6~10층 · 마법 마을',
      tone: '#FFB8D8', ink: '#5A2040', from: 6, to: 10, bg: bgPrimp
    },
    {
      id: 'tetship', name: '테트 호 함교', sub: '11~15층 · 우주선 함교',
      tone: '#8FD8FF', ink: '#0A2038', from: 11, to: 15, bg: bgTetship
    },
    {
      id: 'fusion', name: '차원 융합 공간', sub: '16~20층 · 마르와 스퀘어스',
      tone: '#D8A8FF', ink: '#2A0A3A', from: 16, to: 20, bg: bgFusion
    }
  ];
  const TIER_BY = {}, TIER_BG = {};
  TIERS.forEach(function (t) { TIER_BY[t.id] = t; TIER_BG[t.id] = t.bg(); });

  /* ══════════════════════════════════════════════════════════
     20층 스토리 — 층마다 룰·상대·만담 컷신
     ══════════════════════════════════════════════════════════ */
  const RULES = [
    { id: 'vs', name: 'VS', full: 'VS 대전', desc: '뿌요와 테트로미노를 섞어 방해 블록을 주고받아요' },
    { id: 'swap', name: '스왑', full: '스왑 (25초 교대)', desc: '25초마다 뿌요 판 ↔ 테트리스 판이 자동으로 바뀌어요' },
    { id: 'skill', name: '스킬 배틀', full: '스킬 배틀', desc: 'HP·MP 게이지와 캐릭터 고유 스킬로 겨루는 RPG형 대전' },
    { id: 'party', name: '파티', full: '파티', desc: '아이템 블록을 터뜨려 반사·폭발·가속 효과를 써요' }
  ];

  function L(who, text) { return [who, text]; }

  const STORY = [
    {
      no: 1, opp: 'amitie', rule: 'vs',
      pre: [L('amitie', '어라? 너도 이 빛이 보여? 책상이 둥둥 떠 있어!'), L('me', '뿌요 세계랑 테트리스 세계가 다시 붙으려는 것 같아.'), L('amitie', '그럼 이 몸이 먼저 시험해 볼게! 한 판 붙자!')],
      post: [L('amitie', '졌다아~ 너 진짜 강해!'), L('me', '저기 운동장 쪽에도 빛기둥이 보여. 가 보자.')]
    },
    {
      no: 2, opp: 'tee', rule: 'vs',
      pre: [L('tee', '테트 호 함장, 티다. 이 근처에서 차원 신호가 잡혀 조사하러 왔다.'), L('me', '우주선 함장님이 학교 운동장에 웬일이야?'), L('tee', '설명은 이긴 뒤에 하지. 블록으로 말해 주마.')],
      post: [L('tee', '…강하다. 단순한 사고가 아니야. 상공에 균열이 열리고 있어.'), L('me', '빛이 마을 쪽으로 흐르고 있어. 따라가 보자.')]
    },
    {
      no: 3, opp: 'arle', rule: 'party',
      pre: [L('arle', '바요엔! …어라? 내 마법이 블록이 됐어?'), L('me', '아르르! 여기 아이템 블록이 잔뜩 떠 있어.'), L('arle', '좋아, 아이템 블록으로 한 판! 카방클, 응원 부탁해!')],
      post: [L('arle', '카방클이 너한테 반했어. 마법으로도 못 이기겠는걸.'), L('me', '이 빛… 프림프 타운으로 이어지고 있어.')]
    },
    {
      no: 4, opp: 'ess', rule: 'swap',
      pre: [L('ess', '에스, 테트 호 항법사. 여기서부터 25초마다 판이 바뀌는 구역이야.'), L('me', '뿌요 판과 테트리스 판이 번갈아…? 해 볼게!'), L('ess', '적응 못 하면 바로 끝나. 시작한다.')],
      post: [L('ess', '계산대로야. 적응이 빠르네. 함교로 안내할게.'), L('me', '고마워. 학교에서 잠깐 쉬었다 갈게.')]
    },
    {
      no: 5, opp: 'mar', rule: 'skill',
      pre: [L('mar', '…여기 있었네. 두 세계를 다시 붙이려는 건 나야.'), L('me', '마르? 왜 그런 짓을?'), L('mar', '차원이 갈라진 채로는 아무도 행복하지 않아. 스킬 배틀로 증명해 봐.')],
      post: [L('mar', '…역시. 아직은 때가 아닌가 봐. 프림프 타운에서 기다릴게.'), L('me', '마르… 무슨 사정이 있는 거지?')]
    },
    {
      no: 6, opp: 'arle', rule: 'vs',
      pre: [L('arle', '여긴 프림프 타운! 마법 상점도 있어. 그런데 길이 뒤틀려 있어.'), L('me', '사탕 같은 집들이 공중에 떠 있어…!'), L('arle', '길을 열려면 나를 이겨야 해. 간다!')],
      post: [L('arle', '좋아, 길이 열렸어. 마르를 찾아가 줘.'), L('me', '마르가 여기 어딘가에 있겠지.')]
    },
    {
      no: 7, opp: 'amitie', rule: 'party',
      pre: [L('amitie', '여기까지 왔어? 이 구역은 아이템 블록이 더 많이 떠다녀!'), L('me', '반사 블록까지… 잘 써야겠어.'), L('amitie', '발파레! 한 방에 터뜨려 줄게!')],
      post: [L('amitie', '아이템 활용 최고! 넌 센스가 있어.'), L('me', '다음엔 어떤 규칙이 기다릴까.')]
    },
    {
      no: 8, opp: 'ess', rule: 'vs',
      pre: [L('ess', '이 구역 항법은 내가 맡을게. 판이 멀쩡할 때 승부하자.'), L('me', '고마워, 에스. 정면 승부!'), L('ess', '좋아. 좌표는 이미 계산해 뒀어.')],
      post: [L('ess', '함교 문이 열렸어. 티 함장이 기다리고 있어.'), L('me', '우주선까지… 점점 규모가 커지네.')]
    },
    {
      no: 9, opp: 'tee', rule: 'swap',
      pre: [L('tee', '여기서부터 중력이 흔들린다. 25초마다 판이 바뀌어.'), L('me', '두 세계의 규칙이 섞이는 거구나.'), L('tee', '테트리스로도 뿌요로도 이겨 봐.')],
      post: [L('tee', '훌륭해. 테트 호에 올라타. 우주에서 균열을 봐야 해.'), L('me', '함교에서 다시 만나!')]
    },
    {
      no: 10, opp: 'mar', rule: 'skill',
      pre: [L('mar', '프림프 타운도 흔들리고 있어. 내가 원한 게 이건데…'), L('me', '마르, 혼자 짊어지지 마. 같이 방법을 찾자.'), L('mar', '…그럼 스킬로 날 설득해 봐.')],
      post: [L('mar', '따뜻하네, 네 스킬은. …함교에서 다시 보자.'), L('me', '마르를 막는 게 아니라, 같이 멈추는 거야.')]
    },
    {
      no: 11, opp: 'tee', rule: 'vs',
      pre: [L('tee', '테트 호 함교다. 저 뷰포트 밖을 봐.'), L('me', '별들이 네모로 깨져서 떨어지고 있어!'), L('tee', '함교를 지키는 게 내 일. 한 판 받아 줘.')],
      post: [L('tee', '함교 방어 성공. 항로를 열었다.'), L('me', '이제 우주에서 차원 균열을 봐야 해.')]
    },
    {
      no: 12, opp: 'ess', rule: 'vs',
      pre: [L('ess', '궤도 계산 완료. 이 구간은 내가 상대할게.'), L('me', '에스의 계산은 정확하니까, 집중해서 갈게!'), L('ess', '정확함만으로는 못 이겨. 가자.')],
      post: [L('ess', '역시. 다음 구역은 중력이 두 배야.'), L('me', '중력이 두 배라… 규칙이 또 바뀌겠네.')]
    },
    {
      no: 13, opp: 'arle', rule: 'swap',
      pre: [L('arle', '우주에서 마법을 쓰다니, 신기하지? 25초마다 규칙이 바뀌어!'), L('me', '이번엔 뿌요로 시작이야. 침착하게!'), L('arle', '카방클, 가자!')],
      post: [L('arle', '카방클도 깜짝 놀랐어! 최고야.'), L('me', '이제 차원 융합 공간이 가까워.')]
    },
    {
      no: 14, opp: 'amitie', rule: 'party',
      pre: [L('amitie', '우주 아이템 블록은 반짝반짝! 터뜨리면 뭔가 나와!'), L('me', '아이템으로 흐름을 바꿔 보자!'), L('amitie', '이번엔 진심으로 갈게!')],
      post: [L('amitie', '이제 차원 융합 공간 문이 열려! 조심해!'), L('me', '문 너머에서 마르가 기다리고 있겠지.')]
    },
    {
      no: 15, opp: 'mar', rule: 'skill',
      pre: [L('mar', '여기까지 왔구나… 정말 막을 생각이야?'), L('me', '막는 게 아니라, 함께 멈추자는 거야.'), L('mar', '말로는 부족해. 스킬로 보여 줘.')],
      post: [L('mar', '…문이 열렸어. 스퀘어스가 기다리고 있어.'), L('me', '스퀘어스? 차원의 정령이라는 그…')]
    },
    {
      no: 16, opp: 'mar', rule: 'vs',
      pre: [L('mar', '차원 융합 공간. 두 세계가 겹쳐 보이는 곳이야.'), L('me', '뿌요 색과 블록이 한 화면에…!'), L('mar', '여기서 날 이기면, 진짜 이유를 말해 줄게.')],
      post: [L('mar', '…약속대로 말할게. 난 두 세계를 다시 잇는 관리자야.'), L('me', '그럼 지금 벌어지는 일은…?'), L('mar', '내가 통제하지 못했어. 스퀘어스가 폭주하고 있어.')]
    },
    {
      no: 17, opp: 'squares', rule: 'skill',
      pre: [L('squares', '네모네모! 차원의 틈을 지키는 정령, 스퀘어스다!'), L('me', '말을 하는 네모 정령?!'), L('squares', '스킬로 나를 시험해 봐, 네모!')],
      post: [L('squares', '네모! 강하다! 하지만 융합은 이미 시작됐다!'), L('me', '멈출 방법이 분명 있을 거야.')]
    },
    {
      no: 18, opp: 'mar', rule: 'swap',
      pre: [L('mar', '스퀘어스가 흥분했어. 25초마다 차원이 뒤집혀!'), L('me', '규칙이 바뀌어도 흐름은 읽을 수 있어.'), L('mar', '날 이겨서 스퀘어스를 진정시켜 줘!')],
      post: [L('mar', '좋아, 마지막 문이야. 스퀘어스의 진짜 힘을 봐.'), L('me', '준비됐어. 모두의 세계를 지킬 거야.')]
    },
    {
      no: 19, opp: 'squares', rule: 'party',
      pre: [L('squares', '아이템 블록은 차원의 파편! 모두 터뜨려 봐!'), L('me', '파편이 반사하고 가속해… 타이밍을 잡자!'), L('squares', '네모! 최종 시험이다!')],
      post: [L('squares', '네모… 재미있다! 최종 시험이다!'), L('me', '아직 끝나지 않았어. 마지막 한 판!')]
    },
    {
      no: 20, opp: 'squares', rule: 'skill',
      pre: [L('squares', '최종 시험! 두 세계를 하나로 만들 힘, 여기서 증명해!'), L('me', '난 세계를 없애지 않아. 이어서 더 즐겁게 만들 거야!'), L('squares', '좋은 대답이다! 네모네모, 간다!')],
      post: [L('squares', '네모! 인정한다! 두 세계는 이제 안전하게 이어졌다!'), L('mar', '고마워. 네 덕분에 두 세계가 함께 웃을 수 있게 됐어.'), L('me', '다음엔 다 같이 한 판 하자!')]
    }
  ];

  /* 층별 파생 값 */
  STORY.forEach(function (s) {
    const tier = TIERS.filter(function (t) { return s.no >= t.from && s.no <= t.to; })[0] || TIERS[0];
    s.tier = tier.id;
    s.tierName = tier.name;
    s.name = s.no + '층';
    s.desc = tier.name + ' · 난이도 ' + s.no + '/20';
    s.lv = s.no;
    s.atk = 1 + (s.no - 1) * 0.12;
    s.speed = 1 + (s.no - 1) * 0.05;
    s.opps = [s.opp];
    s.op = BY[s.opp];
  });

  window.PT2S = {
    CHARS: CHARS, BY: BY, byId: function (id) { return BY[id] || CHARS[0]; },
    pic: function (id) { return PIC[id] || PIC.ringo; },
    picFull: function (id) { return PIC_FULL[id] || PIC[id] || PIC.ringo; },
    RULES: RULES, ruleById: function (id) { return RULES.filter(function (r) { return r.id === id; })[0] || RULES[0]; },
    TIERS: TIERS, TIER_BY: TIER_BY,
    bg: function (tierId) { return TIER_BG[tierId] || TIER_BG.school; },
    STORY: STORY,
    tierOf: function (floor) { return TIERS.filter(function (t) { return floor >= t.from && floor <= t.to; })[0] || TIERS[0]; }
  };
})();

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
  const MISSION_KEY = 'pokestudy.pzmission.v1';
  function readMission() { try { return JSON.parse(localStorage.getItem(MISSION_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function writeMission(o) { try { localStorage.setItem(MISSION_KEY, JSON.stringify(o)); } catch (e) { } }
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
      '<button id="pzVibBtn">📳 진동 ' + (window.VIB && VIB.on('pz') ? '🔊 켜짐' : '🔇 꺼짐') + '</button>' +
      '</div>' +
      '<div class="dlg-acts">' +
      '<button id="pzExitBtn">💾 저장하고 나가기</button>' +
      '<button id="pzSaveBtn">🗒️ 저장</button>' +
      '<button id="pzBackupBtn">📤 저장 데이터 이동</button>' +
      '<button id="pzResetJ">🎒 재민이 뿌요&amp;테트리스 초기화</button>' +
      '<button id="pzResetM" style="background:linear-gradient(160deg,#F07361,#C0271A);color:#fff;border-color:#B2221A">🔑 마스터 뿌요&amp;테트리스 초기화</button>' +
      '<button id="pzCloseBtn">닫기</button>' +
      '</div></div>';
    document.body.appendChild(d);
    d.querySelector('#pzCloseBtn').addEventListener('click', function () { d.remove(); });
    /* 47차 — 기기 간 저장 데이터(파일·백업 코드) 창 */
    d.querySelector('#pzBackupBtn').addEventListener('click', function () { d.remove(); if (window.UI && UI.openBackup) UI.openBackup('export'); });
    ['bgm', 'sfx'].forEach(function (key) {
      const b = d.querySelector('#pz' + (key === 'bgm' ? 'Bgm' : 'Sfx') + 'Btn');
      if (!b) return;
      b.addEventListener('click', function () {
        const v = SND.setGameSound('pz', key, !SND.gameOn('pz', key));
        b.textContent = (key === 'bgm' ? '🎵 배경음 ' : '🔔 효과음 ') + (v ? '🔊 켜짐' : '🔇 꺼짐');
        if (window.UI && UI.toast) UI.toast((key === 'bgm' ? '🎵 배경음' : '🔔 효과음') + (v ? ' 켬' : ' 끔'));
      });
    });
    d.querySelector('#pzVibBtn').addEventListener('click', function () {
      const v = VIB.toggle('pz');
      this.textContent = '📳 진동 ' + (v ? '🔊 켜짐' : '🔇 꺼짐');
      if (window.UI && UI.toast) UI.toast('📳 진동 ' + (v ? '켬' : '끔'));
      if (v) VIB.play('pz', 'drop');
    });
    d.querySelector('#pzExitBtn').addEventListener('click', function () {
      window.PUZZLE.saveNow(); d.remove();
      try { if (window.CLOUD) CLOUD.push(true); } catch (e) { }
      if (window.UI) UI.toast('💾 저장했어요 — 게임 선택 화면으로 돌아갑니다');
      /* 저장하고 나가기: 진행을 저장한 뒤 3가지 게임 선택 화면으로 (하위 '나가기'는 게임 메인) */
      setTimeout(function () {
        if (window.NAV && NAV.home) NAV.home();
        else window.PUZZLE.quit();
      }, 200);
    });
    d.querySelector('#pzSaveBtn').addEventListener('click', function () { window.PUZZLE.saveNow(); d.remove(); });
    const PZ_KEYS = ['pokestudy.pzpref.v1', 'pokestudy.pzbest.v1', 'pokestudy.pzstory.v2', 'pokestudy.pzstory.v1', 'pokestudy.pzresume.v1', 'pokestudy.pzmission.v1'];
    const pzResetMem = function () { try { if (window.PUZZLE && PUZZLE.hardReset) PUZZLE.hardReset(); } catch (e) { } };
    d.querySelector('#pzResetJ').addEventListener('click', function () {
      d.remove();
      UI.confirmGameResetNs('jaemin', PZ_KEYS, { name: '뿌요&테트리스', onCurrent: pzResetMem, reload: true });
    });
    d.querySelector('#pzResetM').addEventListener('click', function () {
      d.remove();
      UI.confirmGameResetNs('master', PZ_KEYS, { name: '뿌요&테트리스', onCurrent: pzResetMem, reload: true });
    });
  }
  const DIFFS = [
    /* 낙하 간격(ms) — 아래 학습문제를 읽고 풀 수 있도록 예전보다 30~40% 느리게 잡았다 */
    /* 26차 — 전체 난이도를 한 단계씩 완만하게: 예전 '쉬움'=지금 '보통',
       새 '쉬움'은 더 느리게, '어려움'은 예전 '보통' 속도로 내렸다. */
    { id: 0, name: '쉬움', drop: 1750, ai: 4600, garbage: 1, desc: '아주 느린 낙하 · AI 실수 많음' },
    { id: 1, name: '보통', drop: 1250, ai: 3400, garbage: 2, desc: '느긋한 낙하 · AI 견제' },
    { id: 2, name: '어려움', drop: 900, ai: 2400, garbage: 3, desc: '기본 속도 · AI 맹공' }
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
        mode: pref.mode === 'solo' ? 'solo' : pref.mode === 'story' ? 'story' : pref.mode === 'time' ? 'time' : 'ai',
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
         22차 — 저장한 판(이어하기)까지 지우고, 빈 파일을 다시 만들지 않는다.
         65차 — 어느 저장 공간(재민이/마스터)인지 알리고, 그 저장 공간의 클라우드에서도 뿌요&테트리스만 지운다. */
      try {
        localStorage.removeItem(PREF_KEY);
        localStorage.removeItem(REC_KEY);
        localStorage.removeItem(STORY_KEY);
        localStorage.removeItem(STORY_KEY_OLD);
        localStorage.removeItem(RESUME_KEY);
      } catch (e) { }
      this.st = null; try { this.stopAll && this.stopAll(); } catch (e) { }
      this.setup = { mode: 'ai', diff: 1, opp: null };
      try { if (window.CLOUD && CLOUD.resetKeys) CLOUD.resetKeys(['pokestudy.pzpref.v1', 'pokestudy.pzbest.v1', 'pokestudy.pzstory.v2', 'pokestudy.pzstory.v1', 'pokestudy.pzresume.v1', 'pokestudy.pzmission.v1']); } catch (e) { }
      if (window.UI) UI.toast((window.PKNS ? PKNS.label() : '이 기기 저장') + '의 뿌요&테트리스를 초기화했습니다');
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
        '<button class="pz2-back" id="pzHelpTop" style="margin-left:6px" title="게임 방법 / 설명">❓</button>' +
        '<div class="pz2-title"><b>PUYO &amp; TETRIS 2S</b><small>' + esc(S.subject(this.sid).name) + ' · 20층 스토리 어드벤처</small></div>' +
        '<div class="pz2-score">' + best.score + '<small>BEST</small></div>' +
        '</div>' +
        '<div class="pz-setup">' +
        '<div class="pz-setup-title">게임 모드</div>' +
        '<div class="pz-modes">' +
        '<button class="pz-mode ' + (cfg.mode === 'ai' ? 'on' : '') + '" id="pzModeAi"><b>⚔️ 자유 대전</b><small>고른 캐릭터와 실시간 방해 블록 공방</small></button>' +
        '<button class="pz-mode ' + (cfg.mode === 'solo' ? 'on' : '') + '" id="pzModeSolo"><b>🏆 1인 기록</b><small>최고 점수·최고 연쇄에 도전</small></button>' +
        '<button class="pz-mode ' + (cfg.mode === 'story' ? 'on' : '') + '" id="pzModeStory"><b>🎖️ 20층 스토리</b><small>4개 세계 · 층마다 다른 룰과 만담</small></button>' +
        '<button class="pz-mode ' + (cfg.mode === 'time' ? 'on' : '') + '" id="pzModeTime"><b>⏱️ 2분 타임어택</b><small>2분 안에 2,400점 · 오늘의 미션 보상</small></button>' +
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
      if ($('#pzHelpTop')) $('#pzHelpTop').addEventListener('click', function () { SND.tap(); PUZ.showHelp(); });
      if ($('#pzModeTime')) $('#pzModeTime').addEventListener('click', function () { SND.tap(); PUZ.setup.mode = 'time'; writePref({ mode: 'time', diff: PUZ.setup.diff, opp: PUZ.setup.opp, kind: PUZ.setup.kind, rule: PUZ.setup.rule, chara: PUZ.setup.chara, storyRound: PUZ.setup.storyRound }); PUZ.renderSetup(); });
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
      this._helpResume = false;
      const staleCine = document.querySelector('#scr-puzzle .pz2-cine'); if (staleCine) staleCine.remove();
      const staleHelp = document.querySelector('#scr-puzzle .pz2-help'); if (staleHelp) staleHelp.remove();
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
        /* 41차 — 피버 게이지(0~100)·15초 피버·씨앗 조각, 필살기 게이지, 보스 특수블록, 타임어택 */
        feverG: 0, feverSeed: 0, seedPieces: 0, drops: 0, tickN: 0,
        ice: {}, bombs: [], bombT: 0, aiFreeze: 0, boss: false,
        taLeft: 0, taGoal: 0, taBest: 0, missionDone: false, timeMode: false,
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
      /* 🎁 오늘의 추가 미션 보상 'AI 실수 유발 UP' — 당일 하루(오늘 날짜)만 상대 AI가 실수를 더 많이 한다 */
      try { this.st.aiBonus = !!(this.st.mode === 'ai' && window.DAILY_BONUS && window.DAILY_BONUS.isActive('pz')); } catch (eDBz) { this.st.aiBonus = false; }
      /* 1:1 대전을 없앴으므로 친구 방이 열려 있어도 혼자(AI) 플레이한다. */
      this.st.items = Q.many(subject, 40, { tier: tier, tiers: tiers, hard: this.st.hard, hanjaLevel: S.state.hanjaLevel, gameId: 'puzzle' });
      this.st.next = this.makePiece(1);
      this.st.next2 = this.makePiece(2);
      /* 41차 — 스토리 보스층(마르·스퀘어스)은 얼음·시한폭탄 블록이 내려온다 */
      this.st.boss = isStory && (['mar', 'squares'].indexOf(oppId) >= 0);
      /* 41차 — 2분 타임어택 모드 */
      this.st.timeMode = cfg.mode === 'time';
      if (this.st.timeMode) {
        this.st.mode = 'solo';
        this.st.taLeft = 120000;
        this.st.taGoal = 2400;
        this.st.msg = '⏱️ 2분 타임어택! ' + this.st.taGoal + '점을 넘으면 미션 달성 보상!'; 
      }
      this.st.bombT = 14;
      this.nextItem();
      this.spawn();
      UI.go('puzzle');
      if (this.st.aiBonus) { try { UI.toast('🎁 오늘의 보상 — AI 실수 유발 UP! 오늘 하루 상대 AI가 실수를 더 많이 해요', 3600); } catch (eDBt) { } }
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
      st.fx = null; st.cutPending = false; st.cutShow = null;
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
      if (st.mode === 'ai') {
        const aiMs = DIFFS[st.diff].ai;
        this.aiTimer = setInterval(function () { self.aiStep(); }, aiMs);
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
      /* 41차 — 피버 중에는 두 번째 조각마다 '씨앗 조각' */
      st.piece.seed = false;
      if (st.fever > 0 && nx.kind === 'puyo') {
        st.seedPieces = (st.seedPieces || 0) + 1;
        if (st.seedPieces % 2 === 0) st.piece.seed = true;
      }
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
      if (hard) { try { window.VIB && VIB.play('pz', 'drop'); } catch (eV) { } }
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
      const wasSeed = !!(st.piece && st.piece.seed) && st.fever > 0;
      cells.forEach(function (c) { if (c.y >= 0) st.board[c.y * COLS + c.x] = c.v; });
      st.piece = null;
      /* 41차 — 씨앗 조각을 놓으면 3~5연쇄 계단이 보드에 놓이고, 그게 한 번에 터진다 */
      if (wasSeed) {
        this.feverLadder(3 + rnd(3));
        st.feverSeed = (st.feverSeed || 0) + 1;
      }
      this.resolve();
      /* 41차 — 보스층은 3조각마다 특수 블록이 떨어진다 */
      if (st.boss && st.pieces > 0 && st.pieces % 3 === 0) { try { this.addBossBlock(); } catch (e) { } }
      this.spawn();
      this.render();
    },

    /* ── 공용 보드 판정 (내 보드 / AI 보드) ─────────── */
    resolveBoard: function (board, fever, puyoOn, aux, rowOn) {
      const kindNow = this.activeKind();
      if (puyoOn == null) puyoOn = kindNow !== 'tetro';
      /* 2026-12-25 — 가로 한 줄 지우기는 테트리스 블록이 나오는 판에서만.
         순수 뿌요 판에서 뿌요가 우연히 한 줄을 채워 지워지고 그것이 공격 줄로 계산되던 문제를 고친다 */
      if (rowOn == null) rowOn = kindNow !== 'puyo';
      let total = 0, chain = 0, rows = 0, cleanRows = 0, guard = 0, items = [], iceBroken = 0, bombsDefused = 0;
      const cell = function (x, y) { return board[y * COLS + x]; };
      while (guard++ < 30) {
        let cleared = [];
        if (rowOn) for (let y = 0; y < ROWS; y++) {
          let full = true, garbageCells = 0;
          for (let x = 0; x < COLS; x++) {
            const v = cell(x, y);
            if (v < 0) { full = false; break; }
            if (v === 5) garbageCells++;
          }
          if (full) {
            rows++;
            /* 2026-12-25 — 방해(쓰레기) 블록이 섞인 줄은 지워도 상대 공격 줄로는 세지 않는다(상대의 방해를 치우는 것은 공격이 아님) */
            if (!garbageCells) cleanRows++;
            for (let x = 0; x < COLS; x++) cleared.push(y * COLS + x);
          }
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
        /* 41차 — 보스 특수 블록: 얼음(6)은 두 번 터뜨려야 깨지고, 시한폭탄(7)은 닿으면 제거된다.
           (칸 값: 6 얼음, 7 폭탄) */
        if (cleared.length) {
          const hit0 = {};
          cleared.forEach(function (k) { hit0[k] = 1; });
          const special = [];
          for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
            const v = board[y * COLS + x];
            if (v !== 6 && v !== 7) continue;
            const k = y * COLS + x;
            let touch = !!hit0[k];
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
              const nx = x + d[0], ny = y + d[1];
              if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS && hit0[ny * COLS + nx]) touch = true;
            });
            if (!touch) continue;
            if (v === 7) { special.push(k); bombsDefused++; }
            else {
              const cnt = ((aux && aux.ice && aux.ice[k]) || 0) + 1;
              if (aux && aux.ice) aux.ice[k] = cnt;
              if (cnt >= 2 || !aux) { special.push(k); iceBroken++; if (aux && aux.ice) delete aux.ice[k]; }
            }
          }
          special.forEach(function (k) { if (board[k] !== -1) { cleared.push(k); } });
        }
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
        /* 깨진 얼음·폭탄은 목록에서도 지운다 */
        if (aux && aux.bombs) aux.bombs = aux.bombs.filter(function (k) { return board[k] === 7; });
        if (aux && aux.ice) Object.keys(aux.ice).forEach(function (k) { if (+board[k] !== 6) delete aux.ice[k]; });
        for (let x = 0; x < COLS; x++) {
          const col = [];
          for (let y = ROWS - 1; y >= 0; y--) if (cell(x, y) >= 0) col.push(cell(x, y));
          for (let y = ROWS - 1, i = 0; y >= 0; y--, i++) board[y * COLS + x] = i < col.length ? col[i] : -1;
        }
      }
      return { chain: chain, gain: total, rows: rows, cleanRows: cleanRows, items: items, iceBroken: iceBroken, bombsDefused: bombsDefused };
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
      const aux = { ice: st.ice || (st.ice = {}), bombs: st.bombs || (st.bombs = []) };
      const r = this.resolveBoard(st.board, st.fever, null, aux);
      if (r.chain > 0) {
        try { window.VIB && VIB.play('pz', 'clear'); } catch (eV) { }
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
        this.feverAdd(10 + 6 * r.chain);
        st.bombs = st.bombs || [];
        S.addCoins(Math.max(1, Math.round(r.gain / 60)));
        S.addExp(Math.max(1, Math.round(r.gain / 80)));
        if (r.items && r.items.length) this.partyEffect(r.items);
        if (st.mode === 'ai') {
          /* 2026-12-25 — 내 공격 줄 계산: 2연쇄 이상의 연쇄(연쇄-1) + 방해 없이 지운 줄(cleanRows).
             · 1개만 터진 경우(1연쇄)·방해만 지운 경우는 공격이 아니다 */
          const rows = this.attackRowsOf(r);
          if (rows > 0) {
            /* 먼저 들어오던 상대의 방해를 내 공격으로 상쇄한다 */
            let send = rows, canceled = 0;
            if ((st.pending || 0) > 0) {
              canceled = Math.min(st.pending, send);
              st.pending -= canceled; send -= canceled;
              this.feverAdd(6 * canceled);
            }
            if (canceled > 0) st.msg = '🛡️ 상쇄! 방해 ' + canceled + '줄을 막았어요' + (send > 0 ? ' · 상대에게 ' + send + '줄!' : '');
            if (st.rule === 'skill') this.skillHit(rows, false);
            if (send > 0) this.attackAI(send);
          }
        }
      }
    },

    /* 2026-12-25 — 한 번의 정리 결과로 상대에게 보낼 공격 줄 수 (플레이어·AI 공용 규칙)
       · 2연쇄 이상: 연쇄 - 1 · 방해(쓰레기) 블록이 없는 깔끔한 줄 지우기: 지운 줄 수
       · 연쇄 1회짜리 한 번 터짐·순수 방해 치우기는 0줄 */
    attackRowsOf: function (r) {
      if (!r) return 0;
      const chainPart = r.chain > 1 ? r.chain - 1 : 0;
      const linePart = (r.cleanRows == null ? r.rows : r.cleanRows) || 0;
      if (!chainPart && !linePart) return 0;
      return chainPart + linePart;
    },

    /* ══════════ 41차 — 피버(FEVER) 모드 ══════════
       연쇄·상쇄·정답으로 게이지가 차면 15초 피버 타임.
       피버 동안에는 점수 2배(이미 resolveBoard 가 처리)이고,
       두 번째 조각마다 '씨앗 조각'이 내려오며, 그 조각을 놓으면
       3~5연쇄 계단(씨앗)이 보드에 놓여 한 번에 터진다(한 방 역전). */
    feverAdd: function (n) {
      const st = this.st;
      if (!st || st.over) return;
      if (st.fever > 0) return;               /* 피버 중에는 게이지를 다시 안 쌓는다 */
      st.feverG = Math.max(0, Math.min(100, (st.feverG || 0) + (n || 0)));
      if (st.feverG >= 100) this.startFever();
    },
    startFever: function () {
      const st = this.st;
      if (!st || st.over) return;
      try { window.VIB && VIB.play('pz', 'fever'); } catch (eV) { }
      st.fever = 15000;
      st.feverG = 0;
      st.feverSeed = 0;
      st.seedPieces = 0;
      st.msg = '🔥 피버 타임! 15초 동안 점수 2배 · 씨앗 조각으로 3~5연쇄! ';
      try { SND.combo && SND.combo(3); } catch (e) { }
      const ff = document.createElement('div'); ff.className = 'fever-flash'; document.body.appendChild(ff);
      setTimeout(function () { ff.remove(); }, 900);
    },
    /* 씨앗 계단 — 2열 계단: col0 에 같은 색 2개, col1 에 그 색 하나를 한 단씩 어긋나게
       쌓는다. 앞 색이 터져 내려앉으면 다음 색이 3개로 모이며 연쇄가 이어진다. */
    feverLadder: function (want) {
      const st = this.st;
      if (!st) return 0;
      const b = st.board;
      const colH = function (c) { let h = 0; for (let y = 0; y < ROWS; y++) if (b[y * COLS + c] >= 0) h = ROWS - y; return h; };
      const chainMax = Math.max(3, Math.min(5, want || 4));
      let pick = null;
      /* 바닥(yBase)에서 위로 한 단씩 올라가는 계단 — 아래 색이 터지면 위 색이 내려앉아 다음 연쇄 */
      for (let n = chainMax; n >= 3 && !pick; n--) {
        /* 필요한 높이: r0 ~ r(2n) → 2n+1 칸 */
        for (let c = 0; c + 1 < COLS; c++) {
          const h0 = colH(c), h1 = colH(c + 1);
          if (h0 !== h1) continue;
          const yBase = ROWS - 1 - h0;
          if (yBase - 2 * n < 0) continue;
          const score = n - Math.abs((c + 0.5) - COLS / 2) * 0.1;
          if (!pick || score > pick.score) pick = { c: c, yBase: yBase, n: n, score: score };
        }
      }
      if (!pick) {
        /* 자리가 없으면 가장 낮은 이웃 두 열의 위쪽을 조금 쓸어내고 놓는다 */
        let best = null;
        for (let c = 0; c + 1 < COLS; c++) {
          const h = Math.max(colH(c), colH(c + 1));
          if (!best || h < best.h) best = { c: c, h: h };
        }
        if (!best) return 0;
        const n = 3;
        const yBase = Math.max(2 * n, ROWS - 1 - Math.min(best.h, ROWS - 1 - 2 * n));
        for (const c of [best.c, best.c + 1]) for (let y = 0; y < ROWS - 1 - best.h; y++) b[y * COLS + c] = -1;
        pick = { c: best.c, yBase: yBase, n: n };
      }
      const used = [0, 1, 2, 3, 4];
      for (let i = used.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = used[i]; used[i] = used[j]; used[j] = t; }
      const c0 = pick.c, c1 = pick.c + 1, yB = pick.yBase;
      const put = function (c, row, v) { if (row >= 0 && row < ROWS && c >= 0 && c < COLS) b[row * COLS + c] = v; };
      for (let i = 0; i < pick.n; i++) {
        const col = used[i % used.length];
        /* r = 2i, 2i+1 (col0) · r = 0(첫 색) 또는 2i+2 (col1) — r 은 바닥에서 위로 */
        put(c0, yB - 2 * i, col);
        put(c0, yB - 2 * i - 1, col);
        put(c1, yB - (i === 0 ? 0 : 2 * i + 2), col);
      }
      st.msg = '🌱 씨앗 조각! ' + pick.n + '연쇄 계단이 놓였어요!';
      return pick.n;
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

    /* 스킬 배틀 — HP를 깎는 공격 (2026-12-25: 연쇄·줄 수에 따른 피해를 조금 완만하게: 8 ~ 30) */
    skillHit: function (n, toPlayer) {
      const st = this.st;
      if (!st || st.rule !== 'skill' || st.over) return;
      const dmg = Math.min(30, 4 + n * 4);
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
      try { window.VIB && VIB.play('pz', 'fever'); } catch (eV) { }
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
        case 'stop':
          /* 41차 — 상대 5초 정지 */
          st.aiFreeze = 5000;
          st.msg = '⏱️ 타임 스톱! ' + (st.oppName || '상대') + '가 5초 동안 멈춰요!';
          break;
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
        this.feverAdd(6 * blocked);       /* 41차 — 상쇄로도 피버 게이지 */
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
      /* 41차 — 보스층은 방해와 함께 얼음·시한폭탄도 올린다 */
      if (st.boss) { try { this.addBossBlock(); } catch (e) { } }
      try { if (window.VIB) VIB.play('pz', 'garbage'); else if (navigator.vibrate) navigator.vibrate(320); } catch (e) {}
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
      ai.pending = (ai.pending || 0) + rows;
      st.attackFx = 900;
      st.msg = '공격! ' + st.oppName + '에게 방해 블록 ' + rows + '줄!';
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
      /* 2026-12-25 — 여기서는 '나(플레이어)'의 패배가 아니라 **AI의 패배**다.
         (예전에는 내가 보낸 방해로 상대 보드가 넘치면 gameOver('me')가 불려 플레이어가 지는 버그가 있었다) */
      if (ai.board.slice(0, COLS).some(function (v) { return v >= 0; })) {
        ai.alive = false;
        this.gameOver('win');
      }
    },

    /* 🎁 당일 보상 'AI 실수 유발 UP' 수치 — 실수 확률 45% · 고르기 잡음 3배 · 머뭇거림 20% */
    AI_BONUS: { mistakeRate: 0.45, noiseMul: 3, hesitate: 0.2 },
    /* AI가 놓을 열 고르기 — 평소와 똑같은 점수 계산에, 보상이 켜진 날에는 실수(엉뚱한 열)와 큰 잡음을 더한다 */
    aiPickX: function (heights, piece, smart, bonusAi) {
      const aiBoard = (this.st && this.st.ai) ? this.st.ai.board : null;
      const maxX = COLS - (piece.kind === 'tetro' ? 2 : 0);
      if (bonusAi && Math.random() < this.AI_BONUS.mistakeRate) {
        /* 실수 — 가장 높이 쌓인 곳 옆(1~2칸)에 엉뚱하게 떨어뜨린다 */
        let worst = 0, wh = -1;
        for (let x = 0; x < maxX; x++) if (heights[x] > wh) { wh = heights[x]; worst = x; }
        const off = (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 2));
        return Math.max(0, Math.min(maxX - 1, worst + off));
      }
      let bestX = 2, bestScore = -1e9;
      const noiseMul = bonusAi ? this.AI_BONUS.noiseMul : 1;
      for (let x = 0; x < maxX; x++) {
        let sc = -heights[x] * 1.2 + Math.random() * (smart === 0 ? 5 : smart === 1 ? 2 : .4) * noiseMul;
        // 같은 색 이웃 보너스
        if (piece.kind === 'puyo' && aiBoard) {
          const bx = x, by = Math.min(ROWS - 1, heights[x] ? ROWS - heights[x] - 1 : ROWS - 1);
          [[1, 0], [-1, 0], [0, 1]].forEach(function (d) {
            const nx = bx + d[0], ny = by + d[1];
            if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) {
              const v = aiBoard[ny * COLS + nx];
              if (v === piece.a || v === piece.b) sc += 1.6;
            }
          });
        }
        if (sc > bestScore) { bestScore = sc; bestX = x; }
      }
      return Math.max(0, Math.min(maxX - 1, bestX));
    },
    /* 검증용 — 보상 켬/끔에 따라 AI가 고른 열의 분포(높은 열을 고르는 비율)를 잰다 */
    dailyBuffTest: function (bonusAi, heights, samples) {
      const hs = heights || [0, 0, 0, 0, 5, 5];
      const piece = { kind: 'puyo', a: 0, b: 1 };
      const out = { bonusAi: !!bonusAi, samples: samples || 80, bad: 0, picks: [] };
      let sum = 0;
      for (let i = 0; i < out.samples; i++) { const x = this.aiPickX(hs, piece, 1, !!bonusAi); out.picks.push(x); sum += hs[x]; if (hs[x] >= 5) out.bad++; }
      out.avgHeight = +(sum / out.samples).toFixed(2);
      out.badRate = +(out.bad / out.samples).toFixed(2);
      return out;
    },

    /* ── AI 시뮬레이션 ───────────────────────────────── */
    aiStep: function () {
      const st = this.st;
      if (!st || st.mode !== 'ai' || st.over || !st.ai.running) return;
      /* 41차 — 필살기 '타임 스톱' 으로 상대가 5초 멈춘다 */
      if (st.aiFreeze > 0) return;
      const ai = st.ai;
      if (!ai.alive) return;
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
      const smart = DIFFS[st.diff].id;
      /* 🎁 추가 미션 보상 'AI 실수 유발 UP'(당일 하루): 가끔 머뭇거리고(다음 차례에 두기) 엉뚱한 열에 둔다 */
      let bonusAi = false;
      try { bonusAi = !!(st.aiBonus && window.DAILY_BONUS && window.DAILY_BONUS.isActive('pz')); } catch (eDBx) { bonusAi = false; }
      if (bonusAi && Math.random() < this.AI_BONUS.hesitate) { st.ai.exprTimer = 500; st.msg = st.oppName + '이(가) 머뭇거려요…'; try { this.renderHud(); } catch (eDBh) { } return; }
      const bestX = this.aiPickX(heights, piece, smart, bonusAi);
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
        /* 2026-12-25 — AI도 플레이어와 같은 공격 규칙: 2연쇄 이상·방해 없는 줄 지우기만 공격한다.
           (예전에는 1개 터짐에도 max(1,..)로 방해를 보내고, 받은 방해 줄을 지운 것까지 공격 줄로 세어
            되돌려 보내는 바람에 상대가 한 것이 없는데도 공격이 쏟아졌다) */
        let rowsToSend = this.attackRowsOf(r) * (st.diff === 2 ? 2 : 1);
        /* 내가 보낸 방해가 아직 남아 있으면 AI의 공격으로 상쇄한다 */
        if (rowsToSend > 0 && (ai.pending || 0) > 0) {
          const canceled = Math.min(ai.pending, rowsToSend);
          ai.pending -= canceled; rowsToSend -= canceled;
          if (canceled > 0) st.msg = st.oppName + '이(가) 방해 ' + canceled + '줄을 상쇄했어요!';
        }
        if (rowsToSend > 0) {
          if (st.rule === 'skill') this.skillHit(rowsToSend, true);
          else {
            st.pending = (st.pending || 0) + rowsToSend;
            st.attackFx = 900;
            st.msg = st.oppName + '의 공격! 방해 블록 ' + rowsToSend + '줄이 온다! 문제를 맞히거나 연쇄로 상쇄하세요!';
            st.shake = 500;
          }
        }
        if (st.over) return;
      }
      /* 이번 차례에 받은 방해를 AI 보드에 올린다(상쇄되고 남은 줄만) */
      this.applyGarbageToAI();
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
      st.tickN = (st.tickN || 0) + 1;
      if (st.pending) { this.garbage(st.pending); st.pending = 0; }
      if (st.over) return;
      this.down(false);
      /* 41차 — 피버 15초: 점수 2배에 낙하도 조금 빨라진다 */
      if (st.fever > 0) {
        st.fever = Math.max(0, st.fever - step);
        if (st.fever === 0) { st.msg = '🔥 피버 타임 종료 — 연쇄로 다시 게이지를 모아요!'; }
        else if (st.tickN % 3 === 0) this.down(false);
      }
      /* 41차 — 2분 타임어택 */
      if (st.timeMode) {
        st.taLeft = Math.max(0, (st.taLeft || 0) - step);
        if (st.taLeft <= 0) { this.gameOver(st.score >= st.taGoal ? 'win' : 'lose'); return; }
      }
      /* 41차 — 시한폭탄 카운트다운: 못 치우면 3×3이 터지고 방해 1줄 */
      if (st.bombs && st.bombs.length) {
        st.bombT = (st.bombT || 14) - 1;
        if (st.bombT <= 0) this.bombExplode();
      }
      /* 41차 — 상대 5초 멈춤(필살기) */
      if (st.aiFreeze > 0) st.aiFreeze = Math.max(0, st.aiFreeze - step);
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
      st.smp = Math.min(st.smpMax, (st.smp || 0) + 0.35);
      /* 🎁 AI 실수 유발 UP 은 당일 보상 — 날짜가 바뀌면 이 판에서도 저절로 꺼진다 */
      if (st.mode === 'ai') { try { const _ab = !!(window.DAILY_BONUS && window.DAILY_BONUS.isActive('pz')); if (st.aiBonus !== _ab) st.aiBonus = _ab; } catch (eDBk) { } }
      this.render();
    },

    /* ══════════ 41차 — 보스 특수 블록(얼음·시한폭탄) ══════════ */
    addBossBlock: function (kind) {
      const st = this.st;
      if (!st) return false;
      const spots = [];
      for (let y = 0; y < 4; y++) for (let x = 0; x < COLS; x++) if (st.board[y * COLS + x] < 0) spots.push(y * COLS + x);
      if (!spots.length) return false;
      const k = spots[rnd(spots.length)];
      const v = kind || (Math.random() < 0.6 ? 6 : 7);
      st.board[k] = v;
      st.ice = st.ice || {};
      if (v === 7) { st.bombs.push(k); st.bombT = 14; }
      else st.ice[k] = 0;              /* 얼음: 맞은 횟수 0부터 — 두 번 맞아야 깨진다 */
      st.msg = v === 7 ? '💣 시한폭탄! 14번 안에 치우지 않으면 터져요!' : '❄️ 얼음 블록! 두 번 터뜨려야 깨져요';
      return true;
    },
    bombExplode: function () {
      const st = this.st;
      if (!st || !st.bombs || !st.bombs.length) return;
      st.bombs.forEach(function (k) {
        const cx = k % COLS, cy = Math.floor(k / COLS);
        for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) {
          if (x >= 0 && x < COLS && y >= 0 && y < ROWS) st.board[y * COLS + x] = -1;
        }
      });
      st.bombs = [];
      st.bombT = 0;
      st.shake = 700;
      st.score = Math.max(0, st.score - 200);
      st.msg = '💥 시한폭탄이 터졌어요! (−200점, 방해 1줄)';
      try { SND.wrong && SND.wrong(); } catch (e) { }
      this.garbage(1);
    },

    /* ══════════ 41차 — 보상을 실제 게임에 바로 반영 ══════════
       포코피아(POKO.grant)·바이올렛(VIO.grant)의 실제 코인·가방에 넣고 저장까지 한다.
       (임시 변수에만 쌓여 적용이 빠지는 일이 없게) */
    grantRewards: function (coins, items, why) {
      const out = { why: why || '', coins: coins | 0, items: items || [], store: null, poko: null, vio: null };
      try { S.addCoins(coins | 0); if (S.save) S.save(); out.store = true; } catch (e) { out.store = String(e && e.message || e); }
      try { if (window.POKO && POKO.grant) out.poko = POKO.grant(coins | 0, items || []); } catch (e) { out.poko = { err: String(e && e.message || e) }; }
      try { if (window.VIO && VIO.grant) out.vio = VIO.grant(coins | 0, items || []); } catch (e) { out.vio = { err: String(e && e.message || e) }; }
      this.lastGrant = out;
      return out;
    },
    /* 오늘의 미션 — 하루 한 번. 한 판에서 3연쇄 이상(또는 타임어택 달성) */
    dailyMission: function () {
      const d = new Date();
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      const got = readMission();
      return { key: key, done: got.key === key && !!got.done, chain: 3, coins: 200, item: { name: '상처약', icon: '💊', n: 2 } };
    },
    dailyCheck: function (st) {
      if (!st || !st.over) return null;
      const m = this.dailyMission();
      if (m.done) return null;
      const hit = (st.maxChain || 0) >= m.chain || (st.timeMode && st.result === 'win');
      if (!hit) return null;
      writeMission({ key: m.key, done: true });
      st.missionDone = true;
      const r = this.grantRewards(m.coins, [m.item], '오늘의 미션');
      try { UI.toast('🎯 오늘의 미션 달성! +' + m.coins + '코인 · ' + m.item.name + ' ' + m.item.n + '개'); } catch (e) { }
      return r;
    },

    gameOver: function (who) {
      const st = this.st;
      if (!st || st.over) return;
      st.over = true;
      st.ended = true;
      st.result = who;
      writeResume(null);   /* 끝난 판은 저장해 둔 판에서 지운다 */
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
      /* 41차 — 2분 타임어택 달성 · 오늘의 미션 보상은 바로 두 게임(포코피아·바이올렛)에 반영 */
      if (st.timeMode && win) {
        st.taBest = Math.max(st.taBest || 0, st.score);
        this.grantRewards(300, [{ name: '몬스터볼', icon: '⚪', n: 3 }], '타임어택 달성');
        try { UI.toast('⏱️ 타임어택 달성! +300코인 · 몬스터볼 3개 (포코피아·바이올렛에 바로 반영)'); } catch (e) { }
      }
      try { this.dailyCheck(st); } catch (e) { }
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
        /* 41차 — 정답으로 피버 게이지·필살기 게이지가 차오른다 */
        st.smp = Math.min(st.smpMax, (st.smp || 0) + 14);
        this.feverAdd(12);
        if (st.fever <= 0) st.msg = '✅ 정답! 피버 게이지 ' + Math.round(st.feverG || 0) + '% · 필살기 ' + Math.round(st.smp) + '%';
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
      /* 3단계-B — 뿌요&테트리스 문제도 공용 5×5 빙고·오답 복수전(fun81.v1)에 그대로 쌓는다 */
      try { if (window.FUN81) FUN81.onAnswer(it, !!good, '뿌요&테트리스'); } catch (eF81p) { }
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
      const bgUri = String(bgOf(tier.id) || '').replace(/'/g, '%27');
      node.innerHTML =
        '<div class="cine-amb" style="background-image:url(\'' + bgUri + '\')"></div>' +
        '<div class="cine-bg" style="background-image:url(\'' + bgUri + '\')"></div>' +
        '<div class="cine-shade"></div>' +
        '<div class="cine-top"><span class="tag" style="background:' + tier.tone + ';color:' + tier.ink + '">🎬 ' + esc(tier.name) + ' · ' + (st.floor || 1) + '층</span>' +
        '<button class="skip" id="cineSkip">건너뛰기 ▶</button></div>' +
        '<div class="cine-stage"><div class="cine-cast">' +
        '<div class="who me" data-who="' + me.id + '"><span class="pic" style="background-image:url(\'' + picFullOf(me.id) + '\')"></span><b>' + esc(me.name) + '</b></div>' +
        '<div class="who foe" data-who="' + other.id + '"><span class="pic" style="background-image:url(\'' + picFullOf(other.id) + '\')"></span><b>' + esc(other.name) + '</b></div>' +
        '</div></div>' +
        '<div class="cine-box"><b class="nm"></b><p class="tx"></p>' +
        '<span class="hint"><span class="pg"></span> · 화면을 누르면 계속 <b>▸</b></span></div>';
      const host = document.querySelector('.pz2-wrap') || document.body;
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      host.appendChild(node);
      let idx = 0;
      let finished = false;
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
        if (finished) return;
        finished = true;
        node.classList.add('out');
        setTimeout(function () { node.remove(); }, 220);
        if (done) done();
      }
      function next() {
        if (finished) return;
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
        /* 가로(낮은 화면)는 12칸까지 허용 — 방해 예고 칩이 두 줄이 돼도 보드가 무대 밖으로 나가지 않게 */
        if (c >= (window.innerWidth > window.innerHeight ? 12 : 18)) return Math.min(96, c);
      }
      if (wide) {
        /* 첫 렌더 어림 — 2026-12-25 배치(가로: 오른쪽 문제 기둥 48% · 세로: 아래 문제 카드)에 맞춰 */
        const land = window.innerWidth > window.innerHeight;
        const col2 = land ? Math.round(window.innerWidth * 0.48) : 0;
        const sideW = land ? (window.innerHeight <= 520 ? 230 : 170) : Math.min(220, Math.max(160, Math.round(window.innerWidth * 0.22)));
        const topH = land ? (window.innerHeight <= 520 ? 66 : 96) : 90;
        const bottom = land ? 0 : 330;
        const availH = window.innerHeight - topH - bottom;
        const availW = window.innerWidth - col2 - sideW - (land ? 50 : 64);
        const c = Math.floor(Math.min(availW / COLS, availH / ROWS));
        if (c >= 12) return Math.min(96, c);
      }
      const vw = Math.min(window.innerWidth || 390, 430);
      const side = 104;
      const byW = Math.floor((vw - side - 26) / COLS);
      /* 2026-12-24 — 폰도 실제 무대 높이에 맞춰 칸 크기를 정한다(문제 카드가 커져도 게임판이 잘리지 않게).
         문제 길이로 무대 높이가 1~2px 흔들려도 칸이 바뀌지 않도록 2px 단위로 내림. */
      let byH = 38;
      if (stage && stage.clientHeight > 140) {
        const csP = getComputedStyle(stage);
        const padY = (parseFloat(csP.paddingTop) || 0) + (parseFloat(csP.paddingBottom) || 0);
        byH = Math.floor((stage.clientHeight - padY - 24) / ROWS / 2) * 2;   /* 24 = 보드 아래 이름 한 줄 */
      } else {
        byH = Math.floor((window.innerHeight - 470) / ROWS);
      }
      return Math.max(18, Math.min(38, byW, byH));
    },

    render: function () {
      const st = this.st;
      if (!st) return;
      /* 2026-12-25 — 대화 컷신·도움말 창이 떠 있는 동안 화면을 다시 그려도(화면 회전·resize·타이머) 그 창을 지우지 않는다.
         (예전에는 컷신 중 화면을 돌리면 render 가 컷신을 통째로 지워 → 배틀이 시작되지 않은 채 멈췄다) */
      const keepCine = document.querySelector('#scr-puzzle .pz2-cine');
      const keepHelp = document.querySelector('#scr-puzzle .pz2-help');
      if (keepCine) keepCine.remove();
      if (keepHelp) keepHelp.remove();
      const cell = this.cellPx();
      const it = st.item;
      const isAi = st.mode === 'ai';
      const best = this.best || readBest();
      const me = charaOf(st.chara), foe = charaOf(st.oppChara);
      const ruleInfo = (T2 && T2.ruleById(st.rule)) || { name: st.rule, full: st.rule };
      const showSkills = (me.skills || []).length > 0;   /* 41차 — 룰과 상관없이 필살기 사용 */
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
      const modeLabel = st.story ? STORY[st.storyRound].name : st.timeMode ? '2분 타임어택' : isAi ? '자유 대전' : '1인 기록';
      const hpPct = Math.max(0, Math.min(100, st.hp / st.maxHp * 100));
      const aiHpPct = Math.max(0, Math.min(100, st.aiHp / (st.aiMaxHp || 100) * 100));
      const swapLeft = Math.ceil(Math.max(0, st.swapLeft) / 1000);
      const skillsHtml = (me.skills || []).map(function (k, i) {
        const can = st.smp >= k.cost && !st.over;
        return '<button class="pz-skill' + (can ? '' : ' off') + '" data-skill="' + i + '">' +
          '<b>' + esc(k.name) + '</b><small>게이지 ' + k.cost + '</small></button>';
      }).join('');

      $('#scr-puzzle').innerHTML =
        '<div class="pz2-wrap pz2-t-' + st.tierId + (st.fever > 0 ? ' fever' : '') + (st.shake > 0 ? ' shake' : '') + '">' +
        '<div class="pz2-bg" style="background-image:url(\'' + bgOf(st.tierId) + '\')"></div>' +
        '<div class="pz2-tint"></div>' +
        '<div class="pz2-top">' +
        '<button class="pz2-back" id="pzQuit" aria-label="나가기">‹</button>' +
        '<button class="pz2-back" id="pzSaveExit" aria-label="저장하고 나가기" title="저장하고 나가기">💾</button>' +
        '<button class="pz2-back" id="pzHelp" aria-label="게임 방법" title="게임 방법 / 설명">❓</button>' +
        '<button class="pz2-back pz-pause-btn" id="pzPause" aria-label="일시정지" title="일시정지 (⏸)">⏸️</button>' +
        '<div class="pz2-title"><b>PUYO &amp; TETRIS 2S</b><small>' + esc(st.tierName) + ' · ' + esc(modeLabel) +
        ' · ' + (isAi ? 'vs ' + esc(st.oppName) : '1인 기록') + ' · ' + DIFFS[st.diff].name + '</small></div>' +
        '<div class="pz2-score">' + st.score + '<small>' + (isAi ? 'SCORE' : 'BEST ' + best.score) + '</small></div>' +
        '</div>' +
        '<div class="pz2-chips">' +
        '<span class="pz-chip rule-' + st.rule + '">' + esc(ruleInfo.full || ruleInfo.name) + '</span>' +
        (st.aiBonus ? '<span class="pz-chip bonus">🎁 AI 실수 유발 UP</span>' : '') +
        (st.rule === 'swap' ? '<span class="pz-chip sw">' + (st.swapPhase === 'tetro' ? '◆ 테트리스 판' : '● 뿌요 판') + ' · ' + swapLeft + '초</span>' : '') +
        (st.rule === 'skill' ? '<span class="pz-chip">🛡️ 실드 ' + (st.shield || 0) + '</span>' : '') +
        (st.rule === 'party' ? '<span class="pz-chip">⭐ 보너스 · 💣 폭발 · 🪞 반사 · ⏩ 가속</span>' : '') +
        (st.timeMode ? '<span class="pz-chip">⏱️ ' + Math.ceil(st.taLeft / 1000) + '초 · 목표 ' + st.taGoal + '점</span>' : '') +
        (st.boss ? '<span class="pz-chip">👑 BOSS · ❄️얼음(2회) 💣폭탄</span>' : '') +
        ((st.pending || 0) > 0 ? '<span class="pz-chip" style="background:linear-gradient(90deg,rgba(255,90,90,.92),rgba(220,60,120,.92));border-color:#FFD0D0">⚠️ 방해 예고 ' + st.pending + '줄 — 문제 정답·연쇄로 상쇄!</span>' : '') +
        (st.fever > 0 ? '<span class="pz-chip">🔥 FEVER ' + Math.ceil(st.fever / 1000) + '초' + (st.piece && st.piece.seed ? ' · 🌱씨앗' : '') + '</span>' : '') +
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
        '<div class="pz2-stat"><span>CHAIN <b>' + st.maxChain + '</b></span><span>FEVER <b>' + (st.fever > 0 ? 'MAX' : Math.round(st.feverG || 0) + '%') + '</b></span>' +
        '<div class="pz2-fever"><i style="width:' + (st.fever > 0 ? 100 : (st.feverG || 0)) + '%"></i></div>' +
        '<div class="pz2-stat" style="margin-top:2px"><span>SKILL <b>' + Math.round(st.smp || 0) + '%</b></span></div>' +
        '<div class="pz2-fever skillg"><i style="width:' + Math.min(100, st.smp || 0) + '%"></i></div></div>' +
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
        '<div class="pz2-bottom' + (it && !st.over ? ' has-q' : '') + '">' +
        (showSkills && skillsHtml ? '<div class="pz2-skills">' + skillsHtml + '</div>' : '') +
        (st.partyFx > 0 && st.partyLog ? '<div class="pz2-partylog">' + esc(st.partyLog) + '</div>' : '') +
        '<div class="pz2-ctrls">' +
        '<button data-pz="left">◀</button><button data-pz="down">▼</button><button data-pz="right">▶</button>' +
        '<button class="drop" data-pz="drop">⤓</button><button data-pz="rot">↻</button><button data-pz="hold">▣</button>' +
        '</div>' +
        (it && !st.over ? '<div class="pz2-quiz">' +
          '<div class="qh"><b>' + esc(st.subject === 'mix' ? (it.subjectName || '전과목') : '문제') + '</b><span>' + fmtMath(it.q) + '</span></div>' +
          '<div class="bq-opts' + (it.opts.length > 4 ? ' q5' : '') + (it.opts.some(function (o) { return String(o).length >= 26; }) ? ' long' : '') + '" id="pzOpts">' + it.opts.map(function (o, i) {
            return '<button class="bq-opt" data-i="' + i + '"><span>' + fmtMath(o) + '</span></button>';
          }).join('') + '</div></div>' : '') +
        '</div>' +
        (st.over ? this.endOverlay(best) : '') +
        '</div>';

      /* 화면에 그려진 뒤의 실제 무대 크기로 다시 계산해 보드를 꽉 채운다 */
      this.drawBoard(this.cellPx() || cell);
      if (isAi) this.renderAiBoard();
      /* 다시 그린 무대 위에 컷신·도움말 창을 그대로 되돌려 놓는다 */
      if (keepCine || keepHelp) {
        const nw = $('#scr-puzzle .pz2-wrap') || $('#scr-puzzle');
        if (nw) { if (keepCine) nw.appendChild(keepCine); if (keepHelp) nw.appendChild(keepHelp); }
      }
      this.bindGame();
      /* 49차 — 일시정지 중 화면을 다시 그렸으면 일시정지 막을 다시 올린다 */
      if (this._paused) { try { this.showPause(); } catch (e) { } }
      if (st.cutPending) { st.cutPending = false; this.skillCut(); }
      if (st.fx) setTimeout(function () { if (PUZ.st) { PUZ.st.fx = null; PUZ.render(); } }, 820);
      if (window.TK) TK.render();
    },

    /* ══════════ 41차 — ❓ 게임 방법 / 설명 모달 ══════════ */
    showHelp: function () {
      const old = document.querySelector('.pz2-help');
      if (old) old.remove();
      /* 2026-12-25 — 도움말을 읽는 동안에는 낙하·AI 타이머를 멈춘다(읽는 사이에 공격받아 지지 않게). 닫으면 이어서 진행 */
      if (this.st && !this.st.over && this.st.running) {
        this._helpResume = true;
        try { this.stopAll(); } catch (e) { }
      }
      const me = charaOf((this.st && this.st.chara) || (this.setup && this.setup.chara) || 'ringo');
      const skills = (me.skills || []).map(function (k) { return '<li><b>' + esc(k.name) + '</b> — ' + esc(k.desc) + ' <small>(게이지 ' + k.cost + ')</small></li>'; }).join('');
      const box = document.createElement('div');
      box.className = 'pz2-help';
      box.innerHTML =
        '<div class="hp-card">' +
        '<div class="hp-top"><b>❓ 게임 방법 · 설명</b><button class="hp-x" id="pzHelpX">닫기 ✕</button></div>' +
        '<div class="hp-body">' +
        '<h4>🎮 조작법</h4><p>◀ ▼ ▶ 이동 · <b>⤓</b> 즉시 낙하 · <b>↻</b> 회전 · <b>▣</b> 홀드(조각 바꾸기)<br>키보드 ← → ↓ · Space(즉시) · Z(회전) · C(홀드)</p>' +
        '<h4>🧩 기본 규칙</h4><p>뿌요는 같은 색 <b>3개 이상</b> 붙이면 터지고, 테트리스는 가로 한 줄을 채우면 지워져요. 한 번에 여러 번 터지면 <b>연쇄</b>가 되어 상대에게 방해 블록을 보내요. <b>2연쇄 이상</b>이나 <b>방해 블록이 없는 줄</b>을 지우면 상대에게 방해 블록이 가고, 상대의 <b>⚠️ 방해 예고</b>가 뜬 동안 문제를 맞히거나 연쇄·줄 지우기로 공격하면 그만큼 <b>상쇄</b>돼요.</p>' +
        '<h4>📚 과목 선택 · 학습 문제</h4><p>게임 랜드에서 <b>뿌요&amp;테트리스</b>를 고르면 <b>국어·영어·수학·사회·과학·역사·한자</b> 7과목 중 하나를 골라 시작해요(한자는 급수 선택). 고른 과목 문제가 학년·난이도에 맞춰 나오고, <b>같은 문제는 그날 다른 게임에서도 다시 나오지 않아요</b>(4게임 공용 · 14일 비중복). 아래 문제를 맞히면 상대를 공격하고 필살기 게이지가 올라요. 틀리면 방해 블록이 한 줄 올라옵니다.</p>' +
        '<h4>🔥 피버(FEVER) 타임</h4><p>연쇄·상쇄·정답으로 게이지가 <b>100%</b> 차면 <b>15초 피버</b>가 시작돼요. 점수 2배에 낙하도 빨라지고, 두 번째 조각마다 <b>🌱 씨앗 조각</b>이 내려와 놓으면 <b>3~5연쇄 계단</b>이 한 번에 터져 한 방 역전이 가능해요.</p>' +
        '<h4>✨ 캐릭터 필살기</h4><p>정답·연쇄로 <b>SKILL 게이지</b>가 차면 아래 필살기 버튼을 눌러 발동해요. 방해 블록 정화 · 아래 두 줄 지우기 · 상대 5초 정지 등 캐릭터마다 달라요.</p>' +
        (skills ? '<ul class="hp-skills">' + skills + '</ul>' : '') +
        '<h4>👑 보스 특수 블록</h4><p>보스층에서는 <b>❄️ 얼음 블록</b>(두 번 터뜨려야 깨짐)과 <b>💣 시한폭탄</b>(숫자가 0이 되기 전에 옆을 터뜨려 치우지 않으면 3×3이 터지고 방해 1줄)이 내려와요.</p>' +
        '<h4>⏱️ 2분 타임어택 · 오늘의 미션</h4><p>2분 안에 목표 점수(<b>2,400점</b>)를 넘으면 보상! 오늘의 미션을 달성하면 <b>코인과 아이템</b>이 바로 포코피아·바이올렛의 코인·가방에 들어가요.</p>' +
        '<h4>🏅 7단계 티어 · 승급전</h4><p>대전·기록 플레이로 <b>LP</b>를 모아 <b>브론즈 → 실버 → 골드 → 플래티넘 → 다이아 → 마스터 → 그랜드마스터</b>로 올라가요. LP가 가득 차면 설정 화면에서 <b>승급전</b>(목표 점수·연쇄 + 문제 연속 3정답)에 도전해요.</p>' +
        '<h4>🥊 AI 라이벌 10명 · 랭킹 · 스킨</h4><p>성격과 패턴이 다른 라이벌 10명을 이기면 <b>격파 도장</b>을 받아요. 모드별 <b>TOP 10 랭킹</b>과 티어·연쇄로 여는 <b>블록 스킨</b>(별빛·보석·사탕)도 있어요.</p>' +
        '<h4>⚡ 오늘의 특수 룰</h4><p>매일 바뀌어요 — <b>1.5배속 데이</b> · <b>정답 반사 데이</b> · <b>집중 과목 데이</b>. 점수 500 이상 또는 승리하면 보상을 받아요.</p>' +
        '<h4>🏁 페이스 바 · 스킨</h4><p>플레이 중 <b>내 최고 기록까지 남은 점수</b>와 <b>진행 막대(페이스 바)</b>가 보이고, 티어·오늘의 룰·라이벌·승급전 진행도 칩으로 함께 보여요. 티어와 연쇄로 여는 <b>블록 스킨</b>(기본·별빛·보석·사탕)은 설정에서 골라요.</p>' +
        '<h4>🎖️ 모드</h4><p><b>자유 대전</b>은 캐릭터 AI와 방해 블록 공방, <b>1인 기록</b>은 최고 점수 도전, <b>2분 타임어택</b>은 제한 시간 점수전, <b>20층 스토리</b>는 층마다 다른 룰과 이야기가 있어요.</p>' +
        '</div></div>';
      (document.querySelector('.pz2-wrap') || document.body).appendChild(box);
      const closeHelp = function () {
        const b2 = document.querySelector('.pz2-help'); if (b2) b2.remove();
        if (PUZ._helpResume) {
          PUZ._helpResume = false;
          if (PUZ.st && !PUZ.st.over && !PUZ._paused) { try { PUZ.loop(); if (window.TK) TK.start(); } catch (e) { } }
        }
      };
      box.addEventListener('click', function (e) {
        if (e.target === box || (e.target.closest && e.target.closest('#pzHelpX'))) closeHelp();
      });
      if (window.SND) SND.ok && SND.ok();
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
      if (st.timeMode) {
        const ok = st.score >= (st.taGoal || 2400);
        return '<div class="pz2-over"><b>' + (ok ? '⏱️ 타임어택 달성!' : '⏱️ TIME UP') + '</b>' +
          '<span>' + st.score + '점 / 목표 ' + (st.taGoal || 2400) + '점 · 최고 연쇄 ' + st.maxChain + '</span>' +
          '<span style="font-size:11px;color:#9FE8FF">' + (ok ? '보상 +300코인 · 몬스터볼 3개 → 포코피아·바이올렛에 바로 반영됨' : '목표까지 ' + Math.max(0, (st.taGoal || 2400) - st.score) + '점!') + '</span>' +
          '<div class="btns"><button id="pzRetry">다시 도전</button><button class="alt" id="pzQuit2">나가기</button></div></div>';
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
      /* 49차 — 플레이 중 ⏸ 일시정지: 블록 낙하·타이머·보스 카운트·입력이 모두 멈춘다 */
      if ($('#pzPause')) $('#pzPause').addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation(); SND.tap(); self.pause();
      });
      if ($('#pzHelp')) $('#pzHelp').addEventListener('click', function () { SND.tap(); self.showHelp(); });
      const pse = $('#pzSaveExit');
      if (pse) pse.addEventListener('click', function () {
        SND.tap();
        window.PUZZLE.saveNow();
        try { if (window.CLOUD) CLOUD.push(true); } catch (e) { }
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
      /* 2026-12-24 — 문제 카드를 키운 만큼 상대 보드 미리보기를 조금 줄여 무대 안에 맞춤(폰 10px · 태블릿 세로 12px · 가로 22px) */
      const wWide = window.matchMedia('(min-width: 600px)').matches;
      /* 2026-12-25 — 무대 안에 옆 패널이 넘치지 않게 상대 보드 칸을 조금 더 줄임(세로 9 · 가로 15 · 폰 가로 10 · 폰 세로 8) */
      const aiMax = wWide ? (window.innerWidth > window.innerHeight ? (window.innerHeight <= 520 ? 7 : 15) : 8) : 7;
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
      if (v === 6 || v === 7) {
        /* 41차 — 보스 특수 블록: 얼음(6) · 시한폭탄(7) */
        const s = cell - 2, px = x * cell + 1, py = y * cell + 1;
        const g = ctx.createLinearGradient(px, py, px + s, py + s);
        if (v === 6) { g.addColorStop(0, '#EAF7FF'); g.addColorStop(.5, '#A9DCF5'); g.addColorStop(1, '#5FA9CC'); }
        else { g.addColorStop(0, '#4A4A58'); g.addColorStop(.55, '#2C2C3A'); g.addColorStop(1, '#14141E'); }
        ctx.save();
        if (!mini) { ctx.shadowColor = v === 6 ? 'rgba(150,220,255,.8)' : 'rgba(255,120,90,.7)'; ctx.shadowBlur = 10; }
        ctx.fillStyle = g;
        this.rr(ctx, px, py, s, s, cell * .18); ctx.fill();
        ctx.restore();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = Math.max(9, Math.round(cell * .52)) + 'px system-ui, sans-serif';
        if (v === 6) {
          const hits = (PUZ.st && PUZ.st.ice && PUZ.st.ice[y * COLS + x]) || 0;
          ctx.fillStyle = '#1E5A78';
          ctx.fillText('❄️', cx, cy + cell * .04);
          if (hits >= 1) { ctx.strokeStyle = 'rgba(30,70,100,.55)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(px + 4, py + 4); ctx.lineTo(px + s - 6, py + s - 5); ctx.moveTo(px + s - 5, py + 5); ctx.lineTo(px + 5, py + s - 6); ctx.stroke(); }
        } else {
          ctx.fillStyle = '#FF8060';
          ctx.fillText('💣', cx, cy + cell * .04);
          const left = (PUZ.st && PUZ.st.bombT) || 0;
          ctx.font = 'bold ' + Math.max(7, Math.round(cell * .30)) + 'px system-ui, sans-serif';
          ctx.fillStyle = '#FFD0C0';
          ctx.fillText(String(Math.max(0, left)), cx + cell * .26, cy + cell * .30);
        }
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
      /* 41차 검증용 — 피버·씨앗 계단·특수블록·보상·타임어택 */
      d41: {
        fever: function (n) { PUZ.st.feverG = 0; PUZ.feverAdd(n == null ? 100 : n); return { gauge: PUZ.st.feverG, fever: PUZ.st.fever, seed: PUZ.st.feverSeed }; },
        seed: function (want) {
          const st = PUZ.st;
          const r = PUZ.feverLadder(want || 4);
          const res = PUZ.resolveBoard(st.board, st.fever, null, null);
          return { placed: r, chain: res.chain, gain: res.gain };
        },
        ladder: function (n) {
          const st = PUZ.st;
          for (let i = 0; i < st.board.length; i++) st.board[i] = -1;
          st.ice = {}; st.bombs = [];
          const placed = PUZ.feverLadder(n || 4);
          const res = PUZ.resolveBoard(st.board, 0, null, null);
          PUZ.render();
          return { placed: placed, chain: res.chain, gain: res.gain };
        },
        block: function (kind) { const ok = PUZ.addBossBlock(kind || 6); return { ok: ok, ice: Object.keys(PUZ.st.ice || {}).length, bombs: (PUZ.st.bombs || []).length }; },
        iceHit: function () {
          const st = PUZ.st;
          const k = Object.keys(st.ice || {})[0];
          if (k == null) return { hit: false };
          const x = +k % COLS, y = Math.floor(+k / COLS);
          const aux = { ice: st.ice, bombs: st.bombs };
          const putGroup = function (col) {
            const nx = (x + 1) < COLS ? x + 1 : x - 1;
            for (let dy = -1; dy <= 1; dy++) {
              const yy = y + dy;
              if (yy >= 0 && yy < ROWS && nx >= 0) st.board[yy * COLS + nx] = col;
            }
          };
          putGroup(0);
          const r1 = PUZ.resolveBoard(st.board, 0, null, aux);
          const mid = Object.keys(st.ice || {}).length;
          putGroup(1);
          const r2 = PUZ.resolveBoard(st.board, 0, null, aux);
          return { first: r1.iceBroken, mid: mid, second: r2.iceBroken, left: Object.keys(st.ice || {}).length, hits: st.ice[k] };
        },
        bomb: function () { const st = PUZ.st; PUZ.addBossBlock(7); st.bombT = 1; PUZ.bombExplode(); return { bombs: st.bombs.length, score: st.score }; },
        skills: function () { return (charaOf(PUZ.st.chara).skills || []).map(function (k) { return k.id; }); },
        skill: function (i) {
          const st = PUZ.st; st.smp = st.smpMax; PUZ.useSkill(i || 0);
          return { smp: st.smp, freeze: st.aiFreeze, msg: st.msg };
        },
        freezeSkill: function () {
          const st = PUZ.st;
          const me = charaOf(st.chara);
          const idx = (me.skills || []).findIndex(function (k) { return k.id === 'stop'; });
          if (idx < 0) return { none: true };
          st.smp = st.smpMax; PUZ.useSkill(idx);
          return { freeze: st.aiFreeze, smp: st.smp, msg: st.msg };
        },
        grant: function (coins, item) {
          const before = { poko: (window.POKO && POKO.debug.d41 ? 0 : 0) };
          const r = PUZ.grantRewards(coins || 100, item || [{ name: '상처약', icon: '💊', n: 2 }], 'test');
          return r;
        },
        time: function (leftMs) { PUZ.st.timeMode = true; PUZ.st.taLeft = leftMs || 500; PUZ.st.taGoal = 10; PUZ.st.score = 500; PUZ.tick(); return { over: PUZ.st.over, result: PUZ.st.result, left: PUZ.st.taLeft }; },
        state: function () {
          const st = PUZ.st || {};
          return { feverG: st.feverG, fever: st.fever, seed: st.seedPieces, boss: st.boss, timeMode: st.timeMode,
            taLeft: st.taLeft, ice: Object.keys(st.ice || {}).length, bombs: (st.bombs || []).length, smp: st.smp, aiFreeze: st.aiFreeze, pieces: st.pieces };
        }
      },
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
      this._helpResume = false;
      const ov = document.getElementById('pz-pause'); if (ov) ov.remove();
      const cine = document.querySelector('.pz2-cine');
      if (cine) cine.remove();
      const hl = document.querySelector('.pz2-help'); if (hl) hl.remove();
      if (window.TK) TK.stop();
      /* 25차: 진행 중 '나가기'는 게임 선택·앱 홈이 아니라
         뿌요&테트리스 자체 메인 화면(모드/룰 선택)으로 돌아간다. */
      try { if (window.NAV) { NAV.views.length = 0; NAV.mainAt = Date.now(); history.replaceState({ nav: 0, app: 'game', mode: 'puzzle' }, ''); } } catch (e) { }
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
  /* 화면 회전·창 크기 변경 — 보드 칸을 다시 계산해 화면에 꽉 맞춘다
     2026-12-25 — 컷신·도움말이 떠 있어도 render 가 그 창을 그대로 되돌려 놓으므로 지워지지 않는다 */
  let _rzTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(_rzTimer);
    _rzTimer = setTimeout(function () {
      if (PUZ.st && PUZ.st.running && !PUZ.st.over) {
        try { PUZ.render(); } catch (e) { }
      }
    }, 220);
  });
  window.addEventListener('orientationchange', function () {
    clearTimeout(_rzTimer);
    _rzTimer = setTimeout(function () {
      if (PUZ.st && PUZ.st.running && !PUZ.st.over) { try { PUZ.render(); } catch (e) { } }
    }, 320);
  });
  /* 2026-12-25 — 태블릿에서 다른 앱으로 잠깐 나갔다 오면 AI만 계속 공격해 지는 일이 없도록,
     화면이 가려지면 자동으로 일시정지한다(돌아와서 ▶ 계속하기를 누르면 이어서 진행) */
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) return;
    if (!PUZ.st || PUZ.st.over || !PUZ.st.running || PUZ._paused) return;
    if (document.querySelector('.pz2-cine')) return;   /* 컷신 중에는 아직 타이머 전 */
    try { if (PUZ.pause) PUZ.pause(); } catch (e) { }
  });
  /* ══════════ 5단계 — 뿌요&테트리스: 7단계 티어·승급전 · 모드별 TOP10 랭킹 · AI 라이벌 10명 · 페이스 바 · 스킨 · 오늘의 특수 룰 ══════════ */
  const PZ5_KEYS = { tier: 'pokestudy.pztier.v1', rank: 'pokestudy.pzrank.v1', rivals: 'pokestudy.pzrivals.v1', skin: 'pokestudy.pzskin.v1', daily: 'pokestudy.pzdaily.v1' };
  /* 티어 승급 LP — 위 티어로 갈수록 필요한 LP가 가파르게 늘어난다
     (2026-12-26 조정: 12-22 곡선 120·240·440·760·1200·1800 대비 약 2.0~2.5배 —
      보통 한 판 LP(약 89) 기준 1시간(8판)에 첫 승급 1번, 그랜드마스터까지 약 14~15시간) */
  const PZ5_TIERS = [
    { id: 'bronze', name: '브론즈', icon: '🥉', color: '#B87333', need: 300 },
    { id: 'silver', name: '실버', icon: '🥈', color: '#8FA0B8', need: 600 },
    { id: 'gold', name: '골드', icon: '🥇', color: '#D9A21B', need: 1050 },
    { id: 'platinum', name: '플래티넘', icon: '💠', color: '#36B5C8', need: 1650 },
    { id: 'diamond', name: '다이아', icon: '💎', color: '#5A8DFF', need: 2500 },
    { id: 'master', name: '마스터', icon: '👑', color: '#A35AFF', need: 3600 },
    { id: 'grandmaster', name: '그랜드마스터', icon: '🏆', color: '#FF7A3C', need: 0 }
  ];
  const PZ5_RIVALS = [
    { id: 'rv1', name: '신출내기 렌', chara: 'ringo', diff: 0, tag: '느긋한 입문자', rate: 1.12, reward: 150 },
    { id: 'rv2', name: '뿌요 소녀 미루', chara: 'amitie', diff: 0, tag: '연쇄 연습생', rate: 1.05, reward: 200 },
    { id: 'rv3', name: '테트로 소년 티오', chara: 'tee', diff: 1, tag: '줄 맞춤사', rate: 1.0, reward: 250 },
    { id: 'rv4', name: '파란 망토 아르', chara: 'arle', diff: 1, tag: '균형형', rate: 0.98, reward: 300 },
    { id: 'rv5', name: '초록 바람 에스', chara: 'ess', diff: 1, tag: '수비형', rate: 0.95, reward: 350 },
    { id: 'rv6', name: '보랏빛 마법사 마리', chara: 'mar', diff: 1, tag: '스킬 승부사', rate: 0.92, reward: 400 },
    { id: 'rv7', name: '네모 정령 스퀘', chara: 'squares', diff: 2, tag: '차원의 수호자', rate: 0.9, reward: 450 },
    { id: 'rv8', name: '불꽃 승부사 링', chara: 'ringo', diff: 2, tag: '공격형', rate: 0.86, reward: 500 },
    { id: 'rv9', name: '얼음 여왕 아미', chara: 'amitie', diff: 2, tag: '냉정한 연쇄', rate: 0.83, reward: 600 },
    { id: 'rv10', name: '전설의 그랜드 마스터', chara: 'mar', diff: 2, tag: '최강 라이벌', rate: 0.78, reward: 800 }
  ];
  const PZ5_SKINS = [
    { id: 'basic', name: '기본', desc: '기본 색감', need: null },
    { id: 'star', name: '별빛', desc: '티어 실버 달성', need: 'tier:1' },
    { id: 'gem', name: '보석', desc: '티어 다이아 달성', need: 'tier:4' },
    { id: 'candy', name: '사탕', desc: '최고 10연쇄 달성', need: 'chain:10' }
  ];
  function pz5KstDay() { try { return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); } catch (e) { return '1970-01-01'; } }
  function pz5Seed(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function pz5Read(key, def) { try { var o = JSON.parse(localStorage.getItem(key) || 'null'); return o && typeof o === 'object' ? o : def; } catch (e) { return def; } }
  function pz5Write(key, o) { try { localStorage.setItem(key, JSON.stringify(o)); } catch (e) { } }
  function pz5TierState() {
    var o = pz5Read(PZ5_KEYS.tier, { tier: 0, lp: 0, best: 0 });
    o.tier = Math.max(0, Math.min(6, o.tier | 0)); o.lp = Math.max(0, o.lp | 0); o.best = Math.max(0, o.best | 0);
    return o;
  }
  function pz5TierDef(i) { return PZ5_TIERS[Math.max(0, Math.min(6, i | 0))]; }
  function pz5RankState() {
    var o = pz5Read(PZ5_KEYS.rank, {});
    var out = { solo: [], time: [], tetro: [], chain: [] };
    Object.keys(out).forEach(function (k) { out[k] = Array.isArray(o[k]) ? o[k].slice(0, 10) : []; });
    return out;
  }
  function pz5RivalState() { var o = pz5Read(PZ5_KEYS.rivals, { beaten: [] }); return { beaten: Array.isArray(o.beaten) ? o.beaten : [] }; }
  function pz5SkinState() { var o = pz5Read(PZ5_KEYS.skin, { skin: 'basic' }); if (!PZ5_SKINS.some(function (s) { return s.id === o.skin; })) o.skin = 'basic'; return o; }
  function pz5SkinUnlocked(sk) {
    if (!sk.need) return true;
    var t = pz5TierState(), best = readBest();
    if (sk.need.indexOf('tier:') === 0) return t.tier >= parseInt(sk.need.slice(5), 10);
    if (sk.need.indexOf('chain:') === 0) return (best.chain || 0) >= parseInt(sk.need.slice(6), 10);
    return false;
  }
  function pz5DailyState() { var o = pz5Read(PZ5_KEYS.daily, {}); return { day: o.day || '', done: !!o.done }; }
  function pz5DailyRule() {
    var day = pz5KstDay(), i = pz5Seed('pz-rule|' + day) % 3;
    var subs = ['kor', 'math', 'eng', 'sci', 'soc'];
    var subj = subs[pz5Seed('pz-subj|' + day) % subs.length];
    var names = { kor: '국어', math: '수학', eng: '영어', sci: '과학', soc: '사회' };
    var R = i === 0 ? { id: 'speed', icon: '⚡', name: '1.5배속 데이', desc: '오늘은 낙하 속도가 1.5배 빨라요!' }
      : i === 1 ? { id: 'reflect', icon: '🪞', name: '정답 반사 데이', desc: '문제를 맞히면 상대에게 방해 줄이 한 번 더 반사돼요!' }
        : { id: 'subject', icon: '📚', name: names[subj] + ' 집중 데이', desc: '오늘은 ' + names[subj] + ' 문제만 나와요!', sid: subj, sname: names[subj] };
    R.day = day; R.done = pz5DailyState().day === day;
    return R;
  }

  /* 스킨·페이스바·티어 칩 CSS */
  (function () {
    if (document.getElementById('pz5-css')) return;
    var st = document.createElement('style'); st.id = 'pz5-css';
    st.textContent =
      '.pz5-pace{margin:6px 10px 0;padding:7px 10px;border-radius:12px;background:rgba(10,18,40,.72);border:1px solid rgba(140,170,255,.35);font-size:11.5px;font-weight:800;color:#DFE8FF}' +
      '.pz5-pace .lbl{display:flex;justify-content:space-between;gap:6px;align-items:center}' +
      '.pz5-pace .lbl b{color:#FFD44F}' +
      '.pz5-pace .trk{height:7px;border-radius:5px;background:#0B1430;overflow:hidden;margin-top:5px}' +
      '.pz5-pace .trk i{display:block;height:100%;background:linear-gradient(90deg,#5FD8FF,#FFD44F);border-radius:5px;transition:width .25s}' +
      '.pz5-pace.rec{border-color:#FFD44F;box-shadow:0 0 0 2px rgba(255,212,79,.25)}' +
      '.pz5-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px}' +
      '.pz5-chip{font-size:10.5px;font-weight:900;padding:3px 8px;border-radius:999px;background:rgba(255,255,255,.1);color:#CFE2FF}' +
      '.pz5-chip.daily{background:rgba(255,212,79,.18);color:#FFE39A}' +
      '.pz5-chip.promo{background:rgba(255,90,160,.2);color:#FFB8D8}' +
      '.pz5-x{margin:10px 12px 0;padding:10px 12px;border-radius:14px;background:rgba(10,18,40,.78);border:1px solid rgba(140,170,255,.35);color:#E8F0FF}' +
      '.pz5-x h5{margin:0 0 6px;font-size:12.5px;font-weight:900;color:#FFE39A;letter-spacing:.2px}' +
      '.pz5-x .row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}' +
      '.pz5-x .btn{background:#20305E;color:#EAF1FF;border:1px solid #5A73B8;border-radius:10px;padding:6px 9px;font-size:11.5px;font-weight:900;cursor:pointer}' +
      '.pz5-x .btn.on{background:linear-gradient(180deg,#FFE07A,#F0A915);color:#3B2500;border-color:#FFF2BC}' +
      '.pz5-x .btn:disabled{opacity:.45}' +
      '.pz5-x .bt{background:#20305E;color:#EAF1FF;border:1px solid #5A73B8;border-radius:9px;padding:5px 8px;font-size:11px;font-weight:900;cursor:pointer}' +
      '.pz5-x .bt.on{background:#FFD44F;color:#3B2500}' +
      '.pz5-x .rgrid{display:grid;grid-template-columns:1fr 1fr;gap:5px}' +
      '.pz5-x .rv{display:flex;justify-content:space-between;align-items:center;gap:5px;padding:6px 8px;border-radius:10px;background:rgba(255,255,255,.06);font-size:11px}' +
      '.pz5-x .rv b{color:#FFF}' +
      '.pz5-x .rv small{display:block;color:#9FB0D0;font-weight:700;font-size:9.5px}' +
      '.pz5-x .rv.beat{background:rgba(90,220,140,.18);border:1px solid rgba(90,220,140,.5)}' +
      '.pz5-x .rk{list-style:none;margin:4px 0 0;padding:0;font-size:11.5px}' +
      '.pz5-x .rk li{display:flex;justify-content:space-between;gap:6px;padding:3px 4px;border-bottom:1px dashed rgba(140,170,255,.2)}' +
      '.pz5-x .rk li.me{color:#FFD44F;font-weight:900}' +
      '.pz5-x .lpbar{height:8px;border-radius:5px;background:#0B1430;overflow:hidden;margin:4px 0}' +
      '.pz5-x .lpbar i{display:block;height:100%;background:linear-gradient(90deg,#FFD44F,#FF8A5C)}' +
      '.pz5-skin-star .pz2-boardbox canvas{filter:hue-rotate(35deg) saturate(1.3) brightness(1.05)}' +
      '.pz5-skin-gem .pz2-boardbox canvas{filter:hue-rotate(150deg) saturate(1.25) contrast(1.08)}' +
      '.pz5-skin-candy .pz2-boardbox canvas{filter:hue-rotate(-30deg) saturate(1.4) brightness(1.08)}' +
      '.pz5-skin-star .pz2-wrap,.pz5-skin-star{--pz5-skin:' + 'star}';
    document.head.appendChild(st);
  })();

  /* ── 랭킹 기록 ── */
  function pz5AddRank(st) {
    if (!st) return null;
    var R = pz5RankState();
    var acc = st.quizDone ? Math.round((st.quizCorrect || 0) / st.quizDone * 100) : 0;
    var entry = { score: Math.max(0, Math.round(st.score || 0)), chain: st.maxChain || 0, acc: acc,
      time: st.timeMode ? Math.max(0, Math.round((120000 - (st.taLeft || 0)) / 1000)) : 0, at: Date.now(), kind: st.kind || 'mix' };
    var boards = [];
    if (st.timeMode) boards.push('time');
    else if (!st.story) boards.push(st.kind === 'tetro' ? 'tetro' : 'solo');
    boards.push('chain');
    boards.forEach(function (b) {
      if (b === 'chain') { R.chain.push({ score: entry.score, chain: entry.chain, acc: acc, at: entry.at, kind: entry.kind }); R.chain.sort(function (a, c) { return (c.chain - a.chain) || (c.score - a.score); }); R.chain = R.chain.slice(0, 10); }
      else { R[b].push(entry); R[b].sort(function (a, c) { return (c.score - a.score) || (c.chain - a.chain); }); R[b] = R[b].slice(0, 10); }
    });
    pz5Write(PZ5_KEYS.rank, R);
    return R;
  }

  /* ── 게임오버 훅: 티어 LP·승급전·라이벌 도장·일일 챌린지·랭킹 ── */
  function pz5AfterGameOver(st, who) {
    if (!st) return;
    var win = who === 'win';
    var best = readBest();
    var T = pz5TierState();
    /* 1) 랭킹 */
    pz5AddRank(st);
    /* 2) 티어 LP (스토리 제외, 모든 대전·기록) */
    if (!st.story) {
      var def = pz5TierDef(T.tier);
      var gain = Math.max(5, Math.floor((st.score || 0) / 100)) + (st.maxChain || 0) * 8 + (win ? 25 : 0) + (st.quizCorrect || 0) * 2;
      if (T.tier < 6) {
        T.lp = Math.min(def.need, T.lp + gain);
        if (T.lp >= def.need) { try { UI.toast('⬆️ ' + def.name + ' 승급전에 도전할 수 있어요! (설정 화면 · 🏅 티어)'); } catch (e) { } }
      } else { T.lp = Math.min(999, T.lp + gain); }
      T.best = Math.max(T.best, T.lp + T.tier * 1000);
      pz5Write(PZ5_KEYS.tier, T);
    }
    /* 3) 승급전 판정 */
    if (st.promo) {
      var P = st.promo;
      var passed = (st.score || 0) >= P.needScore && (st.maxChain || 0) >= P.needChain && (P.bestQ || 0) >= P.needQ;
      var T2 = pz5TierState();
      if (passed && T2.tier < 6) {
        T2.tier++; T2.lp = 0; pz5Write(PZ5_KEYS.tier, T2);
        try { UI.toast('🎉 승급 성공! ' + pz5TierDef(T2.tier).icon + ' ' + pz5TierDef(T2.tier).name + ' 달성!'); } catch (e) { }
        try { S.addCoins(300); S.save(); } catch (e) { }
      } else {
        T2.lp = Math.floor(T2.lp * 0.6); pz5Write(PZ5_KEYS.tier, T2);
        try { UI.toast('😢 승급전 실패 — 조건을 다시 확인하고 도전해요! (LP 일부 유지)'); } catch (e) { }
      }
      st.promoResult = passed;
    }
    /* 4) 라이벌 도장 */
    if (st.rival && win) {
      var V = pz5RivalState();
      if (V.beaten.indexOf(st.rival) < 0) {
        V.beaten.push(st.rival); pz5Write(PZ5_KEYS.rivals, V);
        var rv = PZ5_RIVALS.find(function (x) { return x.id === st.rival; });
        try { UI.toast('🥊 AI 라이벌 「' + (rv ? rv.name : st.rival) + '」 격파! 도장 획득 (+' + (rv ? rv.reward : 200) + '코인)'); } catch (e) { }
        try { PUZ.grantRewards(rv ? rv.reward : 200, [], '라이벌 격파'); } catch (e) { }
      }
    }
    /* 5) 오늘의 특수 룰 챌린지 */
    try {
      var D = pz5DailyRule();
      if (!D.done && !st.story && ((st.score || 0) >= 500 || win)) {
        pz5Write(PZ5_KEYS.daily, { day: D.day, done: true });
        try { PUZ.grantRewards(250, [], '오늘의 특수 룰'); } catch (e) { }
        try { UI.toast(D.icon + ' 오늘의 특수 룰 챌린지 달성! +250코인'); } catch (e) { }
      }
    } catch (e) { }
    /* 6) 신기록 축하 */
    if (st.score > best.score && best.score > 0) { try { window.VIB && VIB.play('pz', 'chain'); } catch (e) { } }
  }

  /* ── 렌더 후처리: 스킨·티어/룰 칩·페이스 바 ── */
  function pz5PostRender() {
    var st = PUZ.st;
    if (!st) return;
    var wrap = document.querySelector('.pz2-wrap');
    if (!wrap) return;
    var skin = pz5SkinState().skin;
    ['basic', 'star', 'gem', 'candy'].forEach(function (s) { wrap.classList.toggle('pz5-skin-' + s, s === skin); });
    /* 칩 + 페이스 바 */
    var chips = wrap.querySelector('.pz2-chips');
    var old = wrap.querySelector('.pz5-pace'); if (old) old.remove();
    if (st.over) return;
    var D = pz5DailyRule(), T = pz5TierState(), td = pz5TierDef(T.tier);
    var best = (PUZ.best || readBest()).score || 0;
    var paceHtml = '';
    if (!st.story) {
      if (st.score > best) {
        paceHtml = '<div class="pz5-pace rec"><div class="lbl"><span>🎉 신기록 돌파!</span><b>' + st.score + '점</b></div><div class="trk"><i style="width:100%"></i></div></div>';
        if (!st._recHit && best > 0) {
          st._recHit = true;
          try { UI.toast('🎉 신기록 돌파! ' + st.score + '점'); } catch (e) { }
          try { window.VIB && VIB.play('pz', 'chain'); } catch (e) { }
        }
      } else {
        var gap = Math.max(0, best - (st.score || 0));
        var pct = best > 0 ? Math.max(2, Math.min(100, Math.round((st.score || 0) / best * 100))) : 100;
        paceHtml = '<div class="pz5-pace"><div class="lbl"><span>🏁 내 최고 기록까지 <b>+' + gap + '점</b></span><span>' + (st.score || 0) + ' / ' + best + '점</span></div><div class="trk"><i style="width:' + (best > 0 ? pct : 100) + '%"></i></div></div>';
      }
    }
    var extraChips = '<span class="pz5-chip">' + td.icon + ' ' + td.name + (T.tier < 6 ? ' · LP ' + T.lp + '/' + td.need : '') + '</span>' +
      '<span class="pz5-chip daily">' + D.icon + ' ' + D.name + (D.done ? ' ✓' : '') + '</span>' +
      (st.rival ? '<span class="pz5-chip">🥊 라이벌 ' + esc((PZ5_RIVALS.find(function (x) { return x.id === st.rival; }) || {}).name || st.rival) + '</span>' : '') +
      (st.promo ? '<span class="pz5-chip promo">⬆️ 승급전 · ' + (st.score || 0) + '/' + st.promo.needScore + '점 · 연쇄 ' + (st.maxChain || 0) + '/' + st.promo.needChain + ' · 연속정답 ' + (st.promo.bestQ || 0) + '/' + st.promo.needQ + '</span>' : '');
    if (chips) {
      var ec = chips.querySelector('.pz5-chips'); if (ec) ec.remove();
      var cdiv = document.createElement('span'); cdiv.className = 'pz5-chips'; cdiv.style.display = 'inline-flex'; cdiv.innerHTML = extraChips;
      chips.appendChild(cdiv);
    }
    if (paceHtml) {
      var pc = document.createElement('div'); pc.innerHTML = paceHtml;
      var pnode = pc.firstChild;
      if (chips && chips.parentNode) chips.parentNode.insertBefore(pnode, chips.nextSibling);
      else wrap.appendChild(pnode);
    }
    /* 2026-12-24 — 페이스 바가 끼어든 뒤의 실제 무대 높이로 게임판 칸을 다시 맞춘다 */
    try { PUZ.drawBoard(PUZ.cellPx()); } catch (e0) { }
  }

  /* ── 설정 화면 추가 UI: 티어·오늘의 룰·스킨·라이벌·랭킹 ── */
  let PZ5_RANK_TAB = 'solo';
  function pz5RankHtml() {
    var R = pz5RankState(), tab = PZ5_RANK_TAB;
    var tabs = [['solo', '1인 기록'], ['time', '2분 타임어택'], ['tetro', '테트리스'], ['chain', '최대 연쇄']];
    var html = '<div class="row" style="margin-bottom:4px">' + tabs.map(function (t) {
      return '<button class="bt' + (tab === t[0] ? ' on' : '') + '" data-pzrank="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div><ol class="rk" id="pz5RankList">';
    var list = R[tab] || [];
    if (!list.length) html += '<li><span>아직 기록이 없어요 — 첫 기록의 주인공이 되어 보세요!</span></li>';
    list.forEach(function (e, i) {
      html += '<li' + (i === 0 ? ' class="me"' : '') + '><span>' + (i + 1) + '. ' + (tab === 'chain' ? (e.chain + '연쇄') : (e.score + '점')) + (e.acc != null ? ' · 정답률 ' + e.acc + '%' : '') + (e.time ? ' · ' + e.time + '초' : '') + '</span></li>';
    });
    html += '</ol>';
    return html;
  }
  function pz5SetupHook() {
    var scr = document.getElementById('scr-puzzle'); if (!scr) return;
    var setup = scr.querySelector('.pz-setup'); if (!setup) return;
    var old = setup.querySelector('.pz5-extra'); if (old) old.remove();
    var T = pz5TierState(), td = pz5TierDef(T.tier), D = pz5DailyRule(), skin = pz5SkinState();
    var V = pz5RivalState();
    var lpPct = T.tier < 6 ? Math.round(T.lp / td.need * 100) : 100;
    var promoReady = T.tier < 6 && T.lp >= td.need;
    var skinBtns = PZ5_SKINS.map(function (s) {
      var ok = pz5SkinUnlocked(s);
      return '<button class="bt' + (skin.skin === s.id ? ' on' : '') + '" data-pzskin="' + s.id + '"' + (ok ? '' : ' disabled') + ' title="' + esc(s.desc) + '">' + (ok ? '' : '🔒 ') + s.name + '</button>';
    }).join('');
    var rvBtns = PZ5_RIVALS.map(function (r) {
      var beat = V.beaten.indexOf(r.id) >= 0;
      return '<div class="rv' + (beat ? ' beat' : '') + '"><div><b>' + (beat ? '✅ ' : '') + esc(r.name) + '</b><small>' + esc(r.tag) + ' · ' + DIFFS[r.diff].name + '</small></div>' +
        '<button class="bt" data-pzrival="' + r.id + '">' + (beat ? '재대결' : '도전') + '</button></div>';
    }).join('');
    var extra = document.createElement('div');
    extra.className = 'pz5-x pz5-extra';
    extra.innerHTML =
      '<h5>🏅 내 티어 — ' + td.icon + ' ' + td.name + (T.tier < 6 ? ' (LP ' + T.lp + ' / ' + td.need + ')' : ' (최고 티어!)') + '</h5>' +
      '<div class="lpbar"><i style="width:' + lpPct + '%"></i></div>' +
      (T.tier < 6 ? '<div class="row"><button class="btn' + (promoReady ? ' on' : '') + '" id="pz5Promo"' + (promoReady ? '' : ' disabled') + '>⬆️ 승급전 도전 — ' + (promoReady ? '목표 점수·연쇄 + 문제 연속 3정답!' : 'LP를 채우면 열려요') + '</button></div>' : '<div style="font-size:11px;color:#9FB0D0">7단계 최고 티어 — 그랜드마스터!</div>') +
      '<div style="font-size:10.5px;color:#9FB0D0;margin-top:4px">브론즈 → 실버 → 골드 → 플래티넘 → 다이아 → 마스터 → 그랜드마스터</div>' +
      '<h5 style="margin-top:10px">' + D.icon + ' 오늘의 특수 룰 — ' + esc(D.name) + (D.done ? ' ✓ 달성' : '') + '</h5>' +
      '<div style="font-size:11.5px;color:#CFE2FF">' + esc(D.desc) + ' <span style="color:#9FB0D0">(점수 500 이상 또는 승리 시 +250코인)</span></div>' +
      '<h5 style="margin-top:10px">🎨 블록 스킨</h5><div class="row">' + skinBtns + '</div>' +
      '<h5 style="margin-top:10px">🥊 AI 라이벌 10명 격파 도장 (' + V.beaten.length + '/10)</h5><div class="rgrid">' + rvBtns + '</div>' +
      '<h5 style="margin-top:10px">🏆 모드별 랭킹 TOP 10</h5>' + pz5RankHtml();
    var foot = setup.querySelector('.pz-setup-foot');
    if (foot) setup.insertBefore(extra, foot); else setup.appendChild(extra);
    var pb = extra.querySelector('#pz5Promo');
    if (pb) pb.addEventListener('click', function () { SND.tap(); pz5PromoStart(); });
    extra.querySelectorAll('[data-pzskin]').forEach(function (b) {
      b.addEventListener('click', function () {
        SND.tap();
        var id = b.getAttribute('data-pzskin');
        var sk = PZ5_SKINS.find(function (s) { return s.id === id; });
        if (!sk || !pz5SkinUnlocked(sk)) { UI.toast('🔒 아직 잠긴 스킨이에요 — ' + (sk ? sk.desc : '')); return; }
        pz5Write(PZ5_KEYS.skin, { skin: id });
        UI.toast('🎨 스킨 「' + sk.name + '」 선택!');
        pz5SetupHook();
      });
    });
    extra.querySelectorAll('[data-pzrival]').forEach(function (b) {
      b.addEventListener('click', function () { SND.tap(); pz5RivalStart(b.getAttribute('data-pzrival')); });
    });
    extra.querySelectorAll('[data-pzrank]').forEach(function (b) {
      b.addEventListener('click', function () { SND.tap(); PZ5_RANK_TAB = b.getAttribute('data-pzrank'); pz5SetupHook(); });
    });
  }
  function pz5PromoStart() {
    var T = pz5TierState();
    if (T.tier >= 6 || T.lp < pz5TierDef(T.tier).need) { UI.toast('승급전 조건이 아직이에요 — LP를 더 모아 주세요'); return; }
    var td = pz5TierDef(T.tier);
    PUZ.setup = { mode: 'solo', diff: Math.min(2, Math.max(1, T.tier)), opp: PUZ.setup.opp || 'amitie', kind: 'mix', rule: 'vs', chara: PUZ.setup.chara || 'ringo', storyRound: PUZ.setup.storyRound || 0, storyOpp: null };
    PUZ._pz5Promo = { tier: T.tier, needScore: 1200 + T.tier * 700, needChain: 3 + Math.min(3, T.tier), needQ: 3 };
    UI.toast('⬆️ ' + td.name + ' 승급전 시작! 목표 ' + PUZ._pz5Promo.needScore + '점 · 연쇄 ' + PUZ._pz5Promo.needChain + ' · 문제 3연속 정답');
    PUZ.begin(PUZ.sid || (S.state && S.state.lastSubject) || 'kor');
  }
  function pz5RivalStart(id) {
    var r = PZ5_RIVALS.find(function (x) { return x.id === id; }); if (!r) return;
    PUZ._pz5Rival = r.id;
    PUZ.setup = { mode: 'ai', diff: r.diff, opp: r.chara, kind: PUZ.setup.kind || 'mix', rule: 'vs', chara: (PUZ.setup.chara && PUZ.setup.chara !== r.chara) ? PUZ.setup.chara : (r.chara === 'ringo' ? 'amitie' : 'ringo'), storyRound: PUZ.setup.storyRound || 0, storyOpp: null };
    PUZ.begin(PUZ.sid || (S.state && S.state.lastSubject) || 'kor');
  }

  /* ── PUZ 메서드 감싸기 ── */
  (function () {
    const _setup = PUZ.renderSetup;
    PUZ.renderSetup = function () { const r = _setup.apply(this, arguments); try { pz5SetupHook(); } catch (e) { console.warn('pz5 setup', e); } return r; };
    const _render = PUZ.render;
    PUZ.render = function () { const r = _render.apply(this, arguments); try { pz5PostRender(); } catch (e) { console.warn('pz5 render', e); } return r; };
    const _begin = PUZ.begin;
    PUZ.begin = function (sid) {
      var D = null; try { D = pz5DailyRule(); } catch (e) { }
      if (D && D.id === 'subject' && D.sid) { this._pz5DailySubject = D.sid; sid = D.sid; this.sid = D.sid; }
      else this._pz5DailySubject = null;
      const r = _begin.call(this, sid);
      const st = this.st;
      if (st) {
        st.dailyRule = D ? D.id : null;
        if (this._pz5Promo) { st.promo = Object.assign({ qStreak: 0, bestQ: 0 }, this._pz5Promo); this._pz5Promo = null; }
        if (this._pz5Rival) { st.rival = this._pz5Rival; const rv = PZ5_RIVALS.find(function (x) { return x.id === PUZ._pz5Rival; }); if (rv) { st.oppName = rv.name; st.rivalRate = rv.rate; } this._pz5Rival = null; }
        if (D && D.id === 'subject' && D.sid) { st.subject = D.sid; }
      }
      return r;
    };
    const _loop = PUZ.loop;
    PUZ.loop = function () {
      const r = _loop.apply(this, arguments);
      const st = this.st;
      if (st && st.dailyRule === 'speed') {
        /* ⚡ 1.5배속 데이 — 낙하·AI 간격을 1.5로 나눈다 */
        try {
          this.stopAll(); st.running = true;
          const self = this;
          const drop = Math.max(220, Math.round(DIFFS[st.diff].drop / 1.5));
          this.timer = setInterval(function () { self.tick(); }, drop);
          if (st.mode === 'ai') {
            const aiMs = Math.max(300, Math.round(DIFFS[st.diff].ai / 1.5));
            this.aiTimer = setInterval(function () { self.aiStep(); }, aiMs);
          }
        } catch (e) { }
      }
      return r;
    };
    const _answer = PUZ.answer;
    PUZ.answer = function (i, btn) {
      const st = this.st;
      const wasAnswered = st && st.answered;
      const r = _answer.apply(this, arguments);
      if (st && !wasAnswered && st.answered) {
        const good = i === (st.item || {}).a;
        if (st.promo) {
          if (good) { st.promo.qStreak = (st.promo.qStreak || 0) + 1; st.promo.bestQ = Math.max(st.promo.bestQ || 0, st.promo.qStreak); }
          else st.promo.qStreak = 0;
        }
        if (good && st.dailyRule === 'reflect' && st.mode === 'ai') {
          try { this.attackAI(1); st.msg = '🪞 정답 반사! 방해 줄이 상대에게 한 번 더 날아갔어요'; this.render(); } catch (e) { }
        }
      }
      return r;
    };
    const _over = PUZ.gameOver;
    PUZ.gameOver = function (who) {
      const st = this.st;
      const r = _over.apply(this, arguments);
      try { if (st && st.over) pz5AfterGameOver(st, who); } catch (e) { console.warn('pz5 over', e); }
      return r;
    };
  })();

  /* 5단계 검증용 API */
  window.PZ5 = {
    tiers: function () { return PZ5_TIERS.map(function (t, i) { return { i: i, id: t.id, name: t.name, need: t.need }; }); },
    tierState: function () { var T = pz5TierState(); return { tier: T.tier, name: pz5TierDef(T.tier).name, lp: T.lp, need: pz5TierDef(T.tier).need, promoReady: T.tier < 6 && T.lp >= pz5TierDef(T.tier).need }; },
    setTier: function (tier, lp) { var T = pz5TierState(); T.tier = Math.max(0, Math.min(6, tier | 0)); T.lp = Math.max(0, lp | 0); pz5Write(PZ5_KEYS.tier, T); return pz5TierState(); },
    promoStart: function () { pz5PromoStart(); return true; },
    rivals: function () { var V = pz5RivalState(); return PZ5_RIVALS.map(function (r) { return { id: r.id, name: r.name, chara: r.chara, diff: r.diff, beaten: V.beaten.indexOf(r.id) >= 0 }; }); },
    rivalStart: function (id) { pz5RivalStart(id); return true; },
    markRival: function (id) { var V = pz5RivalState(); if (V.beaten.indexOf(id) < 0) { V.beaten.push(id); pz5Write(PZ5_KEYS.rivals, V); } return V; },
    ranking: function () { return pz5RankState(); },
    addTestRank: function (board, score, chain) { var R = pz5RankState(); R[board] = R[board] || []; R[board].push({ score: score, chain: chain || 0, acc: 90, at: Date.now(), kind: 'mix' }); R[board].sort(function (a, c) { return c.score - a.score; }); R[board] = R[board].slice(0, 10); pz5Write(PZ5_KEYS.rank, R); return R[board].length; },
    skins: function () { return PZ5_SKINS.map(function (s) { return { id: s.id, name: s.name, unlocked: pz5SkinUnlocked(s) }; }); },
    skin: function (id) { var s = PZ5_SKINS.find(function (x) { return x.id === id; }); if (!s || !pz5SkinUnlocked(s)) return false; pz5Write(PZ5_KEYS.skin, { skin: id }); return true; },
    skinState: function () { return pz5SkinState(); },
    dailyRule: function () { return pz5DailyRule(); },
    setupHook: function () { pz5SetupHook(); return true; },
    paceInfo: function () { var e = document.querySelector('.pz5-pace'); return e ? e.innerText.replace(/\s+/g, ' ').slice(0, 120) : null; },
    forceOver: function (who) { try { PUZ.gameOver(who || 'win'); return true; } catch (e) { return String(e); } },
    state: function () { var st = PUZ.st || {}; return { score: st.score, maxChain: st.maxChain, promo: st.promo || null, rival: st.rival || null, dailyRule: st.dailyRule || null, subject: st.subject, quizCorrect: st.quizCorrect, item: st.item ? { q: String(st.item.q).slice(0, 24) } : null }; }
  };


  window.PUZZLE = PUZ;
  PUZ.closeTop = function () {
    const d = document.getElementById('pz-settings');
    if (d) { d.remove(); return true; }
    return false;
  };
})();
