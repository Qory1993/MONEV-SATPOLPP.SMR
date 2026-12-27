/**
 * Application Controller & Router E-MONEV SATPOL PP SMR
 */
window.App = (() => {
  const state = {
    route: 'dashboard',
    tahun: '2026',
    periodeId: 'PER-2026-TW1',
    sidebarCollapsed: false,
    openAccordions: { perencanaan: true }
  };

  function init() {
    const saved = Store.restoreSession();
    const db = Store.getDB();
    state.tahun = String(db.PENGATURAN?.tahun_aktif || '2026');
    state.periodeId = db.PENGATURAN?.periode_aktif || (db.PERIODE.find(p => p.tahun === state.tahun)?.id || '');

    if (saved && saved.user) {
      showApp();
      if (Store.isOnlineMode()) {
        Store.fetchBootstrap().then(() => {
          refreshSelectors();
          renderRoute();
        }).catch(err => UI.toast(err.message, 'warning'));
      }
    } else {
      showLogin();
    }

    // Close dropdowns on outside click
    document.addEventListener('click', (e) => {
      const ud = document.getElementById('user-dropdown');
      const rd = document.getElementById('role-switcher-dropdown');
      if (ud && !e.target.closest('#user-dropdown') && !e.target.closest('#user-avatar-badge')) {
        ud.classList.add('hidden');
      }
      if (rd && !e.target.closest('#role-switcher-dropdown') && !e.target.closest('#sidebar-role-label')) {
        rd.classList.add('hidden');
      }
    });
  }

  function showLogin() {
    document.getElementById('app-shell').classList.add('hidden');
    document.getElementById('login-view').classList.remove('hidden');
    const modeBadge = document.getElementById('login-mode-badge');
    if (modeBadge) {
      modeBadge.textContent = Store.isOnlineMode()
        ? 'Terhubung Backend Google Apps Script'
        : 'Mode Demo Lokal (Siap Uji Tanpa Backend)';
    }

    const demoGrid = document.getElementById('demo-accounts-grid');
    if (demoGrid) {
      if (Store.isOnlineMode()) {
        demoGrid.innerHTML = `<div class="col-span-full text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">Frontend GitHub terhubung ke backend resmi Google Apps Script.</div>`;
      } else {
        const accounts = [
          ['subbag', 'subbag123', 'Subbag Program'],
          ['admin', 'admin123', 'Admin Sistem'],
          ['pj_trantib', 'pj123', 'PJ Trantibum'],
          ['pj_ppud', 'pj123', 'PJ PPUD'],
          ['operator', 'op123', 'Operator'],
          ['pimpinan', 'pimpinan123', 'Pimpinan']
        ];
        demoGrid.innerHTML = accounts.map(([u, p, l]) => `
          <button type="button" onclick="App.quickLogin('${u}', '${p}')"
            class="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-[#2b4fa8] hover:bg-blue-50/60 text-left transition">
            <div class="font-bold text-slate-700 truncate">${UI.esc(l)}</div>
            <div class="text-[10px] text-slate-400 font-mono">${u}</div>
          </button>
        `).join('');
      }
    }
  }

  function quickLogin(u, p) {
    document.getElementById('login-username').value = u;
    document.getElementById('login-password').value = p;
    handleLogin({ preventDefault: () => {} });
  }

  async function handleLogin(e) {
    e.preventDefault();
    const u = document.getElementById('login-username').value.trim();
    const p = document.getElementById('login-password').value;
    const errEl = document.getElementById('login-error');
    const btn = document.getElementById('login-btn');
    errEl.classList.add('hidden');
    btn.disabled = true;
    btn.textContent = 'Memproses...';

    try {
      await Store.login(u, p);
      showApp();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Masuk';
    }
  }

  async function logout() {
    await Store.logout();
    showLogin();
  }

  function showApp() {
    document.getElementById('login-view').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    refreshHeaderMeta();
    refreshSelectors();
    updateSyncBadge();
    renderSidebar();
    navigate(state.route || 'dashboard');
  }

  function refreshHeaderMeta() {
    const db = Store.getDB();
    const user = Store.getCurrentUser();
    const s = db.PENGATURAN || {};
    document.getElementById('header-pemda').textContent = s.nama_pemda || 'Pemerintah Kota Samarinda';
    document.getElementById('header-opd').textContent = s.nama_opd || 'Satuan Polisi Pamong Praja';

    const roleInfo = APP_CONFIG.ROLES[user?.role];
    document.getElementById('sidebar-role-label').textContent = roleInfo?.badge || user?.role || 'USER';
    document.getElementById('user-avatar-badge').textContent = UI.initials(user?.nama);
    document.getElementById('ud-name').textContent = user?.nama || '-';
    document.getElementById('ud-role').textContent = roleInfo?.label || user?.role || '-';
    const unit = db.UNIT_KERJA.find(x => x.id === user?.unit_id);
    document.getElementById('ud-unit').textContent = unit?.nama || 'Satpol PP Kota Samarinda';
  }

  function refreshSelectors() {
    const db = Store.getDB();
    const years = (db.TAHUN_ANGGARAN || []).map(t => t.tahun);
    const periods = (db.PERIODE || []).filter(p => p.tahun === state.tahun);
    if (!periods.some(p => p.id === state.periodeId)) {
      state.periodeId = periods[0]?.id || '';
    }

    const yHtml = years.map(y => `<option value="${y}" ${y === state.tahun ? 'selected' : ''}>${y}</option>`).join('');
    const pHtml = periods.map(p => `<option value="${p.id}" ${p.id === state.periodeId ? 'selected' : ''}>${UI.esc(p.nama)}</option>`).join('');

    ['global-tahun-select', 'mobile-tahun-select'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = yHtml;
    });
    ['global-periode-select', 'mobile-periode-select'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = pHtml;
    });
  }

  function setTahun(tahun) {
    state.tahun = tahun;
    refreshSelectors();
    renderRoute();
  }

  function setPeriode(periodeId) {
    state.periodeId = periodeId;
    refreshSelectors();
    renderRoute();
  }

  function updateSyncBadge() {
    const txt = document.getElementById('sync-status-text');
    const dot = document.getElementById('sync-dot');
    if (Store.isOnlineMode()) {
      txt.textContent = 'Terhubung GAS';
      dot.className = 'w-2 h-2 rounded-full bg-emerald-400 shrink-0';
    } else {
      txt.textContent = 'Mode Lokal (Demo)';
      dot.className = 'w-2 h-2 rounded-full bg-amber-300 shrink-0';
    }
  }

  async function syncData() {
    try {
      await Store.fetchBootstrap();
      refreshHeaderMeta();
      refreshSelectors();
      renderRoute();
      UI.toast(Store.isOnlineMode() ? 'Data berhasil disinkronkan dengan Google Sheets.' : 'Data lokal dimuat ulang.', 'success');
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  function renderSidebar() {
    const user = Store.getCurrentUser();
    const role = user?.role || 'OPERATOR';
    const r = state.route;

    const icon = (d) => `<svg class="w-4 h-4 shrink-0 opacity-90" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="${d}"/></svg>`;
    const chev = (open) => `<svg class="w-3.5 h-3.5 nav-chevron transition-transform ${open ? 'rotate-180' : ''}" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>`;

    const isPerencanaanActive = ['struktur', 'master-indikator', 'target-pj'].includes(r);
    const openPer = state.openAccordions.perencanaan || isPerencanaanActive;

    const showVerif = ['ADMIN', 'SUBBAG_PROGRAM'].includes(role);
    const showInput = ['ADMIN', 'SUBBAG_PROGRAM', 'PJ_INDIKATOR', 'OPERATOR'].includes(role);

    document.getElementById('sidebar-nav').innerHTML = `
      <button type="button" onclick="App.navigate('dashboard')" class="nav-item ${r === 'dashboard' ? 'active' : ''}">
        <span class="flex items-center gap-2.5">${icon('M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z')}<span class="sidebar-label">Dashboard</span></span>
      </button>

      <div class="nav-section-title">KINERJA</div>

      <div>
        <button type="button" onclick="App.toggleAccordion('perencanaan')" class="nav-item ${isPerencanaanActive ? 'active' : ''}">
          <span class="flex items-center gap-2.5">${icon('M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z')}<span class="sidebar-label">Perencanaan</span></span>
          ${chev(openPer)}
        </button>
        <div class="nav-submenu space-y-0.5 mt-0.5 ${openPer ? '' : 'hidden'}">
          <button type="button" onclick="App.navigate('struktur')" class="nav-subitem ${r === 'struktur' ? 'active' : ''}">Struktur Kinerja</button>
          <button type="button" onclick="App.navigate('master-indikator')" class="nav-subitem ${r === 'master-indikator' ? 'active' : ''}">Master Indikator</button>
          <button type="button" onclick="App.navigate('target-pj')" class="nav-subitem ${r === 'target-pj' ? 'active' : ''}">Target &amp; Penetapan PJ</button>
        </div>
      </div>

      ${showInput ? `
        <button type="button" onclick="App.navigate('realisasi')" class="nav-item ${r === 'realisasi' ? 'active' : ''}">
          <span class="flex items-center gap-2.5">${icon('M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z')}<span class="sidebar-label">Pengukuran</span></span>
        </button>
      ` : ''}

      ${showVerif ? `
        <button type="button" onclick="App.navigate('verifikasi')" class="nav-item ${r === 'verifikasi' ? 'active' : ''}">
          <span class="flex items-center gap-2.5">${icon('M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z')}<span class="sidebar-label">Verifikasi Data</span></span>
        </button>
      ` : ''}

      <button type="button" onclick="App.navigate('pelaporan')" class="nav-item ${r === 'pelaporan' ? 'active' : ''}">
        <span class="flex items-center gap-2.5">${icon('M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z')}<span class="sidebar-label">Pelaporan</span></span>
      </button>

      <button type="button" onclick="App.navigate('evaluasi')" class="nav-item ${r === 'evaluasi' ? 'active' : ''}">
        <span class="flex items-center gap-2.5">${icon('M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z')}<span class="sidebar-label">Evaluasi &amp; TL</span></span>
      </button>

      <div class="nav-section-title">LAINNYA</div>

      <button type="button" onclick="App.navigate('pejabat')" class="nav-item ${r === 'pejabat' ? 'active' : ''}">
        <span class="flex items-center gap-2.5">${icon('M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0')}<span class="sidebar-label">Pejabat / Pegawai</span></span>
      </button>

      <button type="button" onclick="App.navigate('unit-kerja')" class="nav-item ${r === 'unit-kerja' ? 'active' : ''}">
        <span class="flex items-center gap-2.5">${icon('M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4')}<span class="sidebar-label">Unit Kerja</span></span>
      </button>

      <button type="button" onclick="App.navigate('master-periode')" class="nav-item ${r === 'master-periode' ? 'active' : ''}">
        <span class="flex items-center gap-2.5">${icon('M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z')}<span class="sidebar-label">Master Periode</span></span>
      </button>

      <button type="button" onclick="App.navigate('akun')" class="nav-item ${r === 'akun' ? 'active' : ''}">
        <span class="flex items-center gap-2.5">${icon('M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z')}<span class="sidebar-label">Manajemen Akun</span></span>
      </button>

      <button type="button" onclick="App.navigate('pengaturan')" class="nav-item ${r === 'pengaturan' ? 'active' : ''}">
        <span class="flex items-center gap-2.5">${icon('M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z')}<span class="sidebar-label">Pengaturan</span></span>
      </button>

      <button type="button" onclick="App.navigate('profil')" class="nav-item ${r === 'profil' ? 'active' : ''}">
        <span class="flex items-center gap-2.5">${icon('M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0z')}<span class="sidebar-label">Profil</span></span>
      </button>
    `;
  }

  function navigate(route) {
    state.route = route;
    toggleMobileSidebar(false);
    renderSidebar();
    renderRoute();
  }

  function renderRoute() {
    const map = {
      'dashboard': () => ViewsDashboard.render(),
      'struktur': () => ViewsCore.renderStruktur(),
      'master-indikator': () => ViewsCore.renderMasterIndikator(),
      'target-pj': () => ViewsCore.renderTargetPJ(),
      'realisasi': () => ViewsCore.renderRealisasi(),
      'verifikasi': () => ViewsCore.renderVerifikasi(),
      'pelaporan': () => ViewsCore.renderPelaporan(),
      'evaluasi': () => ViewsCore.renderEvaluasi(),
      'pejabat': () => ViewsAdmin.renderPejabat(),
      'unit-kerja': () => ViewsAdmin.renderUnitKerja(),
      'master-periode': () => ViewsAdmin.renderMasterPeriode(),
      'akun': () => ViewsAdmin.renderAkun(),
      'pengaturan': () => ViewsAdmin.renderPengaturan(),
      'profil': () => ViewsAdmin.renderProfil()
    };
    const fn = map[state.route] || map.dashboard;
    fn();
  }

  function toggleAccordion(key) {
    state.openAccordions[key] = !state.openAccordions[key];
    renderSidebar();
  }

  function toggleSidebarCollapse() {
    state.sidebarCollapsed = !state.sidebarCollapsed;
    const sb = document.getElementById('sidebar');
    const ic = document.getElementById('collapse-icon');
    sb.classList.toggle('collapsed', state.sidebarCollapsed);
    if (ic) ic.classList.toggle('rotate-180', state.sidebarCollapsed);
  }

  function toggleMobileSidebar(force) {
    const sb = document.getElementById('sidebar');
    const bd = document.getElementById('sidebar-backdrop');
    const open = typeof force === 'boolean' ? force : !sb.classList.contains('mobile-open');
    sb.classList.toggle('mobile-open', open);
    bd.classList.toggle('hidden', !open);
  }

  function toggleUserMenu(force) {
    const el = document.getElementById('user-dropdown');
    if (!el) return;
    if (typeof force === 'boolean') {
      el.classList.toggle('hidden', !force);
    } else {
      el.classList.toggle('hidden');
    }
  }

  function toggleRoleMenu() {
    const el = document.getElementById('role-switcher-dropdown');
    if (!el) return;
    const isHidden = el.classList.contains('hidden');
    if (!isHidden) {
      el.classList.add('hidden');
      return;
    }

    if (Store.isOnlineMode()) {
      const user = Store.getCurrentUser();
      el.innerHTML = `<div class="px-3 py-2 text-blue-100">Peran aktif: <strong>${UI.esc(APP_CONFIG.ROLES[user?.role]?.label || user?.role)}</strong></div>`;
    } else {
      const demoMap = {
        SUBBAG_PROGRAM: ['subbag', 'subbag123'],
        ADMIN: ['admin', 'admin123'],
        PJ_INDIKATOR: ['pj_trantib', 'pj123'],
        OPERATOR: ['operator', 'op123'],
        PIMPINAN: ['pimpinan', 'pimpinan123']
      };
      el.innerHTML = Object.values(APP_CONFIG.ROLES).map(r => `
        <button type="button" onclick="App.switchDemoRole('${demoMap[r.code][0]}', '${demoMap[r.code][1]}')"
          class="w-full text-left px-3 py-2 hover:bg-white/10 text-blue-50 flex items-center justify-between">
          <span>${UI.esc(r.label)}</span>
          <span class="text-[10px] text-blue-200">${Store.getCurrentUser()?.role === r.code ? '✓' : ''}</span>
        </button>
      `).join('');
    }
    el.classList.remove('hidden');
  }

  async function switchDemoRole(u, p) {
    document.getElementById('role-switcher-dropdown').classList.add('hidden');
    await Store.login(u, p);
    refreshHeaderMeta();
    navigate('dashboard');
    UI.toast(`Beralih ke akun demo: ${Store.getCurrentUser()?.nama}`, 'info');
  }

  function openQuickSearch() {
    const db = Store.getDB();
    UI.openModal({
      title: 'Pencarian Cepat Indikator',
      body: `
        <input id="qs-input" type="text" placeholder="Ketik kode atau kata kunci indikator..." oninput="App.runQuickSearch(this.value)"
          class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#2b4fa8]"/>
        <div id="qs-results" class="mt-3 max-h-72 overflow-y-auto divide-y divide-slate-100">
          ${db.MASTER_INDIKATOR.slice(0, 6).map(i => `
            <div class="py-2 flex items-center justify-between gap-2 text-xs">
              <div><strong class="text-[#2b4fa8]">${UI.esc(i.kode)}</strong> — ${UI.esc(i.nama)}</div>
              <button type="button" onclick="UI.closeModal(); App.navigate('master-indikator')" class="text-[#2b4fa8] font-semibold shrink-0 hover:underline">Buka</button>
            </div>
          `).join('')}
        </div>
      `
    });
    setTimeout(() => document.getElementById('qs-input')?.focus(), 50);
  }

  function runQuickSearch(q) {
    const db = Store.getDB();
    const s = q.toLowerCase();
    const res = db.MASTER_INDIKATOR.filter(i => i.kode.toLowerCase().includes(s) || i.nama.toLowerCase().includes(s));
    document.getElementById('qs-results').innerHTML = res.length ? res.map(i => `
      <div class="py-2 flex items-center justify-between gap-2 text-xs">
        <div><strong class="text-[#2b4fa8]">${UI.esc(i.kode)}</strong> — ${UI.esc(i.nama)}</div>
        <button type="button" onclick="UI.closeModal(); App.navigate('master-indikator')" class="text-[#2b4fa8] font-semibold shrink-0 hover:underline">Buka</button>
      </div>
    `).join('') : '<div class="py-6 text-center text-xs text-slate-400">Tidak ditemukan indikator yang cocok.</div>';
  }

  function openConfigModal() {
    UI.openModal({
      title: 'Konfigurasi Backend Google Apps Script',
      body: `
        <div class="space-y-3 text-xs text-slate-600">
          <p>Aplikasi E-MONEV SATPOL PP SMR dapat berjalan dalam <strong>Mode Lokal (Demo)</strong> maupun terhubung ke <strong>Google Apps Script Web App</strong> (Google Sheets + Drive).</p>
          <div>
            <label class="block font-semibold text-slate-700 mb-1">URL Web App Google Apps Script</label>
            <input id="cfg-gas-url" value="${UI.esc(Store.getGasUrl())}" placeholder="https://script.google.com/macros/s/.../exec" class="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono text-xs"/>
          </div>
        </div>
      `,
      footer: `
        <button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Batal</button>
        <button type="button" onclick="Store.setGasUrl(document.getElementById('cfg-gas-url').value); UI.closeModal(); location.reload()" class="px-4 py-2 rounded-xl bg-[#2b4fa8] text-white text-xs font-semibold">Simpan &amp; Muat Ulang</button>
      `
    });
  }

  function openHelpModal() {
    UI.openModal({
      title: 'Alur Kerja Aplikasi E-MONEV SATPOL PP SMR',
      body: `
        <ol class="list-decimal pl-5 space-y-1.5 text-xs text-slate-600">
          <li><strong>Master Struktur &amp; Indikator:</strong> Admin / Subbagian Program mengelola Tujuan, Sasaran, Program, Kegiatan, Subkegiatan, serta Master Indikator (IKU, IKD, IKK, Program, Kegiatan, Subkegiatan).</li>
          <li><strong>Target &amp; Penetapan PJ:</strong> Subbagian Program menetapkan target tahunan/periodik dan Pejabat PJ setiap indikator.</li>
          <li><strong>Input Realisasi &amp; Bukti Dukung:</strong> PJ atau Operator menginput capaian realisasi, mengunggah dokumen pendukung (PDF/XLSX/DOCX/JPG/PNG), menyimpan Draft atau mengirim untuk Verifikasi.</li>
          <li><strong>Verifikasi:</strong> Subbagian Program memeriksa data &amp; bukti dukung, lalu menyetujui (<em>Terverifikasi</em>) atau mengembalikan dengan catatan perbaikan.</li>
          <li><strong>Dashboard, Evaluasi &amp; Pelaporan:</strong> Data terverifikasi tampil di Dashboard dan siap diekspor ke Excel/PDF serta ditindaklanjuti kendalanya.</li>
        </ol>
      `,
      footer: `<button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl bg-[#2b4fa8] text-white text-xs font-semibold">Mengerti</button>`
    });
  }

  return {
    state,
    init,
    quickLogin,
    handleLogin,
    logout,
    navigate,
    setTahun,
    setPeriode,
    syncData,
    toggleAccordion,
    toggleSidebarCollapse,
    toggleMobileSidebar,
    toggleUserMenu,
    toggleRoleMenu,
    switchDemoRole,
    openQuickSearch,
    runQuickSearch,
    openConfigModal,
    openHelpModal,
    refreshHeaderMeta,
    refreshSelectors,
    updateSyncBadge
  };
})();

document.addEventListener('DOMContentLoaded', App.init);
