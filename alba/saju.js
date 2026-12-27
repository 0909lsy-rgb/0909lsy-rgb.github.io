/*!
 * saju.js — 만세력(四柱) 계산 엔진 (클라이언트 전용, 서버 불필요)
 * 「내일 출근 전, 알바·직업 궁합」 v0.1
 *
 * 기준
 *  - 24절기(12절) 입기 시각: 한국천문연구원(KASI) '24기 입기 시각(1920-2100), 2026-12-17 판' (KST, 분 단위)
 *    → 월주·년주는 입기 '시각'을 경계로 바뀜 (입춘~소한). 표준시(KST) 기준, 진태양시 보정 없음.
 *  - 음양력 변환: korean_lunar_calendar(KASI 음양력) 테이블 1900~2050 (전 일자 대조 검증 완료)
 *  - 일주: 율리우스일(JDN) 기반 60간지 순환. 자시(23:00)부터 다음 날 일주 적용(조자시설).
 *  - 시주: 시지(2시간 단위, 23:00~00:59=자시) + 시두법(일간에 따른 자시 천간)
 *  - 지원 범위: 양력 1921-01-01 ~ 2100-12-31 / 음력 1900-01-01 ~ 2050-11-18
 *  - 재미·참고용 도구입니다. 실제 사주 상담·역술 판단을 대신하지 않습니다.
 */
