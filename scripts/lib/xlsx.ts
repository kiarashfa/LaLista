import { readFileSync } from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
import { XMLParser } from 'fast-xml-parser';

/** A run of text inside a rich-text cell. */
export interface Run {
  text: string;
  bold: boolean;
}

export type CellValue = string | number | boolean | { richText: Run[] } | null;

export interface Row {
  rowNumber: number;
  /** Cell value by 1-based column number. */
  cells: Map<number, CellValue>;
}

export interface Sheet {
  name: string;
  rows: Row[];
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type Node = any;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: false,
  htmlEntities: true,
  isArray: (name) => ['si', 'r', 't', 'row', 'c', 'sheet', 'Relationship'].includes(name),
});

function asArray(node: Node): Node[] {
  return node == null ? [] : Array.isArray(node) ? node : [node];
}

function textOf(t: Node): string {
  if (t == null) return '';
  if (typeof t === 'string') return t;
  return t['#text'] ?? '';
}

function isBold(rPr: Node): boolean {
  if (rPr?.b == null) return false;
  const val = typeof rPr.b === 'object' ? rPr.b['@_val'] : undefined;
  return val !== '0' && val !== 'false';
}

/** Text of a <si> or <is> element: plain text, or runs when it has formatting. */
function richString(node: Node): CellValue {
  if (node == null) return '';
  if (node.r == null) return asArray(node.t).map(textOf).join('');
  const runs = asArray(node.r).map((r) => ({
    text: asArray(r.t).map(textOf).join(''),
    bold: isBold(r.rPr),
  }));
  return { richText: runs };
}

function columnNumber(ref: string): number {
  const letters = /^[A-Z]+/.exec(ref)?.[0] ?? '';
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}

function cellValue(c: Node, shared: CellValue[]): CellValue {
  const type = c['@_t'];
  if (type === 'inlineStr') return richString(c.is);
  const raw = c.v;
  if (raw == null || raw === '') return null;
  if (type === 's') return shared[Number(raw)] ?? null;
  if (type === 'str') return String(raw);
  if (type === 'b') return raw === '1';
  if (type === 'e') throw new Error(`Cell ${c['@_r']} holds an error value: ${raw}`);
  return Number(raw);
}

function resolveTarget(target: string): string {
  return target.startsWith('/') ? target.slice(1) : `xl/${target}`;
}

/** Reads every worksheet of an .xlsx file in workbook order. Read-only; no formulas, dates or styles. */
export function readWorkbook(path: string): Sheet[] {
  const files = unzipSync(readFileSync(path));
  const xml = (name: string): Node => {
    const data = files[name];
    return data ? parser.parse(strFromU8(data)) : null;
  };

  const workbook = xml('xl/workbook.xml');
  const rels = xml('xl/_rels/workbook.xml.rels');
  const targets = new Map<string, string>(
    asArray(rels?.Relationships?.Relationship).map((r) => [r['@_Id'], r['@_Target']]),
  );

  const sst = xml('xl/sharedStrings.xml');
  const shared = asArray(sst?.sst?.si).map(richString);

  return asArray(workbook.workbook.sheets.sheet).map((s) => {
    const name: string = s['@_name'];
    const target = targets.get(s['@_r:id']);
    if (!target) throw new Error(`Sheet "${name}" has no relationship target`);
    const sheetXml = xml(resolveTarget(target));
    if (!sheetXml) throw new Error(`Sheet "${name}" is missing: ${target}`);

    const rows: Row[] = asArray(sheetXml.worksheet.sheetData?.row).map((row) => {
      const rowNumber = Number(row['@_r']);
      const cells = new Map<number, CellValue>();
      for (const c of asArray(row.c)) cells.set(columnNumber(c['@_r']), cellValue(c, shared));
      return { rowNumber, cells };
    });
    return { name, rows };
  });
}
