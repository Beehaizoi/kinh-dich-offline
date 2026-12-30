const JOURNAL_KEY = "kinhdich_journal_v1";
const SETTINGS_KEY = "kinhdich_settings_v1";

let DATA = null;
let castLines = [];      // Mảng 0..6 phần tử trong {6,7,8,9} từ Hào 1 -> Hào 6
let manualLines = [];    // Mảng 0..6 phần tử cho tab Mai rùa
let manualMode = "coin"; // "coin" | "line"
let lastTab = "view-cast";
let currentResult = null;
let settings = loadSettings();

// ---------- KHỞI TẠO ----------
document.addEventListener("DOMContentLoaded", async () => {
  registerServiceWorker();
  await loadDatabase();
  bindEvents();
  renderLiveLunarBar();
  setInterval(renderLiveLunarBar, 60000);
  renderCastView();
  renderManualButtons();
  renderManualView();
  populateTrigramLookups();
  renderJournal();
  updateSettingsUI();
});

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
}

async function loadDatabase() {
  try {
    const res = await fetch("./iching_data.json");
    DATA = await res.json();
    const hexCount = Object.keys(DATA.hexagrams || {}).length;
    const triCount = Object.keys(DATA.trigrams || {}).length;
    document.getElementById("db-stats").innerHTML =
      `Đã nạp <strong>${triCount}/8</strong> quẻ đơn và <strong>${hexCount}/64</strong> quẻ kép chi tiết.<br>` +
      `<span class="small">Sẵn sàng tra cứu offline toàn bộ Kinh Dịch kèm Lịch Âm – Can Chi – Tiết khí – Tuần Không.</span>`;
  } catch (err) {
    document.getElementById("db-stats").textContent =
      "Không đọc được file iching_data.json. Hãy mở ứng dụng qua máy chủ cục bộ hoặc HTTPS.";
  }
}

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
    return {
      coinConvention: saved.coinConvention || "heads_yang",
      lunarTimezone: saved.lunarTimezone || "auto"
    };
  } catch {
    return { coinConvention: "heads_yang", lunarTimezone: "auto" };
  }
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function loadJournal() {
  try {
    return JSON.parse(localStorage.getItem(JOURNAL_KEY)) || [];
  } catch {
    return [];
  }
}

function saveJournal(list) {
  localStorage.setItem(JOURNAL_KEY, JSON.stringify(list));
}

function getCalendarInfo(dateInput = new Date()) {
  if (!window.IChingLunar) return null;
  return window.IChingLunar.getIChingCalendar(dateInput, settings.lunarTimezone);
}

function renderLiveLunarBar() {
  const bar = document.getElementById("live-lunar-bar");
  if (!bar) return;
  const cal = getCalendarInfo(new Date());
  if (!cal) {
    bar.style.display = "none";
    return;
  }
  bar.innerHTML =
    `📅 <strong>${cal.lunarDateText}</strong> · Tiết <strong>${cal.solarTerm}</strong><br>` +
    `Tháng ${cal.monthGanZhi} · Ngày <strong>${cal.dayGanZhi}</strong> · Giờ ${cal.hourGanZhi} · ` +
    `Tuần Không: <strong>${cal.tuanKhong}</strong>`;
}

