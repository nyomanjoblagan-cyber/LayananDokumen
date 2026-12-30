import {
  AlignmentType,
  BorderStyle,
  Document,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
  convertMillimetersToTwip,
} from 'docx';

type DocChild = Paragraph | Table;

interface InlineStyleState {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  uppercase?: boolean;
  preserveNewlines?: boolean;
  font?: string;
  sizeHalfPt?: number;
  color?: string;
}

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'SVG', 'CANVAS', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA']);

function shouldSkipElement(el: Element): boolean {
  if (SKIP_TAGS.has(el.tagName)) return true;
  const cls = typeof el.className === 'string' ? el.className : '';
  if (
    cls.includes('no-print') ||
    cls.includes('viral-watermark') ||
    cls.includes('print:hidden') ||
    cls.includes('sr-only') ||
    (cls.includes('absolute') && (cls.includes('/10') || cls.includes('/20') || cls.includes('rounded-full')))
  ) {
    return true;
  }
  return false;
}

function getClassList(el: Element): string {
  return typeof el.className === 'string' ? el.className : '';
}

function parseStyleOverrides(el: Element, inherited: InlineStyleState): InlineStyleState {
  const tag = el.tagName;
  const cls = getClassList(el);
  const next: InlineStyleState = { ...inherited };

  if (tag === 'STRONG' || tag === 'B' || tag === 'TH') next.bold = true;
  if (tag === 'EM' || tag === 'I') next.italics = true;
  if (tag === 'U') next.underline = true;

  if (/\bfont-(bold|semibold|extrabold|black)\b/.test(cls)) next.bold = true;
  if (/\bitalics?\b/.test(cls) && /\bitalic\b/.test(cls)) next.italics = true;
  if (/\bunderline\b/.test(cls) || (/\binline-block\b/.test(cls) && /\bborder-b\b/.test(cls))) {
    next.underline = true;
  }
  if (/\buppercase\b/.test(cls)) next.uppercase = true;
  if (/\bwhitespace-pre(-line|-wrap)?\b/.test(cls)) next.preserveNewlines = true;

  // Map common Tailwind text size hints (in half-points)
  if (/\btext-3xl\b/.test(cls)) next.sizeHalfPt = 36;
  else if (/\btext-2xl\b/.test(cls)) next.sizeHalfPt = 30;
  else if (/\btext-xl\b/.test(cls)) next.sizeHalfPt = 26;
  else if (/\btext-lg\b/.test(cls)) next.sizeHalfPt = 24;
  else if (/\btext-base\b/.test(cls)) next.sizeHalfPt = 22;
  else if (/\btext-sm\b/.test(cls)) next.sizeHalfPt = 20;
  else if (/\btext-xs\b/.test(cls)) next.sizeHalfPt = 19;
  else if (/text-\[(8|8\.5|9|9\.5|10|10\.5|11|12|14|16|18)pt\]/.test(cls)) {
    const m = cls.match(/text-\[(8|8\.5|9|9\.5|10|10\.5|11|12|14|16|18)pt\]/);
    if (m) next.sizeHalfPt = Math.round(parseFloat(m[1]) * 2);
  }

  return next;
}

function extractTailwindSizeHalfPt(cls: string): number | undefined {
  const m = cls.match(/text-\[(8|8\.5|9|9\.5|10|10\.5|11|12|14|16|18)pt\]/);
  return m ? Math.round(parseFloat(m[1]) * 2) : undefined;
}

function extractVerticalSpacing(cls: string): { before?: number; after?: number } {
  const mapSpacing = (val: string): number | undefined => {
    const n = parseFloat(val);
    if (Number.isNaN(n)) return undefined;
    // Scale Tailwind margin units (1 unit = 4px ≈ 3pt = 60 twips) cleanly
    return Math.min(2400, Math.round(n * 55));
  };

  let before: number | undefined;
  let after: number | undefined;

  const mtMatch = cls.match(/\bmt-(\d+(?:\.\d+)?)\b/);
  if (mtMatch) before = mapSpacing(mtMatch[1]);

  const mbMatch = cls.match(/\bmb-(\d+(?:\.\d+)?)\b/);
  if (mbMatch) after = mapSpacing(mbMatch[1]);

  const myMatch = cls.match(/\bmy-(\d+(?:\.\d+)?)\b/);
  if (myMatch) {
    const v = mapSpacing(myMatch[1]);
    if (before === undefined) before = v;
    if (after === undefined) after = v;
  }

  return { before, after };
}

