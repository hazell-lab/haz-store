import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// netlify sends the content security policy as a header (netlify.toml) and github pages gets it
// from a <meta> tag in index.html. both only let the inline theme script run when its sha256 hash
// is listed, so these tests fail if the script is edited without updating the hash in both places.
describe("security headers", () => {
  const netlify = readFileSync("netlify.toml", "utf8");
  const html = readFileSync("index.html", "utf8");
  const headerPolicy = netlify.match(/Content-Security-Policy = "([^"]+)"/)[1];
  const metaPolicy = html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/)[1];
  const directives = (policy) => policy.split(";").map((directive) => directive.trim());

  it("lists the hash of every inline script in both policies", () => {
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
    expect(scripts.length).toBeGreaterThan(0);
    for (const script of scripts) {
      const hash = "'sha256-" + createHash("sha256").update(script).digest("base64") + "'";
      expect(headerPolicy).toContain(hash);
      expect(metaPolicy).toContain(hash);
    }
  });

  it("keeps the meta policy the same as the header, minus header-only frame-ancestors", () => {
    const headerOnly = directives(headerPolicy).filter((directive) => !directive.startsWith("frame-ancestors"));
    expect(directives(metaPolicy)).toEqual(headerOnly);
  });

  it("puts the meta policy before the inline script", () => {
    expect(html.indexOf("Content-Security-Policy")).toBeLessThan(html.indexOf("<script>"));
  });

  it("has no inline style attributes, which the policy blocks", () => {
    expect(html).not.toMatch(/\sstyle="/);
  });

  it("blocks framing and mime sniffing on netlify", () => {
    expect(headerPolicy).toContain("frame-ancestors 'none'");
    expect(netlify).toContain('X-Frame-Options = "DENY"');
    expect(netlify).toContain('X-Content-Type-Options = "nosniff"');
    expect(netlify).toContain('Referrer-Policy = "strict-origin-when-cross-origin"');
  });
});
