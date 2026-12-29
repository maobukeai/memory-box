// Auto-generated from @memory-box/core via scripts/sync-mp-core.mjs. Do not edit directly.
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/utils.js
var require_utils = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/utils.js"(exports) {
    var toSJISFunction;
    var CODEWORDS_COUNT = [
      0,
      // Not used
      26,
      44,
      70,
      100,
      134,
      172,
      196,
      242,
      292,
      346,
      404,
      466,
      532,
      581,
      655,
      733,
      815,
      901,
      991,
      1085,
      1156,
      1258,
      1364,
      1474,
      1588,
      1706,
      1828,
      1921,
      2051,
      2185,
      2323,
      2465,
      2611,
      2761,
      2876,
      3034,
      3196,
      3362,
      3532,
      3706
    ];
    exports.getSymbolSize = function getSymbolSize(version) {
      if (!version) throw new Error('"version" cannot be null or undefined');
      if (version < 1 || version > 40) throw new Error('"version" should be in range from 1 to 40');
      return version * 4 + 17;
    };
    exports.getSymbolTotalCodewords = function getSymbolTotalCodewords(version) {
      return CODEWORDS_COUNT[version];
    };
    exports.getBCHDigit = function(data) {
      let digit = 0;
      while (data !== 0) {
        digit++;
        data >>>= 1;
      }
      return digit;
    };
    exports.setToSJISFunction = function setToSJISFunction(f) {
      if (typeof f !== "function") {
        throw new Error('"toSJISFunc" is not a valid function.');
      }
      toSJISFunction = f;
    };
    exports.isKanjiModeEnabled = function() {
      return typeof toSJISFunction !== "undefined";
    };
    exports.toSJIS = function toSJIS(kanji) {
      return toSJISFunction(kanji);
    };
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/error-correction-level.js
var require_error_correction_level = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/error-correction-level.js"(exports) {
    exports.L = { bit: 1 };
    exports.M = { bit: 0 };
    exports.Q = { bit: 3 };
    exports.H = { bit: 2 };
    function fromString(string) {
      if (typeof string !== "string") {
        throw new Error("Param is not a string");
      }
      const lcStr = string.toLowerCase();
      switch (lcStr) {
        case "l":
        case "low":
          return exports.L;
        case "m":
        case "medium":
          return exports.M;
        case "q":
        case "quartile":
          return exports.Q;
        case "h":
        case "high":
          return exports.H;
        default:
          throw new Error("Unknown EC Level: " + string);
      }
    }
    exports.isValid = function isValid(level) {
      return level && typeof level.bit !== "undefined" && level.bit >= 0 && level.bit < 4;
    };
    exports.from = function from(value, defaultValue) {
      if (exports.isValid(value)) {
        return value;
      }
      try {
        return fromString(value);
      } catch (e) {
        return defaultValue;
      }
    };
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/bit-buffer.js
var require_bit_buffer = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/bit-buffer.js"(exports, module2) {
    function BitBuffer() {
      this.buffer = [];
      this.length = 0;
    }
    BitBuffer.prototype = {
      get: function(index) {
        const bufIndex = Math.floor(index / 8);
        return (this.buffer[bufIndex] >>> 7 - index % 8 & 1) === 1;
      },
      put: function(num, length) {
        for (let i = 0; i < length; i++) {
          this.putBit((num >>> length - i - 1 & 1) === 1);
        }
      },
      getLengthInBits: function() {
        return this.length;
      },
      putBit: function(bit) {
        const bufIndex = Math.floor(this.length / 8);
        if (this.buffer.length <= bufIndex) {
          this.buffer.push(0);
        }
        if (bit) {
          this.buffer[bufIndex] |= 128 >>> this.length % 8;
        }
        this.length++;
      }
    };
    module2.exports = BitBuffer;
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/bit-matrix.js
var require_bit_matrix = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/bit-matrix.js"(exports, module2) {
    function BitMatrix(size) {
      if (!size || size < 1) {
        throw new Error("BitMatrix size must be defined and greater than 0");
      }
      this.size = size;
      this.data = new Uint8Array(size * size);
      this.reservedBit = new Uint8Array(size * size);
    }
    BitMatrix.prototype.set = function(row, col, value, reserved) {
      const index = row * this.size + col;
      this.data[index] = value;
      if (reserved) this.reservedBit[index] = true;
    };
    BitMatrix.prototype.get = function(row, col) {
      return this.data[row * this.size + col];
    };
    BitMatrix.prototype.xor = function(row, col, value) {
      this.data[row * this.size + col] ^= value;
    };
    BitMatrix.prototype.isReserved = function(row, col) {
      return this.reservedBit[row * this.size + col];
    };
    module2.exports = BitMatrix;
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/alignment-pattern.js
var require_alignment_pattern = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/alignment-pattern.js"(exports) {
    var getSymbolSize = require_utils().getSymbolSize;
    exports.getRowColCoords = function getRowColCoords(version) {
      if (version === 1) return [];
      const posCount = Math.floor(version / 7) + 2;
      const size = getSymbolSize(version);
      const intervals = size === 145 ? 26 : Math.ceil((size - 13) / (2 * posCount - 2)) * 2;
      const positions = [size - 7];
      for (let i = 1; i < posCount - 1; i++) {
        positions[i] = positions[i - 1] - intervals;
      }
      positions.push(6);
      return positions.reverse();
    };
    exports.getPositions = function getPositions(version) {
      const coords = [];
      const pos = exports.getRowColCoords(version);
      const posLength = pos.length;
      for (let i = 0; i < posLength; i++) {
        for (let j = 0; j < posLength; j++) {
          if (i === 0 && j === 0 || // top-left
          i === 0 && j === posLength - 1 || // bottom-left
          i === posLength - 1 && j === 0) {
            continue;
          }
          coords.push([pos[i], pos[j]]);
        }
      }
      return coords;
    };
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/finder-pattern.js
var require_finder_pattern = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/finder-pattern.js"(exports) {
    var getSymbolSize = require_utils().getSymbolSize;
    var FINDER_PATTERN_SIZE = 7;
    exports.getPositions = function getPositions(version) {
      const size = getSymbolSize(version);
      return [
        // top-left
        [0, 0],
        // top-right
        [size - FINDER_PATTERN_SIZE, 0],
        // bottom-left
        [0, size - FINDER_PATTERN_SIZE]
      ];
    };
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/mask-pattern.js
var require_mask_pattern = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/mask-pattern.js"(exports) {
    exports.Patterns = {
      PATTERN000: 0,
      PATTERN001: 1,
      PATTERN010: 2,
      PATTERN011: 3,
      PATTERN100: 4,
      PATTERN101: 5,
      PATTERN110: 6,
      PATTERN111: 7
    };
    var PenaltyScores = {
      N1: 3,
      N2: 3,
      N3: 40,
      N4: 10
    };
    exports.isValid = function isValid(mask) {
      return mask != null && mask !== "" && !isNaN(mask) && mask >= 0 && mask <= 7;
    };
    exports.from = function from(value) {
      return exports.isValid(value) ? parseInt(value, 10) : void 0;
    };
    exports.getPenaltyN1 = function getPenaltyN1(data) {
      const size = data.size;
      let points = 0;
      let sameCountCol = 0;
      let sameCountRow = 0;
      let lastCol = null;
      let lastRow = null;
      for (let row = 0; row < size; row++) {
        sameCountCol = sameCountRow = 0;
        lastCol = lastRow = null;
        for (let col = 0; col < size; col++) {
          let module3 = data.get(row, col);
          if (module3 === lastCol) {
            sameCountCol++;
          } else {
            if (sameCountCol >= 5) points += PenaltyScores.N1 + (sameCountCol - 5);
            lastCol = module3;
            sameCountCol = 1;
          }
          module3 = data.get(col, row);
          if (module3 === lastRow) {
            sameCountRow++;
          } else {
            if (sameCountRow >= 5) points += PenaltyScores.N1 + (sameCountRow - 5);
            lastRow = module3;
            sameCountRow = 1;
          }
        }
        if (sameCountCol >= 5) points += PenaltyScores.N1 + (sameCountCol - 5);
        if (sameCountRow >= 5) points += PenaltyScores.N1 + (sameCountRow - 5);
      }
      return points;
    };
    exports.getPenaltyN2 = function getPenaltyN2(data) {
      const size = data.size;
      let points = 0;
      for (let row = 0; row < size - 1; row++) {
        for (let col = 0; col < size - 1; col++) {
          const last = data.get(row, col) + data.get(row, col + 1) + data.get(row + 1, col) + data.get(row + 1, col + 1);
          if (last === 4 || last === 0) points++;
        }
      }
      return points * PenaltyScores.N2;
    };
    exports.getPenaltyN3 = function getPenaltyN3(data) {
      const size = data.size;
      let points = 0;
      let bitsCol = 0;
      let bitsRow = 0;
      for (let row = 0; row < size; row++) {
        bitsCol = bitsRow = 0;
        for (let col = 0; col < size; col++) {
          bitsCol = bitsCol << 1 & 2047 | data.get(row, col);
          if (col >= 10 && (bitsCol === 1488 || bitsCol === 93)) points++;
          bitsRow = bitsRow << 1 & 2047 | data.get(col, row);
          if (col >= 10 && (bitsRow === 1488 || bitsRow === 93)) points++;
        }
      }
      return points * PenaltyScores.N3;
    };
    exports.getPenaltyN4 = function getPenaltyN4(data) {
      let darkCount = 0;
      const modulesCount = data.data.length;
      for (let i = 0; i < modulesCount; i++) darkCount += data.data[i];
      const k = Math.abs(Math.ceil(darkCount * 100 / modulesCount / 5) - 10);
      return k * PenaltyScores.N4;
    };
    function getMaskAt(maskPattern, i, j) {
      switch (maskPattern) {
        case exports.Patterns.PATTERN000:
          return (i + j) % 2 === 0;
        case exports.Patterns.PATTERN001:
          return i % 2 === 0;
        case exports.Patterns.PATTERN010:
          return j % 3 === 0;
        case exports.Patterns.PATTERN011:
          return (i + j) % 3 === 0;
        case exports.Patterns.PATTERN100:
          return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0;
        case exports.Patterns.PATTERN101:
          return i * j % 2 + i * j % 3 === 0;
        case exports.Patterns.PATTERN110:
          return (i * j % 2 + i * j % 3) % 2 === 0;
        case exports.Patterns.PATTERN111:
          return (i * j % 3 + (i + j) % 2) % 2 === 0;
        default:
          throw new Error("bad maskPattern:" + maskPattern);
      }
    }
    exports.applyMask = function applyMask(pattern, data) {
      const size = data.size;
      for (let col = 0; col < size; col++) {
        for (let row = 0; row < size; row++) {
          if (data.isReserved(row, col)) continue;
          data.xor(row, col, getMaskAt(pattern, row, col));
        }
      }
    };
    exports.getBestMask = function getBestMask(data, setupFormatFunc) {
      const numPatterns = Object.keys(exports.Patterns).length;
      let bestPattern = 0;
      let lowerPenalty = Infinity;
      for (let p = 0; p < numPatterns; p++) {
        setupFormatFunc(p);
        exports.applyMask(p, data);
        const penalty = exports.getPenaltyN1(data) + exports.getPenaltyN2(data) + exports.getPenaltyN3(data) + exports.getPenaltyN4(data);
        exports.applyMask(p, data);
        if (penalty < lowerPenalty) {
          lowerPenalty = penalty;
          bestPattern = p;
        }
      }
      return bestPattern;
    };
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/error-correction-code.js
var require_error_correction_code = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/error-correction-code.js"(exports) {
    var ECLevel = require_error_correction_level();
    var EC_BLOCKS_TABLE = [
      // L  M  Q  H
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      2,
      2,
      1,
      2,
      2,
      4,
      1,
      2,
      4,
      4,
      2,
      4,
      4,
      4,
      2,
      4,
      6,
      5,
      2,
      4,
      6,
      6,
      2,
      5,
      8,
      8,
      4,
      5,
      8,
      8,
      4,
      5,
      8,
      11,
      4,
      8,
      10,
      11,
      4,
      9,
      12,
      16,
      4,
      9,
      16,
      16,
      6,
      10,
      12,
      18,
      6,
      10,
      17,
      16,
      6,
      11,
      16,
      19,
      6,
      13,
      18,
      21,
      7,
      14,
      21,
      25,
      8,
      16,
      20,
      25,
      8,
      17,
      23,
      25,
      9,
      17,
      23,
      34,
      9,
      18,
      25,
      30,
      10,
      20,
      27,
      32,
      12,
      21,
      29,
      35,
      12,
      23,
      34,
      37,
      12,
      25,
      34,
      40,
      13,
      26,
      35,
      42,
      14,
      28,
      38,
      45,
      15,
      29,
      40,
      48,
      16,
      31,
      43,
      51,
      17,
      33,
      45,
      54,
      18,
      35,
      48,
      57,
      19,
      37,
      51,
      60,
      19,
      38,
      53,
      63,
      20,
      40,
      56,
      66,
      21,
      43,
      59,
      70,
      22,
      45,
      62,
      74,
      24,
      47,
      65,
      77,
      25,
      49,
      68,
      81
    ];
    var EC_CODEWORDS_TABLE = [
      // L  M  Q  H
      7,
      10,
      13,
      17,
      10,
      16,
      22,
      28,
      15,
      26,
      36,
      44,
      20,
      36,
      52,
      64,
      26,
      48,
      72,
      88,
      36,
      64,
      96,
      112,
      40,
      72,
      108,
      130,
      48,
      88,
      132,
      156,
      60,
      110,
      160,
      192,
      72,
      130,
      192,
      224,
      80,
      150,
      224,
      264,
      96,
      176,
      260,
      308,
      104,
      198,
      288,
      352,
      120,
      216,
      320,
      384,
      132,
      240,
      360,
      432,
      144,
      280,
      408,
      480,
      168,
      308,
      448,
      532,
      180,
      338,
      504,
      588,
      196,
      364,
      546,
      650,
      224,
      416,
      600,
      700,
      224,
      442,
      644,
      750,
      252,
      476,
      690,
      816,
      270,
      504,
      750,
      900,
      300,
      560,
      810,
      960,
      312,
      588,
      870,
      1050,
      336,
      644,
      952,
      1110,
      360,
      700,
      1020,
      1200,
      390,
      728,
      1050,
      1260,
      420,
      784,
      1140,
      1350,
      450,
      812,
      1200,
      1440,
      480,
      868,
      1290,
      1530,
      510,
      924,
      1350,
      1620,
      540,
      980,
      1440,
      1710,
      570,
      1036,
      1530,
      1800,
      570,
      1064,
      1590,
      1890,
      600,
      1120,
      1680,
      1980,
      630,
      1204,
      1770,
      2100,
      660,
      1260,
      1860,
      2220,
      720,
      1316,
      1950,
      2310,
      750,
      1372,
      2040,
      2430
    ];
    exports.getBlocksCount = function getBlocksCount(version, errorCorrectionLevel) {
      switch (errorCorrectionLevel) {
        case ECLevel.L:
          return EC_BLOCKS_TABLE[(version - 1) * 4 + 0];
        case ECLevel.M:
          return EC_BLOCKS_TABLE[(version - 1) * 4 + 1];
        case ECLevel.Q:
          return EC_BLOCKS_TABLE[(version - 1) * 4 + 2];
        case ECLevel.H:
          return EC_BLOCKS_TABLE[(version - 1) * 4 + 3];
        default:
          return void 0;
      }
    };
    exports.getTotalCodewordsCount = function getTotalCodewordsCount(version, errorCorrectionLevel) {
      switch (errorCorrectionLevel) {
        case ECLevel.L:
          return EC_CODEWORDS_TABLE[(version - 1) * 4 + 0];
        case ECLevel.M:
          return EC_CODEWORDS_TABLE[(version - 1) * 4 + 1];
        case ECLevel.Q:
          return EC_CODEWORDS_TABLE[(version - 1) * 4 + 2];
        case ECLevel.H:
          return EC_CODEWORDS_TABLE[(version - 1) * 4 + 3];
        default:
          return void 0;
      }
    };
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/galois-field.js
var require_galois_field = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/galois-field.js"(exports) {
    var EXP_TABLE = new Uint8Array(512);
    var LOG_TABLE = new Uint8Array(256);
    (function initTables() {
      let x = 1;
      for (let i = 0; i < 255; i++) {
        EXP_TABLE[i] = x;
        LOG_TABLE[x] = i;
        x <<= 1;
        if (x & 256) {
          x ^= 285;
        }
      }
      for (let i = 255; i < 512; i++) {
        EXP_TABLE[i] = EXP_TABLE[i - 255];
      }
    })();
    exports.log = function log(n) {
      if (n < 1) throw new Error("log(" + n + ")");
      return LOG_TABLE[n];
    };
    exports.exp = function exp(n) {
      return EXP_TABLE[n];
    };
    exports.mul = function mul(x, y) {
      if (x === 0 || y === 0) return 0;
      return EXP_TABLE[LOG_TABLE[x] + LOG_TABLE[y]];
    };
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/polynomial.js
var require_polynomial = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/polynomial.js"(exports) {
    var GF = require_galois_field();
    exports.mul = function mul(p1, p2) {
      const coeff = new Uint8Array(p1.length + p2.length - 1);
      for (let i = 0; i < p1.length; i++) {
        for (let j = 0; j < p2.length; j++) {
          coeff[i + j] ^= GF.mul(p1[i], p2[j]);
        }
      }
      return coeff;
    };
    exports.mod = function mod(divident, divisor) {
      let result = new Uint8Array(divident);
      while (result.length - divisor.length >= 0) {
        const coeff = result[0];
        for (let i = 0; i < divisor.length; i++) {
          result[i] ^= GF.mul(divisor[i], coeff);
        }
        let offset = 0;
        while (offset < result.length && result[offset] === 0) offset++;
        result = result.slice(offset);
      }
      return result;
    };
    exports.generateECPolynomial = function generateECPolynomial(degree) {
      let poly = new Uint8Array([1]);
      for (let i = 0; i < degree; i++) {
        poly = exports.mul(poly, new Uint8Array([1, GF.exp(i)]));
      }
      return poly;
    };
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/reed-solomon-encoder.js
var require_reed_solomon_encoder = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/reed-solomon-encoder.js"(exports, module2) {
    var Polynomial = require_polynomial();
    function ReedSolomonEncoder(degree) {
      this.genPoly = void 0;
      this.degree = degree;
      if (this.degree) this.initialize(this.degree);
    }
    ReedSolomonEncoder.prototype.initialize = function initialize(degree) {
      this.degree = degree;
      this.genPoly = Polynomial.generateECPolynomial(this.degree);
    };
    ReedSolomonEncoder.prototype.encode = function encode(data) {
      if (!this.genPoly) {
        throw new Error("Encoder not initialized");
      }
      const paddedData = new Uint8Array(data.length + this.degree);
      paddedData.set(data);
      const remainder = Polynomial.mod(paddedData, this.genPoly);
      const start = this.degree - remainder.length;
      if (start > 0) {
        const buff = new Uint8Array(this.degree);
        buff.set(remainder, start);
        return buff;
      }
      return remainder;
    };
    module2.exports = ReedSolomonEncoder;
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/version-check.js
var require_version_check = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/version-check.js"(exports) {
    exports.isValid = function isValid(version) {
      return !isNaN(version) && version >= 1 && version <= 40;
    };
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/regex.js
var require_regex = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/regex.js"(exports) {
    var numeric = "[0-9]+";
    var alphanumeric = "[A-Z $%*+\\-./:]+";
    var kanji = "(?:[u3000-u303F]|[u3040-u309F]|[u30A0-u30FF]|[uFF00-uFFEF]|[u4E00-u9FAF]|[u2605-u2606]|[u2190-u2195]|u203B|[u2010u2015u2018u2019u2025u2026u201Cu201Du2225u2260]|[u0391-u0451]|[u00A7u00A8u00B1u00B4u00D7u00F7])+";
    kanji = kanji.replace(/u/g, "\\u");
    var byte = "(?:(?![A-Z0-9 $%*+\\-./:]|" + kanji + ")(?:.|[\r\n]))+";
    exports.KANJI = new RegExp(kanji, "g");
    exports.BYTE_KANJI = new RegExp("[^A-Z0-9 $%*+\\-./:]+", "g");
    exports.BYTE = new RegExp(byte, "g");
    exports.NUMERIC = new RegExp(numeric, "g");
    exports.ALPHANUMERIC = new RegExp(alphanumeric, "g");
    var TEST_KANJI = new RegExp("^" + kanji + "$");
    var TEST_NUMERIC = new RegExp("^" + numeric + "$");
    var TEST_ALPHANUMERIC = new RegExp("^[A-Z0-9 $%*+\\-./:]+$");
    exports.testKanji = function testKanji(str) {
      return TEST_KANJI.test(str);
    };
    exports.testNumeric = function testNumeric(str) {
      return TEST_NUMERIC.test(str);
    };
    exports.testAlphanumeric = function testAlphanumeric(str) {
      return TEST_ALPHANUMERIC.test(str);
    };
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/mode.js
var require_mode = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/mode.js"(exports) {
    var VersionCheck = require_version_check();
    var Regex = require_regex();
    exports.NUMERIC = {
      id: "Numeric",
      bit: 1 << 0,
      ccBits: [10, 12, 14]
    };
    exports.ALPHANUMERIC = {
      id: "Alphanumeric",
      bit: 1 << 1,
      ccBits: [9, 11, 13]
    };
    exports.BYTE = {
      id: "Byte",
      bit: 1 << 2,
      ccBits: [8, 16, 16]
    };
    exports.KANJI = {
      id: "Kanji",
      bit: 1 << 3,
      ccBits: [8, 10, 12]
    };
    exports.MIXED = {
      bit: -1
    };
    exports.getCharCountIndicator = function getCharCountIndicator(mode, version) {
      if (!mode.ccBits) throw new Error("Invalid mode: " + mode);
      if (!VersionCheck.isValid(version)) {
        throw new Error("Invalid version: " + version);
      }
      if (version >= 1 && version < 10) return mode.ccBits[0];
      else if (version < 27) return mode.ccBits[1];
      return mode.ccBits[2];
    };
    exports.getBestModeForData = function getBestModeForData(dataStr) {
      if (Regex.testNumeric(dataStr)) return exports.NUMERIC;
      else if (Regex.testAlphanumeric(dataStr)) return exports.ALPHANUMERIC;
      else if (Regex.testKanji(dataStr)) return exports.KANJI;
      else return exports.BYTE;
    };
    exports.toString = function toString(mode) {
      if (mode && mode.id) return mode.id;
      throw new Error("Invalid mode");
    };
    exports.isValid = function isValid(mode) {
      return mode && mode.bit && mode.ccBits;
    };
    function fromString(string) {
      if (typeof string !== "string") {
        throw new Error("Param is not a string");
      }
      const lcStr = string.toLowerCase();
      switch (lcStr) {
        case "numeric":
          return exports.NUMERIC;
        case "alphanumeric":
          return exports.ALPHANUMERIC;
        case "kanji":
          return exports.KANJI;
        case "byte":
          return exports.BYTE;
        default:
          throw new Error("Unknown mode: " + string);
      }
    }
    exports.from = function from(value, defaultValue) {
      if (exports.isValid(value)) {
        return value;
      }
      try {
        return fromString(value);
      } catch (e) {
        return defaultValue;
      }
    };
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/version.js
var require_version = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/version.js"(exports) {
    var Utils = require_utils();
    var ECCode = require_error_correction_code();
    var ECLevel = require_error_correction_level();
    var Mode = require_mode();
    var VersionCheck = require_version_check();
    var G18 = 1 << 12 | 1 << 11 | 1 << 10 | 1 << 9 | 1 << 8 | 1 << 5 | 1 << 2 | 1 << 0;
    var G18_BCH = Utils.getBCHDigit(G18);
    function getBestVersionForDataLength(mode, length, errorCorrectionLevel) {
      for (let currentVersion = 1; currentVersion <= 40; currentVersion++) {
        if (length <= exports.getCapacity(currentVersion, errorCorrectionLevel, mode)) {
          return currentVersion;
        }
      }
      return void 0;
    }
    function getReservedBitsCount(mode, version) {
      return Mode.getCharCountIndicator(mode, version) + 4;
    }
    function getTotalBitsFromDataArray(segments, version) {
      let totalBits = 0;
      segments.forEach(function(data) {
        const reservedBits = getReservedBitsCount(data.mode, version);
        totalBits += reservedBits + data.getBitsLength();
      });
      return totalBits;
    }
    function getBestVersionForMixedData(segments, errorCorrectionLevel) {
      for (let currentVersion = 1; currentVersion <= 40; currentVersion++) {
        const length = getTotalBitsFromDataArray(segments, currentVersion);
        if (length <= exports.getCapacity(currentVersion, errorCorrectionLevel, Mode.MIXED)) {
          return currentVersion;
        }
      }
      return void 0;
    }
    exports.from = function from(value, defaultValue) {
      if (VersionCheck.isValid(value)) {
        return parseInt(value, 10);
      }
      return defaultValue;
    };
    exports.getCapacity = function getCapacity(version, errorCorrectionLevel, mode) {
      if (!VersionCheck.isValid(version)) {
        throw new Error("Invalid QR Code version");
      }
      if (typeof mode === "undefined") mode = Mode.BYTE;
      const totalCodewords = Utils.getSymbolTotalCodewords(version);
      const ecTotalCodewords = ECCode.getTotalCodewordsCount(version, errorCorrectionLevel);
      const dataTotalCodewordsBits = (totalCodewords - ecTotalCodewords) * 8;
      if (mode === Mode.MIXED) return dataTotalCodewordsBits;
      const usableBits = dataTotalCodewordsBits - getReservedBitsCount(mode, version);
      switch (mode) {
        case Mode.NUMERIC:
          return Math.floor(usableBits / 10 * 3);
        case Mode.ALPHANUMERIC:
          return Math.floor(usableBits / 11 * 2);
        case Mode.KANJI:
          return Math.floor(usableBits / 13);
        case Mode.BYTE:
        default:
          return Math.floor(usableBits / 8);
      }
    };
    exports.getBestVersionForData = function getBestVersionForData(data, errorCorrectionLevel) {
      let seg;
      const ecl = ECLevel.from(errorCorrectionLevel, ECLevel.M);
      if (Array.isArray(data)) {
        if (data.length > 1) {
          return getBestVersionForMixedData(data, ecl);
        }
        if (data.length === 0) {
          return 1;
        }
        seg = data[0];
      } else {
        seg = data;
      }
      return getBestVersionForDataLength(seg.mode, seg.getLength(), ecl);
    };
    exports.getEncodedBits = function getEncodedBits(version) {
      if (!VersionCheck.isValid(version) || version < 7) {
        throw new Error("Invalid QR Code version");
      }
      let d = version << 12;
      while (Utils.getBCHDigit(d) - G18_BCH >= 0) {
        d ^= G18 << Utils.getBCHDigit(d) - G18_BCH;
      }
      return version << 12 | d;
    };
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/format-info.js
var require_format_info = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/format-info.js"(exports) {
    var Utils = require_utils();
    var G15 = 1 << 10 | 1 << 8 | 1 << 5 | 1 << 4 | 1 << 2 | 1 << 1 | 1 << 0;
    var G15_MASK = 1 << 14 | 1 << 12 | 1 << 10 | 1 << 4 | 1 << 1;
    var G15_BCH = Utils.getBCHDigit(G15);
    exports.getEncodedBits = function getEncodedBits(errorCorrectionLevel, mask) {
      const data = errorCorrectionLevel.bit << 3 | mask;
      let d = data << 10;
      while (Utils.getBCHDigit(d) - G15_BCH >= 0) {
        d ^= G15 << Utils.getBCHDigit(d) - G15_BCH;
      }
      return (data << 10 | d) ^ G15_MASK;
    };
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/numeric-data.js
var require_numeric_data = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/numeric-data.js"(exports, module2) {
    var Mode = require_mode();
    function NumericData(data) {
      this.mode = Mode.NUMERIC;
      this.data = data.toString();
    }
    NumericData.getBitsLength = function getBitsLength(length) {
      return 10 * Math.floor(length / 3) + (length % 3 ? length % 3 * 3 + 1 : 0);
    };
    NumericData.prototype.getLength = function getLength() {
      return this.data.length;
    };
    NumericData.prototype.getBitsLength = function getBitsLength() {
      return NumericData.getBitsLength(this.data.length);
    };
    NumericData.prototype.write = function write(bitBuffer) {
      let i, group, value;
      for (i = 0; i + 3 <= this.data.length; i += 3) {
        group = this.data.substr(i, 3);
        value = parseInt(group, 10);
        bitBuffer.put(value, 10);
      }
      const remainingNum = this.data.length - i;
      if (remainingNum > 0) {
        group = this.data.substr(i);
        value = parseInt(group, 10);
        bitBuffer.put(value, remainingNum * 3 + 1);
      }
    };
    module2.exports = NumericData;
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/alphanumeric-data.js
var require_alphanumeric_data = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/alphanumeric-data.js"(exports, module2) {
    var Mode = require_mode();
    var ALPHA_NUM_CHARS = [
      "0",
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "A",
      "B",
      "C",
      "D",
      "E",
      "F",
      "G",
      "H",
      "I",
      "J",
      "K",
      "L",
      "M",
      "N",
      "O",
      "P",
      "Q",
      "R",
      "S",
      "T",
      "U",
      "V",
      "W",
      "X",
      "Y",
      "Z",
      " ",
      "$",
      "%",
      "*",
      "+",
      "-",
      ".",
      "/",
      ":"
    ];
    function AlphanumericData(data) {
      this.mode = Mode.ALPHANUMERIC;
      this.data = data;
    }
    AlphanumericData.getBitsLength = function getBitsLength(length) {
      return 11 * Math.floor(length / 2) + 6 * (length % 2);
    };
    AlphanumericData.prototype.getLength = function getLength() {
      return this.data.length;
    };
    AlphanumericData.prototype.getBitsLength = function getBitsLength() {
      return AlphanumericData.getBitsLength(this.data.length);
    };
    AlphanumericData.prototype.write = function write(bitBuffer) {
      let i;
      for (i = 0; i + 2 <= this.data.length; i += 2) {
        let value = ALPHA_NUM_CHARS.indexOf(this.data[i]) * 45;
        value += ALPHA_NUM_CHARS.indexOf(this.data[i + 1]);
        bitBuffer.put(value, 11);
      }
      if (this.data.length % 2) {
        bitBuffer.put(ALPHA_NUM_CHARS.indexOf(this.data[i]), 6);
      }
    };
    module2.exports = AlphanumericData;
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/byte-data.js
var require_byte_data = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/byte-data.js"(exports, module2) {
    var Mode = require_mode();
    function ByteData(data) {
      this.mode = Mode.BYTE;
      if (typeof data === "string") {
        this.data = new TextEncoder().encode(data);
      } else {
        this.data = new Uint8Array(data);
      }
    }
    ByteData.getBitsLength = function getBitsLength(length) {
      return length * 8;
    };
    ByteData.prototype.getLength = function getLength() {
      return this.data.length;
    };
    ByteData.prototype.getBitsLength = function getBitsLength() {
      return ByteData.getBitsLength(this.data.length);
    };
    ByteData.prototype.write = function(bitBuffer) {
      for (let i = 0, l = this.data.length; i < l; i++) {
        bitBuffer.put(this.data[i], 8);
      }
    };
    module2.exports = ByteData;
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/kanji-data.js
var require_kanji_data = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/kanji-data.js"(exports, module2) {
    var Mode = require_mode();
    var Utils = require_utils();
    function KanjiData(data) {
      this.mode = Mode.KANJI;
      this.data = data;
    }
    KanjiData.getBitsLength = function getBitsLength(length) {
      return length * 13;
    };
    KanjiData.prototype.getLength = function getLength() {
      return this.data.length;
    };
    KanjiData.prototype.getBitsLength = function getBitsLength() {
      return KanjiData.getBitsLength(this.data.length);
    };
    KanjiData.prototype.write = function(bitBuffer) {
      let i;
      for (i = 0; i < this.data.length; i++) {
        let value = Utils.toSJIS(this.data[i]);
        if (value >= 33088 && value <= 40956) {
          value -= 33088;
        } else if (value >= 57408 && value <= 60351) {
          value -= 49472;
        } else {
          throw new Error(
            "Invalid SJIS character: " + this.data[i] + "\nMake sure your charset is UTF-8"
          );
        }
        value = (value >>> 8 & 255) * 192 + (value & 255);
        bitBuffer.put(value, 13);
      }
    };
    module2.exports = KanjiData;
  }
});

