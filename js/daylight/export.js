// ייצוא לתיק: דף PNG אחד (כותרת, תמונות, פרמטרים, הנחות) וקובצי CSV.
(function (root) {
  'use strict';
  const DL = root.DL;
  const W = 2600, PAD = 60, GAP = 40;
  const FONT = 'SouthWest, system-ui, sans-serif';

  function wrap(ctx, text, width) {
    const lines = [];
    let line = '';
    for (const word of String(text).split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (line && ctx.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
    return lines;
  }

  // items: { canvas, width } laid out right to left, wrapping; blocks: { head, text }
  function page({ title, subtitle, items, blocks }) {
    let x = W - PAD, y = 210, rowH = 0;
    const placed = items.map(({ canvas, width }) => {
      const h = Math.round(width * canvas.height / canvas.width);
      if (x - width < PAD - 1) { x = W - PAD; y += rowH + GAP; rowH = 0; }
      const at = { canvas, x: x - width, y, w: width, h };
      x -= width + GAP; rowH = Math.max(rowH, h);
      return at;
    });
    const out = document.createElement('canvas'), ctx = out.getContext('2d');
    ctx.font = `30px ${FONT}`;
    const text = blocks.map(b => ({ head: b.head, lines: wrap(ctx, b.text, W - 2 * PAD) }));
    const top = y + rowH + GAP + 20;
    out.width = W;
    out.height = top + text.reduce((t, b) => t + 56 + b.lines.length * 42, 0) + PAD;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, out.height);
    ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.fillStyle = DL.colors.ink;
    ctx.font = `bold 66px ${FONT}`; ctx.fillText(title, W - PAD, 100);
    ctx.font = `36px ${FONT}`; ctx.fillText(subtitle, W - PAD, 162);
    for (const p of placed) ctx.drawImage(p.canvas, p.x, p.y, p.w, p.h);
    let at = top;
    ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.fillStyle = DL.colors.ink;
    for (const b of text) {
      ctx.font = `bold 32px ${FONT}`; ctx.fillText(b.head, W - PAD, at + 28);
      ctx.font = `30px ${FONT}`;
      b.lines.forEach((l, i) => ctx.fillText(l, W - PAD, at + 70 + i * 42));
      at += 56 + b.lines.length * 42;
    }
    return out;
  }

  function save(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  const png = (canvas, name) => canvas.toBlob(b => save(b, name), 'image/png');

  // with a byte order mark, so that Excel reads the Hebrew
  function csv(rows, name) {
    const cell = v => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
    save(new Blob(['\uFEFF' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), name);
  }

  DL.export = { page, png, csv };
})(window);
