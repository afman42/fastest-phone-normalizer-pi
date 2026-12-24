# Fastest Phone Normalizer

[![make.fun · u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/afman42/fastest-phone-normalizer-pi/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/afman42/fastest-phone-normalizer-pi/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)

Dependency-free, single-pass ASCII phone normalization for Node 22.18+.
Produces E.164 numbers or `INVALID`, one result per input line.

## Run

```sh
node main.ts
```

Reads the only `<id>.in` file in `/input`; writes `/output/<id>.out` once.
Standard input is unused. Input/output directory overrides:

```sh
MAKEFUN_INPUT_DIR=./input MAKEFUN_OUTPUT_DIR=./output node main.ts
```

Example: `+49 (0)30 1234567 ext. 12` becomes `+49301234567`.

## Implementation

`main.ts` imports `fast.mjs`. One byte loop validates number characters and
extension markers, storing number digits in a reused 64-byte array. Numeric
calling-code lookup uses a compact typed array containing code width, trunk
flag and national-length bits. Output uses a preallocated Buffer with growth
when necessary. No per-line strings or regular expressions in the parser.
Empty lines yield `INVALID`; an empty file yields an empty output file.
LF, CRLF and an unterminated final line are supported.

## Check

```sh
node check.mjs
```

Checks real file I/O with closed stdin and a different working directory,
marker tails, prefix priority, line endings, empty files and output growth.
Temporary check files are removed afterward. No third-party packages needed.

Owner: [afman42](https://github.com/afman42). Repository: `fastest-phone-normalizer-pi`.
Licensed under MIT; see `LICENSE`.
