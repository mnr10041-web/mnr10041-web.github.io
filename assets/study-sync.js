/* 재민이의 공부 아지트 · 공부 스케줄러 — 기기 간 자동 동기화 클라이언트 (STUDY_SYNC)
 *
 * · 게임 동기화(pokestudy)와 별도로, study.html + planner.html 이 함께 쓰는 동기화 모듈입니다.
 * · 엔드포인트: mnr10042@gmail.com 학습 전용 Apps Script 웹앱(jaemin-study-sync-v1)의 /exec 주소를
 *   ENDPOINT_URL 에 연결했습니다. 저장 파일은 mnr10042 드라이브의 jaemin-study-sync-v1.json 이며
 *   게임 동기화(mnr10041 · pokestudy-cloud-sync-v1.json)와 완전히 분리돼 있습니다.
 *   (이 기기의 localStorage 'studysync.endpoint.v1' 에 주소를 넣으면 그 주소가 우선합니다.)
 * · 연결 전/오프라인에서는 아무 요청도 보내지 않고 조용히 로컬 저장만 유지합니다(콘솔 오류 0).
 * · 전송 페이로드(buildPayload)에는
 *     ① 당일 채점 시험지 스냅샷(examSnapshot: 고른 답·직접 쓴 서술형 답·정답·점수·채점 시각)
 *     ② 주간 약점 · 칭찬 요약(weeklyWeakPraise)
 *     ③ 스케줄러 상태(plannerState)
 *   가 함께 담깁니다.
 */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;

  var ENDPOINT_URL = 'https://script.google.com/macros/s/AKfycbxh5u0Ifj1Lnbt7lQJsjW0mSc89WHfrnAOaQG6OXN_JqmnSvuyoJ7mkHfcmALnUnm1n/exec';  /* 학습 동기화 전용 Apps Script 웹앱 (mnr10042 · jaemin-study-sync-v1) */
  var URL_OVERRIDE_KEY = 'studysync.endpoint.v1';
  var STATUS_KEY = 'studysync.status.v1';
  var SLOT = 'jaemin-study-main';
  var STUDY_KEY = 'studykr_v2';
  var PLANNER_KEY = 'study-scheduler.state.v1';
  var SHARE_KEY = 'jaemin_study_completions_v1';
  var GAMETIME_KEY = 'pokestudy.gametime.v1';
  var FAMILY = { '국어': '국어', '수학': '수학', '영어': '영어', '사회': '사회', '과학': '과학', '역사': '사회' };

  /* 🧪 공부 아지트 '마스터 테스트 모드'(sessionStorage 'study.masterTest.v1')가 켜진 세션에서는
     드라이브(jaemin-study-sync-v1.json)로 아무것도 올리지·내려받지 않습니다. */
  var MASTER_TEST_FLAG = 'study.masterTest.v1';
  var MASTER_TEST = (function () { try { return sessionStorage.getItem(MASTER_TEST_FLAG) === '1'; } catch (e) { return false; } })();

  function todayKST() {
    try { return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); }
    catch (e) { return '1970-01-01'; }
  }
  function dayKST(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    return new Date(d.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function shiftDay(iso, n) {
    var p = String(iso || todayKST()).split('-').map(Number);
    var d = new Date(Date.UTC(p[0], (p[1] || 1) - 1, p[2] || 1));
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function mondayOf(iso) {
    var p = String(iso || todayKST()).split('-').map(Number);
    var d = new Date(Date.UTC(p[0], (p[1] || 1) - 1, p[2] || 1));
    var dow = d.getUTCDay();
    d.setUTCDate(d.getUTCDate() - ((dow + 6) % 7));
    return d.toISOString().slice(0, 10);
  }
  function readJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var o = JSON.parse(raw);
      return (o && typeof o === 'object') ? o : fallback;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { }
  }
  function endpoint() {
    var ov = null;
    try { ov = localStorage.getItem(URL_OVERRIDE_KEY); } catch (e) { ov = null; }
    if (ov && /^https?:\/\//i.test(ov.trim())) return ov.trim();
    return ENDPOINT_URL;
  }
  function configured() { return !!endpoint(); }
  function hostOf(u) {
    try { return new URL(u).host || 'connected'; } catch (e) { return 'connected'; }
  }

  /* ── ① 당일 채점 시험지 스냅샷 ───────────────────────────── */
  function buildExamSnapshot(study, day) {
    var out = [];
    var exams = (study && study.progress && Array.isArray(study.progress.exams)) ? study.progress.exams : [];
    exams.forEach(function (ex) {
      if (!ex || !ex.questions) return;
      var g = ex.graded;
      if (!g) return;
      var at = g.at || ex.submittedAt || '';
      if (dayKST(at) !== day) return;
      var per = {};
      (g.per || []).forEach(function (r) { if (r && r.n != null) per[r.n] = r; });
      var answers = ex.questions.map(function (q, idx) {
        var n = (q.n != null) ? q.n : (idx + 1);
        var r = per[n] || null;
        var mine = (ex.answers && ex.answers[n] != null) ? String(ex.answers[n]) : (r && r.mine != null ? String(r.mine) : '');
        var type = q.type || 'mc';
        var chosenText = '', correctText = '';
        if (type === 'mc') {
          var mi = (mine !== '' && !isNaN(Number(mine))) ? Number(mine) - 1 : -1;
          chosenText = (Array.isArray(q.choices) && mi >= 0 && mi < q.choices.length) ? String(q.choices[mi]) : '';
          correctText = (Array.isArray(q.choices) && q.ans != null) ? String(q.choices[q.ans] || '') : '';
        } else {
          chosenText = mine;
          correctText = (Array.isArray(q.answers) && q.answers[0] != null) ? String(q.answers[0]) : '';
        }
        return {
          n: n,
          type: type,
          level: q.level || 'basic',
          unitTitle: q.unitTitle || '',
          stem: q.stem || '',
          choices: type === 'mc' ? (Array.isArray(q.choices) ? q.choices.slice() : []) : null,
          chosen: mine,                                           /* 학생이 고른 답(번호/텍스트) */
          chosenText: chosenText,                                 /* 고른 보기 내용 */
          writtenText: type === 'short' ? mine : '',              /* 학생이 직접 쓴 서술형 답 */
          correct: (type === 'mc' && q.ans != null) ? String(q.ans + 1) : correctText,  /* 정답 */
          correctText: correctText,                               /* 정답 내용 */
          ok: !!(r && r.ok),
          explain: q.explain || ''
        };
      });
      out.push({
        id: ex.id || '',
        round: ex.round || 0,
        grade: ex.grade || '',
        gradeName: ex.gradeName || '',
        subject: ex.subject || '',
        subjectName: ex.subjectName || '',
        mode: ex.mode || 'regular',
        diff: ex.diff || 'basic',
        score: g.score != null ? g.score : null,                  /* 점수 */
        maxScore: 100,
        mcScore: g.mcScore != null ? g.mcScore : null,
        shScore: g.shScore != null ? g.shScore : null,
        wrongCount: g.wrongCount != null ? g.wrongCount : 0,
        elapsedSec: ex.elapsedSec || 0,
        submittedAt: ex.submittedAt || ex.startedAt || '',
        gradedAt: at,                                             /* 채점 시각 */
        answers: answers
      });
    });
    out.sort(function (a, b) { return String(b.gradedAt).localeCompare(String(a.gradedAt)); });
    return { day: day, count: out.length, exams: out };
  }

  /* ── ② 주간 약점 · 칭찬 요약 ─────────────────────────────── */
  function familyOf(name) {
    var n = String(name == null ? '' : name).replace(/\s+/g, '');
    if (!n) return '';
    if (/국어|독서|문학|화법|매체/.test(n)) return '국어';
    if (/수학|대수|미적분|기하|확률/.test(n)) return '수학';
    if (/영어/.test(n)) return '영어';
    if (/과학|물리|화학|생명|지구/.test(n)) return '과학';
    if (/사회|역사|한국사|지리|경제|정치|윤리/.test(n)) return '사회';
    return FAMILY[name] || n;
  }
  function buildWeeklyFallback(study, planner, day, share, gt) {
    var start = mondayOf(day);
    var end = shiftDay(start, 6);
    var toDay = day < end ? day : end;
    var wrongs = (study && study.progress && Array.isArray(study.progress.wrongs)) ? study.progress.wrongs : [];
    var weak = {};
    wrongs.forEach(function (w) {
      if (!w) return;
      var hits = (Array.isArray(w.history) ? w.history : []).filter(function (h) {
        var d = dayKST(h && h.at);
        return d >= start && d <= toDay;
      }).length;
      if (!hits && w.lastWrong) {
        var lw = dayKST(w.lastWrong);
        if (lw >= start && lw <= toDay) hits = 1;
      }
      if (!hits) return;
      var key = (w.subjectName || w.subject || '') + '|' + (w.unitTitle || '');
      if (!weak[key]) weak[key] = { subject: w.subjectName || w.subject || '', unitTitle: w.unitTitle || '', count: 0 };
      weak[key].count += hits;
    });
    var weakTop3 = Object.keys(weak).map(function (k) { return weak[k]; })
      .sort(function (a, b) { return b.count - a.count; }).slice(0, 3);

    /* 이번 주 과목별 달성률 (스케줄러 계획에서 계산) */
    var plans = (planner && planner.plans && typeof planner.plans === 'object') ? planner.plans : {};
    var subj = {};
    Object.keys(plans).forEach(function (k) {
      var plan = plans[k]; if (!plan) return;
      if (plan.source !== 'auto') return;
      var dates = [];
      (plan.auto || []).forEach(function (t) { if (t.date >= start && t.date <= toDay) dates.push(t); });
      dates.forEach(function (t) {
        var s = t.subject || '기타';
        if (!subj[s]) subj[s] = { subject: s, total: 0, done: 0 };
        subj[s].total++;
        if (plan.done && plan.done[t.id]) subj[s].done++;
      });
    });
    var rates = Object.keys(subj).map(function (s) {
      var o = subj[s];
      return { subject: s, total: o.total, done: o.done, rate: o.total ? Math.round(o.done / o.total * 100) : 0 };
    }).sort(function (a, b) { return b.rate - a.rate; });
    var improved = rates.length ? { name: rates[0].subject, delta: 0, rate: rates[0].rate } : null;

    var studyMin = 0;
    Object.keys(plans).forEach(function (k) {
      var plan = plans[k]; if (!plan || !plan.done) return;
      var tasks = plan.source === 'auto' ? (plan.auto || []) : [];
      tasks.forEach(function (t) {
        if (plan.done[t.id] && t.date >= start && t.date <= toDay) studyMin += Number(t.minutes) || 0;
      });
    });
    var gameSec = 0;
    if (planner && planner.gameDaily) {
      Object.keys(planner.gameDaily).forEach(function (d) {
        if (d >= start && d <= toDay) gameSec += Number((planner.gameDaily[d] || {}).total) || 0;
      });
    } else if (gt && gt.day >= start && gt.day <= toDay) {
      ['poko', 'violet', 'pz', 'mario'].forEach(function (g) { gameSec += Math.max(0, Number(gt[g]) || 0); });
    }
    var stamps = 0, shareCount = 0;
    var pr = study && study.progress && study.progress.meta && study.progress.meta.praise;
    if (pr && Array.isArray(pr.stamps)) {
      stamps = pr.stamps.filter(function (s) { return s && dayKST(s.at) >= start && dayKST(s.at) <= toDay; }).length;
    }
    var days = (share && share.days) ? share.days : {};
    Object.keys(days).forEach(function (d) {
      if (d >= start && d <= toDay && Array.isArray(days[d])) shareCount += days[d].length;
    });
    var praise = [];
    if (rates.length) praise.push('이번 주 ' + rates[0].subject + ' 달성률이 ' + rates[0].rate + '%로 가장 높아요!');
    if (weakTop3.length) praise.push('틀린 부분은 ' + weakTop3[0].subject + (weakTop3[0].unitTitle ? ' ' + weakTop3[0].unitTitle : '') + '을 집중해서 다시 봐요.');
    praise.push('꾸준히 해낸 것만으로도 정말 잘하고 있어요.');
    return {
      period: { start: start, end: end, to: toDay },
      weakTop3: weakTop3,
      improvedSubject: improved,
      subjectRates: rates,
      studyMinutes: studyMin,
      gameMinutes: Math.round(gameSec / 60),
      praise: praise.join(' '),
      praiseStamps: stamps,
      studyCompletions: shareCount
    };
  }

  /* ── 전체 페이로드 ───────────────────────────────────────── */
  function buildPayload(opts) {
    opts = opts || {};
    var day = opts.day || todayKST();
    if (MASTER_TEST) {
      /* 테스트 세션: 재민이의 저장 칸을 읽지 않도록 빈 요약만 돌려줍니다(전송도 하지 않음). */
      return {
        app: 'jaemin-study-sync', schema: 1, slot: opts.slot || SLOT, day: day,
        sentAt: new Date().toISOString(), source: opts.source || 'manual', masterTest: true,
        examSnapshot: { day: day, count: 0, exams: [] }, weeklyWeakPraise: null, plannerState: null
      };
    }
    var study = readJSON(STUDY_KEY, null);
    var planner = readJSON(PLANNER_KEY, null);
    var share = readJSON(SHARE_KEY, { days: {} });
    var gt = readJSON(GAMETIME_KEY, null);
    var studyState = (typeof opts.studyState !== 'undefined') ? opts.studyState : study;
    var snap = buildExamSnapshot(studyState, day);
    var weekly = opts.weekly || (typeof opts.weeklyFn === 'function' ? opts.weeklyFn() : null) || buildWeeklyFallback(studyState, planner, day, share, gt);
    var pstate = null;
    if (typeof opts.plannerState !== 'undefined') pstate = opts.plannerState;
    else if (planner) {
      pstate = {
        app: planner.app || 'study-scheduler',
        prefs: planner.prefs || null,
        plans: planner.plans || {},
        memos: planner.memos || {},
        rewards: planner.rewards || null,
        timer: planner.timer || null,
        exams: planner.exams || [],
        gameDaily: planner.gameDaily || {},
        savedAt: planner.savedAt || null
      };
    }
    return {
      app: 'jaemin-study-sync',
      schema: 1,
      slot: opts.slot || SLOT,
      day: day,
      sentAt: new Date().toISOString(),
      source: opts.source || 'manual',
      examSnapshot: snap,          /* ① 당일 채점 시험지 스냅샷 */
      weeklyWeakPraise: weekly,    /* ② 주간 약점 · 칭찬 요약 */
      plannerState: pstate         /* ③ 스케줄러 상태 */
    };
  }

  var lastPayload = null;
  function setStatus(r) {
    var o = {
      at: new Date().toISOString(),
      ok: !!(r && r.ok),
      status: (r && r.status) || 0,
      error: (r && r.error) || ''
    };
    writeJSON(STATUS_KEY, o);
    return o;
  }
  function status() {
    var last = readJSON(STATUS_KEY, null);
    var ep = endpoint();
    return { configured: !!ep, host: ep ? hostOf(ep) : '', slot: SLOT, last: last, overrideKey: URL_OVERRIDE_KEY, masterTest: MASTER_TEST };
  }

  /* 연결 전에는 아무 요청도 보내지 않습니다. */
  function pushNow(opts) {
    opts = opts || {};
    if (MASTER_TEST) return Promise.resolve({ ok: false, skipped: true, reason: 'master-test' });
    var url = endpoint();
    if (!url) return Promise.resolve({ ok: false, skipped: true, reason: 'unconfigured' });
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve({ ok: false, skipped: true, reason: 'offline' });
    var payload = opts.payload || buildPayload(opts);
    lastPayload = payload;
    try {
      return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
        redirect: 'follow'
      }).then(function (res) {
        return setStatus({ ok: !!res && res.ok, status: res ? res.status : 0 });
      }).catch(function () {
        return setStatus({ ok: false, status: 0, error: 'network' });
      });
    } catch (e) {
      return Promise.resolve(setStatus({ ok: false, status: 0, error: 'network' }));
    }
  }
  var pushTimer = null;
  function requestPush(opts) {
    if (MASTER_TEST) return false;      /* 마스터 테스트 모드: 드라이브 전송 완전 차단 */
    if (!configured()) return false;      /* 미연결: 조용히 로컬 저장만 유지 */
    clearTimeout(pushTimer);
    pushTimer = setTimeout(function () { pushNow(opts || {}); }, 2200);
    return true;
  }
  function pull(opts) {
    opts = opts || {};
    if (MASTER_TEST) return Promise.resolve({ ok: false, skipped: true, reason: 'master-test' });
    var url = endpoint();
    if (!url) return Promise.resolve({ ok: false, skipped: true, reason: 'unconfigured' });
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve({ ok: false, skipped: true, reason: 'offline' });
    var u = url + (url.indexOf('?') >= 0 ? '&' : '?') + 'slot=' + encodeURIComponent(SLOT) + '&t=' + Date.now();
    try {
      return fetch(u, { method: 'GET', cache: 'no-store' }).then(function (res) {
        if (!res || !res.ok) { setStatus({ ok: false, status: res ? res.status : 0 }); return null; }
        return res.json().catch(function () { return null; });
      }).catch(function () { setStatus({ ok: false, status: 0, error: 'network' }); return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  function syncNow(opts) { return pushNow(opts || { source: 'manual' }); }

  window.STUDY_SYNC = {
    ENDPOINT_URL: ENDPOINT_URL,
    URL_OVERRIDE_KEY: URL_OVERRIDE_KEY,
    STATUS_KEY: STATUS_KEY,
    SLOT: SLOT,
    endpoint: endpoint,
    configured: configured,
    status: status,
    buildExamSnapshot: buildExamSnapshot,
    buildWeeklyFallback: buildWeeklyFallback,
    buildPayload: buildPayload,
    pushNow: pushNow,
    requestPush: requestPush,
    pull: pull,
    syncNow: syncNow,
    getLastPayload: function () { return lastPayload; },
    masterTest: function () { return MASTER_TEST; }
  };
})();
