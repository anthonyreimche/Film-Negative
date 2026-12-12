// The panel: the film type and Auto, then the film base, the film's density
// range, the two colour balances (colour film only) and the print. Every row
// edits the photo's bag through the param scope; a drag writes live and
// commits on release, so one gesture is one undo step. A picker waits for an
// area of the image through core's area pick and reads it (measure.ts).

import { PICKERS, autoFit, pickArea, type PickerKind, type Result } from "./measure";
import { RANGES, onStep, startOf, type Negative, type RGB, type Range, type Stock } from "./model";
import { negativePatch, readNegative } from "./params";
import { React, api } from "./rt";
import type { ParamScope } from "./safelight";

const STOCKS: readonly { value: Stock; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "colour", label: "Colour" },
  { value: "bw", label: "B&W" },
];

const CHANNELS = ["Red", "Green", "Blue"] as const;

/** Holds the status line's height while it has nothing to say. */
const NO_STATUS = " ";

type NumberKey = "dmax" | "offset" | "black" | "grade" | "gloss" | "exposure";
type ColourKey = "base" | "low" | "high";

const LABEL: Readonly<Record<NumberKey, string>> = {
  dmax: "D max",
  offset: "Scan bias",
  black: "Paper black",
  grade: "Paper grade",
  gloss: "Paper gloss",
  exposure: "Print exposure",
};

const commitLabel = (name: string) => `Film Negative ${name.toLowerCase()}`;

/** A result speaks for the photo and values it left; any other change, an
 *  undo, a reset or another photo, makes it stale. */
const stampOf = (photoId: string | null, n: Negative) => `${photoId ?? ""}|${JSON.stringify(n)}`;

interface Status {
  text: string;
  at: string;
}

const withChannel = (v: RGB, c: number, x: number): RGB => [c === 0 ? x : v[0], c === 1 ? x : v[1], c === 2 ? x : v[2]];

export function FilmNegativePanel() {
  const scope = api.develop.useParamScope();
  const { AutoButton, Panel } = api.components;
  const { LoadingDots, SegmentedControl, Stack, Text } = api.ui;
  const photoId = api.stores.useDevelopStore((s) => s.photoId);
  const n = readNegative(scope.getParams());
  const [status, setStatus] = React.useState<Status | null>(null);
  const [reading, setReading] = React.useState(false);
  const [armed, setArmed] = React.useState<PickerKind | null>(null);
  const held = api.develop.useCanvasToolHeld();
  const t = api.i18n.useT();

  // Core lets go of the canvas on Escape, or when another tool takes it.
  React.useEffect(() => {
    if (!held) setArmed(null);
  }, [held]);

  const report = (r: Result) => {
    setReading(false);
    const at = stampOf(api.stores.useDevelopStore.getState().photoId, readNegative(scope.getParams()));
    setStatus({ text: r.kind === "done" ? r.status : r.reason, at });
  };
  const shown = status && status.at === stampOf(photoId, n) ? status.text : "";

  const chooseStock = (stock: Stock) => {
    if (stock === n.stock) return;
    const values: Partial<Negative> = n.stock === "off" && stock !== "off" ? { ...startOf(stock), stock } : { stock };
    scope.setParams(negativePatch(values));
    const label = STOCKS.find((s) => s.value === stock)?.label;
    scope.commit("Film type", { detail: stock !== "off" && "base" in values ? `${label} film's start values` : undefined });
  };

  const arm = (kind: PickerKind) => {
    setStatus(null);
    if (armed === kind) {
      api.develop.setAreaPick(null);
      setArmed(null);
      return;
    }
    api.develop.setAreaPick({
      onPick: (at) => {
        setArmed(null);
        setReading(true);
        void pickArea(kind, at).then(report);
      },
      onCancel: () => setArmed((a) => (a === kind ? null : a)),
    });
    setArmed(kind);
  };

  const runAuto = () => {
    setStatus(null);
    setReading(true);
    void autoFit().then(report);
  };

  return (
    <Panel id="Film Negative" title={t("Film Negative")}>
      <Stack gap={6}>
        <SegmentedControl size="sm" value={n.stock} options={STOCKS.map((s) => ({ value: s.value, label: t(s.label) }))} onChange={(v) => chooseStock(STOCKS.find((s) => s.value === v)?.value ?? "off")} />
        <AutoButton title={t("Auto: fit the film and the print to this photo")} disabled={photoId === null} onClick={runAuto} />
        <Rows scope={scope} n={n} armed={armed} arm={arm} />
        <Text role="status" tone="muted">
          {reading ? <LoadingDots label={t("Reading")} /> : shown ? t(shown) : NO_STATUS}
        </Text>
      </Stack>
    </Panel>
  );
}

