import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const webRoot = resolve(__dirname, "../..");
const indexHtml = readFileSync(resolve(webRoot, "index.html"), "utf8");

describe("static assets", () => {
  it("ships the logo that the app shell and login page load", () => {
    // AppShell and LoginPage render <img src="/favicon.svg">.
    expect(existsSync(resolve(webRoot, "public/favicon.svg"))).toBe(true);
  });

  it("declares the favicon, theme colour and a mobile viewport", () => {
    expect(indexHtml).toContain('<link rel="icon" href="/favicon.svg"');
    expect(indexHtml).toContain('name="theme-color"');
    expect(indexHtml).toMatch(/name="viewport" content="width=device-width, initial-scale=1/);
  });

  it("asks search engines not to index the staff app", () => {
    expect(indexHtml).toContain('<meta name="robots" content="noindex, nofollow" />');
  });
});
