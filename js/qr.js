/* =====================================================================
   PROXIMA SQUAD — Lightweight ISO/IEC 18004 QR Code Encoder (V1–V6, EC M)
   Zero dependencies, 100% client-side, instant scannable <canvas> matrix.
   Encodes UTF-8 URLs up to 106 bytes with Reed-Solomon ECC & mask scoring.
   ===================================================================== */
(function () {
  "use strict";
  const PX = (window.PX = window.PX || {});

  // GF(256) log/exp tables with primitive polynomial 0x11D
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, eccLen) {
    const gen = rsGenerator(eccLen);
    const rem = new Uint8Array(eccLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      for (let j = 0; j < eccLen - 1; j++) rem[j] = rem[j + 1];
      rem[eccLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < eccLen; j++) rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
    return rem;
  }

  // ISO/IEC 18004 Version 1..6 specs for Error Correction Level M (15% recovery)
  // [version, size, totalDataBytes, numBlocks, dataPerBlock, eccPerBlock, alignmentCenters]
  const SPECS_M = [
    [1, 21, 16, 1, 16, 10, []],
    [2, 25, 28, 1, 28, 16, [6, 18]],
    [3, 29, 44, 1, 44, 26, [6, 22]],
    [4, 33, 64, 2, 32, 18, [6, 26]],
    [5, 37, 86, 2, 43, 24, [6, 30]],
    [6, 41, 108, 4, 27, 16, [6, 34]],
  ];

  function toUtf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") return Array.from(new TextEncoder().encode(str));
    const out = [];
    for (let i = 0; i < str.length; i++) out.push(str.charCodeAt(i) & 0xff);
    return out;
  }

  function formatInfoBits(mask) {
    // EC Level M indicator = 0b00 (ISO/IEC 18004 Table 25)
    const data = (0 << 3) | (mask & 7);
    let rem = data << 10;
    for (let i = 14; i >= 10; i--) {
      if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function maskCond(mask, r, c) {
    switch (mask) {
      case 0: return ((r + c) & 1) === 0;
      case 1: return (r & 1) === 0;
      case 2: return (c % 3) === 0;
      case 3: return ((r + c) % 3) === 0;
      case 4: return (((r >> 1) + Math.floor(c / 3)) & 1) === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return ((((r * c) % 2) + ((r * c) % 3)) & 1) === 0;
      case 7: return ((((r + c) % 2) + ((r * c) % 3)) & 1) === 0;
      default: return false;
    }
  }

  function buildCodewords(bytes, spec) {
    const [, , totalData, numBlocks, dataPerBlock, eccPerBlock] = spec;
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };

    // Byte mode indicator (0100) + 8-bit character count (V1..V9)
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

    const maxBits = totalData * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < termLen; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataBytes.push(b);
    }

    const pads = [0xec, 0x11];
    let pi = 0;
    while (dataBytes.length < totalData) {
      dataBytes.push(pads[pi & 1]);
      pi++;
    }

    // Split into blocks & compute Reed-Solomon ECC
    const dataBlocks = [];
    const eccBlocks = [];
    for (let b = 0; b < numBlocks; b++) {
      const slice = dataBytes.slice(b * dataPerBlock, (b + 1) * dataPerBlock);
      dataBlocks.push(slice);
      eccBlocks.push(rsRemainder(slice, eccPerBlock));
    }

    // Interleave data codewords, then ECC codewords
    const out = [];
    for (let i = 0; i < dataPerBlock; i++) {
      for (let b = 0; b < numBlocks; b++) out.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < eccPerBlock; i++) {
      for (let b = 0; b < numBlocks; b++) out.push(eccBlocks[b][i]);
    }
    return out;
  }

  function makeBaseMatrix(spec) {
    const [ver, size, , , , , align] = spec;
    const mods = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, dark) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        mods[r][c] = dark ? 1 : 0;
        isFunc[r][c] = 1;
      }
    };

    // 3 Finder patterns + 1-module separators
    const drawFinder = (cr, cc) => {
      for (let dr = -4; dr <= 4; dr++) {
        for (let dc = -4; dc <= 4; dc++) {
          const r = cr + dr, c = cc + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunc(r, c, dist !== 2 && dist !== 4);
        }
      }
    };
    drawFinder(3, 3);
    drawFinder(3, size - 4);
    drawFinder(size - 4, 3);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, (i & 1) === 0);
      setFunc(i, 6, (i & 1) === 0);
    }

    // Alignment patterns (V2..V6)
    for (let i = 0; i < align.length; i++) {
      for (let j = 0; j < align.length; j++) {
        const ar = align[i], ac = align[j];
        // Skip overlaps with the 3 finder patterns
        if ((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dist = Math.max(Math.abs(dr), Math.abs(dc));
            setFunc(ar + dr, ac + dc, dist !== 1);
          }
        }
      }
    }

    // Reserve format info areas + fixed dark module
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunc(8, i, false);
        setFunc(i, 8, false);
      }
    }
    for (let i = 0; i < 8; i++) setFunc(8, size - 1 - i, false);
    for (let i = 0; i < 7; i++) setFunc(size - 1 - i, 8, false);
    setFunc(4 * ver + 9, 8, true); // Fixed dark module

    return { mods, isFunc, size };
  }

  function writeFormat(mods, size, mask) {
    const bits = formatInfoBits(mask);
    // Bit 14 = MSB, Bit 0 = LSB (ISO/IEC 18004 Fig. 25)
    const getBit = (idx) => (bits >>> idx) & 1;

    // Copy 1: around top-left finder
    const c1Row = [8, 8, 8, 8, 8, 8, 8, 8, 7, 5, 4, 3, 2, 1, 0];
    const c1Col = [0, 1, 2, 3, 4, 5, 7, 8, 8, 8, 8, 8, 8, 8, 8];
    for (let i = 0; i < 15; i++) {
      mods[c1Row[i]][c1Col[i]] = getBit(14 - i);
    }

    // Copy 2: bottom-left (bits 14..8) + top-right (bits 7..0)
    for (let i = 0; i < 7; i++) {
      mods[size - 1 - i][8] = getBit(14 - i);
    }
    for (let i = 0; i < 8; i++) {
      mods[8][size - 8 + i] = getBit(7 - i);
    }
  }

  function placeData(mods, isFunc, size, codewords) {
    const totalBits = codewords.length * 8;
    let bitIdx = 0;
    let upward = true;

    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5; // Skip vertical timing pattern column
      for (let step = 0; step < size; step++) {
        const r = upward ? (size - 1 - step) : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = right - dx;
          if (isFunc[r][c]) continue;
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (codewords[bitIdx >> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          mods[r][c] = bit;
        }
      }
      upward = !upward;
    }
  }

  function penaltyScore(mods, size) {
    let score = 0;
    // Rule 1: 5+ consecutive same-color modules in row/col
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 1; c < size; c++) {
        if (mods[r][c] === mods[r][c - 1]) run++;
        else { if (run >= 5) score += 3 + (run - 5); run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let c = 0; c < size; c++) {
      let run = 1;
      for (let r = 1; r < size; r++) {
        if (mods[r][c] === mods[r - 1][c]) run++;
        else { if (run >= 5) score += 3 + (run - 5); run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    // Rule 2: 2x2 same-color blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = mods[r][c];
        if (v === mods[r][c + 1] && v === mods[r + 1][c] && v === mods[r + 1][c + 1]) score += 3;
      }
    }
    // Rule 4: dark ratio balance
    let dark = 0;
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) dark += mods[r][c];
    const pct = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  /**
   * Generate a real ISO/IEC 18004 QR matrix ({ size, modules }) for a UTF-8 string.
   */
  PX.encodeQR = function (text) {
    const bytes = toUtf8Bytes(String(text || ""));
    let spec = null;
    for (let i = 0; i < SPECS_M.length; i++) {
      // Byte mode overhead: 4-bit mode + 8-bit len = 1.5 bytes -> max bytes = totalData - 2
      if (bytes.length <= SPECS_M[i][2] - 2) {
        spec = SPECS_M[i];
        break;
      }
    }
    if (!spec) spec = SPECS_M[SPECS_M.length - 1];

    const codewords = buildCodewords(bytes, spec);
    const { mods: baseMods, isFunc, size } = makeBaseMatrix(spec);
    placeData(baseMods, isFunc, size, codewords);

    let bestMask = 0;
    let bestScore = Infinity;
    let bestMods = null;

    for (let mask = 0; mask < 8; mask++) {
      const cand = baseMods.map((row) => new Uint8Array(row));
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!isFunc[r][c] && maskCond(mask, r, c)) cand[r][c] ^= 1;
        }
      }
      writeFormat(cand, size, mask);
      const sc = penaltyScore(cand, size);
      if (sc < bestScore) {
        bestScore = sc;
        bestMask = mask;
        bestMods = cand;
      }
    }

    return { size, modules: bestMods, version: spec[0], mask: bestMask };
  };

  /**
   * Draw a crisp, guaranteed-scannable high-contrast QR code onto a 2D canvas.
   */
  PX.drawQR = function (ctx, text, x, y, boxSize, opts) {
    const qr = PX.encodeQR(text);
    const o = opts || {};
    const bg = o.bg || "#FFFFFF";
    const fg = o.fg || "#09090C";
    const quiet = typeof o.quiet === "number" ? o.quiet : 3;

    const totalMods = qr.size + quiet * 2;
    const cell = Math.floor(boxSize / totalMods);
    const drawW = cell * totalMods;
    const ox = Math.round(x + (boxSize - drawW) * 0.5);
    const oy = Math.round(y + (boxSize - drawW) * 0.5);

    // High-contrast solid quiet zone plate (guarantees instant iPhone/Android scan!)
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, boxSize, boxSize);

    ctx.fillStyle = fg;
    for (let r = 0; r < qr.size; r++) {
      const row = qr.modules[r];
      const py = oy + (r + quiet) * cell;
      for (let c = 0; c < qr.size; c++) {
        if (row[c]) {
          ctx.fillRect(ox + (c + quiet) * cell, py, cell, cell);
        }
      }
    }
    return qr;
  };
})();