function getAlignment(el: Element): (typeof AlignmentType)[keyof typeof AlignmentType] | undefined {
  const cls = getClassList(el);
  if (/\btext-center\b/.test(cls)) return AlignmentType.CENTER;
  if (/\btext-right\b/.test(cls)) return AlignmentType.RIGHT;
  if (/\btext-justify\b/.test(cls)) return AlignmentType.BOTH;
  if (/\btext-left\b/.test(cls)) return AlignmentType.LEFT;
  return undefined;
}

function normalizeWhitespace(raw: string): string {
  return raw.replace(/\s+/g, ' ');
}

function collectTextRuns(
  node: Node,
  style: InlineStyleState,
  out: TextRun[]
): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const raw = node.textContent ?? '';
    if (style.preserveNewlines) {
      const lines = raw.split(/\r?\n/);
      lines.forEach((lineRaw, idx) => {
        if (idx > 0) {
          out.push(new TextRun({ break: 1 }));
        }
        let line = lineRaw.replace(/[ \t]+/g, ' ');
        if (out.length === 0 && idx === 0) line = line.replace(/^\s+/, '');
        if (!line) return;
        const text = style.uppercase ? line.toUpperCase() : line;
        out.push(
          new TextRun({
            text,
            bold: style.bold,
            italics: style.italics,
            underline: style.underline ? { type: UnderlineType.SINGLE } : undefined,
            font: style.font,
            size: style.sizeHalfPt,
            color: style.color,
          })
        );
      });
      return;
    }

    let collapsed = normalizeWhitespace(raw);
    if (out.length === 0) collapsed = collapsed.replace(/^\s+/, '');
    if (!collapsed) return;
    const text = style.uppercase ? collapsed.toUpperCase() : collapsed;
    out.push(
      new TextRun({
        text,
        bold: style.bold,
        italics: style.italics,
        underline: style.underline ? { type: UnderlineType.SINGLE } : undefined,
        font: style.font,
        size: style.sizeHalfPt,
        color: style.color,
      })
    );
    return;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = node as Element;
  if (shouldSkipElement(el)) return;

  if (el.tagName === 'BR') {
    out.push(new TextRun({ break: 1 }));
    return;
  }

  const nextStyle = parseStyleOverrides(el, style);
  for (const child of Array.from(el.childNodes)) {
    collectTextRuns(child, nextStyle, out);
  }
}

function trimTrailingSpaceRuns(runs: TextRun[]): TextRun[] {
  return runs.filter((r) => Boolean(r));
}

function hasClass(el: Element, pattern: RegExp): boolean {
  return pattern.test(getClassList(el));
}

function isHorizontalFlex(el: Element): boolean {
  const cls = getClassList(el);
  if (!/\bflex\b/.test(cls)) return false;
  if (/\bflex-col\b/.test(cls)) return false;
  const children = Array.from(el.children).filter((c) => !shouldSkipElement(c));
  return children.length >= 1;
}

function isGridContainer(el: Element): boolean {
  const cls = getClassList(el);
  if (!/\bgrid\b/.test(cls)) return false;
  return /\bgrid-cols-/.test(cls);
}

function parseGridColumnCount(el: Element): number {
  const cls = getClassList(el);
  const numMatch = cls.match(/\bgrid-cols-(\d+)\b/);
  if (numMatch) return Math.max(1, parseInt(numMatch[1], 10));
  const customMatch = cls.match(/\bgrid-cols-\[([^\]]+)\]/);
  if (customMatch) {
    const parts = customMatch[1].split('_').filter(Boolean);
    return Math.max(1, parts.length);
  }
  return 2;
}