(function (global) {
  'use strict';

  var T = global.SAJU_TABLES;
  if (!T) {
    throw new Error('saju_tables.js를 먼저 불러와야 합니다.');
  }

  var STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var STEM_HANJA = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var BRANCH_HANJA = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var ELEMENTS = ['목', '화', '토', '금', '수'];
  var ELEM_HANJA = ['木', '火', '土', '金', '水'];
  // 천간 오행: 갑을=목, 병정=화, 무기=토, 경신=금, 임계=수
  var STEM_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  // 지지 오행: 자=수, 축=토, 인=목, 묘=목, 진=토, 사=화, 오=화, 미=토, 신=금, 유=금, 술=토, 해=수
  var BRANCH_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var STEM_YINYANG = ['양', '음', '양', '음', '양', '음', '양', '음', '양', '음'];
  var WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];

  // 연도별 12절 슬롯(파일 순서): 소한, 입춘, 경칩, 청명, 입하, 망종, 소서, 입추, 백로, 한로, 입동, 대설
  var TERM_SLOTS = [
    { name: '소한', order: 11 }, // 축월
    { name: '입춘', order: 0 },  // 인월
    { name: '경칩', order: 1 },  // 묘월
    { name: '청명', order: 2 },  // 진월
    { name: '입하', order: 3 },  // 사월
    { name: '망종', order: 4 },  // 오월
    { name: '소서', order: 5 },  // 미월
    { name: '입추', order: 6 },  // 신월
    { name: '백로', order: 7 },  // 유월
    { name: '한로', order: 8 },  // 술월
    { name: '입동', order: 9 },  // 해월
    { name: '대설', order: 10 }  // 자월
  ];
  // 1995-05-15 = 병오(42) 로 역산·검증된 60간지 오프셋
  var DAY_OFFSET = 49;
  var MIN_SOLAR_YEAR = T.termStartYear + 1; // 1921 (전년 대설까지 확보)
  var MAX_SOLAR_YEAR = T.termEndYear;        // 2100

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  // ── 율리우스일 ──
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4)
      - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function weekdayIdx(y, m, d) { return ((jdn(y, m, d) % 7) + 7) % 7; } // 0=월 … 6=일
  function serial(y, m, d) { return jdn(y, m, d) - 2440588; } // 1970-01-01 = 0
  function fromSerial(n) {
    var z = n + 719468;
    var era = Math.floor(z / 146097);
    var doe = z - era * 146097;
    var yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    var y = yoe + era * 400;
    var doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    var mp = Math.floor((5 * doy + 2) / 153);
    var d = doy - Math.floor((153 * mp + 2) / 5) + 1;
    var m = mp + (mp < 10 ? 3 : -9);
    y += (m <= 2 ? 1 : 0);
    return { y: y, m: m, d: d };
  }

  // ── 절기 ──
  function parseTerm(year, slot) {
    var idx = ((year - T.termStartYear) * 12 + slot) * 8;
    var s = T.jieqi.substr(idx, 8);
    return {
      year: year, slot: slot, name: TERM_SLOTS[slot].name, order: TERM_SLOTS[slot].order,
      m: parseInt(s.substr(0, 2), 10), d: parseInt(s.substr(2, 2), 10),
      h: parseInt(s.substr(4, 2), 10), min: parseInt(s.substr(6, 2), 10)
    };
  }
  function termAbsMin(t) { return jdn(t.year, t.m, t.d) * 1440 + t.h * 60 + t.min; }
  function termLabel(t) {
    return t.year + '-' + pad2(t.m) + '-' + pad2(t.d) + ' ' + pad2(t.h) + ':' + pad2(t.min);
  }
  function termShort(t) {
    return t.m + '월 ' + t.d + '일 ' + pad2(t.h) + ':' + pad2(t.min);
  }

  // ── 음력 테이블 (korean_lunar_calendar KASI) ──
  function lunarData(y) {
    return parseInt(T.lunarHex.substr((y - T.lunarStartYear) * 8, 8), 16);
  }
  function leapMonthOf(y) {
    if (y < T.lunarStartYear || y > T.lunarEndYear) return 0;
    return (lunarData(y) >> 12) & 15;
  }
  function lunarMonthLen(y, m, isLeap) {
    if (isLeap) return ((lunarData(y) >> 16) & 1) ? 30 : 29;
    return ((lunarData(y) >> (12 - m)) & 1) ? 30 : 29;
  }
  function lunarYearDays(y) { return (lunarData(y) >> 17) & 0x1ff; }
  var LUNAR_BASE_SERIAL = serial(T.lunarBaseSolar[0], T.lunarBaseSolar[1], T.lunarBaseSolar[2]);

  function lunarToSolar(y, m, d, isLeap) {
    if (y < T.lunarStartYear || y > T.lunarEndYear) {
      throw new Error('음력 변환은 ' + T.lunarStartYear + '~' + T.lunarEndYear + '년만 지원합니다.');
    }
    if (m < 1 || m > 12) throw new Error('음력 월이 올바르지 않습니다.');
    if (isLeap && leapMonthOf(y) !== m) throw new Error(y + '년 음력 ' + m + '월은 윤달이 아닙니다.');
    if (d < 1 || d > lunarMonthLen(y, m, isLeap)) throw new Error('음력 일자가 올바르지 않습니다.');
    var off = 0, yy;
    for (yy = T.lunarStartYear; yy < y; yy++) off += lunarYearDays(yy);
    var lm = leapMonthOf(y);
    for (var i = 1; i <= 12; i++) {
      if (i === m && !isLeap) break;
      off += lunarMonthLen(y, i, false);
      if (i === lm) {
        if (i === m && isLeap) break;
        off += lunarMonthLen(y, i, true);
      }
    }
    off += d - 1;
    var s = fromSerial(LUNAR_BASE_SERIAL + off);
    return { y: s.y, m: s.m, d: s.d };
  }

  function solarToLunar(y, m, d) {
    var off = serial(y, m, d) - LUNAR_BASE_SERIAL;
    if (off < 0) return null;
    var yy = T.lunarStartYear;
    while (yy <= T.lunarEndYear && off >= lunarYearDays(yy)) {
      off -= lunarYearDays(yy);
      yy++;
    }
    if (yy > T.lunarEndYear) return null;
    var lm = leapMonthOf(yy), mm = 1, isLeap = false;
    while (mm <= 12) {
      var len = lunarMonthLen(yy, mm, false);
      if (off < len) break;
      off -= len;
      if (mm === lm) {
        var llen = lunarMonthLen(yy, mm, true);
        if (off < llen) { isLeap = true; break; }
        off -= llen;
      }
      mm++;
    }
    return { y: yy, m: mm, d: off + 1, isLeap: isLeap };
  }

  function makePillar(gi, zi) {
    return {
      gan: STEMS[gi], zhi: BRANCHES[zi],
      ganHanja: STEM_HANJA[gi], zhiHanja: BRANCH_HANJA[zi],
      hanja: STEM_HANJA[gi] + BRANCH_HANJA[zi],
      ganIdx: gi, zhiIdx: zi,
      ganElem: ELEMENTS[STEM_ELEM[gi]], zhiElem: ELEMENTS[BRANCH_ELEM[zi]]
    };
  }

  /**
   * 만세력 계산
   * @param {{year:number, month:number, day:number, hour?:number, minute?:number,
   *          unknownTime?:boolean, isLunar?:boolean, isLeap?:boolean}} opt
   */
  function calc(opt) {
    var isLunar = !!opt.isLunar;
    var timeUnknown = !!opt.unknownTime;
    var hh = timeUnknown ? 0 : (opt.hour || 0);
    var mi = timeUnknown ? 0 : (opt.minute || 0);
    var solar, lunar;
    if (isLunar) {
      solar = lunarToSolar(opt.year, opt.month, opt.day, !!opt.isLeap);
      lunar = { y: opt.year, m: opt.month, d: opt.day, isLeap: !!opt.isLeap };
    } else {
      solar = { y: opt.year, m: opt.month, d: opt.day };
      lunar = solarToLunar(opt.year, opt.month, opt.day);
    }
    var sy = solar.y, sm = solar.m, sd = solar.d;
    if (sy < MIN_SOLAR_YEAR || sy > MAX_SOLAR_YEAR) {
      throw new Error('지원 범위를 벗어난 날짜입니다 (양력 ' + MIN_SOLAR_YEAR + '~' + MAX_SOLAR_YEAR + '년).');
    }

    var by = jdn(sy, sm, sd) * 1440 + hh * 60 + mi;

    // 전년·당해 12절을 모두 모아 출생 시각 기준 직전 절기(prev)·다음 절기(next) 찾기
    var cands = [], k, s;
    for (k = 0; k < 2; k++) {
      var yy = sy - 1 + k;
      for (s = 0; s < 12; s++) {
        var t = parseTerm(yy, s);
        cands.push({ abs: termAbsMin(t), term: t });
      }
    }
    cands.sort(function (a, b) { return a.abs - b.abs; });
    var prev = null, next = null;
    for (var i = 0; i < cands.length; i++) {
      if (cands[i].abs <= by) prev = cands[i];
      else { next = cands[i]; break; }
    }
    if (!prev) throw new Error('절기 데이터 범위를 벗어났습니다.');

    var order = prev.term.order;
    var lichunAbs = termAbsMin(parseTerm(sy, 1));
    var sajuYear = (by >= lichunAbs) ? sy : sy - 1;

    var yg = ((sajuYear - 4) % 10 + 10) % 10;
    var yz = ((sajuYear - 4) % 12 + 12) % 12;
    var base = (yg % 5) * 2 + 2;
    var mg = (base + order) % 10;
    var mz = (order + 2) % 12; // 인월(0)→인(2)

    var dayShift = (!timeUnknown && hh >= 23) ? 1 : 0;
    var didx = ((jdn(sy, sm, sd) + DAY_OFFSET + dayShift) % 60 + 60) % 60;
    var dg = didx % 10, dz = didx % 12;

    var yearP = makePillar(yg, yz);
    var monthP = makePillar(mg, mz);
    var dayP = makePillar(dg, dz);
    var hourP = null;
    if (!timeUnknown) {
      var hz = Math.floor(((hh + 1) % 24) / 2);
      var hg = ((dg % 5) * 2 + hz) % 10;
      hourP = makePillar(hg, hz);
    }

    // 오행 분포 (시간 모름이면 6글자, 아니면 8글자)
    var counts = { '목': 0, '화': 0, '토': 0, '금': 0, '수': 0 };
    var letters = [yearP, monthP, dayP];
    if (hourP) letters.push(hourP);
    letters.forEach(function (p) {
      counts[p.ganElem] += 1;
      counts[p.zhiElem] += 1;
    });
    var totalLetters = hourP ? 8 : 6;
    var bars = ELEMENTS.map(function (e, idx) {
      return { elem: e, hanja: ELEM_HANJA[idx], count: counts[e], pct: Math.round(counts[e] / totalLetters * 100) };
    });
    var maxCount = -1, minCount = 99;
    ELEMENTS.forEach(function (e) { maxCount = Math.max(maxCount, counts[e]); minCount = Math.min(minCount, counts[e]); });
    var strongList = ELEMENTS.filter(function (e) { return counts[e] === maxCount; });
    var weakList = ELEMENTS.filter(function (e) { return counts[e] === minCount; });
    var dayElem = dayP.ganElem;
    var dayElemIdx = ELEMENTS.indexOf(dayElem);
    var supportElem = ELEMENTS[(dayElemIdx + 4) % 5]; // 나를 생해주는 기운(인성)
    var weakest = weakList.indexOf(supportElem) >= 0 ? supportElem : weakList[0];
    var strongest = strongList.indexOf(dayElem) >= 0 ? dayElem : strongList[0];

    // 절기 경계 주의 안내 (±24시간 이내 또는 시각 미상 + 절기 당일)
    var notes = [];
    var nearMin = 1440;
    var nearPrev = (by - prev.abs) <= nearMin;
    var nearNext = next ? (next.abs - by) <= nearMin : false;
    if (timeUnknown) {
      var sameDayTerm = (prev.term.year === sy && prev.term.m === sm && prev.term.d === sd) ||
        (next && next.term.year === sy && next.term.m === sm && next.term.d === sd);
      if (sameDayTerm) {
        notes.push('출생일이 절기(' + (nearPrev ? prev.term.name : next.term.name) + ')가 드는 날입니다. 시각을 모르면 월주가 달라질 수 있어요.');
      }
    } else if (nearPrev || (next && nearNext)) {
      var nearTerm = (by - prev.abs) < (next ? next.abs - by : Infinity) ? prev : next;
      notes.push('절기 경계 가까이(' + nearTerm.term.name + ' ' + termShort(nearTerm.term) + ' KST) 출생이에요. 월주·년주가 시각에 따라 갈리는 지점입니다.');
    }
    if (!timeUnknown && hh >= 23) {
      notes.push('자시(23:00 이후) 출생은 다음 날 일주(조자시설)로 계산했어요.');
    }

    var lichunTerm = parseTerm(sy, 1);

    return {
      solar: { y: sy, m: sm, d: sd, h: timeUnknown ? null : hh, min: timeUnknown ? null : mi,
        weekday: WEEKDAYS[weekdayIdx(sy, sm, sd)] },
      lunar: lunar,
      timeUnknown: timeUnknown,
      sajuYear: sajuYear,
      monthOrder: order,
      monthName: BRANCHES[mz] + '월(' + BRANCH_HANJA[mz] + '월)',
      pillars: { year: yearP, month: monthP, day: dayP, hour: hourP },
      dayMaster: {
        gan: dayP.gan, hanja: dayP.ganHanja, element: dayElem,
        yinYang: STEM_YINYANG[dg]
      },
      counts: counts,
      totalLetters: totalLetters,
      bars: bars,
      strongest: strongest,
      weakest: weakest,
      weakList: weakList,
      strongList: strongList,
      elements: {
        목: counts['목'], 화: counts['화'], 토: counts['토'], 금: counts['금'], 수: counts['수']
      },
      terms: {
        prev: { name: prev.term.name, label: termLabel(prev.term), short: termShort(prev.term) },
        next: next ? { name: next.term.name, label: termLabel(next.term), short: termShort(next.term) } : null,
        lichun: { label: termLabel(lichunTerm), short: termShort(lichunTerm) },
        nearBoundary: !timeUnknown && (nearPrev || nearNext)
      },
      notes: notes,
      method: {
        timezone: 'KST (UTC+9)',
        solarTermSource: 'KASI 24기 입기 시각(1920-2100), 2026-12-17 판',
        dayBoundary: '23:00 (조자시설)',
        lunarSource: 'korean_lunar_calendar (KASI 음양력) 1900-2050'
      }
    };
  }

  // ── 검증용 자체 테스트 ──
  function selfTest() {
    var cases = [
      { label: '1995-05-15 12:00 (양력)', opt: { year: 1995, month: 5, day: 15, hour: 12, minute: 0 },
        expect: ['을해', '신사', '병오', '갑오'], expectElem6: null },
      { label: '1995-05-15 10:30 (시주 계사)', opt: { year: 1995, month: 5, day: 15, hour: 10, minute: 30 },
        expect: ['을해', '신사', '병오', '계사'] },
      { label: '1995-05-15 시간 모름 (6글자 오행 화3·목1·금1·수1·토0)',
        opt: { year: 1995, month: 5, day: 15, unknownTime: true }, expect: ['을해', '신사', '병오', null],
        expectElem6: { 목: 1, 화: 3, 토: 0, 금: 1, 수: 1 } },
      { label: '2002-11-03 12:00', opt: { year: 2002, month: 11, day: 3, hour: 12, minute: 0 },
        expect: ['임오', '경술', '을해', '임오'] },
      { label: '2002-11-03 시간 모름 (6글자 오행 목1·화1·토1·금1·수2)',
        opt: { year: 2002, month: 11, day: 3, unknownTime: true }, expect: ['임오', '경술', '을해', null],
        expectElem6: { 목: 1, 화: 1, 토: 1, 금: 1, 수: 2 } },
      { label: '2026-02-04 04:02 (입춘 05:02 전 → 을사년 기축월)',
        opt: { year: 2026, month: 2, day: 4, hour: 4, minute: 2 }, expect: ['을사', '기축', '기유', '병인'] },
      { label: '2026-02-04 05:02 (입춘 시각 → 병오년 경인월)',
        opt: { year: 2026, month: 2, day: 4, hour: 5, minute: 2 }, expect: ['병오', '경인', '기유', '정묘'] },
      { label: '2024-02-04 17:26 (입춘 17:27 전 → 계묘년 을축월)',
        opt: { year: 2024, month: 2, day: 4, hour: 17, minute: 26 }, expect: ['계묘', '을축', '무술', '신유'] },
      { label: '2024-02-04 17:27 (입춘 시각 → 갑진년 병인월)',
        opt: { year: 2024, month: 2, day: 4, hour: 17, minute: 27 }, expect: ['갑진', '병인', '무술', '신유'] },
      { label: '음력 1995-04-16 → 양력 1995-05-15', opt: { year: 1995, month: 4, day: 16, isLunar: true, unknownTime: true },
        expect: ['을해', '신사', '병오', null], expectSolar: '1995-05-15' }
    ];
    return cases.map(function (c) {
      try {
        var r = calc(c.opt);
        var got = [r.pillars.year.gan + r.pillars.year.zhi, r.pillars.month.gan + r.pillars.month.zhi,
          r.pillars.day.gan + r.pillars.day.zhi, r.pillars.hour ? r.pillars.hour.gan + r.pillars.hour.zhi : null];
        var ok = JSON.stringify(got) === JSON.stringify(c.expect);
        if (c.expectElem6) ok = ok && JSON.stringify(r.elements) === JSON.stringify(c.expectElem6);
        if (c.expectSolar) ok = ok && (r.solar.y + '-' + pad2(r.solar.m) + '-' + pad2(r.solar.d)) === c.expectSolar;
        return { label: c.label, pass: ok, got: got, expect: c.expect };
      } catch (e) {
        return { label: c.label, pass: false, error: String(e && e.message || e) };
      }
    });
  }

  var api = {
    calc: calc,
    lunarToSolar: lunarToSolar,
    solarToLunar: solarToLunar,
    leapMonthOf: leapMonthOf,
    lunarMonthLen: lunarMonthLen,
    selfTest: selfTest,
    constants: {
      STEMS: STEMS, BRANCHES: BRANCHES, ELEMENTS: ELEMENTS, ELEM_HANJA: ELEM_HANJA,
      TERM_SLOTS: TERM_SLOTS, MIN_SOLAR_YEAR: MIN_SOLAR_YEAR, MAX_SOLAR_YEAR: MAX_SOLAR_YEAR,
      LUNAR_START_YEAR: T.lunarStartYear, LUNAR_END_YEAR: T.lunarEndYear
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.Saju = api;
})(typeof window !== 'undefined' ? window : globalThis);