interface RowsProps {
  scope: ParamScope;
  n: Negative;
  armed: PickerKind | null;
  arm: (kind: PickerKind) => void;
}

/** Each section follows the film type, which stays outside them: core hides
 *  their rows while it is Off, and choosing a film turns them back on. */
function Rows({ scope, n, armed, arm }: RowsProps) {
  const { PickerIcon, Slider } = api.components;
  const { Button, Row, Section, Stack } = api.ui;
  const start = startOf(n.stock);
  const bw = n.stock === "bw";
  const enabled = n.stock !== "off";
  const t = api.i18n.useT();

  const pick = (kind: PickerKind, label = "Pick") => (
    <Button
      key={kind}
      size="sm"
      active={armed === kind}
      aria-pressed={armed === kind}
      title={t(PICKERS[kind].title)}
      onClick={() => arm(kind)}
    >
      <Row gap={4} align="center">
        <PickerIcon size={12} />
        {t(label)}
      </Row>
    </Button>
  );

  const slider = (
    label: string,
    value: number,
    range: Range,
    rest: number,
    write: (v: number) => Partial<Negative>,
    name: string,
    shown?: () => number,
  ) => (
    <Slider
      key={label}
      label={t(label)}
      value={onStep(value, range)}
      min={range.min}
      max={range.max}
      step={range.step}
      defaultValue={onStep(rest, range)}
      onChange={(v) => scope.setParams(negativePatch(write(v)))}
      onCommit={() => scope.commit(commitLabel(name), { detail: shown ? `${label} ${onStep(shown(), range)}` : undefined })}
    />
  );

  const number = (k: NumberKey) => slider(LABEL[k], n[k], RANGES[k], start[k], (v) => ({ [k]: v }), LABEL[k]);

  const colour = (k: ColourKey, name: string) =>
    CHANNELS.map((label, c) =>
      slider(label, n[k][c], RANGES[k], start[k][c], (v) => ({ [k]: withChannel(n[k], c, v) }), name, () => readNegative(scope.getParams())[k][c]),
    );

  return (
    <>
      <Section title={t("Film base")} right={enabled ? pick("base") : undefined} enabled={enabled}>
        <Stack gap={2}>
          {bw ? slider("Density", n.base[0], RANGES.base, start.base[0], (v) => ({ base: [v, v, v] }), "Film base", () => readNegative(scope.getParams()).base[0]) : colour("base", "Film base")}
        </Stack>
      </Section>
      <Section title={t("Film")} enabled={enabled}>
        <Stack gap={2}>
          {number("dmax")}
          {number("offset")}
        </Stack>
        <Row gap={6}>
          {pick("dmax", "Pick D max")}
          {pick("offset", "Pick Scan bias")}
        </Row>
      </Section>
      {!bw && (
        <>
          <Section title={t("Shadows colour")} right={enabled ? pick("low") : undefined} enabled={enabled}>
            <Stack gap={2}>{colour("low", "Shadows colour")}</Stack>
          </Section>
          <Section title={t("Highlights white balance")} right={enabled ? pick("high") : undefined} enabled={enabled}>
            <Stack gap={2}>{colour("high", "Highlights white balance")}</Stack>
          </Section>
        </>
      )}
      <Section title={t("Print")} enabled={enabled}>
        <Stack gap={2}>
          {number("black")}
          {number("grade")}
          {number("gloss")}
          {number("exposure")}
        </Stack>
        <Row gap={6}>
          {pick("black", "Pick Paper black")}
          {pick("exposure", "Pick Print exposure")}
        </Row>
      </Section>
    </>
  );
}
