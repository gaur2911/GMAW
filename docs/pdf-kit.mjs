/**
 * A small page-layout toolkit on top of pdf-lib (already a dependency of the app), used to build the
 * architecture document: headings, wrapped text with **bold**, bullets, tables that break across pages,
 * call-out boxes and vector diagrams. No other library is needed.
 */
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export const A4 = [595.28, 841.89];
export const M = { l: 54, r: 54, t: 62, b: 58 };
export const W = A4[0] - M.l - M.r;

export const C = {
  ink: rgb(0.11, 0.1, 0.09),
  muted: rgb(0.36, 0.34, 0.32),
  brand: rgb(0.76, 0.25, 0.05),
  brandSoft: rgb(1, 0.93, 0.85),
  line: rgb(0.8, 0.78, 0.75),
  zebra: rgb(0.972, 0.965, 0.95),
  white: rgb(1, 1, 1),
  blue: rgb(0.11, 0.3, 0.85),
  blueSoft: rgb(0.88, 0.93, 1),
  green: rgb(0.08, 0.5, 0.24),
  greenSoft: rgb(0.87, 0.97, 0.9),
  amber: rgb(0.63, 0.38, 0.03),
  amberSoft: rgb(1, 0.95, 0.8),
  red: rgb(0.72, 0.11, 0.11),
  redSoft: rgb(1, 0.9, 0.9),
  purple: rgb(0.5, 0.13, 0.78),
  purpleSoft: rgb(0.95, 0.9, 1),
  slateSoft: rgb(0.93, 0.93, 0.94),
};

/** Standard PDF fonts only know Western characters; swap anything else for a safe look-alike. */
export function clean(s) {
  return String(s)
    .replace(/→/g, "->")
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/≈/g, "~")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF–—•…]/g, "?");
}

export class Doc {
  constructor(pdf, fonts, tocPages = {}) {
    this.pdf = pdf;
    this.f = fonts;
    this.page = null;
    this.y = 0;
    this.heads = []; // [{level, text, page}]
    this.tocPages = tocPages;
    this.coverPages = 0;
  }
  get pageNo() {
    return this.pdf.getPageCount();
  }
  newPage() {
    this.page = this.pdf.addPage(A4);
    this.y = A4[1] - M.t;
    return this.page;
  }
  need(h) {
    if (!this.page || this.y - h < M.b) this.newPage();
  }
  gap(n = 6) {
    this.y -= n;
  }
  font(bold, code = false) {
    return code ? this.f.mono : bold ? this.f.bold : this.f.reg;
  }
  /** Width of a word; code words use a slightly smaller size so Courier sits level with Helvetica. */
  ww(w, size) {
    return this.font(w.bold, w.code).widthOfTextAtSize(w.t, w.code ? size * 0.9 : size);
  }

  /** Breaks text into lines of {words, width}. **double stars** toggle bold, `backticks` toggle code. */
  wrap(text, size, width, baseBold = false) {
    const lines = [];
    const space = this.f.reg.widthOfTextAtSize(" ", size);
    for (const para of clean(text).split("\n")) {
      const words = [];
      let bold = baseBold;
      let code = false;
      let buf = "";
      let lastEndedSpace = true;
      const flush = () => {
        if (!buf) return;
        const startsSpace = /^\s/.test(buf);
        const parts = buf.split(/\s+/).filter(Boolean);
        parts.forEach((t, i) => {
          const glue = i === 0 ? !startsSpace && !lastEndedSpace && words.length > 0 : false;
          words.push({ t, bold, code, glue });
        });
        lastEndedSpace = /\s$/.test(buf); // a buffer of only spaces still counts as a gap
        buf = "";
      };
      for (let i = 0; i < para.length; ) {
        if (para.startsWith("**", i)) {
          flush();
          if (!baseBold) bold = !bold;
          i += 2;
        } else if (para[i] === "`") {
          flush();
          code = !code;
          i += 1;
        } else buf += para[i++];
      }
      flush();
      let cur = { words: [], width: 0 };
      for (const w of words) {
        const wd = this.ww(w, size);
        const add = cur.words.length && !w.glue ? space : 0;
        if (cur.words.length && !w.glue && cur.width + add + wd > width) {
          lines.push(cur);
          cur = { words: [], width: 0 };
        }
        cur.width += (cur.words.length && !w.glue ? space : 0) + wd;
        cur.words.push(w);
      }
      lines.push(cur);
    }
    return lines;
  }

  drawWords(line, x, y, size, color, page = this.page, align = "left", boxWidth = 0) {
    const space = this.f.reg.widthOfTextAtSize(" ", size);
    let cx = x;
    if (align === "center") cx = x + (boxWidth - line.width) / 2;
    line.words.forEach((w, i) => {
      if (i > 0 && !w.glue) cx += space;
      const sz = w.code ? size * 0.9 : size;
      page.drawText(w.t, { x: cx, y, size: sz, font: this.font(w.bold, w.code), color: w.code && color === C.ink ? rgb(0.45, 0.17, 0.05) : color });
      cx += this.ww(w, size);
    });
  }

