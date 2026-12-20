/// <reference types="vite/client" />
// @vitest-environment edge-runtime
import { describe, expect, it } from "vitest";
import { convexTest } from "convex-test";
import schema from "./schema";
import { AVATARS } from "./avatarArt";
import { defaultAvatar } from "./avatars";

const modules = import.meta.glob("./**/*.ts");

describe("profilfigurer", () => {
  it("har unike id-er", () => {
    expect(new Set(AVATARS.map((a) => a.id)).size).toBe(AVATARS.length);
  });

  it("serveres som SVG, og ukjente gir 404", async () => {
    const t = convexTest(schema, modules);
    for (const { id, svg } of AVATARS) {
      const res = await t.fetch(`/profilfigurer/${id}.svg`);
      expect(res.headers.get("Content-Type")).toContain("image/svg+xml");
      expect(await res.text()).toBe(svg);
    }
    expect((await t.fetch("/profilfigurer/finnes-ikke.svg")).status).toBe(404);
  });

  it("gir samme standardfigur for samme navn, og figuren finnes", () => {
    for (const name of ["Stian", "Kari", "Ola", "Åse", "x"]) {
      const url = defaultAvatar(name, "https://a.b");
      expect(defaultAvatar(name.toUpperCase(), "https://a.b")).toBe(url);
      expect(AVATARS.map((a) => `https://a.b/profilfigurer/${a.id}.svg`)).toContain(url);
    }
  });
});