// ../../node_modules/.pnpm/dijkstrajs@1.0.3/node_modules/dijkstrajs/dijkstra.js
var require_dijkstra = __commonJS({
  "../../node_modules/.pnpm/dijkstrajs@1.0.3/node_modules/dijkstrajs/dijkstra.js"(exports, module2) {
    "use strict";
    var dijkstra = {
      single_source_shortest_paths: function(graph, s, d) {
        var predecessors = {};
        var costs = {};
        costs[s] = 0;
        var open = dijkstra.PriorityQueue.make();
        open.push(s, 0);
        var closest, u, v, cost_of_s_to_u, adjacent_nodes, cost_of_e, cost_of_s_to_u_plus_cost_of_e, cost_of_s_to_v, first_visit;
        while (!open.empty()) {
          closest = open.pop();
          u = closest.value;
          cost_of_s_to_u = closest.cost;
          adjacent_nodes = graph[u] || {};
          for (v in adjacent_nodes) {
            if (adjacent_nodes.hasOwnProperty(v)) {
              cost_of_e = adjacent_nodes[v];
              cost_of_s_to_u_plus_cost_of_e = cost_of_s_to_u + cost_of_e;
              cost_of_s_to_v = costs[v];
              first_visit = typeof costs[v] === "undefined";
              if (first_visit || cost_of_s_to_v > cost_of_s_to_u_plus_cost_of_e) {
                costs[v] = cost_of_s_to_u_plus_cost_of_e;
                open.push(v, cost_of_s_to_u_plus_cost_of_e);
                predecessors[v] = u;
              }
            }
          }
        }
        if (typeof d !== "undefined" && typeof costs[d] === "undefined") {
          var msg = ["Could not find a path from ", s, " to ", d, "."].join("");
          throw new Error(msg);
        }
        return predecessors;
      },
      extract_shortest_path_from_predecessor_list: function(predecessors, d) {
        var nodes = [];
        var u = d;
        var predecessor;
        while (u) {
          nodes.push(u);
          predecessor = predecessors[u];
          u = predecessors[u];
        }
        nodes.reverse();
        return nodes;
      },
      find_path: function(graph, s, d) {
        var predecessors = dijkstra.single_source_shortest_paths(graph, s, d);
        return dijkstra.extract_shortest_path_from_predecessor_list(
          predecessors,
          d
        );
      },
      /**
       * A very naive priority queue implementation.
       */
      PriorityQueue: {
        make: function(opts) {
          var T = dijkstra.PriorityQueue, t = {}, key;
          opts = opts || {};
          for (key in T) {
            if (T.hasOwnProperty(key)) {
              t[key] = T[key];
            }
          }
          t.queue = [];
          t.sorter = opts.sorter || T.default_sorter;
          return t;
        },
        default_sorter: function(a, b) {
          return a.cost - b.cost;
        },
        /**
         * Add a new item to the queue and ensure the highest priority element
         * is at the front of the queue.
         */
        push: function(value, cost) {
          var item = { value, cost };
          this.queue.push(item);
          this.queue.sort(this.sorter);
        },
        /**
         * Return the highest priority element in the queue.
         */
        pop: function() {
          return this.queue.shift();
        },
        empty: function() {
          return this.queue.length === 0;
        }
      }
    };
    if (typeof module2 !== "undefined") {
      module2.exports = dijkstra;
    }
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/segments.js
var require_segments = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/segments.js"(exports) {
    var Mode = require_mode();
    var NumericData = require_numeric_data();
    var AlphanumericData = require_alphanumeric_data();
    var ByteData = require_byte_data();
    var KanjiData = require_kanji_data();
    var Regex = require_regex();
    var Utils = require_utils();
    var dijkstra = require_dijkstra();
    function getStringByteLength(str) {
      return unescape(encodeURIComponent(str)).length;
    }
    function getSegments(regex, mode, str) {
      const segments = [];
      let result;
      while ((result = regex.exec(str)) !== null) {
        segments.push({
          data: result[0],
          index: result.index,
          mode,
          length: result[0].length
        });
      }
      return segments;
    }
    function getSegmentsFromString(dataStr) {
      const numSegs = getSegments(Regex.NUMERIC, Mode.NUMERIC, dataStr);
      const alphaNumSegs = getSegments(Regex.ALPHANUMERIC, Mode.ALPHANUMERIC, dataStr);
      let byteSegs;
      let kanjiSegs;
      if (Utils.isKanjiModeEnabled()) {
        byteSegs = getSegments(Regex.BYTE, Mode.BYTE, dataStr);
        kanjiSegs = getSegments(Regex.KANJI, Mode.KANJI, dataStr);
      } else {
        byteSegs = getSegments(Regex.BYTE_KANJI, Mode.BYTE, dataStr);
        kanjiSegs = [];
      }
      const segs = numSegs.concat(alphaNumSegs, byteSegs, kanjiSegs);
      return segs.sort(function(s1, s2) {
        return s1.index - s2.index;
      }).map(function(obj) {
        return {
          data: obj.data,
          mode: obj.mode,
          length: obj.length
        };
      });
    }
    function getSegmentBitsLength(length, mode) {
      switch (mode) {
        case Mode.NUMERIC:
          return NumericData.getBitsLength(length);
        case Mode.ALPHANUMERIC:
          return AlphanumericData.getBitsLength(length);
        case Mode.KANJI:
          return KanjiData.getBitsLength(length);
        case Mode.BYTE:
          return ByteData.getBitsLength(length);
      }
    }
    function mergeSegments(segs) {
      return segs.reduce(function(acc, curr) {
        const prevSeg = acc.length - 1 >= 0 ? acc[acc.length - 1] : null;
        if (prevSeg && prevSeg.mode === curr.mode) {
          acc[acc.length - 1].data += curr.data;
          return acc;
        }
        acc.push(curr);
        return acc;
      }, []);
    }
    function buildNodes(segs) {
      const nodes = [];
      for (let i = 0; i < segs.length; i++) {
        const seg = segs[i];
        switch (seg.mode) {
          case Mode.NUMERIC:
            nodes.push([
              seg,
              { data: seg.data, mode: Mode.ALPHANUMERIC, length: seg.length },
              { data: seg.data, mode: Mode.BYTE, length: seg.length }
            ]);
            break;
          case Mode.ALPHANUMERIC:
            nodes.push([
              seg,
              { data: seg.data, mode: Mode.BYTE, length: seg.length }
            ]);
            break;
          case Mode.KANJI:
            nodes.push([
              seg,
              { data: seg.data, mode: Mode.BYTE, length: getStringByteLength(seg.data) }
            ]);
            break;
          case Mode.BYTE:
            nodes.push([
              { data: seg.data, mode: Mode.BYTE, length: getStringByteLength(seg.data) }
            ]);
        }
      }
      return nodes;
    }
    function buildGraph(nodes, version) {
      const table = {};
      const graph = { start: {} };
      let prevNodeIds = ["start"];
      for (let i = 0; i < nodes.length; i++) {
        const nodeGroup = nodes[i];
        const currentNodeIds = [];
        for (let j = 0; j < nodeGroup.length; j++) {
          const node = nodeGroup[j];
          const key = "" + i + j;
          currentNodeIds.push(key);
          table[key] = { node, lastCount: 0 };
          graph[key] = {};
          for (let n = 0; n < prevNodeIds.length; n++) {
            const prevNodeId = prevNodeIds[n];
            if (table[prevNodeId] && table[prevNodeId].node.mode === node.mode) {
              graph[prevNodeId][key] = getSegmentBitsLength(table[prevNodeId].lastCount + node.length, node.mode) - getSegmentBitsLength(table[prevNodeId].lastCount, node.mode);
              table[prevNodeId].lastCount += node.length;
            } else {
              if (table[prevNodeId]) table[prevNodeId].lastCount = node.length;
              graph[prevNodeId][key] = getSegmentBitsLength(node.length, node.mode) + 4 + Mode.getCharCountIndicator(node.mode, version);
            }
          }
        }
        prevNodeIds = currentNodeIds;
      }
      for (let n = 0; n < prevNodeIds.length; n++) {
        graph[prevNodeIds[n]].end = 0;
      }
      return { map: graph, table };
    }
    function buildSingleSegment(data, modesHint) {
      let mode;
      const bestMode = Mode.getBestModeForData(data);
      mode = Mode.from(modesHint, bestMode);
      if (mode !== Mode.BYTE && mode.bit < bestMode.bit) {
        throw new Error('"' + data + '" cannot be encoded with mode ' + Mode.toString(mode) + ".\n Suggested mode is: " + Mode.toString(bestMode));
      }
      if (mode === Mode.KANJI && !Utils.isKanjiModeEnabled()) {
        mode = Mode.BYTE;
      }
      switch (mode) {
        case Mode.NUMERIC:
          return new NumericData(data);
        case Mode.ALPHANUMERIC:
          return new AlphanumericData(data);
        case Mode.KANJI:
          return new KanjiData(data);
        case Mode.BYTE:
          return new ByteData(data);
      }
    }
    exports.fromArray = function fromArray(array) {
      return array.reduce(function(acc, seg) {
        if (typeof seg === "string") {
          acc.push(buildSingleSegment(seg, null));
        } else if (seg.data) {
          acc.push(buildSingleSegment(seg.data, seg.mode));
        }
        return acc;
      }, []);
    };
    exports.fromString = function fromString(data, version) {
      const segs = getSegmentsFromString(data, Utils.isKanjiModeEnabled());
      const nodes = buildNodes(segs);
      const graph = buildGraph(nodes, version);
      const path = dijkstra.find_path(graph.map, "start", "end");
      const optimizedSegs = [];
      for (let i = 1; i < path.length - 1; i++) {
        optimizedSegs.push(graph.table[path[i]].node);
      }
      return exports.fromArray(mergeSegments(optimizedSegs));
    };
    exports.rawSplit = function rawSplit(data) {
      return exports.fromArray(
        getSegmentsFromString(data, Utils.isKanjiModeEnabled())
      );
    };
  }
});

