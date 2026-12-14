/**
 * Modul Administrasi & Pengaturan (Menu LAINNYA)
 * Mencakup: Pejabat/Pegawai, Unit Kerja, Tahun & Periode,
 * Manajemen Akun & Audit Log, Pengaturan Aplikasi, dan Profil.
 */
window.ViewsAdmin = (() => {
  const localState = {
    akunTab: 'USERS'
  };

  function isAdmin() {
    return Store.hasRole('ADMIN');
  }

  function isAdminOrSubbag() {
    return Store.hasRole('ADMIN', 'SUBBAG_PROGRAM');
  }

  // =========================================================================
  // 1. PEGAWAI / PEJABAT
  // =========================================================================
  function renderPejabat() {
    const db = Store.getDB();
    const canEdit = isAdminOrSubbag();

    document.getElementById('main-content').innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-lg font-bold text-slate-800">Daftar Pejabat &amp; Pegawai</h1>
            <p class="text-xs text-slate-500">Referensi pejabat (Eselon I–IV &amp; Pelaksana) yang dapat ditetapkan sebagai Penanggung Jawab (PJ) indikator.</p>
          </div>
          ${canEdit ? `
            <button type="button" onclick="ViewsAdmin.openPejabatModal()" class="px-4 py-2 rounded-xl bg-[#2b4fa8] hover:bg-[#22408c] text-white text-xs font-semibold">
              + Tambah Pejabat
            </button>
          ` : ''}
        </div>

        <div class="card-esakip overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full table-clean">
              <thead>
                <tr>
                  <th>Nama &amp; NIP</th>
                  <th>Jabatan</th>
                  <th>Jenjang</th>
                  <th>Unit Kerja</th>
                  <th class="text-center">Status</th>
                  <th class="text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${(db.PEJABAT || []).map(p => {
                  const unit = db.UNIT_KERJA.find(u => u.id === p.unit_id);
                  return `
                    <tr>
                      <td>
                        <div class="font-semibold text-slate-800">${UI.esc(p.nama)}</div>
                        <div class="text-[11px] font-mono text-slate-400">NIP. ${UI.esc(p.nip || '-')}</div>
                      </td>
                      <td class="text-xs text-slate-700">${UI.esc(p.jabatan)}</td>
                      <td class="text-xs font-semibold text-[#2b4fa8]">${UI.esc(p.jenjang)}</td>
                      <td class="text-xs text-slate-600">${UI.esc(unit?.nama || '-')}</td>
                      <td class="text-center">
                        <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${p.aktif !== false ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}">
                          ${p.aktif !== false ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td class="text-center">
                        ${canEdit ? `<button type="button" onclick="ViewsAdmin.openPejabatModal('${p.id}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#2b4fa8] hover:bg-blue-50">Edit</button>` : '-'}
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function openPejabatModal(id = '') {
    const db = Store.getDB();
    const p = id ? db.PEJABAT.find(x => x.id === id) : { nama: '', nip: '', jabatan: '', jenjang: 'Eselon IV', unit_id: db.UNIT_KERJA[0]?.id || '', aktif: true };
    UI.openModal({
      title: id ? 'Edit Data Pejabat' : 'Tambah Pejabat Baru',
      body: `
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Nama Lengkap *</label>
            <input id="pjb-nama" value="${UI.esc(p.nama)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">NIP</label>
              <input id="pjb-nip" value="${UI.esc(p.nip || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Jenjang</label>
              <select id="pjb-jenjang" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                ${APP_CONFIG.JENJANG_PEJABAT.map(j => `<option value="${j}" ${p.jenjang === j ? 'selected' : ''}>${j}</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Jabatan *</label>
            <input id="pjb-jab" value="${UI.esc(p.jabatan)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Unit Kerja</label>
              <select id="pjb-unit" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                ${db.UNIT_KERJA.map(u => `<option value="${u.id}" ${p.unit_id === u.id ? 'selected' : ''}>${UI.esc(u.nama)}</option>`).join('')}
              </select>
            </div>
            <div class="flex items-end pb-2">
              <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input id="pjb-aktif" type="checkbox" ${p.aktif !== false ? 'checked' : ''}/>
                <span>Pejabat Aktif</span>
              </label>
            </div>
          </div>
        </div>
      `,
      footer: `
        <button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Batal</button>
        <button type="button" onclick="ViewsAdmin.savePejabat('${id}')" class="px-4 py-2 rounded-xl bg-[#2b4fa8] text-white text-xs font-semibold">Simpan</button>
      `
    });
  }

  async function savePejabat(id) {
    const nama = document.getElementById('pjb-nama').value.trim();
    const nip = document.getElementById('pjb-nip').value.trim();
    const jenjang = document.getElementById('pjb-jenjang').value;
    const jabatan = document.getElementById('pjb-jab').value.trim();
    const unit_id = document.getElementById('pjb-unit').value;
    const aktif = document.getElementById('pjb-aktif').checked;
    if (!nama || !jabatan) return UI.toast('Nama dan jabatan wajib diisi.', 'warning');

    const payload = { id, nama, nip, jenjang, jabatan, unit_id, aktif };
    try {
      await Store.mutate(`save-pjb-${id || nama}`, 'savePejabat', payload, (state) => {
        if (id) {
          const idx = state.PEJABAT.findIndex(x => x.id === id);
          if (idx >= 0) state.PEJABAT[idx] = { ...state.PEJABAT[idx], ...payload };
        } else {
          state.PEJABAT.push({ ...payload, id: Store.uid('PJB') });
        }
        Store.logAudit(id ? 'UPDATE' : 'CREATE', 'PEJABAT', id || nama, `${id ? 'Memperbarui' : 'Menambah'} pejabat ${nama}`);
      });
      UI.closeModal();
      UI.toast('Data pejabat disimpan.', 'success');
      renderPejabat();
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  // =========================================================================
  // 2. UNIT KERJA
  // =========================================================================
  function renderUnitKerja() {
    const db = Store.getDB();
    const canEdit = isAdmin();

    document.getElementById('main-content').innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-lg font-bold text-slate-800">Master Unit Kerja</h1>
            <p class="text-xs text-slate-500">Daftar bidang dan subbagian pada Satpol PP Kota Samarinda.</p>
          </div>
          ${canEdit ? `<button type="button" onclick="ViewsAdmin.openUnitModal()" class="px-4 py-2 rounded-xl bg-[#2b4fa8] text-white text-xs font-semibold">+ Tambah Unit Kerja</button>` : ''}
        </div>

        <div class="card-esakip overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full table-clean">
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Nama Unit Kerja</th>
                  <th>Singkatan</th>
                  <th class="text-center">Warna Label</th>
                  <th class="text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${(db.UNIT_KERJA || []).map(u => `
                  <tr>
                    <td class="font-mono text-xs font-bold text-[#2b4fa8]">${UI.esc(u.kode)}</td>
                    <td class="font-semibold text-slate-800">${UI.esc(u.nama)}</td>
                    <td class="text-xs text-slate-600">${UI.esc(u.singkatan)}</td>
                    <td class="text-center"><span class="inline-block w-5 h-5 rounded-md align-middle" style="background:${UI.esc(u.warna || '#2b4fa8')}"></span></td>
                    <td class="text-center">
                      ${canEdit ? `<button type="button" onclick="ViewsAdmin.openUnitModal('${u.id}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#2b4fa8] hover:bg-blue-50">Edit</button>` : '-'}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function openUnitModal(id = '') {
    const db = Store.getDB();
    const u = id ? db.UNIT_KERJA.find(x => x.id === id) : { kode: '', nama: '', singkatan: '', warna: '#2b4fa8', aktif: true };
    UI.openModal({
      title: id ? 'Edit Unit Kerja' : 'Tambah Unit Kerja',
      body: `
        <div class="space-y-3">
          <div class="grid grid-cols-3 gap-3">
            <div><label class="block text-xs font-semibold text-slate-600 mb-1">Kode *</label><input id="uk-kode" value="${UI.esc(u.kode)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
            <div><label class="block text-xs font-semibold text-slate-600 mb-1">Singkatan *</label><input id="uk-sing" value="${UI.esc(u.singkatan)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
            <div><label class="block text-xs font-semibold text-slate-600 mb-1">Warna Badge</label><input id="uk-warna" type="color" value="${UI.esc(u.warna || '#2b4fa8')}" class="w-full h-10 px-1 py-1 rounded-xl border border-slate-200"/></div>
          </div>
          <div><label class="block text-xs font-semibold text-slate-600 mb-1">Nama Unit Kerja *</label><input id="uk-nama" value="${UI.esc(u.nama)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
        </div>
      `,
      footer: `
        <button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Batal</button>
        <button type="button" onclick="ViewsAdmin.saveUnit('${id}')" class="px-4 py-2 rounded-xl bg-[#2b4fa8] text-white text-xs font-semibold">Simpan</button>
      `
    });
  }

  async function saveUnit(id) {
    const kode = document.getElementById('uk-kode').value.trim();
    const singkatan = document.getElementById('uk-sing').value.trim();
    const warna = document.getElementById('uk-warna').value;
    const nama = document.getElementById('uk-nama').value.trim();
    if (!kode || !nama) return UI.toast('Kode dan Nama Unit Kerja wajib diisi.', 'warning');

    const payload = { id, kode, singkatan: singkatan || nama, warna, nama, aktif: true };
    try {
      await Store.mutate(`save-uk-${id || kode}`, 'saveUnitKerja', payload, (state) => {
        if (id) {
          const idx = state.UNIT_KERJA.findIndex(x => x.id === id);
          if (idx >= 0) state.UNIT_KERJA[idx] = { ...state.UNIT_KERJA[idx], ...payload };
        } else {
          state.UNIT_KERJA.push({ ...payload, id: Store.uid('UNIT') });
        }
        Store.logAudit(id ? 'UPDATE' : 'CREATE', 'UNIT_KERJA', id || kode, `${id ? 'Memperbarui' : 'Menambah'} unit ${nama}`);
      });
      UI.closeModal();
      UI.toast('Unit kerja disimpan.', 'success');
      renderUnitKerja();
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  // =========================================================================
  // 3. MASTER TAHUN ANGGARAN & PERIODE
  // =========================================================================
  function renderMasterPeriode() {
    const db = Store.getDB();
    const canEdit = isAdminOrSubbag();

    document.getElementById('main-content').innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-lg font-bold text-slate-800">Master Tahun Anggaran &amp; Periode Pelaporan</h1>
            <p class="text-xs text-slate-500">Pengaturan daftar tahun anggaran serta periode triwulanan/tahunan dan tenggat pelaporan.</p>
          </div>
          ${canEdit ? `<button type="button" onclick="ViewsAdmin.openPeriodeModal()" class="px-4 py-2 rounded-xl bg-[#2b4fa8] text-white text-xs font-semibold">+ Tambah Periode</button>` : ''}
        </div>

        <div class="card-esakip overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full table-clean">
              <thead>
                <tr>
                  <th>Tahun</th>
                  <th>Kode</th>
                  <th>Nama Periode</th>
                  <th>Tenggat Pelaporan</th>
                  <th class="text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                ${(db.PERIODE || []).map(p => `
                  <tr>
                    <td class="font-bold text-slate-800">${UI.esc(p.tahun)}</td>
                    <td class="font-mono text-xs text-[#2b4fa8] font-bold">${UI.esc(p.kode)}</td>
                    <td class="font-medium text-slate-700">${UI.esc(p.nama)}</td>
                    <td class="text-xs text-slate-600">${UI.formatDate(p.tenggat)}</td>
                    <td class="text-center"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">Aktif</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function openPeriodeModal() {
    UI.openModal({
      title: 'Tambah Periode Pelaporan',
      body: `
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block text-xs font-semibold text-slate-600 mb-1">Tahun *</label><input id="pr-tahun" type="number" value="${App.state.tahun}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
          <div><label class="block text-xs font-semibold text-slate-600 mb-1">Kode *</label><input id="pr-kode" placeholder="Mis. TW1 / SMT1" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
          <div><label class="block text-xs font-semibold text-slate-600 mb-1">Nama Periode *</label><input id="pr-nama" placeholder="Mis. Triwulan I" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
          <div><label class="block text-xs font-semibold text-slate-600 mb-1">Tenggat</label><input id="pr-tenggat" type="date" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
        </div>
      `,
      footer: `
        <button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Batal</button>
        <button type="button" onclick="ViewsAdmin.savePeriode()" class="px-4 py-2 rounded-xl bg-[#2b4fa8] text-white text-xs font-semibold">Simpan</button>
      `
    });
  }

  async function savePeriode() {
    const tahun = String(document.getElementById('pr-tahun').value).trim();
    const kode = document.getElementById('pr-kode').value.trim().toUpperCase();
    const nama = document.getElementById('pr-nama').value.trim();
    const tenggat = document.getElementById('pr-tenggat').value;
    if (!tahun || !kode || !nama) return UI.toast('Tahun, kode, dan nama periode wajib diisi.', 'warning');

    const id = `PER-${tahun}-${kode}`;
    try {
      await Store.mutate(`save-per-${id}`, 'savePeriode', { id, tahun, kode, nama, tenggat, aktif: true }, (state) => {
        if (!state.TAHUN_ANGGARAN.some(t => t.tahun === tahun)) {
          state.TAHUN_ANGGARAN.push({ tahun, label: `Tahun Anggaran ${tahun}`, aktif: true });
        }
        state.PERIODE.push({ id, tahun, kode, nama, urutan: state.PERIODE.length + 1, tenggat, aktif: true });
        Store.logAudit('CREATE', 'PERIODE', id, `Menambah periode ${nama} ${tahun}`);
      });
      UI.closeModal();
      UI.toast('Periode berhasil ditambahkan.', 'success');
      App.refreshSelectors();
      renderMasterPeriode();
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  // =========================================================================
  // 4. MANAJEMEN AKUN & AUDIT LOG (AUTH-02..05)
  // =========================================================================
  function renderAkun() {
    const db = Store.getDB();
    const admin = isAdmin();

    document.getElementById('main-content').innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-lg font-bold text-slate-800">Manajemen Akun &amp; Audit Log</h1>
            <p class="text-xs text-slate-500">Pengelolaan akun pengguna, peran hak akses, status aktif, dan riwayat aktivitas penting.</p>
          </div>
          ${admin && localState.akunTab === 'USERS' ? `
            <button type="button" onclick="ViewsAdmin.openUserModal()" class="px-4 py-2 rounded-xl bg-[#2b4fa8] text-white text-xs font-semibold">+ Tambah Pengguna</button>
          ` : ''}
        </div>

        <div class="card-esakip overflow-hidden">
          <div class="px-5 pt-3 border-b border-slate-100 flex items-center gap-6">
            <button type="button" onclick="ViewsAdmin.setAkunTab('USERS')" class="tab-btn ${localState.akunTab === 'USERS' ? 'active' : ''}">Daftar Pengguna (${db.USERS.length})</button>
            <button type="button" onclick="ViewsAdmin.setAkunTab('AUDIT')" class="tab-btn ${localState.akunTab === 'AUDIT' ? 'active' : ''}">Audit Log Aktivitas (${db.AUDIT_LOG.length})</button>
          </div>

          ${localState.akunTab === 'USERS' ? `
            <div class="overflow-x-auto">
              <table class="w-full table-clean">
                <thead>
                  <tr>
                    <th>Username &amp; Nama</th>
                    <th>Peran</th>
                    <th>Unit Kerja</th>
                    <th>Pejabat Terkait</th>
                    <th class="text-center">Status</th>
                    <th class="text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  ${db.USERS.map(u => {
                    const unit = db.UNIT_KERJA.find(x => x.id === u.unit_id);
                    const pjb = db.PEJABAT.find(x => x.id === u.pejabat_id);
                    const roleInfo = APP_CONFIG.ROLES[u.role];
                    return `
                      <tr>
                        <td>
                          <div class="font-bold text-slate-800">${UI.esc(u.nama)}</div>
                          <div class="text-[11px] font-mono text-[#2b4fa8]">@${UI.esc(u.username)}</div>
                        </td>
                        <td class="text-xs font-semibold text-slate-700">${UI.esc(roleInfo?.label || u.role)}</td>
                        <td class="text-xs text-slate-600">${UI.esc(unit?.singkatan || '-')}</td>
                        <td class="text-xs text-slate-600">${UI.esc(pjb?.nama || '-')}</td>
                        <td class="text-center">
                          <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${u.aktif ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}">
                            ${u.aktif ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td class="text-center">
                          ${admin ? `<button type="button" onclick="ViewsAdmin.openUserModal('${u.id}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#2b4fa8] hover:bg-blue-50">Edit</button>` : '-'}
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          ` : `
            <div class="overflow-x-auto">
              <table class="w-full table-clean">
                <thead>
                  <tr>
                    <th>Waktu</th>
                    <th>Pengguna</th>
                    <th>Aksi</th>
                    <th>Entitas</th>
                    <th>Ringkasan Perubahan</th>
                  </tr>
                </thead>
                <tbody>
                  ${(db.AUDIT_LOG || []).slice(0, 100).map(a => `
                    <tr>
                      <td class="text-xs text-slate-500 whitespace-nowrap">${UI.formatDateTime(a.waktu)}</td>
                      <td class="text-xs font-semibold text-slate-700">${UI.esc(a.user_nama)}</td>
                      <td class="font-mono text-[11px] font-bold text-[#2b4fa8]">${UI.esc(a.aksi)}</td>
                      <td class="text-xs text-slate-500">${UI.esc(a.entitas)}</td>
                      <td class="text-xs text-slate-700">${UI.esc(a.ringkasan)}</td>
                    </tr>
                  `).join('') || `<tr><td colspan="5" class="py-8 text-center text-xs text-slate-400">Belum ada log aktivitas.</td></tr>`}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;
  }

  function setAkunTab(t) {
    localState.akunTab = t;
    renderAkun();
  }

  function openUserModal(id = '') {
    const db = Store.getDB();
    const u = id ? db.USERS.find(x => x.id === id) : { username: '', nama: '', role: 'OPERATOR', unit_id: db.UNIT_KERJA[0]?.id || '', pejabat_id: '', aktif: true, akses_indikator_ids: [] };

    UI.openModal({
      title: id ? `Edit Pengguna (@${u.username})` : 'Tambah Pengguna Baru',
      body: `
        <div class="space-y-3">
          <div class="grid grid-cols-2 gap-3">
            <div><label class="block text-xs font-semibold text-slate-600 mb-1">Username *</label><input id="us-un" ${id ? 'disabled' : ''} value="${UI.esc(u.username)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
            <div><label class="block text-xs font-semibold text-slate-600 mb-1">Kata Sandi ${id ? '(kosongkan jika tetap)' : '*'}</label><input id="us-pw" type="password" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
          </div>
          <div><label class="block text-xs font-semibold text-slate-600 mb-1">Nama Lengkap *</label><input id="us-nama" value="${UI.esc(u.nama)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Peran *</label>
              <select id="us-role" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                ${Object.values(APP_CONFIG.ROLES).map(r => `<option value="${r.code}" ${u.role === r.code ? 'selected' : ''}>${r.label}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Unit Kerja</label>
              <select id="us-unit" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                ${db.UNIT_KERJA.map(uk => `<option value="${uk.id}" ${u.unit_id === uk.id ? 'selected' : ''}>${UI.esc(uk.nama)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Relasi Pejabat (untuk PJ Indikator)</label>
              <select id="us-pjb" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                <option value="">- Tidak Terikat Pejabat -</option>
                ${db.PEJABAT.map(p => `<option value="${p.id}" ${u.pejabat_id === p.id ? 'selected' : ''}>${UI.esc(p.nama)}</option>`).join('')}
              </select>
            </div>
            <div class="flex items-end pb-2">
              <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input id="us-aktif" type="checkbox" ${u.aktif ? 'checked' : ''}/>
                <span>Akun Aktif</span>
              </label>
            </div>
          </div>
        </div>
      `,
      footer: `
        <button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Batal</button>
        <button type="button" onclick="ViewsAdmin.saveUser('${id}')" class="px-4 py-2 rounded-xl bg-[#2b4fa8] text-white text-xs font-semibold">Simpan Pengguna</button>
      `
    });
  }

  async function saveUser(id) {
    const username = document.getElementById('us-un').value.trim();
    const password = document.getElementById('us-pw').value;
    const nama = document.getElementById('us-nama').value.trim();
    const role = document.getElementById('us-role').value;
    const unit_id = document.getElementById('us-unit').value;
    const pejabat_id = document.getElementById('us-pjb').value;
    const aktif = document.getElementById('us-aktif').checked;

    if (!username || !nama) return UI.toast('Username dan nama wajib diisi.', 'warning');
    if (!id && !password) return UI.toast('Kata sandi wajib untuk pengguna baru.', 'warning');

    const payload = { id, username, password, nama, role, unit_id, pejabat_id, aktif };
    try {
      await Store.mutate(`save-usr-${id || username}`, 'saveUser', payload, (state) => {
        if (id) {
          const idx = state.USERS.findIndex(x => x.id === id);
          if (idx >= 0) {
            state.USERS[idx] = {
              ...state.USERS[idx],
              nama, role, unit_id, pejabat_id, aktif,
              password_demo: password || state.USERS[idx].password_demo
            };
          }
        } else {
          if (state.USERS.some(x => x.username.toLowerCase() === username.toLowerCase())) {
            throw new Error('Username sudah terdaftar.');
          }
          state.USERS.push({
            id: Store.uid('USR'),
            username,
            password_demo: password,
            nama, role, unit_id, pejabat_id, aktif,
            akses_indikator_ids: []
          });
        }
        Store.logAudit(id ? 'UPDATE' : 'CREATE', 'USERS', id || username, `${id ? 'Memperbarui' : 'Menambah'} akun @${username} (${role})`);
      });
      UI.closeModal();
      UI.toast('Data pengguna disimpan.', 'success');
      renderAkun();
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  // =========================================================================
  // 5. PENGATURAN APLIKASI & KONEKSI GAS
  // =========================================================================
  function renderPengaturan() {
    const db = Store.getDB();
    const s = db.PENGATURAN || {};
    const admin = isAdminOrSubbag();

    document.getElementById('main-content').innerHTML = `
      <div class="space-y-5 max-w-4xl">
        <div>
          <h1 class="text-lg font-bold text-slate-800">Pengaturan Aplikasi</h1>
          <p class="text-xs text-slate-500">Konfigurasi identitas instansi, penandatangan laporan resmi, batas upload, serta endpoint Google Apps Script.</p>
        </div>

        <div class="card-esakip p-6 space-y-4">
          <h2 class="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Identitas Instansi &amp; Kop Laporan</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
            <div><label class="block font-semibold text-slate-600 mb-1">Pemerintah Daerah</label><input id="set-pemda" ${!admin ? 'disabled' : ''} value="${UI.esc(s.nama_pemda)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
            <div><label class="block font-semibold text-slate-600 mb-1">Nama OPD / Instansi</label><input id="set-opd" ${!admin ? 'disabled' : ''} value="${UI.esc(s.nama_opd)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
            <div class="md:col-span-2"><label class="block font-semibold text-slate-600 mb-1">Alamat OPD</label><input id="set-alamat" ${!admin ? 'disabled' : ''} value="${UI.esc(s.alamat_opd)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
            <div><label class="block font-semibold text-slate-600 mb-1">Nama Penandatangan Laporan</label><input id="set-kepala" ${!admin ? 'disabled' : ''} value="${UI.esc(s.kepala_nama)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
            <div><label class="block font-semibold text-slate-600 mb-1">NIP Penandatangan</label><input id="set-nip" ${!admin ? 'disabled' : ''} value="${UI.esc(s.kepala_nip)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
            <div><label class="block font-semibold text-slate-600 mb-1">Jabatan Penandatangan</label><input id="set-jab" ${!admin ? 'disabled' : ''} value="${UI.esc(s.kepala_jabatan)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
            <div><label class="block font-semibold text-slate-600 mb-1">Maksimal Ukuran Upload (MB)</label><input id="set-maxmb" type="number" ${!admin ? 'disabled' : ''} value="${s.max_upload_mb || 10}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>
          </div>
          ${admin ? `<div class="pt-2"><button type="button" onclick="ViewsAdmin.savePengaturan()" class="px-4 py-2 rounded-xl bg-[#2b4fa8] text-white text-xs font-semibold">Simpan Pengaturan Instansi</button></div>` : ''}
        </div>

        <div class="card-esakip p-6 space-y-3">
          <h2 class="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Koneksi Backend Google Apps Script (GitHub Pages ↔ GAS)</h2>
          <p class="text-xs text-slate-500">Kosongkan URL untuk berjalan dalam Mode Lokal (penyimpanan browser). Isi dengan URL Web App deployment GAS untuk menghubungkan ke Google Sheets &amp; Google Drive resmi.</p>
          <div class="flex flex-wrap gap-2">
            <input id="set-gas-url" value="${UI.esc(Store.getGasUrl())}" placeholder="https://script.google.com/macros/s/.../exec" class="flex-1 min-w-[260px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"/>
            <button type="button" onclick="ViewsAdmin.saveGasEndpoint()" class="px-4 py-2 rounded-xl bg-[#2b4fa8] text-white text-xs font-semibold">Terapkan URL GAS</button>
            <button type="button" onclick="ViewsAdmin.resetDemo()" class="px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold">Reset Data Demo Lokal</button>
          </div>
        </div>
      </div>
    `;
  }

  async function savePengaturan() {
    const payload = {
      nama_pemda: document.getElementById('set-pemda').value.trim(),
      nama_opd: document.getElementById('set-opd').value.trim(),
      alamat_opd: document.getElementById('set-alamat').value.trim(),
      kepala_nama: document.getElementById('set-kepala').value.trim(),
      kepala_nip: document.getElementById('set-nip').value.trim(),
      kepala_jabatan: document.getElementById('set-jab').value.trim(),
      max_upload_mb: Number(document.getElementById('set-maxmb').value || 10)
    };
    try {
      await Store.mutate('save-pengaturan', 'savePengaturan', payload, (state) => {
        state.PENGATURAN = { ...state.PENGATURAN, ...payload, updated_at: Store.nowISO() };
        Store.logAudit('UPDATE', 'PENGATURAN', 'PENGATURAN', 'Memperbarui konfigurasi instansi');
      });
      App.refreshHeaderMeta();
      UI.toast('Pengaturan instansi disimpan.', 'success');
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  function saveGasEndpoint() {
    const url = document.getElementById('set-gas-url').value.trim();
    Store.setGasUrl(url);
    UI.toast(url ? 'URL Backend GAS disimpan. Silakan masuk ulang atau klik Sinkronkan.' : 'Beralih ke Mode Lokal.', 'success');
    App.updateSyncBadge();
  }

  function resetDemo() {
    if (!confirm('Kembalikan seluruh data demo lokal ke kondisi awal?')) return;
    Store.resetLocalDemo();
    UI.toast('Data demo lokal direset.', 'success');
    App.navigate('dashboard');
  }

  // =========================================================================
  // 6. PROFIL PENGGUNA
  // =========================================================================
  function renderProfil() {
    const user = Store.getCurrentUser();
    const db = Store.getDB();
    const unit = db.UNIT_KERJA.find(u => u.id === user?.unit_id);
    const role = APP_CONFIG.ROLES[user?.role];

    document.getElementById('main-content').innerHTML = `
      <div class="max-w-2xl space-y-4">
        <h1 class="text-lg font-bold text-slate-800">Profil Pengguna</h1>
        <div class="card-esakip p-6 flex items-center gap-4">
          <div class="w-14 h-14 rounded-2xl bg-[#dce6fb] text-[#2b4fa8] font-extrabold text-lg flex items-center justify-center">
            ${UI.esc(UI.initials(user?.nama))}
          </div>
          <div>
            <div class="text-base font-bold text-slate-800">${UI.esc(user?.nama)}</div>
            <div class="text-xs font-semibold text-[#2b4fa8]">@${UI.esc(user?.username)} · ${UI.esc(role?.label || user?.role)}</div>
            <div class="text-xs text-slate-500 mt-0.5">Unit Kerja: ${UI.esc(unit?.nama || '-')}</div>
          </div>
        </div>
      </div>
    `;
  }

  return {
    renderPejabat,
    openPejabatModal,
    savePejabat,
    renderUnitKerja,
    openUnitModal,
    saveUnit,
    renderMasterPeriode,
    openPeriodeModal,
    savePeriode,
    renderAkun,
    setAkunTab,
    openUserModal,
    saveUser,
    renderPengaturan,
    savePengaturan,
    saveGasEndpoint,
    resetDemo,
    renderProfil
  };
})();