function isKeyValueColonRow(el: Element): boolean {
  if (!isHorizontalFlex(el) && !isGridContainer(el)) return false;
  const children = Array.from(el.children).filter((c) => !shouldSkipElement(c));
  if (children.length !== 3) return false;
  const middleText = (children[1].textContent || '').trim();
  return middleText === ':';
}

function estimateRowWidths(cells: Element[]): number[] {
  const count = cells.length;
  if (count === 3 && (cells[1].textContent || '').trim() === ':') {
    // Clean key : value proportions in percentages (sum 100)
    const firstCls = getClassList(cells[0]);
    if (/\bw-(16|20|24)\b/.test(firstCls)) return [28, 5, 67];
    if (/\bw-(28|32|36)\b/.test(firstCls)) return [32, 4, 64];
    return [34, 4, 62];
  }
  if (count === 2 && !(cells[0].textContent || '').trim()) {
    return [52, 48];
  }
  if (count === 2) {
    const firstHasTable = Boolean(cells[0].querySelector('table'));
    const secondIsRight = /\btext-right\b/.test(getClassList(cells[1]));
    if (firstHasTable && secondIsRight) {
      return [65, 35];
    }
  }
  const base = Math.floor(100 / count);
  const widths = Array(count).fill(base);
  widths[count - 1] += 100 - base * count;
  return widths;
}

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  left: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'auto' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'auto' },
};

const THIN_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 4, color: '64748B' },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: '64748B' },
  left: { style: BorderStyle.SINGLE, size: 4, color: '64748B' },
  right: { style: BorderStyle.SINGLE, size: 4, color: '64748B' },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
};

function convertHtmlTable(
  tableEl: HTMLTableElement,
  baseStyle: InlineStyleState
): Table | null {
  const rows = Array.from(tableEl.querySelectorAll('tr')).filter(
    (tr) => tr.closest('table') === tableEl && !shouldSkipElement(tr)
  );
  if (rows.length === 0) return null;

  const tableCls = getClassList(tableEl);
  const hasVisibleBorder =
    /\bborder\b/.test(tableCls) ||
    rows.some((r) =>
      Array.from(r.children).some((c) => /\bborder\b/.test(getClassList(c)))
    );

  // Determine max columns
  let maxCols = 0;
  for (const r of rows) {
    let colsInRow = 0;
    for (const cell of Array.from(r.children)) {
      if (cell.tagName !== 'TD' && cell.tagName !== 'TH') continue;
      colsInRow += Number((cell as HTMLTableCellElement).colSpan || 1);
    }
    if (colsInRow > maxCols) maxCols = colsInRow;
  }
  if (maxCols === 0) return null;

  const docxRows: TableRow[] = [];
  for (const r of rows) {
    const cellEls = Array.from(r.children).filter(
      (c) => (c.tagName === 'TD' || c.tagName === 'TH') && !shouldSkipElement(c)
    ) as HTMLTableCellElement[];
    if (cellEls.length === 0) continue;

    const rowCls = getClassList(r);
    const isRowBold = /\bfont-(bold|semibold|black)\b/.test(rowCls);
    const isHeaderShaded = /\bbg-(slate|gray)-(100|200|50)\b/.test(rowCls) || /\bbg-(amber|emerald)-/.test(rowCls);

    const rowWidths = cellEls.length === maxCols ? estimateRowWidths(cellEls) : null;

    const docxCells = cellEls.map((cell, idx) => {
      const cellStyle = parseStyleOverrides(cell, {
        ...baseStyle,
        bold: baseStyle.bold || isRowBold || cell.tagName === 'TH',
      });
      const cellAlign = getAlignment(cell) ?? getAlignment(r);
      const colSpan = Number(cell.colSpan || 1);

      const children = convertContainerChildren(cell, cellStyle, cellAlign);
      const safeChildren =
        children.length > 0
          ? children
          : [new Paragraph({ children: [new TextRun('')] })];

      const cellShading =
        isHeaderShaded || /\bbg-(slate|gray)-(100|200|50)\b/.test(getClassList(cell))
          ? { type: ShadingType.CLEAR, fill: 'F1F5F9', color: 'auto' }
          : undefined;

      return new TableCell({
        columnSpan: colSpan > 1 ? colSpan : undefined,
        width: rowWidths
          ? { size: rowWidths[idx], type: WidthType.PERCENTAGE }
          : undefined,
        shading: cellShading,
        borders: hasVisibleBorder
          ? {
              top: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
              left: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
              right: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
            }
          : NO_BORDERS,
        margins: {
          top: convertMillimetersToTwip(1.2),
          bottom: convertMillimetersToTwip(1.2),
          left: convertMillimetersToTwip(hasVisibleBorder ? 2 : 1),
          right: convertMillimetersToTwip(hasVisibleBorder ? 2 : 1),
        },
        children: safeChildren,
      });
    });

    docxRows.push(new TableRow({ children: docxCells }));
  }

  if (docxRows.length === 0) return null;

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: hasVisibleBorder ? THIN_BORDERS : NO_BORDERS,
    rows: docxRows,
  });
}