// ../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/qrcode.js
var require_qrcode = __commonJS({
  "../../node_modules/.pnpm/qrcode@1.5.4/node_modules/qrcode/lib/core/qrcode.js"(exports) {
    var Utils = require_utils();
    var ECLevel = require_error_correction_level();
    var BitBuffer = require_bit_buffer();
    var BitMatrix = require_bit_matrix();
    var AlignmentPattern = require_alignment_pattern();
    var FinderPattern = require_finder_pattern();
    var MaskPattern = require_mask_pattern();
    var ECCode = require_error_correction_code();
    var ReedSolomonEncoder = require_reed_solomon_encoder();
    var Version = require_version();
    var FormatInfo = require_format_info();
    var Mode = require_mode();
    var Segments = require_segments();
    function setupFinderPattern(matrix, version) {
      const size = matrix.size;
      const pos = FinderPattern.getPositions(version);
      for (let i = 0; i < pos.length; i++) {
        const row = pos[i][0];
        const col = pos[i][1];
        for (let r = -1; r <= 7; r++) {
          if (row + r <= -1 || size <= row + r) continue;
          for (let c = -1; c <= 7; c++) {
            if (col + c <= -1 || size <= col + c) continue;
            if (r >= 0 && r <= 6 && (c === 0 || c === 6) || c >= 0 && c <= 6 && (r === 0 || r === 6) || r >= 2 && r <= 4 && c >= 2 && c <= 4) {
              matrix.set(row + r, col + c, true, true);
            } else {
              matrix.set(row + r, col + c, false, true);
            }
          }
        }
      }
    }
    function setupTimingPattern(matrix) {
      const size = matrix.size;
      for (let r = 8; r < size - 8; r++) {
        const value = r % 2 === 0;
        matrix.set(r, 6, value, true);
        matrix.set(6, r, value, true);
      }
    }
    function setupAlignmentPattern(matrix, version) {
      const pos = AlignmentPattern.getPositions(version);
      for (let i = 0; i < pos.length; i++) {
        const row = pos[i][0];
        const col = pos[i][1];
        for (let r = -2; r <= 2; r++) {
          for (let c = -2; c <= 2; c++) {
            if (r === -2 || r === 2 || c === -2 || c === 2 || r === 0 && c === 0) {
              matrix.set(row + r, col + c, true, true);
            } else {
              matrix.set(row + r, col + c, false, true);
            }
          }
        }
      }
    }
    function setupVersionInfo(matrix, version) {
      const size = matrix.size;
      const bits = Version.getEncodedBits(version);
      let row, col, mod;
      for (let i = 0; i < 18; i++) {
        row = Math.floor(i / 3);
        col = i % 3 + size - 8 - 3;
        mod = (bits >> i & 1) === 1;
        matrix.set(row, col, mod, true);
        matrix.set(col, row, mod, true);
      }
    }
    function setupFormatInfo(matrix, errorCorrectionLevel, maskPattern) {
      const size = matrix.size;
      const bits = FormatInfo.getEncodedBits(errorCorrectionLevel, maskPattern);
      let i, mod;
      for (i = 0; i < 15; i++) {
        mod = (bits >> i & 1) === 1;
        if (i < 6) {
          matrix.set(i, 8, mod, true);
        } else if (i < 8) {
          matrix.set(i + 1, 8, mod, true);
        } else {
          matrix.set(size - 15 + i, 8, mod, true);
        }
        if (i < 8) {
          matrix.set(8, size - i - 1, mod, true);
        } else if (i < 9) {
          matrix.set(8, 15 - i - 1 + 1, mod, true);
        } else {
          matrix.set(8, 15 - i - 1, mod, true);
        }
      }
      matrix.set(size - 8, 8, 1, true);
    }
    function setupData(matrix, data) {
      const size = matrix.size;
      let inc = -1;
      let row = size - 1;
      let bitIndex = 7;
      let byteIndex = 0;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        while (true) {
          for (let c = 0; c < 2; c++) {
            if (!matrix.isReserved(row, col - c)) {
              let dark = false;
              if (byteIndex < data.length) {
                dark = (data[byteIndex] >>> bitIndex & 1) === 1;
              }
              matrix.set(row, col - c, dark);
              bitIndex--;
              if (bitIndex === -1) {
                byteIndex++;
                bitIndex = 7;
              }
            }
          }
          row += inc;
          if (row < 0 || size <= row) {
            row -= inc;
            inc = -inc;
            break;
          }
        }
      }
    }
    function createData(version, errorCorrectionLevel, segments) {
      const buffer = new BitBuffer();
      segments.forEach(function(data) {
        buffer.put(data.mode.bit, 4);
        buffer.put(data.getLength(), Mode.getCharCountIndicator(data.mode, version));
        data.write(buffer);
      });
      const totalCodewords = Utils.getSymbolTotalCodewords(version);
      const ecTotalCodewords = ECCode.getTotalCodewordsCount(version, errorCorrectionLevel);
      const dataTotalCodewordsBits = (totalCodewords - ecTotalCodewords) * 8;
      if (buffer.getLengthInBits() + 4 <= dataTotalCodewordsBits) {
        buffer.put(0, 4);
      }
      while (buffer.getLengthInBits() % 8 !== 0) {
        buffer.putBit(0);
      }
      const remainingByte = (dataTotalCodewordsBits - buffer.getLengthInBits()) / 8;
      for (let i = 0; i < remainingByte; i++) {
        buffer.put(i % 2 ? 17 : 236, 8);
      }
      return createCodewords(buffer, version, errorCorrectionLevel);
    }
    function createCodewords(bitBuffer, version, errorCorrectionLevel) {
      const totalCodewords = Utils.getSymbolTotalCodewords(version);
      const ecTotalCodewords = ECCode.getTotalCodewordsCount(version, errorCorrectionLevel);
      const dataTotalCodewords = totalCodewords - ecTotalCodewords;
      const ecTotalBlocks = ECCode.getBlocksCount(version, errorCorrectionLevel);
      const blocksInGroup2 = totalCodewords % ecTotalBlocks;
      const blocksInGroup1 = ecTotalBlocks - blocksInGroup2;
      const totalCodewordsInGroup1 = Math.floor(totalCodewords / ecTotalBlocks);
      const dataCodewordsInGroup1 = Math.floor(dataTotalCodewords / ecTotalBlocks);
      const dataCodewordsInGroup2 = dataCodewordsInGroup1 + 1;
      const ecCount = totalCodewordsInGroup1 - dataCodewordsInGroup1;
      const rs = new ReedSolomonEncoder(ecCount);
      let offset = 0;
      const dcData = new Array(ecTotalBlocks);
      const ecData = new Array(ecTotalBlocks);
      let maxDataSize = 0;
      const buffer = new Uint8Array(bitBuffer.buffer);
      for (let b = 0; b < ecTotalBlocks; b++) {
        const dataSize = b < blocksInGroup1 ? dataCodewordsInGroup1 : dataCodewordsInGroup2;
        dcData[b] = buffer.slice(offset, offset + dataSize);
        ecData[b] = rs.encode(dcData[b]);
        offset += dataSize;
        maxDataSize = Math.max(maxDataSize, dataSize);
      }
      const data = new Uint8Array(totalCodewords);
      let index = 0;
      let i, r;
      for (i = 0; i < maxDataSize; i++) {
        for (r = 0; r < ecTotalBlocks; r++) {
          if (i < dcData[r].length) {
            data[index++] = dcData[r][i];
          }
        }
      }
      for (i = 0; i < ecCount; i++) {
        for (r = 0; r < ecTotalBlocks; r++) {
          data[index++] = ecData[r][i];
        }
      }
      return data;
    }
    function createSymbol(data, version, errorCorrectionLevel, maskPattern) {
      let segments;
      if (Array.isArray(data)) {
        segments = Segments.fromArray(data);
      } else if (typeof data === "string") {
        let estimatedVersion = version;
        if (!estimatedVersion) {
          const rawSegments = Segments.rawSplit(data);
          estimatedVersion = Version.getBestVersionForData(rawSegments, errorCorrectionLevel);
        }
        segments = Segments.fromString(data, estimatedVersion || 40);
      } else {
        throw new Error("Invalid data");
      }
      const bestVersion = Version.getBestVersionForData(segments, errorCorrectionLevel);
      if (!bestVersion) {
        throw new Error("The amount of data is too big to be stored in a QR Code");
      }
      if (!version) {
        version = bestVersion;
      } else if (version < bestVersion) {
        throw new Error(
          "\nThe chosen QR Code version cannot contain this amount of data.\nMinimum version required to store current data is: " + bestVersion + ".\n"
        );
      }
      const dataBits = createData(version, errorCorrectionLevel, segments);
      const moduleCount = Utils.getSymbolSize(version);
      const modules = new BitMatrix(moduleCount);
      setupFinderPattern(modules, version);
      setupTimingPattern(modules);
      setupAlignmentPattern(modules, version);
      setupFormatInfo(modules, errorCorrectionLevel, 0);
      if (version >= 7) {
        setupVersionInfo(modules, version);
      }
      setupData(modules, dataBits);
      if (isNaN(maskPattern)) {
        maskPattern = MaskPattern.getBestMask(
          modules,
          setupFormatInfo.bind(null, modules, errorCorrectionLevel)
        );
      }
      MaskPattern.applyMask(maskPattern, modules);
      setupFormatInfo(modules, errorCorrectionLevel, maskPattern);
      return {
        modules,
        version,
        errorCorrectionLevel,
        maskPattern,
        segments
      };
    }
    exports.create = function create(data, options) {
      if (typeof data === "undefined" || data === "") {
        throw new Error("No input text");
      }
      let errorCorrectionLevel = ECLevel.M;
      let version;
      let mask;
      if (typeof options !== "undefined") {
        errorCorrectionLevel = ECLevel.from(options.errorCorrectionLevel, ECLevel.M);
        version = Version.from(options.version);
        mask = MaskPattern.from(options.maskPattern);
        if (options.toSJISFunc) {
          Utils.setToSJISFunction(options.toSJISFunc);
        }
      }
      return createSymbol(data, version, errorCorrectionLevel, mask);
    };
  }
});

// dist/index.js
var index_exports = {};
__export(index_exports, {
  AI_PROVIDER_PRESETS: () => AI_PROVIDER_PRESETS,
  DEFAULT_OCR_SETTINGS: () => DEFAULT_OCR_SETTINGS,
  LOCATION_COLORS: () => LOCATION_COLORS,
  LOCATION_ICONS: () => LOCATION_ICONS,
  SCHEMA_VERSION: () => SCHEMA_VERSION,
  TAG_COLORS: () => TAG_COLORS,
  TESS_MIRROR_PRESETS: () => TESS_MIRROR_PRESETS,
  addDurationToDate: () => addDurationToDate,
  buildBackupPayload: () => buildBackupPayload,
  buildLocationMap: () => buildLocationMap,
  buildLocationTree: () => buildLocationTree,
  buildQrMatrix: () => buildQrMatrix,
  buildQrSvg: () => buildQrSvg,
  buildVisionPrompt: () => buildVisionPrompt,
  buildVisionRequestPayload: () => buildVisionRequestPayload,
  canMoveLocation: () => canMoveLocation,
  clearDemoData: () => clearDemoData,
  computeInventoryAlerts: () => computeInventoryAlerts,
  computeLocationAggregates: () => computeLocationAggregates,
  computePurchaseStats: () => computePurchaseStats,
  createEmptyData: () => createEmptyData,
  createId: () => createId,
  createStarterLocationsData: () => createStarterLocationsData,
  decodeScanPayload: () => decodeScanPayload,
  detectMerchantAndPlatform: () => detectMerchantAndPlatform,
  encodeLocationQr: () => encodeLocationQr,
  exportItemsToCsv: () => exportItemsToCsv,
  exportPurchasesToCsv: () => exportPurchasesToCsv,
  extractDate: () => extractDate,
  extractJsonFromModelText: () => extractJsonFromModelText,
  filterPurchasesByPeriod: () => filterPurchasesByPeriod,
  flattenLocationTree: () => flattenLocationTree,
  formatLocationPath: () => formatLocationPath,
  generateLocationCode: () => generateLocationCode,
  getDaysUntilExpiry: () => getDaysUntilExpiry,
  getDescendantLocationIds: () => getDescendantLocationIds,
  getItemPhotoIds: () => getItemPhotoIds,
  getLocationChildren: () => getLocationChildren,
  getLocationPath: () => getLocationPath,
  getPurchasePhotoIds: () => getPurchasePhotoIds,
  getTopLevelLocation: () => getTopLevelLocation,
  mergeAppData: () => mergeAppData,
  normalizeAiPackageResult: () => normalizeAiPackageResult,
  normalizeAiReceiptResult: () => normalizeAiReceiptResult,
  normalizeOcrText: () => normalizeOcrText,
  nowISO: () => nowISO,
  parseBackupJson: () => parseBackupJson,
  parsePackageText: () => parsePackageText,
  parseReceiptOrOrderText: () => parseReceiptOrOrderText,
  roundMoney: () => roundMoney,
  suggestLocationAndTags: () => suggestLocationAndTags,
  summarizePlans: () => summarizePlans,
  todayISO: () => todayISO
});
module.exports = __toCommonJS(index_exports);

