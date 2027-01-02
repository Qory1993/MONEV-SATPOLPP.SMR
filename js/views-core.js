/**
 * Modul Kinerja Inti E-MONEV SATPOL PP SMR
 * Mencakup: Struktur Kinerja, Master Indikator, Target & PJ,
 * Input Realisasi & Bukti Dukung, Verifikasi, Evaluasi, dan Pelaporan.
 */
window.ViewsCore = (() => {
  const localState = {
    strukturTab: 'TUJUAN',
    masterJenisFilter: 'ALL',
    masterSearch: '',
    realFilterStatus: 'ALL',
    verifFilter: 'QUEUE',
    lapTab: 'IKU_IKK',
    lapOnlyVerified: false,
    lapUnit: '',
    lapPJ: ''
  };

  function canManageMaster() {
    return Store.hasRole('ADMIN', 'SUBBAG_PROGRAM');
  }

  function canVerify() {
    return Store.hasRole('SUBBAG_PROGRAM', 'ADMIN');
  }

  // =========================================================================
  // 1. MASTER STRUKTUR KINERJA (Tujuan, Sasaran, Program, Kegiatan, Subkegiatan)
  // =========================================================================
  function renderStruktur() {
    const db = Store.getDB();
    const canEdit = canManageMaster();
    const tabs = [
      { key: 'TUJUAN', label: 'Tujuan', count: db.TUJUAN.length },
      { key: 'SASARAN', label: 'Sasaran', count: db.SASARAN.length },
      { key: 'PROGRAM', label: 'Program', count: db.PROGRAM.length },
      { key: 'KEGIATAN', label: 'Kegiatan', count: db.KEGIATAN.length },
      { key: 'SUBKEGIATAN', label: 'Subkegiatan', count: db.SUBKEGIATAN.length }
    ];
    const t = localState.strukturTab;
    const rows = db[t] || [];

    const parentLabel = (row) => {
      if (t === 'SASARAN') {
        const p = db.TUJUAN.find(x => x.id === row.tujuan_id);
        return p ? `${p.kode} · ${p.nama}` : '-';
      }
      if (t === 'PROGRAM') {
        const p = db.SASARAN.find(x => x.id === row.sasaran_id);
        return p ? `${p.kode} · ${p.nama}` : '-';
      }
      if (t === 'KEGIATAN') {
        const p = db.PROGRAM.find(x => x.id === row.program_id);
        return p ? `${p.kode} · ${p.nama}` : '-';
      }
      if (t === 'SUBKEGIATAN') {
        const p = db.KEGIATAN.find(x => x.id === row.kegiatan_id);
        return p ? `${p.kode} · ${p.nama}` : '-';
      }
      return row.dokumen_sumber || '-';
    };

    const unitName = (unitId) => db.UNIT_KERJA.find(u => u.id === unitId)?.singkatan || '-';

    document.getElementById('main-content').innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-lg font-bold text-slate-800">Master Struktur Kinerja</h1>
            <p class="text-xs text-slate-500">Pengelolaan Tujuan, Sasaran, Program, Kegiatan, dan Subkegiatan sesuai dokumen kinerja berlaku.</p>
          </div>
          ${ExcelIO.tombol('struktur')}
          ${canEdit ? `
            <button type="button" onclick="ViewsCore.openStrukturModal('${t}')" class="px-4 py-2 rounded-xl bg-[#2b4fa8] hover:bg-[#22408c] text-white text-xs font-semibold shadow-2xs transition">
              + Tambah ${tabs.find(x => x.key === t)?.label}
            </button>
          ` : ''}
        </div>

        <div class="card-esakip overflow-hidden">
          <div class="px-5 pt-3 border-b border-slate-100 flex items-center gap-6 overflow-x-auto">
            ${tabs.map(tb => `
              <button type="button" onclick="ViewsCore.setStrukturTab('${tb.key}')" class="tab-btn ${t === tb.key ? 'active' : ''}">
                ${tb.label} <span class="ml-1 text-[11px] px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600">${tb.count}</span>
              </button>
            `).join('')}
          </div>

          <div class="overflow-x-auto">
            <table class="w-full table-clean">
              <thead>
                <tr>
                  <th class="w-32">Kode</th>
                  <th>Uraian ${tabs.find(x => x.key === t)?.label}</th>
                  <th>${t === 'TUJUAN' ? 'Dokumen Sumber' : 'Induk Relasi'}</th>
                  ${['PROGRAM', 'KEGIATAN', 'SUBKEGIATAN'].includes(t) ? '<th>Unit Pengampu</th>' : ''}
                  <th class="w-28 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${rows.length ? rows.map(r => `
                  <tr>
                    <td class="font-mono text-xs font-bold text-[#2b4fa8]">${UI.esc(r.kode)}</td>
                    <td class="font-medium text-slate-800">${UI.esc(r.nama)}</td>
                    <td class="text-xs text-slate-500">${UI.esc(parentLabel(r))}</td>
                    ${['PROGRAM', 'KEGIATAN', 'SUBKEGIATAN'].includes(t) ? `<td class="text-xs font-semibold text-slate-600">${UI.esc(unitName(r.unit_id))}</td>` : ''}
                    <td class="text-center whitespace-nowrap">
                      ${canEdit ? `
                        <button type="button" onclick="ViewsCore.openStrukturModal('${t}', '${r.id}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#2b4fa8] hover:bg-blue-50">Edit</button>
                        <button type="button" onclick="ViewsCore.deleteStruktur('${t}', '${r.id}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50">Hapus</button>
                      ` : '<span class="text-xs text-slate-400">Read-only</span>'}
                    </td>
                  </tr>
                `).join('') : `<tr><td colspan="5" class="py-10 text-center text-xs text-slate-400">Belum ada data pada tab ini.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function setStrukturTab(tab) {
    localState.strukturTab = tab;
    renderStruktur();
  }

  function openStrukturModal(type, id = null) {
    const db = Store.getDB();
    const item = id ? db[type].find(x => x.id === id) : {};
    let relField = '';
    if (type === 'TUJUAN') {
      relField = `<div><label class="block text-xs font-semibold text-slate-600 mb-1">Dokumen Sumber</label><input id="st-doc" value="${UI.esc(item?.dokumen_sumber || 'Renstra / PK Satpol PP')}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/></div>`;
    } else {
      const parentMap = {
        SASARAN: { key: 'tujuan_id', list: db.TUJUAN, label: 'Tujuan Induk' },
        PROGRAM: { key: 'sasaran_id', list: db.SASARAN, label: 'Sasaran Induk' },
        KEGIATAN: { key: 'program_id', list: db.PROGRAM, label: 'Program Induk' },
        SUBKEGIATAN: { key: 'kegiatan_id', list: db.KEGIATAN, label: 'Kegiatan Induk' }
      }[type];
      relField = `
        <div>
          <label class="block text-xs font-semibold text-slate-600 mb-1">${parentMap.label}</label>
          <select id="st-parent" data-key="${parentMap.key}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
            ${parentMap.list.map(p => `<option value="${p.id}" ${item?.[parentMap.key] === p.id ? 'selected' : ''}>${UI.esc(p.kode)} — ${UI.esc(p.nama)}</option>`).join('')}
          </select>
        </div>
      `;
    }

    const unitField = ['PROGRAM', 'KEGIATAN', 'SUBKEGIATAN'].includes(type) ? `
      <div>
        <label class="block text-xs font-semibold text-slate-600 mb-1">Unit Pengampu</label>
        <select id="st-unit" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
          <option value="">- Pilih Unit -</option>
          ${db.UNIT_KERJA.map(u => `<option value="${u.id}" ${item?.unit_id === u.id ? 'selected' : ''}>${UI.esc(u.nama)}</option>`).join('')}
        </select>
      </div>
    ` : '';

    UI.openModal({
      title: `${id ? 'Edit' : 'Tambah'} ${type}`,
      body: `
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Kode</label>
            <input id="st-kode" value="${UI.esc(item?.kode || '')}" placeholder="Mis. 1.05.02" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Nama / Uraian</label>
            <textarea id="st-nama" rows="3" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">${UI.esc(item?.nama || '')}</textarea>
          </div>
          ${relField}
          ${unitField}
        </div>
      `,
      footer: `
        <button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100">Batal</button>
        <button type="button" onclick="ViewsCore.saveStruktur('${type}', '${id || ''}')" class="px-4 py-2 rounded-xl bg-[#2b4fa8] hover:bg-[#22408c] text-white text-xs font-semibold">Simpan</button>
      `
    });
  }

  async function saveStruktur(type, id) {
    const kode = document.getElementById('st-kode').value.trim();
    const nama = document.getElementById('st-nama').value.trim();
    if (!kode || !nama) return UI.toast('Kode dan Nama wajib diisi.', 'warning');

    const payload = { type, id, kode, nama, aktif: true };
    if (type === 'TUJUAN') {
      payload.dokumen_sumber = document.getElementById('st-doc')?.value.trim() || '';
    } else {
      const parentEl = document.getElementById('st-parent');
      payload[parentEl.dataset.key] = parentEl.value;
    }
    const unitEl = document.getElementById('st-unit');
    if (unitEl) payload.unit_id = unitEl.value;

    try {
      await Store.mutate(`save-struktur-${type}`, 'saveStruktur', payload, (state) => {
        const list = state[type];
        if (id) {
          const idx = list.findIndex(x => x.id === id);
          if (idx >= 0) list[idx] = { ...list[idx], ...payload, id };
        } else {
          const newId = Store.uid(type.slice(0, 3));
          list.push({ ...payload, id: newId });
        }
        Store.logAudit(id ? 'UPDATE' : 'CREATE', type, id || kode, `${id ? 'Memperbarui' : 'Menambah'} ${type} ${kode} - ${nama}`);
      });
      UI.closeModal();
      UI.toast('Data struktur kinerja berhasil disimpan.', 'success');
      renderStruktur();
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  async function deleteStruktur(type, id) {
    if (!confirm('Hapus item struktur ini?')) return;
    try {
      await Store.mutate(`del-struktur-${id}`, 'deleteStruktur', { type, id }, (state) => {
        state[type] = state[type].filter(x => x.id !== id);
        Store.logAudit('DELETE', type, id, `Menghapus ${type} ID ${id}`);
      });
      UI.toast('Item struktur dihapus.', 'success');
      renderStruktur();
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  // =========================================================================
  // 2. MASTER INDIKATOR (IKU Tujuan, IKU Sasaran, IKK, Program, Kegiatan, Subkegiatan)
  // =========================================================================
  function renderMasterIndikator() {
    const db = Store.getDB();
    const canEdit = canManageMaster();
    const q = localState.masterSearch.toLowerCase();

    const list = (db.MASTER_INDIKATOR || []).filter(ind => {
      if (localState.masterJenisFilter !== 'ALL' && ind.jenis !== localState.masterJenisFilter) return false;
      if (q && !(ind.kode.toLowerCase().includes(q) || ind.nama.toLowerCase().includes(q))) return false;
      return true;
    });

    document.getElementById('main-content').innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-lg font-bold text-slate-800">Master Indikator Kinerja</h1>
            <p class="text-xs text-slate-500">Master indikator dikelola Subbagian Program; PJ memilih dari master dan tidak membuat indikator baru.</p>
          </div>
          ${ExcelIO.tombol('indikator')}
          ${canEdit ? `
            <button type="button" onclick="ViewsCore.openIndikatorModal()" class="px-4 py-2 rounded-xl bg-[#2b4fa8] hover:bg-[#22408c] text-white text-xs font-semibold transition">
              + Tambah Master Indikator
            </button>
          ` : ''}
        </div>

        <div class="card-esakip p-4 flex flex-wrap items-center gap-3">
          <input type="text" value="${UI.esc(localState.masterSearch)}" oninput="ViewsCore.setMasterSearch(this.value)" placeholder="Cari kode atau nama indikator..."
            class="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#2b4fa8]" />
          <select onchange="ViewsCore.setMasterJenis(this.value)" class="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white">
            <option value="ALL">Semua Klasifikasi</option>
            ${APP_CONFIG.JENIS_INDIKATOR.map(j => `<option value="${j.code}" ${localState.masterJenisFilter === j.code ? 'selected' : ''}>${UI.esc(j.label)}</option>`).join('')}
          </select>
        </div>

        <div class="card-esakip overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full table-clean">
              <thead>
                <tr>
                  <th>Kode &amp; Jenis</th>
                  <th>Nama Indikator &amp; Objek Melekat</th>
                  <th>Satuan</th>
                  <th>Metode Hitung</th>
                  <th>PJ Aktif</th>
                  <th class="text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${list.length ? list.map(ind => {
                  const pjRel = Store.getActivePJRecord(ind.id);
                  const pj = pjRel ? db.PEJABAT.find(p => p.id === pjRel.pejabat_id) : null;
                  const met = APP_CONFIG.METODE_HITUNG.find(m => m.code === ind.metode_hitung);
                  return `
                    <tr>
                      <td class="whitespace-nowrap">
                        <div class="font-mono text-xs font-bold text-[#2b4fa8]">${UI.esc(ind.kode)}</div>
                        <div class="mt-1">${UI.jenisBadge(ind.jenis)}</div>
                      </td>
                      <td>
                        <div class="font-semibold text-slate-800">${UI.esc(ind.nama)}</div>
                        <div class="text-[11px] text-slate-500 mt-0.5">Melekat: ${UI.esc(Store.getObjectName(ind))}</div>
                        ${ind.dokumen_kinerja ? `<div class="text-[11px] text-slate-400">Sumber: ${UI.esc(ind.dokumen_kinerja)}</div>` : ''}
                      </td>
                      <td class="text-xs font-semibold text-slate-700 whitespace-nowrap">${UI.esc(ind.satuan)}</td>
                      <td class="text-xs text-slate-600">
                        <div class="font-semibold text-slate-700">${UI.esc(met?.label || ind.metode_hitung)}</div>
                        <div class="text-[11px] text-slate-400">Desimal: ${ind.presisi_desimal ?? 2} · Batas: ${ind.batas_min ?? 0}–${ind.batas_max ?? '∞'}%</div>
                      </td>
                      <td class="text-xs">
                        ${pj ? `<span class="font-semibold text-slate-700">${UI.esc(pj.nama)}</span>` : `<span class="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-semibold">Belum ber-PJ</span>`}
                      </td>
                      <td class="text-center whitespace-nowrap">
                        <button type="button" onclick="ViewsCore.openIndikatorDetail('${ind.id}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100">Detail</button>
                        ${canEdit ? `<button type="button" onclick="ViewsCore.openIndikatorModal('${ind.id}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#2b4fa8] hover:bg-blue-50">Edit</button>` : ''}
                      </td>
                    </tr>
                  `;
                }).join('') : `<tr><td colspan="6" class="py-10 text-center text-xs text-slate-400">Tidak ada indikator yang sesuai filter.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function setMasterSearch(v) {
    localState.masterSearch = v;
    renderMasterIndikator();
  }

  function setMasterJenis(v) {
    localState.masterJenisFilter = v;
    renderMasterIndikator();
  }

  function buildObjekOptions(jenis, selectedId = '') {
    const db = Store.getDB();
    if (jenis === 'IKK') return '<option value="">Berdiri Sendiri (Tidak melekat pada hierarki)</option>';
    const map = {
      IKU_TUJUAN: db.TUJUAN,
      IKU_SASARAN: db.SASARAN,
      IKU: db.TUJUAN,
      IKD: db.SASARAN,
      PROGRAM: db.PROGRAM,
      KEGIATAN: db.KEGIATAN,
      SUBKEGIATAN: db.SUBKEGIATAN
    };
    const items = map[jenis] || [];
    return items.map(x => `<option value="${x.id}" ${x.id === selectedId ? 'selected' : ''}>${UI.esc(x.kode)} — ${UI.esc(x.nama)}</option>`).join('');
  }

  // Kode otomatis: sama dengan kode induknya; IKK diberi nomor urut IKK.01
  function buatKodeIndikator(jenis, objekId, id) {
    const db = Store.getDB();
    if (jenis === 'IKK') {
      const no = db.MASTER_INDIKATOR.filter(x => x.id !== id)
        .reduce((m, x) => Math.max(m, Number((String(x.kode).match(/^ikk\.(\d+)$/i) || [])[1] || 0)), 0) + 1;
      return `IKK.${String(no).padStart(2, '0')}`;
    }
    const daftar = { IKU_TUJUAN: db.TUJUAN, IKU_SASARAN: db.SASARAN, PROGRAM: db.PROGRAM, KEGIATAN: db.KEGIATAN, SUBKEGIATAN: db.SUBKEGIATAN }[jenis] || [];
    return String(daftar.find(x => x.id === objekId)?.kode || '').trim();
  }

  function isiKodeIndikator() {
    const el = document.getElementById('mi-kode');
    const jenis = document.getElementById('mi-jenis').value;
    const objek = jenis === 'IKK' ? '' : document.getElementById('mi-objek').value;
    const id = el.dataset.id;
    const lama = Store.getDB().MASTER_INDIKATOR.find(x => x.id === id);
    // indikator lama tetap memakai kodenya selama klasifikasi dan induk tidak diubah
    const tetap = lama && Store.normalizeJenisIndikator(lama) === jenis && (lama.objek_id || '') === objek;
    el.value = tetap ? lama.kode : buatKodeIndikator(jenis, objek, id);
  }

  function onIndikatorJenisChange() {
    const jenis = document.getElementById('mi-jenis').value;
    const objEl = document.getElementById('mi-objek');
    objEl.innerHTML = buildObjekOptions(jenis, '');
    objEl.disabled = jenis === 'IKK';
    isiKodeIndikator();
  }

  function openIndikatorModal(id = null) {
    const db = Store.getDB();
    const rawInd = id ? db.MASTER_INDIKATOR.find(x => x.id === id) : null;
    const ind = rawInd ? { ...rawInd, jenis: Store.normalizeJenisIndikator(rawInd, db) } : {
      kode: '', nama: '', jenis: 'IKU_TUJUAN', objek_id: '', satuan: '%',
      metode_hitung: 'MAXIMIZE', presisi_desimal: 2, batas_min: 0, batas_max: 100,
      aturan_pembulatan: 'round', definisi: '', sumber_data: '', dokumen_kinerja: '', keterangan: ''
    };

    UI.openModal({
      title: id ? `Edit Master Indikator (${ind.kode})` : 'Tambah Master Indikator',
      maxWidth: 'max-w-3xl',
      body: `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Kode Indikator (otomatis)</label>
            <input id="mi-kode" data-id="${UI.esc(id || '')}" value="${UI.esc(ind.kode)}" readonly placeholder="Terisi otomatis" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm"/>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Klasifikasi Indikator *</label>
            <select id="mi-jenis" onchange="ViewsCore.onIndikatorJenisChange()" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
              ${APP_CONFIG.JENIS_INDIKATOR.map(j => `<option value="${j.code}" ${ind.jenis === j.code ? 'selected' : ''}>${UI.esc(j.label)}</option>`).join('')}
            </select>
          </div>
          <div class="md:col-span-2">
            <label class="block text-xs font-semibold text-slate-600 mb-1">Melekat pada Objek Kinerja (IKK berdiri sendiri)</label>
            <select id="mi-objek" onchange="ViewsCore.isiKodeIndikator()" ${ind.jenis === 'IKK' ? 'disabled' : ''} class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
              ${buildObjekOptions(ind.jenis, ind.objek_id)}
            </select>
          </div>
          <div class="md:col-span-2">
            <label class="block text-xs font-semibold text-slate-600 mb-1">Nama Indikator *</label>
            <input id="mi-nama" value="${UI.esc(ind.nama)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Satuan *</label>
            <input id="mi-satuan" value="${UI.esc(ind.satuan)}" placeholder="%, Laporan, Kasus, Menit, Dokumen" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Metode Perhitungan</label>
            <select id="mi-metode" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
              ${APP_CONFIG.METODE_HITUNG.map(m => `<option value="${m.code}" ${ind.metode_hitung === m.code ? 'selected' : ''}>${UI.esc(m.label)}</option>`).join('')}
            </select>
          </div>
          <div class="grid grid-cols-3 gap-2">
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Desimal</label>
              <input id="mi-desimal" type="number" min="0" max="4" value="${ind.presisi_desimal ?? 2}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Min (%)</label>
              <input id="mi-min" type="number" value="${ind.batas_min ?? 0}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Maks (%)</label>
              <input id="mi-max" type="number" value="${ind.batas_max ?? 100}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Aturan Pembulatan</label>
            <select id="mi-round" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
              <option value="round" ${ind.aturan_pembulatan === 'round' ? 'selected' : ''}>Pembulatan Standar (Round)</option>
              <option value="floor" ${ind.aturan_pembulatan === 'floor' ? 'selected' : ''}>Bulatkan ke Bawah (Floor)</option>
              <option value="ceil" ${ind.aturan_pembulatan === 'ceil' ? 'selected' : ''}>Bulatkan ke Atas (Ceil)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Sumber Data</label>
            <input id="mi-sumber" value="${UI.esc(ind.sumber_data || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Dokumen Kinerja Rujukan</label>
            <input id="mi-dok" value="${UI.esc(ind.dokumen_kinerja || '')}" placeholder="Mis. PK 2026 / DPA 2026" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
          </div>
          <div class="md:col-span-2">
            <label class="block text-xs font-semibold text-slate-600 mb-1">Definisi Operasional</label>
            <textarea id="mi-definisi" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">${UI.esc(ind.definisi || '')}</textarea>
          </div>
          <div class="md:col-span-2">
            <label class="block text-xs font-semibold text-slate-600 mb-1">Keterangan Tambahan</label>
            <input id="mi-ket" value="${UI.esc(ind.keterangan || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
          </div>
        </div>
      `,
      footer: `
        <button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100">Batal</button>
        <button type="button" onclick="ViewsCore.saveIndikator('${id || ''}')" class="px-4 py-2 rounded-xl bg-[#2b4fa8] hover:bg-[#22408c] text-white text-xs font-semibold">Simpan Indikator</button>
      `
    });
    if (!id) isiKodeIndikator();
  }

  async function saveIndikator(id) {
    const db = Store.getDB();
    const kode = document.getElementById('mi-kode').value.trim();
    const jenis = document.getElementById('mi-jenis').value;
    const objek_id = jenis === 'IKK' ? '' : document.getElementById('mi-objek').value;
    const nama = document.getElementById('mi-nama').value.trim();
    const satuan = document.getElementById('mi-satuan').value.trim();
    const metode_hitung = document.getElementById('mi-metode').value;
    const presisi_desimal = Number(document.getElementById('mi-desimal').value || 2);
    const batas_min = document.getElementById('mi-min').value === '' ? null : Number(document.getElementById('mi-min').value);
    const batas_max = document.getElementById('mi-max').value === '' ? null : Number(document.getElementById('mi-max').value);
    const aturan_pembulatan = document.getElementById('mi-round').value;
    const sumber_data = document.getElementById('mi-sumber').value.trim();
    const dokumen_kinerja = document.getElementById('mi-dok').value.trim();
    const definisi = document.getElementById('mi-definisi').value.trim();
    const keterangan = document.getElementById('mi-ket').value.trim();

    if (!kode || !nama || !satuan) return UI.toast('Kode, Nama, dan Satuan wajib diisi.', 'warning');

    // MST-06: Cegah duplikasi kode atau nama persis sama pada jenis & objek yang sama
    const dupKode = db.MASTER_INDIKATOR.find(x => x.id !== id && x.kode.toLowerCase() === kode.toLowerCase());
    if (dupKode && jenis === 'IKK') return UI.toast(`Kode indikator "${kode}" sudah digunakan oleh indikator lain.`, 'error');
    const dupNama = db.MASTER_INDIKATOR.find(x => x.id !== id && x.jenis === jenis && x.objek_id === objek_id && x.nama.toLowerCase() === nama.toLowerCase());
    if (dupNama) return UI.toast('Indikator serupa sudah tercatat pada objek kinerja ini (mencegah duplikasi ganda).', 'error');

    const payload = {
      id, kode, jenis, objek_id, nama, satuan, metode_hitung,
      presisi_desimal, batas_min, batas_max, aturan_pembulatan,
      sumber_data, dokumen_kinerja, definisi, keterangan, aktif: true
    };

    try {
      await Store.mutate(`save-ind-${id || kode}`, 'saveMasterIndikator', payload, (state) => {
        const user = Store.getCurrentUser();
        if (id) {
          const idx = state.MASTER_INDIKATOR.findIndex(x => x.id === id);
          if (idx >= 0) {
            const old = state.MASTER_INDIKATOR[idx];
            const riwayat = Array.isArray(old.riwayat) ? [...old.riwayat] : [];
            const changeNote = old.metode_hitung !== metode_hitung
              ? `Perubahan metode hitung (${old.metode_hitung} → ${metode_hitung}) & pembaruan master`
              : 'Pembaruan data master indikator';
            riwayat.unshift({ waktu: Store.nowISO(), oleh: user?.nama || 'System', ringkasan: changeNote });
            state.MASTER_INDIKATOR[idx] = { ...old, ...payload, id, riwayat };
          }
        } else {
          const newId = Store.uid('IND');
          state.MASTER_INDIKATOR.push({
            ...payload,
            id: newId,
            riwayat: [{ waktu: Store.nowISO(), oleh: user?.nama || 'System', ringkasan: 'Pembuatan master indikator baru' }]
          });
        }
        Store.logAudit(id ? 'UPDATE' : 'CREATE', 'MASTER_INDIKATOR', id || kode, `${id ? 'Memperbarui' : 'Menambah'} indikator ${kode}`);
      });
      UI.closeModal();
      UI.toast('Master indikator berhasil disimpan.', 'success');
      renderMasterIndikator();
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  function openIndikatorDetail(id) {
    const db = Store.getDB();
    const ind = db.MASTER_INDIKATOR.find(x => x.id === id);
    if (!ind) return;
    const met = APP_CONFIG.METODE_HITUNG.find(m => m.code === ind.metode_hitung);
    const pjHistory = db.PENANGGUNG_JAWAB.filter(p => p.indikator_id === ind.id);

    UI.openModal({
      title: `Detail Indikator · ${ind.kode}`,
      maxWidth: 'max-w-2xl',
      body: `
        <div class="space-y-4">
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
            <div class="flex items-center gap-2">${UI.jenisBadge(ind.jenis)} <span class="font-mono text-xs font-bold text-[#2b4fa8]">${UI.esc(ind.kode)}</span></div>
            <div class="text-sm font-bold text-slate-800">${UI.esc(ind.nama)}</div>
            <div class="text-xs text-slate-600">Melekat pada: <strong>${UI.esc(Store.getObjectName(ind))}</strong></div>
          </div>
          <div class="grid grid-cols-2 gap-3 text-xs">
            <div class="p-3 rounded-xl border border-slate-100"><span class="text-slate-400 block">Satuan</span><strong>${UI.esc(ind.satuan)}</strong></div>
            <div class="p-3 rounded-xl border border-slate-100"><span class="text-slate-400 block">Metode Hitung</span><strong>${UI.esc(met?.label || ind.metode_hitung)}</strong><div class="text-[11px] text-slate-400">${UI.esc(met?.desc || '')}</div></div>
            <div class="p-3 rounded-xl border border-slate-100"><span class="text-slate-400 block">Sumber Data</span><strong>${UI.esc(ind.sumber_data || '-')}</strong></div>
            <div class="p-3 rounded-xl border border-slate-100"><span class="text-slate-400 block">Dokumen Rujukan</span><strong>${UI.esc(ind.dokumen_kinerja || '-')}</strong></div>
          </div>
          <div class="text-xs">
            <div class="font-bold text-slate-700 mb-1">Definisi Operasional</div>
            <p class="text-slate-600">${UI.esc(ind.definisi || '-')}</p>
          </div>
          <div class="text-xs">
            <div class="font-bold text-slate-700 mb-1.5">Riwayat Penetapan PJ</div>
            ${pjHistory.length ? pjHistory.map(p => {
              const pjb = db.PEJABAT.find(x => x.id === p.pejabat_id);
              return `<div class="py-1.5 border-b border-slate-100 flex justify-between"><span>${UI.esc(pjb?.nama || '-')} (${p.aktif ? 'Aktif' : 'Nonaktif'})</span><span class="text-slate-400">${UI.esc(p.mulai_berlaku)} s.d. ${UI.esc(p.selesai_berlaku || 'Sekarang')}</span></div>`;
            }).join('') : '<div class="text-slate-400">Belum ada riwayat PJ.</div>'}
          </div>
          <div class="text-xs">
            <div class="font-bold text-slate-700 mb-1.5">Riwayat Perubahan Master (MST-07)</div>
            ${(ind.riwayat || []).length ? ind.riwayat.map(rw => `
              <div class="py-1.5 border-b border-slate-100 flex justify-between gap-2">
                <span>${UI.esc(rw.ringkasan)} — <em>${UI.esc(rw.oleh)}</em></span>
                <span class="text-slate-400 shrink-0">${UI.formatDateTime(rw.waktu)}</span>
              </div>
            `).join('') : '<div class="text-slate-400">Belum ada riwayat perubahan.</div>'}
          </div>
        </div>
      `,
      footer: `<button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700">Tutup</button>`
    });
  }

  // =========================================================================
  // 3. TARGET, PERIODE & PENETAPAN PJ
  // =========================================================================
  function renderTargetPJ() {
    const db = Store.getDB();
    const tahun = App.state.tahun;
    const periodeId = App.state.periodeId;
    const periodeObj = db.PERIODE.find(p => p.id === periodeId);
    const canEdit = canManageMaster();

    document.getElementById('main-content').innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-lg font-bold text-slate-800">Target Kinerja &amp; Penetapan PJ</h1>
            <p class="text-xs text-slate-500">Periode aktif: <strong>${UI.esc(periodeObj?.nama || '-')} ${tahun}</strong> · Penetapan PJ dilakukan sesuai SK/penugasan instansi (Eselon I–IV).</p>
          </div>
          ${ExcelIO.tombol('target')}
        </div>

        <div class="card-esakip overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full table-clean">
              <thead>
                <tr>
                  <th>Indikator</th>
                  <th>Satuan</th>
                  <th>Penanggung Jawab (PJ)</th>
                  <th class="text-right">Target Periodik</th>
                  <th class="text-right">Target Tahunan</th>
                  <th class="text-center">Status Penetapan</th>
                  <th class="text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${(db.MASTER_INDIKATOR || []).map(ind => {
                  const pjRel = Store.getActivePJRecord(ind.id);
                  const pj = pjRel ? db.PEJABAT.find(p => p.id === pjRel.pejabat_id) : null;
                  const unit = pjRel ? db.UNIT_KERJA.find(u => u.id === pjRel.unit_id) : null;
                  const tgt = db.TARGET_INDIKATOR.find(t => t.indikator_id === ind.id && t.tahun === tahun && t.periode_id === periodeId);
                  const warnPJ = !pj;
                  const warnTgt = !tgt || tgt.target_nilai === '' || tgt.target_nilai === null;

                  return `
                    <tr>
                      <td>
                        <div class="flex items-center gap-2">${UI.jenisBadge(ind.jenis)} <span class="font-mono text-xs font-bold text-[#2b4fa8]">${UI.esc(ind.kode)}</span></div>
                        <div class="font-semibold text-slate-800 mt-1">${UI.esc(ind.nama)}</div>
                      </td>
                      <td class="text-xs font-medium">${UI.esc(ind.satuan)}</td>
                      <td class="text-xs">
                        ${pj ? `
                          <div class="font-semibold text-slate-800">${UI.esc(pj.nama)}</div>
                          <div class="text-[11px] text-slate-500">${UI.esc(pj.jenjang)} · ${UI.esc(unit?.singkatan || '-')}</div>
                        ` : `<span class="text-rose-600 font-semibold">Belum ditetapkan</span>`}
                      </td>
                      <td class="text-right font-bold text-slate-800">${tgt ? Calc.formatAngka(tgt.target_nilai) : '-'}</td>
                      <td class="text-right text-slate-600">${tgt ? Calc.formatAngka(tgt.target_tahunan) : '-'}</td>
                      <td class="text-center">
                        ${!warnPJ && !warnTgt
                          ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Lengkap</span>`
                          : `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">${warnPJ && warnTgt ? 'PJ & Target Kosong' : warnPJ ? 'Belum Ada PJ' : 'Target Kosong'}</span>`}
                      </td>
                      <td class="text-center whitespace-nowrap">
                        ${canEdit ? `
                          <button type="button" onclick="ViewsCore.openSetPJModal('${ind.id}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#2b4fa8] hover:bg-blue-50">Atur PJ</button>
                          <button type="button" onclick="ViewsCore.openSetTargetModal('${ind.id}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold text-emerald-700 hover:bg-emerald-50">Atur Target</button>
                        ` : '<span class="text-xs text-slate-400">Read-only</span>'}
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

  function openSetPJModal(indikatorId) {
    const db = Store.getDB();
    const ind = db.MASTER_INDIKATOR.find(x => x.id === indikatorId);
    const activePJ = Store.getActivePJRecord(indikatorId);
    const history = db.PENANGGUNG_JAWAB.filter(p => p.indikator_id === indikatorId);

    UI.openModal({
      title: `Penetapan PJ · ${ind?.kode}`,
      body: `
        <div class="space-y-4">
          <div class="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs font-semibold text-slate-700">${UI.esc(ind?.nama)}</div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Pilih Pejabat Penanggung Jawab *</label>
            <select id="pj-pejabat" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
              <option value="">-- Pilih Pejabat --</option>
              ${db.PEJABAT.filter(p => p.aktif !== false).map(p => {
                const u = db.UNIT_KERJA.find(x => x.id === p.unit_id);
                return `<option value="${p.id}" ${activePJ?.pejabat_id === p.id ? 'selected' : ''}>${UI.esc(p.nama)} — ${UI.esc(p.jabatan)} (${UI.esc(p.jenjang)} · ${UI.esc(u?.singkatan || '')})</option>`;
              }).join('')}
            </select>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Tanggal Mulai Berlaku</label>
              <input id="pj-mulai" type="date" value="${new Date().toISOString().slice(0, 10)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Dasar Penugasan / Catatan</label>
              <input id="pj-catatan" value="${UI.esc(activePJ?.catatan || '')}" placeholder="Mis. SK Penetapan PJ" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
            </div>
          </div>
          <div class="pt-2 border-t border-slate-100">
            <div class="text-xs font-bold text-slate-700 mb-1.5">Riwayat Penugasan PJ (PJ-04)</div>
            <div class="space-y-1 max-h-36 overflow-y-auto text-xs">
              ${history.length ? history.map(h => {
                const pjb = db.PEJABAT.find(x => x.id === h.pejabat_id);
                return `<div class="flex justify-between py-1 border-b border-slate-100"><span><strong>${UI.esc(pjb?.nama || '-')}</strong> ${h.aktif ? '<span class="text-emerald-600">(Aktif)</span>' : '<span class="text-slate-400">(Riwayat)</span>'}</span><span class="text-slate-400">${UI.esc(h.mulai_berlaku)} – ${UI.esc(h.selesai_berlaku || 'Sekarang')}</span></div>`;
              }).join('') : '<div class="text-slate-400">Belum ada riwayat penugasan.</div>'}
            </div>
          </div>
        </div>
      `,
      footer: `
        <button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Batal</button>
        <button type="button" onclick="ViewsCore.savePJ('${indikatorId}')" class="px-4 py-2 rounded-xl bg-[#2b4fa8] text-white text-xs font-semibold">Simpan Penetapan PJ</button>
      `
    });
  }

  async function savePJ(indikatorId) {
    const pejabatId = document.getElementById('pj-pejabat').value;
    const mulai = document.getElementById('pj-mulai').value || new Date().toISOString().slice(0, 10);
    const catatan = document.getElementById('pj-catatan').value.trim();
    if (!pejabatId) return UI.toast('Silakan pilih pejabat PJ.', 'warning');

    try {
      await Store.mutate(`set-pj-${indikatorId}`, 'assignPJ', { indikator_id: indikatorId, pejabat_id: pejabatId, mulai_berlaku: mulai, catatan }, (state) => {
        const pejabat = state.PEJABAT.find(p => p.id === pejabatId);
        state.PENANGGUNG_JAWAB.forEach(p => {
          if (p.indikator_id === indikatorId && p.aktif) {
            p.aktif = false;
            p.selesai_berlaku = mulai;
          }
        });
        state.PENANGGUNG_JAWAB.push({
          id: Store.uid('PJ'),
          indikator_id: indikatorId,
          pejabat_id: pejabatId,
          unit_id: pejabat?.unit_id || '',
          mulai_berlaku: mulai,
          selesai_berlaku: '',
          aktif: true,
          catatan
        });
        Store.logAudit('ASSIGN_PJ', 'PENANGGUNG_JAWAB', indikatorId, `Menetapkan PJ ${pejabat?.nama} untuk indikator ${indikatorId}`);
      });
      UI.closeModal();
      UI.toast('Penanggung jawab indikator berhasil diperbarui.', 'success');
      renderTargetPJ();
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  function openSetTargetModal(indikatorId) {
    const db = Store.getDB();
    const tahun = App.state.tahun;
    const periodeId = App.state.periodeId;
    const periodeObj = db.PERIODE.find(p => p.id === periodeId);
    const ind = db.MASTER_INDIKATOR.find(x => x.id === indikatorId);
    const tgt = db.TARGET_INDIKATOR.find(t => t.indikator_id === indikatorId && t.tahun === tahun && t.periode_id === periodeId);

    UI.openModal({
      title: `Atur Target · ${ind?.kode} (${periodeObj?.nama} ${tahun})`,
      body: `
        <div class="space-y-3">
          <div class="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
            <div class="font-bold text-slate-800">${UI.esc(ind?.nama)}</div>
            <div class="text-slate-500 mt-0.5">Satuan: <strong>${UI.esc(ind?.satuan)}</strong> · Metode: <strong>${UI.esc(ind?.metode_hitung)}</strong></div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Target Periode (${UI.esc(periodeObj?.nama)}) *</label>
              <input id="tg-nilai" type="number" step="any" value="${tgt?.target_nilai ?? ''}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Target Tahunan (${tahun})</label>
              <input id="tg-tahunan" type="number" step="any" value="${tgt?.target_tahunan ?? ''}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Keterangan Target</label>
            <input id="tg-ket" value="${UI.esc(tgt?.keterangan || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
          </div>
        </div>
      `,
      footer: `
        <button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Batal</button>
        <button type="button" onclick="ViewsCore.saveTarget('${indikatorId}')" class="px-4 py-2 rounded-xl bg-[#2b4fa8] text-white text-xs font-semibold">Simpan Target</button>
      `
    });
  }

  async function saveTarget(indikatorId) {
    const valRaw = document.getElementById('tg-nilai').value;
    const thnRaw = document.getElementById('tg-tahunan').value;
    const keterangan = document.getElementById('tg-ket').value.trim();
    if (valRaw === '') return UI.toast('Target periode wajib diisi.', 'warning');

    const tahun = App.state.tahun;
    const periodeId = App.state.periodeId;
    const target_nilai = Number(valRaw);
    const target_tahunan = thnRaw === '' ? target_nilai : Number(thnRaw);

    try {
      await Store.mutate(`set-tgt-${indikatorId}-${periodeId}`, 'saveTarget', { indikator_id: indikatorId, tahun, periode_id: periodeId, target_nilai, target_tahunan, keterangan }, (state) => {
        const idx = state.TARGET_INDIKATOR.findIndex(t => t.indikator_id === indikatorId && t.tahun === tahun && t.periode_id === periodeId);
        if (idx >= 0) {
          state.TARGET_INDIKATOR[idx] = { ...state.TARGET_INDIKATOR[idx], target_nilai, target_tahunan, keterangan };
        } else {
          state.TARGET_INDIKATOR.push({ id: Store.uid('TGT'), indikator_id: indikatorId, tahun, periode_id: periodeId, target_nilai, target_tahunan, keterangan });
        }
        Store.logAudit('SET_TARGET', 'TARGET_INDIKATOR', indikatorId, `Menetapkan target ${target_nilai} pada periode ${periodeId}`);
      });
      UI.closeModal();
      UI.toast('Target indikator berhasil disimpan.', 'success');
      renderTargetPJ();
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  // =========================================================================
  // 4. PENGUKURAN (INPUT REALISASI & BUKTI DUKUNG)
  // =========================================================================
  function renderRealisasi() {
    const db = Store.getDB();
    const tahun = App.state.tahun;
    const periodeId = App.state.periodeId;
    const periodeObj = db.PERIODE.find(p => p.id === periodeId);
    const user = Store.getCurrentUser();

    const myIndicators = (db.MASTER_INDIKATOR || []).filter(ind => {
      if (user?.role === 'PIMPINAN') return true;
      return Store.canAccessIndicatorForInput(ind);
    });

    const rows = myIndicators.map(ind => {
      const pjRel = Store.getActivePJRecord(ind.id);
      const pj = pjRel ? db.PEJABAT.find(p => p.id === pjRel.pejabat_id) : null;
      const target = db.TARGET_INDIKATOR.find(t => t.indikator_id === ind.id && t.tahun === tahun && t.periode_id === periodeId);
      const real = db.REALISASI_INDIKATOR.find(r => r.indikator_id === ind.id && r.tahun === tahun && r.periode_id === periodeId);
      const docs = real
        ? db.DOKUMEN_PENDUKUNG.filter(d => d.realisasi_id === real.id)
        : db.DOKUMEN_PENDUKUNG.filter(d => d.indikator_id === ind.id && d.tahun === tahun && d.periode_id === periodeId);
      const hasil = Calc.hitungCapaian(ind, target?.target_nilai, real?.realisasi_nilai);
      const status = real?.status || 'Belum Dilaporkan';
      return { ind, pj, target, real, docs, hasil, status };
    }).filter(r => localState.realFilterStatus === 'ALL' || r.status === localState.realFilterStatus);

    document.getElementById('main-content').innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-lg font-bold text-slate-800">Input Realisasi &amp; Bukti Dukung</h1>
            <p class="text-xs text-slate-500">Periode: <strong>${UI.esc(periodeObj?.nama || '-')} ${tahun}</strong> · Tenggat: <strong>${UI.formatDate(periodeObj?.tenggat)}</strong></p>
          </div>
          <div class="flex flex-wrap gap-2">
          <button type="button" onclick="ExcelIO.eksporPengukuran('${localState.realFilterStatus}')" class="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50">Unduh Excel</button>
          <select onchange="ViewsCore.setRealFilter(this.value)" class="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700">
            <option value="ALL">Semua Status</option>
            <option value="Belum Dilaporkan" ${localState.realFilterStatus === 'Belum Dilaporkan' ? 'selected' : ''}>Belum Dilaporkan</option>
            <option value="Draft" ${localState.realFilterStatus === 'Draft' ? 'selected' : ''}>Draft</option>
            <option value="Menunggu Verifikasi" ${localState.realFilterStatus === 'Menunggu Verifikasi' ? 'selected' : ''}>Menunggu Verifikasi</option>
            <option value="Dikembalikan untuk Perbaikan" ${localState.realFilterStatus === 'Dikembalikan untuk Perbaikan' ? 'selected' : ''}>Dikembalikan</option>
            <option value="Terverifikasi" ${localState.realFilterStatus === 'Terverifikasi' ? 'selected' : ''}>Terverifikasi</option>
          </select>
          </div>
        </div>

        <div class="card-esakip overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full table-clean">
              <thead>
                <tr>
                  <th>Indikator &amp; PJ</th>
                  <th class="text-right">Target</th>
                  <th class="text-right">Realisasi</th>
                  <th class="text-right">Capaian</th>
                  <th class="text-center">Bukti Dukung</th>
                  <th class="text-center">Status &amp; Catatan</th>
                  <th class="text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${rows.length ? rows.map(r => {
                  const locked = r.status === 'Terverifikasi';
                  const canInput = user?.role !== 'PIMPINAN';
                  return `
                    <tr>
                      <td>
                        <div class="flex items-center gap-2">${UI.jenisBadge(r.ind.jenis)} <span class="font-mono text-xs font-bold text-[#2b4fa8]">${UI.esc(r.ind.kode)}</span></div>
                        <div class="font-semibold text-slate-800 mt-1">${UI.esc(r.ind.nama)}</div>
                        <div class="text-[11px] text-slate-500 mt-0.5">PJ: ${UI.esc(r.pj?.nama || 'Belum ditetapkan')} · Satuan: ${UI.esc(r.ind.satuan)}</div>
                      </td>
                      <td class="text-right font-semibold text-slate-700 whitespace-nowrap">${r.target ? Calc.formatAngka(r.target.target_nilai) : '-'}</td>
                      <td class="text-right font-bold text-slate-900 whitespace-nowrap">${r.real ? Calc.formatAngka(r.real.realisasi_nilai) : '-'}</td>
                      <td class="text-right whitespace-nowrap">
                        ${r.hasil.computable
                          ? `<span class="font-bold text-slate-800">${r.hasil.capaian.toFixed(2)}%</span><div class="text-[10.5px] text-slate-400">${UI.esc(r.hasil.predikat.label)}</div>`
                          : `<span class="text-[11px] text-slate-400">${UI.esc(r.hasil.statusKhusus)}</span>`}
                      </td>
                      <td class="text-center">
                        <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${r.docs.length ? 'bg-blue-50 text-[#2b4fa8]' : 'bg-slate-100 text-slate-500'}">
                          ${r.docs.length} File
                        </span>
                      </td>
                      <td class="text-center">
                        ${UI.statusBadge(r.status)}
                        ${r.real?.catatan_verifikator ? `<div class="text-[11px] text-rose-600 mt-1 max-w-[200px] mx-auto">${UI.esc(r.real.catatan_verifikator)}</div>` : ''}
                      </td>
                      <td class="text-center whitespace-nowrap">
                        ${canInput && !locked ? `
                          <button type="button" onclick="ViewsCore.openRealisasiModal('${r.ind.id}')" class="px-3 py-1.5 rounded-xl bg-[#2b4fa8] hover:bg-[#22408c] text-white text-xs font-semibold transition">
                            ${r.real ? (r.status === 'Dikembalikan untuk Perbaikan' ? 'Perbaiki' : 'Ubah / Kirim') : 'Input'}
                          </button>
                        ` : `
                          <button type="button" onclick="ViewsCore.openRealisasiModal('${r.ind.id}', true)" class="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                            Lihat
                          </button>
                        `}
                      </td>
                    </tr>
                  `;
                }).join('') : `<tr><td colspan="7" class="py-10 text-center text-xs text-slate-400">Tidak ada indikator yang sesuai filter/kewenangan Anda.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function setRealFilter(val) {
    localState.realFilterStatus = val;
    renderRealisasi();
  }

  let tempUploadedFiles = [];

  function openRealisasiModal(indikatorId, readOnly = false) {
    const db = Store.getDB();
    const tahun = App.state.tahun;
    const periodeId = App.state.periodeId;
    const periodeObj = db.PERIODE.find(p => p.id === periodeId);
    const ind = db.MASTER_INDIKATOR.find(x => x.id === indikatorId);
    const target = db.TARGET_INDIKATOR.find(t => t.indikator_id === indikatorId && t.tahun === tahun && t.periode_id === periodeId);
    const real = db.REALISASI_INDIKATOR.find(r => r.indikator_id === indikatorId && r.tahun === tahun && r.periode_id === periodeId);
    const docs = real
      ? db.DOKUMEN_PENDUKUNG.filter(d => d.realisasi_id === real.id)
      : db.DOKUMEN_PENDUKUNG.filter(d => d.indikator_id === indikatorId && d.tahun === tahun && d.periode_id === periodeId);

    tempUploadedFiles = [];
    const met = APP_CONFIG.METODE_HITUNG.find(m => m.code === ind.metode_hitung);

    UI.openModal({
      title: `${readOnly ? 'Detail' : 'Input'} Realisasi · ${ind.kode}`,
      maxWidth: 'max-w-2xl',
      body: `
        <div class="space-y-4">
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">${UI.jenisBadge(ind.jenis)} <span class="font-mono text-xs font-bold text-[#2b4fa8]">${UI.esc(ind.kode)}</span></div>
              ${UI.statusBadge(real?.status || 'Belum Dilaporkan')}
            </div>
            <div class="text-sm font-bold text-slate-800">${UI.esc(ind.nama)}</div>
            <div class="text-xs text-slate-500">
              Periode: <strong>${UI.esc(periodeObj?.nama)} ${tahun}</strong> · Target: <strong>${target ? Calc.formatAngka(target.target_nilai) : 'Belum ditetapkan'} ${UI.esc(ind.satuan)}</strong>
            </div>
            <div class="text-[11px] text-slate-400">Rumus: ${UI.esc(met?.label || ind.metode_hitung)} (${UI.esc(met?.desc || '')})</div>
          </div>

          ${real?.catatan_verifikator ? `
            <div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              <div class="font-bold mb-0.5">Catatan Verifikator:</div>
              <div>${UI.esc(real.catatan_verifikator)}</div>
            </div>
          ` : ''}

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Nilai Realisasi (${UI.esc(ind.satuan)}) *</label>
              <input id="rl-nilai" type="number" step="any" ${readOnly ? 'disabled' : ''} value="${real?.realisasi_nilai ?? ''}"
                oninput="ViewsCore.previewCapaian('${indikatorId}')"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Simulasi Capaian Otomatis</label>
              <div id="rl-preview" class="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-700">-</div>
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Keterangan / Penjelasan Capaian</label>
            <textarea id="rl-ket" rows="2" ${readOnly ? 'disabled' : ''} class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">${UI.esc(real?.keterangan || '')}</textarea>
          </div>

          <div class="border-t border-slate-100 pt-3 space-y-2.5">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-slate-700">Bukti Dukung (${docs.length} tersimpan)</span>
              <span class="text-[11px] text-slate-400">Format: PDF, XLSX, DOCX, JPG, PNG (Maks ${db.PENGATURAN?.max_upload_mb || 10} MB)</span>
            </div>

            ${!readOnly ? `
              <input id="rl-files" type="file" multiple accept=".pdf,.xlsx,.docx,.jpg,.jpeg,.png" onchange="ViewsCore.handleFileSelect(this)"
                class="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-[#2b4fa8] hover:file:bg-blue-100"/>
              <div id="rl-staged-files" class="space-y-1 text-xs"></div>
            ` : ''}

            <div id="rl-existing-docs" class="space-y-1.5">
              ${docs.length ? docs.map(d => `
                <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                  <div class="min-w-0">
                    <div class="font-semibold text-slate-700 truncate">${UI.esc(d.nama_file)}</div>
                    <div class="text-[11px] text-slate-400">${UI.esc(d.tipe_file?.toUpperCase())} · ${UI.formatBytes(d.ukuran_bytes)} · ${UI.formatDateTime(d.uploaded_at)}</div>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    ${d.drive_url && d.drive_url !== '#' ? `<a href="${UI.esc(d.drive_url)}" target="_blank" rel="noopener" class="text-[#2b4fa8] font-semibold hover:underline">Buka</a>` : `<span class="text-slate-400 text-[11px]">Arsip Lokal</span>`}
                    ${!readOnly ? `<button type="button" onclick="ViewsCore.removeExistingDoc('${d.id}', '${indikatorId}')" class="text-rose-600 font-semibold hover:underline">Hapus</button>` : ''}
                  </div>
                </div>
              `).join('') : '<div class="text-xs text-slate-400">Belum ada bukti dukung terunggah.</div>'}
            </div>
          </div>
        </div>
      `,
      footer: readOnly
        ? `<button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700">Tutup</button>`
        : `
          <button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Batal</button>
          <button type="button" onclick="ViewsCore.submitRealisasi('${indikatorId}', 'Draft')" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold">Simpan Draft</button>
          <button type="button" onclick="ViewsCore.submitRealisasi('${indikatorId}', 'Menunggu Verifikasi')" class="px-4 py-2 rounded-xl bg-[#2b4fa8] hover:bg-[#22408c] text-white text-xs font-semibold">Kirim untuk Verifikasi</button>
        `
    });
    previewCapaian(indikatorId);
  }

  function previewCapaian(indikatorId) {
    const db = Store.getDB();
    const ind = db.MASTER_INDIKATOR.find(x => x.id === indikatorId);
    const target = db.TARGET_INDIKATOR.find(t => t.indikator_id === indikatorId && t.tahun === App.state.tahun && t.periode_id === App.state.periodeId);
    const val = document.getElementById('rl-nilai')?.value;
    const hasil = Calc.hitungCapaian(ind, target?.target_nilai, val);
    const el = document.getElementById('rl-preview');
    if (!el) return;
    el.textContent = hasil.computable ? `${hasil.capaian.toFixed(2)}% (${hasil.predikat.label})` : hasil.statusKhusus;
  }

  async function handleFileSelect(input) {
    const db = Store.getDB();
    const maxBytes = (db.PENGATURAN?.max_upload_mb || APP_CONFIG.MAX_FILE_SIZE_MB) * 1024 * 1024;
    const files = Array.from(input.files || []);
    const valid = [];

    for (const f of files) {
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      if (!APP_CONFIG.ALLOWED_EXTENSIONS.includes(ext)) {
        UI.toast(`File "${f.name}" ditolak: tipe .${ext} tidak diizinkan.`, 'error');
        continue;
      }
      if (f.size > maxBytes) {
        UI.toast(`File "${f.name}" melebihi batas ${db.PENGATURAN?.max_upload_mb || 10} MB.`, 'error');
        continue;
      }
      const base64 = Store.isOnlineMode() ? await Store.fileToBase64(f) : '';
      valid.push({ name: f.name, ext, size: f.size, mimeType: f.type, base64 });
    }
    tempUploadedFiles = [...tempUploadedFiles, ...valid];
    const stagedEl = document.getElementById('rl-staged-files');
    if (stagedEl) {
      stagedEl.innerHTML = tempUploadedFiles.map((f, idx) => `
        <div class="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#2b4fa8]">
          <span>+ ${UI.esc(f.name)} (${UI.formatBytes(f.size)})</span>
          <button type="button" onclick="ViewsCore.removeStagedFile(${idx})" class="text-rose-600 font-bold">✕</button>
        </div>
      `).join('');
    }
    input.value = '';
  }

  function removeStagedFile(idx) {
    tempUploadedFiles.splice(idx, 1);
    const stagedEl = document.getElementById('rl-staged-files');
    if (stagedEl) {
      stagedEl.innerHTML = tempUploadedFiles.map((f, i) => `
        <div class="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#2b4fa8]">
          <span>+ ${UI.esc(f.name)} (${UI.formatBytes(f.size)})</span>
          <button type="button" onclick="ViewsCore.removeStagedFile(${i})" class="text-rose-600 font-bold">✕</button>
        </div>
      `).join('');
    }
  }

  async function removeExistingDoc(docId, indikatorId) {
    if (!confirm('Hapus bukti dukung ini?')) return;
    try {
      await Store.mutate(`del-doc-${docId}`, 'deleteDocument', { id: docId }, (state) => {
        state.DOKUMEN_PENDUKUNG = state.DOKUMEN_PENDUKUNG.filter(d => d.id !== docId);
        Store.logAudit('DELETE_DOC', 'DOKUMEN_PENDUKUNG', docId, `Menghapus dokumen pendukung ${docId}`);
      });
      UI.toast('Dokumen pendukung dihapus.', 'success');
      openRealisasiModal(indikatorId, false);
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  async function submitRealisasi(indikatorId, status) {
    const valRaw = document.getElementById('rl-nilai').value;
    const keterangan = document.getElementById('rl-ket').value.trim();
    if (valRaw === '') return UI.toast('Nilai realisasi wajib diisi.', 'warning');

    const db = Store.getDB();
    const tahun = App.state.tahun;
    const periodeId = App.state.periodeId;
    const existing = db.REALISASI_INDIKATOR.find(r => r.indikator_id === indikatorId && r.tahun === tahun && r.periode_id === periodeId);
    if (existing?.status === 'Terverifikasi') {
      return UI.toast('Data sudah Terverifikasi dan tidak dapat diubah langsung (VER-06).', 'error');
    }

    const existingDocs = existing
      ? db.DOKUMEN_PENDUKUNG.filter(d => d.realisasi_id === existing.id)
      : db.DOKUMEN_PENDUKUNG.filter(d => d.indikator_id === indikatorId && d.tahun === tahun && d.periode_id === periodeId);

    if (status === 'Menunggu Verifikasi' && existingDocs.length + tempUploadedFiles.length === 0) {
      if (!confirm('Belum ada bukti dukung yang dilampirkan. Tetap kirim untuk verifikasi?')) return;
    }

    const payload = {
      indikator_id: indikatorId,
      tahun,
      periode_id: periodeId,
      realisasi_nilai: Number(valRaw),
      keterangan,
      status,
      files: tempUploadedFiles
    };

    try {
      await Store.mutate(`save-real-${indikatorId}-${periodeId}`, 'submitRealisasi', payload, (state) => {
        const user = Store.getCurrentUser();
        const pjRel = Store.getActivePJRecord(indikatorId);
        let realId = existing?.id;

        if (existing) {
          const targetObj = state.REALISASI_INDIKATOR.find(r => r.id === existing.id);
          targetObj.realisasi_nilai = payload.realisasi_nilai;
          targetObj.keterangan = keterangan;
          targetObj.status = status;
          targetObj.input_by = user?.id || '';
          if (status === 'Menunggu Verifikasi') {
            targetObj.submitted_at = Store.nowISO();
          }
        } else {
          realId = Store.uid('REAL');
          state.REALISASI_INDIKATOR.push({
            id: realId,
            indikator_id: indikatorId,
            tahun,
            periode_id: periodeId,
            realisasi_nilai: payload.realisasi_nilai,
            keterangan,
            status,
            input_by: user?.id || '',
            pj_id: pjRel?.pejabat_id || '',
            submitted_at: status === 'Menunggu Verifikasi' ? Store.nowISO() : '',
            verified_by: '',
            verified_at: '',
            catatan_verifikator: ''
          });
        }

        tempUploadedFiles.forEach(f => {
          state.DOKUMEN_PENDUKUNG.push({
            id: Store.uid('DOK'),
            realisasi_id: realId,
            indikator_id: indikatorId,
            tahun,
            periode_id: periodeId,
            nama_file: f.name,
            tipe_file: f.ext,
            ukuran_bytes: f.size,
            drive_file_id: 'local-' + Store.uid('FILE'),
            drive_url: '#',
            uploaded_by: user?.id || '',
            uploaded_at: Store.nowISO(),
            keterangan: 'Bukti dukung realisasi'
          });
        });

        Store.logAudit(status === 'Draft' ? 'SAVE_DRAFT' : 'SUBMIT_REALISASI', 'REALISASI_INDIKATOR', realId, `${status} realisasi indikator ${indikatorId} = ${payload.realisasi_nilai}`);
      });
      tempUploadedFiles = [];
      UI.closeModal();
      UI.toast(status === 'Draft' ? 'Draft realisasi tersimpan.' : 'Realisasi berhasil dikirim ke antrean verifikasi.', 'success');
      renderRealisasi();
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  // =========================================================================
  // 5. VERIFIKASI & KOREKSI TERCATAT (VER-01..VER-06)
  // =========================================================================
  function renderVerifikasi() {
    const db = Store.getDB();
    const tahun = App.state.tahun;
    const periodeId = App.state.periodeId;
    const allowed = canVerify();

    const list = db.REALISASI_INDIKATOR.filter(r => r.tahun === tahun && r.periode_id === periodeId).filter(r => {
      if (localState.verifFilter === 'QUEUE') return r.status === 'Menunggu Verifikasi' || r.status === 'Dikirim';
      if (localState.verifFilter === 'RETURNED') return r.status === 'Dikembalikan untuk Perbaikan';
      if (localState.verifFilter === 'VERIFIED') return r.status === 'Terverifikasi';
      return true;
    });

    document.getElementById('main-content').innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-lg font-bold text-slate-800">Verifikasi Realisasi &amp; Bukti Dukung</h1>
            <p class="text-xs text-slate-500">Data resmi laporan dan dashboard berasal dari realisasi berstatus Terverifikasi.</p>
          </div>
          <div class="flex items-center gap-2">
            ${[
              ['QUEUE', 'Antrean Verifikasi'],
              ['RETURNED', 'Dikembalikan'],
              ['VERIFIED', 'Terverifikasi'],
              ['ALL', 'Semua']
            ].map(([k, l]) => `
              <button type="button" onclick="ViewsCore.setVerifFilter('${k}')"
                class="px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${localState.verifFilter === k ? 'bg-[#2b4fa8] text-white border-[#2b4fa8]' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}">
                ${l}
              </button>
            `).join('')}
          </div>
        </div>

        <div class="card-esakip overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full table-clean">
              <thead>
                <tr>
                  <th>Indikator &amp; PJ</th>
                  <th class="text-right">Target</th>
                  <th class="text-right">Realisasi</th>
                  <th class="text-right">Capaian</th>
                  <th class="text-center">Bukti Dukung</th>
                  <th class="text-center">Status</th>
                  <th class="text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${list.length ? list.map(r => {
                  const ind = db.MASTER_INDIKATOR.find(i => i.id === r.indikator_id);
                  if (!ind) return '';
                  const pj = db.PEJABAT.find(p => p.id === r.pj_id);
                  const tgt = db.TARGET_INDIKATOR.find(t => t.indikator_id === ind.id && t.tahun === tahun && t.periode_id === periodeId);
                  const docs = db.DOKUMEN_PENDUKUNG.filter(d => d.realisasi_id === r.id);
                  const hasil = Calc.hitungCapaian(ind, tgt?.target_nilai, r.realisasi_nilai);
                  return `
                    <tr>
                      <td>
                        <div class="font-mono text-xs font-bold text-[#2b4fa8]">${UI.esc(ind.kode)}</div>
                        <div class="font-semibold text-slate-800">${UI.esc(ind.nama)}</div>
                        <div class="text-[11px] text-slate-500">PJ: ${UI.esc(pj?.nama || '-')} · Dikirim: ${UI.formatDateTime(r.submitted_at)}</div>
                      </td>
                      <td class="text-right font-semibold">${tgt ? Calc.formatAngka(tgt.target_nilai) : '-'} ${UI.esc(ind.satuan)}</td>
                      <td class="text-right font-bold text-slate-900">${Calc.formatAngka(r.realisasi_nilai)} ${UI.esc(ind.satuan)}</td>
                      <td class="text-right font-bold text-slate-800">${hasil.computable ? hasil.capaian.toFixed(2) + '%' : '-'}</td>
                      <td class="text-center">
                        ${docs.length ? docs.map(d => `<div class="text-[11px] text-[#2b4fa8] truncate max-w-[160px] mx-auto">${UI.esc(d.nama_file)}</div>`).join('') : '<span class="text-xs text-rose-500">Kosong</span>'}
                      </td>
                      <td class="text-center">${UI.statusBadge(r.status)}</td>
                      <td class="text-center whitespace-nowrap">
                        ${allowed ? (
                          r.status === 'Terverifikasi'
                            ? `<button type="button" onclick="ViewsCore.openKoreksiModal('${r.id}')" class="px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100">Koreksi Tercatat</button> <button type="button" onclick="ViewsCore.batalkanVerifikasi('${r.id}')" class="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 text-xs font-semibold hover:bg-rose-50">Batalkan Verifikasi</button>`
                            : `<button type="button" onclick="ViewsCore.openVerifikasiModal('${r.id}')" class="px-3 py-1.5 rounded-xl bg-[#2b4fa8] hover:bg-[#22408c] text-white text-xs font-semibold">Periksa</button>`
                        ) : '<span class="text-xs text-slate-400">Khusus Verifikator</span>'}
                      </td>
                    </tr>
                  `;
                }).join('') : `<tr><td colspan="7" class="py-10 text-center text-xs text-slate-400">Tidak ada data pada filter ini.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function setVerifFilter(f) {
    localState.verifFilter = f;
    renderVerifikasi();
  }

  function openVerifikasiModal(realId) {
    const db = Store.getDB();
    const r = db.REALISASI_INDIKATOR.find(x => x.id === realId);
    const ind = db.MASTER_INDIKATOR.find(i => i.id === r.indikator_id);
    const tgt = db.TARGET_INDIKATOR.find(t => t.indikator_id === ind.id && t.tahun === r.tahun && t.periode_id === r.periode_id);
    const docs = db.DOKUMEN_PENDUKUNG.filter(d => d.realisasi_id === r.id);
    const history = db.RIWAYAT_VERIFIKASI.filter(v => v.realisasi_id === r.id);
    const hasil = Calc.hitungCapaian(ind, tgt?.target_nilai, r.realisasi_nilai);

    UI.openModal({
      title: `Pemeriksaan Verifikasi · ${ind?.kode}`,
      maxWidth: 'max-w-2xl',
      body: `
        <div class="space-y-4">
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
            <div class="text-sm font-bold text-slate-800">${UI.esc(ind?.nama)}</div>
            <div class="grid grid-cols-3 gap-2 pt-2 text-xs">
              <div><span class="text-slate-400 block">Target</span><strong>${tgt ? Calc.formatAngka(tgt.target_nilai) : '-'} ${UI.esc(ind?.satuan)}</strong></div>
              <div><span class="text-slate-400 block">Realisasi</span><strong>${Calc.formatAngka(r.realisasi_nilai)} ${UI.esc(ind?.satuan)}</strong></div>
              <div><span class="text-slate-400 block">Capaian</span><strong>${hasil.computable ? hasil.capaian.toFixed(2) + '%' : hasil.statusKhusus}</strong></div>
            </div>
            <div class="text-xs text-slate-600 pt-2"><strong>Keterangan Penginput:</strong> ${UI.esc(r.keterangan || '-')}</div>
          </div>

          <div>
            <div class="text-xs font-bold text-slate-700 mb-1.5">Bukti Dukung Terlampir (${docs.length})</div>
            <div class="space-y-1.5">
              ${docs.length ? docs.map(d => `
                <div class="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 text-xs">
                  <span>${UI.esc(d.nama_file)} <span class="text-slate-400">(${UI.formatBytes(d.ukuran_bytes)})</span></span>
                  ${d.drive_url && d.drive_url !== '#' ? `<a href="${UI.esc(d.drive_url)}" target="_blank" rel="noopener" class="text-[#2b4fa8] font-semibold hover:underline">Buka Drive</a>` : '<span class="text-slate-400">Demo File</span>'}
                </div>
              `).join('') : '<div class="text-xs text-rose-600 bg-rose-50 p-3 rounded-xl border border-rose-200">Tidak ada bukti dukung terlampir.</div>'}
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Catatan Verifikator (wajib diisi jika dikembalikan)</label>
            <textarea id="vf-catatan" rows="2" placeholder="Tuliskan catatan verifikasi atau instruksi perbaikan..." class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">${UI.esc(r.catatan_verifikator || '')}</textarea>
          </div>

          ${history.length ? `
            <div class="border-t border-slate-100 pt-3 text-xs">
              <div class="font-bold text-slate-700 mb-1">Riwayat Verifikasi</div>
              ${history.map(h => `<div class="py-1 border-b border-slate-100 flex justify-between"><span>${UI.esc(h.status)} · ${UI.esc(h.catatan || '-')}</span><span class="text-slate-400">${UI.esc(h.verifikator_nama)} (${UI.formatDateTime(h.waktu)})</span></div>`).join('')}
            </div>
          ` : ''}
        </div>
      `,
      footer: `
        <button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Tutup</button>
        <button type="button" onclick="ViewsCore.processVerifikasi('${r.id}', 'Dikembalikan untuk Perbaikan')" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold">Kembalikan untuk Perbaikan</button>
        <button type="button" onclick="ViewsCore.processVerifikasi('${r.id}', 'Terverifikasi')" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">Setujui / Verifikasi</button>
      `
    });
  }

  async function processVerifikasi(realId, decision) {
    const catatan = document.getElementById('vf-catatan').value.trim();
    if (decision === 'Dikembalikan untuk Perbaikan' && !catatan) {
      return UI.toast('Mohon isi catatan perbaikan saat mengembalikan data.', 'warning');
    }

    try {
      await Store.mutate(`verif-${realId}`, 'verifyRealisasi', { realisasi_id: realId, status: decision, catatan }, (state) => {
        const user = Store.getCurrentUser();
        const r = state.REALISASI_INDIKATOR.find(x => x.id === realId);
        if (!r) throw new Error('Data realisasi tidak ditemukan.');
        r.status = decision;
        r.verified_by = user?.id || '';
        r.verified_at = Store.nowISO();
        r.catatan_verifikator = catatan;

        state.RIWAYAT_VERIFIKASI.unshift({
          id: Store.uid('VER'),
          realisasi_id: realId,
          status: decision,
          verifikator_id: user?.id || '',
          verifikator_nama: user?.nama || 'Verifikator',
          waktu: Store.nowISO(),
          catatan
        });

        Store.logAudit(
          decision === 'Terverifikasi' ? 'VERIFIKASI_SETUJU' : 'VERIFIKASI_KEMBALIKAN',
          'REALISASI_INDIKATOR',
          realId,
          `${decision} untuk realisasi ${realId}. Catatan: ${catatan || '-'}`
        );
      });
      UI.closeModal();
      UI.toast(`Status realisasi diperbarui menjadi "${decision}".`, 'success');
      renderVerifikasi();
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  async function batalkanVerifikasi(realId) {
    const catatan = (prompt('Alasan membatalkan verifikasi (wajib diisi):') || '').trim();
    if (!catatan) return;
    const decision = 'Dikembalikan untuk Perbaikan';
    try {
      await Store.mutate(`verif-${realId}`, 'verifyRealisasi', { realisasi_id: realId, status: decision, catatan }, (state) => {
        const r = state.REALISASI_INDIKATOR.find(x => x.id === realId);
        r.status = decision;
        r.catatan_verifikator = catatan;
      });
      UI.toast('Verifikasi dibatalkan. Data dapat diperbaiki lagi.', 'success');
      App.navigate(App.state.route);
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  function openKoreksiModal(realId) {
    const db = Store.getDB();
    const r = db.REALISASI_INDIKATOR.find(x => x.id === realId);
    const ind = db.MASTER_INDIKATOR.find(i => i.id === r.indikator_id);

    UI.openModal({
      title: `Koreksi Data Terverifikasi · ${ind?.kode}`,
      body: `
        <div class="space-y-3">
          <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
            Data berstatus <strong>Terverifikasi</strong> tidak dapat diubah diam-diam (VER-06). Setiap koreksi wajib disertai alasan resmi dan dicatat di Riwayat Verifikasi &amp; Audit Log.
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Nilai Realisasi Terkoreksi (${UI.esc(ind?.satuan)})</label>
            <input id="kr-nilai" type="number" step="any" value="${r.realisasi_nilai}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Alasan Koreksi Resmi *</label>
            <textarea id="kr-alasan" rows="2" placeholder="Mis. Penyesuaian angka setelah rekonsiliasi data akhir bulan..." class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"></textarea>
          </div>
        </div>
      `,
      footer: `
        <button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Batal</button>
        <button type="button" onclick="ViewsCore.submitKoreksi('${realId}')" class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold">Simpan Koreksi Tercatat</button>
      `
    });
  }

  async function submitKoreksi(realId) {
    const nilaiRaw = document.getElementById('kr-nilai').value;
    const alasan = document.getElementById('kr-alasan').value.trim();
    if (nilaiRaw === '' || !alasan) return UI.toast('Nilai baru dan alasan koreksi wajib diisi.', 'warning');

    try {
      await Store.mutate(`koreksi-${realId}`, 'correctVerified', { realisasi_id: realId, realisasi_nilai: Number(nilaiRaw), alasan }, (state) => {
        const user = Store.getCurrentUser();
        const r = state.REALISASI_INDIKATOR.find(x => x.id === realId);
        const lama = r.realisasi_nilai;
        r.realisasi_nilai = Number(nilaiRaw);
        r.verified_by = user?.id || '';
        r.verified_at = Store.nowISO();
        r.catatan_verifikator = `Koreksi tercatat (${lama} → ${nilaiRaw}): ${alasan}`;

        state.RIWAYAT_VERIFIKASI.unshift({
          id: Store.uid('VER'),
          realisasi_id: realId,
          status: 'Koreksi Terverifikasi',
          verifikator_id: user?.id || '',
          verifikator_nama: user?.nama || 'Verifikator',
          waktu: Store.nowISO(),
          catatan: r.catatan_verifikator
        });
        Store.logAudit('KOREKSI_TERVERIFIKASI', 'REALISASI_INDIKATOR', realId, r.catatan_verifikator);
      });
      UI.closeModal();
      UI.toast('Koreksi tercatat berhasil disimpan.', 'success');
      renderVerifikasi();
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  // =========================================================================
  // 6. EVALUASI, KENDALA & TINDAK LANJUT (EVAL-01..EVAL-05)
  // =========================================================================
  function renderEvaluasi() {
    const db = Store.getDB();
    const tahun = App.state.tahun;
    const periodeId = App.state.periodeId;
    const canEdit = Store.hasRole('ADMIN', 'SUBBAG_PROGRAM', 'PJ_INDIKATOR');

    // EVAL-01: Indikator yang belum mencapai target
    const belumTercapai = db.MASTER_INDIKATOR.map(ind => {
      const tgt = db.TARGET_INDIKATOR.find(t => t.indikator_id === ind.id && t.tahun === tahun && t.periode_id === periodeId);
      const real = db.REALISASI_INDIKATOR.find(r => r.indikator_id === ind.id && r.tahun === tahun && r.periode_id === periodeId);
      const hasil = Calc.hitungCapaian(ind, tgt?.target_nilai, real?.realisasi_nilai);
      return { ind, tgt, real, hasil };
    }).filter(x => x.hasil.computable && !x.hasil.tercapai);

    const tlList = (db.KENDALA_TINDAKLANJUT || []).filter(k => k.tahun === tahun);
    const selesai = tlList.filter(k => k.status === 'Selesai').length;
    const pctTL = tlList.length ? Math.round((selesai / tlList.length) * 100) : 0;

    document.getElementById('main-content').innerHTML = `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-lg font-bold text-slate-800">Evaluasi, Kendala &amp; Tindak Lanjut</h1>
            <p class="text-xs text-slate-500">Pemantauan indikator belum mencapai target, pencatatan kendala, rekomendasi, dan progres tindak lanjut.</p>
          </div>
          ${canEdit ? `
            <button type="button" onclick="ViewsCore.openEvaluasiModal()" class="px-4 py-2 rounded-xl bg-[#2b4fa8] hover:bg-[#22408c] text-white text-xs font-semibold">
              + Catat Kendala &amp; Tindak Lanjut
            </button>
          ` : ''}
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="card-esakip p-4">
            <div class="text-xs text-slate-500">Indikator Belum Capai Target</div>
            <div class="text-2xl font-extrabold text-rose-600 mt-1">${belumTercapai.length} Indikator</div>
          </div>
          <div class="card-esakip p-4">
            <div class="text-xs text-slate-500">Total Catatan Tindak Lanjut (${tahun})</div>
            <div class="text-2xl font-extrabold text-slate-800 mt-1">${tlList.length} Item</div>
          </div>
          <div class="card-esakip p-4">
            <div class="text-xs text-slate-500">Progres Penyelesaian Tindak Lanjut</div>
            <div class="text-2xl font-extrabold text-emerald-600 mt-1">${pctTL}% (${selesai}/${tlList.length})</div>
          </div>
        </div>

        <!-- Penanda Indikator Belum Tercapai Target (EVAL-01) -->
        <div class="card-esakip p-5">
          <h2 class="text-sm font-bold text-slate-800 mb-3">Indikator Belum Mencapai Target pada Periode Aktif</h2>
          ${belumTercapai.length ? `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              ${belumTercapai.map(x => `
                <div class="p-3.5 rounded-xl border border-rose-200 bg-rose-50/40 flex items-start justify-between gap-3">
                  <div>
                    <div class="text-xs font-bold text-rose-700">${UI.esc(x.ind.kode)} · Capaian ${x.hasil.capaian.toFixed(2)}%</div>
                    <div class="text-xs font-semibold text-slate-800 mt-0.5">${UI.esc(x.ind.nama)}</div>
                    <div class="text-[11px] text-slate-500 mt-1">Target: ${Calc.formatAngka(x.tgt?.target_nilai)} · Realisasi: ${Calc.formatAngka(x.real?.realisasi_nilai)} ${UI.esc(x.ind.satuan)}</div>
                  </div>
                  ${canEdit ? `<button type="button" onclick="ViewsCore.openEvaluasiModal('', '${x.ind.id}')" class="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-[11px] font-semibold text-rose-700 shrink-0 hover:bg-rose-50">+ Tindak Lanjut</button>` : ''}
                </div>
              `).join('')}
            </div>
          ` : `<div class="text-xs text-emerald-600">Seluruh indikator yang sudah terisi realisasinya telah mencapai target.</div>`}
        </div>

        <!-- Tabel Tindak Lanjut -->
        <div class="card-esakip overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full table-clean">
              <thead>
                <tr>
                  <th>Indikator</th>
                  <th>Kendala</th>
                  <th>Rekomendasi &amp; Progres</th>
                  <th>PJ Tindak Lanjut &amp; Tenggat</th>
                  <th class="text-center">Status</th>
                  <th class="text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                ${tlList.length ? tlList.map(k => {
                  const ind = db.MASTER_INDIKATOR.find(i => i.id === k.indikator_id);
                  const pj = db.PEJABAT.find(p => p.id === k.pj_tl_pejabat_id);
                  const badge = k.status === 'Selesai'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : k.status === 'Dalam Proses'
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200';
                  return `
                    <tr>
                      <td>
                        <div class="font-mono text-xs font-bold text-[#2b4fa8]">${UI.esc(ind?.kode || '-')}</div>
                        <div class="font-semibold text-slate-800">${UI.esc(ind?.nama || '-')}</div>
                      </td>
                      <td class="text-xs text-slate-600">${UI.esc(k.kendala)}</td>
                      <td class="text-xs text-slate-600">
                        <div>${UI.esc(k.rekomendasi)}</div>
                        ${k.progres_catatan ? `<div class="text-[11px] text-slate-400 mt-1">Progres: ${UI.esc(k.progres_catatan)}</div>` : ''}
                      </td>
                      <td class="text-xs whitespace-nowrap">
                        <div class="font-semibold text-slate-700">${UI.esc(pj?.nama || '-')}</div>
                        <div class="text-[11px] text-slate-400">Tenggat: ${UI.formatDate(k.tenggat)}</div>
                      </td>
                      <td class="text-center"><span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge}">${UI.esc(k.status)}</span></td>
                      <td class="text-center whitespace-nowrap">
                        ${canEdit ? `<button type="button" onclick="ViewsCore.openEvaluasiModal('${k.id}')" class="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#2b4fa8] hover:bg-blue-50">Perbarui</button>` : '-'}
                      </td>
                    </tr>
                  `;
                }).join('') : `<tr><td colspan="6" class="py-10 text-center text-xs text-slate-400">Belum ada catatan kendala &amp; tindak lanjut.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function openEvaluasiModal(id = '', presetIndId = '') {
    const db = Store.getDB();
    const item = id ? db.KENDALA_TINDAKLANJUT.find(x => x.id === id) : {
      indikator_id: presetIndId || db.MASTER_INDIKATOR[0]?.id || '',
      kendala: '', rekomendasi: '', pj_tl_pejabat_id: '', tenggat: '', status: 'Belum Mulai', progres_catatan: ''
    };

    UI.openModal({
      title: id ? 'Perbarui Tindak Lanjut Evaluasi' : 'Catat Kendala & Tindak Lanjut',
      body: `
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Indikator Kinerja</label>
            <select id="ev-ind" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
              ${db.MASTER_INDIKATOR.map(i => `<option value="${i.id}" ${item.indikator_id === i.id ? 'selected' : ''}>${UI.esc(i.kode)} — ${UI.esc(i.nama)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Kendala yang Dihadapi *</label>
            <textarea id="ev-kendala" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">${UI.esc(item.kendala)}</textarea>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Rekomendasi / Rencana Tindak Lanjut *</label>
            <textarea id="ev-rekom" rows="2" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">${UI.esc(item.rekomendasi)}</textarea>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">PJ Tindak Lanjut</label>
              <select id="ev-pj" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                <option value="">- Pilih Pejabat -</option>
                ${db.PEJABAT.map(p => `<option value="${p.id}" ${item.pj_tl_pejabat_id === p.id ? 'selected' : ''}>${UI.esc(p.nama)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Tenggat</label>
              <input id="ev-tenggat" type="date" value="${UI.esc(item.tenggat || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">Status</label>
              <select id="ev-status" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
                ${APP_CONFIG.STATUS_TL.map(s => `<option value="${s}" ${item.status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">Catatan Progres Penyelesaian</label>
            <input id="ev-progres" value="${UI.esc(item.progres_catatan || '')}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"/>
          </div>
        </div>
      `,
      footer: `
        <button type="button" onclick="UI.closeModal()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600">Batal</button>
        <button type="button" onclick="ViewsCore.saveEvaluasi('${id}')" class="px-4 py-2 rounded-xl bg-[#2b4fa8] text-white text-xs font-semibold">Simpan</button>
      `
    });
  }

  async function saveEvaluasi(id) {
    const indikator_id = document.getElementById('ev-ind').value;
    const kendala = document.getElementById('ev-kendala').value.trim();
    const rekomendasi = document.getElementById('ev-rekom').value.trim();
    const pj_tl_pejabat_id = document.getElementById('ev-pj').value;
    const tenggat = document.getElementById('ev-tenggat').value;
    const status = document.getElementById('ev-status').value;
    const progres_catatan = document.getElementById('ev-progres').value.trim();
    if (!kendala || !rekomendasi) return UI.toast('Kendala dan rekomendasi wajib diisi.', 'warning');

    const payload = {
      id, indikator_id, tahun: App.state.tahun, periode_id: App.state.periodeId,
      kendala, rekomendasi, pj_tl_pejabat_id, tenggat, status, progres_catatan
    };

    try {
      await Store.mutate(`save-eval-${id || indikator_id}`, 'saveEvaluasi', payload, (state) => {
        if (id) {
          const idx = state.KENDALA_TINDAKLANJUT.findIndex(x => x.id === id);
          if (idx >= 0) state.KENDALA_TINDAKLANJUT[idx] = { ...state.KENDALA_TINDAKLANJUT[idx], ...payload, updated_at: Store.nowISO() };
        } else {
          state.KENDALA_TINDAKLANJUT.unshift({ ...payload, id: Store.uid('EVL'), updated_at: Store.nowISO() });
        }
        Store.logAudit(id ? 'UPDATE' : 'CREATE', 'KENDALA_TINDAKLANJUT', id || indikator_id, `Mencatat tindak lanjut (${status}) untuk ${indikator_id}`);
      });
      UI.closeModal();
      UI.toast('Evaluasi & tindak lanjut berhasil disimpan.', 'success');
      renderEvaluasi();
    } catch (e) {
      UI.toast(e.message, 'error');
    }
  }

  // =========================================================================
  // 7. PELAPORAN & EKSPOR EXCEL / PDF (REP-01..REP-06)
  // =========================================================================
  function getReportRows() {
    const db = Store.getDB();
    const tahun = App.state.tahun;
    const periodeId = App.state.periodeId;
    const allowedJenis = ['IKU_IKK', 'IKU_IKD_IKK'].includes(localState.lapTab)
      ? ['IKU_TUJUAN', 'IKU_SASARAN', 'IKU', 'IKD', 'IKK']
      : ['PROGRAM', 'KEGIATAN', 'SUBKEGIATAN'];

    return db.MASTER_INDIKATOR.filter(ind => allowedJenis.includes(ind.jenis)).map(ind => {
      const pjRel = Store.getActivePJRecord(ind.id);
      const pj = pjRel ? db.PEJABAT.find(p => p.id === pjRel.pejabat_id) : null;
      const unitId = Store.getIndicatorUnitId(ind);
      const unit = unitId ? db.UNIT_KERJA.find(u => u.id === unitId) : null;
      const tgt = db.TARGET_INDIKATOR.find(t => t.indikator_id === ind.id && t.tahun === tahun && t.periode_id === periodeId);
      const real = db.REALISASI_INDIKATOR.find(r => r.indikator_id === ind.id && r.tahun === tahun && r.periode_id === periodeId);
      const hasil = Calc.hitungCapaian(ind, tgt?.target_nilai, real?.realisasi_nilai);
      const status = real?.status || 'Belum Dilaporkan';
      return { ind, pj, unit, tgt, real, hasil, status };
    }).filter(r => {
      if (localState.lapOnlyVerified && r.status !== 'Terverifikasi') return false;
      if (localState.lapUnit && r.unit?.id !== localState.lapUnit) return false;
      if (localState.lapPJ && r.pj?.id !== localState.lapPJ) return false;
      return true;
    });
  }

  function renderPelaporan() {
    const db = Store.getDB();
    const tahun = App.state.tahun;
    const periodeObj = db.PERIODE.find(p => p.id === App.state.periodeId);
    const set = db.PENGATURAN || {};
    const rows = getReportRows();

    document.getElementById('main-content').innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3 no-print">
          <div>
            <h1 class="text-lg font-bold text-slate-800">Rekapitulasi &amp; Pelaporan Kinerja</h1>
            <p class="text-xs text-slate-500">Laporan terpisah antara IKU/IKK dan Program/Kegiatan/Subkegiatan, dengan pemisahan status verifikasi.</p>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" onclick="ViewsCore.exportExcel()" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">Ekspor Excel</button>
            <button type="button" onclick="window.print()" class="px-3.5 py-2 rounded-xl bg-[#2b4fa8] hover:bg-[#22408c] text-white text-xs font-semibold">Cetak / PDF</button>
          </div>
        </div>

        <div class="card-esakip p-4 flex flex-wrap items-center justify-between gap-3 no-print">
          <div class="flex items-center gap-5">
            <button type="button" onclick="ViewsCore.setLapFilter('lapTab', 'IKU_IKK')" class="tab-btn ${['IKU_IKK', 'IKU_IKD_IKK'].includes(localState.lapTab) ? 'active' : ''}">Rekap IKU &amp; IKK</button>
            <button type="button" onclick="ViewsCore.setLapFilter('lapTab', 'PRG_KEG_SUB')" class="tab-btn ${localState.lapTab === 'PRG_KEG_SUB' ? 'active' : ''}">Rekap Program, Kegiatan &amp; Subkegiatan</button>
          </div>
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <select onchange="ViewsCore.setLapFilter('lapUnit', this.value)" class="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white">
              <option value="">Semua Unit Kerja</option>
              ${db.UNIT_KERJA.map(u => `<option value="${u.id}" ${localState.lapUnit === u.id ? 'selected' : ''}>${UI.esc(u.singkatan)}</option>`).join('')}
            </select>
            <select onchange="ViewsCore.setLapFilter('lapPJ', this.value)" class="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white">
              <option value="">Semua PJ</option>
              ${db.PEJABAT.map(p => `<option value="${p.id}" ${localState.lapPJ === p.id ? 'selected' : ''}>${UI.esc(p.nama)}</option>`).join('')}
            </select>
            <label class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer font-medium">
              <input type="checkbox" ${localState.lapOnlyVerified ? 'checked' : ''} onchange="ViewsCore.setLapFilter('lapOnlyVerified', this.checked)"/>
              <span>Hanya Data Terverifikasi</span>
            </label>
          </div>
        </div>

        <!-- Printable Official Report Card -->
        <div class="card-esakip p-6 print-doc">
          <div class="flex items-center gap-4 border-b-2 border-slate-800 pb-3 mb-4">
            <img src="${UI.esc(Store.getSafeLogoUrl(set.logo_kop))}" alt="Logo KOP" class="w-14 h-14 object-contain shrink-0" />
            <div class="flex-1 text-center">
              <div class="text-xs font-bold uppercase tracking-wider text-slate-600">${UI.esc(set.nama_pemda)}</div>
              <div class="text-base font-extrabold uppercase text-slate-900">${UI.esc(set.nama_opd)}</div>
              <div class="text-[11px] text-slate-500">${UI.esc(set.alamat_opd)}</div>
            </div>
          </div>

          <div class="text-center mb-4">
            <div class="text-sm font-bold uppercase text-slate-900">
              ${['IKU_IKK', 'IKU_IKD_IKK'].includes(localState.lapTab) ? 'REKAPITULASI CAPAIAN IKU DAN IKK' : 'REKAPITULASI CAPAIAN INDIKATOR PROGRAM, KEGIATAN, DAN SUBKEGIATAN'}
            </div>
            <div class="text-xs text-slate-600">Periode: ${UI.esc(periodeObj?.nama || '-')} Tahun Anggaran ${tahun} · ${localState.lapOnlyVerified ? 'Data Terverifikasi Resmi' : 'Mencakup Seluruh Status (Terverifikasi & Belum Terverifikasi)'}</div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-xs">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Kode / Jenis</th>
                  <th>Indikator Kinerja</th>
                  <th>PJ / Unit</th>
                  <th>Satuan</th>
                  <th>Target</th>
                  <th>Realisasi</th>
                  <th>Capaian</th>
                  <th>Status Verifikasi</th>
                  <th>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                ${rows.length ? rows.map((r, idx) => `
                  <tr>
                    <td class="text-center">${idx + 1}</td>
                    <td class="font-mono whitespace-nowrap">${UI.esc(r.ind.kode)}<br><span class="text-[10px] text-slate-500">${UI.esc(APP_CONFIG.JENIS_INDIKATOR.find(j => j.code === r.ind.jenis)?.short || r.ind.jenis)}</span></td>
                    <td><strong>${UI.esc(r.ind.nama)}</strong><div class="text-[10.5px] text-slate-500">${UI.esc(Store.getObjectName(r.ind))}</div></td>
                    <td>${UI.esc(r.pj?.nama || '-')}<div class="text-[10.5px] text-slate-500">${UI.esc(r.unit?.singkatan || '-')}</div></td>
                    <td class="text-center">${UI.esc(r.ind.satuan)}</td>
                    <td class="text-right">${r.tgt ? Calc.formatAngka(r.tgt.target_nilai) : '-'}</td>
                    <td class="text-right font-semibold">${r.real ? Calc.formatAngka(r.real.realisasi_nilai) : '-'}</td>
                    <td class="text-right font-bold">${r.hasil.computable ? r.hasil.capaian.toFixed(2) + '%' : '-'}</td>
                    <td class="text-center">
                      <span class="font-semibold ${r.status === 'Terverifikasi' ? 'text-emerald-700' : 'text-amber-700'}">${UI.esc(r.status)}</span>
                    </td>
                    <td>${UI.esc(r.real?.keterangan || '-')}</td>
                  </tr>
                `).join('') : `<tr><td colspan="10" class="py-8 text-center text-slate-400">Tidak ada data untuk ditampilkan.</td></tr>`}
              </tbody>
            </table>
          </div>

          <div class="mt-8 flex justify-end">
            <div class="text-center text-xs w-64">
              <div>${UI.esc(set.kota_ttd || 'Samarinda')}, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
              <div class="font-semibold mt-0.5">${UI.esc(set.kepala_jabatan || 'Kepala Satuan')}</div>
              <div class="h-16"></div>
              <div class="font-bold underline">${UI.esc(set.kepala_nama || '-')}</div>
              <div>NIP. ${UI.esc(set.kepala_nip || '-')}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function setLapFilter(key, val) {
    localState[key] = val;
    renderPelaporan();
  }

  function exportExcel() {
    if (typeof XLSX === 'undefined') return UI.toast('Pustaka SheetJS belum termuat.', 'error');
    const db = Store.getDB();
    const periodeObj = db.PERIODE.find(p => p.id === App.state.periodeId);
    const rows = getReportRows().map((r, idx) => ({
      No: idx + 1,
      Kode: r.ind.kode,
      Klasifikasi: APP_CONFIG.JENIS_INDIKATOR.find(j => j.code === r.ind.jenis)?.label || r.ind.jenis,
      Indikator: r.ind.nama,
      Objek_Melekat: Store.getObjectName(r.ind),
      Unit_Kerja: r.unit?.nama || '-',
      Penanggung_Jawab: r.pj?.nama || '-',
      Satuan: r.ind.satuan,
      Target: r.tgt ? r.tgt.target_nilai : '',
      Realisasi: r.real ? r.real.realisasi_nilai : '',
      Capaian_Persen: r.hasil.computable ? r.hasil.capaian : r.hasil.statusKhusus,
      Status_Verifikasi: r.status,
      Keterangan: r.real?.keterangan || ''
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap_Kinerja');
    XLSX.writeFile(wb, `E-MONEV_SATPOLPP_${App.state.tahun}_${periodeObj?.kode || 'PERIODE'}.xlsx`);
    UI.toast('Laporan Excel berhasil diunduh.', 'success');
  }

  return {
    renderStruktur,
    setStrukturTab,
    openStrukturModal,
    saveStruktur,
    deleteStruktur,
    renderMasterIndikator,
    setMasterSearch,
    setMasterJenis,
    onIndikatorJenisChange,
    isiKodeIndikator,
    openIndikatorModal,
    saveIndikator,
    openIndikatorDetail,
    renderTargetPJ,
    openSetPJModal,
    savePJ,
    openSetTargetModal,
    saveTarget,
    renderRealisasi,
    setRealFilter,
    openRealisasiModal,
    previewCapaian,
    handleFileSelect,
    removeStagedFile,
    removeExistingDoc,
    submitRealisasi,
    renderVerifikasi,
    setVerifFilter,
    openVerifikasiModal,
    processVerifikasi,
    batalkanVerifikasi,
    openKoreksiModal,
    submitKoreksi,
    renderEvaluasi,
    openEvaluasiModal,
    saveEvaluasi,
    renderPelaporan,
    setLapFilter,
    exportExcel
  };
})();
