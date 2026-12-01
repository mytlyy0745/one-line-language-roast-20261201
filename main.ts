// One-Line Language Roast — entry writer.
//
// The program ships the one-line roast kept in entry.txt beside
// this file: it loads the file, audits it against the competition
// gate, and publishes the exact bytes to $MAKEFUN_OUTPUT_DIR/entry.txt
// (default /output). The published file is then read back and
// compared byte for byte, so a bad write fails here rather than
// in front of the judge.
//
// Gate, from the competition kit: /output/entry.txt must be UTF-8
// text of 1 to 160 characters, a single line, and not only
// whitespace. The trailing newline in the shipped file belongs to
// the file, not the roast: the audit measures the line without it,
// while the bytes published keep it, exactly as shipped.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROAST_LIMIT = 160;

const folder = dirname(fileURLToPath(import.meta.url));
const roastFile = join(folder, "entry.txt");

function stop(why: string): never {
  console.error(`language-roast: ${why}`);
  process.exit(1);
}

function load(): Buffer {
  if (!existsSync(roastFile)) {
    stop(`no entry file at ${roastFile}`);
  }
  try {
    return readFileSync(roastFile);
  } catch (caught) {
    stop(`cannot read ${roastFile}: ${(caught as Error).message}`);
  }
}

function gate(raw: Buffer): string {
  let roast: string;
  try {
    // fatal:true makes bad UTF-8 throw instead of silently
    // replacing bytes with replacement characters.
    roast = new TextDecoder("utf-8", { fatal: true }).decode(raw);
  } catch {
    stop("entry.txt is not valid UTF-8");
  }
  if (roast!.endsWith("\r\n")) roast = roast!.slice(0, -2);
  else if (roast!.endsWith("\n")) roast = roast!.slice(0, -1);

  // One pass over the line: count characters in code points (so
  // an emoji or a star counts as one), reject extra lines and
  // control characters, and notice whether anything visible is
  // actually there.
  let total = 0;
  let visible = false;
  for (const mark of roast!) {
    total += 1;
    if (mark === "\n" || mark === "\r") {
      stop("entry must be a single line");
    }
    const point = mark.codePointAt(0)!;
    if (point < 0x20 || point === 0x7f) {
      stop("entry must not contain control characters");
    }
    if (mark.trim() !== "") visible = true;
  }
  if (total < 1 || total > ROAST_LIMIT) {
    stop(`entry is ${total} characters, must be 1 to ${ROAST_LIMIT}`);
  }
  if (!visible) {
    stop("entry is only whitespace");
  }
  if (roast! !== roast!.trim()) {
    stop("entry must not start or end with whitespace");
  }
  return roast!;
}

function ship(raw: Buffer, roast: string): void {
  const out = (process.env.MAKEFUN_OUTPUT_DIR ?? "").trim() || "/output";
  mkdirSync(out, { recursive: true });
  const where = join(out, "entry.txt");
  writeFileSync(where, raw);
  const back = readFileSync(where);
  if (!back.equals(raw)) {
    stop("published output does not match the shipped entry");
  }
  console.log(`wrote ${raw.length} bytes (${[...roast].length} characters) to ${where}`);
}

const bytes = load();
const roast = gate(bytes);
ship(bytes, roast);