// dist/types.js
var SCHEMA_VERSION = 1;
var DEFAULT_OCR_SETTINGS = {
  mode: "auto",
  aiBaseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
  aiApiKey: "",
  aiModel: "qwen-vl-plus",
  preprocessReceipt: true,
  customOcrEndpoint: "",
  tessLangPath: "",
  themeMode: "dark",
  themePalette: "aurora",
  pureBlack: false
};
var AI_PROVIDER_PRESETS = [
  {
    id: "qwen",
    label: "\u901A\u4E49\u5343\u95EE Qwen-VL",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    model: "qwen-vl-plus",
    hint: "\u4E2D\u6587\u5C0F\u7968\u4E0E\u5546\u54C1\u5305\u88C5\u8BC6\u522B\u6781\u51C6\uFF0C\u963F\u91CC\u4E91\u767E\u70BC\u514D\u8D39\u989D\u5EA6\u5145\u8DB3"
  },
  {
    id: "zhipu",
    label: "\u667A\u8C31 GLM-4V",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    model: "glm-4v-flash",
    hint: "GLM-4V-Flash \u514D\u8D39\u9AD8\u901F\uFF0C\u652F\u6301\u4E2D\u6587\u8BA2\u5355\u622A\u56FE"
  },
  {
    id: "siliconflow",
    label: "\u7845\u57FA\u6D41\u52A8 SiliconFlow",
    baseUrl: "https://api.siliconflow.cn/v1",
    model: "Qwen/Qwen2.5-VL-7B-Instruct",
    hint: "\u517C\u5BB9 OpenAI \u683C\u5F0F\uFF0C\u53EF\u9009\u591A\u79CD\u5F00\u6E90\u89C6\u89C9\u6A21\u578B"
  },
  {
    id: "openai",
    label: "OpenAI / \u517C\u5BB9\u63A5\u53E3",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    hint: "\u652F\u6301\u4EFB\u4F55 OpenAI Chat Completions \u89C6\u89C9\u63A5\u53E3"
  }
];
var LOCATION_COLORS = [
  "#7651C7",
  "#1264D5",
  "#098340",
  "#C45300",
  "#0F7D8C",
  "#CC3B72",
  "#996200",
  "#61646D"
];
var LOCATION_ICONS = [
  "\u{1F3E0}",
  "\u{1F6CB}\uFE0F",
  "\u{1F6CF}\uFE0F",
  "\u{1F373}",
  "\u{1F9CA}",
  "\u{1F6BF}",
  "\u{1F4DA}",
  "\u{1F5A5}\uFE0F",
  "\u{1FAB4}",
  "\u{1F6AA}",
  "\u{1F5C4}\uFE0F",
  "\u{1F4E6}",
  "\u{1F9FA}",
  "\u{1F9F0}",
  "\u{1F48A}",
  "\u{1F392}",
  "\u{1F697}",
  "\u{1F3E2}",
  "\u{1F9F4}",
  "\u{1F37D}\uFE0F",
  "\u{1F455}",
  "\u{1F45F}",
  "\u{1F50C}",
  "\u{1F511}"
];
var TAG_COLORS = [
  "#7651C7",
  "#1264D5",
  "#098340",
  "#C45300",
  "#CC3B72",
  "#C63636",
  "#0F7D8C",
  "#61646D"
];
function createId(prefix = "id") {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`;
}
function todayISO() {
  const d = /* @__PURE__ */ new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function nowISO() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
function getItemPhotoIds(item) {
  const list = Array.isArray(item.photoIds) ? item.photoIds.filter(Boolean) : [];
  if (list.length > 0)
    return list;
  return item.photoId ? [item.photoId] : [];
}
function getPurchasePhotoIds(pur) {
  const list = Array.isArray(pur.photoIds) ? pur.photoIds.filter(Boolean) : [];
  if (list.length > 0)
    return list;
  return pur.photoId ? [pur.photoId] : [];
}
var TESS_MIRROR_PRESETS = [
  { id: "default", label: "\u9ED8\u8BA4\u6E90", url: "", hint: "Tesseract.js \u5B98\u65B9\u9ED8\u8BA4 CDN\uFF08gzip \u538B\u7F29\u5305\uFF09" },
  {
    id: "fastly",
    label: "Fastly \u955C\u50CF",
    url: "https://fastly.jsdelivr.net/gh/tesseract-ocr/tessdata_fast@4.1.0",
    hint: "\u56FD\u5185\u7F51\u7EDC\u901A\u5E38\u8F83\u5FEB\uFF08\u542B\u4E2D\u82F1\u8BED\u8A00\u5305\uFF09"
  },
  {
    id: "gcore",
    label: "Gcore \u955C\u50CF",
    url: "https://gcore.jsdelivr.net/gh/tesseract-ocr/tessdata_fast@4.1.0",
    hint: "\u5907\u7528 jsDelivr \u52A0\u901F\u8282\u70B9"
  },
  {
    id: "naptha",
    label: "Naptha \u538B\u7F29\u6E90",
    url: "https://tessdata.projectnaptha.com/4.0.0_fast",
    hint: "\u4F53\u79EF\u66F4\u5C0F\u7684 gzip \u538B\u7F29\u8BED\u8A00\u5305"
  }
];

// dist/locationTree.js
function buildLocationMap(locations) {
  const map = /* @__PURE__ */ new Map();
  for (const loc of locations) {
    map.set(loc.id, loc);
  }
  return map;
}
function getLocationChildren(locations, parentId) {
  return locations.filter((loc) => {
    var _a;
    return ((_a = loc.parentId) != null ? _a : null) === parentId;
  }).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "zh-CN"));
}
function getLocationPath(locations, locationId) {
  if (!locationId)
    return [];
  const map = buildLocationMap(locations);
  const path = [];
  const visited = /* @__PURE__ */ new Set();
  let curr = map.get(locationId);
  while (curr && !visited.has(curr.id)) {
    visited.add(curr.id);
    path.unshift(curr);
    curr = curr.parentId ? map.get(curr.parentId) : void 0;
  }
  return path;
}
function formatLocationPath(locations, locationId, separator = " \u203A ") {
  const path = getLocationPath(locations, locationId);
  if (path.length === 0)
    return "\u672A\u5206\u914D\u4F4D\u7F6E";
  return path.map((p) => p.name).join(separator);
}
function getTopLevelLocation(locations, locationId) {
  const path = getLocationPath(locations, locationId);
  return path[0];
}
function getDescendantLocationIds(locations, rootId, includeSelf = true) {
  var _a;
  const childrenByParent = /* @__PURE__ */ new Map();
  for (const loc of locations) {
    if (!loc.parentId)
      continue;
    const list = (_a = childrenByParent.get(loc.parentId)) != null ? _a : [];
    list.push(loc.id);
    childrenByParent.set(loc.parentId, list);
  }
  const result = [];
  const visited = /* @__PURE__ */ new Set();
  const stack = [rootId];
  while (stack.length > 0) {
    const id = stack.pop();
    if (visited.has(id))
      continue;
    visited.add(id);
    if (includeSelf || id !== rootId) {
      result.push(id);
    }
    const kids = childrenByParent.get(id);
    if (kids) {
      for (const kid of kids)
        stack.push(kid);
    }
  }
  return result;
}
function computeLocationAggregates(locations, items, includeInactive = false) {
  var _a, _b, _c, _d;
  const liveItems = items.filter((item) => !item.deletedAt);
  const activeItems = includeInactive ? liveItems : liveItems.filter((item) => item.status === "in_stock" || item.status === "lent");
  const directCountMap = /* @__PURE__ */ new Map();
  const directValueMap = /* @__PURE__ */ new Map();
  for (const item of activeItems) {
    directCountMap.set(item.locationId, ((_a = directCountMap.get(item.locationId)) != null ? _a : 0) + 1);
    const val = ((_b = item.price) != null ? _b : 0) * (item.quantity || 1);
    directValueMap.set(item.locationId, ((_c = directValueMap.get(item.locationId)) != null ? _c : 0) + val);
  }
  const childrenMap = /* @__PURE__ */ new Map();
  for (const loc of locations) {
    if (!loc.parentId)
      continue;
    const list = (_d = childrenMap.get(loc.parentId)) != null ? _d : [];
    list.push(loc);
    childrenMap.set(loc.parentId, list);
  }
  const result = /* @__PURE__ */ new Map();
  const visiting = /* @__PURE__ */ new Set();
  function dfs(locId) {
    var _a2, _b2, _c2;
    const cached = result.get(locId);
    if (cached)
      return cached;
    if (visiting.has(locId)) {
      return {
        directItemCount: 0,
        totalItemCount: 0,
        directValue: 0,
        totalValue: 0,
        directChildCount: 0,
        descendantLocationCount: 0
      };
    }
    visiting.add(locId);
    const directItemCount = (_a2 = directCountMap.get(locId)) != null ? _a2 : 0;
    const directValue = roundMoney((_b2 = directValueMap.get(locId)) != null ? _b2 : 0);
    const kids = (_c2 = childrenMap.get(locId)) != null ? _c2 : [];
    let totalItemCount = directItemCount;
    let totalValue = directValue;
    let descendantLocationCount = kids.length;
    for (const kid of kids) {
      const sub = dfs(kid.id);
      totalItemCount += sub.totalItemCount;
      totalValue += sub.totalValue;
      descendantLocationCount += sub.descendantLocationCount;
    }
    visiting.delete(locId);
    const agg = {
      directItemCount,
      totalItemCount,
      directValue,
      totalValue: roundMoney(totalValue),
      directChildCount: kids.length,
      descendantLocationCount
    };
    result.set(locId, agg);
    return agg;
  }
  for (const loc of locations) {
    dfs(loc.id);
  }
  return result;
}
function buildLocationTree(locations, items) {
  const aggMap = computeLocationAggregates(locations, items);
  const visited = /* @__PURE__ */ new Set();
  function build(parentId, depth, trail) {
    var _a;
    const nodes = getLocationChildren(locations, parentId);
    const output = [];
    for (const node of nodes) {
      if (visited.has(node.id))
        continue;
      visited.add(node.id);
      const path = [...trail, node];
      const agg = (_a = aggMap.get(node.id)) != null ? _a : {
        directItemCount: 0,
        totalItemCount: 0,
        directValue: 0,
        totalValue: 0,
        directChildCount: 0,
        descendantLocationCount: 0
      };
      output.push({
        ...node,
        depth,
        path,
        directItemCount: agg.directItemCount,
        totalItemCount: agg.totalItemCount,
        directValue: agg.directValue,
        totalValue: agg.totalValue,
        children: build(node.id, depth + 1, path)
      });
    }
    return output;
  }
  return build(null, 0, []);
}
function flattenLocationTree(locations, items = []) {
  const tree = buildLocationTree(locations, items);
  const result = [];
  function walk(nodes) {
    for (const node of nodes) {
      const { children, depth, path, directItemCount, totalItemCount, directValue, totalValue, ...rest } = node;
      result.push({
        location: rest,
        depth,
        pathText: path.map((p) => p.name).join(" \u203A "),
        totalItemCount
      });
      walk(children);
    }
  }
  walk(tree);
  return result;
}
function canMoveLocation(locations, locationId, newParentId) {
  if (newParentId === null)
    return true;
  if (locationId === newParentId)
    return false;
  const descendants = getDescendantLocationIds(locations, locationId, true);
  return !descendants.includes(newParentId);
}
function generateLocationCode(parentCode, name, index) {
  const suffix = String(index + 1).padStart(2, "0");
  if (parentCode)
    return `${parentCode}-${suffix}`;
  const ascii = name.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 2);
  const prefix = ascii.length >= 2 ? ascii : "LOC";
  return `${prefix}-${suffix}`;
}
function roundMoney(val) {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

// dist/parsers.js
function normalizeOcrText(raw) {
  if (!raw)
    return "";
  let text = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 65248)).replace(/\u3000/g, " ").replace(/[￥]/g, "\xA5").replace(/[×✕✖＊]/g, "x").replace(/[：]/g, ":").replace(/[，、]/g, ",").replace(/[—–−]/g, "-").replace(/(\d)[.,](\d)[Oo](?!\d)/g, "$1.$20").replace(/(\d),(\d{2})(?!\d)/g, "$1.$2").replace(/(\d)\s*\.\s*(\d{1,2})(?!\d)/g, "$1.$2").split("\n").map((line) => line.replace(/[ \t]+/g, " ").trim()).filter((line) => line.length > 0).join("\n");
  text = text.replace(/¥\s+(\d)/g, "\xA5$1");
  return text;
}
var MERCHANT_KEYWORDS = [
  { match: /山姆|Sam'?s\s*Club/i, name: "\u5C71\u59C6\u4F1A\u5458\u5546\u5E97", platform: "\u5C71\u59C6" },
  { match: /盒马|Freshippo/i, name: "\u76D2\u9A6C\u9C9C\u751F", platform: "\u76D2\u9A6C" },
  { match: /叮咚买菜/, name: "\u53EE\u549A\u4E70\u83DC", platform: "\u53EE\u549A\u4E70\u83DC" },
  { match: /朴朴超市|朴朴/, name: "\u6734\u6734\u8D85\u5E02", platform: "\u6734\u6734" },
  { match: /胖东来/, name: "\u80D6\u4E1C\u6765" },
  { match: /永辉/, name: "\u6C38\u8F89\u8D85\u5E02" },
  { match: /大润发/, name: "\u5927\u6DA6\u53D1" },
  { match: /沃尔玛|Walmart/i, name: "\u6C83\u5C14\u739B" },
  { match: /家乐福/, name: "\u5BB6\u4E50\u798F" },
  { match: /物美/, name: "\u7269\u7F8E\u8D85\u5E02" },
  { match: /华润万家/, name: "\u534E\u6DA6\u4E07\u5BB6" },
  { match: /麦德龙/, name: "\u9EA6\u5FB7\u9F99" },
  { match: /开市客|Costco/i, name: "Costco \u5F00\u5E02\u5BA2" },
  { match: /全家|FamilyMart/i, name: "\u5168\u5BB6\u4FBF\u5229\u5E97" },
  { match: /罗森|LAWSON/i, name: "\u7F57\u68EE\u4FBF\u5229\u5E97" },
  { match: /7-?ELEVEn|711|七十一/i, name: "7-ELEVEn" },
  { match: /名创优品|MINISO/i, name: "\u540D\u521B\u4F18\u54C1" },
  { match: /无印良品|MUJI/i, name: "\u65E0\u5370\u826F\u54C1" },
  { match: /屈臣氏|Watsons/i, name: "\u5C48\u81E3\u6C0F" },
  { match: /迪卡侬|Decathlon/i, name: "\u8FEA\u5361\u4FAC" },
  { match: /宜家|IKEA/i, name: "\u5B9C\u5BB6\u5BB6\u5C45" },
  { match: /天猫超市/, name: "\u5929\u732B\u8D85\u5E02", platform: "\u5929\u732B" },
  { match: /天猫/, name: "\u5929\u732B", platform: "\u5929\u732B" },
  { match: /淘宝/, name: "\u6DD8\u5B9D", platform: "\u6DD8\u5B9D" },
  { match: /京东|JD\.com/i, name: "\u4EAC\u4E1C", platform: "\u4EAC\u4E1C" },
  { match: /拼多多|PDD/i, name: "\u62FC\u591A\u591A", platform: "\u62FC\u591A\u591A" },
  { match: /美团外卖|美团闪购|美团/, name: "\u7F8E\u56E2", platform: "\u7F8E\u56E2" },
  { match: /饿了么/, name: "\u997F\u4E86\u4E48", platform: "\u997F\u4E86\u4E48" },
  { match: /抖音/, name: "\u6296\u97F3\u7535\u5546", platform: "\u6296\u97F3" },
  { match: /小红书/, name: "\u5C0F\u7EA2\u4E66", platform: "\u5C0F\u7EA2\u4E66" },
  { match: /唯品会/, name: "\u552F\u54C1\u4F1A", platform: "\u552F\u54C1\u4F1A" }
];
var IGNORE_LINE_RE = /^(小计|合计|总计|应付|实付|实付款|实付金额|实收|应收|找零|支付|付款|微信支付|支付宝|银行卡|现金|刷卡|会员|卡号|积分|余额|收银员?|机号|终端号|流水号|单号|订单号|小票号|交易号|参考号|商户号|地址|电话|热线|客服|营业时间|欢迎光临|谢谢惠顾|请保留小票|发票|开票|开发票|税率|税额|品名|商品名称|名称\s*数量|数量\s*单价|条码|扫描|二维码|关注公众号|扫码|运费险|快递|已签收|已发货|待收货|交易成功|等待|确认收货|申请售后|退换\/售后|退换售后|联系客服|评价|去评价|延长收货|再买一单|再来一单|查看物流|查看账单|加入购物车|7天无理由|极速退款|先用后付|小时达|预计送达|店铺评分|猜你喜欢|商家已接单|骑手已送达|门店自提|更多|展开|返回|首页|购物车|我的|搜索)/;
var FEE_LINE_RE = /^(?:配送费|包装费|餐盒费|运费|打包费|基础运费|服务费)/;
var SPEC_LINE_RE = /^(?:规格|颜色分类|已选|款式|型号|口味|尺码)[:\s]/;
var TOTAL_LINE_RE = /(?:实付款|实付金额|实付|合计|总计|应付金额|应付|实收|支付金额|订单总价|共\s*\d+\s*件.{0,8}?合计|总价)/;
var DISCOUNT_LINE_RE = /(?:优惠|立减|官方立减|满减|满\d+减\d+|店铺优惠|百亿补贴|折扣|红包|代金券|券抵|会员减|抵扣|减免)/;
var NOISE_ONLY_RE = /^[-=*_~·.…\s:/\\|]+$/;
var DATE_PATTERNS = [
  /(20\d{2})[-/.年\s](\d{1,2})[-/.月\s](\d{1,2})日?/,
  /(?<!\d)(2\d)[-/](\d{1,2})[-/](\d{1,2})(?!\d)/,
  /(?<!\d)(20\d{2})(\d{2})(\d{2})(?!\d)/,
  /(?<!\d)(2[0-9])(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?!\d)/
];
function extractDate(text) {
  for (const re of DATE_PATTERNS) {
    const m = text.match(re);
    if (!m)
      continue;
    let y = Number(m[1]);
    if (y < 100)
      y += 2e3;
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (y >= 2e3 && y <= 2045 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }
  }
  return void 0;
}
function detectMerchantAndPlatform(text) {
  for (const kw of MERCHANT_KEYWORDS) {
    if (kw.match.test(text)) {
      return { merchant: kw.name, platform: kw.platform };
    }
  }
  const lines = text.split("\n").slice(0, 5);
  for (const line of lines) {
    const cleaned = line.replace(/[*#=_]+/g, "").trim();
    if (cleaned.length >= 2 && cleaned.length <= 22 && !IGNORE_LINE_RE.test(cleaned) && !/\d{6,}/.test(cleaned) && !/^\d/.test(cleaned) && !/¥/.test(cleaned)) {
      if (/(超市|便利|商店|药房|药店|商店|百货|生鲜|果蔬|烘焙|茶|咖啡|餐厅|店|旗舰店|专营店)/.test(cleaned)) {
        return { merchant: cleaned };
      }
    }
  }
  return { merchant: "\u672A\u8BC6\u522B\u5546\u5BB6" };
}
function cleanItemName(name) {
  return name.replace(/^\d{6,14}\s*/, "").replace(/^[【\[]?(?:京东|淘宝|天猫|拼多多|美团|饿了么|自营|百亿补贴|包邮|热销|新鲜|秒杀|特价|推荐)[】\]]\s*/g, "").replace(/^[•·*\-\d.)、]+\s*(?=[\u4e00-\u9fa5A-Za-z])/, (m) => {
    return /^\d+[.)、\s]/.test(m) || /^[•·*\-]/.test(m) ? "" : m;
  }).replace(/[\s,]+$/, "").replace(/\s*x\s*\d+\s*$/i, "").replace(/\s*¥\s*\d+(?:\.\d{1,2})?\s*$/, "").trim();
}
function isLikelyProductName(line) {
  if (!line || line.length < 2 || line.length > 60)
    return false;
  if (NOISE_ONLY_RE.test(line))
    return false;
  if (IGNORE_LINE_RE.test(line))
    return false;
  if (TOTAL_LINE_RE.test(line) && !/x\d/i.test(line))
    return false;
  if (DISCOUNT_LINE_RE.test(line))
    return false;
  if (/^\d{1,4}[-/.年]\d{1,2}[-/.月]\d{1,2}/.test(line))
    return false;
  if (/^[\d.\s¥x/:%元件包盒瓶袋kgKGgG]+$/.test(line))
    return false;
  if (/^(共\d+件|规格:|颜色:|款式:|型号:|数量:|单价:|金额:|条形码)/.test(line))
    return false;
  if (!/[\u4e00-\u9fa5A-Za-z]/.test(line))
    return false;
  return true;
}
function parseAmount(str) {
  const n = Number(str.replace(/,/g, "").replace(/¥/g, "").trim());
  if (!Number.isFinite(n) || n < 0 || n > 1e6)
    return void 0;
  return roundMoney(n);
}
function parseReceiptOrOrderText(rawText, locations = [], tags = []) {
  var _a;
  const text = normalizeOcrText(rawText);
  const warnings = [];
  if (!text) {
    return {
      merchant: "\u672A\u8BC6\u522B\u5546\u5BB6",
      purchasedAt: todayISO(),
      totalAmount: 0,
      items: [],
      sumMismatch: false,
      computedSubtotal: 0,
      rawText: "",
      warnings: ["\u672A\u63D0\u53D6\u5230\u53EF\u7528\u6587\u5B57\uFF0C\u8BF7\u68C0\u67E5\u56FE\u7247\u6E05\u6670\u5EA6\u6216\u624B\u52A8\u5F55\u5165\u3002"]
    };
  }
  const lines = text.split("\n");
  const { merchant, platform } = detectMerchantAndPlatform(text);
  const detectedDate = (_a = extractDate(text)) != null ? _a : todayISO();
  let detectedTotal;
  let detectedDiscount = 0;
  let detectedFee = 0;
  const items = [];
  let pendingName = null;
  let pendingSpec;
  function pushItem(nameRaw, quantity, unitPrice, subtotal, unit, spec) {
    const name = cleanItemName(nameRaw);
    if (!name || name.length < 1)
      return;
    if (subtotal <= 0 && unitPrice <= 0)
      return;
    const qty = quantity > 0 && quantity < 1e4 ? roundMoney(quantity) : 1;
    const sub = subtotal > 0 ? roundMoney(subtotal) : roundMoney(qty * unitPrice);
    const up = unitPrice > 0 ? roundMoney(unitPrice) : roundMoney(sub / qty);
    const suggestion = suggestLocationAndTags(`${name} ${spec != null ? spec : ""}`, locations, tags);
    items.push({
      id: createId("pli"),
      name,
      quantity: qty,
      unit: unit || (Number.isInteger(qty) ? "\u4EF6" : "kg"),
      unitPrice: up,
      subtotal: sub,
      spec,
      suggestedLocationId: suggestion.locationId,
      suggestedTagIds: suggestion.tagIds,
      addToInventory: !isConsumableTakeout(name, platform),
      checked: true
    });
  }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (NOISE_ONLY_RE.test(line))
      continue;
    if (FEE_LINE_RE.test(line)) {
      const m = line.match(/¥?\s*(\d+(?:\.\d{1,2})?)\s*元?\s*$/);
      if (m) {
        const fee = parseAmount(m[1]);
        if (fee && fee > 0 && fee < 500)
          detectedFee = roundMoney(detectedFee + fee);
      }
      pendingName = null;
      continue;
    }
    if (DISCOUNT_LINE_RE.test(line) && !TOTAL_LINE_RE.test(line)) {
      const m = line.match(/-?\s*¥?\s*(\d+(?:\.\d{1,2})?)\s*元?\s*$/);
      if (m) {
        const d = parseAmount(m[1]);
        if (d && d > 0 && d < 5e4)
          detectedDiscount = roundMoney(detectedDiscount + d);
      }
      pendingName = null;
      continue;
    }
    if (TOTAL_LINE_RE.test(line)) {
      const prices = Array.from(line.matchAll(/¥?\s*(\d+(?:\.\d{1,2})?)/g)).map((m) => parseAmount(m[1])).filter((v) => v !== void 0 && v > 0);
      if (prices.length > 0) {
        const candidate = prices[prices.length - 1];
        if (/(?:实付款|实付|实收|支付金额)/.test(line) || detectedTotal === void 0) {
          detectedTotal = candidate;
        }
      }
      pendingName = null;
      continue;
    }
    if (SPEC_LINE_RE.test(line)) {
      if (pendingName) {
        pendingSpec = line.replace(SPEC_LINE_RE, "").trim();
      }
      continue;
    }
    if (IGNORE_LINE_RE.test(line)) {
      continue;
    }
    if (pendingName) {
      const mQtyPrice = line.match(/^(?:数量[:\s]*)?(\d+(?:\.\d{1,3})?)\s*(kg|g|件|盒|瓶|包|袋|罐|条|支|套|个|只|份)?\s*(?:x|单价[:\s]*)\s*¥?(\d+(?:\.\d{1,2})?)(?:\/(?:kg|g|件|份))?(?:\s*(?:=|金额[:\s]*|小计[:\s]*)?\s*¥?(\d+(?:\.\d{1,2})?))?$/i);
      if (mQtyPrice) {
        const qty = Number(mQtyPrice[1]);
        const unit = mQtyPrice[2];
        const up = Number(mQtyPrice[3]);
        const sub = mQtyPrice[4] ? Number(mQtyPrice[4]) : roundMoney(qty * up);
        pushItem(pendingName, qty, up, sub, unit, pendingSpec);
        pendingName = null;
        pendingSpec = void 0;
        continue;
      }
      const mWeight = line.match(/^(\d+(?:\.\d{1,3})?)\s*(kg|斤|g)\s+¥?(\d+(?:\.\d{1,2})?)(?:\/(?:kg|斤|g))?\s+¥?(\d+(?:\.\d{1,2})?)$/i);
      if (mWeight) {
        const qty = Number(mWeight[1]);
        const unit = mWeight[2];
        const up = Number(mWeight[3]);
        const sub = Number(mWeight[4]);
        pushItem(pendingName, qty, up, sub, unit, pendingSpec);
        pendingName = null;
        pendingSpec = void 0;
        continue;
      }
      const mOrderPrice = line.match(/^¥(\d+(?:\.\d{1,2})?)(?:\s*x\s*(\d+(?:\.\d{1,2})?))?$/i);
      if (mOrderPrice) {
        const up = Number(mOrderPrice[1]);
        const qty = mOrderPrice[2] ? Number(mOrderPrice[2]) : 1;
        pushItem(pendingName, qty, up, roundMoney(qty * up), void 0, pendingSpec);
        pendingName = null;
        pendingSpec = void 0;
        continue;
      }
      const mOnlyQty = line.match(/^x\s*(\d+(?:\.\d{1,2})?)$/i);
      if (mOnlyQty && pendingName) {
        pendingSpec = pendingSpec ? `${pendingSpec}` : void 0;
        continue;
      }
      const mBarcodeQty = line.match(/^\d{6,14}\s+(\d+(?:\.\d{1,3})?)\s+¥?(\d+(?:\.\d{1,2})?)\s+¥?(\d+(?:\.\d{1,2})?)$/);
      if (mBarcodeQty) {
        pushItem(pendingName, Number(mBarcodeQty[1]), Number(mBarcodeQty[2]), Number(mBarcodeQty[3]), void 0, pendingSpec);
        pendingName = null;
        pendingSpec = void 0;
        continue;
      }
    }
    const mFour = line.match(/^(.+?)\s+(\d+(?:\.\d{1,3})?)\s+(?:x\s*)?¥?(\d+(?:\.\d{1,2})?)\s+¥?(\d+(?:\.\d{1,2})?)\s*元?$/i);
    if (mFour && isLikelyProductName(mFour[1])) {
      const qty = Number(mFour[2]);
      const up = Number(mFour[3]);
      const sub = Number(mFour[4]);
      if (qty > 0 && sub > 0 && Math.abs(qty * up - sub) <= Math.max(0.5, sub * 0.25)) {
        pushItem(mFour[1], qty, up, sub);
        pendingName = null;
        pendingSpec = void 0;
        continue;
      }
    }
    const mNameQtyPrice = line.match(/^(.+?)\s+x\s*(\d+(?:\.\d{1,2})?)\s+(?:¥\s*)?(\d+(?:\.\d{1,2})?)\s*元?$/i);
    if (mNameQtyPrice && isLikelyProductName(mNameQtyPrice[1])) {
      const qty = Number(mNameQtyPrice[2]);
      const priceVal = Number(mNameQtyPrice[3]);
      const sub = priceVal;
      const up = roundMoney(sub / qty);
      pushItem(mNameQtyPrice[1], qty, up, sub);
      pendingName = null;
      pendingSpec = void 0;
      continue;
    }
    const mNamePriceQty = line.match(/^(.+?)\s+¥?(\d+(?:\.\d{1,2})?)\s*元?\s+x\s*(\d+(?:\.\d{1,2})?)$/i);
    if (mNamePriceQty && isLikelyProductName(mNamePriceQty[1])) {
      const up = Number(mNamePriceQty[2]);
      const qty = Number(mNamePriceQty[3]);
      pushItem(mNamePriceQty[1], qty, up, roundMoney(up * qty));
      pendingName = null;
      pendingSpec = void 0;
      continue;
    }
    const mSimple = line.match(/^(.+?)\s+(¥\d+(?:\.\d{1,2})?|\d+\.\d{1,2})\s*元?$/);
    if (mSimple && isLikelyProductName(mSimple[1])) {
      const val = parseAmount(mSimple[2]);
      if (val !== void 0 && val > 0 && val < 1e5) {
        let qty = 1;
        const nextLine = lines[i + 1];
        if (nextLine && /^x\s*(\d+(?:\.\d{1,2})?)$/i.test(nextLine)) {
          const mq = nextLine.match(/^x\s*(\d+(?:\.\d{1,2})?)$/i);
          qty = Number(mq[1]);
          i++;
          pushItem(mSimple[1], qty, val, roundMoney(val * qty));
        } else {
          pushItem(mSimple[1], 1, val, val);
        }
        pendingName = null;
        pendingSpec = void 0;
        continue;
      }
    }
    const mCasual = line.match(/^([\u4e00-\u9fa5A-Za-z][\u4e00-\u9fa5A-Za-z0-9()（）\-\s/]{0,30})\s+(\d+(?:\.\d{1,2})?)\s*元$/);
    if (mCasual && isLikelyProductName(mCasual[1])) {
      const val = parseAmount(mCasual[2]);
      if (val !== void 0 && val > 0) {
        pushItem(mCasual[1], 1, val, val);
        pendingName = null;
        pendingSpec = void 0;
        continue;
      }
    }
    if (/^x\s*(\d+(?:\.\d{1,2})?)$/i.test(line) && items.length > 0 && !pendingName) {
      const mq = line.match(/^x\s*(\d+(?:\.\d{1,2})?)$/i);
      const qty = Number(mq[1]);
      if (qty > 0 && qty < 1e3) {
        const last = items[items.length - 1];
        if (last.quantity === 1) {
          last.quantity = qty;
          last.subtotal = roundMoney(last.unitPrice * qty);
        }
      }
      continue;
    }
    if (isLikelyProductName(line) && !/¥\d/.test(line)) {
      pendingName = line;
      pendingSpec = void 0;
    }
  }
  const computedSubtotal = roundMoney(items.reduce((sum, it) => sum + it.subtotal, 0));
  const totalAmount = detectedTotal !== void 0 && detectedTotal > 0 ? roundMoney(detectedTotal) : roundMoney(Math.max(0, computedSubtotal + detectedFee - detectedDiscount));
  const expectedTotal = roundMoney(Math.max(0, computedSubtotal + detectedFee - detectedDiscount));
  const sumMismatch = detectedTotal !== void 0 && items.length > 0 && Math.abs(expectedTotal - detectedTotal) > 0.5;
  if (items.length === 0) {
    warnings.push("\u672A\u80FD\u81EA\u52A8\u62C6\u51FA\u5546\u54C1\u660E\u7EC6\uFF0C\u8BF7\u624B\u52A8\u6DFB\u52A0\u6216\u586B\u5199 AI \u89C6\u89C9 API Key \u63D0\u5347\u8BC6\u522B\u51C6\u786E\u7387\u3002");
  } else if (sumMismatch) {
    warnings.push(`\u660E\u7EC6\u5C0F\u8BA1 \xA5${computedSubtotal.toFixed(2)}${detectedFee > 0 ? `\uFF08\u542B\u8FD0\u8D39/\u5305\u88C5\u8D39 \xA5${detectedFee.toFixed(2)}\uFF09` : ""}${detectedDiscount > 0 ? `\uFF08\u51CF\u4F18\u60E0 \xA5${detectedDiscount.toFixed(2)}\uFF09` : ""} \u4E0E\u8BC6\u522B\u603B\u4EF7 \xA5${detectedTotal == null ? void 0 : detectedTotal.toFixed(2)} \u4E0D\u4E00\u81F4\uFF0C\u8BF7\u6838\u5BF9\u6570\u91CF\u6216\u5355\u4EF7\u3002`);
  } else if (detectedFee > 0) {
    warnings.push(`\u5DF2\u81EA\u52A8\u8BA1\u5165\u914D\u9001/\u5305\u88C5\u8D39 \xA5${detectedFee.toFixed(2)}\uFF0C\u5B9E\u4ED8\u91D1\u989D\u6838\u5BF9\u4E00\u81F4\u3002`);
  }
  return {
    merchant,
    platform,
    purchasedAt: detectedDate,
    totalAmount,
    discountAmount: detectedDiscount > 0 ? detectedDiscount : void 0,
    items,
    sumMismatch,
    computedSubtotal,
    rawText: text,
    warnings
  };
}
function isConsumableTakeout(name, platform) {
  if (platform === "\u7F8E\u56E2" || platform === "\u997F\u4E86\u4E48") {
    if (/(饭|面|粉|粥|堡|炸鸡|奶茶|咖啡|套餐|盖饭|小炒|外卖|烧烤|饺子|包子)/.test(name)) {
      return true;
    }
  }
  return false;
}
function parsePackageText(rawText, locations = [], tags = []) {
  const text = normalizeOcrText(rawText);
  const lines = text.split("\n");
  let name = "";
  let brand;
  let spec;
  let barcode;
  let price;
  let productionDate;
  let expiryDate;
  let shelfLifeText;
  const mBarcode = text.match(/\b(69\d{11}|\d{13})\b/);
  if (mBarcode)
    barcode = mBarcode[1];
  const mName = text.match(/(?:品名|产品名称|商品名称|名称)[:\s]*([^\n]{2,36})/);
  if (mName)
    name = mName[1].trim();
  const mBrand = text.match(/(?:品牌)[:\s]*([^\n]{1,20})/);
  if (mBrand)
    brand = mBrand[1].trim();
  const mSpec = text.match(/(?:净含量|规格|容量|重量|包装规格)[:\s]*([^\n]{1,24})/);
  if (mSpec) {
    spec = mSpec[1].trim();
  } else {
    const mInlineSpec = text.match(/(\d+(?:\.\d+)?\s*(?:ml|mL|ML|L|l|g|G|kg|KG|抽|片|粒|枚|袋|包|瓶|支|卷|张|只|颗)(?:\s*x\s*\d+(?:袋|包|瓶|盒|罐|支|卷)?)?)/);
    if (mInlineSpec)
      spec = mInlineSpec[1].replace(/\s+/g, "");
  }
  const mPrice = text.match(/(?:零售价|建议零售价|售价|价格|¥)\s*[:：]?\s*¥?(\d+(?:\.\d{1,2})?)/);
  if (mPrice)
    price = parseAmount(mPrice[1]);
  const mProd = text.match(/(?:生产日期|制造日期|MFG|PRD)[:\s]*([^\n]{6,20})/i);
  if (mProd)
    productionDate = extractDate(mProd[1]);
  const mExp = text.match(/(?:有效期至|保质期至|此日期前最佳|到期日期|EXP|BBE)[:\s]*([^\n]{6,20})/i);
  if (mExp)
    expiryDate = extractDate(mExp[1]);
  const mLife = text.match(/(?:保质期|有效期)[:\s]*(?:常温下?)?(\d+)\s*(年|个月|月|天|日|M|months?|days?)/i);
  if (mLife) {
    const amount = Number(mLife[1]);
    const rawUnit = mLife[2].toLowerCase();
    const unit = rawUnit === "\u5E74" ? "\u5E74" : rawUnit === "\u4E2A\u6708" || rawUnit === "\u6708" || rawUnit === "m" || rawUnit.startsWith("month") ? "\u4E2A\u6708" : "\u5929";
    shelfLifeText = `${amount}${unit}`;
    if (!expiryDate && productionDate) {
      expiryDate = addDurationToDate(productionDate, amount, unit);
    }
  } else {
    const mZhLife = text.match(/(?:保质期|有效期)[:\s]*(?:常温下?)?(半年|一年半|一年|两年|二年|三年)/);
    if (mZhLife) {
      const zhMonths = {
        \u534A\u5E74: 6,
        \u4E00\u5E74: 12,
        \u4E00\u5E74\u534A: 18,
        \u4E24\u5E74: 24,
        \u4E8C\u5E74: 24,
        \u4E09\u5E74: 36
      };
      shelfLifeText = mZhLife[1];
      if (!expiryDate && productionDate && zhMonths[mZhLife[1]]) {
        expiryDate = addDurationToDate(productionDate, zhMonths[mZhLife[1]], "\u4E2A\u6708");
      }
    }
  }
  if (!productionDate && !expiryDate) {
    const allDates = [];
    for (const line of lines) {
      const d = extractDate(line);
      if (d && !allDates.includes(d))
        allDates.push(d);
    }
    allDates.sort();
    if (allDates.length === 1) {
      const today = todayISO();
      if (allDates[0] > today)
        expiryDate = allDates[0];
      else
        productionDate = allDates[0];
    } else if (allDates.length >= 2) {
      productionDate = allDates[0];
      expiryDate = allDates[allDates.length - 1];
    }
  }
  if (!name) {
    const labelSkip = /^(配料|营养成分|能量|蛋白质|脂肪|碳水|钠|贮存|储存|食用方法|使用方法|注意事项|执行标准|食品生产许可证|生产商|经销商|产地|地址|电话|保质期|生产日期|净含量|合格证|条码|扫描|MFG|EXP)/i;
    for (const line of lines) {
      if (line.length >= 2 && line.length <= 28 && !labelSkip.test(line) && !NOISE_ONLY_RE.test(line) && !/^\d+$/.test(line) && /[\u4e00-\u9fa5A-Za-z]/.test(line)) {
        name = cleanItemName(line);
        break;
      }
    }
  }
  const suggestion = suggestLocationAndTags(`${name} ${brand != null ? brand : ""} ${text.slice(0, 120)}`, locations, tags);
  return {
    name: name || "\u672A\u8BC6\u522B\u7269\u54C1",
    brand,
    spec,
    barcode,
    price,
    productionDate,
    shelfLifeText,
    expiryDate,
    suggestedLocationId: suggestion.locationId,
    suggestedTagIds: suggestion.tagIds,
    rawText: text
  };
}
function addDurationToDate(dateISO, amount, unit) {
  const parts = dateISO.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN))
    return dateISO;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (unit === "\u5E74") {
    d.setFullYear(d.getFullYear() + amount);
  } else if (unit === "\u4E2A\u6708" || unit === "\u6708") {
    d.setMonth(d.getMonth() + amount);
  } else {
    d.setDate(d.getDate() + amount);
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
var SUGGESTION_RULES = [
  {
    keywords: /牛奶|酸奶|鸡蛋|豆腐|鲜肉|牛肉|猪肉|鸡胸|虾|鱼|蔬菜|生菜|水果|草莓|蓝莓|果汁|黄油|奶酪|火腿|酸菜|泡菜/,
    strongLocationHints: /冷藏|生鲜/,
    weakLocationHints: /冰箱|厨房/,
    tagHints: /生鲜|食品|冷藏|待补货|常用/
  },
  {
    keywords: /雪糕|冰淇淋|速冻|水饺|汤圆|牛排|冷冻|薯条|鸡翅/,
    strongLocationHints: /冷冻|冰柜/,
    weakLocationHints: /冰箱/,
    tagHints: /冷冻|食品|囤货/
  },
  {
    keywords: /酱油|生抽|老抽|醋|盐|糖|食用油|橄榄油|面条|大米|面粉|料酒|蚝油|豆瓣酱|火锅底料|咖啡豆|茶叶|蜂蜜/,
    strongLocationHints: /调料|粮油/,
    weakLocationHints: /橱柜|吊柜|厨房|储物/,
    tagHints: /耗材|厨房|食品|常用/
  },
  {
    keywords: /薯片|饼干|巧克力|坚果|瓜子|牛肉干|辣条|糖果|海苔|面包|糕点|零食|可乐|雪碧|汽水|饮料|苏打水|茶饮/,
    strongLocationHints: /零食/,
    weakLocationHints: /餐边柜|茶几|客厅/,
    tagHints: /零食|饮料|食品/
  },
  {
    keywords: /洗发水|护发素|沐浴露|洗面奶|牙膏|牙刷|香皂|洗衣液|柔顺剂|消毒液|马桶|洁厕|浴巾|毛巾|湿巾|棉签/,
    strongLocationHints: /镜柜|洗漱|洗澡|清洁/,
    weakLocationHints: /卫生间|浴室|洗手台|阳台|家政/,
    tagHints: /耗材|日用品|常用|囤货/
  },
  {
    keywords: /抽纸|卷纸|卫生纸|纸巾/,
    strongLocationHints: /电视柜|纸巾|客厅|卫生间/,
    weakLocationHints: /抽屉|储物/,
    tagHints: /耗材|日用品|常用/
  },
  {
    keywords: /面霜|乳液|精华|防晒|口红|面膜|爽肤水|化妆|粉底|眉笔|卸妆|香水|护手霜|润唇膏/,
    strongLocationHints: /梳妆|化妆|镜柜/,
    weakLocationHints: /洗手台|洗漱|卧室/,
    tagHints: /护肤|美妆|常用/
  },
  {
    keywords: /感冒|布洛芬|退烧|创可贴|碘伏|维生素|益生菌|胃药|过敏|药|胶囊|颗粒|滴眼液|体温计|口罩|纱布/,
    strongLocationHints: /药箱|医药|急救|保健/,
    tagHints: /医药|急救|重要/
  },
  {
    keywords: /数据线|充电器|充电宝|插排|插线板|电池|耳机|鼠标|键盘|U盘|硬盘|内存卡|路由器|转接头|Type-?C|HDMI|灯带/i,
    strongLocationHints: /数码|电脑|配件/,
    weakLocationHints: /书桌|书房|电视柜/,
    tagHints: /数码|常用|保修/
  },
  {
    keywords: /螺丝刀|扳手|胶带|剪刀|美工刀|卷尺|钉子|扎带|热熔胶|工具|双面胶|502|强力胶/,
    strongLocationHints: /工具|五金/,
    weakLocationHints: /阳台|玄关|杂物|储物/,
    tagHints: /工具|常用/
  },
  {
    keywords: /笔记本|中性笔|签字笔|文件夹|书|教材|便签|订书机|回形针|马克笔|胶水|打印纸/,
    strongLocationHints: /文具|书架|办公/,
    weakLocationHints: /书桌|书房/,
    tagHints: /文具|办公|常用/
  },
  {
    keywords: /护照|身份证|户口本|发票|合同|房产证|保修卡|银行卡|说明书|钥匙|证件|病历/,
    strongLocationHints: /证件|文件|保险/,
    weakLocationHints: /书房|玄关/,
    tagHints: /重要证件|保修/
  },
  {
    keywords: /袜子|内衣|T恤|衬衫|裤子|外套|羽绒服|毛衣|睡衣|帽子|围巾|拖鞋|运动鞋/,
    strongLocationHints: /衣柜|衣物|换季|鞋柜/,
    weakLocationHints: /卧室|玄关/,
    tagHints: /衣物|季节性/
  },
  {
    keywords: /垃圾袋|保鲜膜|保鲜袋|洗洁精|百洁布|钢丝球|刷子|扫把|拖把|粘毛器|除湿/,
    strongLocationHints: /清洁|家政|水槽|洗手池/,
    weakLocationHints: /阳台|厨房/,
    tagHints: /耗材|日用品|待补货/
  }
];
function suggestLocationAndTags(text, locations, tags) {
  const lower = text.trim();
  if (!lower)
    return { tagIds: [] };
  let bestLocId;
  let bestScore = 0;
  const matchedTagIds = /* @__PURE__ */ new Set();
  for (const rule of SUGGESTION_RULES) {
    if (!rule.keywords.test(lower))
      continue;
    if (locations.length > 0) {
      for (const loc of locations) {
        const depth = getLocationPath(locations, loc.id).length;
        let score = 0;
        if (rule.strongLocationHints.test(loc.name)) {
          score = 100 + depth * 5;
        } else if (rule.weakLocationHints && rule.weakLocationHints.test(loc.name)) {
          score = 30 + depth * 3;
        } else {
          const pathText = getLocationPath(locations, loc.id).map((p) => p.name).join(" ");
          if (rule.strongLocationHints.test(pathText)) {
            score = 60 + depth * 2;
          } else if (rule.weakLocationHints && rule.weakLocationHints.test(pathText)) {
            score = 15 + depth;
          }
        }
        if (score > bestScore) {
          bestScore = score;
          bestLocId = loc.id;
        }
      }
    }
    for (const tag of tags) {
      if (rule.tagHints.test(tag.name)) {
        matchedTagIds.add(tag.id);
      }
    }
  }
  return {
    locationId: bestLocId,
    tagIds: Array.from(matchedTagIds).slice(0, 3)
  };
}

// dist/stats.js
function filterPurchasesByPeriod(purchases, period, anchorMonth) {
  const live = purchases.filter((p) => !p.deletedAt);
  const now = /* @__PURE__ */ new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthKey = anchorMonth && /^\d{4}-\d{2}$/.test(anchorMonth) ? anchorMonth : defaultMonth;
  const [ay, am] = monthKey.split("-").map(Number);
  if (period === "month") {
    const records = live.filter((p) => p.purchasedAt.startsWith(monthKey));
    return { records, label: `${ay}\u5E74${am}\u6708`, monthKey };
  }
  if (period === "recent3") {
    const allowed = /* @__PURE__ */ new Set();
    for (let i = 0; i < 3; i++) {
      const d = new Date(ay, am - 1 - i, 1);
      allowed.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
    const records = live.filter((p) => allowed.has(p.purchasedAt.slice(0, 7)));
    return { records, label: "\u8FD13\u4E2A\u6708", monthKey };
  }
  if (period === "year") {
    const yearStr = String(ay);
    const records = live.filter((p) => p.purchasedAt.startsWith(yearStr));
    return { records, label: `${yearStr}\u5E74`, monthKey };
  }
  return { records: [...live], label: "\u5168\u90E8\u8BB0\u5F55", monthKey };
}
function computePurchaseStats(purchases, items, locations, tags, period, anchorMonth) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o;
  const { records, label, monthKey } = filterPurchasesByPeriod(purchases, period, anchorMonth);
  const tagMap = new Map(tags.map((t) => [t.id, t]));
  const itemById = new Map(items.map((it) => [it.id, it]));
  let totalAmount = 0;
  let totalDiscount = 0;
  let lineItemCount = 0;
  let totalUnits = 0;
  let inventoriedCount = 0;
  const merchantMap = /* @__PURE__ */ new Map();
  const locationMap = /* @__PURE__ */ new Map();
  const tagAggMap = /* @__PURE__ */ new Map();
  const sourceMap = /* @__PURE__ */ new Map();
  const trendMap = /* @__PURE__ */ new Map();
  const freqMap = /* @__PURE__ */ new Map();
  const sourceNames = {
    receipt: "\u7EB8\u8D28\u5C0F\u7968",
    order: "\u8BA2\u5355\u622A\u56FE",
    text: "\u6587\u5B57\u62C6\u89E3",
    manual: "\u624B\u52A8\u5F55\u5165"
  };
  for (const p of records) {
    totalAmount += p.totalAmount || 0;
    totalDiscount += p.discountAmount || 0;
    const mKey = (p.platform || p.merchant || "\u5176\u4ED6").trim();
    const mEntry = (_a = merchantMap.get(mKey)) != null ? _a : { amount: 0, count: 0 };
    mEntry.amount += p.totalAmount || 0;
    mEntry.count += 1;
    merchantMap.set(mKey, mEntry);
    const sKey = p.sourceType || "manual";
    const sEntry = (_b = sourceMap.get(sKey)) != null ? _b : { amount: 0, count: 0 };
    sEntry.amount += p.totalAmount || 0;
    sEntry.count += 1;
    sourceMap.set(sKey, sEntry);
    let tKey;
    let tLabel;
    if (period === "month") {
      const day = Number(p.purchasedAt.slice(8, 10)) || 1;
      tKey = p.purchasedAt.slice(0, 10);
      tLabel = `${day}\u65E5`;
    } else {
      tKey = p.purchasedAt.slice(0, 7);
      const mo = Number(tKey.slice(5, 7));
      tLabel = `${mo}\u6708`;
    }
    const tEntry = (_c = trendMap.get(tKey)) != null ? _c : { label: tLabel, amount: 0, count: 0 };
    tEntry.amount += p.totalAmount || 0;
    tEntry.count += 1;
    trendMap.set(tKey, tEntry);
    for (const line of p.items) {
      lineItemCount += 1;
      totalUnits += line.quantity || 1;
      const linked = line.linkedItemId ? itemById.get(line.linkedItemId) : void 0;
      if (linked)
        inventoriedCount += 1;
      const targetLocId = (_d = linked == null ? void 0 : linked.locationId) != null ? _d : line.suggestedLocationId;
      const topLoc = getTopLevelLocation(locations, targetLocId);
      const locKey = (_e = topLoc == null ? void 0 : topLoc.id) != null ? _e : "__unassigned__";
      const locEntry = (_g = locationMap.get(locKey)) != null ? _g : {
        label: topLoc ? `${topLoc.icon} ${topLoc.name}` : "\u672A\u5165\u5E93/\u6D88\u8017",
        amount: 0,
        count: 0,
        color: (_f = topLoc == null ? void 0 : topLoc.color) != null ? _f : "#9C968B"
      };
      locEntry.amount += line.subtotal || 0;
      locEntry.count += 1;
      locationMap.set(locKey, locEntry);
      const lineTagIds = (_i = (_h = linked == null ? void 0 : linked.tagIds) != null ? _h : line.suggestedTagIds) != null ? _i : [];
      for (const tid of lineTagIds) {
        const tag = tagMap.get(tid);
        if (!tag)
          continue;
        const ta = (_j = tagAggMap.get(tid)) != null ? _j : { label: tag.name, amount: 0, count: 0, color: tag.color };
        ta.amount += line.subtotal || 0;
        ta.count += 1;
        tagAggMap.set(tid, ta);
      }
      const normName = line.name.replace(/\s+/g, "").replace(/\d+(?:ml|g|kg|l|抽|片|包|瓶|袋|粒)/gi, "").slice(0, 20) || line.name;
      const prevFreq = (_k = freqMap.get(normName)) != null ? _k : {
        name: line.name,
        count: 0,
        totalQty: 0,
        totalAmount: 0,
        lastPurchasedAt: p.purchasedAt,
        avgPrice: 0
      };
      prevFreq.count += 1;
      prevFreq.totalQty = roundMoney(prevFreq.totalQty + (line.quantity || 1));
      prevFreq.totalAmount = roundMoney(prevFreq.totalAmount + (line.subtotal || 0));
      if (p.purchasedAt > prevFreq.lastPurchasedAt) {
        prevFreq.lastPurchasedAt = p.purchasedAt;
        prevFreq.name = line.name;
      }
      prevFreq.avgPrice = prevFreq.totalQty > 0 ? roundMoney(prevFreq.totalAmount / prevFreq.totalQty) : 0;
      freqMap.set(normName, prevFreq);
    }
  }
  const trend = [];
  const [ay, am] = monthKey.split("-").map(Number);
  if (period === "recent3") {
    for (let i = 2; i >= 0; i--) {
      const d = new Date(ay, am - 1 - i, 1);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const e = trendMap.get(k);
      trend.push({
        key: k,
        label: `${d.getMonth() + 1}\u6708`,
        amount: roundMoney((_l = e == null ? void 0 : e.amount) != null ? _l : 0),
        count: (_m = e == null ? void 0 : e.count) != null ? _m : 0
      });
    }
  } else if (period === "year") {
    for (let m = 1; m <= 12; m++) {
      const k = `${ay}-${String(m).padStart(2, "0")}`;
      const e = trendMap.get(k);
      trend.push({
        key: k,
        label: `${m}\u6708`,
        amount: roundMoney((_n = e == null ? void 0 : e.amount) != null ? _n : 0),
        count: (_o = e == null ? void 0 : e.count) != null ? _o : 0
      });
    }
  } else {
    Array.from(trendMap.entries()).sort(([a], [b]) => a.localeCompare(b)).forEach(([k, v]) => {
      trend.push({ key: k, label: v.label, amount: roundMoney(v.amount), count: v.count });
    });
  }
  const withPercent = (arr, denom) => arr.sort((a, b) => b.amount - a.amount).map((item) => ({
    ...item,
    amount: roundMoney(item.amount),
    percent: denom > 0 ? Math.round(item.amount / denom * 100) : 0
  }));
  const palette = ["#7651C7", "#1264D5", "#098340", "#C45300", "#0F7D8C", "#CC3B72"];
  const byMerchant = withPercent(Array.from(merchantMap.entries()).map(([k, v], i) => ({
    key: k,
    label: k,
    amount: v.amount,
    count: v.count,
    color: palette[i % palette.length]
  })), totalAmount);
  const locSum = Array.from(locationMap.values()).reduce((s, v) => s + v.amount, 0);
  const byLocation = withPercent(Array.from(locationMap.entries()).map(([k, v]) => ({
    key: k,
    label: v.label,
    amount: v.amount,
    count: v.count,
    color: v.color
  })), locSum);
  const tagSum = Array.from(tagAggMap.values()).reduce((s, v) => s + v.amount, 0);
  const byTag = withPercent(Array.from(tagAggMap.entries()).map(([k, v]) => ({
    key: k,
    label: v.label,
    amount: v.amount,
    count: v.count,
    color: v.color
  })), tagSum);
  const bySource = withPercent(Array.from(sourceMap.entries()).map(([k, v], i) => {
    var _a2;
    return {
      key: k,
      label: (_a2 = sourceNames[k]) != null ? _a2 : k,
      amount: v.amount,
      count: v.count,
      color: palette[i % palette.length]
    };
  }), totalAmount);
  const frequentItems = Array.from(freqMap.values()).sort((a, b) => b.totalAmount - a.totalAmount).slice(0, 10);
  return {
    periodLabel: label,
    totalAmount: roundMoney(totalAmount),
    totalDiscount: roundMoney(totalDiscount),
    orderCount: records.length,
    lineItemCount,
    totalUnits: roundMoney(totalUnits),
    avgOrderAmount: records.length > 0 ? roundMoney(totalAmount / records.length) : 0,
    inventoriedCount,
    trend,
    byMerchant,
    byLocation,
    byTag,
    bySource,
    frequentItems
  };
}
function getDaysUntilExpiry(expiryDate) {
  if (!expiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate))
    return void 0;
  const now = /* @__PURE__ */ new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const [y, m, d] = expiryDate.split("-").map(Number);
  const exp = new Date(y, m - 1, d).getTime();
  return Math.round((exp - today) / (1e3 * 60 * 60 * 24));
}
function computeInventoryAlerts(items, soonDays = 30) {
  const active = items.filter((it) => !it.deletedAt && (it.status === "in_stock" || it.status === "lent"));
  const expired = [];
  const expiringSoon = [];
  const lowStock = [];
  const untagged = [];
  for (const item of active) {
    const days = getDaysUntilExpiry(item.expiryDate);
    if (days !== void 0) {
      if (days < 0)
        expired.push(item);
      else if (days <= soonDays)
        expiringSoon.push(item);
    }
    if (item.lowStockThreshold !== void 0 && item.quantity <= item.lowStockThreshold) {
      lowStock.push(item);
    }
    if (item.tagIds.length === 0) {
      untagged.push(item);
    }
  }
  return { expired, expiringSoon, lowStock, untagged };
}
function csvCell(val) {
  const s = val === void 0 || val === null ? "" : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}
function exportItemsToCsv(items, locations, tags) {
  const tagMap = new Map(tags.map((t) => [t.id, t.name]));
  const statusMap = {
    in_stock: "\u5728\u5E93",
    used_up: "\u5DF2\u7528\u5B8C",
    discarded: "\u5DF2\u4E22\u5F03",
    lent: "\u5DF2\u501F\u51FA"
  };
  const header = ["\u540D\u79F0", "\u4F4D\u7F6E\u8DEF\u5F84", "\u6807\u7B7E", "\u6570\u91CF", "\u5355\u4F4D", "\u5355\u4EF7(\u5143)", "\u5C0F\u8BA1(\u5143)", "\u54C1\u724C", "\u89C4\u683C", "\u751F\u4EA7\u65E5\u671F", "\u8FC7\u671F\u65E5\u671F", "\u8D2D\u4E70\u65E5\u671F", "\u72B6\u6001", "\u5907\u6CE8"];
  const rows = items.filter((it) => !it.deletedAt).map((it) => {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    return [
      it.name,
      formatLocationPath(locations, it.locationId),
      it.tagIds.map((id) => tagMap.get(id)).filter(Boolean).join(" / "),
      it.quantity,
      it.unit,
      (_a = it.price) != null ? _a : "",
      it.price !== void 0 ? roundMoney(it.price * (it.quantity || 1)) : "",
      (_b = it.brand) != null ? _b : "",
      (_c = it.spec) != null ? _c : "",
      (_d = it.productionDate) != null ? _d : "",
      (_e = it.expiryDate) != null ? _e : "",
      (_f = it.purchaseDate) != null ? _f : "",
      (_g = statusMap[it.status]) != null ? _g : it.status,
      (_h = it.note) != null ? _h : ""
    ];
  });
  return "\uFEFF" + [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
}
function summarizePlans(plans = []) {
  const now = /* @__PURE__ */ new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  let pendingBuy = 0;
  let pendingTodo = 0;
  let pendingNote = 0;
  let completedCount = 0;
  let estimatedBuyTotal = 0;
  let overdueCount = 0;
  for (const p of plans) {
    if (p.completed) {
      completedCount += 1;
      continue;
    }
    if (p.type === "buy") {
      pendingBuy += 1;
      if (p.estimatedPrice && p.estimatedPrice > 0) {
        estimatedBuyTotal += p.estimatedPrice * (p.quantity && p.quantity > 0 ? p.quantity : 1);
      }
    } else if (p.type === "todo") {
      pendingTodo += 1;
    } else {
      pendingNote += 1;
    }
    if (p.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(p.dueDate) && p.dueDate < today) {
      overdueCount += 1;
    }
  }
  return {
    pendingBuy,
    pendingTodo,
    pendingNote,
    pendingTotal: pendingBuy + pendingTodo + pendingNote,
    completedCount,
    estimatedBuyTotal: roundMoney(estimatedBuyTotal),
    overdueCount
  };
}
function exportPurchasesToCsv(purchases) {
  var _a, _b, _c, _d, _e, _f, _g, _h, _i;
  const sourceNames = {
    receipt: "\u7EB8\u8D28\u5C0F\u7968",
    order: "\u8BA2\u5355\u622A\u56FE",
    text: "\u6587\u5B57\u62C6\u89E3",
    manual: "\u624B\u52A8\u5F55\u5165"
  };
  const header = ["\u65E5\u671F", "\u5546\u5BB6", "\u5E73\u53F0", "\u6765\u6E90", "\u8BA2\u5355\u603B\u4EF7(\u5143)", "\u4F18\u60E0(\u5143)", "\u5546\u54C1\u540D\u79F0", "\u6570\u91CF", "\u5355\u4EF7(\u5143)", "\u5C0F\u8BA1(\u5143)", "\u89C4\u683C", "\u5907\u6CE8"];
  const rows = [];
  for (const p of purchases.filter((row) => !row.deletedAt)) {
    if (p.items.length === 0) {
      rows.push([p.purchasedAt, p.merchant, (_a = p.platform) != null ? _a : "", (_b = sourceNames[p.sourceType]) != null ? _b : p.sourceType, p.totalAmount, (_c = p.discountAmount) != null ? _c : "", "", "", "", "", "", (_d = p.note) != null ? _d : ""]);
      continue;
    }
    for (const line of p.items) {
      rows.push([
        p.purchasedAt,
        p.merchant,
        (_e = p.platform) != null ? _e : "",
        (_f = sourceNames[p.sourceType]) != null ? _f : p.sourceType,
        p.totalAmount,
        (_g = p.discountAmount) != null ? _g : "",
        line.name,
        line.quantity,
        line.unitPrice,
        line.subtotal,
        (_h = line.spec) != null ? _h : "",
        (_i = p.note) != null ? _i : ""
      ]);
    }
  }
  return "\uFEFF" + [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
}

// dist/aiVision.js
function buildVisionPrompt(task, locations, tags) {
  const locList = locations.slice(0, 60).map((l) => `- ${l.id}: ${formatLocationPath(locations, l.id)}`).join("\n");
  const tagList = tags.slice(0, 40).map((t) => `- ${t.id}: ${t.name}`).join("\n");
  if (task === "package") {
    return `\u4F60\u662F\u4E00\u4E2A\u5BB6\u5EAD\u7269\u54C1\u6536\u7EB3\u52A9\u624B\u3002\u8BF7\u8BC6\u522B\u8FD9\u5F20\u7269\u54C1\u6216\u5546\u54C1\u5305\u88C5\u7167\u7247\u4E2D\u7684\u6587\u5B57\u4E0E\u5173\u952E\u4FE1\u606F\uFF0C\u5E76\u4E25\u683C\u53EA\u8FD4\u56DE\u4E00\u6BB5 JSON\uFF08\u4E0D\u8981 markdown \u4EE3\u7801\u5757\u6216\u591A\u4F59\u89E3\u91CA\uFF09\uFF1A
{
  "name": "\u7269\u54C1\u540D\u79F0\uFF08\u7B80\u6D01\u51C6\u786E\uFF09",
  "brand": "\u54C1\u724C\uFF08\u6CA1\u6709\u586Bnull\uFF09",
  "spec": "\u89C4\u683C\u6216\u51C0\u542B\u91CF\uFF08\u5982500ml\u300124\u62BD\uFF0C\u6CA1\u6709\u586Bnull\uFF09",
  "barcode": "\u6761\u5F62\u7801\u6570\u5B57\uFF08\u6CA1\u6709\u586Bnull\uFF09",
  "price": \u6570\u5B57\u6216null,
  "productionDate": "YYYY-MM-DD\u6216null",
  "shelfLifeText": "\u4FDD\u8D28\u671F\u539F\u6587\u598212\u4E2A\u6708\u6216null",
  "expiryDate": "YYYY-MM-DD\u6216null\uFF08\u5982\u80FD\u6839\u636E\u751F\u4EA7\u65E5\u671F\u548C\u4FDD\u8D28\u671F\u63A8\u7B97\u8BF7\u7B97\u51FA\uFF09",
  "suggestedLocationId": "\u4ECE\u4E0B\u65B9\u4F4D\u7F6E\u5217\u8868\u4E2D\u9009\u6700\u5408\u9002\u7684\u4E00\u4E2Aid\u6216null",
  "suggestedTagIds": ["\u4ECE\u4E0B\u65B9\u6807\u7B7E\u5217\u8868\u4E2D\u90091-3\u4E2A\u6700\u5408\u9002id"],
  "rawText": "\u8BC6\u522B\u51FA\u7684\u5173\u952E\u539F\u6587\u6458\u8981"
}

\u7528\u6237\u73B0\u6709\u4F4D\u7F6E\u5217\u8868\uFF1A
${locList || "\uFF08\u6682\u65E0\uFF09"}

\u7528\u6237\u73B0\u6709\u6807\u7B7E\u5217\u8868\uFF1A
${tagList || "\uFF08\u6682\u65E0\uFF09"}`;
  }
  const sceneLabel = task === "order" ? "\u7535\u5546/\u5916\u5356\u8BA2\u5355\u622A\u56FE\uFF08\u53EF\u80FD\u5305\u542B\u591A\u4EF6\u5546\u54C1\uFF09" : "\u7EB8\u8D28\u8D2D\u7269\u5C0F\u7968/\u6536\u636E";
  return `\u4F60\u662F\u4E00\u4E2A\u8D2D\u7269\u8BB0\u8D26\u4E0E\u5BB6\u5EAD\u6536\u7EB3\u8BC6\u522B\u52A9\u624B\u3002\u8BF7\u4ED4\u7EC6\u8BC6\u522B\u8FD9\u5F20${sceneLabel}\u4E2D\u7684\u6240\u6709\u8D2D\u4E70\u660E\u7EC6\uFF0C\u5E76\u4E25\u683C\u53EA\u8FD4\u56DE\u4E00\u6BB5 JSON\uFF08\u4E0D\u8981 markdown \u4EE3\u7801\u5757\u6216\u591A\u4F59\u89E3\u91CA\uFF09\uFF1A
{
  "merchant": "\u5546\u5BB6\u6216\u5E97\u94FA\u540D\u79F0",
  "platform": "\u5E73\u53F0\uFF08\u5982\u6DD8\u5B9D/\u4EAC\u4E1C/\u62FC\u591A\u591A/\u7F8E\u56E2/\u5C71\u59C6/\u76D2\u9A6C\uFF0C\u6CA1\u6709\u586Bnull\uFF09",
  "purchasedAt": "YYYY-MM-DD\uFF08\u770B\u4E0D\u6E05\u586B${todayISO()}\uFF09",
  "totalAmount": \u5B9E\u4ED8\u603B\u91D1\u989D\u6570\u5B57,
  "discountAmount": \u4F18\u60E0\u91D1\u989D\u6570\u5B57\u62160,
  "items": [
    {
      "name": "\u5546\u54C1\u540D\u79F0",
      "quantity": \u6570\u91CF\u6570\u5B57,
      "unit": "\u5355\u4F4D\uFF08\u5982\u4EF6/\u74F6/\u76D2/kg\uFF09",
      "unitPrice": \u5355\u4EF7\u6570\u5B57,
      "subtotal": \u5C0F\u8BA1\u91D1\u989D\u6570\u5B57,
      "spec": "\u89C4\u683C\u6216null",
      "suggestedLocationId": "\u4ECE\u4E0B\u65B9\u4F4D\u7F6E\u5217\u8868\u4E2D\u9009\u6700\u5408\u9002\u7684id\u6216null",
      "suggestedTagIds": ["\u6807\u7B7Eid\u6570\u7EC4"]
    }
  ],
  "rawText": "\u8BC6\u522B\u51FA\u7684\u5173\u952E\u539F\u6587"
}

\u6CE8\u610F\uFF1A\u5FFD\u7565\u8FD0\u8D39\u8BF4\u660E/\u79EF\u5206/\u6536\u94F6\u5458/\u7535\u8BDD\u7B49\u975E\u5546\u54C1\u4FE1\u606F\uFF1B\u786E\u4FDD\u6BCF\u4EF6\u5546\u54C1\u6570\u91CF\xD7\u5355\u4EF7\u5C3D\u91CF\u7B49\u4E8E\u5C0F\u8BA1\u3002

\u7528\u6237\u73B0\u6709\u4F4D\u7F6E\u5217\u8868\uFF1A
${locList || "\uFF08\u6682\u65E0\uFF09"}

\u7528\u6237\u73B0\u6709\u6807\u7B7E\u5217\u8868\uFF1A
${tagList || "\uFF08\u6682\u65E0\uFF09"}`;
}
function buildVisionRequestPayload(settings, imageDataUrl, task, locations, tags) {
  const baseUrl = settings.aiBaseUrl.replace(/\/+$/, "");
  const url = baseUrl.endsWith("/chat/completions") ? baseUrl : `${baseUrl}/chat/completions`;
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${settings.aiApiKey.trim()}`
  };
  const body = {
    model: settings.aiModel.trim() || "qwen-vl-plus",
    temperature: 0.1,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: buildVisionPrompt(task, locations, tags) },
          { type: "image_url", image_url: { url: imageDataUrl } }
        ]
      }
    ]
  };
  return { url, headers, body };
}
function extractJsonFromModelText(text) {
  if (!text)
    throw new Error("AI \u8FD4\u56DE\u5185\u5BB9\u4E3A\u7A7A");
  let cleaned = text.trim();
  const fence = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence)
    cleaned = fence[1].trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("\u672A\u80FD\u4ECE AI \u8FD4\u56DE\u4E2D\u89E3\u6790\u51FA JSON");
  }
  const slice = cleaned.slice(start, end + 1).replace(/,\s*([}\]])/g, "$1");
  return JSON.parse(slice);
}
function normalizeAiReceiptResult(json, locations, tags) {
  const locIdSet = new Set(locations.map((l) => l.id));
  const tagIdSet = new Set(tags.map((t) => t.id));
  const rawItems = Array.isArray(json.items) ? json.items : [];
  const items = rawItems.map((entry) => {
    var _a;
    const obj = entry != null ? entry : {};
    const name = String((_a = obj.name) != null ? _a : "").trim();
    if (!name)
      return null;
    const quantity = Number(obj.quantity) > 0 ? roundMoney(Number(obj.quantity)) : 1;
    const subtotalNum = Number(obj.subtotal);
    const unitPriceNum = Number(obj.unitPrice);
    const subtotal = Number.isFinite(subtotalNum) && subtotalNum > 0 ? roundMoney(subtotalNum) : Number.isFinite(unitPriceNum) && unitPriceNum > 0 ? roundMoney(unitPriceNum * quantity) : 0;
    const unitPrice = Number.isFinite(unitPriceNum) && unitPriceNum > 0 ? roundMoney(unitPriceNum) : quantity > 0 ? roundMoney(subtotal / quantity) : 0;
    const fallback = suggestLocationAndTags(name, locations, tags);
    const locCandidate = typeof obj.suggestedLocationId === "string" ? obj.suggestedLocationId : void 0;
    const rawTags = Array.isArray(obj.suggestedTagIds) ? obj.suggestedTagIds.filter((t) => typeof t === "string" && tagIdSet.has(t)) : [];
    return {
      id: createId("pli"),
      name,
      quantity,
      unit: obj.unit ? String(obj.unit) : "\u4EF6",
      unitPrice,
      subtotal,
      spec: obj.spec && obj.spec !== "null" ? String(obj.spec) : void 0,
      suggestedLocationId: locCandidate && locIdSet.has(locCandidate) ? locCandidate : fallback.locationId,
      suggestedTagIds: rawTags.length > 0 ? rawTags : fallback.tagIds,
      addToInventory: true,
      checked: true
    };
  }).filter((v) => v !== null);
  const computedSubtotal = roundMoney(items.reduce((s, it) => s + it.subtotal, 0));
  const discountRaw = Number(json.discountAmount);
  const discountAmount = Number.isFinite(discountRaw) && discountRaw > 0 ? roundMoney(discountRaw) : void 0;
  const totalRaw = Number(json.totalAmount);
  const totalAmount = Number.isFinite(totalRaw) && totalRaw > 0 ? roundMoney(totalRaw) : roundMoney(Math.max(0, computedSubtotal - (discountAmount != null ? discountAmount : 0)));
  const expected = roundMoney(Math.max(0, computedSubtotal - (discountAmount != null ? discountAmount : 0)));
  const sumMismatch = items.length > 0 && Math.abs(expected - totalAmount) > 0.5;
  const purchasedAt = typeof json.purchasedAt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(json.purchasedAt) ? json.purchasedAt : todayISO();
  return {
    merchant: typeof json.merchant === "string" && json.merchant.trim() ? json.merchant.trim() : "\u672A\u8BC6\u522B\u5546\u5BB6",
    platform: typeof json.platform === "string" && json.platform !== "null" && json.platform.trim() ? json.platform.trim() : void 0,
    purchasedAt,
    totalAmount,
    discountAmount,
    items,
    sumMismatch,
    computedSubtotal,
    rawText: typeof json.rawText === "string" ? json.rawText : "",
    warnings: sumMismatch ? [`\u660E\u7EC6\u5C0F\u8BA1 \xA5${computedSubtotal.toFixed(2)} \u4E0E\u603B\u4EF7 \xA5${totalAmount.toFixed(2)} \u5B58\u5728\u5DEE\u5F02\uFF0C\u8BF7\u6838\u5BF9\u3002`] : []
  };
}
function normalizeAiPackageResult(json, locations, tags) {
  var _a;
  const locIdSet = new Set(locations.map((l) => l.id));
  const tagIdSet = new Set(tags.map((t) => t.id));
  const name = typeof json.name === "string" && json.name.trim() ? json.name.trim() : "\u672A\u8BC6\u522B\u7269\u54C1";
  const fallback = suggestLocationAndTags(`${name} ${String((_a = json.brand) != null ? _a : "")}`, locations, tags);
  const locCandidate = typeof json.suggestedLocationId === "string" ? json.suggestedLocationId : void 0;
  const rawTags = Array.isArray(json.suggestedTagIds) ? json.suggestedTagIds.filter((t) => typeof t === "string" && tagIdSet.has(t)) : [];
  const priceNum = Number(json.price);
  const strOrUndef = (v) => typeof v === "string" && v.trim() && v.trim() !== "null" ? v.trim() : void 0;
  const dateOrUndef = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.trim()) ? v.trim() : void 0;
  return {
    name,
    brand: strOrUndef(json.brand),
    spec: strOrUndef(json.spec),
    barcode: strOrUndef(json.barcode),
    price: Number.isFinite(priceNum) && priceNum > 0 ? roundMoney(priceNum) : void 0,
    productionDate: dateOrUndef(json.productionDate),
    shelfLifeText: strOrUndef(json.shelfLifeText),
    expiryDate: dateOrUndef(json.expiryDate),
    suggestedLocationId: locCandidate && locIdSet.has(locCandidate) ? locCandidate : fallback.locationId,
    suggestedTagIds: rawTags.length > 0 ? rawTags : fallback.tagIds,
    rawText: typeof json.rawText === "string" ? json.rawText : ""
  };
}