  para(text, { size = 9.5, color = C.ink, indent = 0, width = W, lh = 1.4, after = 5, bold = false } = {}) {
    const lines = this.wrap(text, size, width - indent, bold);
    for (const line of lines) {
      this.need(size * lh);
      this.y -= size;
      this.drawWords(line, M.l + indent, this.y, size, color);
      this.y -= size * (lh - 1);
    }
    this.y -= after;
  }

  h1(text) {
    if (!this.page || this.y < A4[1] * 0.33) this.newPage();
    else this.y -= 18;
    this.need(60);
    this.heads.push({ level: 1, text, page: this.pageNo });
    this.page.drawRectangle({ x: M.l, y: this.y - 4, width: 5, height: 24, color: C.brand });
    this.page.drawText(clean(text), { x: M.l + 14, y: this.y, size: 19, font: this.f.bold, color: C.ink });
    this.y -= 34;
  }
  h2(text) {
    this.need(40);
    this.heads.push({ level: 2, text, page: this.pageNo });
    this.y -= 6;
    this.y -= 13;
    this.page.drawText(clean(text), { x: M.l, y: this.y, size: 13, font: this.f.bold, color: C.brand });
    this.y -= 7;
  }
  h3(text) {
    this.need(30);
    this.y -= 3;
    this.y -= 10.5;
    this.page.drawText(clean(text), { x: M.l, y: this.y, size: 10.5, font: this.f.bold, color: C.ink });
    this.y -= 5;
  }

  bullets(items, { size = 9.5, indent = 12, after = 5 } = {}) {
    for (const it of items) {
      const lines = this.wrap(it, size, W - indent - 4);
      this.need(size * 1.4);
      const first = this.y - size;
      this.page.drawText("•", { x: M.l + 2, y: first, size, font: this.f.bold, color: C.brand });
      for (const line of lines) {
        this.need(size * 1.4);
        this.y -= size;
        this.drawWords(line, M.l + indent, this.y, size, C.ink);
        this.y -= size * 0.4;
      }
      this.y -= 1.5;
    }
    this.y -= after - 1.5;
  }

  callout(text, tone = "brand", { size = 9.2 } = {}) {
    const tones = {
      brand: [C.brandSoft, C.brand],
      blue: [C.blueSoft, C.blue],
      green: [C.greenSoft, C.green],
      amber: [C.amberSoft, C.amber],
      red: [C.redSoft, C.red],
    };
    const [bg, bar] = tones[tone];
    const lines = this.wrap(text, size, W - 28);
    const h = lines.length * size * 1.4 + 14;
    this.need(h + 6);
    this.page.drawRectangle({ x: M.l, y: this.y - h, width: W, height: h, color: bg });
    this.page.drawRectangle({ x: M.l, y: this.y - h, width: 4, height: h, color: bar });
    let y = this.y - 8;
    for (const line of lines) {
      y -= size;
      this.drawWords(line, M.l + 14, y, size, C.ink);
      y -= size * 0.4;
    }
    this.y -= h + 8;
  }

  /** cols are fractions of the page width. rows are arrays of strings (bold with **). */
  table({ cols, head, rows, size = 8.4, headSize = 8.4 }) {
    const widths = cols.map((c) => c * W);
    const pad = 4.5;
    const lh = size * 1.32;
    const drawHead = () => {
      const lines = head.map((h, i) => this.wrap(h, headSize, widths[i] - pad * 2, true));
      const h = Math.max(...lines.map((l) => l.length)) * headSize * 1.3 + pad * 2;
      this.need(h + 30);
      this.page.drawRectangle({ x: M.l, y: this.y - h, width: W, height: h, color: C.brand });
      let x = M.l;
      lines.forEach((ls, i) => {
        let y = this.y - pad;
        for (const l of ls) {
          y -= headSize;
          this.drawWords(l, x + pad, y, headSize, C.white);
          y -= headSize * 0.3;
        }
        x += widths[i];
      });
      this.y -= h;
    };
    drawHead();
    rows.forEach((row, ri) => {
      const lines = row.map((c, i) => this.wrap(c, size, widths[i] - pad * 2));
      const h = Math.max(...lines.map((l) => l.length)) * lh + pad * 2;
      if (this.y - h < M.b) {
        this.newPage();
        drawHead();
      }
      if (ri % 2 === 0) this.page.drawRectangle({ x: M.l, y: this.y - h, width: W, height: h, color: C.zebra });
      let x = M.l;
      lines.forEach((ls, i) => {
        let y = this.y - pad;
        for (const l of ls) {
          y -= size;
          this.drawWords(l, x + pad, y, size, C.ink);
          y -= lh - size;
        }
        x += widths[i];
      });
      this.page.drawLine({ start: { x: M.l, y: this.y - h }, end: { x: M.l + W, y: this.y - h }, thickness: 0.4, color: C.line });
      this.y -= h;
    });
    this.y -= 9;
  }