function makeFlexGridTable(
  rowsOfElements: Element[][],
  baseStyle: InlineStyleState,
  parentAlign?: (typeof AlignmentType)[keyof typeof AlignmentType]
): Table {
  const docxRows: TableRow[] = rowsOfElements.map((cells) => {
    const widths = estimateRowWidths(cells);
    const tableCells = cells.map((cellEl, idx) => {
      const cellCls = getClassList(cellEl);
      const cellStyle = parseStyleOverrides(cellEl, baseStyle);
      const cellAlign = getAlignment(cellEl) ?? parentAlign;
      const cellBordered = /\bborder\b/.test(cellCls) && !/\bborder-b/.test(cellCls);

      const content = convertElementToBlocks(cellEl, cellStyle, cellAlign);
      const safeContent =
        content.length > 0
          ? content
          : [new Paragraph({ children: [new TextRun('')] })];

      return new TableCell({
        width: { size: widths[idx], type: WidthType.PERCENTAGE },
        borders: cellBordered
          ? {
              top: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
              left: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
              right: { style: BorderStyle.SINGLE, size: 4, color: '94A3B8' },
            }
          : NO_BORDERS,
        margins: {
          top: convertMillimetersToTwip(0.8),
          bottom: convertMillimetersToTwip(0.8),
          left: convertMillimetersToTwip(1),
          right: convertMillimetersToTwip(1),
        },
        children: safeContent,
      });
    });

    return new TableRow({ children: tableCells });
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: NO_BORDERS,
    rows: docxRows,
  });
}

function getSignatureSpacerTwips(el: Element): number {
  const cls = getClassList(el);
  if (/\bh-28\b/.test(cls)) return convertMillimetersToTwip(24);
  if (/\bh-24\b/.test(cls)) return convertMillimetersToTwip(20);
  if (/\bh-20\b/.test(cls)) return convertMillimetersToTwip(17);
  if (/\bh-16\b/.test(cls)) return convertMillimetersToTwip(14);
  if (/\bh-14\b/.test(cls)) return convertMillimetersToTwip(12);
  if (/\bh-12\b/.test(cls)) return convertMillimetersToTwip(10);
  if (/\bh-10\b/.test(cls)) return convertMillimetersToTwip(8);
  return 0;
}

