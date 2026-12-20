import { describe, expect, it } from "vitest";
import { isNewerVersion, parseReleaseNotes } from "./releaseNotes";

describe("parseReleaseNotes", () => {
  it("leser overskrifter, punkter og tekst uten markdown-tegn", () => {
    expect(parseReleaseNotes("### Nytt\n\n- **Rank-graf** er større\n* Se [loggen](https://x.no)\nVanlig tekst")).toEqual([
      { kind: "heading", text: "Nytt" },
      { kind: "item", text: "Rank-graf er større" },
      { kind: "item", text: "Se loggen" },
      { kind: "text", text: "Vanlig tekst" },
    ]);
  });
  it("hopper over innhold som ikke beskriver endringer", () => {
    expect(parseReleaseNotes("Atlantasy Desktop v1.5.0\n---\nCo-Authored-By: X <x@y.no>")).toEqual([]);
    expect(parseReleaseNotes(undefined)).toEqual([]);
  });
});

describe("isNewerVersion", () => {
  it("sammenligner tall, ikke tekst", () => {
    expect(isNewerVersion("v1.10.0", "1.9.2")).toBe(true);
    expect(isNewerVersion("v1.5.0", "1.5.0")).toBe(false);
    expect(isNewerVersion("1.4.9", "v1.5.0")).toBe(false);
  });
});