// ---------- ĐIỀU HƯỚNG & SỰ KIỆN ----------
function switchView(viewId) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  document.getElementById(viewId).classList.add("active");

  const liveBar = document.getElementById("live-lunar-bar");
  if (liveBar) {
    liveBar.style.display = viewId === "view-cast" || viewId === "view-manual" ? "block" : "none";
  }

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === viewId);
  });

  if (viewId !== "view-result") lastTab = viewId;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function bindEvents() {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.tab));
  });

  // Tab 1: Gieo quẻ trực tiếp
  document.getElementById("btn-cast-one").addEventListener("click", handleCastOne);
  document.getElementById("btn-cast-all").addEventListener("click", handleCastAll);
  document.getElementById("btn-cast-reset").addEventListener("click", () => {
    castLines = [];
    document.getElementById("cast-coins").innerHTML =
      `<div class="coin">?</div><div class="coin">?</div><div class="coin">?</div>`;
    renderCastView();
  });
  document.getElementById("btn-cast-analyze").addEventListener("click", () => {
    const q = document.getElementById("cast-question").value.trim();
    openResult(castLines, q, "Gieo trên app");
  });

  // Tab 2: Mai rùa & Đồng xu
  document.getElementById("manual-mode-coin").addEventListener("click", () => {
    manualMode = "coin";
    document.getElementById("manual-mode-coin").classList.add("active");
    document.getElementById("manual-mode-line").classList.remove("active");
    renderManualButtons();
  });
  document.getElementById("manual-mode-line").addEventListener("click", () => {
    manualMode = "line";
    document.getElementById("manual-mode-line").classList.add("active");
    document.getElementById("manual-mode-coin").classList.remove("active");
    renderManualButtons();
  });
  document.getElementById("btn-manual-undo").addEventListener("click", () => {
    manualLines.pop();
    renderManualView();
  });
  document.getElementById("btn-manual-reset").addEventListener("click", () => {
    manualLines = [];
    renderManualView();
  });
  document.getElementById("btn-manual-analyze").addEventListener("click", () => {
    const q = document.getElementById("manual-question").value.trim();
    openResult(manualLines, q, "Mai rùa & Đồng xu");
  });

  // Tab 3: Tra nhanh theo Thượng - Hạ quái
  document.getElementById("btn-lookup-go").addEventListener("click", () => {
    const upper = document.getElementById("lookup-upper").value;
    const lower = document.getElementById("lookup-lower").value;
    const code = lower + upper;
    const staticLines = code.split("").map((b) => (b === "1" ? 7 : 8));
    openResult(staticLines, "Tra cứu trực tiếp", "Tra cứu");
  });

  // Màn hình kết quả
  document.getElementById("btn-result-back").addEventListener("click", () => switchView(lastTab));
  document.getElementById("btn-result-save").addEventListener("click", saveCurrentToJournal);

  // Tab 4: Cài đặt & Sao lưu
  document.getElementById("coin-convention").addEventListener("change", (e) => {
    settings.coinConvention = e.target.value;
    saveSettings();
    renderManualButtons();
  });

  const tzSelect = document.getElementById("lunar-timezone");
  if (tzSelect) {
    tzSelect.addEventListener("change", (e) => {
      settings.lunarTimezone = e.target.value;
      saveSettings();
      renderLiveLunarBar();
    });
  }

  document.getElementById("btn-export-journal").addEventListener("click", exportJournalBackup);
  document.getElementById("btn-import-journal").addEventListener("click", () => {
    document.getElementById("input-import-journal").click();
  });
  document.getElementById("input-import-journal").addEventListener("change", importJournalBackup);
}

// ---------- THUẬT TOÁN GIEO 3 ĐỒNG XU CHUẨN XÁC SUẤT ----------
function tossThreeCoins() {
  const buf = new Uint8Array(3);
  crypto.getRandomValues(buf);
  const values = Array.from(buf, (b) => (b & 1 ? 3 : 2));
  const sum = values[0] + values[1] + values[2];
  return { values, sum };
}

function handleCastOne() {
  if (castLines.length >= 6) return;
  const { values, sum } = tossThreeCoins();
  castLines.push(sum);

  const headsIsYang = settings.coinConvention === "heads_yang";
  const coinsEl = document.getElementById("cast-coins");
  coinsEl.innerHTML = values
    .map((v) => {
      const label = v === 3 ? (headsIsYang ? "Ngửa" : "Sấp") : (headsIsYang ? "Sấp" : "Ngửa");
      return `<div class="coin flip">${label}</div>`;
    })
    .join("");

  if (navigator.vibrate) navigator.vibrate(25);
  renderCastView();
}

