/**
 * Ekspor & impor Excel untuk Struktur Kinerja, Master Indikator, dan Target & PJ.
 * Alur: unduh Excel, isi, unggah kembali. Baris tanpa ID = data baru. Tidak ada data yang dihapus.
 */
window.ExcelIO = (() => {
  const LEVEL = [
    { sheet: 'Tujuan', tipe: 'TUJUAN' },
    { sheet: 'Sasaran', tipe: 'SASARAN', induk: 'TUJUAN', fk: 'tujuan_id' },
    { sheet: 'Program', tipe: 'PROGRAM', induk: 'SASARAN', fk: 'sasaran_id', unit: true },
    { sheet: 'Kegiatan', tipe: 'KEGIATAN', induk: 'PROGRAM', fk: 'program_id', unit: true },
    { sheet: 'Subkegiatan', tipe: 'SUBKEGIATAN', induk: 'KEGIATAN', fk: 'kegiatan_id', unit: true }
  ];
  const INDUK_INDIKATOR = { IKU_TUJUAN: 'TUJUAN', IKU_SASARAN: 'SASARAN', PROGRAM: 'PROGRAM', KEGIATAN: 'KEGIATAN', SUBKEGIATAN: 'SUBKEGIATAN' };
  const PERIODE = ['TW1', 'TW2', 'TW3', 'TW4'];

  const teks = v => String(v ?? '').trim();

  function tombol(modul) {
    if (!Store.hasRole('ADMIN', 'SUBBAG_PROGRAM')) return '';
    const gaya = 'px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer';
    return `<div class="flex flex-wrap gap-2">
      <button type="button" class="${gaya}" onclick="ExcelIO.ekspor('${modul}')">Unduh Excel</button>
      <label class="${gaya}">Unggah Excel<input type="file" accept=".xlsx" class="hidden" onchange="ExcelIO.impor('${modul}', this)"/></label>
    </div>`;
  }

  function lembar(wb, nama, judul, baris) {
    const ws = XLSX.utils.aoa_to_sheet([judul, ...baris]);
    ws['!cols'] = judul.map(j => ({ wch: /Nama|Indikator$/.test(j) ? 60 : 18 }));
    XLSX.utils.book_append_sheet(wb, ws, nama);
  }

  function ekspor(modul) {
    const db = Store.getDB();
    const wb = XLSX.utils.book_new();
    const unit = id => db.UNIT_KERJA.find(u => u.id === id)?.singkatan || '';
    const indukDari = ind => (db[INDUK_INDIKATOR[Store.normalizeJenisIndikator(ind)]] || []).find(x => x.id === ind.objek_id);

    if (modul === 'struktur') {
      LEVEL.forEach(l => lembar(wb, l.sheet, ['ID', 'Kode', 'Nama', 'Kode Induk', 'Unit'], db[l.tipe].map(r => [
        r.id, teks(r.kode), r.nama, l.induk ? teks(db[l.induk].find(x => x.id === r[l.fk])?.kode) : '', l.unit ? unit(r.unit_id) : ''
      ])));
      lembar(wb, 'Daftar Unit', ['Unit', 'Nama'], db.UNIT_KERJA.map(u => [u.singkatan, u.nama]));
    }

    if (modul === 'indikator') {
      lembar(wb, 'Indikator', ['ID', 'Klasifikasi', 'Kode Induk', 'Nama Indikator', 'Satuan', 'Metode Hitung', 'Kode'],
        db.MASTER_INDIKATOR.map(i => [i.id, Store.normalizeJenisIndikator(i), teks(indukDari(i)?.kode), i.nama, i.satuan, i.metode_hitung, teks(i.kode)]));
      lembar(wb, 'Pilihan', ['Klasifikasi', '', 'Metode Hitung'],
        APP_CONFIG.JENIS_INDIKATOR.map((j, n) => [j.code, '', APP_CONFIG.METODE_HITUNG[n]?.code || '']));
    }

    if (modul === 'target') {
      const tahun = App.state.tahun;
      const nilai = (ind, kode) => {
        const t = db.TARGET_INDIKATOR.find(x => x.indikator_id === ind && String(x.tahun) === tahun && x.periode_id === `PER-${tahun}-${kode}`);
        return t ? t : null;
      };
      lembar(wb, 'Target', ['ID', 'Kode', 'Nama Indikator', 'Satuan', 'Jabatan PJ', 'Target Tahunan', ...PERIODE],
        db.MASTER_INDIKATOR.filter(i => String(i.aktif) !== 'false').map(i => {
          const pj = Store.getActivePJRecord(i.id);
          const tahunan = nilai(i.id, 'THN') || PERIODE.map(p => nilai(i.id, p)).find(Boolean);
          return [i.id, teks(i.kode), i.nama, i.satuan, db.PEJABAT.find(p => p.id === pj?.pejabat_id)?.jabatan || '',
            tahunan ? tahunan.target_tahunan : '', ...PERIODE.map(p => nilai(i.id, p)?.target_nilai ?? '')];
        }));
      lembar(wb, 'Daftar Pejabat', ['Jabatan PJ', 'Nama'], db.PEJABAT.map(p => [p.jabatan, p.nama]));
    }

    XLSX.writeFile(wb, `${modul}_emonev_${App.state.tahun}.xlsx`);
  }

  // Hanya ekspor (semua peran): isinya sama dengan yang boleh dilihat di halaman Pengukuran
  function eksporPengukuran(filterStatus) {
    const db = Store.getDB();
    const { tahun, periodeId } = App.state;
    const periode = db.PERIODE.find(p => p.id === periodeId);
    const pimpinan = Store.getCurrentUser()?.role === 'PIMPINAN';
    const cocok = x => String(x.tahun) === tahun && x.periode_id === periodeId;
    const baris = db.MASTER_INDIKATOR.filter(i => pimpinan || Store.canAccessIndicatorForInput(i)).map(ind => {
      const pj = db.PEJABAT.find(p => p.id === Store.getActivePJRecord(ind.id)?.pejabat_id);
      const target = db.TARGET_INDIKATOR.find(t => t.indikator_id === ind.id && cocok(t));
      const real = db.REALISASI_INDIKATOR.find(r => r.indikator_id === ind.id && cocok(r));
      const docs = db.DOKUMEN_PENDUKUNG.filter(d => real ? d.realisasi_id === real.id : d.indikator_id === ind.id && cocok(d));
      const hasil = Calc.hitungCapaian(ind, target?.target_nilai, real?.realisasi_nilai);
      return {
        status: real?.status || 'Belum Dilaporkan',
        isi: [teks(ind.kode), ind.nama, ind.satuan, pj?.jabatan || '', pj?.nama || '', target?.target_nilai ?? '', real?.realisasi_nilai ?? '',
          hasil.computable ? Number(hasil.capaian.toFixed(2)) : '', hasil.computable ? hasil.predikat.label : hasil.statusKhusus,
          real?.status || 'Belum Dilaporkan', docs.map(d => d.nama_file).join('; '), real?.keterangan || '', real?.catatan_verifikator || '']
      };
    }).filter(r => filterStatus === 'ALL' || r.status === filterStatus).map(r => r.isi);

    const wb = XLSX.utils.book_new();
    lembar(wb, 'Pengukuran', ['Kode', 'Nama Indikator', 'Satuan', 'Jabatan PJ', 'Nama PJ', 'Target', 'Realisasi', 'Capaian (%)', 'Predikat', 'Status', 'Bukti Dukung', 'Keterangan', 'Catatan Verifikator'], baris);
    XLSX.writeFile(wb, `pengukuran_emonev_${tahun}_${periode?.kode || 'periode'}.xlsx`);
  }

  function baca(wb, nama, mentah) {
    if (!wb.Sheets[nama]) return [];
    return XLSX.utils.sheet_to_json(wb.Sheets[nama], { defval: '', raw: Boolean(mentah) })
      .filter(r => Object.values(r).some(v => teks(v) !== ''));
  }

  async function impor(modul, input) {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    try {
      if (!Store.isOnlineMode()) throw new Error('Impor hanya bisa saat terhubung ke server.');
      const wb = XLSX.read(await file.arrayBuffer());
      const payload = { modul, tahun: App.state.tahun };
      if (modul === 'struktur') {
        payload.rows = LEVEL.flatMap(l => baca(wb, l.sheet).map((r, n) => ({
          baris: `${l.sheet} baris ${n + 2}`, tipe: l.tipe, id: teks(r['ID']), kode: teks(r['Kode']), nama: teks(r['Nama']),
          induk: teks(r['Kode Induk']), unit: teks(r['Unit'])
        })));
      } else if (modul === 'indikator') {
        payload.rows = baca(wb, 'Indikator').map((r, n) => ({
          baris: `Baris ${n + 2}`, id: teks(r['ID']), jenis: teks(r['Klasifikasi']).toUpperCase(), induk: teks(r['Kode Induk']),
          nama: teks(r['Nama Indikator']), satuan: teks(r['Satuan']), metode: teks(r['Metode Hitung']).toUpperCase()
        }));
      } else {
        payload.rows = baca(wb, 'Target', true).map((r, n) => ({
          baris: `Baris ${n + 2}`, id: teks(r['ID']), jabatan: teks(r['Jabatan PJ']), tahunan: teks(r['Target Tahunan']),
          tw: PERIODE.map(p => teks(r[p]))
        }));
      }
      if (!payload.rows.length) throw new Error('Tidak ada data yang terbaca. Gunakan file hasil "Unduh Excel" dari halaman ini.');
      if (!confirm(`Impor ${payload.rows.length} baris dari ${file.name}? Data yang sama akan diperbarui.`)) return;
      const hasil = await Store.mutate(`impor-${modul}`, 'importData', payload, () => {});
      UI.toast(`Impor selesai: ${hasil.baru} baru, ${hasil.diubah} diubah.`, 'success');
      App.navigate(App.state.route);
    } catch (e) {
      alert(`Impor gagal, tidak ada yang disimpan.\n\n${e.message}`);
    }
  }

  return { tombol, ekspor, eksporPengukuran, impor };
})();