  /** A vector diagram in a box `height` points tall. Coordinates inside are in points, origin top-left. */
  diagram(height, caption, draw) {
    this.need(height + 30);
    const top = this.y;
    const page = this.page;
    const doc = this;
    const sp = (path) => ({ x: M.l, y: top });
    const g = {
      W,
      H: height,
      rrect(x, y, w, h, { fill = C.white, stroke = C.line, r = 5, lw = 0.9, dash } = {}) {
        const p = `M ${x + r} ${y} H ${x + w - r} Q ${x + w} ${y} ${x + w} ${y + r} V ${y + h - r} Q ${x + w} ${y + h} ${x + w - r} ${y + h} H ${x + r} Q ${x} ${y + h} ${x} ${y + h - r} V ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;
        page.drawSvgPath(p, { ...sp(), color: fill, borderColor: stroke, borderWidth: lw, ...(dash ? { borderDashArray: dash } : {}) });
      },
      text(x, y, str, { size = 8, bold = false, color = C.ink, align = "left", width = 0, lh = 1.25 } = {}) {
        const lines = doc.wrap(str, size, width || 400, bold);
        lines.forEach((l, i) => {
          const bx = M.l + x;
          const by = top - y - size - i * size * lh;
          doc.drawWords(l, bx, by, size, color, page, align, width);
        });
        return lines.length * size * lh;
      },
      node(x, y, w, h, title, sub = "", { fill = C.white, stroke = C.line, tc = C.ink, size = 8.2, subSize = 6.9, lw = 0.9 } = {}) {
        g.rrect(x, y, w, h, { fill, stroke, lw });
        const tl = doc.wrap(title, size, w - 8, true);
        const sl = sub ? doc.wrap(sub, subSize, w - 8) : [];
        const total = tl.length * size * 1.2 + (sl.length ? 2 + sl.length * subSize * 1.22 : 0);
        if (total > h - 3) console.warn(`[layout] node "${title}" needs ${total.toFixed(1)}pt but has ${h}pt`);
        for (const l of [...tl, ...sl]) if (l.width > w - 6) console.warn(`[layout] node "${title}" has a line wider than the box`);
        let cy = y + (h - total) / 2;
        for (const l of tl) {
          doc.drawWords(l, M.l + x + 4, top - cy - size, size, tc, page, "center", w - 8);
          cy += size * 1.2;
        }
        cy += 2;
        for (const l of sl) {
          doc.drawWords(l, M.l + x + 4, top - cy - subSize, subSize, C.muted, page, "center", w - 8);
          cy += subSize * 1.22;
        }
      },
      group(x, y, w, h, title, { fill = C.slateSoft, stroke = C.line, tc = C.muted } = {}) {
        g.rrect(x, y, w, h, { fill, stroke, r: 7, lw: 0.8 });
        g.text(x + 7, y + 5, title, { size: 7.6, bold: true, color: tc, width: w - 14 });
      },
      arrow(x1, y1, x2, y2, { color = C.muted, dash, lw = 1.1, head = 4.6 } = {}) {
        page.drawSvgPath(`M ${x1} ${y1} L ${x2} ${y2}`, { ...sp(), borderColor: color, borderWidth: lw, ...(dash ? { borderDashArray: dash } : {}) });
        const a = Math.atan2(y2 - y1, x2 - x1);
        const p1 = [x2 - head * Math.cos(a - 0.45), y2 - head * Math.sin(a - 0.45)];
        const p2 = [x2 - head * Math.cos(a + 0.45), y2 - head * Math.sin(a + 0.45)];
        page.drawSvgPath(`M ${x2} ${y2} L ${p1[0]} ${p1[1]} L ${p2[0]} ${p2[1]} Z`, { ...sp(), color, borderColor: color, borderWidth: 0.3 });
      },
      line(x1, y1, x2, y2, { color = C.line, dash, lw = 0.8 } = {}) {
        page.drawSvgPath(`M ${x1} ${y1} L ${x2} ${y2}`, { ...sp(), borderColor: color, borderWidth: lw, ...(dash ? { borderDashArray: dash } : {}) });
      },
    };
    draw(g);
    this.y -= height + 4;
    if (caption) {
      this.para(caption, { size: 8, color: C.muted, after: 8, bold: false });
    } else this.y -= 6;
  }
}

export async function newDoc(tocPages) {
  const pdf = await PDFDocument.create();
  const fonts = {
    reg: await pdf.embedFont(StandardFonts.Helvetica),
    bold: await pdf.embedFont(StandardFonts.HelveticaBold),
    mono: await pdf.embedFont(StandardFonts.Courier),
  };
  return new Doc(pdf, fonts, tocPages);
}
