/**
 * Data Store & Backend API Client
 * Mendukung Mode Lokal (Demo / Offline-first via localStorage)
 * dan Mode Online (Google Apps Script Web App API + Google Sheets + Google Drive)
 */
window.Store = (() => {
  let db = null;
  let session = null;
  let gasUrl = APP_CONFIG.DEFAULT_GAS_URL || localStorage.getItem(APP_CONFIG.GAS_URL_KEY) || '';
  const pendingMutations = new Set();
  let loadingCount = 0;
  let writes = 0; // penanda ada simpan selama penyegaran latar belakang

  // Petunjuk loading selama menunggu server GAS
  function setLoading(delta, text) {
    loadingCount = Math.max(0, loadingCount + delta);
    let el = document.getElementById('app-loading');
    if (!el) {
      el = document.createElement('div');
      el.id = 'app-loading';
      el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;background:rgba(15,23,42,.35)';
      el.innerHTML = '<div style="display:flex;gap:12px;align-items:center;background:#fff;color:#1e293b;padding:16px 22px;border-radius:14px;font-size:14px;font-weight:600"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2b4fa8" stroke-width="3"><path d="M12 3a9 9 0 1 0 9 9"><animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.8s" repeatCount="indefinite"/></path></svg><span></span></div>';
      document.body.appendChild(el);
    }
    if (text) el.querySelector('span').textContent = text;
    el.style.display = loadingCount ? 'flex' : 'none';
  }

  function applyData(data) {
    db = normalizeDB(data);
    saveLocalDB(db);
    if (session?.user) localStorage.setItem(APP_CONFIG.STORAGE_KEY + '_owner', session.user.id);
    return db;
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`.toUpperCase();
  }

  function nowISO() {
    return new Date().toISOString();
  }

  function isOnlineMode() {
    return Boolean(gasUrl && gasUrl.trim().startsWith('http'));
  }

  function getGasUrl() {
    return gasUrl;
  }

  function setGasUrl(url) {
    gasUrl = (url || '').trim();
    if (gasUrl) {
      localStorage.setItem(APP_CONFIG.GAS_URL_KEY, gasUrl);
    } else {
      localStorage.removeItem(APP_CONFIG.GAS_URL_KEY);
    }
  }

  function normalizeJenisIndikator(ind, state = db) {
    if (!ind) return '';
    if (ind.jenis === 'IKD') return 'IKU_SASARAN';
    if (ind.jenis === 'IKU') {
      const isSasaran = (state?.SASARAN || []).some(s => s.id === ind.objek_id);
      return isSasaran ? 'IKU_SASARAN' : 'IKU_TUJUAN';
    }
    return ind.jenis;
  }

  function normalizeDB(data) {
    if (!data) return data;
    if (Array.isArray(data.MASTER_INDIKATOR)) {
      data.MASTER_INDIKATOR.forEach(ind => {
        ind.jenis = normalizeJenisIndikator(ind, data);
      });
    }
    return data;
  }

  function loadLocalDB() {
    try {
      const raw = localStorage.getItem(APP_CONFIG.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.MASTER_INDIKATOR) return normalizeDB(parsed);
      }
    } catch (e) {
      console.warn('Gagal membaca storage lokal, menggunakan seed data:', e);
    }
    const seeded = normalizeDB(SeedData.createInitialDB());
    saveLocalDB(seeded);
    return seeded;
  }

  function saveLocalDB(data) {
    db = data || db;
    localStorage.setItem(APP_CONFIG.STORAGE_KEY, JSON.stringify(db));
  }

  function resetLocalDemo() {
    db = SeedData.createInitialDB();
    saveLocalDB(db);
    return db;
  }

  function restoreSession() {
    try {
      const raw = localStorage.getItem(APP_CONFIG.SESSION_KEY);
      if (raw) {
        session = JSON.parse(raw);
        return session;
      }
    } catch (e) {
      session = null;
    }
    return null;
  }

  function saveSession(sess) {
    session = sess;
    if (sess) {
      localStorage.setItem(APP_CONFIG.SESSION_KEY, JSON.stringify(sess));
    } else {
      localStorage.removeItem(APP_CONFIG.SESSION_KEY);
    }
  }

  function getSession() {
    return session;
  }

  function getDB() {
    if (!db) db = loadLocalDB();
    return db;
  }

  /**
   * Memanggil Google Apps Script Web App API menggunakan text/plain
   * agar tidak memicu CORS preflight OPTIONS yang tidak didukung GAS.
   */
  async function callGAS(action, payload = {}, opts = {}) {
    if (!isOnlineMode()) throw new Error('URL Backend GAS belum dikonfigurasi.');
    const body = JSON.stringify({
      action,
      token: session?.token || '',
      payload,
      withData: Boolean(opts.withData)
    });
    const text = action === 'login' ? 'Memeriksa akun...' : action === 'bootstrap' ? 'Memuat data...' : action === 'logout' ? 'Keluar...' : 'Menyimpan data...';
    if (!opts.quiet) setLoading(1, text);
    try {
    const res = await fetch(gasUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: Gagal terhubung ke Google Apps Script.`);
    }
    const json = await res.json();
    if (!json.ok) {
      throw new Error(json.error || 'Terjadi kesalahan pada server GAS.');
    }
    if (json.bootstrap) applyData(json.bootstrap);
    if (json.partial) applyData({ ...getDB(), ...json.partial });
    if (opts.withData) return { data: json.data, refreshed: Boolean(json.bootstrap || json.partial) };
    return json.data;
    } finally {
      if (!opts.quiet) setLoading(-1);
    }
  }

  async function login(username, password) {
    if (isOnlineMode()) {
      const data = await callGAS('login', { username, password });
      saveSession({
        token: data.token,
        user: data.user,
        mode: 'GAS'
      });
      // Data tersimpan milik akun yang sama: tampilkan dulu, perbarui di belakang
      const owner = localStorage.getItem(APP_CONFIG.STORAGE_KEY + '_owner');
      if (owner === data.user.id && getDB().MASTER_INDIKATOR) {
        refreshInBackground();
      } else {
        await fetchBootstrap();
      }
      return session;
    }

    const state = getDB();
    const user = state.USERS.find(
      u => u.username.toLowerCase() === String(username).trim().toLowerCase()
    );
    if (!user) throw new Error('Username tidak ditemukan.');
    if (!user.aktif) throw new Error('Akun Anda berstatus nonaktif. Hubungi Admin.');
    if (user.password_demo && user.password_demo !== password) {
      throw new Error('Kata sandi salah.');
    }

    const sess = {
      token: uid('SESS'),
      user: {
        id: user.id,
        username: user.username,
        nama: user.nama,
        role: user.role,
        unit_id: user.unit_id,
        pejabat_id: user.pejabat_id,
        akses_indikator_ids: user.akses_indikator_ids || []
      },
      mode: 'LOCAL'
    };
    saveSession(sess);
    logAudit('LOGIN', 'USERS', user.id, `Pengguna ${user.username} masuk ke aplikasi (Mode Lokal).`);
    return sess;
  }

  async function logout() {
    if (isOnlineMode() && session?.token) {
      try { await callGAS('logout', {}); } catch (_) {}
    } else if (session?.user) {
      logAudit('LOGOUT', 'USERS', session.user.id, `Pengguna ${session.user.username} keluar dari aplikasi.`);
    }
    saveSession(null);
  }

  async function fetchBootstrap() {
    if (isOnlineMode()) {
      const data = await callGAS('bootstrap', {});
      return applyData(data);
    }
    return getDB();
  }

  async function refreshInBackground() {
    const token = session?.token;
    const before = writes;
    try {
      const data = await callGAS('bootstrap', {}, { quiet: true });
      if (session?.token !== token) return; // sudah keluar atau ganti akun
      if (writes !== before) return refreshInBackground(); // ada simpan: ambil ulang
      applyData(data);
      App.navigate(App.state.route);
      UI.toast('Data sudah diperbarui.', 'success');
    } catch (e) {
      UI.toast('Gagal memperbarui data: ' + e.message, 'warning');
    }
  }

  function logAudit(aksi, entitas, entitasId, ringkasan) {
    const state = getDB();
    const u = session?.user;
    state.AUDIT_LOG = state.AUDIT_LOG || [];
    state.AUDIT_LOG.unshift({
      id: uid('AUD'),
      waktu: nowISO(),
      user_id: u?.id || 'SYSTEM',
      user_nama: u?.nama || 'System',
      aksi,
      entitas,
      entitas_id: entitasId || '',
      ringkasan
    });
    if (state.AUDIT_LOG.length > 500) {
      state.AUDIT_LOG = state.AUDIT_LOG.slice(0, 500);
    }
    saveLocalDB(state);
  }

  /**
   * Wrapper mutasi terproteksi lock key agar mencegah duplikasi submit berulang (PRD 12.2)
   */
  async function mutate(lockKey, actionName, gasPayload, localHandler) {
    if (pendingMutations.has(lockKey)) {
      throw new Error('Permintaan sedang diproses, mohon tunggu sebentar.');
    }
    pendingMutations.add(lockKey);
    writes++;
    try {
      if (isOnlineMode()) {
        const res = await callGAS(actionName, gasPayload, { withData: true });
        // Backend versi lama tidak menyertakan data: muat terpisah
        if (!res.refreshed) await fetchBootstrap();
        return res.data;
      }
      const state = getDB();
      const result = await localHandler(state);
      saveLocalDB(state);
      return result;
    } finally {
      pendingMutations.delete(lockKey);
      writes++;
    }
  }

  // Helper RBAC & Cakupan Indikator
  function getCurrentUser() {
    return session?.user || null;
  }

  function hasRole(...roles) {
    return Boolean(session?.user && roles.includes(session.user.role));
  }

  function getActivePJRecord(indikatorId) {
    const state = getDB();
    return (state.PENANGGUNG_JAWAB || []).find(p => p.indikator_id === indikatorId && p.aktif) || null;
  }

  function getIndicatorUnitId(indikator) {
    const state = getDB();
    const pj = getActivePJRecord(indikator.id);
    if (pj?.unit_id) return pj.unit_id;
    if (indikator.jenis === 'PROGRAM') {
      return state.PROGRAM.find(p => p.id === indikator.objek_id)?.unit_id || '';
    }
    if (indikator.jenis === 'KEGIATAN') {
      return state.KEGIATAN.find(k => k.id === indikator.objek_id)?.unit_id || '';
    }
    if (indikator.jenis === 'SUBKEGIATAN') {
      return state.SUBKEGIATAN.find(s => s.id === indikator.objek_id)?.unit_id || '';
    }
    return '';
  }

  function canAccessIndicatorForInput(indikator) {
    const u = getCurrentUser();
    if (!u) return false;
    if (u.role === 'SUBBAG_PROGRAM' || u.role === 'ADMIN') return true;
    if (u.role === 'PJ_INDIKATOR') {
      const pj = getActivePJRecord(indikator.id);
      if (pj && u.pejabat_id && pj.pejabat_id === u.pejabat_id) return true;
      if (pj && pj.unit_id && pj.unit_id === u.unit_id) return true;
      return false;
    }
    if (u.role === 'OPERATOR') {
      if (Array.isArray(u.akses_indikator_ids) && u.akses_indikator_ids.length > 0) {
        return u.akses_indikator_ids.includes(indikator.id);
      }
      return getIndicatorUnitId(indikator) === u.unit_id;
    }
    return false;
  }

  function getObjectName(indikator) {
    const state = getDB();
    if (indikator.jenis === 'IKU_TUJUAN') {
      const o = state.TUJUAN.find(x => x.id === indikator.objek_id);
      return o ? `${o.kode} · ${o.nama}` : '-';
    }
    if (indikator.jenis === 'IKU_SASARAN' || indikator.jenis === 'IKD') {
      const o = state.SASARAN.find(x => x.id === indikator.objek_id);
      return o ? `${o.kode} · ${o.nama}` : '-';
    }
    if (indikator.jenis === 'IKU') {
      const t = state.TUJUAN.find(x => x.id === indikator.objek_id);
      if (t) return `${t.kode} · ${t.nama}`;
      const s = state.SASARAN.find(x => x.id === indikator.objek_id);
      return s ? `${s.kode} · ${s.nama}` : '-';
    }
    if (indikator.jenis === 'IKK') return 'Berdiri Sendiri (IKK)';
    if (indikator.jenis === 'PROGRAM') {
      const o = state.PROGRAM.find(x => x.id === indikator.objek_id);
      return o ? `${o.kode} · ${o.nama}` : '-';
    }
    if (indikator.jenis === 'KEGIATAN') {
      const o = state.KEGIATAN.find(x => x.id === indikator.objek_id);
      return o ? `${o.kode} · ${o.nama}` : '-';
    }
    if (indikator.jenis === 'SUBKEGIATAN') {
      const o = state.SUBKEGIATAN.find(x => x.id === indikator.objek_id);
      return o ? `${o.kode} · ${o.nama}` : '-';
    }
    return '-';
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        resolve(base64);
      };
      reader.onerror = () => reject(new Error('Gagal membaca file.'));
      reader.readAsDataURL(file);
    });
  }

  function getSafeLogoUrl(url) {
    const raw = String(url || '').trim();
    if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(raw) || /^data:image\/svg\+xml,/i.test(raw)) {
      return raw;
    }
    if (/^(https?:\/\/|assets\/)/i.test(raw)) {
      return raw;
    }
    return 'assets/logo-satpol-pp.svg';
  }

  return {
    uid,
    nowISO,
    isOnlineMode,
    getGasUrl,
    setGasUrl,
    getDB,
    saveLocalDB,
    resetLocalDemo,
    restoreSession,
    saveSession,
    getSession,
    getCurrentUser,
    hasRole,
    login,
    logout,
    fetchBootstrap,
    callGAS,
    mutate,
    logAudit,
    getActivePJRecord,
    getIndicatorUnitId,
    canAccessIndicatorForInput,
    normalizeJenisIndikator,
    getObjectName,
    getSafeLogoUrl,
    fileToBase64
  };
})();