function handleCastAll() {
  while (castLines.length < 6) {
    castLines.push(tossThreeCoins().sum);
  }
  if (navigator.vibrate) navigator.vibrate([20, 30, 20]);
  renderCastView();
}

function renderCastView() {
  document.getElementById("cast-preview").innerHTML = renderHexagramSVG(castLines);
  const btnOne = document.getElementById("btn-cast-one");
  const btnAll = document.getElementById("btn-cast-all");
  const btnAnalyze = document.getElementById("btn-cast-analyze");
  const status = document.getElementById("cast-status");

  if (castLines.length < 6) {
    btnOne.disabled = false;
    btnAll.disabled = false;
    btnOne.textContent = `Gieo Hào ${castLines.length + 1}`;
    btnAnalyze.disabled = true;
    status.innerHTML = `Đã gieo <strong>${castLines.length}/6</strong> hào. Tiếp theo: Hào ${castLines.length + 1}.`;
  } else {
    btnOne.disabled = true;
    btnAll.disabled = true;
    btnOne.textContent = "Đã đủ 6 hào";
    btnAnalyze.disabled = false;
    status.innerHTML = `<strong>Đã lập đủ 6 hào!</strong> Nhấn "Luận giải quẻ" để xem chi tiết.`;
  }
}

// ---------- TAB MAI RÙA & ĐỒNG XU ----------
function renderManualButtons() {
  const container = document.getElementById("manual-buttons");
  const headsIsYang = settings.coinConvention === "heads_yang";

  let options = [];
  if (manualMode === "coin") {
    options = headsIsYang
      ? [
          { title: "3 Ngửa", sub: "Lão Dương (9) ○", val: 9 },
          { title: "1 Ngửa · 2 Sấp", sub: "Thiếu Dương (7)", val: 7 },
          { title: "2 Ngửa · 1 Sấp", sub: "Thiếu Âm (8)", val: 8 },
          { title: "3 Sấp", sub: "Lão Âm (6) ×", val: 6 }
        ]
      : [
          { title: "3 Sấp", sub: "Lão Dương (9) ○", val: 9 },
          { title: "1 Sấp · 2 Ngửa", sub: "Thiếu Dương (7)", val: 7 },
          { title: "2 Sấp · 1 Ngửa", sub: "Thiếu Âm (8)", val: 8 },
          { title: "3 Ngửa", sub: "Lão Âm (6) ×", val: 6 }
        ];
  } else {
    options = [
      { title: "Lão Dương (9)", sub: "Hào Dương động ○", val: 9 },
      { title: "Thiếu Dương (7)", sub: "Hào Dương tĩnh", val: 7 },
      { title: "Thiếu Âm (8)", sub: "Hào Âm tĩnh", val: 8 },
      { title: "Lão Âm (6)", sub: "Hào Âm động ×", val: 6 }
    ];
  }

  container.innerHTML = options
    .map(
      (opt) => `
      <button class="line-pick-btn" data-val="${opt.val}">
        <strong>${opt.title}</strong>
        <small>${opt.sub}</small>
      </button>`
    )
    .join("");

  container.querySelectorAll(".line-pick-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (manualLines.length >= 6) return;
      manualLines.push(Number(btn.dataset.val));
      if (navigator.vibrate) navigator.vibrate(15);
      renderManualView();
    });
  });
}

function renderManualView() {
  document.getElementById("manual-preview").innerHTML = renderHexagramSVG(manualLines);
  const status = document.getElementById("manual-status");
  const btnAnalyze = document.getElementById("btn-manual-analyze");

  if (manualLines.length < 6) {
    status.innerHTML = `Đang chờ nhập: <strong>Hào ${manualLines.length + 1}</strong> ${manualLines.length === 0 ? "(dưới cùng)" : manualLines.length === 5 ? "(trên cùng)" : ""}`;
    btnAnalyze.disabled = true;
  } else {
    status.innerHTML = `<strong>Đã nhập đủ 6 hào!</strong> Bấm nút bên dưới để tra cứu.`;
    btnAnalyze.disabled = false;
  }
}

