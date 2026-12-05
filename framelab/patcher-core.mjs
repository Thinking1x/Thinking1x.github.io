// src/lib/mp4/bytes.ts
var e = class extends Error {
	code;
	constructor(e, t) {
		super(t), this.name = "Mp4Error", this.code = e;
	}
};
function t(t, n) {
	if (n >= t.length) throw new e("truncated", `Read past end of buffer at ${n}`);
	return t[n];
}
function n(t, n) {
	if (n + 2 > t.length) throw new e("truncated", `Read past end of buffer at ${n}`);
	return t[n] << 8 | t[n + 1];
}
function r(e, t) {
	let r = n(e, t);
	return r & 32768 ? r - 65536 : r;
}
function i(t, n) {
	if (n + 3 > t.length) throw new e("truncated", `Read past end of buffer at ${n}`);
	return t[n] << 16 | t[n + 1] << 8 | t[n + 2];
}
function a(t, n) {
	if (n + 4 > t.length) throw new e("truncated", `Read past end of buffer at ${n}`);
	return (t[n] << 24 >>> 0) + (t[n + 1] << 16 | t[n + 2] << 8 | t[n + 3]);
}
function o(e, t) {
	return a(e, t) | 0;
}
function s(t, n) {
	let r = a(t, n), i = a(t, n + 4), o = r * 4294967296 + i;
	if (!Number.isSafeInteger(o)) throw new e("overflow", `64-bit value at ${n} exceeds 2^53`);
	return o;
}
function c(e, t) {
	let n = o(e, t), r = a(e, t + 4);
	return n * 4294967296 + r;
}
function l(t, n) {
	if (n + 4 > t.length) throw new e("truncated", `Read past end of buffer at ${n}`);
	return String.fromCharCode(t[n], t[n + 1], t[n + 2], t[n + 3]);
}
function u(e, t) {
	return o(e, t) / 65536;
}
function d(e, t) {
	return o(e, t) / 0x40000000;
}
function f(e, t, n) {
	e[t] = n >>> 8 & 255, e[t + 1] = n & 255;
}
function p(t, n, r) {
	if (!Number.isInteger(r) || r < 0 || r > 0xffffffff) throw new e("overflow", `Value ${r} does not fit in 32 bits`);
	t[n] = r >>> 24 & 255, t[n + 1] = r >>> 16 & 255, t[n + 2] = r >>> 8 & 255, t[n + 3] = r & 255;
}
function m(e, t, n) {
	p(e, t, n >>> 0);
}
function h(t, n, r) {
	if (!Number.isSafeInteger(r) || r < 0) throw new e("overflow", `Value ${r} is not a valid u64`);
	p(t, n, Math.floor(r / 4294967296)), p(t, n + 4, r % 4294967296);
}
function g(e, t, n) {
	for (let r = 0; r < 4; r++) e[t + r] = n.charCodeAt(r) & 255;
}
function _(e) {
	let t = 0;
	for (let n of e) t += n.length;
	let n = new Uint8Array(t), r = 0;
	for (let t of e) n.set(t, r), r += t.length;
	return n;
}
var v = class {
	buf;
	pos = 0;
	constructor(e = 256) {
		this.buf = new Uint8Array(e);
	}
	ensure(e) {
		if (this.pos + e <= this.buf.length) return;
		let t = this.buf.length * 2;
		for (; t < this.pos + e;) t *= 2;
		let n = new Uint8Array(t);
		n.set(this.buf.subarray(0, this.pos)), this.buf = n;
	}
	get length() {
		return this.pos;
	}
	u8(e) {
		return this.ensure(1), this.buf[this.pos++] = e & 255, this;
	}
	u16(e) {
		return this.ensure(2), f(this.buf, this.pos, e), this.pos += 2, this;
	}
	u32(e) {
		return this.ensure(4), p(this.buf, this.pos, e), this.pos += 4, this;
	}
	i32(e) {
		return this.ensure(4), m(this.buf, this.pos, e), this.pos += 4, this;
	}
	u64(e) {
		return this.ensure(8), h(this.buf, this.pos, e), this.pos += 8, this;
	}
	i64(e) {
		this.ensure(8);
		let t = Math.floor(e / 4294967296);
		return p(this.buf, this.pos, t >>> 0), p(this.buf, this.pos + 4, (e % 4294967296 + 4294967296) % 4294967296), this.pos += 8, this;
	}
	fourcc(e) {
		return this.ensure(4), g(this.buf, this.pos, e), this.pos += 4, this;
	}
	bytes(e) {
		return this.ensure(e.length), this.buf.set(e, this.pos), this.pos += e.length, this;
	}
	finish() {
		return this.buf.slice(0, this.pos);
	}
}, y = /* @__PURE__ */ new Set([
	"ftyp",
	"moov",
	"mdat",
	"free",
	"skip",
	"wide",
	"pnot",
	"uuid",
	"moof",
	"mfra",
	"styp",
	"sidx",
	"meta",
	"pdin",
	"bloc",
	"prft",
	"emsg",
	"ssix",
	"junk",
	"PICT",
	"ssix",
	"meco"
]), b = /* @__PURE__ */ new Set(/* @__PURE__ */ "moov.trak.mdia.minf.stbl.dinf.edts.udta.mvex.moof.traf.mfra.tref.sinf.schi.ilst.gmhd.wave.ipro.meco.strk.strd.tapt.clip.matt.rinf.srpp.trgr.grpl".split(".")), x = /* @__PURE__ */ new Set(/* @__PURE__ */ "avc1.avc2.avc3.avc4.hvc1.hev1.dvh1.dvhe.dva1.dvav.av01.vp08.vp09.mp4v.encv.jpeg.mjpa.mjpb.apcn.apch.apcs.apco.ap4h.ap4x.s263.h263.mp4s".split(".")), S = /* @__PURE__ */ new Set([
	"mp4a",
	"ac-3",
	"ec-3",
	"ac-4",
	"Opus",
	"fLaC",
	"alac",
	"enca",
	"lpcm",
	"sowt",
	"twos",
	"samr",
	"sawb",
	"mha1",
	"mhm1",
	"ipcm",
	"fpcm",
	".mp3",
	"ulaw",
	"alaw"
]), C = 20;
function w(e) {
	for (let t = 0; t < 4; t++) {
		let n = e.charCodeAt(t);
		if (!(n >= 32 && n < 127 || n === 169)) return !1;
	}
	return !0;
}
async function T(t) {
	if (t.size < 8) throw new e("not-mp4", "File is too small to be an MP4/MOV container.");
	let n = [], r = 0;
	for (; r < t.size;) {
		if (t.size - r < 8) {
			if ((await t.read(r, t.size - r)).every((e) => e === 0)) break;
			throw new e("invalid-box", `Trailing ${t.size - r} bytes at ${r} are not a box.`);
		}
		let i = await t.read(r, 16), o = a(i, 0), c = l(i, 4);
		if (!w(c)) throw n.length === 0 ? new e("not-mp4", "File does not start with an ISO BMFF box.") : new e("invalid-box", `Corrupted box header at offset ${r}.`);
		if (n.length === 0 && !y.has(c)) throw new e("not-mp4", `Unexpected first box "${c}" — not an MP4/MOV file.`);
		let u = 8, d = !1, f = !1;
		if (o === 1) {
			if (i.length < 16) throw new e("truncated", "Truncated 64-bit box header.");
			o = s(i, 8), u = 16, d = !0;
		} else o === 0 && (o = t.size - r, f = !0);
		if (c === "uuid" && (u += 16), o < u) throw new e("invalid-box", `Box "${c}" at ${r} has invalid size ${o}.`);
		if (r + o > t.size) throw new e("truncated", `Box "${c}" at offset ${r} declares ${o} bytes but only ${t.size - r} remain — the file looks truncated.`);
		n.push({
			type: c,
			offset: r,
			size: o,
			headerSize: u,
			sizeWasZero: f,
			largeSize: d
		}), r += o;
	}
	return n;
}
function E(e, t, r, i) {
	if (x.has(e)) return 78;
	if (S.has(e)) {
		if (i - r < 28) return null;
		let e = n(t, r + 8);
		return e === 0 ? 28 : e === 1 ? 44 : e === 2 ? 64 : null;
	}
	return null;
}
function D(e, t, n, r, i) {
	if (b.has(e)) return [0];
	if (e === "meta") return [4, 0];
	if (e === "stsd" || e === "dref") return [8];
	if (i === "stsd") {
		let i = E(e, t, n, r);
		return i === null ? [] : [i];
	}
	return [];
}
function O(e, t, n, r, i = 0, o) {
	let c = [], u = t;
	for (; u < n;) {
		if (n - u < 8) return null;
		let t = a(e, u), d = l(e, u + 4);
		if (t === 8 && d === "\0\0\0\0" && u + 8 === n) {
			c.push({
				type: d,
				offset: r + u,
				size: 8,
				headerSize: 8,
				largeSize: !1,
				payload: /* @__PURE__ */ new Uint8Array()
			});
			break;
		}
		if (!w(d)) return null;
		let f = 8, p = !1;
		if (t === 1) {
			if (n - u < 16) return null;
			t = s(e, u + 8), f = 16, p = !0;
		} else if (t === 0) return null;
		let m;
		if (d === "uuid") {
			if (n - u < f + 16) return null;
			m = e.slice(u + f, u + f + 16), f += 16;
		}
		if (t < f || u + t > n) return null;
		let h = {
			type: d,
			offset: r + u,
			size: t,
			headerSize: f,
			largeSize: p,
			uuid: m
		}, g = u + f, _ = u + t, v = !1;
		if (i < C) for (let t of D(d, e, g, _, o)) {
			if (_ - g < t) continue;
			let n = O(e, g + t, _, r, i + 1, d);
			if (n && (n.length > 0 || t > 0 || b.has(d))) {
				t > 0 && (h.prefix = e.slice(g, g + t)), h.children = n, v = !0;
				break;
			}
		}
		v || (h.payload = e.slice(g, _)), c.push(h), u += t;
	}
	return c;
}
function k(t, n) {
	let r = O(t, 0, t.length, n, 0);
	if (!r || r.length !== 1) throw new e("invalid-box", "Could not parse box structure.");
	return r[0];
}
function A(e) {
	if (e.payload) return e.payload.length;
	let t = e.prefix ? e.prefix.length : 0;
	for (let n of e.children ?? []) t += j(n);
	return t;
}
function j(e) {
	let t = A(e), n = e.uuid ? 16 : 0, r = 8 + n + t;
	return !e.largeSize && r <= 0xffffffff ? r : 16 + n + t;
}
function M(e, t) {
	let n = j(e);
	if (n === 8 + (e.uuid ? 16 : 0) + A(e) ? t.u32(n).fourcc(e.type) : t.u32(1).fourcc(e.type).u64(n), e.uuid && t.bytes(e.uuid), e.payload) t.bytes(e.payload);
	else {
		e.prefix && t.bytes(e.prefix);
		for (let n of e.children ?? []) M(n, t);
	}
}
function N(e) {
	let t = new v(Math.max(64, j(e)));
	return M(e, t), t.finish();
}
function P(e, t) {
	return e?.children?.find((e) => e.type === t);
}
function F(e, t) {
	return e?.children?.filter((e) => e.type === t) ?? [];
}
function I(e, t) {
	let n = e;
	for (let e of t.split("/")) if (n = P(n, e), !n) return;
	return n;
}
function L(e, t) {
	return {
		type: e,
		offset: -1,
		size: 8 + t.length,
		headerSize: 8,
		largeSize: !1,
		payload: t
	};
}
function R(e, t) {
	return {
		type: e,
		offset: -1,
		size: 0,
		headerSize: 8,
		largeSize: !1,
		children: t
	};
}
function z(e) {
	return {
		...e,
		uuid: e.uuid && Uint8Array.from(e.uuid),
		prefix: e.prefix && Uint8Array.from(e.prefix),
		payload: e.payload && Uint8Array.from(e.payload),
		children: e.children?.map(z)
	};
}
// src/lib/mp4/codec.ts
function B(e) {
	let t = new Uint8Array(e.length), n = 0, r = 0;
	for (let i = 0; i < e.length; i++) {
		let a = e[i];
		r >= 2 && a === 3 ? r = 0 : (t[n++] = a, r = a === 0 ? r + 1 : 0);
	}
	return t.subarray(0, n);
}
var V = class {
	pos = 0;
	data;
	constructor(e) {
		this.data = e;
	}
	bit() {
		let e = this.pos >> 3;
		if (e >= this.data.length) throw Error("BitReader: out of data");
		let t = this.data[e] >> 7 - (this.pos & 7) & 1;
		return this.pos++, t;
	}
	bits(e) {
		let t = 0;
		for (let n = 0; n < e; n++) t = t * 2 + this.bit();
		return t;
	}
	ue() {
		let e = 0;
		for (; this.bit() === 0;) if (e++, e > 31) throw Error("BitReader: invalid exp-golomb code");
		return 2 ** e - 1 + this.bits(e);
	}
	se() {
		let e = this.ue();
		return e % 2 == 1 ? (e + 1) / 2 : -(e / 2);
	}
};
function ee(e) {
	if ((e[0] & 31) != 8) throw Error("Expected an AVC picture parameter set.");
	let t = new V(B(e.subarray(1))), n = t.ue(), r = t.ue(), i = t.bit() ? "CABAC" : "CAVLC", a = !!t.bit(), o = t.ue() + 1;
	if (n > 255 || r > 31 || o > 8) throw Error("Invalid AVC PPS fields.");
	return {
		id: n,
		spsId: r,
		entropy: i,
		bottomFieldOrderPresent: a,
		sliceGroups: o
	};
}
function H(e, t) {
	let n = B(e.subarray(1)), r = [], i = 0, a = () => {
		let e = 0;
		for (; i < n.length;) {
			let t = n[i++];
			if (e += t, t !== 255) return e;
		}
	};
	for (; i < n.length && r.length < t && (n.length - i !== 1 || n[i] !== 128);) {
		let e = a(), t = a();
		if (e === void 0 || t === void 0 || t > n.length - i) return null;
		r.push({
			type: e,
			bytes: t
		}), i += t;
	}
	return r;
}
var U = [
	[0, 0],
	[1, 1],
	[12, 11],
	[10, 11],
	[16, 11],
	[40, 33],
	[24, 11],
	[20, 11],
	[32, 11],
	[80, 33],
	[18, 11],
	[15, 11],
	[64, 33],
	[160, 99],
	[4, 3],
	[3, 2],
	[2, 1]
];
function te(e, t) {
	let n = 8, r = 8;
	for (let i = 0; i < t; i++) {
		if (r !== 0) {
			let t = e.se();
			r = (n + t + 256) % 256;
		}
		n = r === 0 ? n : r;
	}
}
function ne(e) {
	let t = new V(B(e.subarray(1))), n = t.bits(8), r = t.bits(8), i = t.bits(8);
	t.ue();
	let a = 1, o = 8, s = 8;
	if ([
		100,
		110,
		122,
		244,
		44,
		83,
		86,
		118,
		128,
		138,
		139,
		134,
		135
	].includes(n) && (a = t.ue(), a === 3 && t.bit(), o = t.ue() + 8, s = t.ue() + 8, t.bit(), t.bit())) {
		let e = a === 3 ? 12 : 8;
		for (let n = 0; n < e; n++) t.bit() && te(t, n < 6 ? 16 : 64);
	}
	t.ue();
	let c = t.ue();
	if (c === 0) t.ue();
	else if (c === 1) {
		t.bit(), t.se(), t.se();
		let e = t.ue();
		for (let n = 0; n < e; n++) t.se();
	}
	t.ue(), t.bit();
	let l = t.ue() + 1, u = t.ue() + 1, d = t.bit() === 1;
	d || t.bit(), t.bit();
	let f = 0, p = 0, m = 0, h = 0;
	t.bit() && (f = t.ue(), p = t.ue(), m = t.ue(), h = t.ue());
	let g = a === 1 || a === 2 ? 2 : 1, _ = a === 1 ? 2 : 1, v = a === 0 ? 1 : g, y = (a === 0 ? 1 : _) * (d ? 1 : 2), b = l * 16 - v * (f + p), x = u * 16 * (d ? 1 : 2) - y * (m + h), S = {
		profileIdc: n,
		constraintFlags: r,
		levelIdc: i,
		chromaFormatIdc: a,
		bitDepthLuma: o,
		bitDepthChroma: s,
		width: b,
		height: x,
		frameMbsOnly: d
	};
	try {
		if (t.bit()) {
			let e = {};
			if (t.bit()) {
				let n = t.bits(8);
				n === 255 ? (e.sarWidth = t.bits(16), e.sarHeight = t.bits(16)) : n < U.length && ([e.sarWidth, e.sarHeight] = U[n]);
			}
			if (t.bit() && t.bit(), t.bit() && (t.bits(3), e.fullRange = t.bit() === 1, t.bit() && (e.primaries = t.bits(8), e.transfer = t.bits(8), e.matrix = t.bits(8))), t.bit() && (t.ue(), t.ue()), t.bit()) {
				let n = t.bits(32), r = t.bits(32);
				e.fixedFrameRate = t.bit() === 1, n > 0 && (e.fps = r / (2 * n));
			}
			S.vui = e;
		}
	} catch {}
	return S;
}
function re(e) {
	return {
		66: "Baseline",
		77: "Main",
		88: "Extended",
		100: "High",
		110: "High 10",
		122: "High 4:2:2",
		244: "High 4:4:4",
		44: "CAVLC 4:4:4",
		83: "Scalable Baseline",
		86: "Scalable High",
		118: "Multiview High"
	}[e] ?? `Profile ${e}`;
}
function ie(e) {
	return {
		1: "Main",
		2: "Main 10",
		3: "Main Still Picture",
		4: "Range Extensions",
		9: "SCC"
	}[e] ?? `Profile ${e}`;
}
function ae(e) {
	return e === void 0 ? "AAC" : {
		1: "AAC Main",
		2: "AAC-LC",
		3: "AAC SSR",
		4: "AAC LTP",
		5: "HE-AAC",
		29: "HE-AACv2",
		23: "AAC-LD",
		39: "AAC-ELD"
	}[e] ?? `AAC (AOT ${e})`;
}
var oe = {
	1: "BT.709",
	2: "Unspecified",
	4: "BT.470M",
	5: "BT.470BG",
	6: "SMPTE 170M",
	7: "SMPTE 240M",
	8: "Film",
	9: "BT.2020",
	10: "SMPTE 428",
	11: "DCI-P3",
	12: "Display P3",
	22: "EBU 3213"
}, se = {
	1: "BT.709",
	2: "Unspecified",
	4: "Gamma 2.2",
	5: "Gamma 2.8",
	6: "SMPTE 170M",
	7: "SMPTE 240M",
	8: "Linear",
	11: "IEC 61966-2-4",
	13: "sRGB",
	14: "BT.2020 (10-bit)",
	15: "BT.2020 (12-bit)",
	16: "PQ (SMPTE 2084)",
	17: "SMPTE 428",
	18: "HLG (ARIB STD-B67)"
}, ce = {
	0: "GBR",
	1: "BT.709",
	2: "Unspecified",
	4: "FCC",
	5: "BT.470BG",
	6: "SMPTE 170M",
	7: "SMPTE 240M",
	8: "YCgCo",
	9: "BT.2020 NCL",
	10: "BT.2020 CL",
	14: "ICtCp"
};
function le(e, t) {
	let n = e === 0 ? "gray" : e === 2 ? "yuv422p" : e === 3 ? "yuv444p" : "yuv420p";
	return t <= 8 ? n : `${n}${t}le`;
}
function ue(e) {
	return [
		"4:0:0",
		"4:2:0",
		"4:2:2",
		"4:4:4"
	][e] ?? "unknown";
}
function de(e, t, n = 2 ** 53 - 1) {
	if (!Number.isInteger(t) || t < 1 || t > 4) return null;
	let r = [], i = 0;
	for (; i < e.length;) {
		if (i + t > e.length || r.length >= n) return null;
		let a = 0;
		for (let n = 0; n < t; n++) a = a * 256 + e[i + n];
		let o = i + t, s = o + a;
		if (s > e.length) return null;
		r.push({
			start: i,
			end: s,
			header: a > 0 ? e[o] : 0
		}), i = s;
	}
	return r;
}
// src/lib/mp4/sha256.ts
var fe = new Uint32Array([
	0x428a2f98,
	0x71374491,
	0xb5c0fbcf,
	0xe9b5dba5,
	961987163,
	0x59f111f1,
	0x923f82a4,
	0xab1c5ed5,
	0xd807aa98,
	310598401,
	607225278,
	0x550c7dc3,
	0x72be5d74,
	0x80deb1fe,
	0x9bdc06a7,
	0xc19bf174,
	0xe49b69c1,
	0xefbe4786,
	0xfc19dc6,
	604807628,
	770255983,
	0x4a7484aa,
	0x5cb0a9dc,
	0x76f988da,
	0x983e5152,
	0xa831c66d,
	0xb00327c8,
	0xbf597fc7,
	0xc6e00bf3,
	0xd5a79147,
	0x6ca6351,
	338241895,
	666307205,
	773529912,
	0x4d2c6dfc,
	0x53380d13,
	0x650a7354,
	0x766a0abb,
	0x81c2c92e,
	0x92722c85,
	0xa2bfe8a1,
	0xa81a664b,
	0xc24b8b70,
	0xc76c51a3,
	0xd192e819,
	0xd6990624,
	0xf40e3585,
	275423344,
	430227734,
	506948616,
	659060556,
	883997877,
	958139571,
	0x4ed8aa4a,
	0x5b9cca4f,
	0x682e6ff3,
	0x748f82ee,
	0x78a5636f,
	0x84c87814,
	0x8cc70208,
	0x90befffa,
	0xa4506ceb,
	0xbef9a3f7,
	0xc67178f2
]), W = class {
	h = new Uint32Array([
		0x6a09e667,
		0xbb67ae85,
		0x3c6ef372,
		0xa54ff53a,
		0x510e527f,
		0x9b05688c,
		528734635,
		0x5be0cd19
	]);
	block = /* @__PURE__ */ new Uint8Array(64);
	blockLen = 0;
	total = 0;
	w = /* @__PURE__ */ new Uint32Array(64);
	update(e) {
		let t = 0;
		if (this.total += e.length, this.blockLen) {
			let n = Math.min(64 - this.blockLen, e.length);
			this.block.set(e.subarray(0, n), this.blockLen), this.blockLen += n, t = n, this.blockLen === 64 && (this.compress(this.block, 0), this.blockLen = 0);
		}
		for (; t + 64 <= e.length; t += 64) this.compress(e, t);
		return t < e.length && (this.block.set(e.subarray(t), 0), this.blockLen = e.length - t), this;
	}
	digestHex() {
		let e = this.total * 8, t = new Uint8Array((this.blockLen < 56 ? 56 : 120) - this.blockLen + 8);
		t[0] = 128;
		let n = new DataView(t.buffer);
		n.setUint32(t.length - 8, Math.floor(e / 4294967296)), n.setUint32(t.length - 4, e >>> 0);
		let r = this.total;
		return this.update(t), this.total = r, Array.from(this.h, (e) => e.toString(16).padStart(8, "0")).join("");
	}
	compress(e, t) {
		let n = this.w;
		for (let r = 0; r < 16; r++) n[r] = e[t + 4 * r] << 24 | e[t + 4 * r + 1] << 16 | e[t + 4 * r + 2] << 8 | e[t + 4 * r + 3];
		for (let e = 16; e < 64; e++) {
			let t = n[e - 15], r = n[e - 2], i = (t >>> 7 | t << 25) ^ (t >>> 18 | t << 14) ^ t >>> 3, a = (r >>> 17 | r << 15) ^ (r >>> 19 | r << 13) ^ r >>> 10;
			n[e] = n[e - 16] + i + n[e - 7] + a | 0;
		}
		let r = this.h, i = r[0], a = r[1], o = r[2], s = r[3], c = r[4], l = r[5], u = r[6], d = r[7];
		for (let e = 0; e < 64; e++) {
			let t = (c >>> 6 | c << 26) ^ (c >>> 11 | c << 21) ^ (c >>> 25 | c << 7), r = d + t + (c & l ^ ~c & u) + fe[e] + n[e] | 0, f = ((i >>> 2 | i << 30) ^ (i >>> 13 | i << 19) ^ (i >>> 22 | i << 10)) + (i & a ^ i & o ^ a & o) | 0;
			d = u, u = l, l = c, c = s + r | 0, s = o, o = a, a = i, i = r + f | 0;
		}
		r[0] += i, r[1] += a, r[2] += o, r[3] += s, r[4] += c, r[5] += l, r[6] += u, r[7] += d;
	}
};
function G(e) {
	return new W().update(e).digestHex();
}
// src/lib/mp4/fields.ts
function pe(e) {
	let t = [];
	for (let n = 8; n + 4 <= e.length; n += 4) t.push(l(e, n));
	return {
		majorBrand: l(e, 0),
		minorVersion: a(e, 4),
		compatibleBrands: t
	};
}
function me(e, t, n) {
	for (let r = 0; r < n; r++) if (e[t + r] !== 255) return !1;
	return !0;
}
function he(e) {
	let n = t(e, 0);
	if (n === 1) {
		let t = me(e, 24, 8);
		return {
			version: n,
			timescale: a(e, 20),
			duration: t ? 0 : s(e, 24),
			unknownDuration: t,
			nextTrackId: a(e, 108),
			timescaleAt: 20,
			durationAt: 24
		};
	}
	let r = me(e, 16, 4);
	return {
		version: n,
		timescale: a(e, 12),
		duration: r ? 0 : a(e, 16),
		unknownDuration: r,
		nextTrackId: a(e, 96),
		timescaleAt: 12,
		durationAt: 16
	};
}
function ge(e) {
	let n = t(e, 0), o = i(e, 1), c = n === 1, l = a(e, c ? 20 : 12), f = c ? 28 : 20, p = c ? s(e, 28) : a(e, 20), m = c ? 52 : 40, h = [];
	for (let t = 0; t < 9; t++) {
		let n = m + t * 4;
		h.push(t % 3 == 2 ? d(e, n) : u(e, n));
	}
	let g = u(e, c ? 88 : 76), _ = u(e, c ? 92 : 80);
	return {
		version: n,
		flags: o,
		trackId: l,
		alternateGroup: r(e, m - 6),
		duration: p,
		durationAt: f,
		width: g,
		height: _,
		matrix: h,
		rotation: _e(h),
		enabled: (o & 1) == 1
	};
}
function _e(e) {
	let [t, n] = e, r = (Math.round(Math.atan2(n, t) * 180 / Math.PI) % 360 + 360) % 360;
	return r === 90 ? 90 : r === 180 ? 180 : r === 270 ? 270 : 0;
}
function ve(e) {
	let r = t(e, 0), i = r === 1, o = a(e, i ? 20 : 12), c = i ? s(e, 24) : a(e, 16), l = n(e, i ? 32 : 20), u = "und";
	return l !== 0 && l !== 32767 && (u = String.fromCharCode((l >> 10 & 31) + 96, (l >> 5 & 31) + 96, (l & 31) + 96)), {
		version: r,
		timescale: o,
		duration: c,
		language: u,
		timescaleAt: i ? 20 : 12,
		durationAt: i ? 24 : 16
	};
}
function ye(e) {
	let t = l(e, 8), n = e.subarray(24);
	n.length > 0 && n[0] === n.length - 1 && (n = n.subarray(1));
	let r = n.indexOf(0);
	return {
		handlerType: t,
		name: new TextDecoder().decode(r >= 0 ? n.subarray(0, r) : n)
	};
}
function be(e) {
	let i = t(e, 0), l = a(e, 4), u = [], d = 8;
	for (let t = 0; t < l; t++) i === 1 ? (u.push({
		segmentDuration: s(e, d),
		mediaTime: c(e, d + 8),
		rate: r(e, d + 16) + n(e, d + 18) / 65536
	}), d += 20) : (u.push({
		segmentDuration: a(e, d),
		mediaTime: o(e, d + 4),
		rate: r(e, d + 8) + n(e, d + 10) / 65536
	}), d += 12);
	return {
		version: i,
		entries: u
	};
}
function xe(t) {
	let n = a(t, 4);
	if (8 + n * 8 > t.length) throw new e("invalid-box", "stts entry count exceeds box size");
	let r = Array(n);
	for (let e = 0, i = 8; e < n; e++, i += 8) r[e] = {
		count: a(t, i),
		value: a(t, i + 4)
	};
	return r;
}
function Se(n) {
	let r = t(n, 0), i = a(n, 4);
	if (8 + i * 8 > n.length) throw new e("invalid-box", "ctts entry count exceeds box size");
	let s = Array(i);
	for (let e = 0, t = 8; e < i; e++, t += 8) s[e] = {
		count: a(n, t),
		value: o(n, t + 4)
	};
	return {
		version: r,
		runs: s
	};
}
function Ce(t) {
	let n = a(t, 4), r = a(t, 8);
	if (n !== 0) return new Uint32Array(r).fill(n);
	if (12 + r * 4 > t.length) throw new e("invalid-box", "stsz entry count exceeds box size");
	let i = new Uint32Array(r);
	for (let e = 0, n = 12; e < r; e++, n += 4) i[e] = a(t, n);
	return i;
}
function we(r) {
	let i = t(r, 7), o = a(r, 8), s = new Uint32Array(o);
	for (let a = 0; a < o; a++) if (i === 4) {
		let e = t(r, 12 + (a >> 1));
		s[a] = a % 2 == 0 ? e >> 4 : e & 15;
	} else if (i === 8) s[a] = t(r, 12 + a);
	else if (i === 16) s[a] = n(r, 12 + a * 2);
	else throw new e("unsupported", `Unsupported stz2 field size ${i}`);
	return s;
}
function Te(t) {
	let n = a(t, 4);
	if (8 + n * 12 > t.length) throw new e("invalid-box", "stsc entry count exceeds box size");
	let r = Array(n);
	for (let e = 0, i = 8; e < n; e++, i += 12) r[e] = {
		firstChunk: a(t, i),
		samplesPerChunk: a(t, i + 4),
		sampleDescriptionIndex: a(t, i + 8)
	};
	return r;
}
function Ee(t, n) {
	let r = a(n, 4), i = t === "co64" ? 8 : 4;
	if (8 + r * i > n.length) throw new e("invalid-box", `${t} entry count exceeds box size`);
	let o = Array(r);
	for (let e = 0, c = 8; e < r; e++, c += i) o[e] = t === "co64" ? s(n, c) : a(n, c);
	return o;
}
function De(e, t = !1) {
	let n = t || e.some((e) => e > 0xffffffff), r = new v(8 + e.length * (n ? 8 : 4));
	r.u32(0).u32(e.length);
	for (let t of e) n ? r.u64(t) : r.u32(t);
	return {
		type: n ? "co64" : "stco",
		payload: r.finish()
	};
}
function Oe(e) {
	let t = a(e, 4), n = Array(t);
	for (let r = 0, i = 8; r < t; r++, i += 4) n[r] = a(e, i);
	return n;
}
function ke(e) {
	let r = Math.min(31, t(e, 42)), i = new TextDecoder().decode(e.subarray(43, 43 + r));
	return {
		width: n(e, 24),
		height: n(e, 26),
		compressorName: i,
		depth: n(e, 74)
	};
}
function Ae(e) {
	let t = n(e, 8), r = n(e, 16), i = a(e, 24) / 65536;
	return t === 2 && e.length >= 64 && (i = new DataView(e.buffer, e.byteOffset + 32, 8).getFloat64(0, !1), r = a(e, 40)), {
		version: t,
		channels: r,
		sampleSize: n(e, 18),
		sampleRate: i
	};
}
function je(e) {
	let r = t(e, 1), i = t(e, 2), a = t(e, 3), o = (t(e, 4) & 3) + 1, s = [], c = [], l = 5, u = t(e, l++) & 31;
	for (let t = 0; t < u; t++) {
		let t = n(e, l);
		s.push(e.slice(l + 2, l + 2 + t)), l += 2 + t;
	}
	let d = t(e, l++);
	for (let t = 0; t < d; t++) {
		let t = n(e, l);
		c.push(e.slice(l + 2, l + 2 + t)), l += 2 + t;
	}
	let f = l, p;
	return [
		100,
		110,
		122,
		144,
		244
	].includes(r) && l + 4 <= e.length && (p = {
		chromaFormat: t(e, l) & 3,
		bitDepthLuma: (t(e, l + 1) & 7) + 8,
		bitDepthChroma: (t(e, l + 2) & 7) + 8
	}), {
		profile: r,
		compatibility: i,
		level: a,
		lengthSize: o,
		sps: s,
		pps: c,
		ext: p,
		baseLength: f
	};
}
function Me(e) {
	let n = t(e, 1);
	return {
		profileSpace: n >> 6,
		tier: n >> 5 & 1,
		profile: n & 31,
		compatibilityFlags: a(e, 2),
		level: t(e, 12),
		chromaFormat: t(e, 16) & 3,
		bitDepthLuma: (t(e, 17) & 7) + 8,
		bitDepthChroma: (t(e, 18) & 7) + 8,
		lengthSize: (t(e, 21) & 3) + 1
	};
}
function Ne(e) {
	let r = l(e, 0);
	return r === "nclx" || r === "nclc" ? {
		kind: r,
		primaries: n(e, 4),
		transfer: n(e, 6),
		matrix: n(e, 8),
		fullRange: r === "nclx" && e.length > 10 ? !!(t(e, 10) & 128) : null
	} : {
		kind: "icc",
		primaries: null,
		transfer: null,
		matrix: null,
		fullRange: null
	};
}
function Pe(e) {
	return {
		h: a(e, 0),
		v: a(e, 4)
	};
}
function Fe(e) {
	return {
		bufferSize: a(e, 0),
		maxBitrate: a(e, 4),
		avgBitrate: a(e, 8)
	};
}
function Ie(e) {
	return {
		maxCLL: n(e, 0),
		maxFALL: n(e, 2)
	};
}
function Le(e) {
	let n = t(e, 2), r = t(e, 3);
	return {
		profile: n >> 1,
		level: (n & 1) << 5 | r >> 3
	};
}
var Re = [
	96e3,
	88200,
	64e3,
	48e3,
	44100,
	32e3,
	24e3,
	22050,
	16e3,
	12e3,
	11025,
	8e3,
	7350
], ze = /* @__PURE__ */ new Set([
	1,
	2,
	3,
	4,
	6,
	7,
	17,
	19,
	20,
	21,
	22,
	23
]);
function Be(e, t) {
	let n = e(4), r = e(2), i = e(4), a = e(4), o = e(4), s = e(4), c = e(2), l = e(3), u = e(4), d = e(1) ? e(4) : void 0, f = e(1) ? e(4) : void 0, p = e(1) ? {
		index: e(2),
		pseudoSurround: !!e(1)
	} : void 0, m = (t) => Array.from({ length: t }, () => ({
		pair: !!e(1),
		tag: e(4)
	})), h = m(a), g = m(o), _ = m(s), v = Array.from({ length: c }, () => e(4)), y = Array.from({ length: l }, () => e(4)), b = Array.from({ length: u }, () => ({
		independentSwitch: !!e(1),
		tag: e(4)
	}));
	return t(), {
		tag: n,
		profile: r,
		frequencyIndex: i,
		front: h,
		side: g,
		back: _,
		lfe: v,
		associatedData: y,
		coupling: b,
		monoMixdown: d,
		stereoMixdown: f,
		matrixMixdown: p,
		commentBytes: Array.from({ length: e(8) }, () => e(8))
	};
}
function Ve(t) {
	let n = 0, r = (r) => {
		if (n + r > t.length * 8) throw new e("truncated", "Incomplete AAC AudioSpecificConfig.");
		let i = 0;
		for (let e = 0; e < r; e++, n++) i = i << 1 | t[n >> 3] >> 7 - (n & 7) & 1;
		return i;
	}, i = () => {
		let e = r(5);
		return e === 31 ? 32 + r(6) : e;
	}, a = (e) => e === 15 ? r(24) : Re[e], o = i(), s = r(4), c = {
		audioObjectType: o,
		frequencyIndex: s,
		sampleRate: a(s),
		channelConfig: r(4)
	};
	(o === 5 || o === 29) && (c.extensionSampleRate = a(r(4)), c.coreAudioObjectType = i(), c.coreAudioObjectType === 22 && r(4));
	let l = c.coreAudioObjectType ?? o, u = [];
	if (c.sampleRate || u.push("Unknown AAC sampling frequency."), o === 0 && u.push("Reserved AAC audio object type."), c.channelConfig !== void 0 && c.channelConfig > 7 && u.push("FrameLab has no declared speaker mapping for this channel configuration index."), l === 2 && n < t.length * 8 && (c.frameLength = r(1) ? 960 : 1024), c.channelConfig === 0) {
		if (!ze.has(l)) u.push("Embedded program configuration parsing is unavailable for this audio object type.");
		else {
			l !== 2 && r(1), r(1) && r(14), r(1), (l === 6 || l === 20) && r(3);
			let e = Be(r, () => r((8 - n % 8) % 8));
			c.programConfig = e, Re[e.frequencyIndex] === c.sampleRate && Re[e.frequencyIndex] || u.push("Program configuration sampling frequency differs from the AudioSpecificConfig or is reserved."), l <= 3 && e.profile + 1 !== l && u.push("Program configuration profile differs from the audio object type.");
			let t = [...[
				...e.front,
				...e.side,
				...e.back
			].map((e) => `${e.pair ? "CPE" : "SCE"}:${e.tag}`), ...e.lfe.map((e) => `LFE:${e}`)];
			new Set(t).size !== t.length && u.push("Program configuration repeats a channel element identifier."), t.length || u.push("Program configuration declares no output channel elements.");
		}
	}
	return u.length && (c.warnings = u), c;
}
function He(n) {
	let r = 4, i = () => {
		let e = 0;
		for (let i = 0; i < 4; i++) {
			let i = t(n, r++);
			if (e = e << 7 | i & 127, !(i & 128)) break;
		}
		return e;
	}, o = {
		objectType: 0,
		maxBitrate: 0,
		avgBitrate: 0
	};
	if (t(n, r++) !== 3) return o;
	i(), r += 2;
	let s = t(n, r++);
	if (s & 128 && (r += 2), s & 64 && (r += 1 + t(n, r)), s & 32 && (r += 2), t(n, r++) !== 4) return o;
	if (i(), o.objectType = t(n, r), o.maxBitrate = a(n, r + 5), o.avgBitrate = a(n, r + 9), r += 13, r < n.length && t(n, r) === 5) {
		r++;
		let t = i();
		if (t > 0 && r + t <= n.length) {
			let i = n.subarray(r, r + t);
			if (o.decoderConfigHash = G(i), o.objectType === 64 || o.objectType >= 102 && o.objectType <= 104) try {
				Object.assign(o, Ve(i));
			} catch (t) {
				if (!(t instanceof e)) throw t;
				o.warnings = [t.message];
			}
		}
	}
	return o;
}
function Ue(e) {
	return {
		trackId: a(e, 4),
		defaultDescriptionIndex: a(e, 8),
		defaultDuration: a(e, 12),
		defaultSize: a(e, 16)
	};
}
function We(e) {
	let t = i(e, 1), n = a(e, 4), r = 8;
	t & 1 && (r += 8);
	let o = { trackId: n };
	return t & 2 && (o.descriptionIndex = a(e, r), r += 4), t & 8 && (o.defaultDuration = a(e, r), r += 4), t & 16 && (o.defaultSize = a(e, r)), o;
}
function Ge(e, t, n) {
	let r = i(e, 1), o = a(e, 4), s = 8;
	r & 1 && (s += 4), r & 4 && (s += 4);
	let c = 0, l = 0, u = [];
	for (let i = 0; i < o; i++) {
		let i = t, o = n;
		r & 256 && (i = a(e, s), s += 4), r & 512 && (o = a(e, s), s += 4), r & 1024 && (s += 4), r & 2048 && (s += 4), c += i, l += o, u.push(i);
	}
	return {
		sampleCount: o,
		totalDuration: c,
		totalSize: l,
		durations: u
	};
}
// src/lib/mp4/sample-layout.ts
var Ke = /* @__PURE__ */ new Set([
	"avcC",
	"hvcC",
	"av1C",
	"vpcC",
	"dOps",
	"dac3",
	"dec3",
	"dfLa",
	"alac"
]);
function qe(e, t = []) {
	let n = [], r = (e.stsd.children ?? []).map((e, t) => {
		let r = {
			index: t + 1,
			type: e.type,
			sampleCount: 0,
			chunkCount: 0
		}, i = P(e, "esds") ?? P(P(e, "wave"), "esds"), a = e.children?.find((e) => Ke.has(e.type) && e.payload), o = a?.payload && G(a.payload);
		if (i?.payload) try {
			let { objectType: e, maxBitrate: t, avgBitrate: n, decoderConfigHash: a, ...s } = He(i.payload);
			s.audioObjectType !== void 0 && (r.aac = s), r.configWarnings = s.warnings, (e === 64 || e >= 102 && e <= 104) && s.audioObjectType === void 0 && (r.configWarnings ??= ["AAC decoder configuration is missing."]), o = a;
		} catch {
			e.type === "mp4a" && (r.configWarnings = ["MPEG-4 audio decoder metadata is unreadable."]);
		}
		else e.type === "mp4a" && (r.configWarnings = ["MPEG-4 audio decoder metadata is missing."]);
		return n.push(o), r;
	}), i = /* @__PURE__ */ new Map(), a, o = 0, s = 1, c = (e, t, c) => {
		if (t <= 0) return;
		let l = s;
		s += t;
		let u = r[e - 1];
		if (!u) o += t, a = void 0;
		else {
			if (u.firstSample ??= l, u.sampleCount += t, u.chunkCount += c, a !== void 0 && a !== e) {
				let t = `${a}/${e}`, o = r[a - 1], s = n[a - 1], c = n[e - 1], d = o.type !== u.type, f = i.get(t) ?? {
					from: a,
					to: e,
					count: 0,
					firstSample: l,
					configurationCompared: d || !!(s && c),
					decoderChange: d || !!(s && c && s !== c)
				};
				f.count++, i.set(t, f);
			}
			a = e;
		}
	}, { chunkOffsets: l, stsc: u } = e.tables, d = e.sampleCount;
	for (let e = 0; e < u.length && d > 0; e++) {
		let t = u[e], n = Math.min(u[e + 1]?.firstChunk ?? l.length + 1, l.length + 1), r = Math.min(Math.ceil(d / Math.max(1, t.samplesPerChunk)), n - t.firstChunk);
		if (t.firstChunk < 1 || r <= 0 || t.samplesPerChunk === 0) continue;
		let i = Math.min(d, r * t.samplesPerChunk);
		c(t.sampleDescriptionIndex, i, r), d -= i;
	}
	o += d, s += d, d && (a = void 0);
	for (let e of t) c(e.index, e.samples, 0);
	let f = r.find((e) => e.firstSample === 1)?.index ?? null;
	return {
		descriptions: r,
		transitions: [...i.values()],
		unmappedSamples: o,
		initialDescriptionIndex: f
	};
}
function Je(e, t, n) {
	let r = [];
	for (let n = 0; n < e.length; n++) {
		if (!t[n]) continue;
		let i = e[n], a = i + t[n], o = r.at(-1);
		o?.end === i ? o.end = a : r.push({
			start: i,
			end: a
		});
	}
	r.sort((e, t) => e.start - t.start);
	let i = [], a = 0;
	for (let e of r) {
		for (; a < n.length && n[a].offset + n[a].size <= e.start;) a++;
		let t = n[a];
		if (!t || e.start < t.offset + t.headerSize || e.end > t.offset + t.size) continue;
		let r = i.at(-1);
		r && r.end >= e.start ? r.end = Math.max(r.end, e.end) : i.push(e);
	}
	return i;
}
function Ye(e) {
	let t = e.map(() => []), n = e.map(({ ranges: e }) => e.reduce((e, { start: t, end: n }) => e + n - t, 0));
	for (let r = 0; r < e.length; r++) for (let i = r + 1; i < e.length; i++) {
		let a = e[r].ranges, o = e[i].ranges, s = 0, c = 0, l = 0;
		for (; s < a.length && c < o.length;) l += Math.max(0, Math.min(a[s].end, o[c].end) - Math.max(a[s].start, o[c].start)), a[s].end <= o[c].end ? s++ : c++;
		if (l > 0) {
			let a = l === n[r] && l === n[i];
			t[r].push({
				trackId: e[i].id,
				bytes: l,
				complete: a
			}), t[i].push({
				trackId: e[r].id,
				bytes: l,
				complete: a
			});
		}
	}
	return t;
}
// src/lib/mp4/track.ts
function K(t, n) {
	if (!t?.payload) throw new e("invalid-box", `Missing or malformed "${n}" box.`);
	return t.payload;
}
function Xe(t) {
	let n = xe(K(P(t, "stts"), "stts")), r = P(t, "ctts"), i = P(t, "stsz"), a = P(t, "stz2"), o;
	if (i) o = Ce(K(i, "stsz"));
	else if (a) o = we(K(a, "stz2"));
	else throw new e("invalid-box", "Track has no sample size table (stsz).");
	let s = Te(K(P(t, "stsc"), "stsc")), c = P(t, "stco"), l = P(t, "co64"), u = c ?? l;
	if (!u) throw new e("invalid-box", "Track has no chunk offset table (stco/co64).");
	let d = u.type, f = Ee(d, K(u, d)), p = P(t, "stss"), m = P(t, "sdtp");
	return {
		stts: n,
		ctts: r ? Se(K(r, "ctts")) : void 0,
		sizes: o,
		stsc: s,
		chunkOffsets: f,
		chunkOffsetType: d,
		stss: p ? Oe(K(p, "stss")) : void 0,
		sdtp: m?.payload ? m.payload.slice(4) : void 0
	};
}
function Ze(t) {
	let n = ge(K(P(t, "tkhd"), "tkhd")), r = P(t, "mdia"), i = ve(K(P(r, "mdhd"), "mdhd")), a = ye(K(P(r, "hdlr"), "hdlr")), o = I(t, "edts/elst"), s = I(t, "mdia/minf/stbl");
	if (!s) throw new e("invalid-box", `Track ${n.trackId} has no sample table (stbl).`);
	let c = P(s, "stsd");
	if (!c) throw new e("invalid-box", `Track ${n.trackId} has no sample description (stsd).`);
	let l = Xe(s);
	return {
		trak: t,
		tkhd: n,
		mdhd: i,
		hdlr: a,
		elst: o?.payload ? be(o.payload) : void 0,
		stbl: s,
		stsd: c,
		entry: c.children?.[0],
		tables: l,
		sampleCount: l.sizes.length
	};
}
function Qe(e) {
	return {
		moov: e,
		mvhd: he(K(P(e, "mvhd"), "mvhd")),
		tracks: (e.children ?? []).filter((e) => e.type === "trak").map(Ze),
		fragmented: !!P(e, "mvex")
	};
}
function $e(e, t) {
	let n = new Uint32Array(t);
	for (let r = 0; r < e.length; r++) {
		let i = e[r].firstChunk, a = r + 1 < e.length ? e[r + 1].firstChunk : t + 1;
		for (let o = i; o < a && o <= t; o++) n[o - 1] = e[r].samplesPerChunk;
	}
	return n;
}
function et(t) {
	let n = $e(t.stsc, t.chunkOffsets.length), r = new Float64Array(t.sizes.length), i = 0;
	for (let e = 0; e < n.length && i < r.length; e++) {
		let a = t.chunkOffsets[e];
		for (let o = 0; o < n[e] && i < r.length; o++) r[i] = a, a += t.sizes[i], i++;
	}
	if (i !== r.length) throw new e("invalid-box", `Chunk table describes ${i} samples but the size table has ${r.length}.`);
	return r;
}
function q(e) {
	let t = 0, n = 0;
	for (let r of e) t += r.count, n += r.count * r.value;
	return {
		count: t,
		duration: n
	};
}
function tt(e, t) {
	let n = new Float64Array(t), r = 0, i = 0;
	for (let a of e) for (let e = 0; e < a.count && i < t; e++) n[i++] = r, r += a.value;
	return n;
}
function nt(e, t) {
	if (!e) return null;
	let n = new Int32Array(t), r = 0;
	for (let i of e.runs) for (let e = 0; e < i.count && r < t; e++) n[r++] = i.value;
	return n;
}
function rt(e, t) {
	let n = q(e.tables.stts).duration, r = e.mdhd.timescale;
	if (!e.elst || e.elst.entries.length === 0) return {
		start: 0,
		end: n
	};
	let i = -1, a = 0;
	for (let n of e.elst.entries) n.mediaTime !== -1 && (i < 0 && (i = n.mediaTime), a += n.segmentDuration / t * r);
	return i < 0 ? {
		start: 0,
		end: n
	} : a === 0 ? {
		start: i,
		end: n
	} : {
		start: i,
		end: i + a
	};
}
// src/lib/mp4/inspect.ts
var it = 268435456, J = 16;
function at(e, t) {
	return t === 0 ? e : at(t, e % t);
}
function ot(e, t) {
	if (!e || !t) return "—";
	for (let [n, r] of [
		[9, 16],
		[16, 9],
		[4, 5],
		[5, 4],
		[1, 1],
		[3, 4],
		[4, 3],
		[21, 9],
		[9, 21],
		[2, 3],
		[3, 2]
	]) if (Math.abs(e / t - n / r) < .01) return `${n}:${r}`;
	let n = at(Math.round(e), Math.round(t));
	return `${Math.round(e) / n}:${Math.round(t) / n}`;
}
function st(e) {
	return e === "vide" ? "video" : e === "soun" ? "audio" : e === "sbtl" || e === "subt" || e === "text" || e === "clcp" ? "subtitle" : e === "meta" || e === "tmcd" || e === "hint" ? "data" : "other";
}
function ct(e) {
	return !e || e === "qt  " ? "MOV" : e.startsWith("M4V") ? "M4V" : e.startsWith("3g") ? "3GP" : [
		"isom",
		"iso2",
		"iso4",
		"iso5",
		"iso6",
		"mp41",
		"mp42",
		"avc1",
		"dash",
		"msnv",
		"MSNV",
		"XAVC",
		"mmp4"
	].includes(e) ? "MP4" : "ISO BMFF";
}
function Y(e) {
	return Math.round(e * 1e3) / 1e3;
}
function lt(e, t, n) {
	let r = e.entry, i = r?.prefix ? ke(r.prefix) : {
		width: 0,
		height: 0,
		compressorName: "",
		depth: 24
	}, a = P(r, "avcC"), o = P(r, "hvcC"), s = F(r, "colr"), c = P(r, "pasp"), l, u, d = 8, f = 1, p, m, h;
	if (a?.payload) {
		let e = je(a.payload);
		l = re(e.profile), u = (e.level / 10).toFixed(1), p = e.lengthSize;
		let t = e.pps.slice(0, 32).flatMap((e) => {
			try {
				return [ee(e)];
			} catch {
				return [];
			}
		});
		if (h = {
			sequenceParameterSets: e.sps.length,
			pictureParameterSets: t,
			omittedPictureParameterSets: e.pps.length - t.length
		}, e.ext && (d = e.ext.bitDepthLuma, f = e.ext.chromaFormat), e.sps[0]) try {
			m = ne(e.sps[0]), d = m.bitDepthLuma, f = m.chromaFormatIdc;
		} catch {}
	} else if (o?.payload) {
		let e = Me(o.payload);
		l = `${ie(e.profile)}${e.tier ? " (High tier)" : ""}`, u = (e.level / 30).toFixed(1), d = e.bitDepthLuma, f = e.chromaFormat, p = e.lengthSize;
	}
	let g = {
		primaries: null,
		transfer: null,
		matrix: null,
		fullRange: null,
		source: "none",
		primariesName: "Unknown",
		transferName: "Unknown",
		matrixName: "Unknown"
	}, _ = s.map((e) => e.payload ? Ne(e.payload) : null).find((e) => e && e.kind !== "icc");
	_ ? g = {
		...g,
		primaries: _.primaries,
		transfer: _.transfer,
		matrix: _.matrix,
		fullRange: _.fullRange,
		source: "colr"
	} : m?.vui && m.vui.primaries !== void 0 ? g = {
		...g,
		primaries: m.vui.primaries,
		transfer: m.vui.transfer ?? null,
		matrix: m.vui.matrix ?? null,
		fullRange: m.vui.fullRange ?? null,
		source: "sps"
	} : m?.vui?.fullRange !== void 0 && (g = {
		...g,
		fullRange: m.vui.fullRange,
		source: "sps"
	}), g.primariesName = g.primaries === null ? "Unknown" : oe[g.primaries] ?? `#${g.primaries}`, g.transferName = g.transfer === null ? "Unknown" : se[g.transfer] ?? `#${g.transfer}`, g.matrixName = g.matrix === null ? "Unknown" : ce[g.matrix] ?? `#${g.matrix}`;
	let v = P(r, "dvcC") ?? P(r, "dvvC") ?? P(r, "dvwC"), y = "SDR";
	v || r?.type === "dvh1" || r?.type === "dvhe" || r?.type === "dva1" || r?.type === "dvav" ? (y = "Dolby Vision", v?.payload && (l = `${l ?? ""} · DV profile ${Le(v.payload).profile}`.trim())) : g.transfer === 16 ? y = "HDR10 (PQ)" : g.transfer === 18 && (y = "HLG");
	let b = P(r, "clli"), x = c?.payload ? Pe(c.payload) : {
		h: m?.vui?.sarWidth || 1,
		v: m?.vui?.sarHeight || 1
	}, S = e.tkhd.rotation, C = e.tkhd.width || i.width * (x.h / (x.v || 1)), w = e.tkhd.height || i.height;
	(S === 90 || S === 270) && ([C, w] = [w, C]), C = Math.round(C), w = Math.round(w);
	let T = e.mdhd.timescale || 1, E = e.sampleCount, D = q(e.tables.stts).duration, O = /* @__PURE__ */ new Map();
	if (n && n.sampleCount > 0) {
		E = n.sampleCount, D = n.duration;
		for (let [e, t] of n.durations) O.set(e, t);
	} else {
		let t = e.tables.stts;
		t.forEach((e, n) => {
			n === t.length - 1 && e.count === 1 && t.length > 1 || e.value > 0 && O.set(e.value, (O.get(e.value) ?? 0) + e.count);
		});
	}
	let k = 0, A = -1, j = 1e400, M = 0, N = 0, I = 0;
	for (let [e, t] of O) t > A && (k = e, A = t), j = Math.min(j, e), M = Math.max(M, e), N += e * t, I += t;
	let L = I ? N / I : 0, R = O.size > 1 && M > 0 && (M - j) / L > .005, z = e.mdhd.duration / T, B = D / T, V = {
		timing: k ? Y(T / k) : 0,
		average: B > 0 ? Y(E / B) : 0,
		declared: z > 0 ? Y(E / z) : 0,
		min: M ? Y(T / M) : 0,
		max: j !== 1e400 && j > 0 ? Y(T / j) : 0,
		bitstream: m?.vui?.fps ? Y(m.vui.fps) : void 0,
		mode: R ? "VFR" : "CFR"
	}, H = 0;
	if (n) H = E;
	else if (!e.elst || e.elst.entries.length === 0) for (let t = 0; t < e.sampleCount; t++) e.tables.sizes[t] > J && H++;
	else {
		let n = rt(e, t), r = tt(e.tables.stts, e.sampleCount), i = nt(e.tables.ctts, e.sampleCount);
		H = 0;
		for (let t = 0; t < e.sampleCount; t++) {
			let a = r[t] + (i ? i[t] : 0);
			a >= n.start && a < n.end && e.tables.sizes[t] > J && H++;
		}
	}
	let U = e.tables.stss ? e.tables.stss.length : E, te = V.timing || V.average || 1;
	return {
		codedWidth: i.width,
		codedHeight: i.height,
		displayWidth: C,
		displayHeight: w,
		rotation: S,
		sar: x,
		aspectRatio: ot(C, w),
		fps: V,
		profile: l,
		level: u,
		bitDepth: d,
		chroma: ue(f),
		pixelFormat: le(f, d),
		color: g,
		dynamicRange: y,
		hdrMetadata: {
			mdcv: !!P(r, "mdcv") || !!P(r, "SmDm"),
			clli: b?.payload ? Ie(b.payload) : void 0
		},
		keyframes: U,
		gopSeconds: U > 0 ? E / U / te : 0,
		hasBFrames: !!e.tables.ctts && e.tables.ctts.runs.some((t) => t.value !== e.tables.ctts.runs[0].value),
		nalLengthSize: p,
		avc: h,
		presentedFrames: H
	};
}
function ut(t) {
	let n = P(t, "esds") ?? P(P(t, "wave"), "esds");
	if (n?.payload) try {
		return He(n.payload);
	} catch (t) {
		if (!(t instanceof e)) throw t;
		return;
	}
}
function dt(e, t) {
	let n = t.entry;
	if (e === "avc1" || e === "avc3") {
		let t = P(n, "avcC");
		if (t?.payload) {
			let n = je(t.payload), r = (e) => e.toString(16).padStart(2, "0");
			return {
				name: "H.264 / AVC",
				codecString: `${e}.${r(n.profile)}${r(n.compatibility)}${r(n.level)}`
			};
		}
		return { name: "H.264 / AVC" };
	}
	if (e === "hvc1" || e === "hev1") return {
		name: "H.265 / HEVC",
		codecString: e
	};
	if (e === "dvh1" || e === "dvhe") return {
		name: "Dolby Vision (HEVC)",
		codecString: e
	};
	if (e === "av01") return {
		name: "AV1",
		codecString: "av01"
	};
	if (e === "vp09") return {
		name: "VP9",
		codecString: "vp09"
	};
	if (e === "vp08") return { name: "VP8" };
	if (e.startsWith("ap")) return { name: "Apple ProRes" };
	if (e === "mp4v") return { name: "MPEG-4 Part 2" };
	if (e === "mp4a") {
		let e = ut(n);
		if (e) {
			if (e.objectType === 64 || e.objectType === 102 || e.objectType === 103) return {
				name: ae(e.audioObjectType),
				codecString: `mp4a.40.${e.audioObjectType ?? 2}`
			};
			if (e.objectType === 107 || e.objectType === 105) return {
				name: "MP3",
				codecString: "mp4a.6b"
			};
		}
		return {
			name: "AAC",
			codecString: "mp4a.40.2"
		};
	}
	return e === "Opus" ? {
		name: "Opus",
		codecString: "opus"
	} : e === "ac-3" ? { name: "Dolby Digital (AC-3)" } : e === "ec-3" ? { name: "Dolby Digital Plus (E-AC-3)" } : e === "fLaC" ? { name: "FLAC" } : e === "alac" ? { name: "Apple Lossless" } : e === "lpcm" || e === "sowt" || e === "twos" || e === "ipcm" ? { name: "PCM" } : e === "tx3g" ? { name: "3GPP Timed Text" } : e === "tmcd" ? { name: "Timecode" } : { name: e };
}
function ft(e, t) {
	let n = e.mdhd.timescale || 1, r = 0, i = 0, a = !1;
	for (let n of e.elst?.entries ?? []) if (n.mediaTime === -1) r += n.segmentDuration / t;
	else {
		i = n.mediaTime, a = !0;
		break;
	}
	let o = tt(e.tables.stts, e.sampleCount), s = nt(e.tables.ctts, e.sampleCount), c = 1e400;
	for (let t = 0; t < e.sampleCount; t++) {
		if (e.hdlr.handlerType === "vide" && e.tables.sizes[t] <= J) continue;
		let n = o[t] + (s ? s[t] : 0);
		a && n < i || n < c && (c = n);
	}
	return c === 1e400 ? r : r + (c - i) / n;
}
async function pt(e, t) {
	let n = [], r = 67108864;
	for (let i of t) {
		if (i.type !== "moof") continue;
		if (i.size > r || n.length >= 2e4) break;
		r -= i.size;
		let t = await e.read(i.offset, i.size), a = O(t, 0, t.length, i.offset);
		a?.[0] && n.push(a[0]);
	}
	return n;
}
function mt(e, t) {
	let n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map();
	for (let t of F(P(e.moov, "mvex"), "trex")) if (t.payload) {
		let e = Ue(t.payload);
		r.set(e.trackId, e);
	}
	for (let e of t) for (let t of F(e, "traf")) {
		let e = P(t, "tfhd");
		if (!e?.payload) continue;
		let i = We(e.payload), a = r.get(i.trackId), o = i.descriptionIndex ?? a?.defaultDescriptionIndex ?? 0, s = n.get(i.trackId) ?? {
			sampleCount: 0,
			duration: 0,
			bytes: 0,
			durations: /* @__PURE__ */ new Map(),
			descriptions: []
		};
		for (let e of F(t, "trun")) {
			if (!e.payload) continue;
			let t = Ge(e.payload, i.defaultDuration ?? a?.defaultDuration ?? 0, i.defaultSize ?? a?.defaultSize ?? 0), n = s.descriptions.at(-1);
			n?.index === o ? n.samples += t.sampleCount : s.descriptions.push({
				index: o,
				samples: t.sampleCount
			}), s.sampleCount += t.sampleCount, s.duration += t.totalDuration, s.bytes += t.totalSize;
			for (let e of t.durations) s.durations.set(e, (s.durations.get(e) ?? 0) + 1);
		}
		n.set(i.trackId, s);
	}
	return n;
}
async function ht(t, n) {
	let r = await T(t), i = [], a = r.find((e) => e.type === "ftyp"), o;
	a && (o = pe(await t.read(a.offset + a.headerSize, Math.min(a.size - a.headerSize, 1024))));
	let s = r.filter((e) => e.type === "moov");
	if (s.length === 0) throw new e("no-moov", "No movie header (moov box) was found. The file is incomplete (for example an interrupted recording or a partial download) or is not an MP4/MOV video.");
	s.length > 1 && i.push({
		code: "multiple-moov",
		level: "warn",
		message: "File contains more than one moov box; only the first is used."
	});
	let c = s[0];
	if (c.size > it) throw new e("unsupported", "The moov box is unreasonably large (>256 MB).");
	let l = k(await t.read(c.offset, c.size), c.offset), u;
	try {
		u = Qe(l);
	} catch (t) {
		throw t instanceof e ? t : new e("invalid-box", `Malformed movie header: ${t.message}`);
	}
	let d = r.filter((e) => e.type === "mdat"), f = d[0], p = !!f && c.offset < f.offset, m = u.fragmented || r.some((e) => e.type === "moof"), h = m ? await pt(t, r) : [], g = m ? mt(u, h) : /* @__PURE__ */ new Map();
	m && i.push({
		code: "fragmented",
		level: "info",
		message: "Fragmented MP4: samples live in moof/mdat fragments."
	}), !p && f && i.push({
		code: "no-faststart",
		level: "info",
		message: "The moov box is after the media data (not \"fast start\")."
	});
	let _ = u.mvhd.timescale || 1, v = [], y = u.tracks.map((e, n) => {
		let r = e.hdlr.handlerType, a = st(r), o = e.entry?.type ?? "????", { name: s, codecString: c } = dt(o, e), l = g.get(e.tkhd.trackId), f = qe(e, l?.descriptions), p = {
			id: e.tkhd.trackId,
			ranges: []
		};
		v.push(p);
		let h = 0, y = 0;
		for (let t = 0; t < e.tables.sizes.length; t++) h += e.tables.sizes[t], e.tables.sizes[t] <= J && y++;
		l && (h += l.bytes);
		let b = e.mdhd.timescale || 1, x = l && l.sampleCount ? l.duration : q(e.tables.stts).duration, S = (e.mdhd.duration || x) / b, C = x / b, w = rt(e, _), T = e.elst && e.elst.entries.length ? (w.end - w.start) / b : S, E = {
			index: n,
			id: e.tkhd.trackId,
			kind: a,
			handler: r,
			handlerName: e.hdlr.name,
			codec: o,
			codecName: s,
			codecString: c,
			enabled: e.tkhd.enabled,
			alternateGroup: e.tkhd.alternateGroup,
			sampleLayout: f,
			sharedPayloads: m ? null : [],
			language: e.mdhd.language,
			timescale: b,
			sampleCount: l && l.sampleCount ? e.sampleCount + l.sampleCount : e.sampleCount,
			bytes: h,
			bitrate: S > 0 ? h * 8 / S : 0,
			durationSec: S,
			sttsDurationSec: C,
			presentationSec: T,
			editList: (e.elst?.entries ?? []).map((e) => ({
				segmentSec: e.segmentDuration / _,
				mediaTimeSec: e.mediaTime / b,
				rate: e.rate
			})),
			tinySamples: a === "video" ? y : 0,
			startSec: l ? 0 : ft(e, _)
		};
		if (f.unmappedSamples && i.push({
			code: "sample-description-mapping",
			level: "warn",
			params: {
				track: E.id,
				count: f.unmappedSamples
			},
			message: `Track ${E.id}: ${f.unmappedSamples} samples have no valid sample description.`
		}), f.transitions.some((e) => e.decoderChange) && i.push({
			code: "decoder-config-change",
			level: "warn",
			params: { track: E.id },
			message: `Track ${E.id} declares a decoder configuration change. The output format and playback depend on the decoder.`
		}), a === "audio") for (let e of f.descriptions.filter((e) => e.sampleCount > 0)) for (let t of e.configWarnings ?? []) i.push({
			code: "audio-config-warning",
			level: "warn",
			params: {
				track: E.id,
				description: e.index,
				detail: t
			},
			message: `Track ${E.id}, description ${e.index}. ${t}`
		});
		if (a === "video") E.video = lt(e, _, l);
		else if (a === "audio" && e.entry?.prefix) {
			let t = Ae(e.entry.prefix), n = ut(e.entry);
			E.audio = {
				channels: t.channels,
				sampleRate: t.sampleRate || e.mdhd.timescale,
				sampleSize: t.sampleSize,
				codecName: s,
				declaredAvgBitrate: n?.avgBitrate || void 0,
				aacChannelConfig: n?.channelConfig,
				aacSampleRate: n?.sampleRate
			};
			let r = P(e.entry, "btrt");
			r?.payload && !E.audio.declaredAvgBitrate && (E.audio.declaredAvgBitrate = Fe(r.payload).avgBitrate);
		}
		let D = q(e.tables.stts).count;
		if (D !== e.sampleCount && i.push({
			code: "sample-count-mismatch",
			level: "error",
			params: {
				track: e.tkhd.trackId,
				stts: D,
				stsz: e.sampleCount
			},
			message: `Track ${e.tkhd.trackId}: timing table lists ${D} samples but size table lists ${e.sampleCount}.`
		}), e.sampleCount > 0) try {
			let n = et(e.tables), r = 0;
			for (let i = 0; i < n.length; i++) n[i] + e.tables.sizes[i] > t.size && r++;
			!r && !m && u.tracks.length > 1 && (p.ranges = Je(n, e.tables.sizes, d)), r > 0 && i.push({
				code: "samples-out-of-range",
				level: "error",
				params: {
					track: e.tkhd.trackId,
					count: r
				},
				message: `Track ${e.tkhd.trackId}: ${r} samples point beyond the end of the file (truncated file?).`
			});
		} catch (t) {
			i.push({
				code: "chunk-mismatch",
				level: "error",
				params: { track: e.tkhd.trackId },
				message: t.message
			});
		}
		if (a === "video" && e.mdhd.duration > 0 && !l) {
			let t = C / S;
			(t > 1.1 || t < .9) && i.push({
				code: "timing-mismatch",
				level: "warn",
				params: {
					track: e.tkhd.trackId,
					ratio: Math.round(t * 100) / 100
				},
				message: `Track ${e.tkhd.trackId}: sample timing (${C.toFixed(2)} s) disagrees with the media header (${S.toFixed(2)} s) — ×${t.toFixed(2)}. The file may have been timing-patched.`
			});
		}
		return a === "video" && y > 0 && y >= e.sampleCount * .05 && i.push({
			code: "placeholder-samples",
			level: "warn",
			params: {
				track: e.tkhd.trackId,
				count: y
			},
			message: `Track ${e.tkhd.trackId}: ${y} samples are ≤${J} bytes (placeholder/ghost samples, not real frames).`
		}), E;
	});
	m || Ye(v).forEach((e, t) => {
		y[t].sharedPayloads = e;
	});
	let b = y.filter((e) => e.kind === "video");
	if (!m) for (let e of b.slice(0, 16)) {
		let n = u.tracks[e.index].tables, r = e.video?.avc, i = e.video?.nalLengthSize, a = n.sizes[0], o = n.chunkOffsets[0], s = n.stsc[0];
		if (!r || !i || !(a > 0 && a <= 262144) || s?.firstChunk !== 1 || s.sampleDescriptionIndex !== 1 || !d.some((e) => o >= e.offset + e.headerSize && o <= e.offset + e.size - a)) continue;
		let c = await t.read(o, a), l = c.length === a && de(c, i, 256);
		if (!l) continue;
		let f = [];
		for (let e of l) (e.header & 31) == 6 && f.length < 64 && f.push(...H(c.subarray(e.start + i, e.end), 64 - f.length) ?? []);
		r.firstSample = {
			nalTypes: l.map((e) => e.header & 31),
			sei: f
		};
	}
	new Set(y.map((e) => e.id)).size !== y.length && i.push({
		code: "duplicate-track-id",
		level: "error",
		message: "The file contains duplicate track IDs."
	}), b.length === 0 && i.push({
		code: "no-video",
		level: "error",
		message: "No video track found."
	}), b.length > 1 && i.push({
		code: "multiple-video",
		level: "warn",
		message: `${b.length} video tracks found; most platforms use only the first.`
	});
	let x = y.filter((e) => e.kind === "audio");
	x.length > 1 && i.push({
		code: "multiple-audio",
		level: "info",
		message: `${x.length} audio tracks found.`
	});
	let S = u.mvhd.duration / _;
	return S ||= Math.max(0, ...y.map((e) => e.presentationSec)), u.mvhd.unknownDuration && i.push({
		code: "unknown-duration",
		level: "warn",
		message: "The movie duration is set to \"unknown\" (all bits set). Some players show a wrong or missing duration and may not seek; FrameLab uses the track durations instead."
	}), {
		info: {
			fileName: n,
			fileSize: t.size,
			container: ct(o?.majorBrand),
			majorBrand: o?.majorBrand,
			minorVersion: o?.minorVersion,
			compatibleBrands: o?.compatibleBrands ?? [],
			topLevel: r,
			fastStart: p,
			fragmented: m,
			durationSec: S,
			movieTimescale: _,
			overallBitrate: S > 0 ? t.size * 8 / S : 0,
			tracks: y,
			issues: i
		},
		moov: l,
		movie: u,
		fragments: h
	};
}
function gt(e) {
	return e.tracks.find((e) => e.kind === "video" && e.enabled) ?? e.tracks.find((e) => e.kind === "video");
}
// src/lib/mp4/compare.ts
var _t = 4194304;
async function vt(e, t = () => {}) {
	let n = new W();
	for (let r = 0; r < e.size; r += _t) {
		let i = await e.read(r, Math.min(_t, e.size - r));
		n.update(i), t(i.length);
	}
	return n.digestHex();
}
async function yt(e, t, n, r = !1) {
	let i = et(t), a = new W(), o = r ? [] : void 0, s = 0, c = t.sizes.length;
	for (; s < c;) {
		let r = s, l = t.sizes[s];
		for (; r + 1 < c && i[r + 1] === i[r] + t.sizes[r] && l + t.sizes[r + 1] <= _t;) r++, l += t.sizes[r];
		let u = await e.read(i[s], l);
		if (u.length !== l) throw Error("Cannot hash a sample range outside the file.");
		if (a.update(u), o) {
			let e = 0;
			for (let n = s; n <= r; n++) {
				let r = e + t.sizes[n];
				o.push(G(u.subarray(e, r))), e = r;
			}
		}
		n(u.length), s = r + 1;
	}
	return {
		hash: a.digestHex(),
		packetHashes: o
	};
}
// src/lib/mp4/rewrite.ts
var bt = /* @__PURE__ */ new Set([
	"free",
	"skip",
	"wide",
	"moov"
]);
function xt(e) {
	let t = z(e), n = /* @__PURE__ */ new Map();
	for (let e of t.children ?? []) {
		if (e.type !== "trak") continue;
		let t = I(e, "mdia/minf/stbl");
		if (!t) continue;
		let r = P(t, "stco") ?? P(t, "co64");
		r?.payload && n.set(t, Ee(r.type, r.payload));
	}
	return {
		moov: t,
		chunkPositions: n
	};
}
function X(e, t) {
	let n = new v(16);
	return t + 8 <= 0xffffffff ? n.u32(t + 8).fourcc(e) : n.u32(1).fourcc(e).u64(t + 16), n.finish();
}
function St(t, n, r) {
	let i = t.children ?? [], a = i.findIndex((e) => e.type === "stco" || e.type === "co64");
	if (a < 0) throw new e("invalid-box", "Sample table lost its chunk offset box.");
	let { type: o, payload: s } = De(n, r);
	i[a] = {
		type: o,
		offset: -1,
		size: 8 + s.length,
		headerSize: 8,
		largeSize: !1,
		payload: s
	};
}
function Ct(t, n, r) {
	let i = [...t.chunkPositions.keys()], a = new Map(i.map((e) => [e, r(e)]));
	for (let r = 0; r < 6; r++) {
		for (let e of i) St(e, t.chunkPositions.get(e).map(() => 0), a.get(e));
		let r = N(t.moov).length, o = n(r), s = !1;
		for (let e of i) {
			let n = t.chunkPositions.get(e).map(o);
			!a.get(e) && n.some((e) => e > 0xffffffff) && (a.set(e, !0), s = !0), St(e, n, a.get(e));
		}
		if (s) continue;
		let c = N(t.moov);
		if (c.length !== r) throw new e("internal", "moov size changed after offset patching.");
		return c;
	}
	throw new e("internal", "Could not converge on a stable output layout.");
}
function wt(t, n, r) {
	let i = n.offset + n.size, a = Ct(t, (t) => (r) => {
		if (r < n.offset) return r;
		if (r < i) throw new e("invalid-box", "A chunk points inside the movie header.");
		return r + t - n.size;
	}, (e) => !!P(e, "co64")), o = [{
		kind: "source",
		offset: 0,
		length: n.offset
	}, {
		kind: "bytes",
		data: a
	}];
	return i < r && o.push({
		kind: "source",
		offset: i,
		length: r - i
	}), o;
}
function Tt(t, n, r) {
	if (t.some((e) => e.type === "moof")) throw new e("unsupported", "Fragmented MP4 files cannot be rewritten in place; use the FFmpeg remux path.");
	let i = t.findIndex((e) => e.type === "mdat");
	if (i < 0) throw new e("invalid-box", "No media data (mdat) box found.");
	let a = t.map((e) => e.type).lastIndexOf("mdat"), o = t.filter((e, t) => t < i && !bt.has(e.type)), s = t.filter((e, t) => t >= i && !bt.has(e.type)), c = r.append ?? /* @__PURE__ */ new Uint8Array(), l = [...r.replacements ?? []].sort((e, t) => e.offset - t.offset), u = [];
	for (let e of o) u.push({
		top: e,
		segments: [{
			kind: "source",
			srcStart: e.offset,
			length: e.size,
			outStart: 0
		}]
	});
	let d = [];
	for (let i of s) {
		let o = i.type === "mdat", s = t.indexOf(i) === a;
		if (!o && !i.sizeWasZero) {
			d.push({
				top: i,
				segments: [{
					kind: "source",
					srcStart: i.offset,
					length: i.size,
					outStart: 0
				}]
			});
			continue;
		}
		let u = i.offset + i.headerSize, f = i.offset + i.size, p = [], m = u;
		for (let t of l) if (!(t.offset < u || t.offset >= f)) {
			if (t.offset + t.length > f) throw new e("invalid-box", "Replacement crosses an mdat boundary.");
			t.offset > m && p.push({
				kind: "source",
				srcStart: m,
				length: t.offset - m,
				outStart: 0
			}), p.push({
				kind: "bytes",
				data: t.data,
				srcStart: t.offset,
				outStart: 0
			}), m = t.offset + t.length;
		}
		f > m && p.push({
			kind: "source",
			srcStart: m,
			length: f - m,
			outStart: 0
		}), s && c.length && !r.appendAsNewMdat && p.push({
			kind: "bytes",
			data: c,
			srcStart: n,
			outStart: 0
		});
		let h = p.reduce((e, t) => e + (t.kind === "source" ? t.length : t.data.length), 0);
		d.push({
			top: i,
			header: X(i.type, h),
			segments: p
		});
	}
	if (c.length && r.appendAsNewMdat) {
		let e = {
			type: "mdat",
			offset: n,
			size: c.length + 8,
			headerSize: 8,
			sizeWasZero: !1,
			largeSize: !1
		};
		d.push({
			top: e,
			header: X("mdat", c.length),
			segments: [{
				kind: "bytes",
				data: c,
				srcStart: n,
				outStart: 0
			}]
		});
	}
	let f = [];
	r.leadingFree && f.push(X("free", r.leadingFree.length), r.leadingFree), r.spacerFree && f.push(X("free", 0));
	let p = f.length ? _(f) : null, m = (e) => {
		let t = 0;
		for (let e of u) for (let n of e.segments) n.outStart = t, t += n.kind === "source" ? n.length : n.data.length;
		p && (t += p.length);
		let n = t;
		r.moovAtEnd || (t += e);
		for (let e of d) {
			e.header && (t += e.header.length);
			for (let n of e.segments) n.outStart = t, t += n.kind === "source" ? n.length : n.data.length;
		}
		return r.moovAtEnd && (n = t, t += e), {
			moovStart: n,
			total: t
		};
	}, h = [...u, ...d].flatMap((e) => e.segments).sort((e, t) => e.srcStart - t.srcStart), g = (t) => {
		let r = 0, i = h.length - 1, a;
		for (; r <= i;) {
			let e = r + i >> 1;
			h[e].srcStart <= t ? (a = h[e], r = e + 1) : i = e - 1;
		}
		if (!a) throw new e("invalid-box", `Chunk offset ${t} is not inside any retained box.`);
		if (a.kind === "source") {
			if (t >= a.srcStart + a.length) throw new e("invalid-box", `Chunk offset ${t} points into a dropped region.`);
			return a.outStart + (t - a.srcStart);
		}
		if (a.srcStart >= n) return a.outStart + (t - a.srcStart);
		if (t !== a.srcStart) throw new e("invalid-box", `Chunk offset ${t} points inside a replaced range.`);
		return a.outStart;
	}, v = 0, y = Ct(r, (e) => (v = m(e).total, g), () => !!r.forceCo64), b = [], x = (e) => {
		e.kind === "source" ? e.length > 0 && b.push({
			kind: "source",
			offset: e.srcStart,
			length: e.length
		}) : e.data.length > 0 && b.push({
			kind: "bytes",
			data: e.data
		});
	};
	for (let e of u) e.segments.forEach(x);
	p && b.push({
		kind: "bytes",
		data: p
	}), r.moovAtEnd || b.push({
		kind: "bytes",
		data: y
	});
	for (let e of d) e.header && b.push({
		kind: "bytes",
		data: e.header
	}), e.segments.forEach(x);
	return r.moovAtEnd && b.push({
		kind: "bytes",
		data: y
	}), {
		parts: b,
		size: v,
		moovBytes: y,
		map: g
	};
}
// src/lib/mp4/metadata.ts
var Et = {
	artist: "©ART",
	composer: "©wrt",
	comment: "©cmt"
};
function Dt(e) {
	let t = (e) => typeof e == "string" ? e : "";
	return {
		artist: t(e?.artist),
		composer: t(e?.composer),
		comment: t(e?.comment)
	};
}
function Z(e) {
	return !!(e.artist || e.composer || e.comment);
}
function Ot(t) {
	let n = P(t, "udta");
	if (n || (n = R("udta", []), t.children.push(n)), !n.children) throw new e("invalid-box", "Movie user data could not be parsed.");
	let r = F(n, "meta").find((e) => {
		let t = P(e, "hdlr")?.payload;
		return t && t.length >= 12 && l(t, 8) === "mdir";
	});
	if (!r) {
		let e = /* @__PURE__ */ new Uint8Array(25);
		g(e, 8, "mdir"), g(e, 12, "appl"), r = R("meta", [L("hdlr", e)]), r.prefix = /* @__PURE__ */ new Uint8Array(4), n.children.push(r);
	}
	let i = P(r, "ilst");
	if (i || (i = R("ilst", []), r.children.push(i)), !i.children) throw new e("invalid-box", "Movie metadata item list could not be parsed.");
	return i;
}
async function kt(t, n, r = {}) {
	if (!Z(n) && !r.clearKnown) return [{
		kind: "source",
		offset: 0,
		length: t.size
	}];
	let { info: i, moov: a } = r.pre ?? await ht(t), o = i.topLevel.filter((e) => e.type === "moov");
	if (i.fragmented || o.length !== 1) throw new e("unsupported", "Adding export metadata requires a non-fragmented MP4 with one movie header.");
	if (i.issues.some((e) => e.level === "error")) throw new e("invalid-source", "Movie metadata requires a valid MP4 export.");
	let s = xt(a);
	if (r.clearKnown) {
		let e = new Set(Object.values(Et));
		for (let t of F(P(s.moov, "udta"), "meta")) {
			let n = P(t, "hdlr")?.payload, r = P(t, "ilst");
			r?.children && n && n.length >= 12 && l(n, 8) === "mdir" && (r.children = r.children.filter((t) => !e.has(t.type)));
		}
	}
	if (!Z(n)) return wt(s, o[0], t.size);
	let c = Ot(s.moov);
	for (let e of Object.keys(Et)) {
		if (!n[e]) continue;
		let t = new TextEncoder().encode(n[e]), r = new Uint8Array(8 + t.length);
		p(r, 0, 1), r.set(t, 8);
		let i = Et[e], a = L(i, N(L("data", r))), o = c.children.findIndex((e) => e.type === i);
		o === -1 ? c.children.push(a) : (c.children[o] = a, c.children = c.children.filter((e, t) => e.type !== i || t === o));
	}
	return wt(s, o[0], t.size);
}
// src/lib/mp4/remux.ts
async function At(t, n, r = {}) {
	let i = n ?? await ht(t);
	if (i.info.fragmented) throw new e("fragmented", "This is a fragmented MP4. FrameLab will defragment it with FFmpeg instead (stream copy, no re-encode).");
	let a = i.info.issues.filter((e) => e.level === "error" && e.code !== "no-video");
	if (a.length) throw new e("invalid-source", `Source file is damaged: ${a[0].message}`);
	let o = {
		...xt(i.moov),
		forceCo64: r.forceCo64
	}, s = Tt(i.info.topLevel, t.size, o), c = [], l = i.info.topLevel.find((e) => e.type === "moov");
	c.push({
		box: "moov",
		field: "position",
		from: i.info.fastStart ? "before mdat" : "after mdat",
		to: "before mdat"
	}), l.size !== s.moovBytes.length && c.push({
		box: "moov",
		field: "size",
		from: l.size,
		to: s.moovBytes.length
	});
	let u = i.info.topLevel.filter((e) => e.type === "free" || e.type === "skip" || e.type === "wide"), d = [];
	return u.length && d.push(`Removed ${u.length} filler box(es) (${u.reduce((e, t) => e + t.size, 0)} bytes).`), {
		parts: s.parts,
		size: s.size,
		changes: c,
		notes: d
	};
}
// src/lib/mp4/source.ts
function jt(e) {
	return {
		size: e.length,
		async read(t, n) {
			return e.subarray(t, Math.min(e.length, t + n));
		}
	};
}
function Mt(e) {
	return {
		size: e.size,
		async read(t, n) {
			let r = Math.min(e.size, t + n);
			return new Uint8Array(await e.slice(t, r).arrayBuffer());
		}
	};
}
function Nt(e, t, n = "video/mp4") {
	let r = e.map((e) => e.kind === "bytes" ? e.data : t.slice(e.offset, e.offset + e.length));
	return new Blob(r, { type: n });
}
// src/lib/mp4/prepare.ts
var Pt = 1048576, Ft = 2e5, It = /* @__PURE__ */ new Set([
	"ftyp",
	"moov",
	"mdat",
	"free",
	"skip",
	"wide",
	"junk"
]), Lt = /* @__PURE__ */ new Set([
	"iloc",
	"idat",
	"saio",
	"saiz",
	"senc",
	"sinf",
	"rinf",
	"uuid",
	"mvex",
	"cmov",
	"pssh"
]), Rt = {
	avc1: "avcC",
	avc3: "avcC",
	hvc1: "hvcC",
	hev1: "hvcC"
};
function zt(e) {
	let t = gt(e), n = e.tracks.map((e) => ({
		id: e.id,
		kind: e.kind,
		codec: e.codec,
		codecName: e.codecName,
		codecString: e.codecString,
		sampleCount: e.sampleCount,
		timescale: e.timescale,
		durationSec: e.durationSec,
		sttsDurationSec: e.sttsDurationSec,
		startSec: e.startSec,
		presentationSec: e.presentationSec,
		editList: e.editList,
		sampleLayout: e.sampleLayout,
		bitrate: e.bitrate,
		enabled: e.enabled,
		alternateGroup: e.alternateGroup,
		width: e.video?.codedWidth,
		height: e.video?.codedHeight,
		fps: e.video?.fps.average,
		audio: e.audio,
		video: e.video && {
			displayWidth: e.video.displayWidth,
			displayHeight: e.video.displayHeight,
			fps: e.video.fps,
			dynamicRange: e.video.dynamicRange,
			color: e.video.color
		}
	}));
	return {
		bytes: e.fileSize,
		durationSec: e.durationSec,
		fastStart: e.fastStart,
		container: e.container,
		layout: e.topLevel.map((e) => e.type),
		issues: e.issues,
		tracks: n,
		audioOffsetsSec: n.filter((e) => e.kind === "audio").map((e) => ({
			id: e.id,
			seconds: (t?.startSec ?? 0) - e.startSec
		}))
	};
}
function Q(t) {
	throw new e("unsupported", t);
}
function $(t) {
	throw new e("invalid-source", t);
}
function Bt(e) {
	Lt.has(e.type) && Q(`Unsupported box "${e.type}" in the movie header.`);
	for (let t of e.children ?? []) Bt(t);
}
async function Vt(e, t) {
	(!Number.isSafeInteger(e.size) || e.size < 8) && $("The file size is outside the supported MP4/MOV range.");
	let r = 0, i = await T({
		size: e.size,
		read: (t, n) => (++r > 1024 && Q("Too many top-level boxes."), e.read(t, n))
	}), o = (e) => i.filter((t) => t.type === e), s = o("moov"), c = o("mdat");
	(i.some((e) => !It.has(e.type)) || s.length !== 1 || o("ftyp").length !== 1 || !c.length || c.length > 32) && Q("Use a self-contained, unfragmented MP4 with one movie header.");
	let l = s[0];
	l.size > 32 * Pt && Q("Movie headers larger than 32 MiB are unsupported.");
	let u = k(await e.read(l.offset, l.size), l.offset);
	Bt(u);
	let d = F(u, "trak");
	(!d.length || d.length > 8) && Q("Use an MP4 with at most eight audio and video tracks.");
	for (let e of d) {
		let t = I(e, "mdia/minf/stbl");
		t?.children || $("A parsed track sample table is required.");
		let r = t.children.filter((e) => e.type === "stsz" || e.type === "stz2"), i = t.children.filter((e) => e.type === "stco" || e.type === "co64"), o = r[0]?.payload;
		(r.length !== 1 || i.length !== 1 || !o || o.length < 12) && $("A track has missing or ambiguous size or chunk tables.");
		let s = new DataView(o.buffer, o.byteOffset, o.byteLength).getUint32(8);
		(!s || s > Ft) && Q("Each track must have between 1 and 200,000 samples.");
		for (let e of [
			"stts",
			"ctts",
			"stsc",
			"stss",
			i[0].type
		]) {
			let n = F(t, e), r = n[0]?.payload;
			(n.length > 1 || n.length && (!r || r.length < 8 || a(r, 4) > Ft)) && $(`Invalid or oversized "${e}" table.`);
		}
		let c = F(t, "stsd"), l = c[0], u = l?.children?.[0], d = I(e, "mdia/minf/dinf/dref"), f = d?.children?.[0], p = f?.payload;
		c.length === 1 && l.children?.length === 1 && l.prefix && a(l.prefix, 4) === 1 && u?.prefix && n(u.prefix, 6) === 1 && d?.prefix && a(d.prefix, 4) === 1 && d.children?.length === 1 && f?.type === "url " && p && p.length === 4 && a(p, 0) === 1 || Q("Each track needs one sample description with a self-contained media reference."), (u.type === "mp4a" ? P(u, "esds") ?? I(u, "wave/esds") : P(u, Rt[u.type]))?.payload?.length || Q("Use H.264 or HEVC video and, if present, AAC audio.");
	}
	let f = await ht(e, t), p = f.info.issues.find((e) => e.level === "error" || [
		"sample-description-mapping",
		"decoder-config-change",
		"audio-config-warning",
		"placeholder-samples",
		"unknown-duration"
	].includes(e.code));
	p && $(p.message), (!gt(f.info) || !Number.isFinite(f.info.durationSec) || f.info.durationSec <= 0 || !f.movie.mvhd.timescale || f.info.tracks.some((e) => e.kind === "video" ? !Rt[e.codec] || !e.video?.codedWidth || !e.video.codedHeight : e.kind !== "audio" || e.codec !== "mp4a" || !e.codecName.startsWith("AAC") || !e.audio?.sampleRate || !e.audio.channels)) && Q("Use a timed H.264 or HEVC MP4 with optional AAC audio.");
	for (let e of f.movie.tracks) {
		let { tables: t } = e, n = q(t.stts).duration, r = t.stts.at(-1)?.value ?? 0;
		(!e.mdhd.timescale || !e.mdhd.duration || !Number.isSafeInteger(n) || t.stts.some((e, n) => !e.count || !e.value && (n !== t.stts.length - 1 || e.count !== 1)) || Math.abs(e.mdhd.duration - n) > Math.max(1, r) || t.ctts && q(t.ctts.runs).count !== e.sampleCount || e.elst?.entries.some((e) => e.rate !== 1 || e.mediaTime < -1 || e.segmentDuration <= 0)) && $(`Track ${e.tkhd.trackId} has inconsistent timing or an unsupported edit list.`);
		let i = 0;
		for (let [e, n] of t.stsc.entries()) {
			let r = t.stsc[e + 1]?.firstChunk ?? t.chunkOffsets.length + 1;
			(e === 0 && n.firstChunk !== 1 || r <= n.firstChunk || r > t.chunkOffsets.length + 1 || n.sampleDescriptionIndex !== 1 || !n.samplesPerChunk) && $("Invalid sample-to-chunk mapping."), i += (r - n.firstChunk) * n.samplesPerChunk;
		}
		(i !== e.sampleCount || t.stss?.some((t, n, r) => !t || t > e.sampleCount || n > 0 && t <= r[n - 1])) && $("Invalid sample or keyframe count.");
		let a = et(t);
		for (let n = 0; n < a.length; n++) {
			let r = a[n], i = t.sizes[n];
			i > 32 * Pt && Q("Media samples larger than 32 MiB are unsupported."), i && Number.isSafeInteger(r) && c.some((e) => r >= e.offset + e.headerSize && r <= e.offset + e.size - i) || $(`Track ${e.tkhd.trackId}, sample ${n + 1} is outside a media payload.`);
		}
	}
	return f;
}
function Ht(e) {
	return e instanceof Uint8Array ? e : new Uint8Array(e);
}
function Ut(e) {
	if (e instanceof Blob) return e;
	let t = Ht(e), n = t.buffer instanceof ArrayBuffer ? new Uint8Array(t.buffer, t.byteOffset, t.byteLength) : Uint8Array.from(t);
	return new Blob([n]);
}
async function Wt(e, t) {
	return zt((await Vt(e instanceof Blob ? Mt(e) : jt(Ht(e)), t)).info);
}
function Gt(e, t) {
	if (!e || !t) return e === t;
	let n = N(e), r = N(t);
	return n.length === r.length && n.every((e, t) => e === r[t]);
}
function Kt(t, n) {
	let r = t.movie.tracks, i = n.movie.tracks;
	if (r.length !== i.length || !Gt(P(t.moov, "mvhd"), P(n.moov, "mvhd"))) throw new e("integrity", "The movie duration or track count changed.");
	for (let [t, n] of r.entries()) {
		let r = i[t], a = (e) => (e.children ?? []).filter((e) => e.type !== "stco" && e.type !== "co64"), o = a(n.stbl), s = a(r.stbl);
		if (o.length !== s.length || o.some((e, t) => !Gt(e, s[t])) || ![
			"tkhd",
			"edts",
			"mdia/mdhd",
			"mdia/hdlr",
			"mdia/minf/dinf"
		].every((e) => Gt(I(n.trak, e), I(r.trak, e)))) throw new e("integrity", `Track ${n.tkhd.trackId} changed timing, dimensions, codec configuration or sample tables.`);
	}
}
async function qt(t, n, r = {
	fastStart: !0,
	preserveMetadata: !0
}, i = {}) {
	let a = performance.now(), o = (e, t, n) => {
		i.signal?.throwIfAborted(), i.progress?.(e, t, n);
	}, s = (e) => {
		let t = Mt(e);
		return {
			size: t.size,
			async read(e, n) {
				i.signal?.throwIfAborted();
				let r = await t.read(e, n);
				return i.signal?.throwIfAborted(), r;
			}
		};
	};
	o("analysis", 0);
	let c = Ut(t), l = s(c), u = await Vt(l, n), d = u.info.container === "MOV" ? "video/quicktime" : "video/mp4", f = c;
	o("muxer", .05);
	let p = r.fastStart && !u.info.fastStart;
	p && (f = Nt((await At(l, u)).parts, c, d));
	let m = Dt(r.metadata);
	for (let e of Object.keys(m)) m[e] = m[e].trim(), (m[e].length > 512 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(m[e])) && $("Invalid metadata text.");
	let h = Z(m) || !r.preserveMetadata;
	h && (f = Nt(await kt(s(f), m, {
		clearKnown: !r.preserveMetadata,
		pre: p ? void 0 : u
	}), f, d)), o("validation", .12);
	let g = s(f), _ = f === c ? u : await Vt(g);
	if (Kt(u, _), r.fastStart && !_.info.fastStart) throw new e("integrity", "Could not verify fast-start layout.");
	let v = (e) => e.info.tracks.reduce((e, t) => e + t.bytes, 0), y = l.size + g.size + v(u) + v(_), b = 0, x = (e, t = 0, n) => {
		b += t, o(e, .18 + .81 * Math.min(1, b / y), n);
	};
	x("verify");
	let S = await vt(l, (e) => x("verify", e)), C = f === c ? S : await vt(g, (e) => x("verify", e));
	f === c && x("verify", g.size);
	let w = [];
	for (let [t, n] of u.movie.tracks.entries()) {
		let i = u.info.tracks[t].kind === "video" ? "video" : "audio", a = n.tkhd.trackId;
		x(i, 0, a);
		let o = await yt(l, n.tables, (e) => x(i, e, a), !0), s = f === c ? o : await yt(g, _.movie.tracks[t].tables, (e) => x(i, e, a), !0);
		f === c && x(i, u.info.tracks[t].bytes, a), x("verify", 0, a);
		let d = o.packetHashes, p = s.packetHashes, m = d.findIndex((e, t) => e !== p[t]);
		if (o.hash !== s.hash || d.length !== n.sampleCount || p.length !== d.length || m !== -1) throw new e("integrity", `Encoded ${i} packets changed in track ${a}${m < 0 ? "" : ` at packet ${m + 1}`}.`);
		w.push({
			id: a,
			kind: i,
			samples: d.length,
			sourceSampleSha256: o.hash,
			outputSampleSha256: s.hash,
			matchingPackets: d.length,
			packetSha256: r.includePacketHashes ? d : void 0
		});
	}
	o("complete", 1);
	let { metadata: T, ...E } = r;
	return {
		output: t instanceof Blob || f.type ? f : f.slice(0, f.size, d),
		report: {
			schema: 1,
			elapsedMs: Math.round(performance.now() - a),
			name: n,
			settings: E,
			source: {
				...zt(u.info),
				sha256: S
			},
			output: {
				...zt(_.info),
				sha256: C
			},
			validation: {
				packetPayloads: !0,
				sampleReferences: !0,
				timing: !0,
				decoderConfiguration: !0,
				audioSync: !0,
				details: r.detailedValidation ? [
					"stts",
					"ctts",
					"stsc",
					"stsz / stz2",
					"stco / co64",
					"stss",
					"stsd",
					"mvhd",
					"tkhd",
					"mdhd",
					"elst",
					"dref"
				] : void 0
			},
			changes: {
				relocated: p,
				metadataEdited: h
			},
			tracks: w
		}
	};
}
export { Wt as inspectForPreparation, qt as prepareMp4 };
