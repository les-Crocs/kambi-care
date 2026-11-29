import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Guard for the project rule (CLAUDE.md, CONTRIBUTING.md): fictional phone
 * numbers stay in the unallocated +254 000 block, so test data can never be
 * a real subscriber's number.
 */
const srcRoot = resolve(__dirname, "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

// A Kenyan number in +254 form whose first three subscriber digits are not 000.
const OUTSIDE_BLOCK = /\+254[ -]?(?!000)\d{3}[ -]?\d{3}[ -]?\d{3}/g;

describe("fictional data", () => {
  it("uses only phone numbers in the unallocated +254 000 block", () => {
    // This file is skipped: its self-test below needs one number outside the block.
    const offenders = sourceFiles(srcRoot)
      .filter((file) => file !== __filename)
      .flatMap((file) =>
      [...readFileSync(file, "utf8").matchAll(OUTSIDE_BLOCK)].map((m) => `${relative(srcRoot, file)}: ${m[0]}`),
    );
    expect(offenders).toEqual([]);
  });

  it("detects a number outside the block", () => {
    expect("+254712345678".match(OUTSIDE_BLOCK)).not.toBeNull();
    expect("+254 000 000 222".match(OUTSIDE_BLOCK)).toBeNull();
  });
});