// ---------- VẼ QUẺ TỪ HÀO 6 XUỐNG HÀO 1 ----------
function renderHexagramSVG(lines, showMoving = true) {
  let html = "";
  for (let i = 5; i >= 0; i--) {
    const val = lines[i];
    const pos = i + 1;
    if (!val) {
      html += `
        <div class="hex-row">
          <span class="hex-pos">H${pos}</span>
          <div class="bar-empty"></div>
          <span class="hex-mark"></span>
        </div>`;
      continue;
    }

    const isYang = val === 7 || val === 9;
    const isMoving = showMoving && (val === 6 || val === 9);
    const mark = isMoving ? (val === 9 ? "○" : "×") : "";
    const bar = isYang
      ? `<div class="bar-yang"></div>`
      : `<div class="bar-yin"><span></span><span class="gap"></span><span></span></div>`;

    html += `
      <div class="hex-row ${isMoving ? "moving" : ""}">
        <span class="hex-pos">H${pos}</span>
        ${bar}
        <span class="hex-mark">${mark}</span>
      </div>`;
  }
  return html;
}

// ---------- PHÂN TÍCH QUẺ & QUY TẮC CHU HY ----------
function getHexInfo(code) {
  if (DATA && DATA.hexagrams && DATA.hexagrams[code]) {
    return { ...DATA.hexagrams[code], found: true };
  }
  const lower = DATA?.trigrams?.[code.slice(0, 3)];
  const upper = DATA?.trigrams?.[code.slice(3, 6)];
  const tempName =
    upper && lower
      ? `${upper.nature} ${lower.nature} (${upper.name} trên · ${lower.name} dưới)`
      : `Quẻ mã ${code}`;
  return {
    found: false,
    code,
    number: "—",
    name: tempName,
    full_name: tempName,
    upper_code: code.slice(3, 6),
    lower_code: code.slice(0, 3),
    lines: {}
  };
}

function getElementRelation(elA, elB) {
  const sinh = { Kim: "Thủy", Thủy: "Mộc", Mộc: "Hỏa", Hỏa: "Thổ", Thổ: "Kim" };
  const khac = { Kim: "Mộc", Mộc: "Thổ", Thổ: "Thủy", Thủy: "Hỏa", Hỏa: "Kim" };
  if (elA === elB) return `Tỷ hòa (cùng hành ${elA})`;
  if (sinh[elA] === elB) return `${elA} sinh ${elB}`;
  if (sinh[elB] === elA) return `${elB} sinh ${elA}`;
  if (khac[elA] === elB) return `${elA} khắc ${elB}`;
  if (khac[elB] === elA) return `${elB} khắc ${elA}`;
  return "";
}

