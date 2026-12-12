//#region src/model.ts
var e = {
	base: {
		min: .01,
		max: 150,
		step: .01
	},
	dmax: {
		min: .1,
		max: 6,
		step: .001
	},
	offset: {
		min: -1,
		max: 1,
		step: .001
	},
	low: {
		min: .25,
		max: 2,
		step: .001
	},
	high: {
		min: .25,
		max: 2,
		step: .001
	},
	black: {
		min: -50,
		max: 50,
		step: .01
	},
	grade: {
		min: 1,
		max: 8,
		step: .01
	},
	gloss: {
		min: .01,
		max: 100,
		step: .01
	},
	exposure: {
		min: -1,
		max: 1,
		step: .001
	}
}, t = {
	base: [
		113,
		49,
		27
	],
	dmax: 1.6,
	offset: -.05,
	low: [
		1,
		1,
		1
	],
	high: [
		1,
		1,
		1
	],
	black: 7.55,
	grade: 4,
	gloss: 75,
	exposure: Math.log2(.9245)
}, n = {
	base: [
		100,
		100,
		100
	],
	dmax: 2.2,
	offset: -.05,
	low: [
		1,
		1,
		1
	],
	high: [
		1,
		1,
		1
	],
	black: 7.55,
	grade: 5,
	gloss: 75,
	exposure: 0
}, r = {
	stock: "off",
	...t
}, i = (e) => e === "bw" ? n : t, a = 23283064365386963e-26, o = [
	.2126,
	.7152,
	.0722
], s = (e, t) => Math.min(t.max, Math.max(t.min, e)), c = (e, t) => {
	let n = (String(t.step).split(".")[1] ?? "").length;
	return Number((Math.round(e / t.step) * t.step).toFixed(n));
}, l = (e, t, n) => Number.isFinite(e) ? s(e, n) : t, u = (e, t, n) => [
	l(e[0], t[0], n),
	l(e[1], t[1], n),
	l(e[2], t[2], n)
], d = (e) => [
	e(0),
	e(1),
	e(2)
];
function f(e, t) {
	if (e !== "bw") return t;
	let n = o[0] * t[0] + o[1] * t[1] + o[2] * t[2];
	return [
		n,
		n,
		n
	];
}
var p = (e) => d((t) => (e.stock === "bw" ? e.base[0] : e.base[t]) / 100), m = (e, t) => {
	let n = p(e);
	return d((e) => Math.log10(n[e] / Math.max(t[e], a)));
}, h = (t, n) => ({ base: u(n.map((e) => e * 100), t.base, e.base) }), g = (t, n) => ({ dmax: l(Math.max(...m(t, n)), t.dmax, e.dmax) }), _ = (t, n) => ({ offset: l(Math.min(...m(t, n)) / t.dmax, t.offset, e.offset) });
function v(t, n) {
	let r = m(t, n).map((e) => e / t.dmax), i = Math.min(...r);
	return { low: u(r.map((e) => i / e), t.low, e.low) };
}
function y(t, n) {
	let r = m(t, n), i = d((e) => Math.abs(-1 / (t.offset * t.low[e] - r[e] / t.dmax))), a = Math.min(...i);
	return { high: u(i.map((e) => e / a), t.high, e.high) };
}
function b(t, n) {
	let r = m(t, n), i = d((e) => .1 - (1 - 10 ** (-r[e] * t.high[e] / t.dmax + t.low[e] * t.offset * t.high[e])));
	return { black: l(Math.max(...i) * 100, t.black, e.black) };
}
function x(t, n) {
	let r = m(t, n), i = t.black / 100, a = d((e) => .96 / (1 - 10 ** (-r[e] * t.high[e] / t.dmax + t.low[e] * t.offset) + i));
	return { exposure: l(Math.log2(Math.max(Math.min(...a), 2 ** e.exposure.min)), t.exposure, e.exposure) };
}
function ee(t, n) {
	let r = m(t, n.thin).map((e) => e / t.dmax), i = m(t, n.dense).map((e) => e / t.dmax), a = r.map((e, t) => i[t] - e);
	if (a.some((e) => !(e > 0)) || !(t.offset > 0)) return null;
	let o = Math.max(...a), s = a.map((e) => o / e), c = s.map((e, t) => e * r[t]), l = c.indexOf(Math.min(...c)), d = s[l] * t.offset - c[l], f = s.map((e, n) => (d + c[n]) / (e * t.offset));
	return {
		high: u(s, t.high, e.high),
		low: u(f, t.low, e.low)
	};
}
function te(e, t) {
	let n = {
		...e,
		stock: e.stock === "off" ? "colour" : e.stock
	};
	t.base && (n = {
		...n,
		...h(n, t.base)
	}), n = {
		...n,
		...g(n, t.dense)
	}, n = {
		...n,
		..._(n, t.thin)
	};
	let r = ee(n, t);
	return r ? n = {
		...n,
		...r
	} : (n = {
		...n,
		...v(n, t.thin)
	}, n = {
		...n,
		...y(n, t.dense)
	}), n = {
		...n,
		...b(n, t.thin)
	}, {
		...n,
		...x(n, t.dense)
	};
}
var ne = (e) => {
	let t = i(e.stock).base;
	return e.base.every((e, n) => e === t[n]);
}, S = "film-negative", re = `${S}.invert`, C = (e) => `${re}.${e}`, w = {
	off: 0,
	colour: 1,
	bw: 2
}, ie = [
	"off",
	"colour",
	"bw"
], ae = [
	"base",
	"low",
	"high"
], oe = [
	"dmax",
	"offset",
	"black",
	"grade",
	"gloss",
	"exposure"
], se = 3, ce = { [C("stock")]: se }, T = (e) => typeof e == "number" && Number.isFinite(e);
function E(t, n) {
	let i = t[C(n)];
	return T(i) ? s(i, e[n]) : r[n];
}
function D(t, n) {
	let i = t[C(n)];
	if (!Array.isArray(i) || i.length !== 3 || !i.every(T)) return r[n];
	let a = e[n];
	return [
		s(i[0], a),
		s(i[1], a),
		s(i[2], a)
	];
}
function le(e) {
	let t = e[C("stock")];
	return ie.find((e) => w[e] === t) ?? r.stock;
}
function O(e) {
	return {
		stock: le(e),
		base: D(e, "base"),
		dmax: E(e, "dmax"),
		offset: E(e, "offset"),
		low: D(e, "low"),
		high: D(e, "high"),
		black: E(e, "black"),
		grade: E(e, "grade"),
		gloss: E(e, "gloss"),
		exposure: E(e, "exposure")
	};
}
function k(e) {
	let t = {};
	e.stock !== void 0 && (t[C("stock")] = w[e.stock]);
	for (let n of ae) {
		let r = e[n];
		r !== void 0 && (t[C(n)] = [...r]);
	}
	for (let n of oe) {
		let r = e[n];
		r !== void 0 && (t[C(n)] = r);
	}
	return t;
}
//#endregion
//#region src/metering.ts
var ue = .01, de = .1, fe = .999, pe = .005, me = .995, A = (e) => e.width < 2 && e.height < 2, j = (e, t, n, r) => {
	let i = 4 * (n * e.width + t);
	return f(r, [
		e.data[i],
		e.data[i + 1],
		e.data[i + 2]
	]);
}, M = (e, t) => Math.min(e.width - 1, Math.max(0, Math.floor(t * e.width))), N = (e, t) => Math.min(e.height - 1, Math.max(0, Math.floor(t * e.height)));
function he(e, t) {
	if ("x0" in t) return {
		x0: M(e, Math.min(t.x0, t.x1)),
		y0: N(e, Math.min(t.y0, t.y1)),
		x1: M(e, Math.max(t.x0, t.x1)),
		y1: N(e, Math.max(t.y0, t.y1))
	};
	let n = Math.max(2, Math.floor(ue * Math.max(e.width, e.height))), r = M(e, t.x), i = N(e, t.y);
	return {
		x0: Math.max(0, r - n),
		y0: Math.max(0, i - n),
		x1: Math.min(e.width - 1, r + n),
		y1: Math.min(e.height - 1, i + n)
	};
}
var ge = (e) => "x0" in e ? Math.max(e.x0, e.x1) < 0 || Math.min(e.x0, e.x1) > 1 || Math.max(e.y0, e.y1) < 0 || Math.min(e.y0, e.y1) > 1 : e.x < 0 || e.x > 1 || e.y < 0 || e.y > 1;
function _e(e, t, n) {
	if (A(e) || ge(t)) return null;
	let r = he(e, t), i = [
		0,
		0,
		0
	], a = [
		Infinity,
		Infinity,
		Infinity
	], o = [
		-Infinity,
		-Infinity,
		-Infinity
	], s = 0;
	for (let t = r.y0; t <= r.y1; t++) for (let c = r.x0; c <= r.x1; c++) {
		let r = j(e, c, t, n);
		for (let e = 0; e < 3; e++) i[e] += r[e], a[e] = Math.min(a[e], r[e]), o[e] = Math.max(o[e], r[e]);
		s++;
	}
	return {
		mean: [
			i[0] / s,
			i[1] / s,
			i[2] / s
		],
		min: [
			a[0],
			a[1],
			a[2]
		],
		max: [
			o[0],
			o[1],
			o[2]
		]
	};
}
function P(e, t) {
	let n = (e) => e[Math.min(e.length - 1, Math.max(0, Math.round(t * (e.length - 1))))];
	return [
		n(e[0]),
		n(e[1]),
		n(e[2])
	];
}
function F(e, t, n) {
	let r = Math.floor(n * e.width), i = Math.floor(n * e.height), a = Math.max(r + 1, e.width - r), o = Math.max(i + 1, e.height - i), s = [
		0,
		1,
		2
	].map(() => new Float32Array((a - r) * (o - i))), c = 0;
	for (let n = i; n < o; n++) for (let i = r; i < a; i++, c++) {
		let r = j(e, i, n, t);
		s[0][c] = r[0], s[1][c] = r[1], s[2][c] = r[2];
	}
	for (let e of s) e.sort();
	return s;
}
function ve(e, t) {
	if (A(e)) return null;
	let n = F(e, t, de);
	return {
		base: P(F(e, t, 0), fe),
		dense: P(n, pe),
		thin: P(n, me)
	};
}
//#endregion
//#region src/rt.ts
var I, L;
function ye(e) {
	L = e, I = e.react;
}
//#endregion
//#region src/measure.ts
var R = {
	base: {
		name: "Film base",
		title: "Pick Film base: drag over or click bare film, such as the rebate between frames (Esc cancels)",
		done: "Film base set.",
		reads: "mean",
		apply: h
	},
	dmax: {
		name: "D max",
		title: "Pick D max: drag over or click the densest part of the film (Esc cancels)",
		done: "D max set.",
		reads: "min",
		apply: g
	},
	offset: {
		name: "Scan bias",
		title: "Pick Scan bias: drag over or click the thinnest part of the film (Esc cancels)",
		done: "Scan bias set.",
		reads: "max",
		apply: _
	},
	low: {
		name: "Shadows colour",
		title: "Pick Shadows colour: drag over or click something that should print neutral black (Esc cancels)",
		done: "Shadows colour set.",
		reads: "mean",
		apply: v
	},
	high: {
		name: "Highlights white balance",
		title: "Pick Highlights white balance: drag over or click something that should print neutral white (Esc cancels)",
		done: "Highlights white balance set.",
		reads: "mean",
		apply: y
	},
	black: {
		name: "Paper black",
		title: "Pick Paper black: drag over or click the thinnest part of the picture (Esc cancels)",
		done: "Paper black set.",
		reads: "max",
		apply: b
	},
	exposure: {
		name: "Print exposure",
		title: "Pick Print exposure: drag over or click the densest part of the picture (Esc cancels)",
		done: "Print exposure set.",
		reads: "min",
		apply: x
	}
}, z = {
	point: "decode",
	space: {
		encoding: "linear",
		primaries: "rec709"
	},
	paramBag: { ...ce }
}, be = 1024, xe = "No photo is open.", B = "Couldn't read the photo: this graphics card has no float render targets.", V = "The photo changed before the reading finished.", Se = "That was off the image.", H = class extends Error {
	reason;
	constructor(e) {
		super(e), this.reason = e;
	}
}, U = () => L.stores.useDevelopStore.getState();
function W() {
	let e = U();
	if (!e.photoId) throw new H(xe);
	return {
		photoId: e.photoId,
		negative: O(e.paramBag)
	};
}
function G(e, t) {
	if (U().photoId !== e.photoId) throw new H(V);
	if (!t) throw new H(B);
	return t;
}
function K(e, t, n, r) {
	if (U().photoId !== e.photoId) throw new H(V);
	U().setDynParams(k(t)), U().commitEdit(`Film Negative ${n}`, { detail: r });
}
async function q(e) {
	try {
		return await e();
	} catch (e) {
		return e instanceof H ? {
			kind: "failed",
			reason: e.reason
		} : (console.warn("[film-negative] reading failed:", e), {
			kind: "failed",
			reason: "The reading failed; see the console."
		});
	}
}
function Ce(e, t) {
	return q(async () => {
		let n = W(), r = U(), i = _e(G(n, await L.develop.captureFloatFrame(r.previewParams ?? r.params, {
			...z,
			maxEdge: be
		})), t, n.negative.stock);
		if (!i) throw new H(Se);
		let a = R[e];
		return K(n, a.apply(n.negative, i[a.reads]), a.name.toLowerCase(), `${a.name} set`), {
			kind: "done",
			status: a.done
		};
	});
}
function we() {
	return q(async () => {
		let e = W(), t = U(), n = e.negative.stock === "off" ? "colour" : e.negative.stock, r = ve(G(e, await L.develop.renderPhotoFloatFrame(e.photoId, t.previewParams ?? t.params, z)), n);
		if (!r) throw new H(B);
		let i = {
			...e.negative,
			stock: n
		}, a = ne(i);
		return K(e, te(i, {
			dense: r.dense,
			thin: r.thin,
			...a ? { base: r.base } : {}
		}), "auto", "Fitted to the frame"), {
			kind: "done",
			status: a ? "Fitted, with the film base read from the frame." : "Fitted to the film base set."
		};
	});
}
//#endregion
//#region src/Panel.tsx
var J = [
	{
		value: "off",
		label: "Off"
	},
	{
		value: "colour",
		label: "Colour"
	},
	{
		value: "bw",
		label: "B&W"
	}
], Te = [
	"Red",
	"Green",
	"Blue"
], Ee = "\xA0", Y = {
	dmax: "D max",
	offset: "Scan bias",
	black: "Paper black",
	grade: "Paper grade",
	gloss: "Paper gloss",
	exposure: "Print exposure"
}, De = (e) => `Film Negative ${e.toLowerCase()}`, X = (e, t) => `${e ?? ""}|${JSON.stringify(t)}`, Oe = (e, t, n) => [
	t === 0 ? n : e[0],
	t === 1 ? n : e[1],
	t === 2 ? n : e[2]
];
function ke() {
	let e = L.develop.useParamScope(), { AutoButton: t, Panel: n } = L.components, { LoadingDots: r, SegmentedControl: a, Stack: o, Text: s } = L.ui, c = L.stores.useDevelopStore((e) => e.photoId), l = O(e.getParams()), [u, d] = I.useState(null), [f, p] = I.useState(!1), [m, h] = I.useState(null), g = L.develop.useCanvasToolHeld(), _ = L.i18n.useT();
	I.useEffect(() => {
		g || h(null);
	}, [g]);
	let v = (t) => {
		p(!1);
		let n = X(L.stores.useDevelopStore.getState().photoId, O(e.getParams()));
		d({
			text: t.kind === "done" ? t.status : t.reason,
			at: n
		});
	}, y = u && u.at === X(c, l) ? u.text : "", b = (t) => {
		if (t === l.stock) return;
		let n = l.stock === "off" && t !== "off" ? {
			...i(t),
			stock: t
		} : { stock: t };
		e.setParams(k(n));
		let r = J.find((e) => e.value === t)?.label;
		e.commit("Film type", { detail: t !== "off" && "base" in n ? `${r} film's start values` : void 0 });
	};
	return /* @__PURE__ */ I.createElement(n, {
		id: "Film Negative",
		title: _("Film Negative")
	}, /* @__PURE__ */ I.createElement(o, { gap: 6 }, /* @__PURE__ */ I.createElement(a, {
		size: "sm",
		value: l.stock,
		options: J.map((e) => ({
			value: e.value,
			label: _(e.label)
		})),
		onChange: (e) => b(J.find((t) => t.value === e)?.value ?? "off")
	}), /* @__PURE__ */ I.createElement(t, {
		title: _("Auto: fit the film and the print to this photo"),
		disabled: c === null,
		onClick: () => {
			d(null), p(!0), we().then(v);
		}
	}), /* @__PURE__ */ I.createElement(Ae, {
		scope: e,
		n: l,
		armed: m,
		arm: (e) => {
			d(null), m === e ? (L.develop.setAreaPick(null), h(null)) : (L.develop.setAreaPick({
				onPick: (t) => {
					h(null), p(!0), Ce(e, t).then(v);
				},
				onCancel: () => h((t) => t === e ? null : t)
			}), h(e));
		}
	}), /* @__PURE__ */ I.createElement(s, {
		role: "status",
		tone: "muted"
	}, f ? /* @__PURE__ */ I.createElement(r, { label: _("Reading") }) : y ? _(y) : Ee)));
}
function Ae({ scope: t, n, armed: r, arm: a }) {
	let { PickerIcon: o, Slider: s } = L.components, { Button: l, Row: u, Section: d, Stack: f } = L.ui, p = i(n.stock), m = n.stock === "bw", h = n.stock !== "off", g = L.i18n.useT(), _ = (e, t = "Pick") => /* @__PURE__ */ I.createElement(l, {
		key: e,
		size: "sm",
		active: r === e,
		"aria-pressed": r === e,
		title: g(R[e].title),
		onClick: () => a(e)
	}, /* @__PURE__ */ I.createElement(u, {
		gap: 4,
		align: "center"
	}, /* @__PURE__ */ I.createElement(o, { size: 12 }), g(t))), v = (e, n, r, i, a, o, l) => /* @__PURE__ */ I.createElement(s, {
		key: e,
		label: g(e),
		value: c(n, r),
		min: r.min,
		max: r.max,
		step: r.step,
		defaultValue: c(i, r),
		onChange: (e) => t.setParams(k(a(e))),
		onCommit: () => t.commit(De(o), { detail: l ? `${e} ${c(l(), r)}` : void 0 })
	}), y = (t) => v(Y[t], n[t], e[t], p[t], (e) => ({ [t]: e }), Y[t]), b = (r, i) => Te.map((a, o) => v(a, n[r][o], e[r], p[r][o], (e) => ({ [r]: Oe(n[r], o, e) }), i, () => O(t.getParams())[r][o]));
	return /* @__PURE__ */ I.createElement(I.Fragment, null, /* @__PURE__ */ I.createElement(d, {
		title: g("Film base"),
		right: h ? _("base") : void 0,
		enabled: h
	}, /* @__PURE__ */ I.createElement(f, { gap: 2 }, m ? v("Density", n.base[0], e.base, p.base[0], (e) => ({ base: [
		e,
		e,
		e
	] }), "Film base", () => O(t.getParams()).base[0]) : b("base", "Film base"))), /* @__PURE__ */ I.createElement(d, {
		title: g("Film"),
		enabled: h
	}, /* @__PURE__ */ I.createElement(f, { gap: 2 }, y("dmax"), y("offset")), /* @__PURE__ */ I.createElement(u, { gap: 6 }, _("dmax", "Pick D max"), _("offset", "Pick Scan bias"))), !m && /* @__PURE__ */ I.createElement(I.Fragment, null, /* @__PURE__ */ I.createElement(d, {
		title: g("Shadows colour"),
		right: h ? _("low") : void 0,
		enabled: h
	}, /* @__PURE__ */ I.createElement(f, { gap: 2 }, b("low", "Shadows colour"))), /* @__PURE__ */ I.createElement(d, {
		title: g("Highlights white balance"),
		right: h ? _("high") : void 0,
		enabled: h
	}, /* @__PURE__ */ I.createElement(f, { gap: 2 }, b("high", "Highlights white balance")))), /* @__PURE__ */ I.createElement(d, {
		title: g("Print"),
		enabled: h
	}, /* @__PURE__ */ I.createElement(f, { gap: 2 }, y("black"), y("grade"), y("gloss"), y("exposure")), /* @__PURE__ */ I.createElement(u, { gap: 6 }, _("black", "Pick Paper black"), _("exposure", "Pick Print exposure"))));
}
//#endregion
//#region src/stage.ts
var je = "\nif (stock == 1 || stock == 2) {\n  vec3 fnIn = stock == 2 ? vec3(dot(lin, vec3(0.2126, 0.7152, 0.0722))) : lin;\n  vec3 fnBase = (stock == 2 ? vec3(base.r) : base) / 100.0;\n  vec3 fnDensity = log2(max(fnIn, vec3(2.3283064365386963e-10)) / fnBase) * 0.30102999566398120;\n  vec3 fnCorrected = high / dmax * fnDensity + high * offset * low;\n  vec3 fnPrint = pow(max(exp2(exposure) * (1.0 + black / 100.0 - exp2(fnCorrected * 3.32192809488736235)), vec3(0.0)), vec3(grade));\n  float fnGloss = gloss / 100.0;\n  float fnRoll = max(1.0 - fnGloss, 1e-6);\n  vec3 fnSoft = fnGloss + (1.0 - exp(-(fnPrint - fnGloss) / fnRoll)) * fnRoll;\n  lin = mix(fnPrint, fnSoft, greaterThan(fnPrint, vec3(fnGloss)));\n}", Z = r, Q = (t, n, r) => ({
	key: t,
	glslType: "float",
	default: r,
	range: e[t],
	label: n
}), $ = (e, t) => ({
	key: e,
	glslType: "vec3",
	default: [...Z[e]],
	label: t
});
function Me() {
	return {
		id: re,
		name: "Film Negative",
		phase: "decode",
		priority: 900,
		glsl: je.trimStart(),
		uniforms: [
			{
				key: "stock",
				glslType: "int",
				default: 0,
				label: "Film type",
				display: { options: [
					"Off",
					"Colour",
					"B&W"
				] }
			},
			$("base", "Film base"),
			Q("dmax", "D max", Z.dmax),
			Q("offset", "Scan bias", Z.offset),
			$("low", "Shadows colour"),
			$("high", "Highlights white balance"),
			Q("black", "Paper black", Z.black),
			Q("grade", "Paper grade", Z.grade),
			Q("gloss", "Paper gloss", Z.gloss),
			Q("exposure", "Print exposure", Z.exposure)
		],
		dormantWhen: { stock: 0 },
		plainSource: !0
	};
}
//#endregion
//#region src/index.tsx
var Ne = `${S}.panel`;
function Pe(e) {
	ye(e), e.registerProcessingStage(Me()), e.registerPanel({
		id: Ne,
		title: "Film Negative",
		component: ke,
		defaultDock: {
			module: "develop",
			direction: "right",
			width: 280
		},
		modules: ["develop"],
		onReset: () => {
			let t = e.stores.useDevelopStore.getState();
			t.setDynParams(k(r)), t.commitEdit("Film Negative reset", { detail: "All settings" });
		}
	});
}
//#endregion
export { Ne as PANEL_ID, Pe as activate };

//# sourceMappingURL=index.js.map