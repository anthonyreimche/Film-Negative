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
}, S = "film-negative", C = `${S}.invert`, w = (e) => `${C}.${e}`, T = {
	off: 0,
	colour: 1,
	bw: 2
}, re = [
	"off",
	"colour",
	"bw"
], ie = [
	"base",
	"low",
	"high"
], ae = [
	"dmax",
	"offset",
	"black",
	"grade",
	"gloss",
	"exposure"
], oe = 3, se = { [w("stock")]: oe }, E = (e) => typeof e == "number" && Number.isFinite(e);
function D(t, n) {
	let i = t[w(n)];
	return E(i) ? s(i, e[n]) : r[n];
}
function O(t, n) {
	let i = t[w(n)];
	if (!Array.isArray(i) || i.length !== 3 || !i.every(E)) return r[n];
	let a = e[n];
	return [
		s(i[0], a),
		s(i[1], a),
		s(i[2], a)
	];
}
function ce(e) {
	let t = e[w("stock")];
	return re.find((e) => T[e] === t) ?? r.stock;
}
function k(e) {
	return {
		stock: ce(e),
		base: O(e, "base"),
		dmax: D(e, "dmax"),
		offset: D(e, "offset"),
		low: O(e, "low"),
		high: O(e, "high"),
		black: D(e, "black"),
		grade: D(e, "grade"),
		gloss: D(e, "gloss"),
		exposure: D(e, "exposure")
	};
}
function A(e) {
	let t = {};
	e.stock !== void 0 && (t[w("stock")] = T[e.stock]);
	for (let n of ie) {
		let r = e[n];
		r !== void 0 && (t[w(n)] = [...r]);
	}
	for (let n of ae) {
		let r = e[n];
		r !== void 0 && (t[w(n)] = r);
	}
	return t;
}
//#endregion
//#region src/metering.ts
var le = .01, ue = .1, de = .999, fe = .005, pe = .995, j = (e) => e.width < 2 && e.height < 2, M = (e, t, n, r) => {
	let i = 4 * (n * e.width + t);
	return f(r, [
		e.data[i],
		e.data[i + 1],
		e.data[i + 2]
	]);
}, N = (e, t) => Math.min(e.width - 1, Math.max(0, Math.floor(t * e.width))), P = (e, t) => Math.min(e.height - 1, Math.max(0, Math.floor(t * e.height)));
function me(e, t) {
	if ("x0" in t) return {
		x0: N(e, Math.min(t.x0, t.x1)),
		y0: P(e, Math.min(t.y0, t.y1)),
		x1: N(e, Math.max(t.x0, t.x1)),
		y1: P(e, Math.max(t.y0, t.y1))
	};
	let n = Math.max(2, Math.floor(le * Math.max(e.width, e.height))), r = N(e, t.x), i = P(e, t.y);
	return {
		x0: Math.max(0, r - n),
		y0: Math.max(0, i - n),
		x1: Math.min(e.width - 1, r + n),
		y1: Math.min(e.height - 1, i + n)
	};
}
var he = (e) => "x0" in e ? Math.max(e.x0, e.x1) < 0 || Math.min(e.x0, e.x1) > 1 || Math.max(e.y0, e.y1) < 0 || Math.min(e.y0, e.y1) > 1 : e.x < 0 || e.x > 1 || e.y < 0 || e.y > 1;
function ge(e, t, n) {
	if (j(e) || he(t)) return null;
	let r = me(e, t), i = [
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
		let r = M(e, c, t, n);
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
function F(e, t) {
	let n = (e) => e[Math.min(e.length - 1, Math.max(0, Math.round(t * (e.length - 1))))];
	return [
		n(e[0]),
		n(e[1]),
		n(e[2])
	];
}
function I(e, t, n) {
	let r = Math.floor(n * e.width), i = Math.floor(n * e.height), a = Math.max(r + 1, e.width - r), o = Math.max(i + 1, e.height - i), s = [
		0,
		1,
		2
	].map(() => new Float32Array((a - r) * (o - i))), c = 0;
	for (let n = i; n < o; n++) for (let i = r; i < a; i++, c++) {
		let r = M(e, i, n, t);
		s[0][c] = r[0], s[1][c] = r[1], s[2][c] = r[2];
	}
	for (let e of s) e.sort();
	return s;
}
function _e(e, t) {
	if (j(e)) return null;
	let n = I(e, t, ue);
	return {
		base: F(I(e, t, 0), de),
		dense: F(n, fe),
		thin: F(n, pe)
	};
}
//#endregion
//#region src/rt.ts
var L, R;
function ve(e) {
	R = e, L = e.react;
}
//#endregion
//#region src/measure.ts
var z = {
	base: {
		name: "Film base",
		over: "bare film, such as the rebate between frames",
		reads: "mean",
		apply: h
	},
	dmax: {
		name: "D max",
		over: "the densest part of the film",
		reads: "min",
		apply: g
	},
	offset: {
		name: "Scan bias",
		over: "the thinnest part of the film",
		reads: "max",
		apply: _
	},
	low: {
		name: "Shadows colour",
		over: "something that should print neutral black",
		reads: "mean",
		apply: v
	},
	high: {
		name: "Highlights white balance",
		over: "something that should print neutral white",
		reads: "mean",
		apply: y
	},
	black: {
		name: "Paper black",
		over: "the thinnest part of the picture",
		reads: "max",
		apply: b
	},
	exposure: {
		name: "Print exposure",
		over: "the densest part of the picture",
		reads: "min",
		apply: x
	}
}, B = {
	point: "decode",
	space: {
		encoding: "linear",
		primaries: "rec709"
	},
	paramBag: { ...se }
}, ye = 1024, be = "No photo is open.", V = "Couldn't read the photo: this graphics card has no float render targets.", H = "The photo changed before the reading finished.", xe = "That was off the image.", U = class extends Error {}, W = () => R.stores.useDevelopStore.getState();
function G() {
	let e = W();
	if (!e.photoId) throw new U(be);
	return {
		photoId: e.photoId,
		negative: k(e.paramBag)
	};
}
function K(e, t) {
	if (W().photoId !== e.photoId) throw new U(H);
	if (!t) throw new U(V);
	return t;
}
function q(e, t, n) {
	if (W().photoId !== e.photoId) throw new U(H);
	W().setDynParams(A(t)), W().commitEdit(`Film Negative ${n}`);
}
async function J(e) {
	try {
		return await e();
	} catch (e) {
		return e instanceof U ? {
			kind: "failed",
			reason: e.message
		} : (console.warn("[film-negative] reading failed:", e), {
			kind: "failed",
			reason: "The reading failed; see the console."
		});
	}
}
function Se(e, t) {
	return J(async () => {
		let n = G(), r = W(), i = ge(K(n, await R.develop.captureFloatFrame(r.previewParams ?? r.params, {
			...B,
			maxEdge: ye
		})), t, n.negative.stock);
		if (!i) throw new U(xe);
		let a = z[e];
		return q(n, a.apply(n.negative, i[a.reads]), a.name.toLowerCase()), {
			kind: "done",
			status: `${a.name} set.`
		};
	});
}
function Ce() {
	return J(async () => {
		let e = G(), t = W(), n = e.negative.stock === "off" ? "colour" : e.negative.stock, r = _e(K(e, await R.develop.renderPhotoFloatFrame(e.photoId, t.previewParams ?? t.params, B)), n);
		if (!r) throw new U(V);
		let i = {
			...e.negative,
			stock: n
		}, a = ne(i);
		return q(e, te(i, {
			dense: r.dense,
			thin: r.thin,
			...a ? { base: r.base } : {}
		}), "auto"), {
			kind: "done",
			status: a ? "Fitted, with the film base read from the frame." : "Fitted to the film base set."
		};
	});
}
//#endregion
//#region src/Panel.tsx
var Y = [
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
], we = [
	"Red",
	"Green",
	"Blue"
], Te = "\xA0", X = {
	dmax: "D max",
	offset: "Scan bias",
	black: "Paper black",
	grade: "Paper grade",
	gloss: "Paper gloss",
	exposure: "Print exposure"
}, Ee = (e) => `Film Negative ${e.toLowerCase()}`, De = (e, t) => `${e ?? ""}|${JSON.stringify(t)}`, Oe = (e, t, n) => [
	t === 0 ? n : e[0],
	t === 1 ? n : e[1],
	t === 2 ? n : e[2]
];
function ke() {
	let e = R.develop.useParamScope(), { AutoButton: t, Panel: n } = R.components, { LoadingDots: r, SegmentedControl: a, Stack: o, Text: s } = R.ui, c = R.stores.useDevelopStore((e) => e.photoId), l = k(e.getParams()), [u, d] = L.useState(null), [f, p] = L.useState(!1), [m, h] = L.useState(null), g = R.develop.useCanvasToolHeld();
	L.useEffect(() => {
		g || h(null);
	}, [g]);
	let _ = (t) => {
		p(!1);
		let n = De(R.stores.useDevelopStore.getState().photoId, k(e.getParams()));
		d({
			text: t.kind === "done" ? t.status : t.reason,
			at: n
		});
	}, v = u && u.at === De(c, l) ? u.text : "", y = (t) => {
		if (t === l.stock) return;
		let n = l.stock === "off" && t !== "off" ? {
			...i(t),
			stock: t
		} : { stock: t };
		e.setParams(A(n)), e.commit("Film Negative film type");
	}, b = (e) => {
		d(null), m === e ? (R.develop.setAreaPick(null), h(null)) : (R.develop.setAreaPick({
			onPick: (t) => {
				h(null), p(!0), Se(e, t).then(_);
			},
			onCancel: () => h((t) => t === e ? null : t)
		}), h(e));
	}, x = () => {
		d(null), p(!0), Ce().then(_);
	};
	return /* @__PURE__ */ L.createElement(n, { title: "Film Negative" }, /* @__PURE__ */ L.createElement(o, { gap: 6 }, /* @__PURE__ */ L.createElement(a, {
		size: "sm",
		value: l.stock,
		options: [...Y],
		onChange: (e) => y(Y.find((t) => t.value === e)?.value ?? "off")
	}), /* @__PURE__ */ L.createElement(t, {
		title: "Auto: fit the film and the print to this photo",
		disabled: c === null,
		onClick: x
	}), l.stock !== "off" && /* @__PURE__ */ L.createElement(Ae, {
		scope: e,
		n: l,
		armed: m,
		arm: b
	}), /* @__PURE__ */ L.createElement(s, {
		role: "status",
		tone: "muted"
	}, f ? /* @__PURE__ */ L.createElement(r, { label: "Reading" }) : v || Te)));
}
function Ae({ scope: t, n, armed: r, arm: a }) {
	let { PickerIcon: o, Slider: s } = R.components, { Button: l, Row: u, Section: d, Stack: f } = R.ui, p = i(n.stock), m = n.stock === "bw", h = (e, t = "Pick") => /* @__PURE__ */ L.createElement(l, {
		key: e,
		size: "sm",
		active: r === e,
		"aria-pressed": r === e,
		title: `Pick ${z[e].name}: drag over or click ${z[e].over} (Esc cancels)`,
		onClick: () => a(e)
	}, /* @__PURE__ */ L.createElement(u, {
		gap: 4,
		align: "center"
	}, /* @__PURE__ */ L.createElement(o, { size: 12 }), t)), g = (e, n, r, i, a, o) => /* @__PURE__ */ L.createElement(s, {
		key: e,
		label: e,
		value: c(n, r),
		min: r.min,
		max: r.max,
		step: r.step,
		defaultValue: c(i, r),
		onChange: (e) => t.setParams(A(a(e))),
		onCommit: () => t.commit(Ee(o))
	}), _ = (t) => g(X[t], n[t], e[t], p[t], (e) => ({ [t]: e }), X[t]), v = (t, r) => we.map((i, a) => g(i, n[t][a], e[t], p[t][a], (e) => ({ [t]: Oe(n[t], a, e) }), r));
	return /* @__PURE__ */ L.createElement(L.Fragment, null, /* @__PURE__ */ L.createElement(d, {
		title: "Film base",
		right: h("base")
	}, /* @__PURE__ */ L.createElement(f, { gap: 2 }, m ? g("Density", n.base[0], e.base, p.base[0], (e) => ({ base: [
		e,
		e,
		e
	] }), "Film base") : v("base", "Film base"))), /* @__PURE__ */ L.createElement(d, { title: "Film" }, /* @__PURE__ */ L.createElement(f, { gap: 2 }, _("dmax"), _("offset")), /* @__PURE__ */ L.createElement(u, { gap: 6 }, h("dmax", "Pick D max"), h("offset", "Pick Scan bias"))), !m && /* @__PURE__ */ L.createElement(L.Fragment, null, /* @__PURE__ */ L.createElement(d, {
		title: "Shadows colour",
		right: h("low")
	}, /* @__PURE__ */ L.createElement(f, { gap: 2 }, v("low", "Shadows colour"))), /* @__PURE__ */ L.createElement(d, {
		title: "Highlights white balance",
		right: h("high")
	}, /* @__PURE__ */ L.createElement(f, { gap: 2 }, v("high", "Highlights white balance")))), /* @__PURE__ */ L.createElement(d, { title: "Print" }, /* @__PURE__ */ L.createElement(f, { gap: 2 }, _("black"), _("grade"), _("gloss"), _("exposure")), /* @__PURE__ */ L.createElement(u, { gap: 6 }, h("black", "Pick Paper black"), h("exposure", "Pick Print exposure"))));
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
		id: C,
		name: "Film Negative",
		phase: "decode",
		priority: 900,
		glsl: je.trimStart(),
		uniforms: [
			{
				key: "stock",
				glslType: "int",
				default: 0,
				label: "Film type"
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
	ve(e), e.registerProcessingStage(Me()), e.registerPanel({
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
			t.setDynParams(A(r)), t.commitEdit("Film Negative reset");
		}
	});
}
//#endregion
export { Ne as PANEL_ID, Pe as activate };

//# sourceMappingURL=index.js.map