function getChuHyRule(primaryCode, movingPos, staticPos) {
  const n = movingPos.length;
  if (n === 0) {
    return {
      ruleTitle: "0 hào động (Quy tắc Chu Hy)",
      summary: "Không có hào biến động: Lấy Thoán từ của Quẻ Chủ làm gốc luận giải.",
      focus: [{ target: "primary", type: "thoan", isMain: true }]
    };
  }
  if (n === 1) {
    return {
      ruleTitle: "1 hào động (Quy tắc Chu Hy)",
      summary: `Lấy lời Hào ${movingPos[0]} của Quẻ Chủ làm trọng tâm, tham khảo Quẻ Biến để biết xu hướng chuyển biến.`,
      focus: [{ target: "primary", type: "line", pos: movingPos[0], isMain: true }]
    };
  }
  if (n === 2) {
    const upper = Math.max(...movingPos);
    const lower = Math.min(...movingPos);
    return {
      ruleTitle: "2 hào động (Quy tắc Chu Hy)",
      summary: `Xem cả Hào ${lower} và Hào ${upper} của Quẻ Chủ, lấy Hào ${upper} (hào trên) làm chính.`,
      focus: [
        { target: "primary", type: "line", pos: upper, isMain: true },
        { target: "primary", type: "line", pos: lower, isMain: false }
      ]
    };
  }
  if (n === 3) {
    return {
      ruleTitle: "3 hào động (Quy tắc Chu Hy)",
      summary: "Kết hợp Thoán từ Quẻ Chủ (hiện trạng ban đầu) và Thoán từ Quẻ Biến (kết quả về sau).",
      focus: [
        { target: "primary", type: "thoan", isMain: true },
        { target: "transformed", type: "thoan", isMain: false }
      ]
    };
  }
  if (n === 4) {
    const lower = Math.min(...staticPos);
    const upper = Math.max(...staticPos);
    return {
      ruleTitle: "4 hào động (Quy tắc Chu Hy)",
      summary: `Xem 2 hào tĩnh của Quẻ Biến (Hào ${lower} và Hào ${upper}), lấy Hào ${lower} (hào dưới) làm chính.`,
      focus: [
        { target: "transformed", type: "line", pos: lower, isMain: true },
        { target: "transformed", type: "line", pos: upper, isMain: false }
      ]
    };
  }
  if (n === 5) {
    return {
      ruleTitle: "5 hào động (Quy tắc Chu Hy)",
      summary: `Lấy duy nhất Hào ${staticPos[0]} (hào tĩnh) của Quẻ Biến để luận đoán.`,
      focus: [{ target: "transformed", type: "line", pos: staticPos[0], isMain: true }]
    };
  }
  if (primaryCode === "111111") {
    return {
      ruleTitle: "6 hào Dương động — Thuần Càn",
      summary: "Trường hợp đặc biệt: Xem lời Dụng Cửu của quẻ Càn.",
      focus: [{ target: "primary", type: "line", pos: 7, isMain: true }]
    };
  }
  if (primaryCode === "000000") {
    return {
      ruleTitle: "6 hào Âm động — Thuần Khôn",
      summary: "Trường hợp đặc biệt: Xem lời Dụng Lục của quẻ Khôn.",
      focus: [{ target: "primary", type: "line", pos: 7, isMain: true }]
    };
  }
  return {
    ruleTitle: "6 hào đều động (Quy tắc Chu Hy)",
    summary: "Sự việc biến chuyển toàn diện: Lấy Thoán từ của Quẻ Biến làm chính.",
    focus: [{ target: "transformed", type: "thoan", isMain: true }]
  };
}