// dist/sampleData.js
function offsetDate(daysFromToday) {
  const d = /* @__PURE__ */ new Date();
  d.setDate(d.getDate() + daysFromToday);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
function createStarterLocationsData() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return {
    version: SCHEMA_VERSION,
    updatedAt: now,
    settings: { ...DEFAULT_OCR_SETTINGS },
    tags: [
      { id: "tag_common", name: "\u5E38\u7528", color: "#7651C7", createdAt: now },
      { id: "tag_consumable", name: "\u8017\u6750", color: "#098340", createdAt: now },
      { id: "tag_food", name: "\u98DF\u54C1", color: "#996200", createdAt: now },
      { id: "tag_med", name: "\u533B\u836F\u6025\u6551", color: "#C63636", createdAt: now },
      { id: "tag_digital", name: "\u6570\u7801\u914D\u4EF6", color: "#1264D5", createdAt: now },
      { id: "tag_warranty", name: "\u4FDD\u4FEE\u4E2D", color: "#7651C7", createdAt: now },
      { id: "tag_doc", name: "\u91CD\u8981\u8BC1\u4EF6", color: "#0F7D8C", createdAt: now },
      { id: "tag_restock", name: "\u5F85\u8865\u8D27", color: "#C45300", createdAt: now }
    ],
    locations: [
      { id: "loc_living", parentId: null, name: "\u5BA2\u5385", icon: "\u{1F6CB}\uFE0F", color: "#7651C7", code: "KT", sortOrder: 1, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_living_tv", parentId: "loc_living", name: "\u7535\u89C6\u67DC", icon: "\u{1F5C4}\uFE0F", color: "#7651C7", code: "KT-01", sortOrder: 1, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_living_tv_l", parentId: "loc_living_tv", name: "\u5DE6\u4FA7\u62BD\u5C49", icon: "\u{1F4E6}", color: "#7651C7", code: "KT-01-A", sortOrder: 1, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_living_snack", parentId: "loc_living", name: "\u9910\u8FB9\u67DC\u96F6\u98DF\u7BB1", icon: "\u{1F9FA}", color: "#C45300", code: "KT-02", sortOrder: 2, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_kitchen", parentId: null, name: "\u53A8\u623F", icon: "\u{1F373}", color: "#098340", code: "CF", sortOrder: 2, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_kitchen_fridge", parentId: "loc_kitchen", name: "\u51B0\u7BB1", icon: "\u{1F9CA}", color: "#1264D5", code: "CF-01", sortOrder: 1, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_kitchen_fridge_cold", parentId: "loc_kitchen_fridge", name: "\u51B7\u85CF\u5BA4\u4E2D\u5C42", icon: "\u{1F4E6}", color: "#1264D5", code: "CF-01-A", sortOrder: 1, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_kitchen_spice", parentId: "loc_kitchen", name: "\u540A\u67DC\u8C03\u6599\u5C42", icon: "\u{1F5C4}\uFE0F", color: "#098340", code: "CF-02", sortOrder: 2, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_bedroom", parentId: null, name: "\u5367\u5BA4", icon: "\u{1F6CF}\uFE0F", color: "#CC3B72", code: "WS", sortOrder: 3, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_bedroom_closet", parentId: "loc_bedroom", name: "\u8863\u67DC\u4E0A\u5C42\u7BB1", icon: "\u{1F455}", color: "#CC3B72", code: "WS-01", sortOrder: 1, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_study", parentId: null, name: "\u4E66\u623F", icon: "\u{1F4DA}", color: "#1264D5", code: "SF", sortOrder: 4, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_study_desk", parentId: "loc_study", name: "\u4E66\u684C\u62BD\u5C49", icon: "\u{1F5A5}\uFE0F", color: "#1264D5", code: "SF-01", sortOrder: 1, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_study_digital", parentId: "loc_study_desk", name: "\u6570\u7801\u6536\u7EB3\u76D2", icon: "\u{1F50C}", color: "#1264D5", code: "SF-01-A", sortOrder: 1, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_study_doc", parentId: "loc_study", name: "\u8BC1\u4EF6\u6587\u4EF6\u888B", icon: "\u{1F4E6}", color: "#996200", code: "SF-02", sortOrder: 2, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_bath", parentId: null, name: "\u536B\u751F\u95F4", icon: "\u{1F6BF}", color: "#0F7D8C", code: "WSJ", sortOrder: 5, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_bath_mirror", parentId: "loc_bath", name: "\u955C\u67DC\u4E0B\u5C42", icon: "\u{1F9F4}", color: "#0F7D8C", code: "WSJ-01", sortOrder: 1, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_med", parentId: null, name: "\u7384\u5173\u4E0E\u5E94\u6025", icon: "\u{1F6AA}", color: "#C63636", code: "XG", sortOrder: 6, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_med_box", parentId: "loc_med", name: "\u5BB6\u5EAD\u533B\u836F\u7BB1", icon: "\u{1F48A}", color: "#C63636", code: "XG-01", sortOrder: 1, isDemo: true, createdAt: now, updatedAt: now },
      { id: "loc_tool_box", parentId: "loc_med", name: "\u4E94\u91D1\u5DE5\u5177\u76D2", icon: "\u{1F9F0}", color: "#61646D", code: "XG-02", sortOrder: 2, isDemo: true, createdAt: now, updatedAt: now }
    ],
    items: [
      {
        id: "item_demo_1",
        name: "\u8499\u725B\u7EAF\u725B\u5976",
        locationId: "loc_kitchen_fridge_cold",
        tagIds: ["tag_food", "tag_common"],
        quantity: 6,
        unit: "\u76D2",
        price: 3.3,
        brand: "\u8499\u725B",
        spec: "250ml\xD712",
        productionDate: offsetDate(-20),
        expiryDate: offsetDate(18),
        purchaseDate: offsetDate(-3),
        purchaseRecordId: "pur_demo_1",
        lowStockThreshold: 4,
        status: "in_stock",
        isDemo: true,
        note: "\u793A\u4F8B\u7269\u54C1\uFF1A\u51B7\u85CF\u559D\u66F4\u723D\u53E3",
        createdAt: now,
        updatedAt: now
      },
      {
        id: "item_demo_2",
        name: "\u7EF4\u8FBE\u68C9\u97E7\u62BD\u7EB8",
        locationId: "loc_living_tv_l",
        tagIds: ["tag_consumable", "tag_common"],
        quantity: 2,
        unit: "\u63D0",
        price: 19.9,
        brand: "\u7EF4\u8FBE",
        spec: "3\u5C42100\u62BD\xD76\u5305",
        purchaseDate: offsetDate(-3),
        purchaseRecordId: "pur_demo_1",
        lowStockThreshold: 2,
        status: "in_stock",
        isDemo: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: "item_demo_3",
        name: "Anker 65W \u6C2E\u5316\u9553\u5145\u7535\u5934",
        locationId: "loc_study_digital",
        tagIds: ["tag_digital", "tag_common", "tag_warranty"],
        quantity: 1,
        unit: "\u4E2A",
        price: 129,
        brand: "Anker",
        spec: "2C1A \u4E09\u53E3",
        purchaseDate: offsetDate(-25),
        purchaseRecordId: "pur_demo_2",
        status: "in_stock",
        isDemo: true,
        note: "18\u4E2A\u6708\u8D28\u4FDD\uFF0C\u53D1\u7968\u5728\u8BC1\u4EF6\u6587\u4EF6\u888B",
        createdAt: now,
        updatedAt: now
      },
      {
        id: "item_demo_4",
        name: "\u5E03\u6D1B\u82AC\u7F13\u91CA\u80F6\u56CA",
        locationId: "loc_med_box",
        tagIds: ["tag_med"],
        quantity: 1,
        unit: "\u76D2",
        price: 18.5,
        brand: "\u82AC\u5FC5\u5F97",
        spec: "0.3g\xD720\u7C92",
        expiryDate: offsetDate(260),
        purchaseDate: offsetDate(-40),
        status: "in_stock",
        isDemo: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: "item_demo_5",
        name: "\u6D77\u5929\u7279\u7EA7\u751F\u62BD",
        locationId: "loc_kitchen_spice",
        tagIds: ["tag_food", "tag_consumable", "tag_restock"],
        quantity: 1,
        unit: "\u74F6",
        price: 15.8,
        brand: "\u6D77\u5929",
        spec: "500ml",
        expiryDate: offsetDate(12),
        purchaseDate: offsetDate(-60),
        lowStockThreshold: 1,
        status: "in_stock",
        isDemo: true,
        note: "\u5FEB\u89C1\u5E95\u4E86\uFF0C\u4E0B\u6B21\u4E70\u83DC\u8865\u8D27",
        createdAt: now,
        updatedAt: now
      },
      {
        id: "item_demo_6",
        name: "\u5357\u5B5A5\u53F7\u7535\u6C60",
        locationId: "loc_living_tv_l",
        tagIds: ["tag_consumable", "tag_digital"],
        quantity: 8,
        unit: "\u8282",
        price: 2.2,
        brand: "\u5357\u5B5A",
        spec: "AA\u78B1\u6027\u7535\u6C60",
        purchaseDate: offsetDate(-12),
        status: "in_stock",
        isDemo: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: "item_demo_7",
        name: "\u62A4\u7167\u4E0E\u6237\u53E3\u672C",
        locationId: "loc_study_doc",
        tagIds: ["tag_doc"],
        quantity: 1,
        unit: "\u5957",
        status: "in_stock",
        isDemo: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: "item_demo_8",
        name: "\u8212\u9002\u8FBE\u6297\u654F\u611F\u7259\u818F",
        locationId: "loc_bath_mirror",
        tagIds: ["tag_consumable", "tag_common"],
        quantity: 1,
        unit: "\u652F",
        price: 29.9,
        brand: "\u8212\u9002\u8FBE",
        spec: "100g",
        expiryDate: offsetDate(420),
        purchaseDate: offsetDate(-15),
        status: "in_stock",
        isDemo: true,
        createdAt: now,
        updatedAt: now
      }
    ],
    purchases: [
      {
        id: "pur_demo_1",
        sourceType: "receipt",
        merchant: "\u76D2\u9A6C\u9C9C\u751F",
        platform: "\u76D2\u9A6C",
        purchasedAt: offsetDate(-3),
        totalAmount: 104.5,
        discountAmount: 10,
        items: [
          {
            id: "pli_demo_1",
            name: "\u8499\u725B\u7EAF\u725B\u5976 250ml\xD712",
            quantity: 1,
            unit: "\u7BB1",
            unitPrice: 39.9,
            subtotal: 39.9,
            suggestedLocationId: "loc_kitchen_fridge_cold",
            suggestedTagIds: ["tag_food", "tag_common"],
            linkedItemId: "item_demo_1",
            addToInventory: true,
            checked: true
          },
          {
            id: "pli_demo_2",
            name: "\u7EF4\u8FBE\u68C9\u97E7\u62BD\u7EB8 6\u5305\u63D0",
            quantity: 2,
            unit: "\u63D0",
            unitPrice: 19.9,
            subtotal: 39.8,
            suggestedLocationId: "loc_living_tv_l",
            suggestedTagIds: ["tag_consumable", "tag_common"],
            linkedItemId: "item_demo_2",
            addToInventory: true,
            checked: true
          },
          {
            id: "pli_demo_3",
            name: "\u7EA2\u5BCC\u58EB\u82F9\u679C",
            quantity: 1.5,
            unit: "kg",
            unitPrice: 16.5,
            subtotal: 24.8,
            suggestedLocationId: "loc_kitchen_fridge_cold",
            suggestedTagIds: ["tag_food"],
            addToInventory: false,
            checked: true
          },
          {
            id: "pli_demo_4",
            name: "\u51B0\u9C9C\u4E09\u6587\u9C7C\u5207\u7247",
            quantity: 1,
            unit: "\u76D2",
            unitPrice: 10,
            subtotal: 10,
            suggestedLocationId: "loc_kitchen_fridge_cold",
            suggestedTagIds: ["tag_food"],
            addToInventory: false,
            checked: true
          }
        ],
        ocrText: "\u76D2\u9A6C\u9C9C\u751F\n\u8499\u725B\u7EAF\u725B\u5976 250ml\xD712  1 x 39.90 39.90\n\u7EF4\u8FBE\u68C9\u97E7\u62BD\u7EB8 6\u5305\u63D0  2 x 19.90 39.80\n\u7EA2\u5BCC\u58EB\u82F9\u679C 1.5kg 16.50/kg 24.80\n\u6EE1\u51CF\u4F18\u60E0 -10.00\n\u5B9E\u4ED8 104.50",
        note: "\u793A\u4F8B\u5C0F\u7968\u8BB0\u5F55\uFF0C\u53EF\u5728\u300C\u6211\u7684\u300D\u4E00\u952E\u6E05\u7A7A",
        isDemo: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: "pur_demo_2",
        sourceType: "order",
        merchant: "\u4EAC\u4E1C",
        platform: "\u4EAC\u4E1C",
        purchasedAt: offsetDate(-25),
        totalAmount: 168.8,
        items: [
          {
            id: "pli_demo_5",
            name: "Anker 65W \u6C2E\u5316\u9553\u5145\u7535\u5934",
            quantity: 1,
            unit: "\u4E2A",
            unitPrice: 129,
            subtotal: 129,
            suggestedLocationId: "loc_study_digital",
            suggestedTagIds: ["tag_digital", "tag_warranty"],
            linkedItemId: "item_demo_3",
            addToInventory: true,
            checked: true
          },
          {
            id: "pli_demo_6",
            name: "\u7EFF\u8054 Type-C 100W \u7F16\u7EC7\u6570\u636E\u7EBF 2m",
            quantity: 1,
            unit: "\u6761",
            unitPrice: 39.8,
            subtotal: 39.8,
            suggestedLocationId: "loc_study_digital",
            suggestedTagIds: ["tag_digital"],
            addToInventory: false,
            checked: true
          }
        ],
        note: "\u793A\u4F8B\u8BA2\u5355\u622A\u56FE\u8BB0\u5F55",
        isDemo: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: "pur_demo_3",
        sourceType: "text",
        merchant: "\u5C71\u59C6\u4F1A\u5458\u5546\u5E97",
        platform: "\u5C71\u59C6",
        purchasedAt: offsetDate(-42),
        totalAmount: 217.9,
        items: [
          {
            id: "pli_demo_7",
            name: "Member's Mark \u6DF7\u5408\u575A\u679C",
            quantity: 1,
            unit: "\u7F50",
            unitPrice: 128,
            subtotal: 128,
            suggestedLocationId: "loc_living_snack",
            suggestedTagIds: ["tag_food"],
            addToInventory: false,
            checked: true
          },
          {
            id: "pli_demo_8",
            name: "\u78A7\u6D6A\u6D17\u8863\u51DD\u73E0 52\u9897",
            quantity: 1,
            unit: "\u76D2",
            unitPrice: 89.9,
            subtotal: 89.9,
            suggestedLocationId: "loc_bath_mirror",
            suggestedTagIds: ["tag_consumable"],
            addToInventory: false,
            checked: true
          }
        ],
        note: "\u793A\u4F8B\u4E0A\u6708\u91C7\u8D2D\u8BB0\u5F55",
        isDemo: true,
        createdAt: now,
        updatedAt: now
      }
    ],
    plans: [
      {
        id: "plan_demo_1",
        type: "buy",
        title: "\u6D77\u5929\u7279\u7EA7\u751F\u62BD 500ml",
        completed: false,
        priority: "high",
        dueDate: offsetDate(2),
        quantity: 1,
        unit: "\u74F6",
        estimatedPrice: 15.8,
        locationId: "loc_kitchen_spice",
        tagIds: ["tag_food", "tag_restock"],
        note: "\u5BB6\u91CC\u90A3\u74F6\u5FEB\u89C1\u5E95\u4E14\u4E34\u671F\u4E86",
        isDemo: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: "plan_demo_2",
        type: "buy",
        title: "\u52A0\u539A\u62BD\u7EF3\u5783\u573E\u888B",
        completed: false,
        priority: "normal",
        quantity: 3,
        unit: "\u5377",
        estimatedPrice: 9.9,
        locationId: "loc_kitchen",
        tagIds: ["tag_consumable"],
        isDemo: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: "plan_demo_3",
        type: "todo",
        title: "\u6E05\u7406\u7535\u89C6\u67DC\u5DE6\u62BD\u5C49\u7684\u65E7\u5145\u7535\u7EBF",
        completed: false,
        priority: "normal",
        dueDate: offsetDate(4),
        locationId: "loc_living_tv_l",
        note: "\u987A\u4FBF\u76D8\u70B9 5 \u53F7\u7535\u6C60\u8FD8\u5269\u51E0\u8282",
        isDemo: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: "plan_demo_4",
        type: "note",
        title: "\u5E8A\u5E95\u6536\u7EB3\u7BB1\u5C3A\u5BF8\u5907\u5FD8\uFF1A\u9AD8\u5EA6 \u2264 18cm\u3001\u5BBD\u5EA6 \u2264 45cm",
        completed: false,
        locationId: "loc_bedroom",
        isDemo: true,
        createdAt: now,
        updatedAt: now
      }
    ]
  };
}
function createEmptyData() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  return {
    version: SCHEMA_VERSION,
    updatedAt: now,
    locations: [],
    tags: [
      { id: "tag_common", name: "\u5E38\u7528", color: "#7651C7", createdAt: now },
      { id: "tag_consumable", name: "\u8017\u6750", color: "#098340", createdAt: now },
      { id: "tag_food", name: "\u98DF\u54C1", color: "#996200", createdAt: now },
      { id: "tag_restock", name: "\u5F85\u8865\u8D27", color: "#C45300", createdAt: now }
    ],
    items: [],
    purchases: [],
    plans: [],
    settings: { ...DEFAULT_OCR_SETTINGS }
  };
}

