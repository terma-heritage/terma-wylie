export interface Result {
  text: string;
  warnings: string[];
}

export interface Analysis {
  wylie: string;
  unicode: string;
  warnings: string[];
  ok: boolean;
}

export type TokenType = 'bo' | 'wy' | 'en' | 'sp';

export interface Token {
  type: TokenType;
  text: string;
  /** For 'en' tokens: the text shown (without the [brackets]). */
  lit?: string;
  start: number;
  end: number;
}

export interface Line {
  start: number;
  end: number;
  tokens: Token[];
}

export interface Part {
  token: Token;
  out: string;
  warnings: string[];
}

export const TIBETAN_RE: RegExp;
export const TSHEG: string;
export const NB_TSHEG: string;
export const SHAD: string;
export const NYIS_SHAD: string;

/** Wylie, pasted Tibetan, [English] and emoji in one text -> Tibetan. */
export function convertMixed(text: string): string;
/** Tibetan -> Wylie, with English runs kept in [brackets] so convertMixed gives the same text back. */
export function toWylieMixed(unicode: string): Result;
/** Wylie -> Tibetan, the engine alone (NFC). */
export function toUnicode(wylie: string): Result;
/** Tibetan -> Wylie, the engine alone. */
export function toWylie(unicode: string): Result;
/** One tsheg-bar, cached. */
export function analyze(syllable: string): Analysis;
export function tokenize(text: string): Line[];
export function convertLine(tokens: Token[]): Part[];
export function markEnglish(text: string): string;
export function publicText(s: string): string;
export function stats(unicode: string): { syllables: number; shad: number; chars: number; minutes: number };