function convertList(
  listEl: Element,
  baseStyle: InlineStyleState,
  ordered: boolean
): DocChild[] {
  const items = Array.from(listEl.children).filter(
    (c) => c.tagName === 'LI' && !shouldSkipElement(c)
  );
  const blocks: DocChild[] = [];

  items.forEach((li, index) => {
    const liStyle = parseStyleOverrides(li, baseStyle);
    const liAlign = getAlignment(li) ?? AlignmentType.BOTH;
    const prefix = ordered ? `${index + 1}. ` : '• ';

    // Check if li contains nested sub-lists or tables
    const hasNestedBlock = Array.from(li.children).some((c) =>
      ['OL', 'UL', 'TABLE', 'DIV', 'P'].includes(c.tagName)
    );

    if (!hasNestedBlock) {
      const runs: TextRun[] = [
        new TextRun({
          text: prefix,
          bold: liStyle.bold,
          font: liStyle.font,
          size: liStyle.sizeHalfPt,
        }),
      ];
      collectTextRuns(li, liStyle, runs);
      blocks.push(
        new Paragraph({
          alignment: liAlign,
          indent: {
            left: convertMillimetersToTwip(10),
            hanging: convertMillimetersToTwip(5),
          },
          spacing: { after: 80, line: 276 },
          children: trimTrailingSpaceRuns(runs),
        })
      );
    } else {
      const subBlocks = convertContainerChildren(li, liStyle, liAlign);
      if (subBlocks.length > 0 && subBlocks[0] instanceof Paragraph) {
        // Prepend prefix cleanly as separate bullet/number line if nested complex block
        blocks.push(
          new Paragraph({
            alignment: liAlign,
            indent: { left: convertMillimetersToTwip(5) },
            spacing: { before: 40, after: 40 },
            children: [
              new TextRun({
                text: `${prefix.trim()}`,
                bold: true,
                font: liStyle.font,
                size: liStyle.sizeHalfPt,
              }),
            ],
          })
        );
      }
      blocks.push(...subBlocks);
    }
  });

  return blocks;
}

function hasBlockDescendants(el: Element): boolean {
  for (const child of Array.from(el.children)) {
    if (shouldSkipElement(child)) continue;
    if (
      ['DIV', 'P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'TABLE', 'OL', 'UL', 'HR', 'BLOCKQUOTE'].includes(
        child.tagName
      )
    ) {
      return true;
    }
  }
  return false;
}

function convertContainerChildren(
  container: Element,
  baseStyle: InlineStyleState,
  inheritedAlign?: (typeof AlignmentType)[keyof typeof AlignmentType]
): DocChild[] {
  const blocks: DocChild[] = [];
  const childNodes = Array.from(container.childNodes);

  let i = 0;
  while (i < childNodes.length) {
    const node = childNodes[i];

    if (node.nodeType === Node.TEXT_NODE) {
      const text = normalizeWhitespace(node.textContent ?? '').trim();
      if (text) {
        blocks.push(
          new Paragraph({
            alignment: inheritedAlign,
            spacing: { after: 100, line: 276 },
            children: [
              new TextRun({
                text: baseStyle.uppercase ? text.toUpperCase() : text,
                bold: baseStyle.bold,
                italics: baseStyle.italics,
                underline: baseStyle.underline ? { type: UnderlineType.SINGLE } : undefined,
                font: baseStyle.font,
                size: baseStyle.sizeHalfPt,
              }),
            ],
          })
        );
      }
      i++;
      continue;
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      i++;
      continue;
    }

    const el = node as Element;
    if (shouldSkipElement(el)) {
      i++;
      continue;
    }

    // Group consecutive Key : Value flex/grid rows into a single crisp aligned table
    if (isKeyValueColonRow(el)) {
      const kvRows: Element[][] = [];
      while (i < childNodes.length) {
        const cur = childNodes[i];
        if (cur.nodeType === Node.TEXT_NODE && !(cur.textContent ?? '').trim()) {
          i++;
          continue;
        }
        if (cur.nodeType === Node.ELEMENT_NODE && isKeyValueColonRow(cur as Element)) {
          const cols = Array.from((cur as Element).children).filter(
            (c) => !shouldSkipElement(c)
          );
          kvRows.push(cols);
          i++;
          continue;
        }
        break;
      }
      if (kvRows.length > 0) {
        blocks.push(makeFlexGridTable(kvRows, baseStyle, inheritedAlign));
      }
      continue;
    }

    blocks.push(...convertElementToBlocks(el, baseStyle, inheritedAlign));
    i++;
  }

  return blocks;
}

