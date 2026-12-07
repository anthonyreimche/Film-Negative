// The panel: film type, the rows each film type shows, the pickers on the
// image and Auto. Every row edits the stage's values in the photo's bag.

import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { activate } from "../src/index";
import { BW_FILM, COLOUR_FILM, DEFAULT_NEGATIVE } from "../src/model";
import { MEASURE_BAG, key, negativePatch, readNegative } from "../src/params";
import { FilmNegativePanel } from "../src/Panel";
import { React } from "../src/rt";
import { fakeApi, floatFrame, type RigOptions } from "./support/fake-api";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const NEGATIVE = [0.8, 0.36, 0.18] as const;

function setup(options: RigOptions = {}) {
  const rig = fakeApi(options);
  activate(rig.api);
  rig.setRender(() => floatFrame(40, 30, () => NEGATIVE));
  const view = render(<FilmNegativePanel />);
  return { rig, view };
}

const flush = () => act(() => vi.advanceTimersByTimeAsync(0));
const labels = (rig: ReturnType<typeof fakeApi>, root: ParentNode) => rig.sliders(root).map((s) => s.label);
const section = (name: string) => screen.getByRole("region", { name });
const colourBag = (over = {}) => negativePatch({ ...COLOUR_FILM, stock: "colour", ...over });

/** Drag across the middle of the image, as core's area pick hands it over. */
const dragAcross = (rig: ReturnType<typeof fakeApi>) => act(() => rig.pickArea({ x0: 0.25, y0: 0.2, x1: 0.75, y1: 0.8 }));

