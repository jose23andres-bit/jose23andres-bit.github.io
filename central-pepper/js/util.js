/* Utilidades generales. Script clásico (funciona también abriendo index.html desde disco). */
(function () {
  const P = (window.P = window.P || {});

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const pad = (n) => String(n).padStart(2, '0');
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => isoDate(new Date());
  const nowLocalInput = () => {
    const d = new Date();
    return `${isoDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const parseISO = (s) => {
    if (!s) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3]);
  };
  const fmtDate = (s) => {
    const d = parseISO(s);
    return d ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` : '';
  };
  const fmtDateTime = (s) => {
    if (!s) return '';
    const d = new Date(s);
    if (isNaN(d)) return String(s);
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const daysUntil = (s) => {
    const d = parseISO(s);
    if (!d) return null;
    const t = parseISO(today());
    return Math.round((d - t) / 86400000);
  };
  const addDays = (iso, n) => {
    const d = parseISO(iso) || new Date();
    d.setDate(d.getDate() + n);
    return isoDate(d);
  };
  const eur = (n) =>
    n === null || n === undefined || n === '' || isNaN(n)
      ? '—'
      : new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 }).format(+n);
  const eurShort = (n) => {
    n = +n || 0;
    if (n >= 1e6) return (n / 1e6).toFixed(2).replace('.', ',') + ' M€';
    if (n >= 1e3) return Math.round(n / 1e3) + ' k€';
    return Math.round(n) + ' €';
  };
  const uid = (p = 'id') => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  const norm = (s) =>
    String(s ?? '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  /* Números en formato español: "106.500 €", "97.520,50" -> número */
  const parseNum = (v) => {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    const tok = /-?\d[\d.,]*/.exec(String(v));
    let s = tok ? tok[0].replace(/[.,]+$/, '') : '';
    if (!s) return null;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = parseFloat(s);
    return isFinite(n) ? n : null;
  };

  /* Fechas: ISO, dd/mm/yyyy, Date */
  const parseDateLoose = (v) => {
    if (v === null || v === undefined || v === '') return '';
    if (v instanceof Date) {
      if (isNaN(v)) return '';
      const d = new Date(v.getTime() + 12 * 3600 * 1000); // evita desfases de zona horaria de Excel
      return isoDate(d);
    }
    const s = String(v).trim();
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
    if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
    m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})$/.exec(s);
    if (m) {
      const y = m[3].length === 2 ? 2000 + +m[3] : +m[3];
      return `${y}-${pad(+m[2])}-${pad(+m[1])}`;
    }
    return '';
  };

  /* CSV */
  function parseCSV(text) {
    text = text.replace(/^\uFEFF/, '');
    const first = text.split(/\r?\n/, 1)[0] || '';
    const delim = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : first.includes('\t') ? '\t' : ',';
    const rows = [];
    let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') {
          if (text[i + 1] === '"') { cur += '"'; i++; } else q = false;
        } else cur += c;
      } else if (c === '"') q = true;
      else if (c === delim) { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cur); cur = '';
        if (row.some((x) => x !== '')) rows.push(row);
        row = [];
      } else cur += c;
    }
    row.push(cur);
    if (row.some((x) => x !== '')) rows.push(row);
    if (!rows.length) return [];
    const head = rows[0].map((h) => h.trim());
    return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
  }
  function toCSV(columns, rows) {
    const q = (v) => {
      v = v === null || v === undefined ? '' : String(v);
      // Evita inyección de fórmulas al abrir en Excel
      if (/^[=+\-@]/.test(v) && isNaN(v)) v = "'" + v;
      return /[";\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
    };
    return '\uFEFF' + [columns.map((c) => q(c.label)).join(';')].concat(rows.map((r) => columns.map((c) => q(c.get(r))).join(';'))).join('\r\n');
  }

  function download(filename, content, mime = 'text/plain') {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime + ';charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const safeUrl = (u) => {
    u = String(u || '').trim();
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(u)) return 'https://' + u;
    return '';
  };
  const telHref = (p) => 'tel:' + String(p || '').replace(/[^\d+]/g, '');
  const debounce = (fn, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  Object.assign(P, { esc, pad, isoDate, today, nowLocalInput, parseISO, fmtDate, fmtDateTime, daysUntil, addDays, eur, eurShort, uid, norm, parseNum, parseDateLoose, parseCSV, toCSV, download, safeUrl, telHref, debounce });
})();