function convertElementToBlocks(
  el: Element,
  baseStyle: InlineStyleState,
  inheritedAlign?: (typeof AlignmentType)[keyof typeof AlignmentType]
): DocChild[] {
  if (shouldSkipElement(el)) return [];

  const cls = getClassList(el);
  const style = parseStyleOverrides(el, baseStyle);
  const align = getAlignment(el) ?? inheritedAlign;

  // Empty signature/vertical spacer div (e.g. h-16, h-20, h-24), ignoring skipped decorative absolute stamps
  const nonSkippedChildren = Array.from(el.children).filter((c) => !shouldSkipElement(c));
  const spacerTwips = getSignatureSpacerTwips(el);
  if (
    spacerTwips > 0 &&
    nonSkippedChildren.length === 0 &&
    (el.children.length > 0 || !(el.textContent ?? '').trim())
  ) {
    return [
      new Paragraph({
        spacing: { before: spacerTwips, after: 40 },
        children: [new TextRun('')],
      }),
    ];
  }

  if (el.tagName === 'HR') {
    return [
      new Paragraph({
        border: {
          bottom: { style: BorderStyle.SINGLE, size: 8, color: '000000' },
        },
        spacing: { before: 80, after: 120 },
        children: [],
      }),
    ];
  }

  if (el.tagName === 'TABLE') {
    const tbl = convertHtmlTable(el as HTMLTableElement, style);
    return tbl ? [tbl] : [];
  }

  if (el.tagName === 'OL') {
    return convertList(el, style, true);
  }

  if (el.tagName === 'UL') {
    return convertList(el, style, false);
  }

  // Headings or simple paragraphs
  if (/^H[1-6]$/.test(el.tagName) || el.tagName === 'P') {
    const headingDefaultSize =
      el.tagName === 'H1'
        ? 28
        : el.tagName === 'H2'
        ? 26
        : el.tagName === 'H3' || el.tagName === 'H4'
        ? 24
        : style.sizeHalfPt;

    const effectiveStyle: InlineStyleState = {
      ...style,
      bold: /^H[1-6]$/.test(el.tagName) ? true : style.bold,
      sizeHalfPt: headingDefaultSize ?? style.sizeHalfPt,
    };

    const runs: TextRun[] = [];
    collectTextRuns(el, effectiveStyle, runs);
    const cleaned = trimTrailingSpaceRuns(runs);
    if (cleaned.length === 0) return [];

    const margins = extractVerticalSpacing(cls);
    const isHeading = /^H[1-6]$/.test(el.tagName);
    const indentMatch = cls.match(/\bindent-(\d+)\b/);
    const firstLineTwip = indentMatch
      ? convertMillimetersToTwip(Math.min(18, parseInt(indentMatch[1], 10) * 1.25))
      : undefined;

    return [
      new Paragraph({
        alignment: align,
        indent: firstLineTwip ? { firstLine: firstLineTwip } : undefined,
        spacing: {
          before: margins.before ?? (isHeading ? 120 : 0),
          after: margins.after ?? (isHeading ? 100 : 120),
          line: 276,
        },
        children: cleaned,
      }),
    ];
  }

  // Right-aligned flex wrapper (e.g. `flex justify-end` for single signature block)
  if (
    isHorizontalFlex(el) &&
    /\bjustify-end\b/.test(cls) &&
    Array.from(el.children).filter((c) => !shouldSkipElement(c)).length === 1
  ) {
    const sigBox = Array.from(el.children).find((c) => !shouldSkipElement(c))!;
    const leftSpacer = document.createElement('div');
    return [makeFlexGridTable([[leftSpacer, sigBox]], style, align)];
  }

  // Horizontal flex row with >= 2 children (e.g., dual signatures, split header)
  if (isHorizontalFlex(el)) {
    const children = Array.from(el.children).filter((c) => !shouldSkipElement(c));
    if (children.length >= 2) {
      return [makeFlexGridTable([children], style, align)];
    }
  }

  // Multi-column grid container (e.g. grid-cols-2 for signatures)
  if (isGridContainer(el)) {
    const children = Array.from(el.children).filter((c) => !shouldSkipElement(c));
    const colCount = parseGridColumnCount(el);
    if (children.length >= 2 && colCount >= 2) {
      const rows: Element[][] = [];
      for (let idx = 0; idx < children.length; idx += colCount) {
        rows.push(children.slice(idx, idx + colCount));
      }
      return [makeFlexGridTable(rows, style, align)];
    }
  }

  // Block container with bottom border (e.g., Kop Surat divider)
  const hasBottomBorder = /\bborder-b(-\[[^\]]+\]|-\d+)?\b/.test(cls);

  if (hasBlockDescendants(el)) {
    const innerBlocks = convertContainerChildren(el, style, align);
    if (hasBottomBorder) {
      innerBlocks.push(
        new Paragraph({
          border: {
            bottom: { style: BorderStyle.DOUBLE, size: 12, color: '000000' },
          },
          spacing: { before: 40, after: 140 },
          children: [],
        })
      );
    }
    return innerBlocks;
  }

  // Leaf div/span acting as paragraph (or meterai placeholder box)
  const runs: TextRun[] = [];
  collectTextRuns(el, style, runs);
  const cleaned = trimTrailingSpaceRuns(runs);
  if (cleaned.length === 0) return [];

  const isBoxed =
    /\bborder\b/.test(cls) &&
    !hasBottomBorder &&
    !/\bborder-l-/.test(cls);

  const margins = extractVerticalSpacing(cls);

  const isCompactStampBox = isBoxed && /\bw-(14|16|20|24)\b/.test(cls);

  return [
    new Paragraph({
      alignment: align,
      indent: isCompactStampBox
        ? {
            left: convertMillimetersToTwip(18),
            right: convertMillimetersToTwip(18),
          }
        : undefined,
      spacing: {
        before: spacerTwips > 0 ? spacerTwips : (margins.before ?? 0),
        after: margins.after ?? 100,
        line: 276,
      },
      shading: /\bbg-slate-(50|100|200)\b/.test(cls)
        ? { type: ShadingType.CLEAR, fill: 'F8FAFC', color: 'auto' }
        : undefined,
      border: hasBottomBorder
        ? { bottom: { style: BorderStyle.SINGLE, size: 10, color: '000000' } }
        : isBoxed
        ? {
            top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
            bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
            left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
            right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
          }
        : undefined,
      children: cleaned,
    }),
  ];
}