// dist/backup.js
function buildBackupPayload(data, photos) {
  var _a;
  return {
    app: "memory-box",
    version: SCHEMA_VERSION,
    exportedAt: nowISO(),
    updatedAt: data.updatedAt,
    locations: data.locations,
    tags: data.tags,
    items: data.items,
    purchases: data.purchases,
    plans: (_a = data.plans) != null ? _a : [],
    settings: {
      ...data.settings,
      // Do not silently leak API keys in exported backups unless user wants,
      // preserve baseUrl/model/mode cleanly
      aiApiKey: ""
    },
    ...photos ? { photos } : {}
  };
}
function parseBackupJson(raw) {
  var _a;
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object") {
    throw new Error("\u5907\u4EFD\u6587\u4EF6\u683C\u5F0F\u65E0\u6548");
  }
  if (!Array.isArray(parsed.locations) || !Array.isArray(parsed.items)) {
    throw new Error("\u5907\u4EFD\u7F3A\u5C11\u4F4D\u7F6E\u6216\u7269\u54C1\u6570\u636E");
  }
  return {
    app: "memory-box",
    version: typeof parsed.version === "number" ? parsed.version : SCHEMA_VERSION,
    exportedAt: typeof parsed.exportedAt === "string" ? parsed.exportedAt : nowISO(),
    updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : nowISO(),
    locations: parsed.locations,
    tags: Array.isArray(parsed.tags) ? parsed.tags : [],
    items: parsed.items,
    purchases: Array.isArray(parsed.purchases) ? parsed.purchases : [],
    plans: Array.isArray(parsed.plans) ? parsed.plans : [],
    settings: {
      ...DEFAULT_OCR_SETTINGS,
      ...(_a = parsed.settings) != null ? _a : {}
    },
    photos: parsed.photos && typeof parsed.photos === "object" ? parsed.photos : void 0
  };
}
function mergeAppData(current, incoming) {
  var _a, _b;
  const mergeById = (a, b) => {
    const map = /* @__PURE__ */ new Map();
    for (const row of a)
      map.set(row.id, row);
    for (const row of b) {
      const prev = map.get(row.id);
      if (!prev) {
        map.set(row.id, row);
      } else if (row.updatedAt && (!prev.updatedAt || row.updatedAt >= prev.updatedAt)) {
        map.set(row.id, row);
      }
    }
    return Array.from(map.values());
  };
  return {
    version: SCHEMA_VERSION,
    updatedAt: nowISO(),
    locations: mergeById(current.locations, incoming.locations),
    tags: mergeById(current.tags, incoming.tags),
    items: mergeById(current.items, incoming.items),
    purchases: mergeById(current.purchases, incoming.purchases),
    plans: mergeById((_a = current.plans) != null ? _a : [], (_b = incoming.plans) != null ? _b : []),
    settings: {
      ...incoming.settings,
      ...current.settings,
      aiApiKey: current.settings.aiApiKey || incoming.settings.aiApiKey || ""
    }
  };
}
function clearDemoData(data) {
  var _a;
  const demoLocIds = new Set(data.locations.filter((l) => l.isDemo).map((l) => l.id));
  const nonDemoItems = data.items.filter((it) => !it.isDemo);
  const usedLocIds = new Set(nonDemoItems.map((it) => it.locationId));
  const locMap = new Map(data.locations.map((l) => [l.id, l]));
  const keepDemoLocIds = /* @__PURE__ */ new Set();
  for (const locId of usedLocIds) {
    let curr = locMap.get(locId);
    while (curr) {
      if (demoLocIds.has(curr.id))
        keepDemoLocIds.add(curr.id);
      curr = curr.parentId ? locMap.get(curr.parentId) : void 0;
    }
  }
  return {
    ...data,
    updatedAt: nowISO(),
    locations: data.locations.filter((l) => !l.isDemo || keepDemoLocIds.has(l.id)),
    items: nonDemoItems,
    purchases: data.purchases.filter((p) => !p.isDemo),
    plans: ((_a = data.plans) != null ? _a : []).filter((p) => !p.isDemo)
  };
}

