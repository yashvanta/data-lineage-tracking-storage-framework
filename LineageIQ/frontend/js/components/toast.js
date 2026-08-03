// frontend/js/components/toast.js
const Toast = {
  show(msg, type='success') {
    const C = { success:'var(--success)', error:'var(--danger)', warn:'var(--warn)', info:'var(--accent)' };
    const t = document.createElement('div');
    t.style.cssText = `position:fixed;bottom:24px;right:24px;padding:12px 18px;border-radius:8px;font-size:13px;font-weight:500;z-index:9999;background:${C[type]||C.info};color:var(--bg);box-shadow:0 8px 24px rgba(0,0,0,.4);max-width:300px;`;
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 3500);
  },
  success: m => Toast.show(m,'success'),
  error:   m => Toast.show(m,'error'),
  warn:    m => Toast.show(m,'warn'),
  info:    m => Toast.show(m,'info'),
};