export async function exportPrintRootToDocx(
  filenameBase: string
): Promise<void> {
  const root = document.getElementById('print-only-root');
  if (!root) {
    throw new Error('Kontainer dokumen tidak ditemukan.');
  }

  // Unwrap outer scaling/paper wrapper to get to the real content
  let contentRoot: Element = root;
  let paperClasses = '';
  while (
    contentRoot.children.length === 1 &&
    contentRoot.children[0].tagName === 'DIV' &&
    !hasClass(contentRoot.children[0], /\bborder-b/)
  ) {
    const onlyChild = contentRoot.children[0];
    paperClasses += ' ' + getClassList(onlyChild);
    if (isHorizontalFlex(onlyChild) || isGridContainer(onlyChild)) break;
    contentRoot = onlyChild;
  }

  // Detect default document font & size from outer Kertas classes
  const usesSans = /\bfont-sans\b/.test(paperClasses) && !/\bfont-serif\b/.test(paperClasses);
  const defaultFont = usesSans ? 'Arial' : 'Times New Roman';
  const paperHalfPt = extractTailwindSizeHalfPt(paperClasses) ?? (usesSans ? 20 : 21);

  const baseStyle: InlineStyleState = {
    font: defaultFont,
    sizeHalfPt: paperHalfPt,
  };

  const childrenBlocks = convertContainerChildren(contentRoot, baseStyle);

  if (childrenBlocks.length === 0) {
    throw new Error('Isi dokumen kosong.');
  }

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: defaultFont,
            size: paperHalfPt,
          },
          paragraph: {
            spacing: { line: 276 },
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(210), // A4 width
              height: convertMillimetersToTwip(297), // A4 height
            },
            margin: {
              top: convertMillimetersToTwip(20),
              right: convertMillimetersToTwip(20),
              bottom: convertMillimetersToTwip(20),
              left: convertMillimetersToTwip(20),
            },
          },
        },
        children: childrenBlocks,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const safeName =
    filenameBase
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '') || 'Dokumen_LayananDokumen';

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
