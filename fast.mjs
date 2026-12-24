import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Low four bits: trunk flag and code length. Higher bits: national length mask.
const codes = new Uint16Array(1000);
function country(code, trunk, lengths) {
  let mask = 0;
  for (const length of lengths) mask |= 1 << length;
  const width = code < 10 ? 1 : code < 100 ? 2 : 3;
  codes[code] = (mask << 4) | (width << 1) | trunk;
}
country(1, 0, [10]);
country(20, 1, [8, 9, 10]);
country(27, 1, [9]);
country(30, 0, [10]);
country(31, 1, [9]);
country(32, 1, [8, 9]);
country(33, 1, [9]);
country(34, 0, [9]);
country(39, 0, [6, 7, 8, 9, 10, 11]);
country(40, 1, [9]);
country(41, 1, [9]);
country(44, 1, [9, 10]);
country(45, 0, [8]);
country(46, 1, [7, 8, 9]);
country(47, 0, [8]);
country(48, 0, [9]);
country(49, 1, [6, 7, 8, 9, 10, 11]);
country(51, 1, [8, 9]);
country(52, 0, [10]);
country(55, 1, [10, 11]);
country(56, 0, [9]);
country(60, 1, [8, 9, 10]);
country(61, 1, [9]);
country(64, 1, [8, 9, 10]);
country(65, 0, [8]);
country(66, 1, [8, 9]);
country(81, 1, [9, 10]);
country(82, 1, [8, 9, 10]);
country(84, 1, [9, 10]);
country(86, 1, [10, 11]);
country(90, 1, [10]);
country(91, 1, [10]);
country(92, 1, [9, 10]);
country(94, 1, [9]);
country(212, 1, [9]);
country(234, 1, [8, 10]);
country(254, 1, [9]);
country(351, 0, [9]);
country(353, 1, [7, 8, 9]);
country(380, 1, [9]);
country(420, 0, [9]);
country(852, 0, [8]);
country(886, 1, [8, 9]);
country(966, 1, [9]);
country(971, 1, [8, 9]);
country(972, 1, [8, 9]);

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const files = readdirSync(inputDir);
if (files.length !== 1 || !files[0].endsWith('.in')) {
  throw new Error('Expected exactly one .in file');
}
const name = files[0];
const input = readFileSync(inputDir + '/' + name);
const digits = new Uint8Array(64);
const invalid = Buffer.from('INVALID\n');
let output = Buffer.allocUnsafe(input.length + 32);
let written = 0;
let count = 0;
let plus = false;
let bad = false;
let state = 0;
let extensionDigits = 0;
let carriageReturn = false;
let lineStart = 0;

// Expected next letters for the unfinished marker states: ex, ext, extension.
const nextLetter = new Uint8Array(10);
nextLetter[1] = 120;
nextLetter[2] = 116;
nextLetter[5] = 110;
nextLetter[6] = 115;
nextLetter[7] = 105;
nextLetter[8] = 111;
nextLetter[9] = 110;

// One input-byte pass; EOF acts as a terminator only for an unfinished line.
for (let i = 0; i <= input.length; i++) {
  const byte = i === input.length ? 10 : input[i];
  if (byte === 10) {
    if (i === input.length && lineStart === i) break;
    if (written + 24 > output.length) {
      const grown = Buffer.allocUnsafe(output.length * 2 + 32);
      output.copy(grown, 0, 0, written);
      output = grown;
    }

    let start = 0;
    let national = 0;
    let width = 0;
    let implicitUS = false;
    if (state !== 0 && state !== 10 && state !== 11) bad = true;
    if (count === 0) bad = true;
    if (!bad && !plus) {
      if (digits[0] === 48) {
        if (digits[1] === 48) start = 2;
        else if (digits[1] === 49 && digits[2] === 49) start = 3;
        else bad = true;
      } else if (count === 10 && digits[0] >= 50 && digits[0] <= 57) {
        implicitUS = true;
      }
    }

    if (!bad && !implicitUS && (start >= count || digits[start] === 48)) bad = true;
    if (!bad && !implicitUS) {
      // Codes are prefix-free: one, then two, then three digits suffice.
      let code = digits[start] - 48;
      let info = codes[code];
      if (!info) {
        code = code * 10 + digits[start + 1] - 48;
        info = codes[code];
        if (!info) {
          code = code * 10 + digits[start + 2] - 48;
          info = codes[code];
        }
      }
      if (!info) bad = true;
      else {
        width = (info >> 1) & 7;
        national = start + width;
        if ((info & 1) && digits[national] === 48) national++;
        const length = count - national;
        // Bound length before shifting: JS shifts wrap at 32 bits.
        if (length < 6 || length > 11 || !((info >>> 4) & (1 << length))) bad = true;
        else if (code === 1 ? digits[national] < 50 : code !== 39 && digits[national] === 48) bad = true;
      }
    }

    if (bad) {
      invalid.copy(output, written);
      written += 8;
    } else {
      output[written++] = 43;
      if (implicitUS) output[written++] = 49;
      else {
        for (let j = start; j < start + width; j++) output[written++] = digits[j];
        start = national;
      }
      for (let j = start; j < count; j++) output[written++] = digits[j];
      output[written++] = 10;
    }
    count = 0;
    plus = false;
    bad = false;
    state = 0;
    extensionDigits = 0;
    carriageReturn = false;
    lineStart = i + 1;
    continue;
  }
  if (bad) continue;
  // Delay CR validation until the next byte, without reading ahead.
  if (carriageReturn) {
    bad = true;
    continue;
  }
  if (byte === 13) {
    carriageReturn = true;
    continue;
  }

  if (state === 0) {
    if (byte >= 48 && byte <= 57) digits[count++] = byte;
    else if (byte === 43) {
      if (plus || count !== 0) bad = true;
      else plus = true;
    } else if (byte === 32 || byte === 9 || byte === 45 || byte === 46 || byte === 47 || byte === 40 || byte === 41) {
      // Allowed number noise is discarded wherever it occurs.
    } else {
      const lower = byte | 32;
      if (byte === 35 || lower === 120) state = 4;
      else if (lower === 101) state = 1;
      else bad = true;
    }
  } else if (state === 10) {
    if (byte >= 48 && byte <= 57) {
      if (++extensionDigits > 6) bad = true;
    } else if (byte === 32 || byte === 9) state = 11;
    else bad = true;
  } else if (state === 11) {
    if (byte !== 32 && byte !== 9) bad = true;
  } else if (state === 3) {
    // After "ext", a dot completes "ext."; e starts "extension".
    if (byte === 46) state = 4;
    else if ((byte | 32) === 101) state = 5;
    else if (byte >= 48 && byte <= 57) {
      state = 10;
      extensionDigits = 1;
    } else if (byte === 32 || byte === 9) state = 4;
    else bad = true;
  } else if (state === 4) {
    if (byte >= 48 && byte <= 57) {
      state = 10;
      extensionDigits = 1;
    } else if (byte !== 32 && byte !== 9) bad = true;
  } else if ((byte | 32) !== nextLetter[state]) bad = true;
  else state = state === 9 ? 4 : state + 1;
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(outputDir + '/' + name.slice(0, -3) + '.out', output.subarray(0, written));