describe("film type", () => {
  it("starts off, with nothing but the film type and Auto", () => {
    const { rig, view } = setup();
    expect(screen.getByRole("radio", { name: "Off" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("button", { name: "Auto" })).toBeTruthy();
    expect(labels(rig, view.container)).toEqual([]);
  });

  it("leaves the rows' sections to core while off: each is whole switched off, header included", () => {
    const { rig, view } = setup();
    for (const name of ["Film base", "Film", "Print"]) expect(screen.queryByRole("region", { name })).toBeNull();
    expect(labels(rig, view.container)).toEqual([]);
    fireEvent.click(screen.getByRole("radio", { name: "Colour" }));
    for (const name of ["Film base", "Film", "Print"]) expect(section(name).getAttribute("data-enabled")).toBe("true");
    expect(labels(rig, view.container).length).toBeGreaterThan(0);
  });

  it("loads colour film's values when Colour is chosen from Off, as one undo step", () => {
    const { rig } = setup({ bag: negativePatch({ base: [10, 10, 10] }) });
    fireEvent.click(screen.getByRole("radio", { name: "Colour" }));
    expect(readNegative(rig.bag())).toEqual({ ...COLOUR_FILM, stock: "colour" });
    expect(rig.commits).toEqual(["Film type"]);
    expect(rig.details).toEqual(["Colour film's start values"]);
  });

  it("loads B&W film's values when B&W is chosen from Off", () => {
    const { rig } = setup();
    fireEvent.click(screen.getByRole("radio", { name: "B&W" }));
    expect(readNegative(rig.bag())).toEqual({ ...BW_FILM, stock: "bw" });
  });

  it("keeps the values when switching between Colour and B&W, and when turning off", () => {
    const { rig } = setup({ bag: colourBag({ dmax: 2.5 }) });
    fireEvent.click(screen.getByRole("radio", { name: "B&W" }));
    expect(readNegative(rig.bag())).toMatchObject({ stock: "bw", dmax: 2.5, base: COLOUR_FILM.base });
    fireEvent.click(screen.getByRole("radio", { name: "Off" }));
    expect(readNegative(rig.bag())).toMatchObject({ stock: "off", dmax: 2.5 });
  });
});

describe("rows", () => {
  it("shows colour film's rows by section", () => {
    const { rig } = setup({ bag: colourBag() });
    expect(labels(rig, section("Film base"))).toEqual(["Red", "Green", "Blue"]);
    expect(labels(rig, section("Film"))).toEqual(["D max", "Scan bias"]);
    expect(labels(rig, section("Shadows colour"))).toEqual(["Red", "Green", "Blue"]);
    expect(labels(rig, section("Highlights white balance"))).toEqual(["Red", "Green", "Blue"]);
    expect(labels(rig, section("Print"))).toEqual(["Paper black", "Paper grade", "Paper gloss", "Print exposure"]);
  });

  it("shows one film base density and no colour rows for B&W", () => {
    const { rig } = setup({ bag: negativePatch({ ...BW_FILM, stock: "bw" }) });
    expect(labels(rig, section("Film base"))).toEqual(["Density"]);
    expect(screen.queryByRole("region", { name: "Shadows colour" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Highlights white balance" })).toBeNull();
  });

  it("writes a channel of a colour while dragged and commits on release", () => {
    const { rig } = setup({ bag: colourBag() });
    const green = rig.sliders(section("Film base"))[1];
    act(() => green.onChange(55));
    expect(rig.bag()[key("base")]).toEqual([113, 55, 27]);
    act(() => green.onCommit?.());
    expect(rig.commits).toEqual(["Film Negative film base"]);
    expect(rig.details).toEqual(["Green 55"]);
  });

  it("writes the one B&W density to every channel", () => {
    const { rig } = setup({ bag: negativePatch({ ...BW_FILM, stock: "bw" }) });
    act(() => rig.sliders(section("Film base"))[0].onChange(90));
    expect(rig.bag()[key("base")]).toEqual([90, 90, 90]);
  });

  it("shows each slider's value on its step", () => {
    const { rig } = setup({ bag: colourBag() });
    const exposure = rig.sliders(section("Print")).find((s) => s.label === "Print exposure");
    expect(exposure?.value).toBe(-0.113);
    expect(exposure?.defaultValue).toBe(-0.113);
    expect(readNegative(rig.bag()).exposure).toBe(COLOUR_FILM.exposure);
  });

  it("groups each section's sliders tightly, with the sections spaced apart", () => {
    const { rig, view } = setup({ bag: colourBag() });
    for (const name of ["Film base", "Film", "Shadows colour", "Highlights white balance", "Print"]) {
      const sliders = section(name).querySelectorAll("[data-slider]");
      expect(sliders.length).toBeGreaterThan(0);
      sliders.forEach((el) => expect(el.parentElement?.getAttribute("data-gap")).toBe("2"));
    }
    const sections = view.container.querySelectorAll("section");
    sections.forEach((el) => expect(el.parentElement?.getAttribute("data-gap")).toBe("6"));
    expect(screen.getByRole("status").parentElement?.getAttribute("data-gap")).toBe("6");
    expect(labels(rig, view.container)).toHaveLength(15);
  });

  it("resets a row to the film type's starting value", () => {
    const { rig } = setup({ bag: negativePatch({ ...BW_FILM, stock: "bw" }) });
    const grade = rig.sliders(section("Print")).find((s) => s.label === "Paper grade");
    expect(grade?.defaultValue).toBe(BW_FILM.grade);
  });
});

describe("pickers", () => {
  it("samples the film base from a rectangle on the image, read at the stage's input", async () => {
    const { rig } = setup({ bag: colourBag() });
    fireEvent.click(within(section("Film base")).getByRole("button", { name: "Pick" }));
    expect(rig.areaPick()).not.toBeNull();
    dragAcross(rig);
    await flush();
    expect(rig.areaPick()).toBeNull();
    const call = rig.renders.at(-1);
    expect(call?.kind).toBe("view");
    expect(call?.options).toMatchObject({ point: "decode", paramBag: MEASURE_BAG });
    readNegative(rig.bag()).base.forEach((v, c) => expect(v).toBeCloseTo(NEGATIVE[c] * 100, 4));
    expect(rig.commits).toEqual(["Film Negative film base"]);
    expect(rig.details).toEqual(["Film base set"]);
  });

  it("shows a picked value on the slider's step", async () => {
    const { rig } = setup({ bag: colourBag() });
    fireEvent.click(within(section("Film")).getByRole("button", { name: "Pick D max" }));
    dragAcross(rig);
    await flush();
    expect(rig.commits).toEqual(["Film Negative d max"]);
    const shown = rig.sliders(section("Film")).find((s) => s.label === "D max")?.value ?? NaN;
    expect(Number.isFinite(shown)).toBe(true);
    expect(String(shown).split(".")[1]?.length ?? 0).toBeLessThanOrEqual(3);
  });

  it("marks the armed picker on its button, without a hint line", () => {
    const { rig } = setup({ bag: colourBag() });
    const button = within(section("Film base")).getByRole("button", { name: "Pick" });
    expect(button.querySelector("[data-picker-icon]")).not.toBeNull();
    fireEvent.click(button);
    expect(button.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("status").textContent?.trim()).toBe("");
    act(() => rig.cancelAreaPick());
    expect(button.getAttribute("aria-pressed")).toBe("false");
    expect(rig.commits).toEqual([]);
  });

  it("reads a clicked spot", async () => {
    const { rig } = setup({ bag: colourBag() });
    fireEvent.click(within(section("Film base")).getByRole("button", { name: "Pick" }));
    act(() => rig.pickArea({ x: 0.5, y: 0.5 }));
    await flush();
    readNegative(rig.bag()).base.forEach((v, c) => expect(v).toBeCloseTo(NEGATIVE[c] * 100, 4));
    expect(rig.commits).toEqual(["Film Negative film base"]);
  });

  it("lets the area pick go when its armed button is pressed again", () => {
    const { rig } = setup({ bag: colourBag() });
    const button = within(section("Film base")).getByRole("button", { name: "Pick" });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(rig.areaPick()).toBeNull();
    expect(button.getAttribute("aria-pressed")).toBe("false");
  });

  it("moves the area pick to another picker", async () => {
    const { rig } = setup({ bag: colourBag() });
    const base = within(section("Film base")).getByRole("button", { name: "Pick" });
    const dmax = within(section("Film")).getByRole("button", { name: "Pick D max" });
    fireEvent.click(base);
    fireEvent.click(dmax);
    expect(base.getAttribute("aria-pressed")).toBe("false");
    expect(dmax.getAttribute("aria-pressed")).toBe("true");
    dragAcross(rig);
    await flush();
    expect(rig.commits).toEqual(["Film Negative d max"]);
  });

  it("shows loading dots while reading a pick, then the result", async () => {
    const { rig } = setup({ bag: colourBag() });
    fireEvent.click(within(section("Film base")).getByRole("button", { name: "Pick" }));
    dragAcross(rig);
    const status = screen.getByRole("status");
    expect(status.querySelector("[data-loading-dots]")?.textContent).toBe("Reading");
    await flush();
    expect(status.querySelector("[data-loading-dots]")).toBeNull();
    expect(status.textContent).not.toBe("");
  });

  it("offers a picker for D max, Scan bias, both colours, Paper black and Print exposure", () => {
    setup({ bag: colourBag() });
    expect(within(section("Film")).getAllByRole("button", { name: /^Pick/ }).map((b) => b.getAttribute("title"))).toEqual([
      "Pick D max: drag over or click the densest part of the film (Esc cancels)",
      "Pick Scan bias: drag over or click the thinnest part of the film (Esc cancels)",
    ]);
    expect(within(section("Shadows colour")).getByRole("button", { name: "Pick" })).toBeTruthy();
    expect(within(section("Highlights white balance")).getByRole("button", { name: "Pick" })).toBeTruthy();
    expect(within(section("Print")).getAllByRole("button", { name: /^Pick/ })).toHaveLength(2);
  });

  it("says so when the graphics card can't measure", async () => {
    const { rig } = setup({ bag: colourBag() });
    rig.setRender(() => null);
    fireEvent.click(within(section("Film base")).getByRole("button", { name: "Pick" }));
    dragAcross(rig);
    await flush();
    expect(rig.commits).toEqual([]);
    expect(screen.getByRole("status").textContent).toMatch(/no float render targets/);
  });

  it("keeps the status line's room while it is empty, so the panel doesn't jump when a result shows", () => {
    setup({ bag: colourBag() });
    expect(screen.getByRole("status").textContent).toBe(" ");
  });

  it("sets the status line in the kit's muted text at the controls' size", () => {
    setup({ bag: colourBag() });
    const status = screen.getByRole("status");
    expect(status.getAttribute("data-text-tone")).toBe("muted");
    expect(status.getAttribute("data-text-size")).toBe("sm");
    expect(status.style.fontSize).toBe("");
  });
});

describe("Auto", () => {
  it("fits the photo from a render at the stage's input and turns the inversion on, as one undo step", async () => {
    const { rig } = setup();
    rig.setRender(() =>
      floatFrame(60, 40, (x) => {
        const t = 0.02 + (0.5 * x) / 59;
        return [t, t * 0.45, t * 0.22];
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Auto" }));
    expect(screen.getByRole("status").querySelector("[data-loading-dots]")).not.toBeNull();
    await flush();
    expect(screen.getByRole("status").querySelector("[data-loading-dots]")).toBeNull();
    const call = rig.renders.at(-1);
    expect(call?.kind).toBe("photo");
    expect(call?.options).toMatchObject({ point: "decode", paramBag: MEASURE_BAG });
    const n = readNegative(rig.bag());
    expect(n.stock).toBe("colour");
    expect(n).not.toEqual({ ...DEFAULT_NEGATIVE, stock: "colour" });
    expect(rig.commits).toEqual(["Film Negative auto"]);
    expect(rig.details).toEqual(["Fitted to the frame"]);
  });

  it("does nothing without a photo", () => {
    setup({ photoId: null });
    expect((screen.getByRole("button", { name: "Auto" }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("reset", () => {
  it("turns the inversion off with colour film's values", () => {
    const { rig } = setup({ bag: colourBag({ dmax: 3 }) });
    act(() => rig.panels[0].onReset?.());
    expect(readNegative(rig.bag())).toEqual(DEFAULT_NEGATIVE);
    expect(rig.commits).toEqual(["Film Negative reset"]);
  });
});

describe("panel body", () => {
  it("takes its inset from core's Panel, as core panels do, not padding of its own", () => {
    const { view } = setup({ bag: colourBag() });
    const body = view.container.querySelector('[data-panel="Film Negative"]');
    expect(body).not.toBeNull();
    const stack = body?.firstElementChild;
    expect(stack?.getAttribute("data-gap")).toBe("6");
    expect((stack as HTMLElement | null)?.style.padding).toBe("");
  });
});

describe("status line", () => {
  const AUTO_FRAME = () =>
    floatFrame(60, 40, (x) => {
      const t = 0.02 + (0.5 * x) / 59;
      return [t, t * 0.45, t * 0.22];
    });

  async function autoDone(options: RigOptions = {}) {
    const ctx = setup(options);
    ctx.rig.setRender(AUTO_FRAME);
    fireEvent.click(screen.getByRole("button", { name: "Auto" }));
    await flush();
    expect(screen.getByRole("status").textContent).toMatch(/^Fitted/);
    return ctx;
  }

  const shown = () => screen.getByRole("status").textContent;

  it("clears when Auto is undone", async () => {
    const before = negativePatch(DEFAULT_NEGATIVE);
    const { rig } = await autoDone({ bag: before });
    act(() => rig.develop.setState({ paramBag: { ...before } }));
    expect(shown()).toBe(" ");
  });

  it("clears when the film type is turned off", async () => {
    await autoDone();
    fireEvent.click(screen.getByRole("radio", { name: "Off" }));
    expect(shown()).toBe(" ");
  });

  it("clears on Reset to defaults", async () => {
    const { rig } = await autoDone();
    act(() => rig.panels[0].onReset?.());
    expect(shown()).toBe(" ");
  });

  it("clears when a slider moves", async () => {
    const { rig } = await autoDone();
    act(() => rig.sliders(section("Print")).find((s) => s.label === "Paper grade")?.onChange(5));
    expect(shown()).toBe(" ");
  });

  it("clears when another photo opens", async () => {
    const { rig } = await autoDone();
    act(() => rig.develop.setState({ photoId: "photo-2" }));
    expect(shown()).toBe(" ");
  });

  it("keeps a failure's reason while nothing changes", async () => {
    const { rig } = setup({ bag: colourBag() });
    rig.setRender(() => null);
    fireEvent.click(screen.getByRole("button", { name: "Auto" }));
    await flush();
    expect(shown()).toMatch(/no float render targets/);
  });
});