// dist/qr.js
var import_qrcode = __toESM(require_qrcode(), 1);
var LOC_QR_PREFIX = "memorybox://loc/";
function encodeLocationQr(locationId) {
  return `${LOC_QR_PREFIX}${locationId.trim()}`;
}
function decodeScanPayload(raw) {
  const s = (raw || "").trim();
  if (s.startsWith(LOC_QR_PREFIX)) {
    const locationId = s.slice(LOC_QR_PREFIX.length).split(/[?#\s]/)[0].trim();
    if (locationId)
      return { kind: "location", locationId };
  }
  if (/^\d{8,14}$/.test(s)) {
    return { kind: "barcode", barcode: s };
  }
  return { kind: "text", text: s };
}
function buildQrMatrix(text, level = "M") {
  const qr = (0, import_qrcode.create)(text || "memorybox", { errorCorrectionLevel: level });
  const size = qr.modules.size;
  const rows = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) {
      row.push(Boolean(qr.modules.get(r, c)));
    }
    rows.push(row);
  }
  return { size, rows };
}
function buildQrSvg(text, sizePx = 180, fg = "#18181B", bg = "#FFFFFF", quietZone = 2) {
  const { size, rows } = buildQrMatrix(text);
  const total = size + quietZone * 2;
  const rects = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (rows[r][c]) {
        rects.push(`<rect x="${c + quietZone}" y="${r + quietZone}" width="1" height="1"/>`);
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${bg}"/><g fill="${fg}">${rects.join("")}</g></svg>`;
}
