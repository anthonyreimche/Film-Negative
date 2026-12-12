// Film Negative in the interface's language (Safelight 3.2.11, #326). Its text
// is keyed by the English: the panel reads it through api.i18n, and what it
// registers (the panel's title) Safelight translates under the same key. Every
// locale file translates every key the extension shows.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { activate } from "../src/index";
import { MESSAGES } from "../src/measure";
import { BW_FILM, COLOUR_FILM } from "../src/model";
import { negativePatch } from "../src/params";
import { FilmNegativePanel } from "../src/Panel";
import { React } from "../src/rt";
import manifest from "../safelight.json";
import { fakeApi } from "./support/fake-api";

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "locales");
const locale = (code: string): Record<string, string> => JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

const COLOUR = negativePatch({ ...COLOUR_FILM, stock: "colour" });
const BW = negativePatch({ ...BW_FILM, stock: "bw" });

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const flush = () => act(() => vi.advanceTimersByTimeAsync(0));

/** Every key the extension shows: what it registers, what the panel asks for
 *  with each film type and while reading, and what its status line can say. */
async function shownKeys(): Promise<Set<string>> {
  const keys = new Set<string>([manifest.name, ...MESSAGES]);
  for (const bag of [{}, COLOUR, BW]) {
    const rig = fakeApi({ bag });
    activate(rig.api);
    for (const p of rig.panels) keys.add(p.title);
    render(<FilmNegativePanel />);
    if (bag === COLOUR) {
      fireEvent.click(within(screen.getByRole("region", { name: "Film base" })).getByRole("button", { name: "Pick" }));
      act(() => rig.pickArea({ x0: 0.25, y0: 0.2, x1: 0.75, y1: 0.8 }));
      await flush();
    }
    cleanup();
    for (const k of rig.asked) keys.add(k);
  }
  return keys;
}

describe("Film Negative in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", async () => {
    const keys = [...(await shownKeys())].sort();
    expect(keys).toContain("Reading");
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("labels the panel and its status line in the language in use, and keeps Undo's step names in English", async () => {
    const fr = locale("fr");
    const rig = fakeApi({ bag: COLOUR, language: "fr", messages: fr });
    activate(rig.api);
    const { container } = render(<FilmNegativePanel />);
    expect(rig.sliders(container).map((s) => s.label)).toContain(fr["Scan bias"]);
    screen.getByRole("radio", { name: fr["B&W"] });
    const base = screen.getByRole("region", { name: fr["Film base"] });
    const pick = within(base).getByRole("button", { name: fr.Pick });
    expect(pick.title).toBe(fr["Pick Film base: drag over or click bare film, such as the rebate between frames (Esc cancels)"]);
    fireEvent.click(pick);
    act(() => rig.pickArea({ x0: 0.25, y0: 0.2, x1: 0.75, y1: 0.8 }));
    await flush();
    expect(screen.getByRole("status").textContent).toBe(fr["Couldn't read the photo: this graphics card has no float render targets."]);
    rig.sliders(container)[0].onCommit?.();
    expect(rig.commits).toEqual(["Film Negative film base"]);
  });
});
