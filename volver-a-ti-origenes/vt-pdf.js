/* VOLVER A TI · ORÍGENES — generador de PDF mínimo, sin dependencias.
   Página A4, Helvetica y Helvetica-Bold (WinAnsi, con tildes, ñ, «», ¿¡ y €), texto con ajuste de línea,
   saltos de página automáticos, líneas, recuadros e imagen JPEG (el logotipo).
   Lo usan la web (copia firmada del pedido) y el CRM. */
(function () {
  'use strict';
  const W = 595.28, H = 841.89;
  // Anchos de Helvetica y Helvetica-Bold (AFM, en milésimas) para los códigos 32–126.
  const R = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const B = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
  // Caracteres fuera de ASCII: código WinAnsi y letra base para el ancho.
  const SPECIAL = { '€': [128, 556], '…': [133, 1000], '•': [149, 350], '–': [150, 556], '—': [151, 1000], '‘': [145, 222], '’': [146, 222], '“': [147, 333], '”': [148, 333], '·': [183, 278], '«': [171, 556], '»': [187, 556], '¿': [191, 611], '¡': [161, 333], 'º': [186, 365], 'ª': [170, 370], '°': [176, 400], '×': [215, 584] };
  const BASE = { 'á': 'a', 'à': 'a', 'ä': 'a', 'â': 'a', 'é': 'e', 'è': 'e', 'ë': 'e', 'ê': 'e', 'í': 'i', 'ì': 'i', 'ï': 'i', 'î': 'i', 'ó': 'o', 'ò': 'o', 'ö': 'o', 'ô': 'o', 'ú': 'u', 'ù': 'u', 'ü': 'u', 'û': 'u', 'ñ': 'n', 'ç': 'c',
    'Á': 'A', 'À': 'A', 'Ä': 'A', 'É': 'E', 'È': 'E', 'Í': 'I', 'Ó': 'O', 'Ö': 'O', 'Ú': 'U', 'Ü': 'U', 'Ñ': 'N', 'Ç': 'C' };
  const SUBST = { '↔': '-', '→': '->', '←': '<-', '\u00a0': ' ', '\u2009': ' ', '\u202f': ' ', '\t': ' ' };

  function norm(s) { return String(s == null ? '' : s).replace(/[↔→←\u00a0\u2009\u202f\t]/g, c => SUBST[c]).replace(/\r/g, ''); }
  function code(ch) {
    if (SPECIAL[ch]) return SPECIAL[ch][0];
    const c = ch.charCodeAt(0);
    if (c >= 32 && c <= 126) return c;
    if (c >= 160 && c <= 255) return c;
    return 63; // «?» para lo que WinAnsi no tiene
  }
  function width(s, bold, size) {
    const t = bold ? B : R; let w = 0;
    for (const ch of norm(s)) {
      const c = ch.charCodeAt(0);
      if (c >= 32 && c <= 126) w += t[c - 32];
      else if (SPECIAL[ch]) w += SPECIAL[ch][1];
      else if (BASE[ch]) w += t[BASE[ch].charCodeAt(0) - 32];
      else w += 556;
    }
    return w * size / 1000;
  }
  function pdfStr(s) {
    let out = '(';
    for (const ch of norm(s)) {
      const c = code(ch);
      if (c === 40 || c === 41 || c === 92) out += '\\' + String.fromCharCode(c);
      else if (c < 32 || c > 126) out += '\\' + c.toString(8).padStart(3, '0');
      else out += String.fromCharCode(c);
    }
    return out + ')';
  }
  const rgb = c => (c || [0, 0, 0]).map(v => (v / 255).toFixed(3)).join(' ');
  function wrap(text, bold, size, maxW) {
    const lines = [];
    norm(text).split('\n').forEach(par => {
      const words = par.split(/ +/); let cur = '';
      words.forEach(wd => {
        const tryL = cur ? cur + ' ' + wd : wd;
        if (width(tryL, bold, size) <= maxW || !cur) {
          if (!cur && width(wd, bold, size) > maxW) { // palabra más larga que la línea: se corta
            let piece = '';
            for (const ch of wd) { if (width(piece + ch, bold, size) > maxW) { lines.push(piece); piece = ch; } else piece += ch; }
            cur = piece;
          } else cur = tryL;
        } else { lines.push(cur); cur = wd; }
      });
      lines.push(cur);
    });
    return lines;
  }

  function create(meta) {
    meta = meta || {};
    const M = meta.margin || 50, pages = [], images = [];
    let ops = null, y = 0;
    const doc = {
      W, H, M, get y() { return y; }, set y(v) { y = v; },
      width, wrap,
      page() { ops = []; pages.push(ops); y = M + (meta.top || 0); if (meta.onPage) meta.onPage(doc, pages.length); return doc; },
      need(h) { if (y + h > H - M - (meta.bottom || 0)) doc.page(); return doc; },
      text(str, o = {}) {
        const size = o.size || 10, bold = !!o.bold, lh = o.lh || size * 1.38, x = o.x == null ? M : o.x, maxW = o.w || (W - M - x);
        const lines = wrap(str, bold, size, maxW);
        lines.forEach(ln => {
          if (!o.fixed) doc.need(lh);
          let lx = x; if (o.align === 'right') lx = x + maxW - width(ln, bold, size); else if (o.align === 'center') lx = x + (maxW - width(ln, bold, size)) / 2;
          ops.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(o.color)} rg ${lx.toFixed(2)} ${(H - y - size).toFixed(2)} Td ${pdfStr(ln)} Tj ET`);
          y += lh;
        });
        return doc;
      },
      line(x1, y1, x2, y2, o = {}) { ops.push(`${rgb(o.color || [200, 190, 170])} RG ${o.w || 0.6} w ${x1.toFixed(2)} ${(H - y1).toFixed(2)} m ${x2.toFixed(2)} ${(H - y2).toFixed(2)} l S`); return doc; },
      rect(x, ry, w, h, o = {}) {
        const pre = (o.fill ? rgb(o.fill) + ' rg ' : '') + (o.stroke ? rgb(o.stroke) + ' RG ' + (o.w || 0.6) + ' w ' : '');
        ops.push(`${pre}${x.toFixed(2)} ${(H - ry - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re ${o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S'}`); return doc;
      },
      image(jpeg, iw, ih, x, iy, dw, dh) { // jpeg: Uint8Array con un JPEG (RGB)
        if (!jpeg) return doc; let k = images.findIndex(i => i.data === jpeg);
        if (k < 0) { images.push({ data: jpeg, w: iw, h: ih }); k = images.length - 1; }
        ops.push(`q ${dw.toFixed(2)} 0 0 ${dh.toFixed(2)} ${x.toFixed(2)} ${(H - iy - dh).toFixed(2)} cm /Im${k + 1} Do Q`); return doc;
      },
      pageCount: () => pages.length,
      // Pie de cada página (se llama al terminar, cuando ya se sabe el total)
      eachPage(fn) { pages.forEach((p, i) => { ops = p; fn(doc, i + 1, pages.length); }); return doc; },
      bytes() {
        const enc = s => { const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255; return a; };
        const chunks = [], offs = []; let len = 0;
        const put = c => { const b = typeof c === 'string' ? enc(c) : c; chunks.push(b); len += b.length; };
        const obj = (n, body) => { offs[n] = len; put(`${n} 0 obj\n`); (Array.isArray(body) ? body : [body]).forEach(put); put('\nendobj\n'); };
        put('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
        // 1 catálogo, 2 páginas, 3 y 4 fuentes, 5.. imágenes, luego contenido y página por cada página
        const nImg = images.length, firstPage = 5 + nImg;
        const kids = pages.map((_, i) => `${firstPage + i * 2} 0 R`).join(' ');
        obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
        obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`);
        obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
        obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
        images.forEach((im, i) => obj(5 + i, [`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.data.length} >>\nstream\n`, im.data, '\nendstream']));
        const xo = nImg ? `/XObject << ${images.map((_, i) => `/Im${i + 1} ${5 + i} 0 R`).join(' ')} >>` : '';
        pages.forEach((p, i) => {
          const content = p.join('\n'), pn = firstPage + i * 2, cn = pn + 1;
          obj(pn, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> ${xo} >> /Contents ${cn} 0 R >>`);
          obj(cn, [`<< /Length ${enc(content).length} >>\nstream\n`, content, '\nendstream']);
        });
        const total = firstPage + pages.length * 2, xref = len;
        let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
        for (let n = 1; n < total; n++) x += String(offs[n]).padStart(10, '0') + ' 00000 n \n';
        put(x + `trailer\n<< /Size ${total} /Root 1 0 R /Info << /Title ${pdfStr(meta.title || '')} /Author ${pdfStr(meta.author || '')} /Producer (Volver a Ti) >> >>\nstartxref\n${xref}\n%%EOF\n`);
        const out = new Uint8Array(len); let o = 0; chunks.forEach(c => { out.set(c, o); o += c.length; }); return out;
      }
    };
    return doc;
  }

  // Convierte una imagen (por ejemplo el logotipo PNG) en JPEG sobre fondo blanco para incrustarla.
  function jpegFrom(src, size) {
    return new Promise(res => {
      try {
        const img = new Image(); img.decoding = 'async';
        img.onload = () => {
          try {
            const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
            g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.drawImage(img, 0, 0, size, size);
            const b64 = c.toDataURL('image/jpeg', 0.92).split(',')[1], bin = atob(b64), a = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
            res({ data: a, w: size, h: size });
          } catch (e) { res(null); }
        };
        img.onerror = () => res(null); img.src = src;
      } catch (e) { res(null); }
    });
  }

  function download(bytes, name) {
    const blob = new Blob([bytes], { type: 'application/pdf' }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000);
  }

  window.VT_PDF = { create, jpegFrom, download, width, wrap };
})();
