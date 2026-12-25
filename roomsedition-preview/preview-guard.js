/* ROOMSEDITION® — vista previa pública, sin escrituras ni pagos. */
(function () {
  'use strict';
  window.RE_PREVIEW = true;
  const originalFetch = window.fetch.bind(window);
  const READ_ONLY_RPC = /\/rest\/v1\/rpc\/(re_is_admin|re_public_info|re_public_contact|re_public_growth_info)$/;
  window.fetch = function (input, init) {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    const method = String((init && init.method) || (typeof input !== 'string' && input.method) || 'GET').toUpperCase();
    const safe = method === 'GET' || method === 'HEAD' || (method === 'POST' && READ_ONLY_RPC.test(url.pathname));
    if (safe) return originalFetch(input, init);
    return Promise.resolve(new Response(JSON.stringify({ message: 'VISTA_PREVIA_SIN_ESCRITURA' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    }));
  };
  function banner() {
    const el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.textContent = 'VISTA PREVIA · No envía formularios, no modifica datos y no realiza cobros';
    el.style.cssText = 'position:fixed;z-index:9999;left:50%;bottom:10px;transform:translateX(-50%);max-width:calc(100% - 24px);padding:8px 14px;border:1px solid #C9A35A;border-radius:999px;background:rgba(14,12,9,.94);color:#F1DCA6;box-shadow:0 8px 24px rgba(0,0,0,.28);font:600 11px/1.25 Inter,system-ui,sans-serif;letter-spacing:.04em;text-align:center;pointer-events:none';
    document.body.appendChild(el);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', banner); else banner();
})();
