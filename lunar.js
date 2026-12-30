// Lõi tính Lịch Âm (Hồ Ngọc Đức / Jean Meeus), Can Chi, 24 Tiết khí & Tuần Không (100% Offline)
(function (global) {
  const PI = Math.PI;
  const CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
  const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
  const CHI_ELEMENT = ["Thủy", "Thổ", "Mộc", "Mộc", "Thổ", "Hỏa", "Hỏa", "Thổ", "Kim", "Kim", "Thổ", "Thủy"];
  const LUC_THU = ["Thanh Long", "Chu Tước", "Câu Trần", "Đằng Xà", "Bạch Hổ", "Huyền Vũ"];
  const SOLAR_TERMS = [
    "Xuân Phân", "Thanh Minh", "Cốc Vũ", "Lập Hạ", "Tiểu Mãn", "Mang Chủng",
    "Hạ Chí", "Tiểu Thử", "Đại Thử", "Lập Thu", "Xử Thử", "Bạch Lộ",
    "Thu Phân", "Hàn Lộ", "Sương Giáng", "Lập Đông", "Tiểu Tuyết", "Đại Tuyết",
    "Đông Chí", "Tiểu Hàn", "Đại Hàn", "Lập Xuân", "Vũ Thủy", "Kinh Trập"
  ];

  function jdFromDate(dd, mm, yy) {
    const a = Math.floor((14 - mm) / 12);
    const y = yy + 4800 - a;
    const m = mm + 12 * a - 3;
    let jd =
      dd +
      Math.floor((153 * m + 2) / 5) +
      365 * y +
      Math.floor(y / 4) -
      Math.floor(y / 100) +
      Math.floor(y / 400) -
      32045;
    if (jd < 2299161) {
      jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
    }
    return jd;
  }

  function newMoon(k) {
    const T = k / 1236.85;
    const T2 = T * T;
    const T3 = T2 * T;
    const dr = PI / 180;
    let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
    C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
    C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
    C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
    C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
    C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
    C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
    const deltat =
      T < -11
        ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
        : -0.000278 + 0.000265 * T + 0.000262 * T2;
    return Jd1 + C1 - deltat;
  }

  function getNewMoonDay(k, timeZone) {
    return Math.floor(newMoon(k) + 0.5 + timeZone / 24);
  }

  function sunLongitudeRad(jdn) {
    const T = (jdn - 2451545.0) / 36525;
    const T2 = T * T;
    const dr = PI / 180;
    const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
    let L = (L0 + DL) * dr;
    L = L - PI * 2 * Math.floor(L / (PI * 2));
    return L;
  }

  function getSunLongitudeSector(dayNumber, timeZone) {
    return Math.floor((sunLongitudeRad(dayNumber - 0.5 - timeZone / 24) / PI) * 6);
  }

  function getLunarMonth11(yy, timeZone) {
    const off = jdFromDate(31, 12, yy) - 2415021;
    const k = Math.floor(off / 29.530588853);
    let nm = getNewMoonDay(k, timeZone);
    if (getSunLongitudeSector(nm, timeZone) >= 9) {
      nm = getNewMoonDay(k - 1, timeZone);
    }
    return nm;
  }

  function getLeapMonthOffset(a11, timeZone) {
    const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    let last = 0;
    let i = 1;
    let arc = getSunLongitudeSector(getNewMoonDay(k + i, timeZone), timeZone);
    do {
      last = arc;
      i++;
      arc = getSunLongitudeSector(getNewMoonDay(k + i, timeZone), timeZone);
    } while (arc !== last && i < 14);
    return i - 1;
  }

  function convertSolar2Lunar(dd, mm, yy, timeZone) {
    const dayNumber = jdFromDate(dd, mm, yy);
    const k = Math.floor((dayNumber - 2415021.076998695) / 29.530588853);
    let monthStart = getNewMoonDay(k + 1, timeZone);
    if (monthStart > dayNumber) {
      monthStart = getNewMoonDay(k, timeZone);
    }
    let a11 = getLunarMonth11(yy, timeZone);
    let b11 = a11;
    let lunarYear;
    if (a11 >= monthStart) {
      lunarYear = yy;
      a11 = getLunarMonth11(yy - 1, timeZone);
    } else {
      lunarYear = yy + 1;
      b11 = getLunarMonth11(yy + 1, timeZone);
    }
    const lunarDay = dayNumber - monthStart + 1;
    const diff = Math.floor((monthStart - a11) / 29);
    let lunarLeap = false;
    let lunarMonth = diff + 11;
    if (b11 - a11 > 365) {
      const leapMonthDiff = getLeapMonthOffset(a11, timeZone);
      if (diff >= leapMonthDiff) {
        lunarMonth = diff + 10;
        if (diff === leapMonthDiff) lunarLeap = true;
      }
    }
    if (lunarMonth > 12) lunarMonth -= 12;
    if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
    return { day: lunarDay, month: lunarMonth, year: lunarYear, leap: lunarLeap, jd: dayNumber };
  }

  function getLucThuStart(dayCanIdx) {
    const map = [0, 0, 1, 1, 2, 3, 4, 4, 5, 5]; // Giáp/Ất=Thanh Long, Bính/Đinh=Chu Tước, Mậu=Câu Trần, Kỷ=Đằng Xà, Canh/Tân=Bạch Hổ, Nhâm/Quý=Huyền Vũ
    return LUC_THU[map[dayCanIdx]];
  }

  function getIChingCalendar(dateInput, tzMode = "auto") {
    const date = dateInput instanceof Date ? dateInput : new Date(dateInput || Date.now());
    const tzOffsetHours = tzMode === "utc7" ? 7 : -date.getTimezoneOffset() / 60;

    // Tách ngày/giờ theo đúng múi giờ đã chọn
    const wall = new Date(date.getTime() + tzOffsetHours * 3600000);
    const dd = wall.getUTCDate();
    const mm = wall.getUTCMonth() + 1;
    const yy = wall.getUTCFullYear();
    const hour = wall.getUTCHours();

    // 1. Âm lịch
    const lunar = convertSolar2Lunar(dd, mm, yy, tzOffsetHours);
    const lunarYearCan = CAN[(lunar.year + 6) % 10];
    const lunarYearChi = CHI[(lunar.year + 8) % 12];

    // 2. Kinh độ Mặt Trời chính xác theo thời điểm thực (UTC) -> Tiết khí & Nguyệt Kiến
    const jdExact = date.getTime() / 86400000 + 2440587.5;
    const sunDeg = (sunLongitudeRad(jdExact) * 180) / PI;
    const solarTermIdx = Math.floor(sunDeg / 15) % 24;
    const solarTerm = SOLAR_TERMS[solarTermIdx];

    // Năm Can Chi theo Tiết khí Lập Xuân (315°)
    const baziYear = mm <= 2 && sunDeg < 315 && sunDeg > 250 ? yy - 1 : yy;
    const yearCanIdx = (baziYear + 6) % 10;
    const yearChiIdx = (baziYear + 8) % 12;

    // Tháng Can Chi (Nguyệt Kiến) đổi đúng theo 12 Tiết khí, khởi từ Lập Xuân (315°) = tháng Dần
    const shiftedDeg = (sunDeg - 315 + 360) % 360;
    const solarMonthIdx = Math.floor(shiftedDeg / 30); // 0=Dần .. 11=Sửu
    const monthChiIdx = (solarMonthIdx + 2) % 12;
    const danCanIdx = ((yearCanIdx % 5) * 2 + 2) % 10;
    const monthCanIdx = (danCanIdx + solarMonthIdx) % 10;

    // Ngày & Giờ Can Chi (23:00 sang giờ Tý của ngày Can Chi tiếp theo)
    const isLateRat = hour === 23;
    const dayJdForCanChi = isLateRat ? lunar.jd + 1 : lunar.jd;
    const dayCanIdx = (dayJdForCanChi + 9) % 10;
    const dayChiIdx = (dayJdForCanChi + 1) % 12;

    const hourChiIdx = Math.floor(((hour + 1) % 24) / 2);
    const tyCanIdx = ((dayCanIdx % 5) * 2) % 10;
    const hourCanIdx = (tyCanIdx + hourChiIdx) % 10;

    // 3. Tuần Không (Không Vong) & Nhật Phá (Xung ngày)
    const xunStartChi = (dayChiIdx - dayCanIdx + 12) % 12;
    const voidChi1 = CHI[(xunStartChi + 10) % 12];
    const voidChi2 = CHI[(xunStartChi + 11) % 12];
    const xunName = `Giáp ${CHI[xunStartChi]}`;
    const clashChi = CHI[(dayChiIdx + 6) % 12];

    const pad = (n) => String(n).padStart(2, "0");
    const tzSign = tzOffsetHours >= 0 ? "+" : "";

    return {
      tzLabel: `UTC${tzSign}${tzOffsetHours}`,
      lunarDateText: `${pad(lunar.day)}/${pad(lunar.month)}${lunar.leap ? " (nhuận)" : ""}/${lunar.year} ÂL (${lunarYearCan} ${lunarYearChi})`,
      lunarShort: `${pad(lunar.day)}/${pad(lunar.month)}${lunar.leap ? "N" : ""} ÂL`,
      yearGanZhi: `${CAN[yearCanIdx]} ${CHI[yearChiIdx]}`,
      monthGanZhi: `${CAN[monthCanIdx]} ${CHI[monthChiIdx]}`,
      monthElement: CHI_ELEMENT[monthChiIdx],
      dayGanZhi: `${CAN[dayCanIdx]} ${CHI[dayChiIdx]}`,
      dayElement: CHI_ELEMENT[dayChiIdx],
      hourGanZhi: `${CAN[hourCanIdx]} ${CHI[hourChiIdx]}`,
      isLateRat,
      solarTerm,
      xunName,
      tuanKhong: `${voidChi1} – ${voidChi2}`,
      nhatPha: clashChi,
      lucThuStart: getLucThuStart(dayCanIdx)
    };
  }

  global.IChingLunar = { getIChingCalendar };
})(window);
