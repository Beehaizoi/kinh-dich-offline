// Lõi An quẻ Lục Hào (Kinh Phòng Bát Cung: Nạp Giáp, Thế Ứng, Lục Thân, Phục Thần, Lục Thú)
(function (global) {
  const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
  const CHI_ELEMENT = {
    "Tý": "Thủy", "Sửu": "Thổ", "Dần": "Mộc", "Mão": "Mộc",
    "Thìn": "Thổ", "Tỵ": "Hỏa", "Ngọ": "Hỏa", "Mùi": "Thổ",
    "Thân": "Kim", "Dậu": "Kim", "Tuất": "Thổ", "Hợi": "Thủy"
  };

  const SINH = { "Kim": "Thủy", "Thủy": "Mộc", "Mộc": "Hỏa", "Hỏa": "Thổ", "Thổ": "Kim" };
  const KHAC = { "Kim": "Mộc", "Mộc": "Thổ", "Thổ": "Thủy", "Thủy": "Hỏa", "Hỏa": "Kim" };
  const LUC_THU = ["Thanh Long", "Chu Tước", "Câu Trần", "Đằng Xà", "Bạch Hổ", "Huyền Vũ"];
  const ALL_LUC_THAN = ["Phụ Mẫu", "Huynh Đệ", "Tử Tôn", "Thê Tài", "Quan Quỷ"];

  const PALACE_INFO = {
    "111": { name: "Càn", element: "Kim" },
    "110": { name: "Đoài", element: "Kim" },
    "101": { name: "Ly", element: "Hỏa" },
    "100": { name: "Chấn", element: "Mộc" },
    "011": { name: "Tốn", element: "Mộc" },
    "010": { name: "Khảm", element: "Thủy" },
    "001": { name: "Cấn", element: "Thổ" },
    "000": { name: "Khôn", element: "Thổ" }
  };

  // Bảng Nạp Giáp chuẩn Kinh Phòng (Nội quái: Hào 1-3, Ngoại quái: Hào 4-6)
  const NAP_GIAP = {
    "111": { inner: ["Tý", "Dần", "Thìn"], outer: ["Ngọ", "Thân", "Tuất"] },  // Càn
    "100": { inner: ["Tý", "Dần", "Thìn"], outer: ["Ngọ", "Thân", "Tuất"] },  // Chấn
    "010": { inner: ["Dần", "Thìn", "Ngọ"], outer: ["Thân", "Tuất", "Tý"] },  // Khảm
    "001": { inner: ["Thìn", "Ngọ", "Thân"], outer: ["Tuất", "Tý", "Dần"] },  // Cấn
    "000": { inner: ["Mùi", "Tỵ", "Mão"], outer: ["Sửu", "Hợi", "Dậu"] },     // Khôn
    "110": { inner: ["Tỵ", "Mão", "Sửu"], outer: ["Hợi", "Dậu", "Mùi"] },     // Đoài
    "101": { inner: ["Mão", "Sửu", "Hợi"], outer: ["Dậu", "Mùi", "Tỵ"] },     // Ly
    "011": { inner: ["Sửu", "Hợi", "Dậu"], outer: ["Mùi", "Tỵ", "Mão"] }      // Tốn
  };

  // Lục Hợp địa chi
  const HOP_PAIR = {
    "Tý": "Sửu", "Sửu": "Tý", "Dần": "Hợi", "Hợi": "Dần",
    "Mão": "Tuất", "Tuất": "Mão", "Thìn": "Dậu", "Dậu": "Thìn",
    "Tỵ": "Thân", "Thân": "Tỵ", "Ngọ": "Mùi", "Mùi": "Ngọ"
  };

  // Hóa Tiến / Hóa Thoái Thần
  const TIEN_THAN = {
    "Hợi": "Tý", "Dần": "Mão", "Tỵ": "Ngọ", "Thân": "Dậu",
    "Sửu": "Thìn", "Thìn": "Mùi", "Mùi": "Tuất", "Tuất": "Sửu"
  };
  const THOAI_THAN = {
    "Tý": "Hợi", "Mão": "Dần", "Ngọ": "Tỵ", "Dậu": "Thân",
    "Thìn": "Sửu", "Mùi": "Thìn", "Tuất": "Mùi", "Sửu": "Tuất"
  };

  function invertBits(bits) {
    return bits.split("").map((b) => (b === "1" ? "0" : "1")).join("");
  }

  function xorBits(a, b) {
    let out = "";
    for (let i = 0; i < a.length; i++) out += a[i] === b[i] ? "0" : "1";
    return out;
  }

  function getClashChi(chi) {
    const idx = CHI.indexOf(chi);
    return idx === -1 ? "" : CHI[(idx + 6) % 12];
  }

  function getLucThan(palaceEl, lineEl) {
    if (lineEl === palaceEl) return "Huynh Đệ";
    if (SINH[lineEl] === palaceEl) return "Phụ Mẫu";
    if (SINH[palaceEl] === lineEl) return "Tử Tôn";
    if (KHAC[palaceEl] === lineEl) return "Thê Tài";
    if (KHAC[lineEl] === palaceEl) return "Quan Quỷ";
    return "";
  }

  function getTheUngRelation(theEl, ungEl) {
    if (theEl === ungEl) return "Thế Ứng tỷ hòa";
    if (SINH[ungEl] === theEl) return "Ứng sinh Thế";
    if (SINH[theEl] === ungEl) return "Thế sinh Ứng";
    if (KHAC[ungEl] === theEl) return "Ứng khắc Thế";
    if (KHAC[theEl] === ungEl) return "Thế khắc Ứng";
    return "";
  }

  // Xác định Bát Cung, Thế, Ứng và loại quẻ (theo hệ Kinh Phòng)
  function getPalaceAndTheUng(code) {
    const lower = code.slice(0, 3);
    const upper = code.slice(3, 6);
    const diff = xorBits(lower, upper);

    const map = {
      "000": { palaceCode: upper, thePos: 6, ungPos: 3, type: "Bát Thuần" },
      "100": { palaceCode: upper, thePos: 1, ungPos: 4, type: "Nhất Thế" },
      "110": { palaceCode: upper, thePos: 2, ungPos: 5, type: "Nhị Thế" },
      "111": { palaceCode: upper, thePos: 3, ungPos: 6, type: "Tam Thế" },
      "011": { palaceCode: invertBits(lower), thePos: 4, ungPos: 1, type: "Tứ Thế" },
      "001": { palaceCode: invertBits(lower), thePos: 5, ungPos: 2, type: "Ngũ Thế" },
      "101": { palaceCode: invertBits(lower), thePos: 4, ungPos: 1, type: "Du Hồn" },
      "010": { palaceCode: lower, thePos: 3, ungPos: 6, type: "Quy Hồn" }
    };

    const res = map[diff];
    const info = PALACE_INFO[res.palaceCode];
    return { ...res, palaceName: info.name, palaceElement: info.element };
  }

  function getHexBranches(code) {
    const lower = code.slice(0, 3);
    const upper = code.slice(3, 6);
    return [...NAP_GIAP[lower].inner, ...NAP_GIAP[upper].outer];
  }

  function getSpecialHexType(branches) {
    const isLucXung =
      getClashChi(branches[0]) === branches[3] &&
      getClashChi(branches[1]) === branches[4] &&
      getClashChi(branches[2]) === branches[5];
    if (isLucXung) return "Lục Xung";

    const isLucHop =
      HOP_PAIR[branches[0]] === branches[3] &&
      HOP_PAIR[branches[1]] === branches[4] &&
      HOP_PAIR[branches[2]] === branches[5];
    if (isLucHop) return "Lục Hợp";

    return "";
  }

  function getMovingNote(origChi, origEl, transChi, transEl) {
    if (TIEN_THAN[origChi] === transChi) return "Hóa tiến";
    if (THOAI_THAN[origChi] === transChi) return "Hóa thoái";
    if (SINH[transEl] === origEl) return "Hồi đầu sinh";
    if (KHAC[transEl] === origEl) return "Hồi đầu khắc";
    if (getClashChi(origChi) === transChi) return "Phản ngâm (Xung)";
    return "";
  }

  function analyze(lines, lunarInfo) {
    const primaryCode = lines.map((v) => (v === 7 || v === 9 ? "1" : "0")).join("");
    const transformedCode = lines.map((v) => (v === 6 || v === 7 ? "1" : "0")).join("");
    const hasMoving = lines.some((v) => v === 6 || v === 9);

    const palace = getPalaceAndTheUng(primaryCode);
    const primaryBranches = getHexBranches(primaryCode);
    const transformedBranches = getHexBranches(transformedCode);
    const specialType = getSpecialHexType(primaryBranches);

    // Thời điểm từ lunar.js
    const voidList = lunarInfo?.tuanKhong
      ? lunarInfo.tuanKhong.split("–").map((s) => s.trim())
      : [];
    const dayClash = lunarInfo?.nhatPha || "";
    const monthChi = lunarInfo?.monthGanZhi ? lunarInfo.monthGanZhi.split(" ")[1] : "";
    const monthClash = monthChi ? getClashChi(monthChi) : "";
    const lucThuStartIdx = lunarInfo?.lucThuStart ? LUC_THU.indexOf(lunarInfo.lucThuStart) : -1;

    // An 6 hào chính
    const rows = primaryBranches.map((chi, idx) => {
      const pos = idx + 1;
      const val = lines[idx];
      const isYang = val === 7 || val === 9;
      const isMoving = val === 6 || val === 9;
      const element = CHI_ELEMENT[chi];
      const lucThan = getLucThan(palace.palaceElement, element);
      const lucThu = lucThuStartIdx >= 0 ? LUC_THU[(lucThuStartIdx + idx) % 6] : "—";

      const flags = [];
      if (voidList.includes(chi)) flags.push({ text: "Không", cls: "void" });
      if (dayClash && chi === dayClash) flags.push({ text: "Nhật xung", cls: "clash" });
      if (monthClash && chi === monthClash) flags.push({ text: "Nguyệt phá", cls: "mclash" });

      let transformed = null;
      if (isMoving) {
        const tChi = transformedBranches[idx];
        const tEl = CHI_ELEMENT[tChi];
        // Quy tắc Lục Hào: Lục Thân hào biến luôn tính theo Ngũ Hành Cung của Quẻ Chủ
        const tLucThan = getLucThan(palace.palaceElement, tEl);
        const moveNote = getMovingNote(chi, element, tChi, tEl);
        transformed = { chi: tChi, element: tEl, lucThan: tLucThan, note: moveNote };
      }

      return {
        pos,
        val,
        isYang,
        isMoving,
        lucThu,
        lucThan,
        chi,
        element,
        role: pos === palace.thePos ? "Thế" : pos === palace.ungPos ? "Ứng" : "",
        flags,
        phucThan: null,
        transformed
      };
    });

    // Tìm Phục Thần cho các Lục Thân bị khuyết trên Quẻ Chủ
    const presentLucThan = new Set(rows.map((r) => r.lucThan));
    const missingLucThan = ALL_LUC_THAN.filter((lt) => !presentLucThan.has(lt));
    if (missingLucThan.length > 0) {
      const pureCode = palace.palaceCode + palace.palaceCode;
      const pureBranches = getHexBranches(pureCode);
      pureBranches.forEach((pChi, idx) => {
        const pEl = CHI_ELEMENT[pChi];
        const pLt = getLucThan(palace.palaceElement, pEl);
        if (missingLucThan.includes(pLt)) {
          rows[idx].phucThan = { lucThan: pLt, chi: pChi, element: pEl };
        }
      });
    }

    const theRow = rows[palace.thePos - 1];
    const ungRow = rows[palace.ungPos - 1];
    const theUngRel = getTheUngRelation(theRow.element, ungRow.element);

    return { palace, specialType, hasMoving, theUngRel, rows };
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderCard(lines, primaryHex, transformedHex, lunarInfo) {
    const info = analyze(lines, lunarInfo);
    const { palace, specialType, hasMoving, theUngRel, rows } = info;

    let tbodyHtml = "";
    for (let i = 5; i >= 0; i--) {
      const r = rows[i];
      const barHtml = r.isYang
        ? `<span class="lh-bar-yang ${r.isMoving ? "moving" : ""}"></span>`
        : `<span class="lh-bar-yin ${r.isMoving ? "moving" : ""}"><i></i><i></i></span>`;
      const mark = r.isMoving ? (r.val === 9 ? "○" : "×") : "";
      const roleHtml = r.role
        ? `<span class="lh-role ${r.role === "Thế" ? "the" : "ung"}">${r.role}</span>`
        : "";

      const flagsHtml = r.flags
        .map((f) => `<span class="lh-tag ${f.cls}">${f.text}</span>`)
        .join("");

      const phucHtml = r.phucThan
        ? `<div class="lh-phuc">Phục: ${r.phucThan.lucThan} · ${r.phucThan.chi} ${r.phucThan.element}</div>`
        : "";

      let transCell = "";
      if (hasMoving) {
        if (r.transformed) {
          const noteHtml = r.transformed.note
            ? `<div class="lh-move-note">${r.transformed.note}</div>`
            : "";
          transCell = `
            <td class="lh-trans">
              <div><strong>${r.transformed.lucThan}</strong></div>
              <div class="lh-chi">${r.transformed.chi} ${r.transformed.element}</div>
              ${noteHtml}
            </td>`;
        } else {
          transCell = `<td class="lh-trans muted">—</td>`;
        }
      }

      tbodyHtml += `
        <tr class="${r.isMoving ? "lh-row-moving" : ""}">
          <td class="lh-beast">${esc(r.lucThu)}</td>
          <td class="lh-main">
            <div><strong>${r.lucThan}</strong> · <span class="lh-chi">${r.chi} ${r.element}</span> ${flagsHtml}</div>
            ${phucHtml}
          </td>
          <td class="lh-line">
            <div class="lh-line-wrap">
              <span class="lh-pos">H${r.pos}</span>
              ${barHtml}
              <span class="lh-mark">${mark}</span>
            </div>
            ${roleHtml}
          </td>
          ${transCell}
        </tr>`;
    }

    const specialBadge = specialType
      ? `<span class="meta-pill void">${specialType}</span>`
      : "";

    return `
      <div class="card luchao-card">
        <div class="journal-head">
          <h2 class="section-title" style="margin:0;">Bảng An quẻ Lục Hào</h2>
          <span class="small muted">Cung <strong>${palace.palaceName} (${palace.palaceElement})</strong></span>
        </div>

        <div class="lunar-meta-row" style="margin:8px 0 10px;">
          <span class="meta-pill">${palace.type}</span>
          ${specialBadge}
          <span class="meta-pill">Thế H${palace.thePos} · Ứng H${palace.ungPos} (${theUngRel})</span>
        </div>

        <div class="lh-table-wrap">
          <table class="lh-table">
            <thead>
              <tr>
                <th>Lục Thú</th>
                <th>Quẻ Chủ (${esc(primaryHex?.name || "")})</th>
                <th>Hào</th>
                ${hasMoving ? `<th>Biến (${esc(transformedHex?.name || "")})</th>` : ""}
              </tr>
            </thead>
            <tbody>${tbodyHtml}</tbody>
          </table>
        </div>

        <details class="lh-guide">
          <summary>Tra nhanh ký hiệu &amp; Dụng Thần Lục Hào</summary>
          <ul>
            <li><strong>Thế / Ứng:</strong> Thế là bản thân người hỏi; Ứng là đối phương, đối tác hoặc sự việc.</li>
            <li><strong>Phụ Mẫu:</strong> Giấy tờ, hợp đồng, bằng cấp, xe cộ, nhà cửa, cha mẹ, thầy cô.</li>
            <li><strong>Huynh Đệ:</strong> Anh em, bạn bè, đối thủ cạnh tranh, cản trở hoặc hao tiền.</li>
            <li><strong>Tử Tôn:</strong> Phúc đức, niềm vui, con cái, thuốc men/bác sĩ, nguồn sinh tài.</li>
            <li><strong>Thê Tài:</strong> Tiền bạc, lợi nhuận, tài sản, vợ/bạn gái (khi nam hỏi tình cảm).</li>
            <li><strong>Quan Quỷ:</strong> Công danh, sự nghiệp, cấp trên, pháp luật, áp lực hoặc bệnh tật.</li>
            <li><strong>Nhãn trạng thái:</strong> <em>Không</em> = Tuần Không (tạm trống rỗng); <em>Nhật xung</em> = ngày xung (mạnh thành Ám động, yếu thành Nhật phá); <em>Nguyệt phá</em> = bị tháng xung yếu; <em>Phục</em> = Phục Thần ẩn dưới hào khi Lục Thân bị khuyết.</li>
          </ul>
        </details>
      </div>`;
  }

  global.IChingLucHao = { analyze, renderCard };
})(window);
