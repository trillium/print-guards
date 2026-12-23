import type { Page } from 'playwright-core';

/** A number is CSS pixels (96 per inch). A string carries its unit: `'0.4in'`, `'10mm'`. */
export type Length = number | string;

export type Paper = 'letter' | 'a4' | { width: Length; height: Length };

export type Margins = Length | { top?: Length; right?: Length; bottom?: Length; left?: Length };

export interface PrintOptions {
  /** Default `'letter'`. */
  paper?: Paper;
  /** Default 0. Replaces any `@page` margin the page declares. */
  margin?: Margins;
  /** Sheets allowed. Default 1. */
  sheets?: number;
  /** Receives the report when there is a problem. Default `console.log`; `null` is silent. */
  log?: ((report: string) => void) | null;
}

export type Problem =
  | { kind: 'cut'; element: string; by: number; unit: 'px'; message: string }
  | { kind: 'too-wide'; element: string; by: number; unit: 'px'; message: string }
  | { kind: 'extra-sheets'; element: string | null; by: number; unit: 'sheets'; message: string };

export interface PrintResult {
  ok: boolean;
  /** Sheets the page prints on. */
  sheets: number;
  problems: Problem[];
  report: string;
  /** The PDF the sheets were counted in. */
  pdf: Buffer;
}

/**
 * Answers three questions about a page about to be printed: are words cut off, is anything
 * wider than the paper, and does it need more sheets than allowed.
 * Needs a Chromium page with JavaScript on.
 */
export function checkPrint(page: Page, options?: PrintOptions): Promise<PrintResult>;