function openResult(lines, question, method, savedEntry = null) {
  const primaryCode = lines.map((v) => (v === 7 || v === 9 ? "1" : "0")).join("");
  const transformedLines = lines.map((v) => (v === 6 ? 7 : v === 9 ? 8 : v));
  const transformedCode = transformedLines.map((v) => (v === 7 ? "1" : "0")).join("");
  const nuclearCode = primaryCode.slice(1, 4) + primaryCode.slice(2, 5);

  const movingPos = [];
  const staticPos = [];
  lines.forEach((v, idx) => {
    if (v === 6 || v === 9) movingPos.push(idx + 1);
    else staticPos.push(idx + 1);
  });

  const primaryHex = getHexInfo(primaryCode);
  const transformedHex = getHexInfo(transformedCode);
  const nuclearHex = getHexInfo(nuclearCode);
  const chuHy = getChuHyRule(primaryCode, movingPos, staticPos);

  const now = savedEntry?.isoTime ? new Date(savedEntry.isoTime) : new Date();
  const lunarInfo = savedEntry?.lunarInfo || getCalendarInfo(now);

  currentResult = {
    id: savedEntry?.id || Date.now(),
    isoTime: savedEntry?.isoTime || now.toISOString(),
    timestamp: savedEntry?.timestamp || now.toLocaleString("vi-VN"),
    lunarInfo,
    method,
    question: question || "(Không ghi câu hỏi)",
    lines: [...lines],
    primaryCode,
    transformedCode,
    primaryName: primaryHex.full_name,
    transformedName: movingPos.length > 0 ? transformedHex.full_name : null,
    note: savedEntry?.note || ""
  };

  const upperTri = DATA?.trigrams?.[primaryHex.upper_code];
  const lowerTri = DATA?.trigrams?.[primaryHex.lower_code];
  const elementRel =
    upperTri && lowerTri ? getElementRelation(upperTri.element, lowerTri.element) : "";

  let lunarCardHtml = "";
  if (lunarInfo) {
    lunarCardHtml = `
      <div class="card">
        <div class="journal-head">
          <strong>Thời điểm Dịch học (${escapeHtml(lunarInfo.tzLabel)})</strong>
          <span>Tiết: <strong>${escapeHtml(lunarInfo.solarTerm)}</strong></span>
        </div>
        <p class="small" style="margin:6px 0 4px;">
          Âm lịch: <strong>${escapeHtml(lunarInfo.lunarDateText)}</strong>
          ${lunarInfo.isLateRat ? " <em>(Sau 23:00 — đã sang ngày Can Chi mới)</em>" : ""}
        </p>
        <div class="canchi-grid">
          <div class="canchi-cell"><span>Năm (theo Tiết khí)</span><strong>${escapeHtml(lunarInfo.yearGanZhi)}</strong></div>
          <div class="canchi-cell"><span>Tháng (Nguyệt Kiến)</span><strong>${escapeHtml(lunarInfo.monthGanZhi)} (${escapeHtml(lunarInfo.monthElement)})</strong></div>
          <div class="canchi-cell"><span>Ngày (Nhật Thần)</span><strong>${escapeHtml(lunarInfo.dayGanZhi)} (${escapeHtml(lunarInfo.dayElement)})</strong></div>
          <div class="canchi-cell"><span>Giờ lập quẻ</span><strong>${escapeHtml(lunarInfo.hourGanZhi)}</strong></div>
        </div>
        <div class="lunar-meta-row">
          <span class="meta-pill void">Tuần Không: ${escapeHtml(lunarInfo.tuanKhong)}</span>
          <span class="meta-pill">Tuần: ${escapeHtml(lunarInfo.xunName)}</span>
          <span class="meta-pill">Nhật Phá (Xung): ${escapeHtml(lunarInfo.nhatPha)}</span>
          <span class="meta-pill">Lục Thú H1: ${escapeHtml(lunarInfo.lucThuStart)}</span>
        </div>
      </div>`;
  }

  let html = `
    <div class="card">
      <div class="journal-head">
        <span>${escapeHtml(method)}</span>
        <span>${escapeHtml(currentResult.timestamp)}</span>
      </div>
      <div class="journal-title">${escapeHtml(currentResult.question)}</div>
      <div class="hex-compare" style="margin-top:12px;">
        <div>
          <div class="hex-mini-title">Quẻ Chủ: ${escapeHtml(primaryHex.full_name)}</div>
          <div class="hex-mini-sub">Quẻ số ${primaryHex.number} · Mã ${primaryCode}</div>
          <div class="hex-box" style="margin:0;">${renderHexagramSVG(lines, true)}</div>
        </div>
        <div>
          <div class="hex-mini-title">${movingPos.length > 0 ? "Quẻ Biến: " + escapeHtml(transformedHex.full_name) : "Không có Quẻ Biến"}</div>
          <div class="hex-mini-sub">${movingPos.length > 0 ? "Quẻ số " + transformedHex.number + " · Mã " + transformedCode : "Tất cả 6 hào đều tĩnh"}</div>
          <div class="hex-box" style="margin:0;">${renderHexagramSVG(transformedLines, false)}</div>
        </div>
      </div>
      <p class="muted small" style="margin-top:10px;">
        <strong>Cấu trúc:</strong> Thượng ${upperTri ? `${upperTri.name} (${upperTri.nature} - ${upperTri.element})` : ""} ·
        Hạ ${lowerTri ? `${lowerTri.name} (${lowerTri.nature} - ${lowerTri.element})` : ""}
        ${elementRel ? ` → <em>${elementRel}</em>` : ""}<br>
        <strong>Quẻ Hỗ (diễn tiến ngầm):</strong> ${escapeHtml(nuclearHex.full_name)} (Mã ${nuclearCode})
      </p>
    </div>
    ${lunarCardHtml}
    ${window.IChingLucHao ? window.IChingLucHao.renderCard(lines, primaryHex, transformedHex, lunarInfo) : ""}`;

  // Trọng tâm đọc theo Chu Hy
  html += `<div class="card"><h2 class="section-title">Trọng tâm luận giải — ${chuHy.ruleTitle}</h2>
           <p class="muted small">${chuHy.summary}</p>`;

  chuHy.focus.forEach((item) => {
    const hex = item.target === "primary" ? primaryHex : transformedHex;
    const tag = item.isMain ? "ĐỌC CHÍNH" : "THAM KHẢO";
    const boxClass = item.isMain ? "focus-box" : "focus-box secondary-focus";

    if (!hex.found) {
      html += `<div class="warn-box"><strong>[${tag}] ${escapeHtml(hex.full_name)}:</strong> Chưa có lời kinh chi tiết cho quẻ này trong cơ sở dữ liệu.</div>`;
      return;
    }

    if (item.type === "thoan") {
      html += `
        <div class="${boxClass}">
          <strong>[${tag}] Thoán từ — ${escapeHtml(hex.full_name)}</strong>
          <p style="margin:6px 0;">${escapeHtml(hex.thoan_tu)}</p>
          <p class="small muted"><strong>Đại Tượng:</strong> ${escapeHtml(hex.dai_tuong)}</p>
        </div>`;
    } else {
      const lineObj = hex.lines[String(item.pos)];
      if (lineObj) {
        html += `
          <div class="${boxClass}">
            <strong>[${tag}] ${escapeHtml(lineObj.label)} (Hào ${item.pos === 7 ? "Đặc biệt" : item.pos}) — ${escapeHtml(hex.full_name)}</strong>
            <p style="margin:6px 0;"><em>"${escapeHtml(lineObj.original_text)}"</em></p>
            <p style="margin:6px 0;">${escapeHtml(lineObj.meaning)}</p>
            <p class="small muted"><strong>Tiểu Tượng:</strong> ${escapeHtml(lineObj.tieu_tuong)}</p>
          </div>`;
      }
    }
  });
  html += `</div>`;

  if (primaryHex.found) {
    html += `
      <div class="card">
        <h2 class="section-title">Tổng quan Quẻ Chủ: ${escapeHtml(primaryHex.full_name)}</h2>
        <p style="font-size:0.92rem; line-height:1.5;">${escapeHtml(primaryHex.overview)}</p>
        <div class="topic-grid">
          <div class="topic-item"><strong>Sự nghiệp:</strong> ${escapeHtml(primaryHex.career)}</div>
          <div class="topic-item"><strong>Tài chính:</strong> ${escapeHtml(primaryHex.wealth)}</div>
          <div class="topic-item"><strong>Tình cảm:</strong> ${escapeHtml(primaryHex.relationship)}</div>
          <div class="topic-item"><strong>Sức khỏe:</strong> ${escapeHtml(primaryHex.health)}</div>
          <div class="topic-item"><strong>Lời khuyên:</strong> ${escapeHtml(primaryHex.advice)}</div>
        </div>
      </div>`;
  }

  document.getElementById("result-content").innerHTML = html;
  const btnSave = document.getElementById("btn-result-save");
  if (savedEntry) {
    btnSave.disabled = true;
    btnSave.textContent = "Đã lưu trong Nhật ký";
  } else {
    btnSave.disabled = false;
    btnSave.textContent = "Lưu vào Nhật ký";
  }
  switchView("view-result");
}

