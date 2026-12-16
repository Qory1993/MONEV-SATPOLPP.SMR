/**
 * Komponen UI Reusable (Toast, Modal, Badge, Formatting)
 */
window.UI = (() => {
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const colors = {
      success: 'bg-emerald-600 text-white border-emerald-700',
      error: 'bg-rose-600 text-white border-rose-700',
      warning: 'bg-amber-500 text-white border-amber-600',
      info: 'bg-[#2b4fa8] text-white border-[#1e3b84]'
    };
    const el = document.createElement('div');
    el.className = `pointer-events-auto px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold flex items-center justify-between gap-3 animate-pop ${colors[type] || colors.info}`;
    el.innerHTML = `<span>${esc(message)}</span><button type="button" onclick="this.parentElement.remove()" class="opacity-80 hover:opacity-100">✕</button>`;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3800);
  }

  function openModal({ title, body, footer = '', maxWidth = 'max-w-2xl' }) {
    const root = document.getElementById('modal-root');
    const box = document.getElementById('modal-box');
    box.className = `bg-white rounded-2xl shadow-2xl border border-slate-200 w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden animate-pop`;
    document.getElementById('modal-title').textContent = title || '';
    document.getElementById('modal-body').innerHTML = body || '';
    document.getElementById('modal-footer').innerHTML = footer || '';
    document.getElementById('modal-footer').classList.toggle('hidden', !footer);
    root.classList.remove('hidden');
    root.classList.add('flex');
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    root.classList.add('hidden');
    root.classList.remove('flex');
  }

  function statusBadge(status) {
    const map = {
      'Terverifikasi': 'bg-emerald-50 text-emerald-700 border-emerald-200',
      'Menunggu Verifikasi': 'bg-blue-50 text-blue-700 border-blue-200',
      'Dikirim': 'bg-indigo-50 text-indigo-700 border-indigo-200',
      'Dikembalikan untuk Perbaikan': 'bg-rose-50 text-rose-700 border-rose-200',
      'Draft': 'bg-amber-50 text-amber-700 border-amber-200',
      'Belum Dilaporkan': 'bg-slate-100 text-slate-500 border-slate-200'
    };
    const cls = map[status] || map['Belum Dilaporkan'];
    return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${cls}">${esc(status || 'Belum Dilaporkan')}</span>`;
  }

  function jenisBadge(jenis) {
    const map = {
      IKU_TUJUAN: { label: 'IKU Tujuan', cls: 'bg-blue-50 text-[#2b4fa8] border-blue-200' },
      IKU_SASARAN: { label: 'IKU Sasaran', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
      IKU: { label: 'IKU', cls: 'bg-blue-50 text-[#2b4fa8] border-blue-200' },
      IKD: { label: 'IKU Sasaran', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
      IKK: { label: 'IKK', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
      PROGRAM: { label: 'PROGRAM', cls: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
      KEGIATAN: { label: 'KEGIATAN', cls: 'bg-teal-50 text-teal-700 border-teal-200' },
      SUBKEGIATAN: { label: 'SUBKEGIATAN', cls: 'bg-slate-100 text-slate-700 border-slate-200' }
    };
    const item = map[jenis] || { label: jenis || '-', cls: map.SUBKEGIATAN.cls };
    return `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-bold border ${item.cls}">${esc(item.label)}</span>`;
  }

  function formatDate(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatDateTime(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function formatBytes(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  }

  function initials(name) {
    return String(name || 'SP')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(s => s[0].toUpperCase())
      .join('');
  }

  return {
    esc,
    toast,
    openModal,
    closeModal,
    statusBadge,
    jenisBadge,
    formatDate,
    formatDateTime,
    formatBytes,
    initials
  };
})();
