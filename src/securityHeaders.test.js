import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// the content security policy in netlify.toml only lets the inline theme script in index.html run
// when its sha256 hash is listed. this test fails if the script is edited without updating the hash.
describe("security headers", () => {
  const netlify = readFileSync("netlify.toml", "utf8");
  const html = readFileSync("index.html", "utf8");
  const policy = netlify.match(/Content-Security-Policy = "([^"]+)"/)[1];

  it("lists the hash of every inline script in index.html", () => {
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
    expect(scripts.length).toBeGreaterThan(0);
    for (const script of scripts) {
      const hash = "'sha256-" + createHash("sha256").update(script).digest("base64") + "'";
      expect(policy).toContain(hash);
    }
  });

  it("has no inline style attributes, which the policy blocks", () => {
    expect(html).not.toMatch(/\sstyle="/);
  });

  it("blocks framing and mime sniffing", () => {
    expect(policy).toContain("frame-ancestors 'none'");
    expect(netlify).toContain('X-Frame-Options = "DENY"');
    expect(netlify).toContain('X-Content-Type-Options = "nosniff"');
    expect(netlify).toContain('Referrer-Policy = "strict-origin-when-cross-origin"');
  });
});
