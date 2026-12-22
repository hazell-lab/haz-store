import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// github pages cannot send http headers, so the content security policy is a <meta> tag in
// index.html. it only lets the inline theme script run when the script's sha256 hash is listed,
// so these tests fail if the script is edited without updating the hash.
describe("content security policy", () => {
  const html = readFileSync("index.html", "utf8");
  const policy = html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/)![1];
  const directives = policy.split(";").map((directive) => directive.trim());

  it("lists the hash of every inline script", () => {
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
    expect(scripts.length).toBeGreaterThan(0);
    for (const script of scripts) {
      const hash = "'sha256-" + createHash("sha256").update(script).digest("base64") + "'";
      expect(policy).toContain(hash);
    }
  });

  it("keeps everything else locked to the site itself", () => {
    expect(directives).toContain("default-src 'self'");
    expect(directives).toContain("object-src 'none'");
    expect(directives).toContain("base-uri 'self'");
    expect(directives).toContain("form-action 'self'");
  });

  it("leaves out frame-ancestors, which browsers ignore in a meta tag", () => {
    expect(policy).not.toContain("frame-ancestors");
  });

  it("puts the policy before the inline script", () => {
    expect(html.indexOf("Content-Security-Policy")).toBeLessThan(html.indexOf("<script>"));
  });

  it("has no inline style attributes, which the policy blocks", () => {
    expect(html).not.toMatch(/\sstyle="/);
  });
});
