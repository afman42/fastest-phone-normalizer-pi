import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Real file-channel regression: marker states, prefix priority and line framing.
const root = fileURLToPath(new URL('./.check/', import.meta.url));
const input = root + 'input';
const output = root + 'output';
const cases = [
  ['+1 (415) 555-2671', '+14155552671'],
  ['0044 20 7946 0958', '+442079460958'],
  ['+49 (0)30 1234567', '+49301234567'],
  ['011 61 2 9374 4000', '+61293744000'],
  ['555-0199', 'INVALID'],
  ['47 22 12 34 56', '+14722123456'],
  ['+47 22 12 34 56', '+4722123456'],
  ['020 7946 0958', 'INVALID'],
  ['+0044 20 7946 0958', 'INVALID'],
  ['000 44 20 7946 0958', 'INVALID'],
  ['0011 44 20 7946 0958', 'INVALID'],
  ['001 415 555 2671', '+14155552671'],
  ['+44 0020 7946 0958', 'INVALID'],
  ['+39 06 6982 1234', '+390669821234'],
  ['+34 012 345 678', 'INVALID'],
  ['+234 80 3123 456', 'INVALID'],
  ['+1 123 456 7890', 'INVALID'],
  ['+7 495 1234567', 'INVALID'],
  ['(+44) 20 7946 0958', '+442079460958'],
  ['++44 20 7946 0958', 'INVALID'],
  ['44+20 7946 0958', 'INVALID'],
  ['', 'INVALID'],
  ['+44 20 7946 0958\rX5', 'INVALID'],
];
for (const marker of ['x', 'X', 'ext', 'ExT.', 'extension', 'EXTENSION', '#']) {
  for (const tail of ['5', '\t123456 \t']) {
    cases.push(['+44 20 7946 0958' + marker + tail, '+442079460958']);
  }
}
for (const tail of ['x', 'x1234567', 'ext: 12', 'ex5', 'extx5', 'ext..5', 'extension.5', 'x1 2', 'x1x2', 'exten5', 'ext.']) {
  cases.push(['+44 20 7946 0958 ' + tail, 'INVALID']);
}
cases.push(['tel +1 415 555 2671', 'INVALID']);

function run(text, expected) {
  writeFileSync(input + '/edge.in', text);
  const child = spawnSync(process.execPath, [fileURLToPath(new URL('./main.ts', import.meta.url))], {
    cwd: '/', stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, MAKEFUN_INPUT_DIR: input, MAKEFUN_OUTPUT_DIR: output },
  });
  assert.equal(child.status, 0, child.stderr.toString());
  assert.equal(readFileSync(output + '/edge.out', 'utf8'), expected);
}

try {
  mkdirSync(input, { recursive: true });
  mkdirSync(output, { recursive: true });
  const expected = cases.map(([, answer]) => answer + '\n').join('');
  for (const eol of ['\n', '\r\n']) {
    for (const finalNewline of [false, true]) {
      run(cases.map(([line]) => line).join(eol) + (finalNewline ? eol : ''), expected);
    }
  }
  run('', '');
  run('\n', 'INVALID\n');
  run('\n\n', 'INVALID\nINVALID\n');
  run('\n'.repeat(10000), 'INVALID\n'.repeat(10000));
  console.log(`PASS: ${cases.length} edge lines, LF/CRLF, final newline/no newline, empty file, output growth`);
} finally {
  rmSync(root, { recursive: true, force: true });
}