// ---------- TRA CỨU & NHẬT KÝ ----------
function populateTrigramLookups() {
  if (!DATA || !DATA.trigrams) return;
  const list = Object.values(DATA.trigrams);
  const optionsHtml = list
    .map((t) => `<option value="${t.code}">${t.symbol} ${t.name} (${t.nature} - ${t.element})</option>`)
    .join("");
  document.getElementById("lookup-upper").innerHTML = optionsHtml;
  document.getElementById("lookup-lower").innerHTML = optionsHtml;
}

function saveCurrentToJournal() {
  if (!currentResult) return;
  const list = loadJournal();
  list.unshift(currentResult);
  saveJournal(list);
  const btnSave = document.getElementById("btn-result-save");
  btnSave.disabled = true;
  btnSave.textContent = "Đã lưu ✓";
  renderJournal();
}

function renderJournal() {
  const container = document.getElementById("journal-list");
  const list = loadJournal();
  if (!list.length) {
    container.innerHTML = `<p class="muted small">Chưa có quẻ nào được lưu. Sau khi gieo hoặc nhập mai rùa, bấm "Lưu vào Nhật ký" để theo dõi nghiệm lý về sau.</p>`;
    return;
  }

  container.innerHTML = list
    .map((item, idx) => {
      const lunarBadge = item.lunarInfo
        ? `${item.lunarInfo.lunarShort} · Ngày ${item.lunarInfo.dayGanZhi} · Không: ${item.lunarInfo.tuanKhong}`
        : "";
      return `
      <div class="journal-item">
        <div class="journal-head">
          <span>${escapeHtml(item.method)}</span>
          <span>${escapeHtml(item.timestamp)}</span>
        </div>
        <div class="journal-title">${escapeHtml(item.primaryName)}${item.transformedName ? " → " + escapeHtml(item.transformedName) : ""}</div>
        ${lunarBadge ? `<div class="small" style="color:var(--accent); margin-bottom:4px;">${escapeHtml(lunarBadge)}</div>` : ""}
        <div class="muted small">${escapeHtml(item.question)}</div>
        <textarea class="textarea-input" data-note-idx="${idx}" placeholder="Ghi chú nghiệm lý sau khi sự việc xảy ra...">${escapeHtml(item.note || "")}</textarea>
        <div class="journal-actions">
          <button class="btn secondary" data-open-idx="${idx}">Xem lại quẻ</button>
          <button class="btn ghost" data-del-idx="${idx}">Xóa</button>
        </div>
      </div>`;
    })
    .join("");

  container.querySelectorAll("[data-note-idx]").forEach((ta) => {
    ta.addEventListener("input", (e) => {
      const idx = Number(e.target.dataset.noteIdx);
      const updated = loadJournal();
      if (updated[idx]) {
        updated[idx].note = e.target.value;
        saveJournal(updated);
      }
    });
  });

  container.querySelectorAll("[data-open-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = loadJournal()[Number(btn.dataset.openIdx)];
      if (item) openResult(item.lines, item.question, item.method, item);
    });
  });

  container.querySelectorAll("[data-del-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const updated = loadJournal();
      updated.splice(Number(btn.dataset.delIdx), 1);
      saveJournal(updated);
      renderJournal();
    });
  });
}

// ---------- CÀI ĐẶT & SAO LƯU ----------
function updateSettingsUI() {
  document.getElementById("coin-convention").value = settings.coinConvention;
  const tzSelect = document.getElementById("lunar-timezone");
  if (tzSelect) tzSelect.value = settings.lunarTimezone;
}

function exportJournalBackup() {
  const payload = {
    exported_at: new Date().toISOString(),
    settings,
    journal: loadJournal()
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `kinh-dich-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function importJournalBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (Array.isArray(parsed.journal)) {
        saveJournal(parsed.journal);
        if (parsed.settings) {
          settings = { ...settings, ...parsed.settings };
          saveSettings();
          updateSettingsUI();
          renderManualButtons();
          renderLiveLunarBar();
        }
        renderJournal();
        alert(`Đã khôi phục thành công ${parsed.journal.length} mục nhật ký.`);
      } else {
        alert("File sao lưu không đúng định dạng.");
      }
    } catch {
      alert("Không thể đọc file sao lưu.");
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
