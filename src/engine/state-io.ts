/**
 * Scenario state serialization: shareable URLs and localStorage.
 * (Presets live in ./presets.ts — roadmap v6 2b.)
 */

import { ParamState, ParamDef, PARAM_DEFS, PARAM_MAP, defaultState } from './params';

/** JSON payload shape shared by every encoder (values, on-switches, MC specs). */
function statePayloadJson(s: ParamState): string {
  return JSON.stringify({ v: s.values, o: s.on, m: s.mc });
}

/** btoa + base64url alphabet (URL-safe: no +, / or padding). */
function b64urlEncode(bin: string): string {
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** base64url → standard base64 (padded), ready for atob. */
function b64urlToStd(code: string): string {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
  return b64 + '='.repeat((4 - (b64.length % 4)) % 4);
}

export function encodeState(s: ParamState): string {
  return b64urlEncode(statePayloadJson(s));
}

// --- share-link compression (roadmap 3b) ------------------------------------
// Long states exceed URL length limits (~2000 chars for some browsers/messengers)
// and look hostile. When the plain code gets too long, deflate-raw + base64url it
// and prefix it — plain codes never contain '.', so the prefix is unambiguous.

const COMPRESS_THRESHOLD = 1500;
const COMPRESSED_PREFIX = 'z.';

function bytesToBase64url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return b64urlEncode(bin);
}

function base64urlToBytes(code: string): Uint8Array {
  const bin = atob(b64urlToStd(code));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

/** ReadableStream over raw bytes (avoids Blob, whose .stream() jsdom lacks). */
function streamOf(bytes: Uint8Array): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
}

/** Compressed share code, or null when the platform lacks CompressionStream. */
async function deflateToCode(json: string): Promise<string | null> {
  try {
    if (typeof CompressionStream === 'undefined') return null;
    const bytes = new TextEncoder().encode(json);
    // cast: the DOM lib types the transform streams as BufferSource-based
    const transform = new CompressionStream('deflate-raw') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>;
    const stream = streamOf(bytes).pipeThrough(transform);
    const buf = new Uint8Array(await new Response(stream).arrayBuffer());
    return COMPRESSED_PREFIX + bytesToBase64url(buf);
  } catch {
    return null;
  }
}

async function inflateFromCode(code: string): Promise<string | null> {
  try {
    if (typeof DecompressionStream === 'undefined') return null;
    const bytes = base64urlToBytes(code.slice(COMPRESSED_PREFIX.length));
    const transform = new DecompressionStream('deflate-raw') as unknown as ReadableWritablePair<Uint8Array, Uint8Array>;
    const stream = streamOf(bytes).pipeThrough(transform);
    return await new Response(stream).text();
  } catch {
    return null;
  }
}

/** Share code: plain base64url when short, deflate-compressed when long. */
export async function encodeStateAsync(s: ParamState): Promise<string> {
  const plain = encodeState(s);
  if (plain.length <= COMPRESS_THRESHOLD) return plain;
  const compressed = await deflateToCode(statePayloadJson(s));
  return compressed ?? plain;
}

/** Decode either a plain or a compressed share code (async variant). */
export async function decodeStateAsync(code: string): Promise<ParamState | null> {
  if (code.startsWith(COMPRESSED_PREFIX)) {
    const json = await inflateFromCode(code);
    return json ? stateFromPayloadJson(json) : null;
  }
  return decodeState(code);
}

/** Apply a raw JSON payload onto defaultState, defensively. */
function stateFromPayloadJson(json: string): ParamState | null {
  try {
    const payload = JSON.parse(json) as { v?: Record<string, number>; o?: Record<string, boolean>; m?: ParamState['mc'] };
    const base = defaultState();
    // only accept known params, coerce types defensively
    for (const d of PARAM_DEFS) {
      if (typeof payload.v?.[d.key] === 'number' && Number.isFinite(payload.v[d.key])) {
        base.values[d.key] = payload.v[d.key];
      }
      if (typeof payload.o?.[d.key] === 'boolean') base.on[d.key] = payload.o[d.key];
      const m = payload.m?.[d.key];
      if (m && typeof m.enabled === 'boolean' && typeof m.min === 'number' && typeof m.max === 'number') {
        base.mc[d.key] = {
          enabled: m.enabled,
          dist: (['normal', 'uniform', 'triangular', 'lognormal'] as const).includes(m.dist)
            ? m.dist
            : base.mc[d.key].dist,
          min: m.min,
          max: m.max,
        };
      }
    }
    return base;
  } catch {
    return null;
  }
}

export function decodeState(code: string): ParamState | null {
  try {
    const json = atob(b64urlToStd(code));
    return stateFromPayloadJson(json);
  } catch {
    return null;
  }
}

/** Share URL with compression for long states (use this one in the UI). */
export async function toShareUrlAsync(s: ParamState): Promise<string> {
  const url = new URL(window.location.href);
  url.searchParams.set('s', await encodeStateAsync(s));
  return url.toString();
}

export function fromLocation(): ParamState | null {
  const s = new URLSearchParams(window.location.search).get('s');
  return s ? decodeState(s) : null;
}

/** Location state incl. compressed codes (async; use when the sync read returns null). */
export async function fromLocationAsync(): Promise<ParamState | null> {
  const s = new URLSearchParams(window.location.search).get('s');
  return s ? decodeStateAsync(s) : null;
}

// --- localStorage -----------------------------------------------------------

const LS_SCENARIOS = 'buyvsrent.scenarios';

export function localStorageNames(): string[] {
  try {
    const raw = localStorage.getItem(LS_SCENARIOS);
    return raw ? Object.keys(JSON.parse(raw)).sort() : [];
  } catch {
    return [];
  }
}

export function localStorageSave(name: string, s: ParamState): void {
  const all = allScenarios();
  all[name] = s;
  localStorage.setItem(LS_SCENARIOS, JSON.stringify(all));
}

export function localStorageLoad(name: string): ParamState | null {
  const all = allScenarios();
  const raw = all[name];
  return raw ? decodeState(encodeState(raw)) : null;
}

export function localStorageDelete(name: string): void {
  const all = allScenarios();
  delete all[name];
  localStorage.setItem(LS_SCENARIOS, JSON.stringify(all));
}

function allScenarios(): Record<string, ParamState> {
  try {
    return JSON.parse(localStorage.getItem(LS_SCENARIOS) ?? '{}') as Record<string, ParamState>;
  } catch {
    return {};
  }
}

// --- autosave (last session) -------------------------------------------------

const LS_AUTOSAVE = 'buyvsrent.autosave';

/** Persist the current state so the next visit restores it without re-entering. */
export function autosaveState(s: ParamState): void {
  try {
    localStorage.setItem(LS_AUTOSAVE, encodeState(s));
  } catch {
    // storage full or blocked — ignore, autosave is best-effort
  }
}

/** Restore the last session's state, or null if there is none. */
export function loadAutosave(): ParamState | null {
  try {
    const raw = localStorage.getItem(LS_AUTOSAVE);
    return raw ? decodeState(raw) : null;
  } catch {
    return null;
  }
}

export function clearAutosave(): void {
  try {
    localStorage.removeItem(LS_AUTOSAVE);
  } catch {
    // ignore
  }
}

