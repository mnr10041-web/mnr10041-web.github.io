/* 화면·말풍선·모달 */
(function () {
  'use strict';
  const S = window.STORE;
  const P = window.POKE;
  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  const josa = function (word, withB, noB) {
    const ch = String(word).charCodeAt(String(word).length - 1);
    if (ch >= 0xAC00 && ch <= 0xD7A3) return word + ((ch - 0xAC00) % 28 !== 0 ? withB : noB);
    return word + noB;
  };
  const esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };

  /* ── 28차 — 과목 그림 ──
     이모지 한 글자에 기대던 과목 그림을 과목 배지(국·영·수·사·과·역·한)로 그린다.
     기기·글꼴에 따라 이모지가 안 보이거나 잘리던 문제가 없어지고,
     과목 묶음 카드에서 어떤 과목이 섞이는지 한눈에 보인다. */
  const SUBJ_CHIP = {
    kor: ['국', '#E4573D'], eng: ['영', '#4FA86B'], math: ['수', '#3B6FD4'],
    soc: ['사', '#6B7FC4'], sci: ['과', '#2F8F9D'], hist: ['역', '#B8860B'], hanja: ['한', '#2F6FA0']
  };
  const subjChips = function (ids, cls) {
    return '<span class="sx' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' +
      (ids || []).map(function (id) {
        const c = SUBJ_CHIP[id];
        if (!c) return '';
        return '<i class="c" style="--c:' + c[1] + '">' + c[0] + '</i>';
      }).join('') + '</span>';
  };

  const LINES = {
    naoha: {
      trainer: '리코', partner: '나오하', color: '#E4573D', anim: 'leaf-sway',
      correct: ['함께라면 할 수 있어!', '정답이야! 정말 멋져!', '펜던트가 반짝였어!', '역시 우리 팀이야!'],
      wrong: ['괜찮아, 다음 문제에서 잘하면 돼!', '고개를 들자! 나는 네 편이야.'],
      combo: ['연속 정답! 기세가 좋아!', '이대로 계속 가자!'],
      evolve: ['나오하가 빛나고 있어! 함께 끝까지 가자!', '펜던트가 나오하의 힘을 깨웠어!'],
      capture: ['새로운 친구가 생겼어! 소중히 키우자!', '도감에 한 칸이 더 채워졌어!'],
      start: ['리코와 나오하, 모험을 시작해!', '오늘도 함께 힘내 보자!'],
      greet: '함께라면 할 수 있어!'
    },
    twater: {
      trainer: '로드', partner: '뜨아거', color: '#3B6FD4', anim: 'flame-flick',
      correct: ['가자, 뜨아거! 최고로 불태우자!', '불꽃처럼 정답이야!', '뜨거워, 뜨거워! 최고야!', '이 기세, 멈추지 않아!'],
      wrong: ['한 번 더 가보자! 뜨아거는 포기 안 해!', '뜨거운 마음으로 다시!'],
      combo: ['불꽃이 커지고 있어!', '이대로 끝까지 달려!'],
      evolve: ['뜨아거가 불타오르고 있어! 대단해!', '우와! 더 뜨거워졌어!'],
      capture: ['몬스터볼 성공! 멋진 친구야!', '새 친구와 함께 불태우자!'],
      start: ['가자, 뜨아거! 최고로 불태우자!', '몬스터볼 준비 완료!'],
      greet: '최고로 불태우자!'
    },
    kuwass: {
      trainer: '도트', partner: '꾸왁스', color: '#7C5CBF', anim: 'water-wave',
      correct: ['데이터 분석 완료. 정답률 상승 중.', '정답. 정확도 100%.', '계산 완료. 훌륭해.', '분석 결과, 완벽해.'],
      wrong: ['오답 기록. 다음엔 맞힐 수 있어.', '데이터가 쌓였어. 다시 해 보자.'],
      combo: ['연속 정답. 효율이 좋아.', '정답률 곡선이 올라가고 있어.'],
      evolve: ['꾸왁스의 데이터가 갱신됐어. 진화야.', '분석 완료. 훨씬 강해졌어.'],
      capture: ['포획 성공. 도감 데이터가 늘었어.', '새 표본 확보. 잘했어.'],
      start: ['데이터 분석 완료. 모험을 시작하지.', '꾸왁스, 준비됐어?'],
      greet: '데이터 분석 완료. 시작할까?'
    }
  };

  function linePack() {
    return LINES[S.state.partner] || LINES.twater;
  }

  function pickLine(kind) {
    const lp = linePack();
    const arr = lp[kind] || lp.correct;
    if (typeof arr === 'string') return arr;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /* 파트너 포켓몬 — 공식 2D 그림(assets/pokemon)이 있으면 그것을, 없으면 자체 그림을 쓴다 */
  function monArt(id) {
    const u = (window.ARTIMG && ARTIMG[id]) || null;
    if (u) return '<img class="mon-img" src="' + u + '" alt="">';
    return P.art(id);
  }
  function partnerArt(cls, style) {
    const p = S.partner();
    if (!p) return '';
    return '<div class="mon ' + (cls || '') + '" style="' + (style || '') + '">' + monArt(p.id) + '</div>';
  }

  /* 트레이너 — 공식 2D 상반신 일러스트(작은 SVG 팬아트 대신) */
  function trainerArt(style) {
    const L = S.partnerLine();
    const id = S.state.partner || 'twater';
    if (!L) return '';
    const src = (window.HEROIMG && HEROIMG.bust) ? HEROIMG.bust(id) : '';
    return '<div class="tr bust" style="' + (style || '') + '">' +
      (src ? '<img src="' + src + '" alt="' + esc(L.trainer) + '">' : '') + '</div>';
  }

  const UI = {
    LINES: LINES,
    esc: esc,
    pickLine: pickLine,
    linePack: linePack,
    partnerArt: partnerArt,
    trainerArt: trainerArt,

    go: function (name, opt) {
      if (name === 'home' && S.state.partner && S.timeUp()) name = 'locked';
      window.GAME && window.GAME.stopTimer && window.GAME.stopTimer();
      if (window.TK && ['game', 'result', 'battle', 'puzzle', 'poko'].indexOf(name) < 0) TK.stop();
      const tt = $('#toast'); if (tt) tt.classList.remove('on');
      $$('.screen').forEach(function (s) { s.classList.remove('on'); });
      const sc = $('#scr-' + name);
      if (sc) sc.classList.add('on');
      const top = $('#topbar'), tab = $('#tabbar');
      const homeLike = ['home', 'dex', 'settings', 'wrong'].indexOf(name) >= 0;
      top.classList.toggle('hide', !homeLike);
      tab.classList.toggle('hide', !homeLike);
      $$('#tabbar .tab').forEach(function (t) {
        t.classList.toggle('on', t.dataset.tab === (name === 'home' ? 'home' : name === 'dex' ? 'dex' : name === 'settings' ? 'settings' : ''));
      });
      if (name === 'home') UI.renderHome();
      if (name === 'dex') UI.renderDex();
      if (name === 'settings') UI.renderSettings();
      if (name === 'wrong') UI.renderWrong();
      if (name === 'locked') UI.renderLocked();
      if (name === 'gate') UI.renderGate();
      if (name === 'level') UI.renderLevel();
      if (window.TK) TK.render();
      window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    },

    /* ── 오늘의 학습 완료 확인 잠금 ── */
    showGate: function () {
      // 코드를 넣어 열었을 때만 통과한다(자동 해제 없음).
      if (S.gateUnlocked()) { UI.go('home'); return; }
      UI.go('gate');
    },

    renderGate: function () {
      if (S.gateUnlocked()) { UI.go('home'); return; }
      const html = '<div class="gate-wrap">' +
        '<div class="gate-trio">' +
        ['liko', 'roy', 'dot'].map(function (h) {
          const src = (window.HEROIMG && HEROIMG.byId(h)) || '';
          const nm = { liko: '리코', roy: '로드', dot: '도트' }[h];
          return '<span class="gt"><i style="background-image:url(\'' + src + '\')"></i><b>' + nm + '</b></span>';
        }).join('') +
        '</div>' +
        '<div class="gate-ico">🔒</div>' +
        '<h2>오늘의 공부를<br>먼저 마쳐요!</h2>' +
        '<p class="gate-msg">오늘의 공부 스케줄러 미션을 <b>100% 완료</b>하면 나오는<br><b>[게임 입장 코드]</b>를 입력해 주세요!</p>' +
        '<div class="gate-code-row">' +
        '<input class="gate-input" id="gateCode" placeholder="JM-MMDD-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false">' +
        '<button class="btn primary" id="gateCodeOk">입장</button>' +
        '</div>' +
        '<div class="pin-err" id="gateErr"></div>' +
        '<div class="gate-form">예: <b>JM-0101-0000</b> 형식 (대소문자·공백은 상관없어요)</div>' +
        '<button class="btn wide" id="gateDex">📕 도감 보기</button>' +
        '<div class="small-note">입장 코드는 공부 스케줄러에서 오늘의 미션을 모두 마치면 화면에 나와요.</div>' +
        '</div>';
      $('#scr-gate').innerHTML = html;
      const submit = function () {
        const v = $('#gateCode').value;
        if (S.isMasterCode(v)) {
          S.setMaster(true);
          SND.fanfare();
          UI.go('home');
          UI.toast('🔑 마스터 모드 — 언제든 자유롭게 모험할 수 있어요');
          return;
        }
        if (S.checkEntryCode(v)) {
          // 오늘 2시간을 모두 썼으면 코드로도 게임을 시작할 수 없다(마스터 코드만 가능)
          if (S.timeUp()) {
            SND.wrong();
            $('#gateErr').textContent = '오늘 정해진 게임시간을 다 사용해서 오늘은 더 이상 게임 진행이 불가합니다.';
            UI.toast('오늘 정해진 게임시간을 다 사용해서 오늘은 더 이상 게임 진행이 불가합니다.');
            const inp2 = $('#gateCode');
            inp2.classList.add('shake-motion');
            setTimeout(function () { inp2.classList.remove('shake-motion'); }, 450);
            return;
          }
          S.unlockGate('code');
          SND.fanfare();
          UI.go('home');
          UI.toast('오늘의 게임이 열렸어요! 즐겁게 모험해요');
        } else {
          SND.wrong();
          $('#gateErr').textContent = '입장 코드가 맞지 않아요. 오늘 날짜 코드인지 확인해 주세요.';
          const inp = $('#gateCode');
          inp.classList.add('shake-motion');
          setTimeout(function () { inp.classList.remove('shake-motion'); }, 450);
        }
      };
      $('#gateCodeOk').addEventListener('click', function () { SND.tap(); submit(); });
      $('#gateCode').addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
      $('#gateDex').addEventListener('click', function () { SND.tap(); UI.go('dex'); });
    },

    /* ── 하루 시간 잠금 ── */
    showLocked: function () {
      if (window.SND) SND.stopBgm();
      UI.go('locked');
      if (window.TK) TK.render();
    },

    renderLocked: function () {
      const t = S.state.time;
      const used = Math.min(t.playedMs || 0, S.timeLimitMs());
      const extraUsed = Math.min(t.extraMs || 0, S.EXTRA_MAX_MS);
      const extraFull = S.extraLeftMs() <= 0;
      const left = S.timeLeftMs();
      const html = '<div class="lock-wrap">' +
        '<div class="lock-moon">🌙</div>' +
        '<h2>오늘의 모험 시간<br>(2시간)이 끝났어요!</h2>' +
        '<p class="lock-msg">오늘 정해진 게임시간을 다 사용해서 오늘은 더 이상 게임 진행이 불가합니다.<br>' + (extraFull
          ? '연장한 1시간까지 모두 사용했어요. 정말 잘했어요! 내일 다시 만나요.'
          : '내일 자정에 다시 채워져요!') + '</p>' +
        '<div class="lock-big"><span id="lockLeft">' + (window.TK ? TK.fmt(left) : '00:00:00') + '</span><small>남은 시간</small></div>' +
        '<div class="lock-stats">' +
        '<div><b>' + (t.solved || 0) + '</b><span>오늘 푼 문제</span></div>' +
        '<div><b>+' + (t.expGained || 0) + '</b><span>오늘 얻은 경험치</span></div>' +
        '<div><b>' + (window.TK ? TK.fmtShort(used) : '') + '</b><span>플레이 시간</span></div>' +
        '</div>' +
        '<div class="lock-extra">연장 사용 ' + (window.TK ? TK.fmtShort(extraUsed) : '') + ' / 60분' +
        (extraFull ? ' · 오늘 연장 모두 사용' : '') + '</div>' +
        '<button class="btn primary wide" id="lockMaster">🔑 마스터코드로 열기</button>' +
        '<button class="btn wide" id="lockDex">📕 도감 보기</button>' +
        '<div class="small-note">하루 모험 시간은 2시간이에요. 마스터코드로 +1시간 연장하거나 오늘 무제한으로 열 수 있어요.</div>' +
        '</div>';
      $('#scr-locked').innerHTML = html;
      $('#lockMaster').addEventListener('click', function () {
        SND.tap();
        UI.openMasterLock();
      });
      $('#lockDex').addEventListener('click', function () { SND.tap(); UI.go('dex'); });
    },

    /* 마스터코드 하나로 연장·무제한 (보호자 PIN 없음) */
    openMasterLock: function () {
      const extraLeft = S.extraLeftMs();
      const html = '<div class="modal-back" id="mlBack"><div class="modal">' +
        '<h3>🔑 마스터코드</h3>' +
        /* 24차 — 실제 마스터 코드는 절대 화면에 띄우지 않는다. 형식 예시는 입장 코드와
           전혀 다른 더미(STUDY-0000)만 보여 준다. */
        '<div class="msub">마스터코드를 입력하면 오늘 모험을 이어갈 수 있어요.<br>형식 예: <b>STUDY-0000</b> (실제 코드와 다른 예시예요)</div>' +
        '<label class="pin-lab">마스터코드<input class="gate-input" id="mlCode" placeholder="STUDY-0000" autocomplete="off" autocapitalize="characters" spellcheck="false" style="text-transform:uppercase"></label>' +
        '<div class="pin-err" id="mlErr"></div>' +
        '<div class="modal-btns" id="mlBtns">' +
        '<button class="btn primary wide" id="mlOk">확인</button>' +
        '<button class="btn wide" id="mlCancel">취소</button>' +
        '</div></div></div>';
      $('#modal-root').innerHTML = html;
      const close = function () { $('#modal-root').innerHTML = ''; };
      $('#mlCancel').addEventListener('click', close);
      $('#mlBack').addEventListener('click', function (e) { if (e.target.id === 'mlBack') close(); });
      const submit = function () {
        const v = $('#mlCode').value || '';
        if (!S.isMasterCode(v)) {
          $('#mlErr').textContent = '마스터코드가 맞지 않아요.';
          SND.wrong();
          const inp = $('#mlCode'); inp.value = '';
          inp.classList.add('shake-motion');
          setTimeout(function () { inp.classList.remove('shake-motion'); }, 450);
          return;
        }
        SND.fanfare();
        const left = S.extraLeftMs();
        $('#modal-root').innerHTML = '<div class="modal-back" id="mlBack2"><div class="modal">' +
          '<h3>🔓 마스터 확인</h3>' +
          '<div class="msub">오늘 모험을 어떻게 열까요?</div>' +
          '<div class="modal-btns">' +
          '<button class="btn primary wide" id="mlExt"' + (left > 0 ? '' : ' disabled') + '>⏱ +1시간 연장' + (left > 0 ? '' : ' (한도 사용)') + '</button>' +
          '<button class="btn blue wide" id="mlUnlimited">♾ 오늘 무제한</button>' +
          '<button class="btn wide" id="mlClose2">닫기</button>' +
          '</div></div></div>';
        $('#mlClose2').addEventListener('click', function () { $('#modal-root').innerHTML = ''; });
        const ext = $('#mlExt');
        if (ext) ext.addEventListener('click', function () {
          const got = S.grantExtra(60 * 60000);
          $('#modal-root').innerHTML = '';
          if (!got) { UI.toast('오늘 연장 한도를 모두 사용했어요'); return; }
          SND.fanfare();
          UI.toast('1시간을 연장했어요!');
          if (S.timeUp()) UI.renderLocked(); else UI.go('home');
          if (window.TK) TK.render();
        });
        const unl = $('#mlUnlimited');
        unl.addEventListener('click', function () {
          S.setMaster(true);
          $('#modal-root').innerHTML = '';
          SND.fanfare();
          UI.toast('오늘은 무제한 모험 모드예요!');
          UI.go('home');
        });
      };
      $('#mlOk').addEventListener('click', submit);
      $('#mlCode').addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
      setTimeout(function () { const f = $('#mlCode'); if (f) f.focus(); }, 200);
    },

    openExtend: function () {
      const left = S.extraLeftMs();
      const used = Math.min(S.state.time.extraMs || 0, S.EXTRA_MAX_MS);
      const opts = [15, 30, 60];
      let html = '<div class="modal-back" id="extBack"><div class="modal">' +
        '<h3>⏳ 모험 시간 연장</h3>' +
        '<div class="msub">오늘 연장 ' + (window.TK ? TK.fmtShort(used) : '') + ' / 60분 사용 · 남은 연장 ' + (window.TK ? TK.fmtShort(left) : '') + '</div>';
      if (left > 0) {
        html += '<div class="modal-btns">';
        opts.forEach(function (m) {
          html += '<button class="btn ' + (m === 30 ? 'primary' : '') + ' wide" data-ext="' + m + '"' +
            (m * 60000 > left ? ' disabled' : '') + '>+' + m + '분' + (m * 60000 > left ? ' (한도 초과)' : '') + '</button>';
        });
        html += '</div>';
      } else {
        html += '<div class="ext-done">오늘 연장 가능한 1시간을 모두 사용했어요. 내일 다시 만나요!</div>';
      }
      html += '<div class="modal-btns"><button class="btn wide" id="extClose">닫기</button></div></div></div>';
      $('#modal-root').innerHTML = html;
      const close = function () { $('#modal-root').innerHTML = ''; };
      $('#extClose').addEventListener('click', close);
      $('#extBack').addEventListener('click', function (e) { if (e.target.id === 'extBack') close(); });
      $$('#extBack [data-ext]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.disabled) return;
          const mins = parseInt(b.dataset.ext, 10);
          const got = S.grantExtra(mins * 60000);
          if (!got) { SND.wrong(); return; }
          SND.fanfare();
          close();
          if (window.TK) TK.render();
          UI.go('home');
          UI.toast(Math.round(got / 60000) + '분을 연장했어요!');
        });
      });
    },

    toast: function (msg) {
      const t = $('#toast');
      t.textContent = msg;
      t.classList.add('on');
      clearTimeout(UI._toastT);
      UI._toastT = setTimeout(function () { t.classList.remove('on'); }, 1800);
    },

    /* ── 시작 화면 ── */
    renderSplash: function () {
      /* 처음 화면에서는 캐릭터(파트너)를 고르지 않는다 — 각 게임 안에서 고른다.
         처음이면 바로 수준·난이도 고르기로, 진행이 있으면 이어하기로 간다. */
      const saved = !!S.state.seenIntro;
      const html =
        '<div class="splash">' +
        '<div class="sw-splash-hero">' +
        '<div class="splash-logo"><span class="logo-pika">●</span> POKÉMON ADVENTURE STUDY</div>' +
        '<h1>재민\'s<br><span class="accent">리코와 로드</span>의 모험</h1>' +
        '<div class="sub">문제를 풀며 포켓몬 친구를 키우는 학습 모험</div>' +
        '<div class="splash-stage">' +
        '<div class="sun"></div><div class="cloud c1"></div><div class="cloud c2"></div>' +
        '<div class="hill h1"></div><div class="hill h2"></div>' +
        '<div class="walker trio">' +
        '<div class="pair"><span class="hpic" style="background-image:url(\'' + ((window.HEROIMG && HEROIMG.liko) || '') + '\')"></span>' +
        '<span class="mon bob">' + P.art('naoha') + '</span><b>리코</b></div>' +
        '<div class="pair"><span class="hpic" style="background-image:url(\'' + ((window.HEROIMG && HEROIMG.roy) || '') + '\')"></span>' +
        '<span class="mon bob" style="animation-delay:.3s">' + P.art('twater') + '</span><b>로드</b></div>' +
        '<div class="pair"><span class="hpic" style="background-image:url(\'' + ((window.HEROIMG && HEROIMG.dot) || '') + '\')"></span>' +
        '<span class="mon bob" style="animation-delay:.6s">' + P.art('kuwass') + '</span><b>도트</b></div>' +
        '</div></div>' +
        '</div>' +
        '<div class="start-row">' +
        (saved
          ? '<button class="btn primary wide" id="btnContinue">▶ 모험 이어하기</button>' +
            '<button class="btn wide" id="btnNewStart">수준·난이도 다시 고르기</button>'
          : '<button class="btn primary wide" id="btnStart">▶ 모험 시작하기</button>') +
        '</div>' +
        '<div class="small-note">인터넷 없이도 즐길 수 있어요 · 진행 상황은 이 기기에 자동 저장</div>' +
        '</div>';
      $('#scr-splash').innerHTML = html;
      const bs = $('#btnStart'), bc = $('#btnContinue'), bn = $('#btnNewStart');
      if (bs) bs.addEventListener('click', function () { SND.resume(); SND.tap(); UI.go('level'); });
      if (bc) bc.addEventListener('click', function () {
        SND.resume(); SND.tap(); UI.startBgmIfNeeded();
        if (!S.gateUnlocked()) UI.showGate(); else UI.go('home');
      });
      if (bn) bn.addEventListener('click', function () { SND.resume(); SND.tap(); UI.go('level'); });
    },

    startBgmIfNeeded: function () {
      if (S.state.sound.bgm) SND.setBgm(true);
    },

    /* ── 첫 화면: 수준(학년·나이대·통합) + 난이도(기본·도전·심화) ──
       캐릭터(파트너) 선택은 없다 — 각 게임 안에서 고른다.
       난이도는 2~3개를 함께 고를 수 있고, 고른 단계가 문제에 섞여 나온다. */
    renderLevel: function () {
      const st = S.state;
      const mode = st.level.mode;
      let list = S.GRADES;
      if (mode === 'age') list = S.AGES;
      if (mode === 'mix') list = [S.MIX];
      const ds = S.diffs();
      const DIFF_ICON = { basic: '🌱', challenge: '🔥', deep: '💎' };
      const DIFF_DESC = { basic: '해당 학년 기본', challenge: '한 단계 위', deep: '두 단계 위' };
      let html = '<div class="lvl-wrap">' +
        '<div class="lvl-head">' +
        '<h2>수준과 난이도를 골라 주세요</h2>' +
        '<div class="lvl-sub">학년·나이대로 문제 범위를, 난이도로 문제 단계를 정해요</div></div>' +
        '<div class="lvl-sec"><b>1</b><span>수준</span><i class="line"></i></div>' +
        '<div class="tabs">' +
        '<button data-lmode="grade" class="' + (mode === 'grade' ? 'on' : '') + '">학년별</button>' +
        '<button data-lmode="age" class="' + (mode === 'age' ? 'on' : '') + '">나이대별</button>' +
        '<button data-lmode="mix" class="' + (mode === 'mix' ? 'on' : '') + '">통합</button>' +
        '</div>';
      if (mode === 'mix') {
        html += '<div class="grade-grid"><button class="grade-btn ' + (st.level.id === 'mix' ? 'on' : '') + '" data-lid="mix">' +
          '<span>🔀 통합</span><small>전 수준 혼합</small></button></div>';
      } else {
        html += '<div class="grade-grid">';
        list.forEach(function (l) {
          html += '<button class="grade-btn ' + (st.level.id === l.id ? 'on' : '') + '" data-lid="' + l.id + '">' +
            '<span>' + l.name + '</span><small>' + l.sub.replace(l.name, '').trim() + '</small></button>';
        });
        html += '</div>';
      }
      html += '<div class="lvl-sec"><b>2</b><span>난이도</span><em>' + ds.length + '/3 선택</em><i class="line"></i></div>' +
        '<div class="diff-row diff-multi">' +
        ['basic', 'challenge', 'deep'].map(function (d) {
          const on = ds.indexOf(d) >= 0;
          return '<button data-diffc="' + d + '" class="diff-btn diff-' + d + (on ? ' on' : '') + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
            '<span class="di">' + DIFF_ICON[d] + '</span>' +
            '<span class="dn">' + S.DIFF_NAME[d] + '</span>' +
            '<span class="dd">' + DIFF_DESC[d] + '</span>' +
            '<span class="ck" aria-hidden="true">' + (on ? '✓' : '') + '</span></button>';
        }).join('') +
        '</div>' +
        '<div class="diff-hint">' + (ds.length >= 3
          ? '<b>3단계 모두</b> 골랐어요 — 기본·도전·심화 문제가 골고루 섞여 나와요'
          : '고른 <b>' + ds.length + '단계</b> 문제가 섞여 나와요 · 최소 2개, 하나 더 고를 수 있어요') + '</div>';
      const t = S.tier();
      html += '<div class="range-note">' + (t === null
        ? '통합 모드예요. 쉬운 문제부터 어려운 문제까지 섞여 나와요.'
        : '지금 수준: <b>' + esc(S.levelLabel()) + '</b> · 문제 단계 ' + (t + 1) + '/5 · 난이도 <b>' + esc(S.diffLabel()) + '</b>') + '</div>';
      html += '<div class="lvl-start"><button class="btn primary wide" id="lvlDone">이 수준으로 시작</button></div></div>';
      $('#scr-level').innerHTML = html;
      $$('#scr-level .tabs button').forEach(function (b) {
        b.addEventListener('click', function () {
          SND.tap();
          const m = b.dataset.lmode;
          st.level.mode = m;
          if (m === 'age') st.level.id = 'a1';
          else if (m === 'mix') st.level.id = 'mix';
          else st.level.id = 'e4';
          S.save();
          UI.renderLevel();
        });
      });
      $$('#scr-level [data-diffc]').forEach(function (b) {
        b.addEventListener('click', function () {
          const d = b.dataset.diffc;
          const cur = S.diffs();
          if (cur.length <= 2 && cur.indexOf(d) >= 0) {       /* 최소 2개는 유지 */
            SND.wrong();
            UI.toast('난이도는 2개 이상 선택해 주세요');
            return;
          }
          SND.tap();
          S.toggleDiff(d);
          UI.renderLevel();
        });
      });
      $$('#scr-level .grade-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          SND.tap();
          st.level.id = b.dataset.lid;
          S.save();
          UI.renderLevel();
        });
      });
      $('#lvlDone').addEventListener('click', function () {
        SND.tap();
        UI.startBgmIfNeeded();
        S.state.seenIntro = true; S.save();
        if (!S.gateUnlocked()) UI.showGate(); else UI.go('home');
      });
    },

    /* ── 파트너(캐릭터) 바꾸기 ──
       홈 화면 맨 위에서 언제든 바꿔도 경험치·진화 단계는 그대로 남아
       키운 성장은 사라지지 않는다. 홈·게임·설정 모두 이 값을 함께 본다. */
    setPartner: function (key) {
      if (!LINES[key] || !P.LINES[key]) return false;
      if ((S.state.partner || 'twater') === key) return false;
      S.state.partner = key;
      S.save();
      const stg = P.LINES[key].stages[Math.min(S.state.stage || 0, 2)];
      if (window.SND && SND.cry) { try { SND.cry(stg); } catch (e) {} }
      UI.renderHome();
      if (window.TK && TK.render) TK.render();
      UI.toast(LINES[key].trainer + ' & ' + josa(LINES[key].partner, '으로', '로') + ' 바꿨어요');
      return true;
    },

    /* ── 홈 : 스위치 게임 런처 ── */
    renderHome: function () {
      const st = S.state;
      const p = S.partner();
      const tier = S.tier();
      const expMax = 120;
      const expPct = Math.min(100, Math.round((st.exp % expMax) / expMax * 100));
      const next = S.nextEvo();
      const lp = LINES[st.partner] || LINES.twater;
      const stageName = p ? p.name : '';
      const subjClass = { kor: 'kor', math: 'math', eng: 'eng', hist: 'hist', sci: 'sci', hanja: 'hanja', soc: 'soc', core3: 'core3', socsci: 'socsci', histonly: 'hist', all6: 'all6' };
      const curPartner = LINES[st.partner] ? st.partner : 'twater';

      /* ── 내 파트너 바꾸기 — 과목 선택 화면 맨 위 ──
         리코·로드·도트를 한 번에 갈아 끼운다. 누르면 바로 저장되고
         홈의 그림·색·이름·대사와 이후 게임·설정까지 같은 캐릭터로 이어진다.
         (경험치·진화 단계는 그대로 두어 키운 성장은 사라지지 않는다) */
      let ptHtml = '<div class="pt-bar" role="group" aria-label="내 파트너 바꾸기">' +
        '<div class="pt-hd"><b>내 파트너</b><span>지금 함께하는 친구</span><i class="line"></i><em>탭해서 바꾸기</em></div>' +
        '<div class="pt-row">';
      ['naoha', 'twater', 'kuwass'].forEach(function (k) {
        const pl = LINES[k], pl2 = P.LINES[k];
        if (!pl || !pl2) return;
        const on = curPartner === k;
        ptHtml += '<button type="button" class="pt-btn' + (on ? ' on' : '') + '" data-partner="' + k + '" ' +
          'aria-pressed="' + (on ? 'true' : 'false') + '" title="' + esc(pl.trainer + ' & ' + pl.partner) + '">' +
          '<span class="pt-av">' + monArt(pl2.stages[0]) + '</span>' +
          '<span class="pt-nm"><b>' + esc(pl.trainer) + '</b><small>' + esc(pl.partner) + '</small></span>' +
          '<span class="pt-ck" aria-hidden="true">✓</span></button>';
      });
      ptHtml += '</div></div>';

      let html = '<div class="sw-home">' + ptHtml;
      html += '<div class="sw-hero" data-pt="' + curPartner + '">' +
        '<div class="sw-hero-art">' + partnerArt(lp.anim) + trainerArt() + '</div>' +
        '<div class="sw-hero-info">' +
        '<div class="sw-hello">PALDEA ADVENTURE</div>' +
        '<div class="sw-hero-name">' + esc(stageName) + ' <span class="sw-lv">Lv.' + S.levelNum() + '</span></div>' +
        '<div class="sw-hero-sub">' + esc(lp.trainer) + '의 파트너 · ' + esc(p ? p.kind : '') + '</div>' +
        '<div class="sw-exp"><i style="width:' + expPct + '%"></i></div>' +
        '<div class="sw-exp-txt"><span>EXP ' + st.exp + '</span><span>' + (next === null ? '최종 진화 완료' : '진화까지 ' + Math.max(0, next)) + '</span></div>' +
        '</div></div>';

      html += '<div class="sw-stats">' +
        '<div class="sw-stat"><div class="ico">🪙</div><div class="v">' + st.coins + '</div><div class="k">코인</div></div>' +
        '<div class="sw-stat"><div class="ico">🔴</div><div class="v">' + st.balls + '</div><div class="k">몬스터볼</div></div>' +
        '<div class="sw-stat"><div class="ico">📕</div><div class="v">' + S.dexCount() + '<span style="font-size:10px;color:#8C97AE">/' + S.DEX.length + '</span></div><div class="k">도감</div></div>' +
        '</div>';

      html += '<button class="sw-levelpick" id="pickLevel">' +
        '<span class="tag">LEVEL</span>' +
        '<span class="lvtxt"><b>🎯 ' + esc(S.levelLabel()) + '</b>' +
        '<small>난이도 ' + esc(S.diffLabel()) + '</small></span>' +
        '<span class="go">변경 ›</span></button>';

      if (!S.gateUnlocked()) {
        html += '<button class="sw-gate" id="homeGate">🔒 오늘의 공부 미션을 마치면 게임이 열려요 · 입장 코드 입력 ›</button>';
      }

      html += '<button class="mix-card sw-mix" data-sub="mix">' +
        '<span class="mix-ico">' + subjChips(S.MIXSUB.subs, 'g3') + '</span>' +
        '<span class="mix-body"><b>전과목 섞기 · 통합 모험</b>' +
        '<small>국어·영어·수학·사회·과학·역사 6과목을 한 판에 골고루 섞어요</small></span>' +
        '<span class="play">▶ 시작</span></button>';

      html += '<div class="sw-sec"><b>과목을 골라 모험하기</b><span class="cnt">4가지 묶음 + 전과목 × 3게임</span><span class="line"></span></div>';
      html += '<div class="sw-grid subj-grid">';
      S.CHOICES.forEach(function (su) {
        const best = st.best[su.id] || 0;
        const bestTxt = best ? '최고 ' + best + '점' : '첫 도전';
        const hanjaTxt = su.hanja && st.hanjaLevel ? (st.hanjaLevel === 'all' ? '전체 급수' : S.hanjaLevelName(st.hanjaLevel)) : '';
        html += '<button class="sw-tile subj ' + (subjClass[su.id] || '') + (su.wide ? ' wide' : '') + '" data-sub="' + su.id + '">' +
          '<span class="em">' + subjChips(su.subs || [su.id]) + '</span>' +
          '<div class="nm">' + su.name + (su.hanja && hanjaTxt ? ' <span class="hanja-lv">' + esc(hanjaTxt) + '</span>' : '') + '</div>' +
          '<div class="mt">' + esc(su.tag) + '</div>' +
          '<div class="best">' + bestTxt + '</div>' +
          '</button>';
      });
      html += '</div>';

      html += '<div class="sw-sec"><b>오늘의 팁</b><span class="line"></span></div>';
      html += '<div class="sw-tip">' +
        '맞힌 문제만큼 파트너가 자라고 코인이 쌓여요. <b>코인 60개</b>로 몬스터볼을 사서 야생 포켓몬을 잡아 보세요.' +
        '<br><button class="sw-buy" id="buyBallChip">🪙 60 → ⚪ 몬스터볼 1개</button></div>';
      html += '<div class="sw-hint"><span><i class="sw-key a">A</i>결정</span><span><i class="sw-key b">B</i>뒤로</span><span><i class="sw-key y">Y</i>도감</span></div>';
      html += '</div>';

      $('#scr-home').innerHTML = html;
      $$('#scr-home .pt-btn').forEach(function (b) {
        b.addEventListener('click', function () {
          SND.tap();
          UI.setPartner(b.dataset.partner);
        });
      });
      $('#pickLevel').addEventListener('click', function () { SND.tap(); UI.go('level'); });
      const hg = $('#homeGate');
      if (hg) hg.addEventListener('click', function () { SND.tap(); UI.showGate(); });
      $('#buyBallChip').addEventListener('click', function () {
        if (S.buyBall()) { SND.capture(); UI.toast('몬스터볼을 하나 샀어요!'); UI.renderHome(); }
        else { SND.wrong(); UI.toast('코인이 부족해요 (60개 필요)'); }
      });
      $$('#scr-home .subj, #scr-home .mix-card').forEach(function (b) {
        b.addEventListener('click', function () {
          SND.tap();
          UI.openSubject(b.dataset.sub);
        });
      });
    },

    openSubject: function (sid) {
      if (!S.gateUnlocked()) { UI.showGate(); return; }
      S.state.lastSubject = sid;
      S.save();
      /* 고른 과목(묶음)의 그 학년 문제 은행을 미리 받아 둔다 — 게임 첫 문제부터
         해당 학년·과목 문항이 나오게 */
      if (window.QUIZ && QUIZ.ensureFor) { try { QUIZ.ensureFor(sid); } catch (e) {} }
      UI.go('modes');
      UI.renderModes(sid);
    },

    /* 게임에서 벗어날 때 돌아오는 '3가지 게임 선택' 화면 */
    goModes: function (sid) {
      const st = S.state;
      let id = sid || st.lastSubject || 'mix';
      if (!S.subject(id)) id = 'mix';
      if (st.partner && S.timeUp()) { UI.go('locked'); return; }
      UI.go('modes');
      UI.renderModes(id);
    },

    /* ── 모드 선택 : 게임 카드 ── */
    renderModes: function (sid) {
      const s = S.subject(sid);
      if (!s) return UI.go('home');
      const st = S.state;
      const p = S.partner();
      const KINDS = ['k-tera', 'k-puzzle', 'k-poko'];
      const TAGS = ['⚡ TERA RAID', '🧩 ARCADE', '🏡 LIFE SIM'];
      const COLORS = ['linear-gradient(135deg,#B98CFF,#7B4BE0)', 'linear-gradient(135deg,#4A6BFF,#21B7D6)', 'linear-gradient(135deg,#45B564,#2E8C4A)'];

      let html = '<div class="sw-modes">';
      html += '<div class="sw-modebar"><button class="sw-back" id="mdHome"><span class="ar" aria-hidden="true">‹</span>처음 화면</button></div>';
      html += '<div class="sw-modehead">' +
        '<div class="badge" style="background:' + s.color + '">' +
        (s.subs ? subjChips(s.subs, 'g2') : s.emoji) + '</div>' +
        '<div><h2>' + s.name + ' 모험</h2>' +
        '<div class="sub">' + esc(S.levelLabel()) + ' · 3가지 게임 모드</div></div></div>';

      if (s.hanja) {
        html += '<div class="sw-sec" style="margin-top:0"><b>한자 급수</b><span class="line"></span></div>';
        html += '<div class="sw-gradechips">';
        (window.DATA.hanja.levels).forEach(function (lv) {
          html += '<button class="sw-chip ' + (st.hanjaLevel === lv.id ? 'on' : '') + '" data-hl="' + lv.id + '">' + lv.name + '</button>';
        });
        html += '</div>';
      }

      s.modes.forEach(function (m, i) {
        const key = sid + ':' + m.id;
        const best = (st.modeBest && st.modeBest[key]) || 0;
        const locked = s.hanja && !st.hanjaLevel;
        html += '<button class="sw-mode-card mode-card ' + KINDS[i] + '" data-mode="' + m.id + '"' + (locked ? ' disabled' : '') + '>' +
          '<div class="preview"><span class="pt">' + TAGS[i] + '</span>' +
          '<div class="art">' + (p ? P.art(p.id) : '') + '</div></div>' +
          '<div class="info">' +
          '<span class="num" style="background:' + COLORS[i] + '">' + (i + 1) + '</span>' +
          '<div class="txt"><div class="t">' + m.icon + ' ' + m.name + '</div><div class="d">' + m.desc + '</div></div>' +
          '<span class="best' + (best ? '' : ' none') + '">' + (best ? '최고 ' + best + '점' : '첫 도전') + '</span>' +
          '</div></button>';
      });

      html += '<div class="sw-hintbar"><button class="sw-diffchip" id="mdDiff">난이도 · ' + esc(S.diffLabel()) + ' ›</button>' +
        '<span>문제는 매번 새로 섞여요</span></div>';
      html += '<div class="sw-hint"><span><i class="sw-key a">A</i>플레이</span><span><i class="sw-key b">B</i>뒤로</span></div>';
      html += '</div>';

      $('#scr-modes').innerHTML = html;
      const mh = $('#mdHome');
      if (mh) mh.addEventListener('click', function () { SND.tap(); UI.go('home'); });
      const md = $('#mdDiff');
      if (md) md.addEventListener('click', function () { SND.tap(); UI.go('level'); });
      $$('#scr-modes .hanja-levels button, #scr-modes [data-hl]').forEach(function (b) {
        b.addEventListener('click', function () {
          SND.tap();
          st.hanjaLevel = b.dataset.hl;
          S.save();
          UI.renderModes(sid);
        });
      });
      $$('#scr-modes .mode-card').forEach(function (b) {
        b.addEventListener('click', function () {
          if (s.hanja && !st.hanjaLevel) { UI.toast('한자 급수를 먼저 골라 주세요'); return; }
          SND.tap();
          const md = S.mode(sid, b.dataset.mode);
          if (md && md.kind === 'tera' && window.BATTLE) window.BATTLE.start(sid);
          else if (md && md.kind === 'puzzle' && window.PUZZLE) window.PUZZLE.start(sid);
          else if (md && md.kind === 'poko' && window.POKO) window.POKO.open(sid);
          else window.GAME.start(sid, b.dataset.mode);
          if (window.QUIZ && QUIZ.ensureFor) QUIZ.ensureFor(sid);
        });
      });
    },

    /* ── 결과 ── */
    renderResult: function (r) {
      const pct = Math.round(r.correct / r.total * 100);
      const stars = pct >= 90 ? 3 : pct >= 65 ? 2 : pct >= 35 ? 1 : 0;
      const st = S.state;
      const lp = LINES[st.partner] || LINES.twater;
      let html = '<div class="result-top">' +
        '<div class="stars">' + [0, 1, 2].map(i => '<span class="' + (i < stars ? 'on' : '') + '">★</span>').join('') + '</div>' +
        '<div class="result-title">' + (stars === 3 ? '완벽한 모험!' : stars === 2 ? '멋진 모험!' : stars === 1 ? '좋은 출발!' : '다시 도전!') + '</div>' +
        '<div class="result-sub">' + esc(r.subjectName) + ' · ' + esc(r.modeName) + '</div>' +
        '</div>';

      html += '<div class="card score-box" style="text-align:center">' +
        '<div class="score-lab">이번 점수</div>' +
        '<div class="score-big">' + r.score + '</div>' +
        '<div class="muted" style="font-size:12px">정답 ' + r.correct + ' / ' + r.total + ' · 정답률 ' + pct + '%' + (r.bestStreak > 1 ? ' · 최고 콤보 ' + r.bestStreak : '') + '</div>' +
        '<div class="gain-row">' +
        '<div class="gain"><div class="v">+' + r.exp + '</div><div class="k">경험치</div></div>' +
        '<div class="gain"><div class="v">+' + r.coins + '</div><div class="k">코인</div></div>' +
        '<div class="gain"><div class="v">+' + r.balls + '</div><div class="k">몬스터볼</div></div>' +
        '</div></div>';

      html += '<div class="row" style="margin-top:10px;align-items:flex-start">' +
        '<div style="width:46px;flex:0 0 46px">' + trainerArt() + '</div>' +
        '<div class="bubble-box" style="flex:1;font-size:12.5px"><div class="bubble-who">' + esc(lp.trainer) + '</div>' +
        esc(r.line) + '</div></div>';

      if (r.wrongList && r.wrongList.length) {
        html += '<div class="sec-title">이번에 틀린 문제<span class="line"></span></div><div class="wrong-mini">';
        r.wrongList.slice(0, 4).forEach(function (w) {
          html += '<div class="wm"><b>' + esc(w.q) + '</b><br><span style="color:#8A6A1E">' + esc(w.correct) + '</span></div>';
        });
        html += '</div>';
      }

      html += '<div class="modal-btns" style="margin-top:16px">' +
        (r.wildId ? '<button class="btn yellow wide" id="resCapture">🔴 야생 포켓몬에게 몬스터볼 던지기</button>' : '') +
        '<button class="btn primary wide" id="resAgain">한 번 더 도전</button>' +
        '<button class="btn wide" id="resHome">모험 지도로</button>' +
        '</div>';
      $('#scr-result').innerHTML = html;
      UI.go('result');
      $$('#scr-result .screen').forEach(function(){});
      $('#tabbar').classList.add('hide');
      $('#topbar').classList.add('hide');

      const again = $('#resAgain'), home = $('#resHome'), cap = $('#resCapture');
      if (again) again.addEventListener('click', function () { SND.tap(); window.GAME.start(r.subject, r.mode); });
      if (home) home.addEventListener('click', function () { SND.tap(); UI.go('home'); });
      if (cap) cap.addEventListener('click', function () { SND.tap(); UI.openCapture(r); });
    },

    /* ── 포획 ── */
    openCapture: function (r) {
      const st = S.state;
      const sp = P.byId[r.wildId];
      const acc = r.correct / r.total;
      const chance = Math.max(0.2, Math.min(0.92, 0.35 + acc * 0.55 - Math.max(0, (sp.rarity - 2)) * 0.06));
      const html =
        '<div class="modal-back" id="capBack"><div class="modal" id="capModal">' +
        '<div class="modal-art" id="capArt"><div class="mon bob" id="capMon">' + P.art(sp.id) + '</div></div>' +
        '<h3>야생 ' + esc(josa(sp.name, '이', '가')) + ' 나타났다!</h3>' +
        '<div class="msub">' + esc(sp.kind) + ' · ' + (sp.rarity >= 4 ? '전설' : sp.rarity === 3 ? '희귀' : '보통') + '</div>' +
        '<div class="msub" style="margin-top:6px">' + esc(sp.desc) + '</div>' +
        '<div class="msub" style="margin-top:8px;font-weight:800;color:#7A5B21">포획 확률 ' + Math.round(chance * 100) + '% · 몬스터볼 ' + st.balls + '개</div>' +
        '<div class="modal-btns">' +
        (st.balls > 0
          ? '<button class="btn primary wide" id="throwBall">🔴 몬스터볼 던지기 (1개 사용)</button>'
          : '<button class="btn wide" id="buyBall">🪙 60코인으로 몬스터볼 사기</button>') +
        '<button class="btn wide" id="skipCap">지금은 보내 주기</button>' +
        '</div></div></div>';
      $('#modal-root').innerHTML = html;
      const close = function () { $('#modal-root').innerHTML = ''; };
      $('#skipCap').addEventListener('click', function () { SND.tap(); close(); });
      const capBack = $('#capBack');
      if (capBack) capBack.addEventListener('click', function (e) { if (e.target === capBack) close(); });
      const buy = $('#buyBall');
      if (buy) buy.addEventListener('click', function () {
        if (S.buyBall()) { SND.capture(); UI.toast('몬스터볼을 샀어요!'); UI.openCapture(r); }
        else { SND.wrong(); UI.toast('코인이 부족해요'); }
      });
      const tb = $('#throwBall');
      if (tb) tb.addEventListener('click', function () {
        st.balls = Math.max(0, st.balls - 1); S.save();
        tb.disabled = true;
        $('#capModal').querySelector('.modal-btns').style.opacity = '.4';
        const art = $('#capArt');
        art.innerHTML = '<div class="mon" id="capMon">' + P.art(sp.id) + '</div>' +
          '<div class="ball-throw" style="font-size:52px" id="ballIcon">🔴</div>';
        SND.tone(520, 0.15, 'sine', 0.12, 0, 900);
        setTimeout(function () {
          const bi = $('#ballIcon');
          if (bi) { bi.classList.add('ball-shake'); bi.textContent = '⚪'; }
        }, 900);
        setTimeout(function () {
          const win = Math.random() < chance;
          if (win) {
            SND.capture(); SND.fanfare();
            S.catchMon(sp.id);
            const isNew = r.wildNew;
            $('#capArt').innerHTML = '<div class="mon caught">' + P.art(sp.id) + '</div>';
            $('#capModal').innerHTML =
              '<div class="modal-art">' + '<div class="mon caught">' + P.art(sp.id) + '</div>' + '</div>' +
              '<h3>' + esc(sp.name) + ' 포획 성공!</h3>' +
              '<div class="msub">도감 ' + S.dexCount() + '/' + S.DEX.length + ' 칸이 채워졌어요</div>' +
              '<div class="msub" style="margin-top:8px">' + esc(pickLine('capture')) + '</div>' +
              '<div class="modal-btns"><button class="btn primary wide" id="capDone">좋아!</button></div>';
            SND.speak(LINES[st.partner].trainer, pickLine('capture'));
            SND.cry(sp.id);
            $('#capDone').addEventListener('click', function () { SND.tap(); close(); UI.go('home'); });
            S.addCoins(20); S.save();
          } else {
            SND.wrong();
            $('#capArt').innerHTML = '<div class="mon" style="opacity:.35;filter:grayscale(.6)">' + P.art(sp.id) + '</div>';
            $('#capModal').innerHTML =
              '<div class="modal-art"><div class="mon" style="opacity:.4;filter:grayscale(.7)">' + P.art(sp.id) + '</div></div>' +
              '<h3>' + esc(sp.name) + '이 도망갔다…</h3>' +
              '<div class="msub">몬스터볼이 흔들리다가 열려 버렸어요.</div>' +
              '<div class="msub" style="margin-top:8px">' + esc(LINES[st.partner].trainer) + ': ' + esc(pickLine('wrong')) + '</div>' +
              '<div class="modal-btns"><button class="btn wide" id="capDone">다음에 다시 도전!</button></div>';
            $('#capDone').addEventListener('click', function () { SND.tap(); close(); UI.go('home'); });
          }
        }, 2100);
      });
    },

    /* ── 진화 연출 ── */
    openEvolve: function (oldId, newId, done) {
      const st = S.state;
      const lp = LINES[st.partner];
      const oldSp = P.byId[oldId], newSp = P.byId[newId];
      const html =
        '<div class="modal-back" id="evoBack"><div class="modal" style="text-align:center">' +
        '<h3>축하합니다!</h3>' +
        '<div class="msub">' + esc(josa(oldSp.name, '이', '가')) + ' 진화하려 해요</div>' +
        '<div class="evo-stage" id="evoStage">' +
        '<div class="mon evo-old pop" id="evoOld">' + P.art(oldId) + '</div>' +
        '<div class="evo-new hidden" id="evoNew">' + P.art(newId) + '</div>' +
        '<div class="flash" id="evoFlash"></div>' +
        '<div class="sparkles" id="evoSpark"></div>' +
        '</div>' +
        '<div class="msub" style="font-size:12px;color:#7A5B21" id="evoMsg">빛이 나고 있어…</div>' +
        '<div class="modal-btns"><button class="btn primary wide" id="evoNext" disabled>두근두근…</button></div>' +
        '</div></div>';
      $('#modal-root').innerHTML = html;
      SND.evolve();
      SND.speak(lp.trainer, pickLine('evolve'));
      const sp = $('#evoSpark');
      for (let i = 0; i < 10; i++) {
        const el = document.createElement('i');
        el.style.left = (10 + Math.random() * 80) + '%';
        el.style.top = (12 + Math.random() * 70) + '%';
        el.style.animationDelay = (Math.random() * 0.8) + 's';
        sp.appendChild(el);
      }
      setTimeout(function () {
        const f = $('#evoFlash'); if (f) f.classList.add('on');
        const o = $('#evoOld'); if (o) o.classList.add('hide');
      }, 900);
      setTimeout(function () {
        const n = $('#evoNew'); if (n) n.classList.remove('hidden');
        const o = $('#evoOld'); if (o) o.classList.add('hidden');
        $('#evoMsg').innerHTML = '<b style="font-size:17px;color:#C24334">' + esc(newSp.name) + '</b>' + josa(newSp.name, '으로', '로') + ' 진화했어요!';
        const btn = $('#evoNext');
        btn.disabled = false;
        btn.textContent = '멋져!';
        SND.fanfare();
        SND.cry(newId);
        btn.addEventListener('click', function () {
          SND.tap();
          $('#modal-root').innerHTML = '';
          if (done) done();
        });
      }, 2100);
    },

    /* ── 도감 ── */
    dexFilter: { own: 'all', gen: 'all', type: 'all' },

    renderDex: function () {
      const st = S.state;
      if (UI.dexFilter && UI.dexFilter.full && window.SPECIES_FULL && window.SPECIES_FULL.length) return UI.renderDexFull();
      const total = S.DEX.length;
      const got = S.dexCount();
      const f = UI.dexFilter;
      const gens = [];
      const types = [];
      S.DEX.forEach(function (sp) {
        if (gens.indexOf(sp.gen) < 0) gens.push(sp.gen);
        (sp.type || []).forEach(function (t) { if (types.indexOf(t) < 0) types.push(t); });
      });
      const order = ['노말','불꽃','물','풀','전기','얼음','격투','독','땅','비행','에스퍼','벌레','바위','고스트','드래곤','악','강철','요정','결정','전설'];
      types.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });

      const list = S.DEX.filter(function (sp) {
        if (f.own === 'owned' && !st.dex[sp.id]) return false;
        if (f.own === 'missing' && st.dex[sp.id]) return false;
        if (f.gen !== 'all' && sp.gen !== f.gen) return false;
        if (f.type !== 'all' && (sp.type || []).indexOf(f.type) < 0) return false;
        return true;
      });

      let html = '<div class="center" style="margin:2px 0 10px">' +
        '<h2 style="font-size:21px;font-weight:900">포켓몬 도감</h2>' +
        '<div class="muted" style="font-size:12.5px">모은 친구 ' + got + ' / ' + total + ' · 지금 ' + list.length + '종 보기</div></div>' +
        '<div class="center" style="margin:-4px 0 8px"><button class="btn ghost" id="dexFullBtn" style="font-size:12.5px">🌐 전국도감 1,025종 보기</button></div>' +
        '<div class="dex-head"><div class="dex-bar"><i style="width:' + Math.round(got / total * 100) + '%"></i></div>' +
        '<div style="font-size:12px;font-weight:800;color:#3B6FD4">' + Math.round(got / total * 100) + '%</div></div>';

      html += '<div class="dex-filters">';
      html += '<div class="df-row">' +
        [['all', '전체'], ['owned', '보유'], ['missing', '미보유']].map(function (x) {
          return '<button class="df-chip ' + (f.own === x[0] ? 'on' : '') + '" data-own="' + x[0] + '">' + x[1] + '</button>';
        }).join('') + '</div>';
      html += '<div class="df-row scroll">' +
        '<button class="df-chip ' + (f.gen === 'all' ? 'on' : '') + '" data-gen="all">전체 세대</button>' +
        gens.map(function (g) {
          return '<button class="df-chip ' + (f.gen === g ? 'on' : '') + '" data-gen="' + g + '">' + g + '</button>';
        }).join('') + '</div>';
      html += '<div class="df-row scroll">' +
        '<button class="df-chip ' + (f.type === 'all' ? 'on' : '') + '" data-type="all">전체 타입</button>' +
        types.map(function (t) {
          return '<button class="df-chip tp-' + t + ' ' + (f.type === t ? 'on' : '') + '" data-type="' + t + '">' + t + '</button>';
        }).join('') + '</div>';
      html += '</div>';

      html += '<div class="dex-grid">';
      list.forEach(function (sp) {
        const has = st.dex[sp.id];
        const num = String(sp.no).padStart(3, '0');
        html += '<button class="dex-card ' + (has ? '' : 'lock') + (st.newDex && st.newDex.indexOf(sp.id) >= 0 ? ' new' : '') + '" data-dex="' + sp.id + '">' +
          (has && sp.rarity >= 3 ? '<span class="rarity r' + sp.rarity + '">' + (sp.rarity === 4 ? '★' : '◆') + '</span>' : '') +
          '<div class="dmon">' + P.art(sp.id) + '</div>' +
          '<div class="dname">' + (has ? esc(sp.name) : '???') + '</div>' +
          '<div class="dnum">No.' + num + '</div></button>';
      });
      if (!list.length) html += '<div class="dex-empty">조건에 맞는 포켓몬이 없어요.<br>필터를 바꿔 보세요.</div>';
      html += '</div>';
      html += '<div class="range-note">몬스터볼로 야생 포켓몬을 잡거나 포코피아 마을에 정착시키면 도감이 채워져요. 파트너의 진화 모습도 자동으로 기록돼요.</div>';
      $('#scr-dex').innerHTML = html;
      $$('#scr-dex .dex-card').forEach(function (b) {
        b.addEventListener('click', function () {
          SND.tap();
          UI.openDexDetail(b.dataset.dex);
        });
      });
      $$('#scr-dex [data-own]').forEach(function (b) {
        b.addEventListener('click', function () { SND.tap(); UI.dexFilter.own = b.dataset.own; UI.renderDex(); });
      });
      $$('#scr-dex [data-gen]').forEach(function (b) {
        b.addEventListener('click', function () { SND.tap(); UI.dexFilter.gen = b.dataset.gen; UI.renderDex(); });
      });
      $$('#scr-dex [data-type]').forEach(function (b) {
        b.addEventListener('click', function () { SND.tap(); UI.dexFilter.type = b.dataset.type; UI.renderDex(); });
      });
      const fb = document.getElementById('dexFullBtn');
      if (fb) fb.addEventListener('click', function () { SND.tap(); UI.dexFilter.full = true; UI.dexFullPage = 0; UI.renderDex(); });
    },

    /* 전국도감 1,025종 — 공식 도감 이미지(assets/pokemon)로 보여 준다 */
    renderDexFull: function () {
      const ALL = window.SPECIES_FULL || [];
      const f = UI.dexFilter;
      const per = 120;
      const page = UI.dexFullPage || 0;
      const REG = [['all', '전체'], ['meadow', '초원'], ['forest', '숲'], ['beach', '해변'], ['lake', '호수'], ['canyon', '협곡'], ['desert', '사막'], ['snow', '설산'], ['zero', '에리어 제로']];
      const list = ALL.filter(function (s) {
        if (f.region && f.region !== 'all' && s.r !== f.region) return false;
        if (f.type && f.type !== 'all' && (s.t || []).indexOf(f.type) < 0) return false;
        return true;
      });
      const types = [];
      ALL.forEach(function (s) { (s.t || []).forEach(function (t) { if (types.indexOf(t) < 0) types.push(t); }); });
      let html = '<div class="center" style="margin:2px 0 8px"><h2 style="font-size:20px;font-weight:900">전국도감 1,025종</h2>' +
        '<div class="muted" style="font-size:12.5px">공식 도감 원본 이미지 · 지금 ' + list.length + '종 보기 · 지역별 서식지</div></div>';
      html += '<div class="dex-filters"><div class="df-row scroll">' +
        '<button class="df-chip ' + (!f.region || f.region === 'all' ? 'on' : '') + '" id="dfBack">↩ 내 도감</button>' +
        REG.map(function (r) { return '<button class="df-chip ' + (f.region === r[0] ? 'on' : '') + '" data-reg="' + r[0] + '">' + r[1] + '</button>'; }).join('') + '</div>' +
        '<div class="df-row scroll">' + ['all'].concat(types).map(function (t) {
          return '<button class="df-chip ' + (f.type === t ? 'on' : '') + '" data-ftype="' + t + '">' + (t === 'all' ? '전체 타입' : t) + '</button>';
        }).join('') + '</div></div>';
      html += '<div class="dex-grid">';
      list.slice(page * per, page * per + per).forEach(function (sp) {
        const seen = (S.state.dex || {})['s' + sp.i];
        html += '<button class="dex-card' + (seen ? '' : '') + '" data-full="' + sp.i + '">' +
          '<div class="dmon"><img src="' + (window.ARTLOAD ? ARTLOAD.url('s' + sp.i) : '') + '" alt="" loading="lazy" style="width:64px;height:64px;object-fit:contain"></div>' +
          '<div class="dname">' + esc(sp.k) + '</div><div class="dnum">No.' + String(sp.i).padStart(4, '0') + ' · ' + esc(sp.t.join('/')) + '</div></button>';
      });
      html += '</div>';
      if (list.length > per) {
        html += '<div class="center" style="display:flex;gap:8px;justify-content:center;margin:10px 0">' +
          '<button class="btn ghost" id="dfPrev"' + (page <= 0 ? ' disabled' : '') + '>◀ 이전</button>' +
          '<span class="muted" style="align-self:center;font-size:12px">' + (page + 1) + ' / ' + Math.ceil(list.length / per) + '</span>' +
          '<button class="btn ghost" id="dfNext"' + ((page + 1) * per >= list.length ? ' disabled' : '') + '>다음 ▶</button></div>';
      }
      $('#scr-dex').innerHTML = html;
      const back = document.getElementById('dfBack');
      if (back) back.addEventListener('click', function () { UI.dexFilter.full = false; UI.renderDex(); });
      $$('#scr-dex [data-reg]').forEach(function (b) { b.addEventListener('click', function () { UI.dexFilter.region = b.dataset.reg; UI.dexFullPage = 0; UI.renderDex(); }); });
      $$('#scr-dex [data-ftype]').forEach(function (b) { b.addEventListener('click', function () { UI.dexFilter.type = b.dataset.ftype; UI.dexFullPage = 0; UI.renderDex(); }); });
      $$('#scr-dex [data-full]').forEach(function (b) {
        b.addEventListener('click', function () {
          const sp = (window.SPECIES_FULL_BY_NO || {})[b.dataset.full];
          if (!sp) return;
          const regKo = { meadow: '초원', forest: '숲', beach: '해변', lake: '호수', canyon: '협곡', desert: '사막', snow: '설산', zero: '에리어 제로' }[sp.r] || sp.r;
          $('#modal-root').innerHTML = '<div class="modal-back" id="fullBack"><div class="modal">' +
            '<div class="modal-art"><img src="' + (window.ARTLOAD ? ARTLOAD.url('s' + sp.i) : '') + '" style="width:180px;height:180px;object-fit:contain" alt=""></div>' +
            '<h3>' + esc(sp.k) + '</h3><div class="msub">No.' + String(sp.i).padStart(4, '0') + ' · ' + esc(sp.t.join(' · ')) + '</div>' +
            '<div class="msub" style="margin-top:8px;color:#4B4B55;font-size:13px">서식지 <b>' + esc(regKo) + '</b> · Lv.' + sp.lo + '~' + sp.hi + '</div>' +
            '<div class="modal-btns"><button class="btn wide" id="fullClose">닫기</button></div></div></div>';
          const close = function () { $('#modal-root').innerHTML = ''; };
          $('#fullClose').addEventListener('click', close);
          $('#fullBack').addEventListener('click', function (e) { if (e.target.id === 'fullBack') close(); });
        });
      });
      const pv = document.getElementById('dfPrev'), nx = document.getElementById('dfNext');
      if (pv) pv.addEventListener('click', function () { UI.dexFullPage = Math.max(0, page - 1); UI.renderDex(); });
      if (nx) nx.addEventListener('click', function () { UI.dexFullPage = page + 1; UI.renderDex(); });
    },

    openDexDetail: function (id) {
      const sp = P.byId[id];
      const has = S.state.dex[id];
      const idx = sp.no;
      const html = '<div class="modal-back" id="dexBack"><div class="modal">' +
        '<div class="modal-art"><div class="mon bob" style="filter:' + (has ? 'none' : 'brightness(0) opacity(.2)') + '">' + P.art(id) + '</div></div>' +
        '<h3>' + (has ? esc(sp.name) : '???') + '</h3>' +
        '<div class="msub">No.' + String(idx).padStart(3, '0') + ' · ' + esc(sp.kind) + ' · ' + (sp.rarity >= 4 ? '전설' : sp.rarity === 3 ? '희귀' : '보통') + '</div>' +
        '<div class="msub" style="margin-top:8px;color:#4B4B55;font-size:13px">' + (has ? esc(sp.desc) : '아직 만나지 못한 포켓몬이에요. 모험을 계속해 보세요!') + '</div>' +
        '<div class="modal-btns"><button class="btn wide" id="dexClose">닫기</button></div>' +
        '</div></div>';
      $('#modal-root').innerHTML = html;
      const close = function () { $('#modal-root').innerHTML = ''; };
      $('#dexClose').addEventListener('click', close);
      $('#dexBack').addEventListener('click', function (e) { if (e.target.id === 'dexBack') close(); });
      if (has) { SND.cry(id); }
    },

    /* ── 설정 ── */
    renderSettings: function () {
      const st = S.state;
      const snd = st.sound;
      let html = '<div class="center" style="margin:2px 0 14px">' +
        '<h2 style="font-size:21px;font-weight:900">설정</h2>' +
        '<div class="muted" style="font-size:12.5px">소리와 저장 데이터를 관리해요</div></div>';

      html += '<div class="sec-title">소리<span class="line"></span></div>';
      html += '<div class="set-card">' +
        '<div class="set-row"><span class="si">🔊</span><span class="sl">효과음<div class="sd">정답·오답·진화 소리</div></span>' +
        '<button class="switch ' + (snd.sfx ? 'on' : '') + '" data-snd="sfx" aria-label="효과음"></button></div>' +
        '<div class="set-row"><span class="si">🎵</span><span class="sl">배경음악<div class="sd">모험 분위기의 멜로디</div></span>' +
        '<button class="switch ' + (snd.bgm ? 'on' : '') + '" data-snd="bgm" aria-label="배경음악"></button></div>' +
        '<div class="set-row"><span class="si">🗣️</span><span class="sl">캐릭터 음성<div class="sd">리코·로드·도트의 대사 읽기</div></span>' +
        '<button class="switch ' + (snd.voice ? 'on' : '') + '" data-snd="voice" aria-label="캐릭터 음성"></button></div>' +
        '</div>';

      html += '<div class="sec-title">모험 시간 · 마스터<span class="line"></span></div>';
      const t = S.state.time;
      const tLeft = S.timeLeftMs();
      const extraUsed = Math.min(t.extraMs || 0, S.EXTRA_MAX_MS);
      html += '<div class="set-card">' +
        '<div class="set-row"><span class="si">⏳</span><span class="sl">오늘 플레이 시간<div class="sd">' +
        (window.TK ? TK.fmtShort(Math.min(t.playedMs || 0, S.timeLimitMs())) : '') + ' 사용 · 남은 ' +
        (window.TK ? TK.fmt(tLeft) : '') + ' · 연장 ' + (window.TK ? TK.fmtShort(extraUsed) : '') + '/60분</div></span>' +
        '<button class="chip" id="timeExtend">연장</button></div>' +
        '<div class="set-row"><span class="si">🎒</span><span class="sl">오늘의 게임 잠금<div class="sd">' +
        (S.gateUnlocked() ? '오늘은 열렸어요' : '오늘의 공부 미션을 마치면 열려요') + '</div></span>' +
        '<button class="chip" id="gateManage">' + (S.gateUnlocked() ? '상태' : '열기') + '</button></div>' +
        '<div class="set-row"><span class="si">🔑</span><span class="sl">마스터 코드' +
        '<div class="sd">' + (S.isMaster() ? '켜짐 · 입장 코드와 시간 제한 없이 언제든 접속' : '꺼짐 · 코드로 입장·시간 연장') + '</div></span>' +
        (S.isMaster() ? '<button class="chip" id="masterOff">해제</button>' : '<button class="chip" id="masterOn">입력</button>') + '</div>' +
        '</div>';

      html += '<div class="sec-title">학습 수준<span class="line"></span></div>';
      html += '<button class="level-pick" id="setLevel"><span>🎯 ' + esc(S.levelLabel()) + '</span><span class="go">변경 ›</span></button>';

      html += '<div class="sec-title">기록<span class="line"></span></div>';
      html += '<div class="set-card">' +
        '<div class="set-row"><span class="si">⭐</span><span class="sl">파트너<div class="sd">' + esc(S.trainerName()) + ' &amp; ' + esc(S.partnerName()) + ' · Lv.' + S.levelNum() + '</div></span>' +
        '<span style="font-weight:900;color:#E4573D">EXP ' + st.exp + '</span></div>' +
        '<button class="set-row" id="goWrong" style="width:100%;text-align:left"><span class="si">📝</span><span class="sl">오답 노트<div class="sd">틀린 문제 ' + st.wrongList.length + '개</div></span><span style="color:#B9A98E">›</span></button>' +
        '</div>';

      html += '<div class="sec-title">과목별 기록<span class="line"></span></div>';
      html += '<div class="set-card">';
      S.SUBJECTS.forEach(function (su) {
        const best = st.best[su.id] || 0;
        const wc = st.wrongCount[su.id] || 0;
        html += '<div class="set-row"><span class="si">' + su.emoji + '</span><span class="sl">' + su.name +
          '<div class="sd">최고 ' + (best ? best + '점' : '기록 없음') + ' · 오답 ' + wc + '개</div></span>' +
          '<span style="font-size:11px;font-weight:800;color:' + (best ? '#3B8A55' : '#B5A88E') + '">' + (best ? '도전 완료' : '—') + '</span></div>';
      });
      html += '</div>';

      html += '<div class="sec-title">저장 데이터<span class="line"></span></div>';
      html += '<div class="set-card">' +
        '<button class="set-row" id="expJson" style="width:100%;text-align:left"><span class="si">⬇️</span><span class="sl">JSON으로 내보내기<div class="sd">진행 상황을 파일로 저장</div></span><span style="color:#B9A98E">›</span></button>' +
        '<button class="set-row" id="impJson" style="width:100%;text-align:left"><span class="si">⬆️</span><span class="sl">JSON 가져오기<div class="sd">저장한 파일로 되돌리기</div></span><span style="color:#B9A98E">›</span></button>' +
        '<button class="set-row" id="resetAll" style="width:100%;text-align:left"><span class="si">🧹</span><span class="sl danger">처음부터 다시 시작<div class="sd">모든 진행이 지워져요</div></span></button>' +
        '</div>';
      html += '<div class="small-note center" style="margin-top:14px">재민\'s 리코와 로드의 모험 · 오프라인 학습 게임 <b>v36</b><br>모든 그림과 소리는 이 파일 안에서 만들어져요.<br>포켓몬 울음은 실제 성우 목소리로 하나씩 만들어 둔 소리 파일이에요.</div>';
      $('#scr-settings').innerHTML = html;

      $$('#scr-settings .switch').forEach(function (b) {
        b.addEventListener('click', function () {
          const k = b.dataset.snd;
          snd[k] = !snd[k];
          b.classList.toggle('on', snd[k]);
          S.save();
          if (k === 'sfx') { SND.setSfx(snd.sfx); if (snd.sfx) SND.tap(); }
          if (k === 'bgm') { SND.setBgm(snd.bgm); if (snd.bgm) SND.startBgm(); }
          if (k === 'voice') { SND.setVoice(snd.voice); if (snd.voice) SND.speak(S.trainerName(), pickLine('greet')); }
        });
      });
      $('#setLevel').addEventListener('click', function () { SND.tap(); UI.go('level'); });
      const mOn = $('#masterOn');
      if (mOn) mOn.addEventListener('click', function () { SND.tap(); UI.openMasterLock(); });
      const mo = $('#masterOff');
      if (mo) mo.addEventListener('click', function () {
        S.setMaster(false);
        SND.tap();
        UI.toast('마스터 모드를 해제했어요');
        UI.renderSettings();
      });
      $('#gateManage').addEventListener('click', function () {
        SND.tap();
        if (S.gateUnlocked()) UI.toast('오늘의 게임은 이미 열려 있어요');
        else UI.showGate();
      });
      $('#timeExtend').addEventListener('click', function () {
        SND.tap();
        UI.openMasterLock();
      });
      $('#goWrong').addEventListener('click', function () { SND.tap(); UI.go('wrong'); });
      $('#expJson').addEventListener('click', function () {
        SND.tap();
        const blob = new Blob([S.exportJSON()], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = '리코와_로드의_모험_기기저장_' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        UI.toast('저장 파일을 내보냈어요');
      });
      $('#impJson').addEventListener('click', function () {
        const inp = document.createElement('input');
        inp.type = 'file'; inp.accept = '.json,application/json';
        inp.addEventListener('change', function () {
          const f = inp.files && inp.files[0];
          if (!f) return;
          const rd = new FileReader();
          rd.onload = function () {
            try {
              S.importJSON(String(rd.result));
              UI.toast('저장 데이터를 불러왔어요');
              UI.renderSettings();
            } catch (e) { UI.toast('불러오지 못했어요: ' + e.message); }
          };
          rd.readAsText(f);
        });
        inp.click();
      });
      $('#resetAll').addEventListener('click', function () { UI.confirmReset(); });
    },

    confirmReset: function () {
        /* 메인 설정의 초기화는 세 게임을 한꺼번에 지운다.
           (게임 안 설정의 초기화는 그 게임 데이터만 지운다 — violet3d.js / pokopia3d.js / puzzle.js) */
        const html = '<div class="modal-back" id="rsBack"><div class="modal">' +
          '<h3>정말 처음부터 시작할까요?</h3>' +
          '<div class="msub"><b>바이올렛 · 포코피아 · 뿌요테트리스 3개 게임이 모두 초기화됩니다.</b><br>' +
          '파트너, 도감, 코인, 오답 노트도 함께 지워져요.</div>' +
          '<div class="modal-btns"><button class="btn primary wide" id="rsYes">3개 게임 모두 지우기</button>' +
          '<button class="btn wide" id="rsNo">취소</button></div></div></div>';
        $('#modal-root').innerHTML = html;
        const close = function () { $('#modal-root').innerHTML = ''; };
        $('#rsNo').addEventListener('click', close);
        $('#rsYes').addEventListener('click', function () {
          /* 20차: 저장소만 지우면 메모리에 남은 게임 상태가 다시 저장돼 '초기화가 안 되는' 것처럼 보였다.
             세 게임의 저장 키를 모두 지우고, 각 게임 모듈의 메모리 상태도 함께 초기화한다. */
          var KEYS = ['violet3d.v2', 'poko3d.v3',
            'pokestudy.pzpref.v1', 'pokestudy.pzbest.v1', 'pokestudy.pzstory.v2', 'pokestudy.pzstory.v1',
            'pokestudy.pzresume.v1',
            'pokestudy.quizHistory.v1', 'jaemin_shared_quiz_history_v1'];
          try { KEYS.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { } }); } catch (e) { }
          try { if (window.BATTLE && BATTLE.hardReset) BATTLE.hardReset(); } catch (e) { }
          try { if (window.POKO && POKO.hardReset) POKO.hardReset(); } catch (e) { }
          try { if (window.PUZZLE && PUZZLE.hardReset) PUZZLE.hardReset(); } catch (e) { }
          try { if (window.QUIZ && QUIZ.resetHistory) QUIZ.resetHistory(); } catch (e) { }
          S.reset();
          close();
          UI.renderSplash();
          UI.go('splash');
          SND.stopBgm();
          /* 한 번 더 확인 — 혹시 남은 키가 있으면 지운 뒤 알린다 */
          var left = KEYS.filter(function (k) { try { return localStorage.getItem(k) != null; } catch (e) { return false; } });
          UI.toast('3개 게임을 모두 초기화했어요' + (left.length ? ' (' + left.join(', ') + ' 남음)' : ''));
        });
    },

    /* ── 오답 노트 ── */
    renderWrong: function () {
      const st = S.state;
      let html = '<div class="center" style="margin:2px 0 12px">' +
        '<h2 style="font-size:21px;font-weight:900">오답 노트</h2>' +
        '<div class="muted" style="font-size:12.5px">틀린 문제를 다시 보며 복습해요</div></div>';
      if (!st.wrongList.length) {
        html += '<div class="card" style="padding:22px;text-align:center;color:#8A7B5E">아직 틀린 문제가 없어요. 멋져요!</div>';
      } else {
        const list = st.wrongList.slice().reverse();
        html += '<div style="display:flex;flex-direction:column;gap:8px">';
        list.forEach(function (w, i) {
          const sub = S.subject(w.sub);
          html += '<div class="card" style="padding:11px 13px">' +
            '<div class="row" style="gap:6px;margin-bottom:4px"><span class="pill" style="background:' + (sub ? sub.bg : '#eee') + ';color:' + (sub ? sub.color : '#555') + '">' + (sub ? sub.name : w.sub) + '</span>' +
            '<span class="muted" style="font-size:10.5px">' + new Date(w.at).toLocaleDateString('ko-KR') + '</span></div>' +
            '<div style="font-size:13.5px;font-weight:800;line-height:1.4">' + esc(w.q) + '</div>' +
            (w.correct ? '<div style="font-size:12px;color:#4B7B4F;margin-top:4px">✔ ' + esc(w.correct) + '</div>' : '') +
            '</div>';
        });
        html += '</div>';
      }
      html += '<div style="margin-top:16px"><button class="btn wide" id="wrongHome">모험 지도로</button></div>';
      $('#scr-wrong').innerHTML = html;
      $('#wrongHome').addEventListener('click', function () { SND.tap(); UI.go('home'); });
    }
  };

  // 파트너 선택 화면용 (아직 선택 전이므로 라인 키로 그림)
  function partnerArtFor(key) {
    const id = P.LINES[key].stages[0];
    return '<div class="mon bob">' + monArt(id) + '</div>';
  }
  function pickLineFor(key, kind) {
    const L = LINES[key];
    const arr = L[kind] || L.correct;
    if (typeof arr === 'string') return arr;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  UI.partnerArtFor = partnerArtFor;
  window.UI = UI;

  // 상단 버튼·탭
  document.addEventListener('DOMContentLoaded', function () {
    const top = $('#topbar');
    $('#btnSfx').addEventListener('click', function () {
      const st = S.state;
      st.sound.sfx = !st.sound.sfx; S.save();
      SND.setSfx(st.sound.sfx);
      $('#btnSfx').textContent = st.sound.sfx ? '🔊' : '🔇';
      $('#btnSfx').classList.toggle('off', !st.sound.sfx);
      if (st.sound.sfx) SND.tap();
    });
    $('#btnBgm').addEventListener('click', function () {
      const st = S.state;
      st.sound.bgm = !st.sound.bgm; S.save();
      SND.setBgm(st.sound.bgm);
      $('#btnBgm').classList.toggle('off', !st.sound.bgm);
      UI.toast(st.sound.bgm ? '배경음악을 켰어요' : '배경음악을 껐어요');
    });
    $('#btnHome').addEventListener('click', function () { SND.tap(); UI.go('home'); });
    $$('#tabbar .tab').forEach(function (t) {
      t.addEventListener('click', function () {
        SND.tap();
        if (t.dataset.tab === 'home') UI.go('home');
        else if (t.dataset.tab === 'dex') { UI.go('dex'); }
        else UI.go('settings');
      });
    });
  });

  // 초기 버튼 상태 동기화
  UI.syncTop = function () {
    const st = S.state;
    $('#btnSfx').textContent = st.sound.sfx ? '🔊' : '🔇';
    $('#btnSfx').classList.toggle('off', !st.sound.sfx);
    $('#btnBgm').classList.toggle('off', !st.sound.bgm);
  };
})();
