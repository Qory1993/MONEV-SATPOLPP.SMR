// Menu dan Master Data
(function () {
  if (!sudahLogin()) return;
  const user = JSON.parse(sessionStorage.getItem(KUNCI_USER) || '{}');
  const el = (id) => document.getElementById(id);
  const buat = (tag, teks) => { const e = document.createElement(tag); if (teks !== undefined) e.textContent = teks; return e; };

  const AKTIF = ['Aktif', 'Tidak Aktif'];
  const LEVEL = { IKU: 'ORGANISASI', IKD: 'ORGANISASI', IKK: 'ORGANISASI', PROGRAM: 'PROGRAM', KEGIATAN: 'KEGIATAN', SUBKEGIATAN: 'SUBKEGIATAN' };
  // tabel rujukan: [kolom ID, kolom nama]
  const RUJUK = {
    ROLES: ['role_id', 'nama_role'], UNIT_KERJA: ['unit_id', 'nama_unit'], TAHUN_ANGGARAN: ['tahun_anggaran', 'tahun_anggaran'],
    PERIODE: ['periode_id', 'nama_periode'], PROGRAM: ['program_id', 'nama_program'], KEGIATAN: ['kegiatan_id', 'nama_kegiatan'],
    SUBKEGIATAN: ['subkegiatan_id', 'nama_subkegiatan'], MASTER_INDIKATOR: ['indikator_id', 'nama_indikator'], PEJABAT: ['pejabat_id', 'nama']
  };
  const PK = { USERS: 'user_id', TARGET_INDIKATOR: 'target_id' };
  // isian: [kolom, label, jenis/pilihan, wajib]
  const unit = (wajib) => ['unit_id', 'Unit kerja', 'UNIT_KERJA', wajib];
  const tahun = ['tahun_anggaran', 'Tahun anggaran', 'TAHUN_ANGGARAN', 1];
  const status = ['status', 'Status', AKTIF, 1];
  const t = (k, l, w) => [k, l, 'text', w];
  const ADM = ['ROLE_ADMIN'], PRG = ['ROLE_ADMIN', 'ROLE_PROGRAM'];
  const MENU = {
    UNIT_KERJA: ['Unit Kerja', ADM, [t('kode_unit', 'Kode unit', 1), t('nama_unit', 'Nama unit', 1), status]],
    TAHUN_ANGGARAN: ['Tahun Anggaran', ADM, [['tahun_anggaran', 'Tahun', 'number', 1], status]],
    PROGRAM: ['Program', PRG, [tahun, t('kode_program', 'Kode program', 1), t('nama_program', 'Nama program', 1), unit(), status]],
    KEGIATAN: ['Kegiatan', PRG, [tahun, ['program_id', 'Program', 'PROGRAM', 1], t('kode_kegiatan', 'Kode kegiatan', 1), t('nama_kegiatan', 'Nama kegiatan', 1), unit(), status]],
    SUBKEGIATAN: ['Sub Kegiatan', PRG, [tahun, ['kegiatan_id', 'Kegiatan', 'KEGIATAN', 1], t('kode_subkegiatan', 'Kode sub kegiatan', 1), t('nama_subkegiatan', 'Nama sub kegiatan', 1), unit(), status]],
    MASTER_INDIKATOR: ['Indikator', PRG, [['jenis_indikator', 'Jenis', Object.keys(LEVEL), 1], ['objek_id', 'Program/kegiatan terkait', 'objek'], t('nama_indikator', 'Nama indikator', 1), t('satuan', 'Satuan', 1),
      ['arah_capaian', 'Arah capaian', ['NAIK', 'TURUN'], 1], ['metode_agregasi_tahunan', 'Agregasi tahunan', ['SUM', 'LAST_PERIOD', 'WEIGHTED', 'MANUAL'], 1], unit(), status]],
    TARGET_INDIKATOR: ['Target', PRG, [['indikator_id', 'Indikator', 'MASTER_INDIKATOR', 1], tahun, unit(1), ['periode_id', 'Periode', 'PERIODE', 1], ['nilai_target', 'Nilai target', 'number', 1], status]],
    PEJABAT: ['Pejabat', ADM, [t('nama', 'Nama', 1), t('nip', 'NIP'), t('jabatan', 'Jabatan', 1), unit(), status]],
    USERS: ['Pengguna', ADM, [t('nama_lengkap', 'Nama lengkap', 1), ['email', 'Email', 'email', 1], ['password', 'Kata sandi (min. 8; kosongkan jika tidak diubah)', 'password'], ['role_id', 'Peran', 'ROLES', 1], unit(), status]]
  };

  const boleh = Object.keys(MENU).filter((k) => MENU[k][1].includes(user.role_id));
  let aktif = boleh[0], data = [], rujukan = {}, giliran = 0;
  if (!boleh.length) return;
  el('menu').hidden = false;

  function info(teks, jenis) {
    el('info').textContent = teks;
    el('info').className = 'pesan pesan-' + (jenis || 'info');
    el('info').hidden = !teks;
  }
  const namaDari = (tabel, id) => {
    const r = (rujukan[tabel] || []).find((x) => String(x[RUJUK[tabel][0]]) === String(id));
    return r ? String(r[RUJUK[tabel][1]] || id) : (id === undefined ? '' : String(id));
  };

  function opsi(select, daftar, nilai) {
    select.replaceChildren(new Option('- pilih -', ''), ...daftar.map((d) => new Option(d[1], d[0])));
    select.value = nilai === undefined ? '' : String(nilai);
  }
  const opsiTabel = (tabel) => (rujukan[tabel] || []).map((r) => [r[RUJUK[tabel][0]], r[RUJUK[tabel][1]] || r[RUJUK[tabel][0]]]);

  function gambarForm(lama) {
    const [judul, , isian] = MENU[aktif];
    const form = el('form');
    form.replaceChildren();
    el('judul-form').textContent = (lama ? 'Ubah ' : 'Tambah ') + judul;
    const input = {};
    isian.forEach(([k, label, jenis, wajib]) => {
      const pilih = Array.isArray(jenis) || RUJUK[jenis] || jenis === 'objek';
      const x = buat(pilih ? 'select' : 'input');
      x.id = 'f_' + k;
      const nilai = lama ? lama[k] : (k === 'status' ? 'Aktif' : '');
      if (pilih) {
        opsi(x, Array.isArray(jenis) ? jenis.map((v) => [v, v]) : (RUJUK[jenis] ? opsiTabel(jenis) : []), nilai);
      } else {
        x.type = jenis;
        if (jenis === 'number') x.step = 'any';
        x.value = nilai === undefined ? '' : nilai;
      }
      x.required = !!wajib || (k === 'password' && !lama);
      if (lama && aktif === 'TAHUN_ANGGARAN' && k === 'tahun_anggaran') x.disabled = true;
      const l = buat('label', label);
      l.htmlFor = x.id;
      form.append(l, x);
      input[k] = x;
    });
    if (input.objek_id) {
      const isiObjek = (nilai) => {
        const level = LEVEL[input.jenis_indikator.value];
        const perlu = !!RUJUK[level];
        opsi(input.objek_id, perlu ? opsiTabel(level) : [], nilai);
        input.objek_id.disabled = !perlu;
        input.objek_id.required = perlu;
      };
      input.jenis_indikator.onchange = () => isiObjek('');
      isiObjek(lama ? lama.objek_id : '');
    }
    const simpan = buat('button', 'Simpan');
    form.append(simpan);
    if (lama) {
      const batal = buat('button', 'Batal');
      batal.type = 'button';
      batal.className = 'batal';
      batal.onclick = () => gambarForm();
      form.append(batal);
    }
    form.onsubmit = async (e) => {
      e.preventDefault();
      const kirim = {};
      Object.keys(input).forEach((k) => { kirim[k] = input[k].value; });
      if (input.jenis_indikator) kirim.level_objek = LEVEL[kirim.jenis_indikator];
      if (!kirim.password) delete kirim.password;
      simpan.disabled = true;
      info('Menyimpan...');
      try {
        await panggilApi(lama ? 'ubah' : 'tambah', { tabel: aktif, data: kirim, id: lama ? lama[PK[aktif] || RUJUK[aktif][0]] : undefined });
        await muat('Data tersimpan.');
      } catch (err) {
        info(err.message, 'galat');
        simpan.disabled = false;
      }
    };
  }

  function gambarTabel() {
    const [judul, , isian] = MENU[aktif];
    const kolom = isian.filter((f) => f[0] !== 'password');
    el('judul-daftar').textContent = judul + ' (' + data.length + ' data)';
    const kepala = buat('tr');
    kepala.append(...kolom.map((f) => buat('th', f[1])), buat('th', 'Aksi'));
    const baris = data.map((r) => {
      const tr = buat('tr');
      tr.append(...kolom.map(([k, , jenis]) => {
        const tabel = jenis === 'objek' ? LEVEL[r.jenis_indikator] : jenis;
        return buat('td', RUJUK[tabel] ? namaDari(tabel, r[k]) : String(r[k] === undefined ? '' : r[k]));
      }));
      const ubah = buat('button', 'Ubah');
      ubah.type = 'button';
      ubah.onclick = () => { gambarForm(r); el('judul-form').scrollIntoView(); };
      const td = buat('td');
      td.append(ubah);
      tr.append(td);
      return tr;
    });
    el('tabel').replaceChildren(kepala, ...baris);
  }

  async function muat(pesan) {
    const nomor = ++giliran, tabel = aktif;
    [...el('tab').children].forEach((b) => b.classList.toggle('aktif', b.dataset.tabel === tabel));
    el('form').replaceChildren();
    el('tabel').replaceChildren();
    info('Memuat data...');
    const perlu = new Set(MENU[tabel][2].map((f) => f[2]).filter((j) => typeof j === 'string' && RUJUK[j]));
    if (tabel === 'MASTER_INDIKATOR') ['PROGRAM', 'KEGIATAN', 'SUBKEGIATAN'].forEach((x) => perlu.add(x));
    try {
      const nama = [tabel, ...perlu];
      const hasil = await Promise.all(nama.map((n) => panggilApi('daftar', { tabel: n })));
      if (nomor !== giliran) return;   // pengguna sudah pindah tab
      rujukan = {};
      nama.forEach((n, i) => { rujukan[n] = hasil[i]; });
      data = hasil[0];
      gambarForm();
      gambarTabel();
      info(pesan || '');
    } catch (err) {
      if (nomor === giliran) info(err.message, 'galat');
    }
  }

  boleh.forEach((k) => {
    const b = buat('button', MENU[k][0]);
    b.type = 'button';
    b.dataset.tabel = k;
    b.onclick = () => { aktif = k; muat(); };
    el('tab').append(b);
  });

  let dimuat = false;
  function buka(hal) {
    el('konten').hidden = hal !== 'beranda';
    el('master').hidden = hal !== 'master';
    [...el('menu').children].forEach((b) => b.classList.toggle('aktif', b.dataset.hal === hal));
    if (hal === 'master' && !dimuat) { dimuat = true; muat(); }
  }
  [...el('menu').children].forEach((b) => { b.onclick = () => buka(b.dataset.hal); });
  el('menu').firstElementChild.classList.add('aktif');
})();
