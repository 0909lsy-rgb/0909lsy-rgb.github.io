/* alba_saju_v06 — 「알바 생존 키트」 v0.6 (동영상 세대용 5장 스토리 스와이프 · Zero Clutter)
 * 재사용: data/muse_data.js (Muse 「첫 출근 체크」 원본 HTML에서 추출 · 14,870건 · 117직업 · 대표 1,976건 · 출처 1,864)
 *          saju.js + saju_tables.js (KASI 24절기 · korean_lunar_calendar 음양력) · mascot.js (도사 고양이 3표정)
 * 흐름: Intro(1화면) → Slide1 훅 → Slide2 진짜 지뢰 1개 → Slide3 최저시급 월급 → Slide4 사장님 멘트 OX → Slide5 마무리 + 3개 드로어
 * 경계: 만세력 궁합은 재미·참고용. 사례·체크리스트·문장·계약서는 Muse 원본 그대로. 법·시급 문구는 참고용(법률 자문 아님).
 */
(function () {
  'use strict';

  var M = window.__MUSE_DATA__ || null;
  var CATS = [], FIELDS = [], SRCS = [], jobs5 = [], caseFlat = [], caseBlob = [];
  var SRCSET = {};

  // 분야(22) → 오행 매핑 (v0.5와 동일)
  var ELEM_BY_FIELD = ['수', '화', '금', '목', '토', '금', '금', '목', '토', '수', '화', '토', '화', '금', '목', '목', '금', '목', '토', '수', '토', '금'];

  // 「더 잘 맞는 알바 3곳」 추천 풀 — 실제 알바·입문직만 (v0.5와 동일 56곳)
  var ALBA_POOL = [0, 1, 2, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25, 27, 29, 34, 37, 38, 41, 42, 44, 45, 49, 51, 54, 55, 56, 57, 58, 59, 62, 63, 68, 74, 75, 77, 78, 79, 81, 87, 89, 98, 99, 100, 101, 107, 108];
  var NON_ALBA_RE = /직업군인|군무원|대학원|연구원|소상공인|폐업|점주|창업|세입자|대출|채무|구직|취준|공시생|쉬었음|니트|전 직종|권리구제|전세사기|1인가구|공무원|경찰|소방|조종사|선원|기관사|승무원|목회자|작가|웹툰|번역|출판|방송|선수|연습생|은행|딜러|중개|임대인|투자|외국인|버스기사|택시기사|화물|지입|반도체|조선|제철|농민|어민|태양광|환경미화/;
  var ALBA_POOL_SET = {};
  var ALBA_POOL_EFFECTIVE = [];

  var MIN_WAGE_2026 = 10320;

  // Intro 인기 알바 칩 8개 (표시 라벨 → muse 직업명)
  var INTRO_CHIPS = [
    { label: 'PC방', name: 'PC방 알바' },
    { label: '카페', name: '카페 알바·바리스타' },
    { label: '편의점', name: '편의점 알바' },
    { label: '노래방', name: '노래방 알바' },
    { label: '캐셔', name: '캐셔·계산원' },
    { label: '서빙', name: '서빙·홀 직원' },
    { label: '배달', name: '배달라이더·배달 알바' },
    { label: '물류', name: '택배 상하차·물류센터 알바' }
  ];
  var SCHEDULES = { '12': [4, 3], '15': [5, 3], '25': [5, 5], '40': [8, 5] };

  var state = {
    screen: 0,
    tone: 'warm',
    selectedJob: null,
    result: null,
    calc: { wage: 10320, hours: 5, days: 3, mode: 'worker', insrate: 11 },
    oxIndex: 0,
    oxAnswered: false,
    oxChoice: null,
    sheet: null,
    cStep: 1,
    form: null,
    clauseSel: null,
    when: 'before',
    checked: {},
    cases: { q: '', scope: 'job', limit: 10 },
    shareLayout: null,
    feedback: null
  };

  // ────────────────────────────── 유틸 ──────────────────────────────
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) { return Number(Math.round(n)).toLocaleString('ko-KR'); }
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function hostOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return String(u || ''); } }
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2300);
  }
  function copyText(text, msg) {
    function done() { toast(msg || '복사했어요'); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('복사가 안 됐어요. 길게 눌러 복사해 주세요'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }
  function downloadBlob(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }

  // ────────────────────────────── 말투 · 밴드 · 마스코트 ──────────────────────────────
  var TONES = {
    warm: { id: 'warm', label: '다정', full: '다정 도사', emoji: '🫖' },
    sharp: { id: 'sharp', label: '팩폭', full: '팩폭 도사', emoji: '⚡' }
  };
  function toneMeta(id) { return id === 'sharp' ? TONES.sharp : TONES.warm; }
  function voiceFor(tone) { return VOICE[tone === 'sharp' ? 'sharp' : 'warm']; }

  var BANDS = {
    good:    { id: 'good',    accent: '#14845A', soft: '#E6F3ED', ink: '#0E6444', line: '#BFE0D2', grade: '찰떡' },
    neutral: { id: 'neutral', accent: '#3355CC', soft: '#EAEEFB', ink: '#2743A8', line: '#C7D2F3', grade: '무난' },
    warn:    { id: 'warn',    accent: '#D93D26', soft: '#FCE9E5', ink: '#B3301C', line: '#F4C7BF', grade: '주의' }
  };
  function bandFor(score) { return score >= 75 ? 'good' : (score >= 55 ? 'neutral' : 'warn'); }
  function bandMetaOf(score) { return BANDS[bandFor(score)]; }
  function mascotExprFor(score) { return score >= 75 ? 'good' : (score >= 55 ? 'neutral' : 'warn'); }
  function mascotLabel(expr) {
    var ko = (window.ALBA_MASCOT && window.ALBA_MASCOT.koLabels) || {};
    return ko[expr] || expr;
  }
  function paintMascot(el, expr) {
    if (!el) return;
    var m = window.ALBA_MASCOT;
    el.setAttribute('data-expr', expr);
    el.setAttribute('data-asset', 'svg');
    el.innerHTML = m ? m.svg(expr) : '';
  }
  var mascotImgs = {};
  function preloadMascots() {
    var m = window.ALBA_MASCOT; if (!m) return;
    ['neutral', 'warn', 'good'].forEach(function (ex) {
      if (mascotImgs[ex]) return;
      var img = new Image();
      img.onload = function () {
        mascotImgs[ex] = img;
        var sh = $('#share-root');
        if (sh && !sh.hidden) drawShareCard();
      };
      img.src = m.dataUrl(ex);
    });
  }
  function drawMascotCanvas(ctx, expr, cx, cy, size, softColor) {
    ctx.beginPath(); ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
    ctx.fillStyle = softColor || '#EEF1F5'; ctx.fill();
    var img = mascotImgs[expr];
    if (img && img.complete && img.naturalWidth) ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size);
  }

  // ────────────────────────────── 도사 목소리 2종 (v0.5 그대로) ──────────────────────────────
  var VOICE = {
    warm: {
      verdict: function (R, expr) {
        if (expr === 'good') return '좋은 기운이 함께해요!';
        if (expr === 'warn') return '계약서부터 챙기시면 안전해요!';
        return '차분히 준비하면 충분해요.';
      },
      oneLiner: function (R) {
        var s = R.score, e = R.saju, a;
        if (s >= 88) a = '점수 ' + s + '점, 천생 궁합이에요. 손발이 척척 맞는 자리이니 자신감을 가져도 좋아요. 그래도 첫 월급날 확인은 잊지 마세요.';
        else if (s >= 78) a = '점수 ' + s + '점, 잘 맞는 궁합이에요. 수습만 넘기면 많이 편해질 자리예요. 조건은 입사 전에 서면으로 확인해요.';
        else if (s >= 68) a = '점수 ' + s + '점, 무난한 궁합이에요. 첫 달만 잘 버티면 안정이 찾아와요. 아래 체크리스트를 곁들여 보세요.';
        else if (s >= 58) a = '점수 ' + s + '점, 조금 노력이 필요한 궁합이에요. 체크리스트를 꼭 챙겨 주세요.';
        else a = '점수 ' + s + '점, 조심할 부분이 있는 궁합이에요. 계약 전에 하나씩 확인하면 괜찮아요.';
        return a + ' 가장 강한 기운은 ' + e.strongest + ', 보완이 필요한 기운은 ' + e.weakest + '이에요.';
      },
      mascotLine: function (R, expr) {
        if (expr === 'good') return '표정이 환해요! 오늘 출근길엔 좋은 기운이 함께해요.';
        if (expr === 'warn') return '잠깐, 계약서부터 확인하고 출근해요. 제가 옆에서 같이 볼게요.';
        return '차분히 준비하면 충분해요. 제가 옆에서 같이 살펴볼게요.';
      },
      trapIntro: function () { return '첫 출근 전에 꼭 살펴보면 좋은 실제 사례예요. 출처 링크를 열어 시점과 표본을 함께 확인해 주세요.'; },
      shareTagline: function () { return '다정 도사가 곁에서 짚어 드린 출근 전 한 장 — 오늘도 무사히, 첫 월급날까지!'; }
    },
    sharp: {
      verdict: function (R, expr) {
        if (expr === 'good') return '이 자리, 가볍게 출근해!';
        if (expr === 'warn') return '계약서 안 쓰면 돈 떼인다!';
        return '무난하다. 확인하고 출근해.';
      },
      oneLiner: function (R) {
        var s = R.score, e = R.saju, a;
        if (s >= 88) a = '점수 ' + s + '점. 손발 척척 맞는 자리다. 그래도 첫 월급날 확인은 빼먹지 마.';
        else if (s >= 78) a = '점수 ' + s + '점. 수습만 넘기면 편해진다. 조건은 입사 전에 서면으로 박아 둬.';
        else if (s >= 68) a = '점수 ' + s + '점. 무난하다고 방심 금물 — 첫 달 버티는 쪽이 이긴다.';
        else if (s >= 58) a = '점수 ' + s + '점. 대충 넘기면 네 돈으로 메운다. 체크리스트부터 찍어.';
        else a = '점수 ' + s + '점. 계약 전에 확인 안 하면 나중에 억울해진다. 아래부터 차례로 찍어.';
        return a + ' 강한 기운은 ' + e.strongest + ', 보완이 필요한 기운은 ' + e.weakest + '다.';
      },
      mascotLine: function (R, expr) {
        if (expr === 'good') return '좋다, 이 흐름이면 출근길 발걸음 가볍겠어.';
        if (expr === 'warn') return '잠깐. 돈 떼이기 싫으면 계약서부터 찍어!';
        return '무난하다. 방심은 금물, 확인할 건 확인하고 가.';
      },
      trapIntro: function () { return '돈 새는 구멍부터 막아. 여기 적힌 건 전부 출처가 있는 실제 공개 사례다.'; },
      shareTagline: function () { return '돈 떼이기 싫으면 계약서부터 찍어! 팩폭 도사가 뽑은 출근 전 한 방.'; }
    }
  };

  var COMBOS = {
    '목|목': '성장의 나무 기운이 그대로 통하는 동지 궁합 — 같이 배우긴 좋은데, 남 천천히 가는 속도에 치일 수 있어요.',
    '목|화': '나무가 불을 지피는 궁합 — 열정은 넘치지만, 뒤에서 장작 넣다 내 체력까지 태우기 쉬워요.',
    '목|토': '나무가 흙을 뚫고 자라는 궁합 — 내 주도권이 센 편, 말로만 판이 커지면 뿌리가 뽑힙니다.',
    '목|금': '쇠가 나무를 치는 궁합 — 규칙과 평가가 나를 조이니, 수습 기간 조건을 꼭 문서로 남기세요.',
    '목|수': '물이 나무를 키워 주는 궁합 — 일이 나를 성장시켜요. 배운 만큼 자격증·경력으로 차곡차곡 챙기면 이득.',
    '화|목': '나무가 불을 지펴 주는 궁합 — 일터가 나를 띄워 줘요. 열심히 타오르되 연료(체력·수면)는 아끼세요.',
    '화|화': '같은 불끼리 만난 궁합 — 텐션은 최고, 대신 같이 타 버리니 무급 준비·마감 시간부터 잘라내요.',
    '화|토': '불이 흙을 구워내는 궁합 — 내가 일터를 만들어 가는 자리, 일은 되는데 보상이 따라오는지 매달 확인하세요.',
    '화|금': '불이 쇠를 녹이는 궁합 — 내 기세로 밀어붙이기 쉬우나, 계약서의 위약금·공제 조항에서 불이 꺼집니다.',
    '화|수': '물이 불을 끄는 궁합 — 야간·교대·감정노동에 체력이 먼저 꺼져요. 수면 시간부터 지키세요.',
    '토|목': '나무가 흙을 파는 궁합 — 상사의 잔소리·평가가 부담돼요. 업무 범위를 입사 전에 못 박아 두세요.',
    '토|화': '불이 흙을 구워 주는 궁합 — 일터가 나를 단단하게 만들어요. 그을림(과로)만 조심하면 든든한 밥벌이.',
    '토|토': '같은 흙끼리 만난 궁합 — 안정감은 최고, 다만 루틴에 갇히니 수당·근무 조건은 매년 다시 점검하세요.',
    '토|금': '흙이 쇠를 품는 궁합 — 묵묵히 쌓아 주는 자리, 내 노력이 안 보이면 금이 가지 않게 기록으로 남기세요.',
    '토|수': '흙이 물을 막는 궁합 — 내 페이스로 일을 정리하는 타입, 다만 변동 수입에서 물길을 막아놓으면 고인 물이에요.',
    '금|목': '쇠가 나무를 베는 궁합 — 실행력은 최고, 하지만 사람 데이고 나도 다칩니다. 말 한마디·칼끝 조심.',
    '금|화': '불이 쇠를 녹이는 궁합 — 화려한 뒤에 내 멘탈이 먼저 녹아요. 감정노동·폭언 대처부터 정해 두세요.',
    '금|토': '흙이 쇠를 길러 주는 궁합 — 묵직하게 나를 받쳐 주는 일터, 장기전으로 가면 자리와 수당이 붙습니다.',
    '금|금': '같은 쇠끼리 맞부딪히는 궁합 — 실행력과 뼈대는 최고, 하지만 서로 부딪히니 감정 소모까지 계산에 넣으세요.',
    '금|수': '쇠가 물을 내놓는 궁합 — 내 기술이 돈이 되는 구조, 정산·세금·수수료 구조를 입사 전에 읽어라.',
    '수|목': '물이 나무를 키우는 궁합 — 내 유연함이 일을 키워요. 베푸는 만큼 자격증·경력으로 돌려받게 하세요.',
    '수|화': '물이 불을 끄는 궁합 — 냉정하게 판을 정리하는 타입, 다만 열정 잃으면 식어 버리니 보상 구조를 확인하세요.',
    '수|토': '흙이 물을 막는 궁합 — 재량이 좁고 가두는 자리가 될 수 있어요. 야간·교대 조건을 미리 따져 보세요.',
    '수|금': '쇠가 물을 솟게 하는 궁합 — 일터가 나를 밀어 올려요. 그 물을 저축·자격증으로 담아 두면 남는 장사.',
    '수|수': '같은 물끼리 흐르는 궁합 — 흐름은 찰떡, 다만 물이 새듯 유류비·통신비·수수료가 매달 빠져나갑니다.'
  };

  // ────────────────────────────── 사장님 멘트 부당행위 7선 (v0.5 검증 문구 그대로) ──────────────────────────────
  var BAD_QUOTES = [
    { quote: '“계약서는 나중에 쓰자”', verdict: '불법', cls: 'illegal', stamp: '불법!', stampColor: '#D93D26',
      detail: '출근 첫날 교부 의무 · 5인 미만도 적용',
      tip: '첫날 못 받으면 시급·근무시간·급여일이라도 문자로 남기세요.' },
    { quote: '“수습이라 시급 90%만 줄게”', verdict: '조건부 불법', cls: 'cond', stamp: '조건부 불법!', stampColor: '#C2410C',
      detail: '1년 이상 계약·단순노무 제외일 때만 90% 가능 · 단기·편의점·서빙 등 단순노무는 100% 지급',
      tip: '계약 기간이 1년 미만이거나 편의점·서빙 등 단순노무면 최저시급 100%를 받아야 해요.' },
    { quote: '“3.3% 떼고 프리랜서로 하자”', verdict: '위장 불법', cls: 'fraud', stamp: '위장 불법!', stampColor: '#D93D26',
      detail: '출퇴근·업무 지시 받으면 근로자',
      tip: '출퇴근 시간·업무 지시 내역을 캡처해 두면 근로자성 입증에 도움이 돼요.' },
    { quote: '“손님 없으니 1시간 일찍 가”', verdict: '휴업수당·체불 소지', cls: 'warn', stamp: '휴업수당·체불 소지!', stampColor: '#B45309',
      detail: '5인 이상 휴업수당 70% 대상 · 일한 시간 깎아 적으면 임금체불',
      tip: '그날 일한 시간과 근무표를 사진으로 남기세요.' },
    { quote: '“접시 깨고 시재 빵꾸 난 거 월급에서 깐다”', verdict: '불법', cls: 'illegal', stamp: '불법!', stampColor: '#D93D26',
      detail: '임금 전액 지급 원칙 위반',
      tip: '동의서를 썼어도 임금에서 임의로 공제할 수 없어요.' },
    { quote: '“내일부터 나오지 마”', verdict: '조건부 불법', cls: 'cond', stamp: '조건부 불법!', stampColor: '#C2410C',
      detail: '30일 전 예고 없거나 수당 없으면 불법 · 근속 3개월 미만 제외',
      tip: '해고 통보 문자·통화 날짜와 시간을 그대로 기록하세요.' },
    { quote: '“알바는 산재 안 돼”', verdict: '불법', cls: 'illegal', stamp: '불법!', stampColor: '#D93D26',
      detail: '하루만 일해도 업무 중 다치면 산재 100% 가능',
      tip: '다치면 그날 바로 사진·진단서를 남기고 1350·근로복지공단에 접수하세요.' }
  ];

  // ────────────────────────────── 2026 알바 법 보호 경계선 (v0.5 검증 문구 그대로) ──────────────────────────────
  var LAW = {
    url: 'https://1350.moel.go.kr/rtmview.do?id=1000325860',
    groups: [
      { cls: 'all', badge: '5인 미만도 100% 적용', sub: '작은 가게(5인 미만)도 그대로', items: [
        ['근로계약서 작성', '제17조 · 출근 첫날 서면 교부'],
        ['최저임금 10,320원', '2026년 시간급 최저임금'],
        ['주휴수당', '주 15시간 이상 · 개근'],
        ['휴게시간', '4시간당 30분'],
        ['해고 예고', '제26조 · 30일 전 예고(또는 수당)'],
        ['퇴직금', '주 15시간 이상 · 1년 이상'],
        ['산재보험', '하루만 일해도 적용']
      ] },
      { cls: 'five', badge: '5인 이상만 추가 적용', sub: '직원 5명 이상 사업장', items: [
        ['야간·연장·휴일 1.5배 가산수당', '일한 만큼 더 받는 수당'],
        ['연차휴가', '유급 연차 발생'],
        ['부당해고 구제신청', '노동위원회에 다툴 수 있음'],
        ['공휴일 유급휴일', '법정 공휴일도 유급']
      ] },
      { cls: 'teen', badge: '만 18세 미만(청소년) 추가 보호', sub: '고등학생 알바 포함', items: [
        ['친권자 동의서 · 가족관계증명서', '사업장에 갖춰 둬야 함'],
        ['야간(22~06시) · 휴일 원칙 금지', '법이 허용하는 예외만 가능'],
        ['유해·위험 업종 금지', '술집·공사장 등 고용 금지']
      ] }
    ]
  };

  // ────────────────────────────── 데이터 셋업 (Muse 117직업) ──────────────────────────────
  function setupData() {
    if (!M) return;
    CATS = M.cats; FIELDS = M.fields; SRCS = M.srcs;
    SRCS.forEach(function (u) { SRCSET[u] = 1; });
    ALBA_POOL.forEach(function (i) { ALBA_POOL_SET[i] = 1; });

    jobs5 = M.jobs.map(function (j, i) {
      var urls = {};
      j[4].forEach(function (c) { urls[SRCS[c[3]]] = 1; });
      return {
        idx: i, name: j[0], fieldIdx: j[1], fieldName: FIELDS[j[1]][0], elem: ELEM_BY_FIELD[j[1]], elemBy: 'field',
        count: j[2], catCounts: j[3], cases: j[4], topCats: j[3].slice(0, 5),
        stored: j[4].length, urlCount: Object.keys(urls).length
      };
    });
    ALBA_POOL_EFFECTIVE = ALBA_POOL.filter(function (i) {
      var jm = jobs5[i]; return !!jm && !NON_ALBA_RE.test(jm.name);
    });
    buildCases();
  }
  function buildCases() {
    caseFlat = [];
    jobs5.forEach(function (jm) {
      jm.cases.forEach(function (c) {
        var url = SRCS[c[3]];
        caseFlat.push({
          jobIdx: jm.idx, jobName: jm.name, fieldIdx: jm.fieldIdx, elem: jm.elem,
          catIdx: c[0], summary: c[1], lesson: c[2], url: url, domain: hostOf(url)
        });
      });
    });
    caseBlob = caseFlat.map(function (x) {
      return (x.jobName + ' ' + FIELDS[x.fieldIdx][0] + ' ' + CATS[x.catIdx][0] + ' ' + x.summary + ' ' + x.lesson + ' ' + x.domain).toLowerCase();
    });
  }
  function jobByName(nm) { for (var i = 0; i < jobs5.length; i++) if (jobs5[i].name === nm) return jobs5[i]; return null; }
  function isAlbaPool(jm) { return !!jm && !!ALBA_POOL_SET[jm.idx] && !NON_ALBA_RE.test(jm.name); }

  // ────────────────────────────── 궁합 계산 (v0.5 엔진 그대로) ──────────────────────────────
  var SAENG = { '목': '화', '화': '토', '토': '금', '금': '수', '수': '목' };
  var GEUK = { '목': '토', '화': '금', '토': '수', '금': '목', '수': '화' };
  function relationOf(userElem, jobElem) {
    if (userElem === jobElem) return 'same';
    if (SAENG[userElem] === jobElem) return 'user_generates_job';
    if (SAENG[jobElem] === userElem) return 'job_generates_user';
    if (GEUK[userElem] === jobElem) return 'user_controls_job';
    if (GEUK[jobElem] === userElem) return 'job_controls_user';
    return 'same';
  }
  function compatCore(saju, jobElem) {
    var dom = saju.strongest, weak = saju.weakest;
    var rel = relationOf(dom, jobElem);
    var score = 60;
    if (rel === 'same') score += 8;
    else if (rel === 'job_generates_user') score += 18;
    else if (rel === 'user_generates_job') score += 12;
    else if (rel === 'job_controls_user') score -= 8;
    else if (rel === 'user_controls_job') score -= 2;
    if (jobElem === weak) score += 16;
    if (jobElem === dom) score += 6;
    if (saju.weakList && saju.weakList.indexOf(jobElem) >= 0 && jobElem !== weak) score += 8;
    var e = saju.elements;
    var mx = Math.max(e['목'], e['화'], e['토'], e['금'], e['수']);
    var mn = Math.min(e['목'], e['화'], e['토'], e['금'], e['수']);
    if (mx - mn <= 1) score += 5;
    if (mx >= 4) score -= 4;
    return { score: score, rel: rel };
  }
  function birthKey(saju) {
    return saju.solar.y + '-' + saju.solar.m + '-' + saju.solar.d + '|' +
      (saju.timeUnknown ? 'x' : saju.solar.h + ':' + saju.solar.min);
  }
  function compat(saju, jm) {
    var core = compatCore(saju, jm.elem);
    var h = hashStr(birthKey(saju) + '|' + jm.name);
    var jitter = (h % 7) - 3;
    return { score: Math.max(32, Math.min(99, core.score + jitter)), rel: core.rel, base: core.score };
  }
  function fitLabel(score) {
    if (score >= 88) return '천생 궁합 — 손발이 척척';
    if (score >= 78) return '잘 맞는 궁합 — 수습만 넘기면 편해짐';
    if (score >= 68) return '무난한 궁합 — 첫 달만 버티면 안정';
    if (score >= 58) return '노력이 필요한 궁합 — 체크리스트 필수';
    return '상극 주의 — 계약 전에 꼭 확인';
  }
  function trapOf(jm) {
    var c = jm.cases[0];
    return { catIdx: c[0], catLabel: CATS[c[0]][0], summary: c[1], lesson: c[2], url: SRCS[c[3]], domain: hostOf(SRCS[c[3]]) };
  }
  function buildRecs(saju, jm) {
    var cur = compat(saju, jm);
    var cands = [];
    for (var k = 0; k < ALBA_POOL_EFFECTIVE.length; k++) {
      var i = ALBA_POOL_EFFECTIVE[k];
      if (i === jm.idx) continue;
      var j = jobs5[i];
      if (!isAlbaPool(j)) continue;
      var c = compat(saju, j);
      var delta = c.score - cur.score;
      var sameField = (j.fieldIdx === jm.fieldIdx) ? 1 : 0;
      cands.push({ jm: j, score: c.score, delta: delta, sameField: sameField, rank: delta * 2 + sameField * 3 + Math.min(j.count, 150) * 0.04 });
    }
    var up = cands.filter(function (x) { return x.delta > 0; });
    var eq = cands.filter(function (x) { return x.delta === 0; });
    var down = cands.filter(function (x) { return x.delta < 0; }).sort(function (a, b) { return b.score - a.score; });
    var pool = up.concat(eq, down);
    pool.sort(function (a, b) { return b.rank - a.rank; });
    return pool.slice(0, 3);
  }
  function aboutMeTags(R) {
    var saju = R.saju, jm = R.jm, e = saju.elements;
    var strong = saju.strongest, weak = saju.weakest;
    var maxC = e[strong], minC = e[weak];
    var t1 = '#' + strong + '기운_' + (maxC >= 3 ? '과다' : '강함');
    var t2 = '#' + weak + (minC === 0 ? '_부족' : '_보완필요');
    var t3;
    if (R.score < 55) t3 = '#계약서필수';
    else if (R.rel === 'job_generates_user' || R.rel === 'user_generates_job') t3 = '#' + jm.elem + '기운_상생';
    else if (R.rel === 'same') t3 = '#' + jm.elem + '기운_동지';
    else t3 = '#' + jm.elem + '기운_상극주의';
    return [t1, t2, t3];
  }

  function generateResult(saju, jm) {
    var c = compat(saju, jm);
    var combo = COMBOS[saju.strongest + '|' + jm.elem] || '';
    var fieldBad = (FIELDS[jm.fieldIdx][2] && FIELDS[jm.fieldIdx][2][0]) || '';
    var R = {
      saju: saju, jm: jm, compat: c, score: c.score, rel: c.rel,
      band: bandFor(c.score), grade: bandMetaOf(c.score).grade,
      fitLabel: fitLabel(c.score),
      combo: combo, fieldLine: fieldBad, oneline: (combo + ' ' + fieldBad).trim(),
      trap: trapOf(jm),
      recs: buildRecs(saju, jm)
    };
    state.result = R;
    state.oxIndex = 0; state.oxAnswered = false; state.oxChoice = null;
    state.cStep = 1; state.form = null; state.clauseSel = null;
    state.when = 'before'; state.checked = {};
    state.shareLayout = null;
    applyBand();
    renderAll();
  }
  function applyBand() {
    var R = state.result, bm = bandMetaOf(R.score), stage = $('#stage');
    stage.dataset.band = bandFor(R.score);
    stage.style.setProperty('--accent', bm.accent);
    stage.style.setProperty('--accent-soft', bm.soft);
    stage.style.setProperty('--accent-ink', bm.ink);
    stage.style.setProperty('--accent-line', bm.line);
  }

  // ────────────────────────────── 화면 전환 ──────────────────────────────
  var suppressClickUntil = 0;
  function goScreen(n, dir) {
    n = Math.max(0, Math.min(5, n));
    state.screen = n;
    $$('.screen').forEach(function (s) { s.classList.remove('active', 'anim-fwd', 'anim-back', 'anim-fade'); });
    var el = $('#screen-' + (n === 0 ? 'intro' : n));
    if (el) {
      el.classList.add('active');
      if (dir === 'fwd') el.classList.add('anim-fwd');
      else if (dir === 'back') el.classList.add('anim-back');
      else if (dir) el.classList.add('anim-fade');
    }
    var stage = $('#stage');
    stage.dataset.screen = String(n);
    var intro = n === 0;
    $('#top-brand').hidden = !intro;
    $('#restart-btn').hidden = intro;
    $('#top-progress').hidden = intro;
    if (!intro) {
      $('#prog-num').textContent = n + '/5';
      $('#prog-segs').setAttribute('aria-valuenow', String(n));
      $$('#prog-segs .seg').forEach(function (seg, i) { seg.classList.toggle('on', i < n); });
    }
    $$('.screen').forEach(function (s) { s.scrollTop = 0; });
  }
  function tryNext() {
    var n = state.screen;
    if (n >= 1 && n <= 3) { goScreen(n + 1, 'fwd'); return true; }
    if (n === 4) {
      if (!state.oxAnswered) return false;
      goScreen(5, 'fwd'); return true;
    }
    return false;
  }
  function tryPrev() {
    var n = state.screen;
    if (n >= 1) { goScreen(n - 1, 'back'); return true; }
    return false;
  }

  // ────────────────────────────── Intro ──────────────────────────────
  function renderIntro() {
    paintMascot($('#intro-mascot'), 'neutral');
    var box = $('#intro-chips');
    box.innerHTML = INTRO_CHIPS.map(function (c) {
      var j = jobByName(c.name);
      if (!j) return '';
      return '<button type="button" class="chip' + (state.selectedJob === j.idx ? ' active' : '') + '" data-job-idx="' + j.idx + '">' + esc(c.label) + '</button>';
    }).join('');
    renderPicked();
  }
  function renderPicked() {
    var el = $('#picked-job');
    if (state.selectedJob == null || !jobs5[state.selectedJob]) { el.textContent = ''; return; }
    var j = jobs5[state.selectedJob];
    el.innerHTML = '<b>' + esc(j.name) + '</b> · ' + esc(j.fieldName) + ' · 실제 사례 ' + fmt(j.count) + '건';
  }
  function selectJob(idx, silent) {
    if (!jobs5[idx]) return;
    state.selectedJob = idx;
    renderIntro();
    if (!silent) { try { $('#birth-date').focus({ preventScroll: true }); } catch (e) {} }
  }
  function showIntroErr(msg) {
    var el = $('#intro-err');
    el.textContent = msg;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }
  function clearIntroErr() { var el = $('#intro-err'); el.textContent = ''; el.classList.remove('show'); }

  function startStory() {
    clearIntroErr();
    var v = $('#birth-date').value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { showIntroErr('생년월일을 먼저 선택해 주세요.'); return false; }
    if (state.selectedJob == null) { showIntroErr('알바를 하나 골라 주세요.'); return false; }
    var p = v.split('-').map(Number);
    var saju;
    try {
      saju = Saju.calc({ year: p[0], month: p[1], day: p[2], hour: 12, minute: 0, unknownTime: true, isLunar: false, isLeap: false });
    } catch (err) {
      showIntroErr('날짜를 확인해 주세요: ' + (err && err.message || err));
      return false;
    }
    generateResult(saju, jobs5[state.selectedJob]);
    goScreen(1, 'fwd');
    return true;
  }

  // ────────────────────────────── 슬라이드 렌더 ──────────────────────────────
  function punchParts(R) {
    var nm = R.jm.name;
    if (state.tone === 'sharp') {
      if (R.band === 'good') return { job: nm, grade: '찰떡!' };
      if (R.band === 'neutral') return { job: nm, grade: '무난!' };
      return { job: nm, grade: '주의!' };
    }
    if (R.band === 'good') return { job: nm, grade: '찰떡이에요!' };
    if (R.band === 'neutral') return { job: nm, grade: '무난해요' };
    return { job: nm, grade: '조금 조심해요' };
  }
  function punchText(R) { var p = punchParts(R); return p.job + ', ' + p.grade; }

  function renderAll() {
    var R = state.result; if (!R) return;
    var jm = R.jm, t0 = R.trap, expr = mascotExprFor(R.score);

    // Slide 1 — Hook
    paintMascot($('#s1-mascot'), expr);
    $('#s1-score').textContent = String(R.score);
    renderHookTone();

    // Slide 2 — The ONE Real Mine
    paintMascot($('#s2-mascot'), 'warn');
    var q = $('#s2-quote');
    q.innerHTML = '<span class="qmark">“</span>' + esc(t0.summary) + '<span class="qmark">”</span>';
    q.className = 'mine-quote' + (t0.summary.length > 80 ? ' xxlong' : t0.summary.length > 60 ? ' xlong' : t0.summary.length > 42 ? ' long' : '');
    $('#s2-takeaway').innerHTML = '<span class="arrow">→</span>' + esc(t0.lesson);
    var src = $('#s2-src');
    src.href = t0.url;
    src.textContent = '출처 · ' + t0.domain + ' ↗';

    // Slide 3 — Money
    renderMoney();

    // Slide 4 — OX
    renderOX();

    // Slide 5 — Done
    paintMascot($('#s5-mascot'), expr);
  }
  function renderHookTone() {
    var R = state.result; if (!R) return;
    var p = punchParts(R);
    var el = $('#s1-punch');
    el.innerHTML = '<span class="p-job">' + esc(p.job) + '</span>, <span class="p-grade">' + esc(p.grade) + '</span>';
    var len = p.job.length + p.grade.length + 2;
    el.classList.toggle('long', len > 21 && len <= 29);
    el.classList.toggle('xlong', len > 29);
  }

  // ────────────────────────────── Slide 3 — Money ──────────────────────────────
  function calcNumbers() {
    var c = state.calc;
    var wage = +c.wage || 0, hours = +c.hours || 0, days = +c.days || 0;
    var weekH = Math.round(hours * days * 100) / 100;
    var weekPay = wage * weekH;
    var holidayH = weekH >= 15 ? Math.min(weekH, 40) / 40 * 8 : 0;
    var holidayPay = wage * holidayH;
    var month = (weekPay + holidayPay) * 4.345;
    var ins = month * (+c.insrate || 0) / 100;
    return { wage: wage, hours: hours, days: days, weekH: weekH, weekPay: weekPay, holidayH: holidayH, holidayPay: holidayPay, month: month, ins: ins, bossTotal: month + ins };
  }
  function renderMoney() {
    var n = calcNumbers();
    $('#s3-label').textContent = '주 ' + n.weekH + '시간 · 하루 ' + n.hours + '시간 × 주 ' + n.days + '일';
    var money = $('#s3-money');
    money.textContent = '약 ' + fmt(n.month) + '원';
    var len = money.textContent.length;
    money.className = 'money-huge' + (len > 12 ? ' small' : len > 10 ? ' mid' : '');
    $('#s3-sub').textContent = n.holidayPay > 0
      ? '주급 ' + fmt(n.weekPay) + '원 + 주휴수당 ' + fmt(n.holidayPay) + '원'
      : '주급 ' + fmt(n.weekPay) + '원 · 주휴수당 없음';
    var hp = $('#s3-holiday');
    if (n.weekH >= 15) {
      hp.className = 'holiday-pill';
      hp.innerHTML = '<b>주휴수당 +' + fmt(n.holidayPay) + '원</b><span>주 ' + n.weekH + '시간 · ' + (Math.round(n.holidayH * 10) / 10) + '시간분이 자동으로 붙어요</span>';
    } else {
      hp.className = 'holiday-pill off';
      hp.innerHTML = '<b>주휴수당 없음</b><span>주 15시간 미만이라 안 붙어요</span>';
    }
    $$('#s3-pills button').forEach(function (b) {
      b.classList.toggle('active', +b.dataset.sched === n.weekH);
    });
    // 계산기 시트가 열려 있으면 함께 갱신
    if (state.sheet === 'calc' && $('#c-out')) renderCalcOutput();
  }
  function applySchedule(sched) {
    var v = SCHEDULES[String(sched)];
    if (!v) return;
    state.calc.hours = v[0]; state.calc.days = v[1];
    renderMoney();
    if (state.sheet === 'calc') syncCalcInputs();
  }

  // ────────────────────────────── Slide 4 — OX ──────────────────────────────
  function renderOX() {
    var i = state.oxIndex, bq = BAD_QUOTES[i];
    $('#ox-count').textContent = (i + 1) + '/7';
    var qEl = $('#ox-quote');
    qEl.textContent = bq.quote;
    var raw = bq.quote.replace(/[“”]/g, '');
    qEl.className = 'ox-quote' + (raw.length > 20 ? ' xlong' : raw.length > 13 ? ' long' : '');
    var btns = $('#ox-btns');
    btns.classList.toggle('answered', state.oxAnswered);
    $$('#ox-btns .ox-btn').forEach(function (b) {
      b.classList.remove('chosen');
      b.disabled = state.oxAnswered;
      if (state.oxAnswered && b.dataset.answer === state.oxChoice) b.classList.add('chosen');
    });
    var slot = $('#stamp-slot');
    if (!state.oxAnswered) {
      slot.innerHTML = '';
    } else {
      var correct = state.oxChoice === 'x';
      var outcome = correct ? '정답! 그냥 넘기면 안 돼요' : '앗, 이건 괜찮은 말이 아니에요';
      slot.innerHTML =
        '<div class="stamp-card">' +
          '<div class="stamp" style="--stamp:' + bq.stampColor + '">' + esc(bq.stamp) + '</div>' +
          '<p class="stamp-outcome' + (correct ? '' : ' wrong') + '">' + esc(outcome) + '</p>' +
          '<p class="stamp-detail">' + esc(bq.detail) + '</p>' +
          '<p class="stamp-tip"><span class="arrow">→</span>' + esc(bq.tip) + '</p>' +
        '</div>';
    }
    $('#s4-next').hidden = !state.oxAnswered;
    $('#ox-hint').hidden = state.oxAnswered;
  }
  function answerOX(choice) {
    if (state.oxAnswered) return;
    state.oxAnswered = true;
    state.oxChoice = choice === 'o' ? 'o' : 'x';
    renderOX();
  }
  function nextQuote() {
    state.oxIndex = (state.oxIndex + 1) % BAD_QUOTES.length;
    state.oxAnswered = false;
    state.oxChoice = null;
    renderOX();
  }

  // ────────────────────────────── Bottom Sheet 공통 ──────────────────────────────
  function sheetOpen() { return !$('#sheet-root').hidden || !$('#share-root').hidden; }
  function openSheet(type) {
    state.sheet = type;
    var root = $('#sheet-root');
    root.hidden = false;
    $('#sheet-body').scrollTop = 0;
    if (type === 'job') renderJobSheet();
    else if (type === 'calc') renderCalcSheet();
    else if (type === 'contract') renderContractSheet();
    else if (type === 'law') renderLawSheet();
    else if (type === 'cases') renderCasesSheet();
  }
  function closeSheet() {
    $('#sheet-root').hidden = true;
    state.sheet = null;
    $('#sheet-foot').hidden = true;
    $('#sheet-foot').innerHTML = '';
  }
  function setSheetHead(kicker, title) {
    $('#sheet-kicker').textContent = kicker || '';
    $('#sheet-title').textContent = title || '';
  }

  // ────────────────────────────── Job picker sheet (117개) ──────────────────────────────
  function renderJobSheet() {
    setSheetHead('다른 알바 고르기 · 전체 ' + jobs5.length + '개', '알바 찾기');
    $('#sheet-foot').hidden = true;
    $('#sheet-body').innerHTML =
      '<input type="search" class="job-q" id="job-q" placeholder="예: 편의점, 카페, PC방, 배달" autocomplete="off" aria-label="알바 검색">' +
      '<div class="job-list" id="job-list"></div>';
    renderJobList('');
  }
  function renderJobList(q) {
    var box = $('#job-list'); if (!box) return;
    var query = String(q || '').trim().toLowerCase();
    var list = jobs5.filter(function (j) {
      if (!query) return true;
      return j.name.toLowerCase().indexOf(query) >= 0 || j.fieldName.toLowerCase().indexOf(query) >= 0;
    });
    if (!list.length) { box.innerHTML = '<p class="job-empty">일치하는 알바가 없어요. 다른 키워드로 검색해 보세요.</p>'; return; }
    box.innerHTML = list.map(function (j) {
      var on = j.idx === state.selectedJob;
      return '<button type="button" class="' + (on ? 'on' : '') + '" data-job-idx="' + j.idx + '">' +
        '<span><b>' + esc(j.name) + '</b><small>' + esc(j.fieldName) + ' · ' + esc(j.elem) + ' 기운 · 실제 ' + fmt(j.count) + '건</small></span>' +
        (on ? '<span class="jl-check">✓</span>' : '') + '</button>';
    }).join('');
  }

  // ────────────────────────────── Calculator sheet ──────────────────────────────
  function renderCalcSheet() {
    setSheetHead('시급·시간만 넣으면 월급이 바로', '2026 최저시급 10,320원 계산기');
    $('#sheet-foot').hidden = false;
    $('#sheet-foot').innerHTML = '<button type="button" class="primary-btn" id="c-apply">적용하고 닫기</button>';
    var c = state.calc;
    $('#sheet-body').innerHTML =
      '<div class="calc-mode" id="c-mode" role="group" aria-label="계산 기준">' +
        '<button type="button" data-cmode="worker" class="' + (c.mode !== 'boss' ? 'active' : '') + '">직원·알바<small>내 월급 확인</small></button>' +
        '<button type="button" data-cmode="boss" class="' + (c.mode === 'boss' ? 'active' : '') + '">사업주<small>한 달 인건비</small></button>' +
      '</div>' +
      '<div class="calc-grid">' +
        '<label>시급 (원)<input id="c-wage" type="number" inputmode="numeric" min="0" step="10" value="' + c.wage + '"></label>' +
        '<label>하루 시간<input id="c-hours" type="number" inputmode="decimal" min="0" step="0.5" value="' + c.hours + '"></label>' +
        '<label>주 근무일수<input id="c-days" type="number" inputmode="numeric" min="0" max="7" value="' + c.days + '"></label>' +
        '<label id="c-ins-label"' + (c.mode === 'boss' ? '' : ' hidden') + '>사업주 보험료율 % (추정)<input id="c-ins" type="number" inputmode="decimal" min="0" step="0.5" value="' + c.insrate + '"></label>' +
      '</div>' +
      '<div class="calc-tools"><button type="button" class="ghost-btn small" id="c-min">2026 최저시급 10,320원으로 맞추기</button>' +
        '<button type="button" class="ghost-btn small" id="c-15">주 15시간으로 맞추기</button></div>' +
      '<div class="calc-out" id="c-out"></div>' +
      '<p class="calc-warn" id="c-warn"></p>' +
      '<p class="calc-note" id="c-note"></p>';
    renderCalcOutput();
  }
  function syncCalcInputs() {
    var c = state.calc;
    if ($('#c-wage')) $('#c-wage').value = c.wage;
    if ($('#c-hours')) $('#c-hours').value = c.hours;
    if ($('#c-days')) $('#c-days').value = c.days;
    if ($('#c-ins')) $('#c-ins').value = c.insrate;
    renderCalcOutput();
  }
  function renderCalcOutput() {
    var out = $('#c-out'); if (!out) return;
    var n = calcNumbers(), boss = state.calc.mode === 'boss';
    if (boss) {
      out.innerHTML =
        '<div class="r"><span>주 근무시간</span><b>' + n.weekH + '시간</b></div>' +
        '<div class="r"><span>직원 월급 (주휴수당 포함, 세전)</span><b>약 ' + fmt(n.month) + '원</b></div>' +
        '<div class="r"><span>사업주 보험료 추정 (' + state.calc.insrate + '%)</span><b>약 ' + fmt(n.ins) + '원</b></div>' +
        '<div class="r total"><span>한 달 총 인건비</span><b>약 ' + fmt(n.bossTotal) + '원</b></div>';
    } else {
      out.innerHTML =
        '<div class="r"><span>주 근무시간</span><b>' + n.weekH + '시간</b></div>' +
        '<div class="r"><span>주급 (시급 × 시간)</span><b>' + fmt(n.weekPay) + '원</b></div>' +
        '<div class="r"><span>주휴수당 (' + (Math.round(n.holidayH * 10) / 10) + '시간분)</span><b>' + fmt(n.holidayPay) + '원</b></div>' +
        '<div class="r total"><span>한 달 환산 (세전)</span><b>약 ' + fmt(n.month) + '원</b></div>';
    }
    var warn = $('#c-warn');
    if (n.wage > 0 && n.wage < MIN_WAGE_2026) {
      warn.textContent = '⚠ 2026년 최저시급 ' + fmt(MIN_WAGE_2026) + '원보다 시급이 ' + fmt(MIN_WAGE_2026 - n.wage) + '원 낮아요 — 최저임금법 위반 소지가 있어요.';
      warn.className = 'calc-warn bad';
    } else if (n.wage >= MIN_WAGE_2026) {
      warn.textContent = '2026년 최저시급 ' + fmt(MIN_WAGE_2026) + '원 이상 — 기준을 넘겼어요.';
      warn.className = 'calc-warn ok';
    } else { warn.textContent = ''; warn.className = 'calc-warn'; }
    var note = $('#c-note');
    if (boss) {
      note.innerHTML = (n.weekH >= 15
        ? '주 15시간 이상이라 주휴수당이 붙어요. 공고 시급에 주휴를 포함할 거면 그 사실을 공고와 계약서에 같은 문장으로 적어두세요.'
        : (n.weekH > 0 ? '<span class="alert">주 15시간 미만이라 주휴수당은 안 붙어요.</span> 시간을 쪼개 주휴를 피하는 운영은 이탈과 분쟁으로 돌아오기 쉬워요.' : '시급과 근무시간을 넣어보세요.')) +
        ' 보험료율은 국민연금·건강·고용·산재를 합친 대략값이에요. 산재보험료율은 업종마다 다르니 실제 고지서로 확인하세요. 퇴직금 적립(월급의 약 1/12)은 별도예요.';
    } else {
      note.innerHTML = (n.weekH >= 15
        ? '주 15시간 이상이라 주휴수당이 붙는 구조예요. 공고 시급에 주휴수당이 이미 포함돼 있으면 실제 시급은 표시보다 낮으니, 포함인지 별도인지 꼭 물어보세요.'
        : (n.weekH > 0 ? '<span class="alert">주 15시간 미만이라 주휴수당이 안 붙어요.</span> 시간을 조금 늘려 15시간을 넘기면 주휴수당이 생겨서, 적게 일하고 더 받는 구간이 생길 수 있어요.' : '시급과 근무시간을 넣어보세요.')) +
        ' 단순 계산이라 실제 급여는 공제·수당에 따라 달라져요. 2026년 최저시급 ' + fmt(MIN_WAGE_2026) + '원 기준.';
    }
  }
  function onCalcInput(e) {
    var id = e.target && e.target.id;
    if (!id) return;
    var c = state.calc;
    if (id === 'c-wage') c.wage = +e.target.value || 0;
    else if (id === 'c-hours') c.hours = +e.target.value || 0;
    else if (id === 'c-days') c.days = +e.target.value || 0;
    else if (id === 'c-ins') c.insrate = +e.target.value || 0;
    else return;
    renderCalcOutput();
    renderMoney();
  }

  // ────────────────────────────── Contract builder ──────────────────────────────
  function contractJobIdx() { return state.selectedJob != null ? state.selectedJob : 7; }
  function contractJob() { return jobs5[contractJobIdx()]; }
  function formById(id) {
    var list = M.FORMS || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }
  function recommendForm() {
    var i = contractJobIdx(), name = contractJob().name;
    if (i === 23) return 'construction';
    if (i === 28) return 'foreign';
    if (name.indexOf('기간제') >= 0) return 'fixed';
    if (name.indexOf('알바') >= 0 || name.indexOf('아르바이트') >= 0) return 'parttime';
    if ([12, 14, 19, 77, 79].indexOf(i) >= 0) return 'parttime';
    if ((M.FORM_FIXED || []).indexOf(i) >= 0) return 'fixed';
    return 'indefinite';
  }
  function contractNote() {
    var i = contractJobIdx();
    if (i === 22) return '청소년·대학생 아르바이트는 보통 단시간근로자 양식을 써요. 만 18세 미만이면 연소근로자 양식과 친권자 동의서가 필요해요.';
    if (i === 23) return '건설 현장 일용직은 건설일용근로자 양식이 따로 있어요. 시간외·야간·휴일 수당을 나누어 적는 칸이 핵심이에요.';
    if (i === 28) return '외국인근로자 양식은 법정서식이라 고용노동부 배포 파일(5종)에는 들어 있지 않아요. 아래 문안은 항목 확인용이고, 실제 계약은 법정서식으로 하세요.';
    if ([0, 5, 6, 42, 45, 48, 54, 55, 72, 82, 92, 93, 94, 95, 96, 97].indexOf(i) >= 0)
      return '이 업종은 프리랜서·위탁 계약으로 처리되는 경우가 많아요. 출퇴근 시간과 업무 지시를 받으며 일하면 근로자라서 근로계약서가 필요하고, 그렇지 않으면 용역계약서를 따로 써야 해요. 어느 쪽인지부터 정하세요.';
    if ([50, 66, 67, 69, 70, 71, 73].indexOf(i) >= 0)
      return '본인이 사업주·점주인 경우 이 양식은 직원을 채용할 때 쓰는 근로계약서예요. 가맹·임대·동업 계약은 별도 계약서로 정해야 해요.';
    if ([103, 104, 105, 106].indexOf(i) >= 0)
      return '공무원 임용은 근로계약서 대상이 아니에요. 공무직·기간제 근로자로 채용될 때 이 양식을 써요.';
    if (i === 107 || i === 108) return '해외 근무는 근무 국가의 법령과 현지 계약서가 우선이에요. 아래 문안은 빠진 항목이 없는지 확인하는 용도로 쓰세요.';
    if (i >= 109) return '특정 업종이 정해지지 않은 상태예요. 일할 곳이 정해지면 위에서 그 직업을 골라 업종에 맞는 양식과 특약을 확인하세요.';
    return '';
  }
  function calcVals() {
    var c = state.calc;
    return { wage: +c.wage || 0, hours: +c.hours || 0, days: +c.days || 0, weekH: (+c.hours || 0) * (+c.days || 0) };
  }
  function mustClauses(form) {
    var v = calcVals(), j = contractJob();
    var wageTxt = v.wage ? fmt(v.wage) : '__________';
    var list = [];
    if (form === 'indefinite') {
      list.push({ id: 'period', title: '근로개시일', basis: '법정 필수 기재',
        desc: '끝나는 날 없이 시작하는 계약이라 개시일을 적어요.',
        body: '근로개시일은 ____년 __월 __일로 한다. 계약기간을 따로 정하지 않으며, 근로조건을 바꿀 때는 서로 확인한 내용을 서면(문자·전자문서 포함)으로 남긴다.' });
    } else {
      list.push({ id: 'period', title: '근로계약기간', basis: '법정 필수 기재',
        desc: '시작일과 끝나는 날을 날짜로 적어요.',
        body: '근로계약기간은 ____년 __월 __일부터 ____년 __월 __일까지로 한다. 기간이 끝나기 전에 갱신 여부를 만료 ____일 전까지 서로 알린다.' +
          (form === 'construction' ? ' 현장·공정에 따라 근무일이 달라질 수 있으며, 실제 근무일은 출근 기록으로 확인한다.' : '') });
    }
    list.push({ id: 'place', title: '근무장소와 업무내용', basis: '법정 필수 기재',
      desc: '어디서 무슨 일을 하는지 적어요.',
      body: '근무장소는 ____________________, 업무내용은 ' + j.name + ' 관련 업무(구체적으로: ____________________)로 한다. 근무장소나 업무를 크게 바꿀 때는 미리 알리고 서로 확인한다.' });
    if (form === 'parttime') {
      list.push({ id: 'time', title: '근로일 및 근로일별 근로시간', basis: '단시간 법정 필수',
        desc: '요일별 시작·종료·휴게 시각까지 적는 게 단시간 양식의 핵심이에요.',
        body: '근로일은 주 ' + (v.days || '__') + '일(요일: ____________________), 근로일별 근로시간은 1일 ' + (v.hours || '__') + '시간(____시 ____분부터 ____시 ____분까지), 휴게시간은 근무 중 __분으로 한다. 1주 소정근로시간은 ' + (v.weekH || '__') + '시간이다. 요일마다 시간이 다르면 요일별 시작·종료·휴게 시각을 별첨 근무표에 적어 이 계약서의 일부로 한다.' });
    } else {
      list.push({ id: 'time', title: '소정근로시간과 휴게시간', basis: '법정 필수 기재',
        desc: '하루·한 주 근무시간과 쉬는 시간을 적어요.',
        body: '소정근로시간은 1일 __시간, 1주 __시간으로 하고, 시작·종료 시각은 ____시 ____분부터 ____시 ____분까지로 한다. 휴게시간은 근무 중 __분으로 하며, 휴게시간에는 자유롭게 쉴 수 있다.' });
    }
    list.push({ id: 'holiday', title: '근무일과 주휴일', basis: '법정 필수 기재',
      desc: '쉬는 요일과 주휴수당 기준을 적어요.',
      body: '근무일은 매주 ____________________요일로 하고, 주휴일은 ____요일로 한다. 1주 소정근로일을 모두 근무한 경우 주휴일은 유급으로 한다.' });
    list.push({ id: 'wage', title: '임금 구성·계산·지급방법', basis: '법정 필수 기재·교부',
      desc: '시급에 주휴수당이 포함인지 별도인지 꼭 표시하세요.',
      body: '임금은 시간급 ' + wageTxt + '원(월급·일급인 경우: ____________________원)으로 한다. 임금 구성은 기본급, 주휴수당(포함/별도 중 해당 표시: ____), 기타 수당 ____________________으로 나누어 적고, 계산방법은 근무기록을 기준으로 한다. 지급일은 매월 __일, 지급방법은 근로자 명의 계좌 이체로 한다. 임금명세서는 지급할 때마다 항목별로 나누어 교부한다.' });
    list.push({ id: 'leave', title: '연차유급휴가', basis: '법정 필수 기재·교부',
      desc: '연차 부여 기준을 적어요.',
      body: '연차유급휴가는 근로기준법이 정하는 바에 따라 부여한다. 사용하지 못한 연차의 처리 방법은 법령과 취업규칙(있는 경우)에 따른다.' });
    list.push({ id: 'insurance', title: '사회보험 적용 여부', basis: '표준 양식 항목',
      desc: '4대보험 중 해당 항목에 표시해요.',
      body: '사회보험 적용 여부: 국민연금(    ), 건강보험(    ), 고용보험(    ), 산재보험(    ) — 해당 항목에 표시한다. 가입 대상이면 사업주는 지체 없이 가입 절차를 밟는다.' });
    if (form === 'parttime') {
      list.push({ id: 'overtime', title: '초과근로 가산임금률', basis: '단시간 양식 항목',
        desc: '정한 시간을 넘겨 일할 때 가산율을 적어요.',
        body: '소정근로시간을 초과해 근무할 때는 서로 합의한 경우에만 하며, 초과근로에 대한 가산임금률은 시간급의 ____%(50% 이상)로 한다.' });
    }
    if (form === 'minor') {
      list.push({ id: 'minordocs', title: '가족관계증명서·친권자 동의서', basis: '18세 미만 필수 서류',
        desc: '나이 증명 서류와 부모 동의서를 사업장에 갖춰 둬요.',
        body: '근로자가 만 18세 미만인 경우, 나이를 증명하는 가족관계기록사항에 관한 증명서와 친권자(후견인) 동의서를 사업장에 갖추어 둔다.' });
      list.push({ id: 'minorlimit', title: '청소년 근로시간 한도', basis: '18세 미만 법정 한도',
        desc: '1일 7시간, 1주 35시간 한도와 야간·휴일 제한이에요.',
        body: '만 18세 미만 근로자의 근로시간은 1일 7시간, 1주 35시간을 넘지 않으며, 야간·휴일근로는 법령이 허용하는 경우에만 서로 합의해 한다.' });
    }
    if (form === 'construction') {
      list.push({ id: 'allowance', title: '시간외·야간·휴일 수당 구분', basis: '건설일용 양식 항목',
        desc: '일급과 각종 수당을 나누어 적어요.',
        body: '임금은 일급(시간급) ____________________원으로 하고, 시간외·야간·휴일 근로수당은 근무기록에 따라 나누어 계산해 지급한다. 주휴수당 지급 기준은 근무일수를 기준으로 명시한다: ____________________.' });
    }
    if (form === 'foreign') {
      list.push({ id: 'foreignscope', title: '허가 사업장·업무 범위와 숙소', basis: '법정서식 항목',
        desc: '허가받은 사업장·업무 범위와 숙소·식비 공제를 적어요.',
        body: '근무 사업장과 업무는 고용허가 내용과 이 계약서에 적힌 범위 안에서 하며, 숙소·식사 제공 여부와 비용 공제는 다음과 같이 정한다: ____________________. 계약 내용은 근로자가 이해할 수 있는 언어로 설명한다.' });
    }
    list.push({ id: 'delivery', title: '계약서 교부와 보관', basis: '법정 필수 교부',
      desc: '2부를 써서 한 부씩 나눠 가져요.',
      body: '이 계약서는 2부를 작성해 사업주와 근로자가 각각 1부씩 보관한다. 근로자는 계약서 사본(사진·전자파일 포함)을 언제든 확인할 수 있다.' });
    return list;
  }
  function specialClauses() {
    var j = contractJob(), list = [];
    var f = (M.FIELD_CLAUSE || [])[j.fieldIdx];
    if (f) list.push({ id: 'field', title: f[0], badge: FIELDS[j.fieldIdx][0] + ' 특약', body: f[1],
      desc: '이 분야에서는 이 약속을 계약서에 넣어두면 분쟁이 줄어요.' });
    j.catCounts.slice(0, 4).forEach(function (tc) {
      var c = (M.CAT_CLAUSE || {})[tc[0]];
      if (!c) return;
      list.push({ id: 'cat' + tc[0], title: c[0], badge: CATS[tc[0]][0] + ' 사례 ' + fmt(tc[1]) + '건', body: c[1],
        desc: '이 직업에서 실제로 사례가 많았던 문제라 특약으로 넣어둘 만해요.' });
    });
    return list;
  }
  function clauseLists() {
    var form = state.form || recommendForm();
    return { form: form, must: mustClauses(form), special: specialClauses() };
  }
  function ensureClauseSel(lists) {
    if (state.clauseSel) return;
    var sel = {};
    lists.must.forEach(function (c) { sel[c.id] = true; });
    lists.special.forEach(function (c, i) { sel[c.id] = i < 3; });
    state.clauseSel = sel;
  }
  function clauseButton(c, badge) {
    var on = !!state.clauseSel[c.id];
    return '<button type="button" class="clause-btn' + (on ? ' done' : '') + '" data-clause="' + esc(c.id) + '" aria-pressed="' + on + '">' +
      '<span class="box">✓</span><span><span class="ct">' + esc(c.title) +
      '<span class="cbadge' + (badge ? '' : ' base') + '">' + esc(badge || c.basis) + '</span></span>' +
      '<span class="cd">' + esc(c.desc) + '</span></span></button>';
  }
  function contractLines() {
    var lists = clauseLists(); ensureClauseSel(lists);
    var j = contractJob(), f = formById(lists.form);
    var chosen = lists.must.concat(lists.special).filter(function (c) { return state.clauseSel[c.id]; });
    var lines = [
      { t: 'title', text: '표준 근로계약서' },
      { t: 'sub', text: f.name + ' · ' + j.name + ' (' + j.fieldName + ')' },
      { t: 'p', text: '사업주(이하 “갑”이라 한다)와 근로자(이하 “을”이라 한다)는 다음과 같이 근로계약을 체결한다.' },
      { t: 'p', text: '갑(사업주): 상호·성명 ____________________ / 주소 ____________________ / 연락처 ____________________' },
      { t: 'p', text: '을(근로자): 성명 ____________________ / 생년월일 ____________________ / 주소 ____________________ / 연락처 ____________________' }
    ];
    chosen.forEach(function (c, i) {
      lines.push({ t: 'h', text: '제' + (i + 1) + '조 (' + c.title + ')' });
      lines.push({ t: 'p', text: c.body });
    });
    lines.push({ t: 'p', text: '이 계약에 정하지 않은 사항은 근로기준법 등 관계 법령과 취업규칙(있는 경우)에 따른다.' });
    lines.push({ t: 'sign', text: '____년 __월 __일' });
    lines.push({ t: 'sign', text: '갑(사업주) 서명 또는 날인: ____________________ (인)' });
    lines.push({ t: 'sign', text: '을(근로자) 서명 또는 날인: ____________________ (인)' });
    lines.push({ t: 'note', text: '이 문안은 고용노동부 표준근로계약서(2025년 개정 배포) 양식의 항목을 업종과 선택한 조항에 맞게 정리한 참고 문안입니다. 서명 전에 고용노동부 원본 양식과 대조하고, 빈칸을 실제 조건으로 채우세요.' });
    return lines;
  }
  function contractText() { return contractLines().map(function (l) { return l.text; }).join('\n\n') + '\n'; }
  function contractFileBase() { return contractJob().name.replace(/[\\/:*?"<>|]/g, '') + '-표준근로계약서'; }

  var CSTEP_LABELS = ['양식', '필수조항', '특약', '문안'];
  function renderContractSheet() {
    var j = contractJob();
    setSheetHead(j.name + ' · ' + j.fieldName, '근로계약서 1분 만들기');
    var lists = clauseLists(); ensureClauseSel(lists);
    var step = state.cStep;
    var v = calcVals();
    var stepbar = '<div class="c-stepbar">' + CSTEP_LABELS.map(function (lb, i) {
      var n = i + 1;
      var cls = n === step ? 'on' : (n < step ? 'done' : '');
      return '<button type="button" class="c-dot ' + cls + '" data-cstep="' + n + '"><i>' + (n < step ? '✓' : n) + '</i>' + lb + '</button>';
    }).join('') + '</div>';
    var jobline = '<p class="c-jobline">계산기 기준 · 시급 <b>' + fmt(v.wage) + '원</b> · 1일 <b>' + v.hours + '시간</b> × 주 <b>' + v.days + '일</b> = 주 <b>' + v.weekH + '시간</b> — 시급·시간은 「시급 직접 계산하기」와 같이 바뀌어요.</p>';

    var body = '';
    if (step === 1) {
      var rec = recommendForm(), note = contractNote();
      body += '<p class="c-hint"><b>' + esc(j.name) + '</b> 업종 추천 양식은 <b>' + esc(formById(rec).name) + '</b>이에요.' + (note ? '<br>' + esc(note) : '') + '</p>';
      body += '<div class="opt-grid">' + (M.FORMS || []).map(function (f) {
        return '<button type="button" class="opt-card' + (lists.form === f.id ? ' on' : '') + '" data-form="' + f.id + '">' +
          '<b>' + esc(f.short) + (f.id === rec ? '<span class="rec-badge">추천</span>' : '') + '</b><small>' + esc(f.name) + '</small></button>';
      }).join('') + '</div>';
    } else if (step === 2) {
      body += '<p class="c-hint">법으로 꼭 적어야 하는 항목이에요. <b>법정 필수</b> 조항을 빼면 법에서 정한 기재 항목이 빠진 계약서가 돼요.</p>';
      body += '<div class="clause-list">' + lists.must.map(function (c) { return clauseButton(c); }).join('') + '</div>';
      var mustOff = lists.must.filter(function (c) { return !state.clauseSel[c.id]; });
      body += '<p class="clausewarn' + (mustOff.length ? ' show' : '') + '" id="clausewarn">' + (mustOff.length
        ? esc('빠진 법정 필수 항목이 있어요: ' + mustOff.map(function (c) { return c.title; }).join(', ') + '. 빼는 이유가 분명할 때만 빼세요.')
        : '') + '</p>';
    } else if (step === 3) {
      body += '<p class="c-hint">실제 사례 <b>' + fmt(j.count) + '건</b>에서 이 직업에 많이 나온 문제 순서로 특약을 골라뒀어요. 필요한 것만 켜세요.</p>';
      body += '<div class="clause-list">' + lists.special.map(function (c) { return clauseButton(c, c.badge); }).join('') + '</div>';
      var mustOn = lists.must.filter(function (c) { return state.clauseSel[c.id]; }).length;
      var spOn = lists.special.filter(function (c) { return state.clauseSel[c.id]; }).length;
      body += '<p class="clausesummary">필수조항 ' + mustOn + ' / ' + lists.must.length + '개 선택 · 업종 특약 ' + spOn + '개 포함 · 전체 ' + (mustOn + spOn) + '개 조항</p>';
    } else {
      var lines = contractLines();
      body += '<div class="paper" id="contractpreview">' + lines.map(function (l) {
        if (l.t === 'title') return '<p class="ptitle">' + esc(l.text) + '</p>';
        if (l.t === 'sub') return '<p class="psub">' + esc(l.text) + '</p>';
        if (l.t === 'h') return '<p class="ph">' + esc(l.text) + '</p>';
        if (l.t === 'note') return '<p class="pnote">' + esc(l.text) + '</p>';
        if (l.t === 'sign') return '<p class="psign">' + esc(l.text) + '</p>';
        return '<p>' + esc(l.text) + '</p>';
      }).join('') + '</div>';
      body += '<button type="button" class="ghost-btn" id="contracttxt" style="width:100%;height:44px;margin-top:10px">텍스트 파일로 받기 (.txt)</button>';
    }
    $('#sheet-body').innerHTML = stepbar + jobline + body;

    var foot = $('#sheet-foot');
    foot.hidden = false;
    var fh = '';
    if (step > 1) fh += '<button type="button" class="ghost-btn" id="cprev">← 이전</button>';
    if (step < 4) fh += '<button type="button" class="primary-btn" id="cnext">다음 단계 →</button>';
    else fh += '<button type="button" class="primary-btn" id="copycontract">문안 복사</button>';
    foot.innerHTML = fh;
    $('#sheet-body').scrollTop = 0;
  }

  // ────────────────────────────── Law sheet ──────────────────────────────
  function renderLawSheet() {
    setSheetHead('2026 알바 기준 · 고용노동부 1350', '법 보호 경계선 · 부당행위 7선');
    $('#sheet-foot').hidden = true;
    var html = '<section class="sh-sec">' +
      '<h4 class="sh-h">🛡️ 2026 알바 법 보호 경계선</h4>' +
      '<p class="c-hint">작은 가게라고 법이 빠지지 않아요. <b>어디서든 100%</b>, <b>5인 이상만</b>, <b>만 18세 미만</b>만 더 받는 것을 갈라서 정리했어요.</p>';
    LAW.groups.forEach(function (g) {
      html += '<div class="law-group law-' + g.cls + '"><div class="law-head"><span class="law-badge ' + g.cls + '">' + esc(g.badge) + '</span><span class="law-sub">' + esc(g.sub) + '</span></div><ol class="law-list">' +
        g.items.map(function (it, i) {
          return '<li><span class="ln">' + '①②③④⑤⑥⑦'[i] + '</span><span><b>' + esc(it[0]) + '</b> <em>' + esc(it[1]) + '</em></span></li>';
        }).join('') + '</ol></div>';
    });
    html += '<p class="law-src"><a id="law-src-link" href="' + esc(LAW.url) + '" target="_blank" rel="noopener noreferrer">고용노동부 1350 상담 안내 · 원문 보기 ↗</a></p>' +
      '<p class="tiny">고용노동부 1350 안내 기준 · 사업장 사정에 따라 달라질 수 있으니 다툼이 생기면 1350 상담이나 가까운 고용센터에 먼저 물어보세요. 이 앱은 법률 자문이 아니에요.</p></section>';

    html += '<section class="sh-sec"><h4 class="sh-h">🚨 사장님 멘트 부당행위 7선</h4>' +
      '<p class="c-hint">첫 출근·첫 월급 때 자주 듣는 말이에요. <b>그 말이 맞는지</b>와 <b>그 순간 남길 것</b>을 한 줄로 정리했어요.</p>';
    BAD_QUOTES.forEach(function (b) {
      html += '<div class="bad-row"><p class="bad-quote">' + esc(b.quote) + '</p>' +
        '<div class="bad-verdict"><span class="vpill ' + b.cls + '">' + esc(b.verdict) + '</span><span class="bad-detail">' + esc(b.detail) + '</span></div>' +
        '<p class="bad-tip">→ ' + esc(b.tip) + '</p></div>';
    });
    html += '<p class="tiny">위 문구는 실제 현장에서 자주 듣는 말을 정리한 예시이며, 개별 사안은 고용노동부 1350 상담으로 확인하세요.</p></section>';
    $('#sheet-body').innerHTML = html;
  }

  // ────────────────────────────── Cases sheet (recs · cases · checklist · scripts · 4기둥) ──────────────────────────────
  function checkItems() {
    var items = []; if (!state.result) return items;
    var jm = state.result.jm;
    M.WHEN.forEach(function (w) {
      (M.UNIVERSAL[w[0]] || []).forEach(function (u, i) {
        items.push({ id: 'u-' + w[0] + '-' + i, when: w[0], title: u[0], desc: u[1], badge: '기본', base: true });
      });
    });
    jm.topCats.forEach(function (tc) {
      var c = tc[0], cnt = tc[1];
      (M.CATCHECK[c] || []).forEach(function (x, i) {
        items.push({ id: 'c-' + c + '-' + i, when: x[0], title: x[1], desc: x[2], badge: CATS[c][0] + ' 사례 ' + fmt(cnt) + '건', base: false });
      });
    });
    return items;
  }
  function scriptList() {
    var jm = state.result.jm;
    var list = jm.topCats.slice(0, 3).map(function (tc) {
      var c = (M.CATCHECK[tc[0]] || [])[0];
      return { why: CATS[tc[0]][0] + ' 사례 ' + fmt(tc[1]) + '건 — 먼저 물어보면 피할 수 있어요', text: c ? c[3] : '' };
    });
    list.push({ why: '모든 직업 공통 — 약속은 기록으로', text: '근로계약서 한 부 받을 수 있을까요? 사진으로 찍어두고 싶어서요.' });
    return list;
  }
  function ELEM_CLASS(e) { return { '목': 'e-mok', '화': 'e-hwa', '토': 'e-to', '금': 'e-geum', '수': 'e-su' }[e] || ''; }
  function pillarBox(label, p) {
    if (!p) return '<div class="pillar unknown"><span>' + label + '</span><b>시 모름</b><em>6글자 기준</em></div>';
    return '<div class="pillar ' + ELEM_CLASS(p.ganElem) + '"><span>' + label + '</span><b>' + esc(p.gan + p.zhi) + '</b><em>' + esc(p.hanja) + '</em></div>';
  }
  function renderCasesSheet() {
    var R = state.result; if (!R) return;
    setSheetHead('대표 사례 ' + fmt(caseFlat.length) + '건 · 실제 알바 ' + ALBA_POOL_EFFECTIVE.length + '곳', '실제 사례 · 더 맞는 알바');
    $('#sheet-foot').hidden = true;
    var jm = R.jm;

    var recsHtml = R.recs.map(function (rc) {
      var j = rc.jm, delta = rc.score - R.score;
      var deltaTxt = (delta >= 0 ? '+' : '') + delta + '점';
      var topCat = j.catCounts.length ? CATS[j.catCounts[0][0]][0] : '';
      return '<button type="button" class="rec-jump' + (delta >= 20 ? ' hot' : '') + '" data-rec="' + j.idx + '">' +
        '<span class="rec-jump-info"><b class="rec-job">' + esc(j.name) + '</b><span class="rec-meta">' + esc(j.fieldName) + ' · ' + esc(j.elem) + ' 기운 · 사례 ' + fmt(j.count) + '건' + (topCat ? ' · ' + esc(topCat) : '') + '</span></span>' +
        '<span class="rec-jump-right"><span class="rec-delta' + (delta > 0 ? ' up' : '') + '">' + esc(deltaTxt) + '</span><span class="rec-to">이 직업 ' + rc.score + '점</span></span></button>';
    }).join('');

    var items = checkItems();
    var scripts = scriptList();
    var s = R.saju, e = s.elements;
    var mx = Math.max(e['목'], e['화'], e['토'], e['금'], e['수']);
    var barsHtml = s.bars.map(function (b) {
      var w = mx ? Math.round(b.count / mx * 100) : 0;
      return '<div class="elem-row ' + ELEM_CLASS(b.elem) + '"><span class="elem-label">' + b.elem + '<small>' + b.hanja + '</small></span>' +
        '<div class="elem-track"><div class="elem-fill" style="width:' + Math.max(w, b.count ? 6 : 0) + '%"></div></div>' +
        '<span class="elem-count">' + b.count + '개</span></div>';
    }).join('');
    var solarStr = s.solar.y + '-' + (s.solar.m < 10 ? '0' : '') + s.solar.m + '-' + (s.solar.d < 10 ? '0' : '') + s.solar.d + ' (' + s.solar.weekday + ')';
    var termLine = '만세력: ' + solarStr + ' · 시각 모름(6글자) · 월주 경계 ' + s.terms.prev.name + ' ' + s.terms.prev.short + ' 이후 ~ ' + s.terms.next.name + ' ' + s.terms.next.short + ' 전 · ' + s.dayMaster.gan + s.dayMaster.element + ' 일간(' + s.dayMaster.yinYang + ') · KASI 24절기 기준';
    var tags = aboutMeTags(R);

    var html =
      '<section class="sh-sec">' +
        '<h4 class="sh-h">이 사주엔 이게 더 맞아요</h4>' +
        '<div class="rec-list">' + recsHtml + '</div>' +
        '<p class="tiny" style="margin-top:7px">추천은 실제 알바·입문직 ' + ALBA_POOL_EFFECTIVE.length + '곳 중에서만 골랐어요(사업주·전문직·공무원·군인·대학원생·청년 주거/부채 항목 제외). 재미·참고용입니다.</p>' +
      '</section>' +

      '<section class="sh-sec">' +
        '<h4 class="sh-h">실제 사례 ' + fmt(caseFlat.length) + '건 검색</h4>' +
        '<div class="case-q-wrap"><input type="search" id="case-q" placeholder="직업·사례·교훈 검색 (예: 주휴, 수습, 산재)" value="' + esc(state.cases.q) + '" aria-label="대표 사례 검색"><button type="button" class="ghost-btn small" id="case-reset">초기화</button></div>' +
        '<div class="case-tools"><span class="case-count" id="case-count"></span><button type="button" class="case-scope-btn" id="case-scope"></button></div>' +
        '<div class="case-list" id="case-list"></div>' +
        '<button type="button" class="case-more" id="case-more" hidden>더 보기</button>' +
      '</section>' +

      '<details class="sh-details ck-details" id="ck-details">' +
        '<summary><span>✅ 첫 출근 체크리스트 <span class="sh-summary-note">' + items.length + '항목</span></span></summary>' +
        '<div class="sh-dbody">' +
          '<div class="when-tabs" id="when-tabs"></div>' +
          '<div class="check-progress"><span id="prog-text"></span><span class="track"><i id="prog-bar"></i></span></div>' +
          '<div class="checks" id="checks"></div>' +
          '<div class="donemsg" id="donemsg">전부 확인했어요. 이제 첫 출근, 당당하게 가도 돼요. 근무 기록만 매일 남겨두세요.</div>' +
          '<div class="check-actions"><button type="button" id="copy-check">체크리스트 복사</button><button type="button" id="reset-check">체크 초기화</button></div>' +
        '</div>' +
      '</details>' +

      '<details class="sh-details sc-details" id="sc-details">' +
        '<summary><span>💬 사장님께 보내는 문자 문장 <span class="sh-summary-note">' + scripts.length + '개</span></span></summary>' +
        '<div class="sh-dbody" id="scripts">' +
          scripts.map(function (sc, i) {
            return '<div class="script-item"><p class="script-why">' + esc(sc.why) + '</p><blockquote class="script-quote">' + esc(sc.text) + '</blockquote><button type="button" class="script-copy" data-script="' + i + '">문장 복사</button></div>';
          }).join('') +
        '</div>' +
      '</details>' +

      '<details class="sh-details saju-details" id="saju-details">' +
        '<summary><span>🔮 만세력 4기둥 · 오행 자세히 보기</span></summary>' +
        '<div class="sh-dbody">' +
          '<div class="hashrow">' + tags.map(function (t) { return '<span class="hashtag">' + esc(t) + '</span>'; }).join('') + '</div>' +
          '<div class="pillars" style="margin-top:10px">' + pillarBox('년주', s.pillars.year) + pillarBox('월주', s.pillars.month) + pillarBox('일주', s.pillars.day) + pillarBox('시주', s.pillars.hour) + '</div>' +
          '<div class="elem-bars">' + barsHtml + '</div>' +
          '<p class="elem-summary">가장 강한 기운 <b>' + esc(s.strongest) + '</b> · 보완이 필요한 기운 <b>' + esc(s.weakest) + '</b> · 시각 미상으로 6글자 기준</p>' +
          '<p class="term-line">' + esc(termLine) + '</p>' +
          '<p class="tiny" style="margin-top:7px">만세력은 재미·참고용이에요. 실제 상담·적성 검사가 아닙니다. 오행 궁합 풀이: ' + esc(R.oneline) + '</p>' +
        '</div>' +
      '</details>';
    $('#sheet-body').innerHTML = html;
    renderCasesList();
    renderChecklist();
  }
  function filteredCases() {
    var R = state.result; if (!R) return [];
    var q = state.cases.q.trim().toLowerCase();
    var jobOnly = state.cases.scope === 'job' && !q;
    var out = [];
    for (var i = 0; i < caseFlat.length; i++) {
      var x = caseFlat[i];
      if (jobOnly && x.jobIdx !== R.jm.idx) continue;
      if (q && caseBlob[i].indexOf(q) < 0) continue;
      out.push(i);
    }
    return out;
  }
  function caseCardHtml(i) {
    var x = caseFlat[i];
    return '<article class="case-card">' +
      '<div class="case-top"><button type="button" class="case-job" data-case-job="' + x.jobIdx + '">' + esc(x.jobName) + '</button>' +
      '<span class="case-tag cat">' + esc(CATS[x.catIdx][0]) + '</span><span class="case-tag">' + esc(FIELDS[x.fieldIdx][0]) + '</span></div>' +
      '<p class="case-sum">' + esc(x.summary) + '</p>' +
      '<p class="case-lesson">→ ' + esc(x.lesson) + '</p>' +
      '<div class="case-meta"><span>출처 · ' + esc(x.domain) + '</span><a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer">출처 원문 보기 ↗</a></div>' +
      '</article>';
  }
  function renderCasesList() {
    var R = state.result; if (!R || !$('#case-list')) return;
    var res = filteredCases();
    var q = state.cases.q.trim();
    var scopeJob = state.cases.scope === 'job' && !q;
    var show = Math.min(state.cases.limit, res.length);
    $('#case-list').innerHTML = res.length
      ? res.slice(0, show).map(caseCardHtml).join('')
      : '<div class="case-empty">조건에 맞는 사례가 없어요. 검색어를 바꿔 보세요.</div>';
    var cnt = $('#case-count');
    if (q) cnt.textContent = '검색 ' + fmt(res.length) + '건 · 전체 ' + fmt(caseFlat.length) + '건';
    else if (scopeJob) cnt.textContent = R.jm.name + ' 대표 사례 ' + fmt(res.length) + '건';
    else cnt.textContent = '전체 대표 사례 ' + fmt(res.length) + '건';
    var scopeBtn = $('#case-scope');
    if (scopeBtn) scopeBtn.textContent = (q || !scopeJob) ? (R.jm.name + '만 보기') : ('전체 ' + fmt(caseFlat.length) + '건 보기');
    var more = $('#case-more');
    if (more) {
      if (res.length > show) { more.hidden = false; more.textContent = '더 보기 (' + fmt(show) + ' / ' + fmt(res.length) + ')'; }
      else more.hidden = true;
    }
  }
  function renderChecklist() {
    if (!state.result || !$('#when-tabs')) return;
    var items = checkItems();
    $('#when-tabs').innerHTML = M.WHEN.map(function (w) {
      var list = items.filter(function (x) { return x.when === w[0]; });
      var done = list.filter(function (x) { return state.checked[x.id]; }).length;
      return '<button type="button" class="when-tab' + (state.when === w[0] ? ' on' : '') + '" data-when="' + w[0] + '" role="tab" aria-selected="' + (state.when === w[0]) + '">' + esc(w[1]) + '<small>' + done + '/' + list.length + '</small></button>';
    }).join('');
    var list = items.filter(function (x) { return x.when === state.when; });
    list.sort(function (a, b) { return (a.base ? 1 : 0) - (b.base ? 1 : 0); });
    $('#checks').innerHTML = list.map(function (x) {
      var done = !!state.checked[x.id];
      return '<button type="button" class="check-item' + (done ? ' done' : '') + '" data-check="' + esc(x.id) + '" aria-pressed="' + done + '">' +
        '<span class="box">✓</span><span><span class="ct">' + esc(x.title) + '<span class="citag' + (x.base ? ' base' : '') + '">' + esc(x.badge) + '</span></span>' +
        '<span class="cd">' + esc(x.desc) + '</span></span></button>';
    }).join('');
    var total = items.length, doneN = items.filter(function (x) { return state.checked[x.id]; }).length;
    $('#prog-text').textContent = doneN + ' / ' + total + ' 확인';
    $('#prog-bar').style.width = (total ? Math.round(doneN / total * 100) : 0) + '%';
    $('#donemsg').classList.toggle('show', doneN === total && total > 0);
  }
  function copyChecklist() {
    var items = checkItems(), jm = state.result.jm;
    var lines = ['[' + jm.name + ' 첫 출근 체크]'];
    M.WHEN.forEach(function (w) {
      lines.push('', '■ ' + w[1]);
      items.filter(function (x) { return x.when === w[0]; }).forEach(function (x) {
        lines.push((state.checked[x.id] ? '☑ ' : '☐ ') + x.title);
      });
    });
    lines.push('', '근무 기록: 날짜 / 시작 / 종료 / 휴게 / 받은 돈');
    copyText(lines.join('\n'), '체크리스트를 복사했어요. 메모에 붙여넣으세요');
  }

  // ────────────────────────────── Share card (Canvas 1080×1350) ──────────────────────────────
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function wrapLines(ctx, text, maxWidth, maxLines) {
    var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    var lines = [], cur = '', i, ch;
    for (i = 0; i < s.length; i++) {
      ch = s[i];
      if (ch === ' ') {
        if (!cur) continue;
        if (i + 1 < s.length && ctx.measureText(cur + ' ' + s[i + 1]).width > maxWidth) {
          lines.push(cur); cur = '';
          if (lines.length >= maxLines) break;
          continue;
        }
        cur += ' ';
        continue;
      }
      var test = cur + ch;
      if (cur && ctx.measureText(test).width > maxWidth) {
        lines.push(cur); cur = ch;
        if (lines.length >= maxLines) { cur = ''; break; }
      } else { cur = test; }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    for (i = 0; i < lines.length; i++) lines[i] = lines[i].replace(/^\s+/, '').replace(/\s+$/, '');
    var truncated = lines.join('').replace(/\s/g, '').length < s.replace(/\s/g, '').length;
    if (truncated && lines.length) {
      var last = lines[lines.length - 1];
      while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
      lines[lines.length - 1] = last.replace(/\s+$/, '') + '…';
    }
    return lines;
  }
  function hexToRgba(hex, a) {
    var h = String(hex || '#000000').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function drawShareCard() {
    var R = state.result; if (!R) return;
    var cv = $('#share-canvas'); if (!cv) return;
    var ctx = cv.getContext('2d');
    var W = 1080, H = 1350, PAD = 64;
    var jm = R.jm, saju = R.saju, t0 = R.trap;
    var band = bandFor(R.score), bm = bandMetaOf(R.score);
    var tone = state.tone, tm = toneMeta(tone), voice = voiceFor(tone);
    var expr = mascotExprFor(R.score);
    var punch = punchText(R);
    var verdict = voice.verdict(R, expr);
    var n = calcNumbers();
    var INK = '#111318', SUB = '#4B5160', MUTED = '#7B8291', LINE = '#E6E8EC';
    var SANS = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans CJK KR", "Noto Sans KR", sans-serif';
    var ACC = bm.accent;

    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.lineCap = 'butt';

    ctx.fillStyle = '#F6F7F9'; ctx.fillRect(0, 0, W, H);
    var glow = ctx.createRadialGradient(960, 120, 20, 960, 120, 520);
    glow.addColorStop(0, hexToRgba(ACC, 0.16)); glow.addColorStop(1, hexToRgba(ACC, 0));
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, 620);

    ctx.fillStyle = '#FFFFFF'; roundRect(ctx, 36, 36, W - 72, H - 72, 44); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 2; roundRect(ctx, 36, 36, W - 72, H - 72, 44); ctx.stroke();
    ctx.save(); roundRect(ctx, 36, 36, W - 72, H - 72, 44); ctx.clip();
    ctx.fillStyle = ACC; ctx.fillRect(36, 36, W - 72, 16);
    ctx.restore();

    ctx.fillStyle = INK; ctx.font = '800 26px ' + SANS;
    ctx.fillText('알바 생존 키트', PAD, 80);
    ctx.fillStyle = SUB; ctx.font = '600 19px ' + SANS;
    ctx.fillText('만세력 × 첫 출근 체크 · v0.6', PAD, 114);
    var toneTxt = '말투 · ' + tm.full;
    ctx.font = '800 21px ' + SANS;
    var toneW = ctx.measureText(toneTxt).width + 34;
    var toneBox = { x: W - PAD - toneW, y: 80, w: toneW, h: 42 };
    if (tone === 'sharp') {
      ctx.fillStyle = INK; roundRect(ctx, toneBox.x, toneBox.y, toneW, 42, 21); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
    } else {
      ctx.fillStyle = bm.soft; roundRect(ctx, toneBox.x, toneBox.y, toneW, 42, 21); ctx.fill();
      ctx.strokeStyle = bm.line; ctx.lineWidth = 1.5; roundRect(ctx, toneBox.x, toneBox.y, toneW, 42, 21); ctx.stroke();
      ctx.fillStyle = bm.ink;
    }
    ctx.textBaseline = 'middle'; ctx.fillText(toneTxt, toneBox.x + 17, toneBox.y + 22); ctx.textBaseline = 'top';

    var NM = jm.name.length;
    var nameSize = NM <= 6 ? 62 : (NM <= 9 ? 52 : (NM <= 12 ? 44 : 38));
    ctx.fillStyle = INK; ctx.font = '800 ' + nameSize + 'px ' + SANS;
    var nameTxt = wrapLines(ctx, jm.name, W - PAD * 2 - 190, 1)[0] || jm.name;
    ctx.fillText(nameTxt, PAD, 152);
    var nameW = ctx.measureText(nameTxt).width;
    var cntTxt = '실제 ' + fmt(jm.count) + '건';
    ctx.font = '800 21px ' + SANS;
    var cntW = ctx.measureText(cntTxt).width + 28;
    var cntX = Math.min(PAD + nameW + 16, W - PAD - cntW);
    if (cntX < PAD + nameW + 12) cntX = W - PAD - cntW;
    ctx.fillStyle = '#F1F3F6'; roundRect(ctx, cntX, 166, cntW, 38, 19); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; roundRect(ctx, cntX, 166, cntW, 38, 19); ctx.stroke();
    ctx.fillStyle = SUB; ctx.textBaseline = 'middle'; ctx.fillText(cntTxt, cntX + 14, 186); ctx.textBaseline = 'top';

    var mSize = 240, mCx = PAD + 120, mCy = 338;
    drawMascotCanvas(ctx, expr, mCx, mCy, mSize, bm.soft);
    var numTxt = String(R.score), unitTxt = '점';
    ctx.fillStyle = MUTED; ctx.font = '700 22px ' + SANS; ctx.textAlign = 'right';
    ctx.fillText('궁합 점수', W - PAD, 232); ctx.textAlign = 'left';
    ctx.font = '900 168px ' + SANS;
    var numW = ctx.measureText(numTxt).width;
    ctx.font = '800 52px ' + SANS;
    var unitW = ctx.measureText(unitTxt).width;
    var scoreTotal = numW + 6 + unitW;
    var scoreX = W - PAD - scoreTotal;
    ctx.fillStyle = ACC; ctx.font = '900 168px ' + SANS;
    ctx.fillText(numTxt, scoreX, 258);
    ctx.font = '800 52px ' + SANS;
    ctx.fillText(unitTxt, scoreX + numW + 6, 372);
    ctx.font = '800 30px ' + SANS;
    var grTxt = bm.grade, grW = ctx.measureText(grTxt).width + 40;
    var grX = W - PAD - grW, grY = 448;
    ctx.fillStyle = ACC; roundRect(ctx, grX, grY, grW, 50, 25); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(grTxt, grX + grW / 2, grY + 26);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';

    // Punchline (tone framing)
    var pf = 46;
    ctx.font = '800 ' + pf + 'px ' + SANS;
    while (pf > 28 && ctx.measureText(punch).width > W - PAD * 2) { pf -= 2; ctx.font = '800 ' + pf + 'px ' + SANS; }
    var pLines = wrapLines(ctx, punch, W - PAD * 2, 1);
    ctx.fillStyle = INK; ctx.font = '800 ' + pf + 'px ' + SANS;
    ctx.fillText(pLines[0] || punch, PAD, 516);

    // Verdict (voice)
    var vf = 27;
    ctx.font = '800 ' + vf + 'px ' + SANS;
    while (vf > 20 && ctx.measureText(verdict).width > W - PAD * 2) { vf -= 1; ctx.font = '800 ' + vf + 'px ' + SANS; }
    ctx.fillStyle = bm.ink; ctx.fillText(verdict, PAD, 580);

    // Money line
    var moneyTxt = '2026 최저시급 ' + fmt(MIN_WAGE_2026) + '원 · 주 ' + n.weekH + '시간 세전 약 ' + fmt(n.month) + '원';
    var mf = 23;
    ctx.font = '700 ' + mf + 'px ' + SANS;
    while (mf > 16 && ctx.measureText(moneyTxt).width > W - PAD * 2) { mf -= 1; ctx.font = '700 ' + mf + 'px ' + SANS; }
    ctx.fillStyle = SUB; ctx.fillText(moneyTxt, PAD, 624);

    ctx.strokeStyle = LINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(PAD, 666); ctx.lineTo(W - PAD, 666); ctx.stroke();

    var y = 686;
    ctx.fillStyle = ACC; roundRect(ctx, PAD, y + 7, 10, 26, 4); ctx.fill();
    ctx.fillStyle = INK; ctx.font = '800 28px ' + SANS;
    ctx.fillText('이 일의 진짜 지뢰 1개', PAD + 22, y);
    var catTxt = t0.catLabel;
    ctx.font = '700 21px ' + SANS;
    var cw = ctx.measureText(catTxt).width + 30;
    ctx.fillStyle = '#F1F3F6'; roundRect(ctx, W - PAD - cw, y - 2, cw, 40, 20); ctx.fill();
    ctx.fillStyle = SUB; ctx.textBaseline = 'middle'; ctx.fillText(catTxt, W - PAD - cw + 15, y + 18); ctx.textBaseline = 'top';

    y += 54;
    ctx.fillStyle = INK; ctx.font = '700 31px ' + SANS;
    var sumLines = wrapLines(ctx, t0.summary, W - PAD * 2, 3);
    sumLines.forEach(function (ln) { ctx.fillText(ln, PAD, y); y += 43; });

    y += 16;
    var lesLines = wrapLines(ctx, t0.lesson, W - PAD * 2 - 56, 2);
    var boxH = lesLines.length * 38 + 30;
    ctx.fillStyle = bm.soft; roundRect(ctx, PAD, y, W - PAD * 2, boxH, 18); ctx.fill();
    ctx.fillStyle = ACC; roundRect(ctx, PAD, y + 10, 7, boxH - 20, 4); ctx.fill();
    var ly2 = y + 15;
    ctx.fillStyle = '#2A2E38'; ctx.font = '600 27px ' + SANS;
    lesLines.forEach(function (ln) { ctx.fillText(ln, PAD + 30, ly2); ly2 += 38; });
    y += boxH + 12;
    ctx.fillStyle = bm.ink; ctx.font = '800 22px ' + SANS;
    ctx.fillText('출처 · ' + t0.domain + '  (원문 링크는 앱에서)', PAD, y);
    var srcY = y;

    var p = saju.pillars;
    var col = { '목': '#2F8A5B', '화': '#D93D26', '토': '#B7791F', '금': '#6B7280', '수': '#2F6DB5' };
    var pil = [['년주', p.year], ['월주', p.month], ['일주', p.day], ['시주', p.hour]];
    var pw = (W - PAD * 2 - 14 * 3) / 4, py0 = 1104, ph = 84;
    pil.forEach(function (it, idx) {
      var x = PAD + idx * (pw + 14);
      ctx.fillStyle = '#F6F7F9'; roundRect(ctx, x, py0, pw, ph, 16); ctx.fill();
      ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; roundRect(ctx, x, py0, pw, ph, 16); ctx.stroke();
      var el = it[1] ? it[1].ganElem : '토';
      ctx.fillStyle = col[el] || '#B7791F'; roundRect(ctx, x + 16, py0 + 12, 24, 6, 3); ctx.fill();
      ctx.fillStyle = MUTED; ctx.font = '700 15px ' + SANS; ctx.fillText(it[0], x + 16, py0 + 22);
      if (it[1]) {
        ctx.fillStyle = INK; ctx.font = '800 30px ' + SANS; ctx.fillText(it[1].gan + it[1].zhi, x + 16, py0 + 40);
        ctx.fillStyle = MUTED; ctx.font = '600 14px ' + SANS; ctx.textAlign = 'right';
        ctx.fillText(it[1].hanja, x + pw - 12, py0 + 52); ctx.textAlign = 'left';
      } else {
        ctx.fillStyle = MUTED; ctx.font = '700 19px ' + SANS; ctx.fillText('시 모름', x + 16, py0 + 39);
        ctx.fillStyle = MUTED; ctx.font = '600 11px ' + SANS; ctx.fillText('6글자 기준', x + 16, py0 + 64);
      }
    });
    ctx.fillStyle = SUB; ctx.font = '600 20px ' + SANS;
    ctx.fillText('가장 강한 기운 ' + saju.strongest + '  ·  보완이 필요한 기운 ' + saju.weakest + (saju.timeUnknown ? '  ·  시각 미상(6글자)' : '  ·  8글자 기준'), PAD, 1206);
    ctx.fillStyle = MUTED; ctx.font = '500 16px ' + SANS;
    ctx.fillText('재미·참고용 만세력 (KASI 24절기 기준) · 공개 사례 ' + fmt(M.total) + '건 · 표준 직업 ' + jobs5.length + '개 · 출처 URL ' + fmt(Object.keys(SRCSET).length) + '개', PAD, 1246);
    ctx.fillText('현금흐름 교훈은 교육용 해석 · 출처 링크는 앱에서 확인  ·  alba_saju_v06 · 말투 ' + tm.full + ' · 등급 ' + bm.grade, PAD, 1272);

    state.shareLayout = {
      version: 'v0.6', tone: tone, toneLabel: tm.full, band: band, accent: ACC, grade: bm.grade,
      mascotExpr: expr, mascotReady: !!(mascotImgs[expr] && mascotImgs[expr].complete && mascotImgs[expr].naturalWidth),
      scoreText: numTxt + unitTxt, scoreFont: 168,
      punchline: punch, punchFont: pf, punchLines: pLines,
      verdict: verdict, verdictFont: vf,
      moneyLine: moneyTxt, moneyFont: mf,
      trapSummaryLines: sumLines, trapLessonLines: lesLines,
      trapSourceY: srcY, trapBottom: srcY + 28, pillarsTop: py0,
      contentFits: (srcY + 28) <= py0,
      wrapLeadingSpace: [pLines[0] || ''].concat(sumLines, lesLines).some(function (l) { return l !== l.replace(/^\s+/, ''); }),
      cardRect: { x: 36, y: 36, w: W - 72, h: H - 72 },
      toneBox: toneBox, canvas: { w: W, h: H }
    };
  }
  function shareSummaryText() {
    var R = state.result, t0 = R.trap, tm = toneMeta(state.tone), n = calcNumbers(), voice = voiceFor(state.tone), expr = mascotExprFor(R.score);
    return '🔮 알바 생존 키트 — 만세력 × 첫 출근 체크 (v0.6 · ' + tm.full + ')\n' +
      '· 직업: ' + R.jm.name + ' (' + R.jm.fieldName + ' · ' + R.jm.elem + ' 기운 · 실제 공개 사례 ' + fmt(R.jm.count) + '건)\n' +
      '· 궁합 점수: ' + R.score + '/100 — ' + R.grade + ' [' + R.fitLabel + ' · 재미·참고용]\n' +
      '· 한 줄 판정: ' + punchText(R) + ' — ' + voice.verdict(R, expr) + '\n' +
      '· 이 일의 진짜 지뢰 1개 [' + t0.catLabel + ']: ' + t0.summary + '\n' +
      '  → ' + t0.lesson + '\n' +
      '  출처: ' + t0.url + ' (' + t0.domain + ')\n' +
      '· 2026 최저시급 10,320원 기준 · 주 ' + n.weekH + '시간 세전 약 ' + fmt(n.month) + '원 (주휴수당 ' + fmt(n.holidayPay) + '원)\n' +
      '· 공개 사례 14,870건 · 표준 직업 117개 · 출처 URL 1,864개' +
      '\n· 링크: ' + SHARE_URL;
  }
  function openShare() {
    if (!state.result) return;
    $('#share-root').hidden = false;
    $('#share-toast').textContent = '';
    drawShareCard();
  }
  function closeShare() { $('#share-root').hidden = true; }
  function downloadShareCard() {
    var cv = $('#share-canvas');
    var name = 'alba_gungap_v06_' + (state.result ? state.result.jm.name.replace(/[^\w가-힣]+/g, '_') : 'card') + '.png';
    try {
      var url = cv.toDataURL('image/png');
      var a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      $('#share-toast').textContent = '이미지를 저장했어요: ' + name;
    } catch (e) {
      $('#share-toast').textContent = '이미지 저장에 실패했어요: ' + (e && e.message || e);
    }
  }
  function copyShareText() {
    var text = shareSummaryText();
    function done() { $('#share-toast').textContent = '요약을 클립보드에 복사했어요.'; }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { $('#share-toast').textContent = '복사에 실패했어요.'; }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }

  // ────────────────────────────── 친구한테 보내기 · 링크 복사 · 한 탭 반응 (v0.6.1) ──────────────────────────────
  // 서버 없음: 공유는 OS 공유 시트(navigator.share) → 없으면 클립보드 복사 + 토스트.
  // 반응은 이 기기 localStorage 에만 저장 (전송·집계 없음).
  var SHARE_URL = 'https://0909lsy-rgb.github.io/alba/';
  var SHARE_TITLE = '알바 생존 키트 v0.6 · 내 알바, 괜찮을까?';
  var SHARE_TEXT = '생년월일 + 알바만 고르면 15초 컷! 만세력 궁합 점수로 내 알바의 진짜 지뢰 1개·최저시급 월급·근로계약서를 한 번에 확인해요.';
  var FB_KEY = 'alba_v06_feedback';

  function copyLinkOnly() {
    copyText(SHARE_URL, '링크를 복사했어요 · 카톡·스레드에 붙여넣기');
  }
  function shareToFriend() {
    if (navigator.share) {
      try {
        var pr = navigator.share({ title: SHARE_TITLE, text: SHARE_TEXT, url: SHARE_URL });
        if (pr && pr.then) {
          pr.then(function () {
            toast('공유했어요! 고마워요');
          }, function (err) {
            if (err && err.name === 'AbortError') return;
            copyText(SHARE_TEXT + '\n' + SHARE_URL, '공유 시트를 못 열어 링크를 복사했어요 · 붙여넣기만 하면 돼요');
          });
          return;
        }
      } catch (e) { /* 아래 클립보드 복사로 */ }
    }
    copyText(SHARE_TEXT + '\n' + SHARE_URL, '링크를 복사했어요 · 카톡·스레드에 붙여넣기');
  }
  function readFeedback() {
    try { return localStorage.getItem(FB_KEY) || null; } catch (e) { return null; }
  }
  function paintFeedback(v) {
    state.feedback = (v === 'good' || v === 'meh') ? v : null;
    $$('#s5-feedback .fb-btn').forEach(function (b) {
      var on = b.dataset.feedback === state.feedback;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function setFeedback(v) {
    if (v !== 'good' && v !== 'meh') return;
    if (state.feedback === v) {
      toast((v === 'good' ? '👍' : '👎') + ' 이미 저장됐어요 · 이 기기에만 저장돼요');
      return;
    }
    paintFeedback(v);
    try { localStorage.setItem(FB_KEY, v); } catch (e) { /* 저장 못 해도 반응은 보여줌 */ }
    toast(v === 'good' ? '👍 고마워요! 반응은 이 기기에만 저장돼요 (서버 없음)'
                       : '👎 솔직해서 고마워요! 반응은 이 기기에만 저장돼요 (서버 없음)');
  }

  // ────────────────────────────── 말투 전환 ──────────────────────────────
  function setTone(id) {
    var next = id === 'sharp' ? 'sharp' : 'warm';
    if (state.tone === next) return;
    state.tone = next;
    var tm = toneMeta(next);
    $('#stage').dataset.tone = next;
    $('#tone-chip').dataset.tone = next;
    $$('#tone-chip .tone-opt').forEach(function (o) { o.classList.toggle('on', o.dataset.toneOpt === next); });
    $('#tone-chip').setAttribute('aria-label', '말투 바꾸기 — 현재 ' + tm.full);
    $('#tone-chip').setAttribute('aria-pressed', next === 'sharp' ? 'true' : 'false');
    if (state.result) {
      renderHookTone();
      var sh = $('#share-root');
      if (sh && !sh.hidden) drawShareCard();
    }
    toast(tm.emoji + ' ' + tm.full + ' 말투로 바꿨어요 · 점수·사례·숫자는 그대로');
  }

  // ────────────────────────────── Sheet 이벤트 ──────────────────────────────
  var caseTimer = null;
  function onSheetClick(e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    // job picker
    var jobBtn = t.closest('#job-list button[data-job-idx]');
    if (jobBtn) { selectJob(+jobBtn.dataset.jobIdx, true); closeSheet(); clearIntroErr(); return; }
    // calc
    var cm = t.closest('[data-cmode]');
    if (cm) {
      state.calc.mode = cm.dataset.cmode === 'boss' ? 'boss' : 'worker';
      $$('#c-mode button').forEach(function (b) { b.classList.toggle('active', b === cm); });
      var il = $('#c-ins-label'); if (il) il.hidden = state.calc.mode !== 'boss';
      renderCalcOutput();
      return;
    }
    if (t.closest('#c-min')) {
      state.calc.wage = MIN_WAGE_2026; syncCalcInputs(); renderMoney();
      toast('2026 최저시급 ' + fmt(MIN_WAGE_2026) + '원으로 맞췄어요');
      return;
    }
    if (t.closest('#c-15')) {
      state.calc.hours = 5; state.calc.days = 3; syncCalcInputs(); renderMoney();
      toast('주 15시간(하루 5시간 × 주 3일)으로 맞췄어요');
      return;
    }
    if (t.closest('#c-apply')) { closeSheet(); return; }
    // contract
    var fb = t.closest('[data-form]');
    if (fb) { state.form = fb.dataset.form; renderContractSheet(); return; }
    var cl = t.closest('[data-clause]');
    if (cl) {
      var lists = clauseLists(); ensureClauseSel(lists);
      state.clauseSel[cl.dataset.clause] = !state.clauseSel[cl.dataset.clause];
      renderContractSheet(); return;
    }
    var cs = t.closest('[data-cstep]');
    if (cs) { state.cStep = +cs.dataset.cstep; renderContractSheet(); return; }
    if (t.closest('#cprev')) { state.cStep = Math.max(1, state.cStep - 1); renderContractSheet(); return; }
    if (t.closest('#cnext')) { state.cStep = Math.min(4, state.cStep + 1); renderContractSheet(); return; }
    if (t.closest('#copycontract')) { copyText(contractText(), '계약서 문안을 복사했어요'); return; }
    if (t.closest('#contracttxt')) {
      downloadBlob(new Blob([contractText()], { type: 'text/plain;charset=utf-8' }), contractFileBase() + '.txt');
      toast('텍스트 파일을 내려받았어요'); return;
    }
    // cases sheet
    var recBtn = t.closest('.rec-jump[data-rec]');
    if (recBtn) {
      var idx = +recBtn.dataset.rec;
      var saju = state.result.saju;
      closeSheet();
      generateResult(saju, jobs5[idx]);
      goScreen(1, 'fwd');
      return;
    }
    var caseJob = t.closest('.case-job[data-case-job]');
    if (caseJob) {
      var cidx = +caseJob.dataset.caseJob;
      var csaju = state.result.saju;
      closeSheet();
      generateResult(csaju, jobs5[cidx]);
      goScreen(1, 'fwd');
      return;
    }
    if (t.closest('#case-scope')) {
      var hadQ = !!state.cases.q.trim();
      if (hadQ) { state.cases.q = ''; state.cases.scope = 'job'; }
      else if (state.cases.scope === 'job') state.cases.scope = 'all';
      else state.cases.scope = 'job';
      state.cases.limit = 10;
      var cq = $('#case-q'); if (cq) cq.value = state.cases.q;
      renderCasesList(); return;
    }
    if (t.closest('#case-reset')) {
      state.cases = { q: '', scope: 'job', limit: 10 };
      var cq2 = $('#case-q'); if (cq2) cq2.value = '';
      renderCasesList(); return;
    }
    if (t.closest('#case-more')) { state.cases.limit += 10; renderCasesList(); return; }
    var wt = t.closest('.when-tab');
    if (wt) { state.when = wt.dataset.when; renderChecklist(); return; }
    var ci = t.closest('.check-item');
    if (ci) { state.checked[ci.dataset.check] = !state.checked[ci.dataset.check]; renderChecklist(); return; }
    if (t.closest('#copy-check')) { copyChecklist(); return; }
    if (t.closest('#reset-check')) { state.checked = {}; renderChecklist(); toast('체크를 초기화했어요'); return; }
    var scp = t.closest('.script-copy');
    if (scp) {
      var sc = scriptList()[+scp.dataset.script];
      if (sc) copyText(sc.text, '문장을 복사했어요');
      return;
    }
  }
  function onSheetInput(e) {
    var t = e.target;
    if (!(t instanceof Element)) return;
    if (t.id === 'job-q') { renderJobList(t.value); return; }
    if (t.id === 'c-wage' || t.id === 'c-hours' || t.id === 'c-days' || t.id === 'c-ins') { onCalcInput(e); return; }
    if (t.id === 'case-q') {
      clearTimeout(caseTimer);
      var v = t.value;
      caseTimer = setTimeout(function () {
        state.cases.q = v; state.cases.limit = 10; renderCasesList();
      }, 120);
    }
  }

  // ────────────────────────────── 초기화 ──────────────────────────────
  function init() {
    setupData();
    if (!M) { showIntroErr('사례 데이터를 불러오지 못했어요. data/muse_data.js 파일을 확인해 주세요.'); return; }
    var pc = jobByName('PC방 알바');
    state.selectedJob = pc ? pc.idx : 0;
    renderIntro();
    preloadMascots();
    goScreen(0, null);

    // Intro
    $('#intro-chips').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-job-idx]');
      if (!b) return;
      state.selectedJob = +b.dataset.jobIdx;
      clearIntroErr();
      renderIntro();
    });
    $('#other-job-btn').addEventListener('click', function () { openSheet('job'); });
    $('#go-btn').addEventListener('click', function () { startStory(); });
    $('#birth-date').addEventListener('input', clearIntroErr);
    $('#birth-date').addEventListener('keydown', function (e) { if (e.key === 'Enter') startStory(); });

    // Tone / restart
    $('#tone-chip').addEventListener('click', function () { setTone(state.tone === 'warm' ? 'sharp' : 'warm'); });
    $('#restart-btn').addEventListener('click', function () { goScreen(0, 'back'); renderIntro(); });
    $('#restart-bottom').addEventListener('click', function () { goScreen(0, 'back'); renderIntro(); });

    // Slide navigation buttons
    $('#s2-next').addEventListener('click', function () { goScreen(3, 'fwd'); });
    $('#s3-next').addEventListener('click', function () { goScreen(4, 'fwd'); });
    $('#s4-next').addEventListener('click', function () { if (state.oxAnswered) goScreen(5, 'fwd'); });

    // Slide 3 controls
    $('#s3-pills').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-sched]');
      if (b) applySchedule(b.dataset.sched);
    });
    $('#s3-calc-open').addEventListener('click', function () { openSheet('calc'); });

    // Slide 4 controls
    $('#ox-btns').addEventListener('click', function (e) {
      var b = e.target.closest('.ox-btn[data-answer]');
      if (b) answerOX(b.dataset.answer);
    });
    $('#ox-next-quote').addEventListener('click', nextQuote);

    // Slide 5 controls
    $('#share-btn').addEventListener('click', openShare);
    $('#share-friend-btn').addEventListener('click', shareToFriend);
    $('#share-link-btn').addEventListener('click', copyLinkOnly);
    $('#s5-feedback').addEventListener('click', function (e) {
      var b = e.target.closest('.fb-btn[data-feedback]');
      if (b) setFeedback(b.dataset.feedback);
    });
    paintFeedback(readFeedback());
    $('#power-rows').addEventListener('click', function (e) {
      var b = e.target.closest('.power-row[data-drawer]');
      if (b) openSheet(b.dataset.drawer);
    });

    // Sheets
    $('#sheet-close').addEventListener('click', closeSheet);
    $('#sheet-root').addEventListener('click', function (e) { if (e.target.closest('[data-sheet-close]')) closeSheet(); });
    $('#sheet-body').addEventListener('click', onSheetClick);
    $('#sheet-body').addEventListener('input', onSheetInput);
    $('#sheet-foot').addEventListener('click', onSheetClick);

    // Share sheet
    $('#share-close').addEventListener('click', closeShare);
    $('#share-root').addEventListener('click', function (e) { if (e.target.closest('[data-share-close]')) closeShare(); });
    $('#share-download').addEventListener('click', downloadShareCard);
    $('#share-copy').addEventListener('click', copyShareText);

    // Tap-zone navigation (left 40% back · right 40% next) — interactive elements excluded
    var screens = $('#screens');
    screens.addEventListener('click', function (e) {
      if (sheetOpen()) return;
      if (Date.now() < suppressClickUntil) return;
      var t = e.target;
      if (t instanceof Element && t.closest('button, a, input, select, textarea, label, summary, details')) return;
      if (state.screen < 1 || state.screen > 4) return;
      var rect = screens.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width;
      if (x < 0.4) tryPrev();
      else if (x > 0.6) tryNext();
    });

    // Swipe (pointer) left = next · right = prev
    var sw = null;
    screens.addEventListener('pointerdown', function (e) {
      if (sheetOpen()) return;
      if (e.button != null && e.button !== 0) return;
      var t = e.target;
      if (t instanceof Element && t.closest('button, a, input, select, textarea, label, summary, details')) return;
      sw = { x: e.clientX, y: e.clientY, t: Date.now() };
    });
    screens.addEventListener('pointerup', function (e) {
      if (!sw) return;
      var dx = e.clientX - sw.x, dy = e.clientY - sw.y, dt = Date.now() - sw.t;
      sw = null;
      if (dt > 800 || Math.abs(dx) < 44 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      suppressClickUntil = Date.now() + 280;
      if (dx < 0) tryNext(); else tryPrev();
    });
    screens.addEventListener('pointercancel', function () { sw = null; });

    // Keyboard
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!$('#share-root').hidden) { closeShare(); return; }
        if (!$('#sheet-root').hidden) { closeSheet(); return; }
      }
      if (sheetOpen()) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
      if (e.key === 'ArrowRight') { tryNext(); }
      else if (e.key === 'ArrowLeft') { tryPrev(); }
    });
  }

  // 디버그 / QA 검증용
  window.ALBA_APP = {
    state: state,
    data: function () { return M; },
    jobs: function () { return jobs5; },
    cats: function () { return CATS; },
    fields: function () { return FIELDS; },
    srcs: function () { return SRCS; },
    cases: function () { return caseFlat; },
    albaPool: function () { return ALBA_POOL_EFFECTIVE.slice(); },
    isAlbaPool: isAlbaPool,
    nonAlbaRe: NON_ALBA_RE,
    badQuotes: function () { return BAD_QUOTES; },
    tone: function () { return state.tone; },
    setTone: setTone,
    bandFor: bandFor,
    bandMetaOf: bandMetaOf,
    mascotExprFor: mascotExprFor,
    trapOf: trapOf,
    compat: compat,
    recsFor: function (idx) {
      if (!state.result) return null;
      return buildRecs(state.result.saju, jobs5[idx]).map(function (x) { return { idx: x.jm.idx, name: x.jm.name, score: x.score, delta: x.delta }; });
    },
    calcNumbers: calcNumbers,
    contractText: contractText,
    checkItems: checkItems,
    shareSummaryText: shareSummaryText,
    shareUrl: SHARE_URL,
    shareText: SHARE_TEXT,
    shareToFriend: shareToFriend,
    copyLinkOnly: copyLinkOnly,
    feedback: function () { return state.feedback; },
    setFeedback: setFeedback,
    drawShareCard: drawShareCard,
    getShareLayout: function () { return state.shareLayout; },
    findJob: function (name) { var j = jobByName(name); return j ? j.idx : -1; },
    selectJob: selectJob,
    startStory: startStory,
    goScreen: goScreen
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
