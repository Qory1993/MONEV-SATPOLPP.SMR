/**
 * Aplikasi E-MONEV SATPOL PP SMR — Backend Google Apps Script (V8)
 * Database: Supabase (PostgreSQL) (20 Entitas sesuai PRD v1.0 Bagian 11)
 * Storage : Google Drive (Terstruktur & Privat)
 * API     : JSON Web App (mendukung Frontend GitHub Pages via POST text/plain)
 */

var CONFIG = {
  SPREADSHEET_NAME: 'DB_EMONEV_SATPOLPP_SMR',
  DRIVE_FOLDER_NAME: 'E-MONEV_BUKTI_DUKUNG_SATPOLPP_SMR',
  SESSION_TTL_SEC: 21600, // 6 jam
  ALLOWED_EXT: ['pdf', 'xlsx', 'docx', 'jpg', 'jpeg', 'png'],
  MAX_FILE_BYTES: 10 * 1024 * 1024
};

var SHEETS = {
  USERS: ['id', 'username', 'password_hash', 'salt', 'nama', 'role', 'unit_id', 'pejabat_id', 'aktif', 'akses_indikator_ids_json'],
  ROLES: ['id', 'nama', 'deskripsi'],
  UNIT_KERJA: ['id', 'kode', 'nama', 'singkatan', 'warna', 'aktif'],
  PEJABAT: ['id', 'nama', 'nip', 'jabatan', 'jenjang', 'unit_id', 'aktif'],
  TUJUAN: ['id', 'kode', 'nama', 'dokumen_sumber', 'aktif'],
  SASARAN: ['id', 'tujuan_id', 'kode', 'nama', 'aktif'],
  PROGRAM: ['id', 'sasaran_id', 'kode', 'nama', 'unit_id', 'aktif'],
  KEGIATAN: ['id', 'program_id', 'kode', 'nama', 'unit_id', 'aktif'],
  SUBKEGIATAN: ['id', 'kegiatan_id', 'kode', 'nama', 'unit_id', 'aktif'],
  MASTER_INDIKATOR: [
    'id', 'kode', 'nama', 'jenis', 'objek_id', 'satuan', 'metode_hitung',
    'presisi_desimal', 'batas_min', 'batas_max', 'aturan_pembulatan',
    'definisi', 'sumber_data', 'dokumen_kinerja', 'keterangan', 'aktif', 'riwayat_json'
  ],
  PENANGGUNG_JAWAB: ['id', 'indikator_id', 'pejabat_id', 'unit_id', 'mulai_berlaku', 'selesai_berlaku', 'aktif', 'catatan'],
  TAHUN_ANGGARAN: ['tahun', 'label', 'aktif'],
  PERIODE: ['id', 'tahun', 'kode', 'nama', 'urutan', 'tenggat', 'aktif'],
  TARGET_INDIKATOR: ['id', 'indikator_id', 'tahun', 'periode_id', 'target_nilai', 'target_tahunan', 'keterangan'],
  REALISASI_INDIKATOR: [
    'id', 'indikator_id', 'tahun', 'periode_id', 'realisasi_nilai', 'keterangan',
    'status', 'input_by', 'pj_id', 'submitted_at', 'verified_by', 'verified_at', 'catatan_verifikator'
  ],
  DOKUMEN_PENDUKUNG: [
    'id', 'realisasi_id', 'indikator_id', 'tahun', 'periode_id', 'nama_file',
    'tipe_file', 'ukuran_bytes', 'drive_file_id', 'drive_url', 'uploaded_by', 'uploaded_at', 'keterangan'
  ],
  RIWAYAT_VERIFIKASI: ['id', 'realisasi_id', 'status', 'verifikator_id', 'verifikator_nama', 'waktu', 'catatan'],
  KENDALA_TINDAKLANJUT: [
    'id', 'indikator_id', 'tahun', 'periode_id', 'kendala', 'rekomendasi',
    'pj_tl_pejabat_id', 'tenggat', 'status', 'progres_catatan', 'updated_at'
  ],
  AUDIT_LOG: ['id', 'waktu', 'user_id', 'user_nama', 'aksi', 'entitas', 'entitas_id', 'ringkasan'],
  PENGATURAN: ['key', 'value']
};

function doGet(e) {
  return _json({
    ok: true,
    data: {
      service: 'E-MONEV SATPOL PP SMR API',
      status: 'active',
      timestamp: new Date().toISOString()
    }
  });
}

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var action = body.action;
    var token = body.token || '';
    var payload = body.payload || {};

    if (action === 'login') return _json({ ok: true, data: _handleLogin(payload) });
    if (action === 'logout') return _json({ ok: true, data: _handleLogout(token) });

    var user = _requireAuth(token);
    var handlers = {
      bootstrap: function () { return _handleBootstrap(user); },
      saveStruktur: function () { _requireRole(user, ['ADMIN', 'SUBBAG_PROGRAM']); return _saveStruktur(user, payload); },
      deleteStruktur: function () { _requireRole(user, ['ADMIN', 'SUBBAG_PROGRAM']); return _deleteStruktur(user, payload); },
      saveMasterIndikator: function () { _requireRole(user, ['ADMIN', 'SUBBAG_PROGRAM']); return _saveMasterIndikator(user, payload); },
      assignPJ: function () { _requireRole(user, ['ADMIN', 'SUBBAG_PROGRAM']); return _assignPJ(user, payload); },
      saveTarget: function () { _requireRole(user, ['ADMIN', 'SUBBAG_PROGRAM']); return _saveTarget(user, payload); },
      submitRealisasi: function () { _requireRole(user, ['ADMIN', 'SUBBAG_PROGRAM', 'PJ_INDIKATOR', 'OPERATOR']); return _submitRealisasi(user, payload); },
      deleteDocument: function () { _requireRole(user, ['ADMIN', 'SUBBAG_PROGRAM', 'PJ_INDIKATOR', 'OPERATOR']); return _deleteDocument(user, payload); },
      verifyRealisasi: function () { _requireRole(user, ['ADMIN', 'SUBBAG_PROGRAM']); return _verifyRealisasi(user, payload); },
      correctVerified: function () { _requireRole(user, ['ADMIN', 'SUBBAG_PROGRAM']); return _correctVerified(user, payload); },
      saveEvaluasi: function () { _requireRole(user, ['ADMIN', 'SUBBAG_PROGRAM', 'PJ_INDIKATOR']); return _saveEvaluasi(user, payload); },
      savePejabat: function () { _requireRole(user, ['ADMIN', 'SUBBAG_PROGRAM']); return _saveSimpleEntity(user, 'PEJABAT', 'PJB', payload, ['nama', 'nip', 'jabatan', 'jenjang', 'unit_id', 'aktif']); },
      saveUnitKerja: function () { _requireRole(user, ['ADMIN']); return _saveSimpleEntity(user, 'UNIT_KERJA', 'UNIT', payload, ['kode', 'nama', 'singkatan', 'warna', 'aktif']); },
      deletePeriode: function () { _requireRole(user, ['ADMIN', 'SUBBAG_PROGRAM']); return _deletePeriode(user, payload); },
      importData: function () { _requireRole(user, ['ADMIN', 'SUBBAG_PROGRAM']); return _importData(user, payload); },
      savePeriode: function () { _requireRole(user, ['ADMIN', 'SUBBAG_PROGRAM']); return _savePeriode(user, payload); },
      saveUser: function () { _requireRole(user, ['ADMIN']); return _saveUser(user, payload); },
      savePengaturan: function () { _requireRole(user, ['ADMIN', 'SUBBAG_PROGRAM']); return _savePengaturan(user, payload); }
    };

    if (!handlers[action]) throw new Error('Aksi tidak dikenali: ' + action);
    var out = { ok: true, data: handlers[action]() };
    // Sertakan data terbaru agar frontend tidak perlu memanggil bootstrap lagi
    if (body.withData && action !== 'bootstrap') {
      try {
        if (PARTIAL_TABLES[action]) out.partial = _readPartial(user, PARTIAL_TABLES[action]);
        else out.bootstrap = _handleBootstrap(user);
      } catch (_) {}
    }
    return _json(out);
  } catch (err) {
    return _json({ ok: false, error: err && err.message ? err.message : 'Terjadi kesalahan server.' });
  }
}

function _json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ============================================================================
// DATABASE & FOLDER INITIALIZATION
// ============================================================================
// ===== Akses data: Supabase (schema emonev). File tetap di Google Drive. =====
var _cache = {}; // isi tabel yang sudah dibaca dalam satu eksekusi

function _getSpreadsheet() {
  return null; // data tidak lagi di spreadsheet
}

function _sbOptions(method, body, extra) {
  var p = PropertiesService.getScriptProperties();
  var key = p.getProperty('SUPABASE_KEY');
  var url = p.getProperty('SUPABASE_URL');
  if (!url || !key) throw new Error('SUPABASE_URL / SUPABASE_KEY belum diisi di Script Properties.');
  var headers = { apikey: key, 'Accept-Profile': 'emonev', 'Content-Profile': 'emonev' };
  if (key.indexOf('eyJ') === 0) headers.Authorization = 'Bearer ' + key;
  Object.keys(extra || {}).forEach(function (k) { headers[k] = extra[k]; });
  var opt = { method: method, headers: headers, muteHttpExceptions: true };
  if (body) {
    opt.contentType = 'application/json';
    opt.payload = JSON.stringify(body);
  }
  opt.base = url.replace(/\/$/, '') + '/rest/v1/';
  return opt;
}

function _sbCheck(res) {
  if (res.getResponseCode() >= 300) {
    console.error('Supabase ' + res.getResponseCode() + ' ' + res.getContentText());
    throw new Error('Database gagal diproses (HTTP ' + res.getResponseCode() + '). Coba lagi.');
  }
  return res;
}

function _sb(method, path, body, extra) {
  var opt = _sbOptions(method, body, extra);
  var url = opt.base + path;
  delete opt.base;
  return _sbCheck(UrlFetchApp.fetch(url, opt));
}

function _query(name, offset) {
  if (name === 'AUDIT_LOG') return 'audit_log?select=*&order=waktu.desc&limit=150';
  return name.toLowerCase() + '?select=*&order=urut.asc&limit=1000&offset=' + offset;
}

function _fromDb(row) {
  var o = {};
  Object.keys(row).forEach(function (k) {
    if (k === 'urut') return;
    var v = row[k] === null ? '' : row[k];
    if (/^(urutan|presisi_desimal|batas_min|batas_max)$/.test(k) && v !== '' && !isNaN(Number(v))) v = Number(v);
    o[k] = v;
  });
  return o;
}

function _store(name, res) {
  var rows = JSON.parse(_sbCheck(res).getContentText());
  var page = rows.length;
  while (name !== 'AUDIT_LOG' && page === 1000) {
    var next = JSON.parse(_sb('get', _query(name, rows.length)).getContentText());
    page = next.length;
    rows = rows.concat(next);
  }
  _cache[name] = rows.map(_fromDb);
}

// Ambil banyak tabel sekaligus (paralel)
function _prefetch(names) {
  var need = names.filter(function (n) { return !_cache[n]; });
  if (!need.length) return;
  var requests = need.map(function (n) {
    var opt = _sbOptions('get');
    opt.url = opt.base + _query(n, 0);
    delete opt.base;
    return opt;
  });
  UrlFetchApp.fetchAll(requests).forEach(function (res, i) { _store(need[i], res); });
}

function _readTable(ss, sheetName) {
  _prefetch([sheetName]);
  // salinan, supaya perubahan oleh pemanggil tidak mengubah cache
  return _cache[sheetName].map(function (r) { return Object.assign({}, r); });
}

function _toDb(sheetName, obj) {
  var o = {};
  SHEETS[sheetName].forEach(function (c) {
    var v = obj[c];
    if (c === 'aktif') o[c] = String(v).toLowerCase() !== 'false';
    else if (/^(target_nilai|target_tahunan|realisasi_nilai|ukuran_bytes)$/.test(c)) {
      o[c] = v === '' || v === null || v === undefined || isNaN(Number(v)) ? null : Number(v);
    } else o[c] = v === null || v === undefined ? '' : String(v);
  });
  return o;
}

function _write(sheetName, obj, conflict) {
  var path = sheetName.toLowerCase() + (conflict ? '?on_conflict=' + conflict : '');
  var prefer = (conflict ? 'resolution=merge-duplicates,' : '') + 'return=minimal';
  _sb('post', path, _toDb(sheetName, obj), { Prefer: prefer });
  delete _cache[sheetName];
}

function _appendRow(ss, sheetName, obj) {
  _write(sheetName, obj, null);
}

function _upsertById(ss, sheetName, obj) {
  _write(sheetName, obj, 'id');
}

function _deleteById(ss, sheetName, id) {
  if (!SHEETS[sheetName] || !id) throw new Error('Data yang akan dihapus tidak valid.');
  _sb('delete', sheetName.toLowerCase() + '?id=eq.' + encodeURIComponent(id));
  delete _cache[sheetName];
}




function _getRootDriveFolder() {
  var props = PropertiesService.getScriptProperties();
  var fid = props.getProperty('DRIVE_ROOT_FOLDER_ID');
  var folder = null;
  if (fid) {
    try { folder = DriveApp.getFolderById(fid); } catch (_) { folder = null; }
  }
  if (!folder) {
    var it = DriveApp.getFoldersByName(CONFIG.DRIVE_FOLDER_NAME);
    folder = it.hasNext() ? it.next() : DriveApp.createFolder(CONFIG.DRIVE_FOLDER_NAME);
    props.setProperty('DRIVE_ROOT_FOLDER_ID', folder.getId());
  }
  return folder;
}

function _getOrCreateSubfolder(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

// ============================================================================
// AUTHENTICATION & RBAC
// ============================================================================
function _hash(password, salt) {
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + password);
  return Utilities.base64Encode(digest);
}

function _handleLogin(payload) {
  var username = String(payload.username || '').trim().toLowerCase();
  var cache = CacheService.getScriptCache();
  var failKey = 'FAIL_' + username.slice(0, 100);
  var fails = Number(cache.get(failKey) || 0);
  if (fails >= 5) throw new Error('Terlalu banyak percobaan gagal. Coba lagi dalam 15 menit.');
  var ss = _getSpreadsheet();
  var password = String(payload.password || '');
  var users = _readTable(ss, 'USERS');
  var u = null;
  for (var i = 0; i < users.length; i++) {
    if (String(users[i].username).toLowerCase() === username) {
      u = users[i];
      break;
    }
  }
  if (!u || u.password_hash !== _hash(password, u.salt)) {
    cache.put(failKey, String(fails + 1), 900);
    throw new Error('Username atau kata sandi salah.');
  }
  if (String(u.aktif) === 'false') throw new Error('Akun nonaktif.');
  cache.remove(failKey);

  var token = Utilities.getUuid();
  var userSession = {
    id: u.id,
    username: u.username,
    nama: u.nama,
    role: u.role,
    unit_id: u.unit_id,
    pejabat_id: u.pejabat_id,
    akses_indikator_ids: _safeJsonParse(u.akses_indikator_ids_json, [])
  };
  var tersimpan = Object.assign({ pv: _hash(u.password_hash, 'sesi') }, userSession);
  CacheService.getScriptCache().put('SESS_' + token, JSON.stringify(tersimpan), CONFIG.SESSION_TTL_SEC);
  _writeAudit(ss, userSession, 'LOGIN', 'USERS', u.id, 'Login berhasil dari frontend.');
  return { token: token, user: userSession };
}

function _handleLogout(token) {
  if (token) CacheService.getScriptCache().remove('SESS_' + token);
  return true;
}

function _requireAuth(token) {
  if (!token) throw new Error('Token sesi tidak ditemukan. Silakan login ulang.');
  var raw = CacheService.getScriptCache().get('SESS_' + token);
  if (!raw) throw new Error('Sesi telah berakhir. Silakan login ulang.');
  var sesi = JSON.parse(raw);
  // cek ulang akun: nonaktif atau ganti password langsung mengakhiri sesi
  var u = _readTable(_getSpreadsheet(), 'USERS').filter(function (x) { return x.id === sesi.id; })[0];
  if (!u || String(u.aktif) === 'false' || _hash(u.password_hash, 'sesi') !== sesi.pv) {
    CacheService.getScriptCache().remove('SESS_' + token);
    throw new Error('Sesi telah berakhir. Silakan login ulang.');
  }
  return {
    id: u.id, username: u.username, nama: u.nama, role: u.role, unit_id: u.unit_id, pejabat_id: u.pejabat_id,
    akses_indikator_ids: _safeJsonParse(u.akses_indikator_ids_json, [])
  };
}

function _requireRole(user, allowedRoles) {
  if (allowedRoles.indexOf(user.role) === -1) {
    throw new Error('Akses ditolak untuk peran ' + user.role + '.');
  }
}

function _canAccessIndicator(ss, user, indikatorId) {
  if (user.role === 'ADMIN' || user.role === 'SUBBAG_PROGRAM') return true;
  if (user.role === 'OPERATOR') {
    var list = user.akses_indikator_ids || [];
    if (list.length > 0) return list.indexOf(indikatorId) !== -1;
  }
  var pjRows = _readTable(ss, 'PENANGGUNG_JAWAB').filter(function (p) {
    return p.indikator_id === indikatorId && String(p.aktif) !== 'false';
  });
  for (var i = 0; i < pjRows.length; i++) {
    if (user.pejabat_id && pjRows[i].pejabat_id === user.pejabat_id) return true;
    if (user.unit_id && pjRows[i].unit_id === user.unit_id) return true;
  }
  return false;
}

// ============================================================================
// BOOTSTRAP & HANDLERS
// ============================================================================
// Tabel yang berubah per aksi; aksi lain tetap mengirim seluruh data
var PARTIAL_TABLES = {
  saveTarget: ['TARGET_INDIKATOR'],
  assignPJ: ['PENANGGUNG_JAWAB'],
  submitRealisasi: ['REALISASI_INDIKATOR', 'DOKUMEN_PENDUKUNG'],
  deleteDocument: ['REALISASI_INDIKATOR', 'DOKUMEN_PENDUKUNG'],
  verifyRealisasi: ['REALISASI_INDIKATOR', 'RIWAYAT_VERIFIKASI'],
  correctVerified: ['REALISASI_INDIKATOR', 'RIWAYAT_VERIFIKASI'],
  saveEvaluasi: ['KENDALA_TINDAKLANJUT']
};

// Konversi tipe harus sama dengan _handleBootstrap
function _readPartial(user, names) {
  var ss = _getSpreadsheet();
  var convert = {
    TARGET_INDIKATOR: function (t) { t.tahun = String(t.tahun); t.target_nilai = Number(t.target_nilai); t.target_tahunan = Number(t.target_tahunan); return t; },
    PENANGGUNG_JAWAB: _boolAktif,
    REALISASI_INDIKATOR: function (r) { r.tahun = String(r.tahun); r.realisasi_nilai = Number(r.realisasi_nilai); return r; },
    DOKUMEN_PENDUKUNG: function (d) { d.tahun = String(d.tahun); d.ukuran_bytes = Number(d.ukuran_bytes || 0); return d; },
    KENDALA_TINDAKLANJUT: function (k) { k.tahun = String(k.tahun); return k; }
  };
  var out = {};
  _prefetch(names.concat(['AUDIT_LOG']));
  names.forEach(function (name) {
    var rows = _readTable(ss, name);
    out[name] = convert[name] ? rows.map(function (r) { return convert[name](r); }) : rows;
  });
  if (user.role === 'ADMIN' || user.role === 'SUBBAG_PROGRAM') out.AUDIT_LOG = _readTable(ss, 'AUDIT_LOG').slice(0, 150);
  return out;
}

// Tahun anggaran dan periode tahun berjalan + tahun depan dibuat otomatis bila belum ada.
// Data yang sudah ada tidak diubah.
function _siapkanTahun() {
  var sekarang = Number(Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyy'));
  var daftar = [['TW1', 'Triwulan I'], ['TW2', 'Triwulan II'], ['TW3', 'Triwulan III'], ['TW4', 'Triwulan IV'], ['THN', 'Tahunan']];
  [sekarang, sekarang + 1].forEach(function (angka) {
    var tahun = String(angka);
    var adaTahun = _readTable(null, 'TAHUN_ANGGARAN').some(function (t) { return String(t.tahun) === tahun; });
    if (!adaTahun) {
      _tambahBilaBelumAda('TAHUN_ANGGARAN', 'tahun', [{ tahun: tahun, label: 'Tahun Anggaran ' + tahun, aktif: true }]);
    }
    var semua = _readTable(null, 'PERIODE');
    var kurang = daftar.map(function (d, i) {
      if (semua.some(function (x) { return String(x.tahun) === tahun && x.kode === d[0]; })) return null;
      // tenggat meniru periode yang sama di tahun sebelumnya, digeser satu tahun
      var lalu = semua.filter(function (x) { return String(x.tahun) === String(angka - 1) && x.kode === d[0]; })[0];
      var m = lalu && String(lalu.tenggat).match(/^(\d{4})(-\d{2}-\d{2})/);
      return { id: 'PER-' + tahun + '-' + d[0], tahun: tahun, kode: d[0], nama: d[1], urutan: i + 1,
        tenggat: m ? (Number(m[1]) + 1) + m[2] : tahun + '-12-31', aktif: true };
    }).filter(Boolean);
    if (kurang.length) _tambahBilaBelumAda('PERIODE', 'id', kurang);
  });
}

// Aman bila dua pengguna memuat bersamaan: baris yang sudah ada diabaikan
function _tambahBilaBelumAda(tabel, kunci, baris) {
  _sb('post', tabel.toLowerCase() + '?on_conflict=' + kunci, baris.map(function (r) { return _toDb(tabel, r); }),
    { Prefer: 'resolution=ignore-duplicates,return=minimal' });
  delete _cache[tabel];
}

function _handleBootstrap(user) {
  var ss = _getSpreadsheet();
  _prefetch(Object.keys(SHEETS));
  try { _siapkanTahun(); } catch (e) { console.error(e); } // jangan sampai menggagalkan muat data
  var pengRows = _readTable(ss, 'PENGATURAN');
  var pengaturan = {};
  pengRows.forEach(function (r) { pengaturan[r.key] = r.value; });
  pengaturan.max_upload_mb = Number(pengaturan.max_upload_mb || 10);

  var users = _readTable(ss, 'USERS').map(function (u) {
    return {
      id: u.id, username: u.username, nama: u.nama, role: u.role,
      unit_id: u.unit_id, pejabat_id: u.pejabat_id,
      aktif: String(u.aktif) !== 'false',
      akses_indikator_ids: _safeJsonParse(u.akses_indikator_ids_json, [])
    };
  });

  var masterInd = _readTable(ss, 'MASTER_INDIKATOR').map(function (m) {
    m.presisi_desimal = Number(m.presisi_desimal || 2);
    m.batas_min = m.batas_min === '' ? null : Number(m.batas_min);
    m.batas_max = m.batas_max === '' ? null : Number(m.batas_max);
    m.aktif = String(m.aktif) !== 'false';
    m.riwayat = _safeJsonParse(m.riwayat_json, []);
    delete m.riwayat_json;
    return m;
  });

  return {
    PENGATURAN: pengaturan,
    ROLES: _readTable(ss, 'ROLES'),
    UNIT_KERJA: _readTable(ss, 'UNIT_KERJA').map(_boolAktif),
    PEJABAT: _readTable(ss, 'PEJABAT').map(_boolAktif),
    TUJUAN: _readTable(ss, 'TUJUAN').map(_boolAktif),
    SASARAN: _readTable(ss, 'SASARAN').map(_boolAktif),
    PROGRAM: _readTable(ss, 'PROGRAM').map(_boolAktif),
    KEGIATAN: _readTable(ss, 'KEGIATAN').map(_boolAktif),
    SUBKEGIATAN: _readTable(ss, 'SUBKEGIATAN').map(_boolAktif),
    MASTER_INDIKATOR: masterInd,
    PENANGGUNG_JAWAB: _readTable(ss, 'PENANGGUNG_JAWAB').map(_boolAktif),
    TAHUN_ANGGARAN: _readTable(ss, 'TAHUN_ANGGARAN').map(function (t) { t.tahun = String(t.tahun); t.aktif = String(t.aktif) !== 'false'; return t; }),
    PERIODE: _readTable(ss, 'PERIODE').map(function (p) { p.tahun = String(p.tahun); p.aktif = String(p.aktif) !== 'false'; return p; }),
    TARGET_INDIKATOR: _readTable(ss, 'TARGET_INDIKATOR').map(function (t) { t.tahun = String(t.tahun); t.target_nilai = Number(t.target_nilai); t.target_tahunan = Number(t.target_tahunan); return t; }),
    REALISASI_INDIKATOR: _readTable(ss, 'REALISASI_INDIKATOR').map(function (r) { r.tahun = String(r.tahun); r.realisasi_nilai = Number(r.realisasi_nilai); return r; }),
    DOKUMEN_PENDUKUNG: _readTable(ss, 'DOKUMEN_PENDUKUNG').map(function (d) { d.tahun = String(d.tahun); d.ukuran_bytes = Number(d.ukuran_bytes || 0); return d; }),
    RIWAYAT_VERIFIKASI: _readTable(ss, 'RIWAYAT_VERIFIKASI'),
    KENDALA_TINDAKLANJUT: _readTable(ss, 'KENDALA_TINDAKLANJUT').map(function (k) { k.tahun = String(k.tahun); return k; }),
    AUDIT_LOG: user.role === 'ADMIN' || user.role === 'SUBBAG_PROGRAM' ? _readTable(ss, 'AUDIT_LOG').slice(0, 150) : [],
    USERS: user.role === 'ADMIN' ? users : users.filter(function (u) { return u.id === user.id; })
  };
}

function _withLock(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    _cache = {}; // baca ulang setelah mendapat kunci
    return fn(_getSpreadsheet());
  } finally {
    lock.releaseLock();
  }
}

function _saveStruktur(user, p) {
  return _withLock(function (ss) {
    var validTypes = ['TUJUAN', 'SASARAN', 'PROGRAM', 'KEGIATAN', 'SUBKEGIATAN'];
    if (validTypes.indexOf(p.type) === -1) throw new Error('Tipe struktur tidak valid.');
    var id = p.id || _uid(p.type.slice(0, 3));
    p.id = id;
    _upsertById(ss, p.type, p);
    _writeAudit(ss, user, p.id ? 'UPSERT' : 'CREATE', p.type, id, 'Menyimpan ' + p.type + ' ' + p.kode);
    return { id: id };
  });
}

function _deleteStruktur(user, p) {
  return _withLock(function (ss) {
    if (['TUJUAN', 'SASARAN', 'PROGRAM', 'KEGIATAN', 'SUBKEGIATAN'].indexOf(p.type) === -1) throw new Error('Tipe struktur tidak valid.');
    _deleteById(ss, p.type, p.id);
    _writeAudit(ss, user, 'DELETE', p.type, p.id, 'Menghapus ' + p.type + ' ' + p.id);
    return true;
  });
}

function _saveMasterIndikator(user, p) {
  return _withLock(function (ss) {
    var existingAll = _readTable(ss, 'MASTER_INDIKATOR');
    var dup = existingAll.filter(function (x) { return x.id !== p.id && String(x.kode).toLowerCase() === String(p.kode).toLowerCase(); });
    if (dup.length) throw new Error('Kode indikator sudah digunakan.');

    var old = existingAll.filter(function (x) { return x.id === p.id; })[0];
    var riwayat = old ? _safeJsonParse(old.riwayat_json, []) : [];
    riwayat.unshift({
      waktu: new Date().toISOString(),
      oleh: user.nama,
      ringkasan: old ? 'Pembaruan master indikator' : 'Pembuatan master indikator baru'
    });

    p.id = p.id || _uid('IND');
    p.riwayat_json = JSON.stringify(riwayat);
    _upsertById(ss, 'MASTER_INDIKATOR', p);
    _writeAudit(ss, user, old ? 'UPDATE' : 'CREATE', 'MASTER_INDIKATOR', p.id, 'Menyimpan indikator ' + p.kode);
    return { id: p.id };
  });
}

function _deletePeriode(user, p) {
  return _withLock(function (ss) {
    var dipakai = ['TARGET_INDIKATOR', 'REALISASI_INDIKATOR', 'DOKUMEN_PENDUKUNG', 'KENDALA_TINDAKLANJUT'].some(function (n) {
      return _readTable(ss, n).some(function (r) { return r.periode_id === p.id; });
    });
    if (dipakai) throw new Error('Periode sudah digunakan. Nonaktifkan saja melalui menu Edit.');
    _deleteById(ss, 'PERIODE', p.id);
    _writeAudit(ss, user, 'DELETE', 'PERIODE', p.id, 'Menghapus periode ' + p.id);
    return true;
  });
}

// ===== Impor Excel: semua baris divalidasi dulu; kalau ada yang salah, tidak ada yang ditulis =====
function _importData(user, p) {
  return _withLock(function (ss) {
    if (!p.rows || !p.rows.length || p.rows.length > 2000) throw new Error('Jumlah baris harus 1 sampai 2000.');
    var salah = [], tulis = {}, n = { baru: 0, diubah: 0 };
    function simpan(tabel, obj) { (tulis[tabel] = tulis[tabel] || {})[obj.id] = obj; }
    function gagal(r, pesan) { salah.push(r.baris + ': ' + pesan); }
    function sama(a, b) { return String(a).trim().toLowerCase() === String(b).trim().toLowerCase(); }

    if (p.modul === 'struktur') _imporStruktur(ss, p.rows, simpan, gagal, sama, n);
    else if (p.modul === 'indikator') _imporIndikator(ss, p.rows, simpan, gagal, sama, n);
    else if (p.modul === 'target') _imporTarget(ss, p, simpan, gagal, sama, n);
    else throw new Error('Jenis impor tidak dikenali.');

    if (salah.length) {
      throw new Error(salah.slice(0, 10).join('\n') + (salah.length > 10 ? '\n... dan ' + (salah.length - 10) + ' kesalahan lain' : ''));
    }
    Object.keys(tulis).forEach(function (tabel) {
      var baris = Object.keys(tulis[tabel]).map(function (id) { return _toDb(tabel, tulis[tabel][id]); });
      _sb('post', tabel.toLowerCase() + '?on_conflict=id', baris, { Prefer: 'resolution=merge-duplicates,return=minimal' });
      delete _cache[tabel];
    });
    _writeAudit(ss, user, 'IMPORT', p.modul.toUpperCase(), '', 'Impor Excel: ' + n.baru + ' baru, ' + n.diubah + ' diubah');
    return n;
  });
}

// Gabungkan nilai baru ke data lama; dicatat hanya kalau memang berubah
function _gabung(tabel, lama, baru, prefix, simpan, n) {
  var hasil = Object.assign({}, lama || { id: _uid(prefix), aktif: true }, baru);
  var berubah = !lama || Object.keys(baru).some(function (k) { return String(lama[k]) !== String(baru[k]); });
  if (berubah) {
    simpan(tabel, hasil);
    n[lama ? 'diubah' : 'baru']++;
  }
  return hasil;
}

function _imporStruktur(ss, rows, simpan, gagal, sama, n) {
  var induk = { SASARAN: ['TUJUAN', 'tujuan_id'], PROGRAM: ['SASARAN', 'sasaran_id'], KEGIATAN: ['PROGRAM', 'program_id'], SUBKEGIATAN: ['KEGIATAN', 'kegiatan_id'] };
  var unit = _readTable(ss, 'UNIT_KERJA');
  var data = {};
  ['TUJUAN', 'SASARAN', 'PROGRAM', 'KEGIATAN', 'SUBKEGIATAN'].forEach(function (tipe) {
    data[tipe] = _readTable(ss, tipe);
    rows.filter(function (r) { return r.tipe === tipe; }).forEach(function (r) {
      var lama = r.id ? data[tipe].filter(function (x) { return x.id === r.id; })[0] : null;
      if (r.id && !lama) return gagal(r, 'ID tidak ditemukan. Kosongkan ID untuk data baru.');
      if (!r.kode || !r.nama) return gagal(r, 'Kode dan Nama wajib diisi.');
      var kembar = data[tipe].some(function (x) { return x !== lama && sama(x.kode, r.kode); });
      if (kembar && (!lama || !sama(lama.kode, r.kode))) return gagal(r, 'Kode ' + r.kode + ' sudah dipakai.');
      var baru = { kode: r.kode, nama: r.nama };
      if (induk[tipe] && (r.induk || !lama)) {
        var i = data[induk[tipe][0]].filter(function (x) { return sama(x.kode, r.induk); })[0];
        if (!i) return gagal(r, 'Kode Induk "' + r.induk + '" tidak ditemukan.');
        baru[induk[tipe][1]] = i.id;
      }
      if (r.unit) {
        var u = unit.filter(function (x) { return sama(x.singkatan, r.unit); })[0];
        if (!u) return gagal(r, 'Unit "' + r.unit + '" tidak ada di Daftar Unit.');
        baru.unit_id = u.id;
      }
      var hasil = _gabung(tipe, lama, baru, tipe.slice(0, 3), simpan, n);
      if (lama) Object.assign(lama, hasil); else data[tipe].push(hasil);
    });
  });
}

function _imporIndikator(ss, rows, simpan, gagal, sama, n) {
  var tabel = { IKU_TUJUAN: 'TUJUAN', IKU_SASARAN: 'SASARAN', PROGRAM: 'PROGRAM', KEGIATAN: 'KEGIATAN', SUBKEGIATAN: 'SUBKEGIATAN', IKK: null };
  var metode = ['MAXIMIZE', 'MINIMIZE', 'MINIMIZE_RATIO', 'EXACT'];
  var semua = _readTable(ss, 'MASTER_INDIKATOR');
  var noIkk = semua.reduce(function (m, x) {
    var c = String(x.kode).match(/^ikk\.(\d+)$/i);
    return c ? Math.max(m, Number(c[1])) : m;
  }, 0);

  rows.forEach(function (r) {
    var lama = r.id ? semua.filter(function (x) { return x.id === r.id; })[0] : null;
    if (r.id && !lama) return gagal(r, 'ID tidak ditemukan. Kosongkan ID untuk data baru.');
    if (!(r.jenis in tabel)) return gagal(r, 'Klasifikasi tidak dikenali (lihat lembar Pilihan).');
    if (!r.nama || !r.satuan) return gagal(r, 'Nama Indikator dan Satuan wajib diisi.');
    var m = r.metode || (lama ? lama.metode_hitung : 'MAXIMIZE');
    if (metode.indexOf(m) === -1) return gagal(r, 'Metode Hitung tidak dikenali.');
    var induk = null;
    if (tabel[r.jenis]) {
      induk = _readTable(ss, tabel[r.jenis]).filter(function (x) { return sama(x.kode, r.induk); })[0];
      if (!induk) return gagal(r, 'Kode Induk "' + r.induk + '" tidak ditemukan pada ' + tabel[r.jenis] + '.');
    }
    var baru = { jenis: r.jenis, objek_id: induk ? induk.id : '', nama: r.nama, satuan: r.satuan, metode_hitung: m };
    var pindah = !lama || lama.objek_id !== baru.objek_id || (r.jenis === 'IKK') !== (lama.jenis === 'IKK');
    if (pindah) baru.kode = induk ? induk.kode : 'IKK.' + ('0' + (++noIkk)).slice(-2);
    if (!lama) Object.assign(baru, { id: _uid('IND'), aktif: true, presisi_desimal: 2, batas_min: 0, batas_max: 100, aturan_pembulatan: 'round', riwayat_json: '[]' });
    _gabung('MASTER_INDIKATOR', lama, baru, 'IND', simpan, n);
  });
}

function _imporTarget(ss, p, simpan, gagal, sama, n) {
  var tahun = String(p.tahun);
  var periode = _readTable(ss, 'PERIODE').filter(function (x) { return String(x.tahun) === tahun; });
  var indikator = _readTable(ss, 'MASTER_INDIKATOR');
  var pejabat = _readTable(ss, 'PEJABAT');
  var pjAktif = _readTable(ss, 'PENANGGUNG_JAWAB').filter(function (x) { return String(x.aktif) !== 'false'; });
  var target = _readTable(ss, 'TARGET_INDIKATOR');
  var hariIni = Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyy-MM-dd');
  function angka(v) { return v === '' ? null : Number(String(v).replace(',', '.')); }

  p.rows.forEach(function (r) {
    var ind = indikator.filter(function (x) { return x.id === r.id; })[0];
    if (!ind) return gagal(r, 'ID indikator tidak ditemukan.');
    var tahunan = angka(r.tahunan), tw = r.tw.map(angka);
    if ([tahunan].concat(tw).some(function (v) { return v !== null && !isFinite(v); })) return gagal(r, 'Target harus berupa angka tanpa pemisah ribuan.');

    if (r.jabatan) {
      var pj = pejabat.filter(function (x) { return sama(x.jabatan, r.jabatan); })[0];
      if (!pj) return gagal(r, 'Jabatan "' + r.jabatan + '" tidak ada di Daftar Pejabat.');
      var sekarang = pjAktif.filter(function (x) { return x.indikator_id === ind.id; });
      if (!sekarang.some(function (x) { return x.pejabat_id === pj.id; })) {
        sekarang.forEach(function (x) { simpan('PENANGGUNG_JAWAB', Object.assign({}, x, { aktif: false, selesai_berlaku: hariIni })); });
        simpan('PENANGGUNG_JAWAB', { id: _uid('PJ'), indikator_id: ind.id, pejabat_id: pj.id, unit_id: pj.unit_id,
          mulai_berlaku: sekarang.length ? hariIni : tahun + '-01-01', selesai_berlaku: '', aktif: true, catatan: 'Impor Excel' });
        n[sekarang.length ? 'diubah' : 'baru']++;
      }
    }

    if (tahunan === null && tw.every(function (v) { return v === null; })) return;
    var lamaSemua = target.filter(function (x) { return x.indikator_id === ind.id && String(x.tahun) === tahun; });
    var setahun = tahunan !== null ? tahunan : (lamaSemua.length ? Number(lamaSemua[0].target_tahunan) : null);
    if (setahun === null) return gagal(r, 'Target Tahunan wajib diisi.');
    ['TW1', 'TW2', 'TW3', 'TW4', 'THN'].forEach(function (kode, i) {
      var per = periode.filter(function (x) { return x.kode === kode; })[0];
      if (!per) { if (i < 4 && tw[i] !== null) gagal(r, 'Periode ' + kode + ' ' + tahun + ' belum dibuat.'); return; }
      var lama = lamaSemua.filter(function (x) { return x.periode_id === per.id; })[0];
      var nilai = kode === 'THN' ? setahun : tw[i];
      if (nilai === null && !lama) return;
      var baru = { indikator_id: ind.id, tahun: tahun, periode_id: per.id, target_tahunan: setahun };
      if (nilai !== null) baru.target_nilai = nilai;
      _gabung('TARGET_INDIKATOR', lama, baru, 'TGT', simpan, n);
    });
  });
}

function _assignPJ(user, p) {
  return _withLock(function (ss) {
    var pejabat = _readTable(ss, 'PEJABAT').filter(function (x) { return x.id === p.pejabat_id; })[0];
    if (!pejabat) throw new Error('Pejabat tidak ditemukan.');
    var all = _readTable(ss, 'PENANGGUNG_JAWAB');
    all.forEach(function (row) {
      if (row.indikator_id === p.indikator_id && String(row.aktif) !== 'false') {
        row.aktif = false;
        row.selesai_berlaku = p.mulai_berlaku;
        _upsertById(ss, 'PENANGGUNG_JAWAB', row);
      }
    });
    var id = _uid('PJ');
    _appendRow(ss, 'PENANGGUNG_JAWAB', {
      id: id,
      indikator_id: p.indikator_id,
      pejabat_id: p.pejabat_id,
      unit_id: pejabat.unit_id,
      mulai_berlaku: p.mulai_berlaku,
      selesai_berlaku: '',
      aktif: true,
      catatan: p.catatan || ''
    });
    _writeAudit(ss, user, 'ASSIGN_PJ', 'PENANGGUNG_JAWAB', p.indikator_id, 'Penetapan PJ ' + pejabat.nama);
    return { id: id };
  });
}

function _saveTarget(user, p) {
  return _withLock(function (ss) {
    var periodeOk = _readTable(ss, 'PERIODE').some(function (r) {
      return r.id === p.periode_id && String(r.tahun) === String(p.tahun);
    });
    if (!periodeOk) throw new Error('Periode belum dipilih atau tidak sesuai tahun. Muat ulang halaman.');
    var all = _readTable(ss, 'TARGET_INDIKATOR');
    var existing = all.filter(function (t) {
      return t.indikator_id === p.indikator_id && String(t.tahun) === String(p.tahun) && t.periode_id === p.periode_id;
    })[0];
    var id = existing ? existing.id : _uid('TGT');
    p.id = id;
    _upsertById(ss, 'TARGET_INDIKATOR', p);
    _writeAudit(ss, user, 'SET_TARGET', 'TARGET_INDIKATOR', p.indikator_id, 'Set target ' + p.target_nilai + ' periode ' + p.periode_id);
    return { id: id };
  });
}

function _submitRealisasi(user, p) {
  return _withLock(function (ss) {
    if (!_canAccessIndicator(ss, user, p.indikator_id)) {
      throw new Error('Anda tidak memiliki kewenangan pada indikator ini.');
    }
    var all = _readTable(ss, 'REALISASI_INDIKATOR');
    var existing = all.filter(function (r) {
      return r.indikator_id === p.indikator_id && String(r.tahun) === String(p.tahun) && r.periode_id === p.periode_id;
    })[0];
    if (existing && existing.status === 'Terverifikasi') {
      throw new Error('Data berstatus Terverifikasi tidak dapat diubah langsung.');
    }

    var pj = _readTable(ss, 'PENANGGUNG_JAWAB').filter(function (x) {
      return x.indikator_id === p.indikator_id && String(x.aktif) !== 'false';
    })[0];

    var realId = existing ? existing.id : _uid('REAL');
    var record = {
      id: realId,
      indikator_id: p.indikator_id,
      tahun: String(p.tahun),
      periode_id: p.periode_id,
      realisasi_nilai: p.realisasi_nilai,
      keterangan: p.keterangan || '',
      status: p.status === 'Draft' ? 'Draft' : 'Menunggu Verifikasi',
      input_by: user.id,
      pj_id: pj ? pj.pejabat_id : '',
      submitted_at: p.status === 'Draft' ? (existing ? existing.submitted_at : '') : new Date().toISOString(),
      verified_by: existing ? existing.verified_by : '',
      verified_at: existing ? existing.verified_at : '',
      catatan_verifikator: existing ? existing.catatan_verifikator : ''
    };
    _upsertById(ss, 'REALISASI_INDIKATOR', record);

    // Upload files ke Google Drive secara privat
    var files = p.files || [];
    if (files.length > 0) {
      var root = _getRootDriveFolder();
      var yFolder = _getOrCreateSubfolder(root, String(p.tahun));
      var indFolder = _getOrCreateSubfolder(yFolder, p.indikator_id);

      files.forEach(function (f) {
        var ext = String(f.ext || '').toLowerCase();
        if (CONFIG.ALLOWED_EXT.indexOf(ext) === -1) throw new Error('Tipe file tidak diizinkan: ' + ext);
        var bytes = Utilities.base64Decode(f.base64);
        if (bytes.length > CONFIG.MAX_FILE_BYTES) throw new Error('Ukuran file melebihi batas 10 MB.');
        var blob = Utilities.newBlob(bytes, f.mimeType || 'application/octet-stream', f.name);
        var driveFile = indFolder.createFile(blob);
        driveFile.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);

        _appendRow(ss, 'DOKUMEN_PENDUKUNG', {
          id: _uid('DOK'),
          realisasi_id: realId,
          indikator_id: p.indikator_id,
          tahun: String(p.tahun),
          periode_id: p.periode_id,
          nama_file: f.name,
          tipe_file: ext,
          ukuran_bytes: bytes.length,
          drive_file_id: driveFile.getId(),
          drive_url: driveFile.getUrl(),
          uploaded_by: user.id,
          uploaded_at: new Date().toISOString(),
          keterangan: 'Bukti dukung realisasi'
        });
      });
    }

    _writeAudit(ss, user, record.status === 'Draft' ? 'SAVE_DRAFT' : 'SUBMIT_REALISASI', 'REALISASI_INDIKATOR', realId, record.status + ' realisasi ' + p.indikator_id);
    return { id: realId };
  });
}

function _deleteDocument(user, p) {
  return _withLock(function (ss) {
    var doc = _readTable(ss, 'DOKUMEN_PENDUKUNG').filter(function (d) { return d.id === p.id; })[0];
    if (!doc) throw new Error('Dokumen tidak ditemukan.');
    if (!_canAccessIndicator(ss, user, doc.indikator_id)) throw new Error('Akses ditolak.');
    var real = _readTable(ss, 'REALISASI_INDIKATOR').filter(function (r) { return r.id === doc.realisasi_id; })[0];
    if (real && real.status === 'Terverifikasi') throw new Error('Dokumen pada realisasi Terverifikasi tidak boleh dihapus.');
    if (doc.drive_file_id) {
      try { DriveApp.getFileById(doc.drive_file_id).setTrashed(true); } catch (_) {}
    }
    _deleteById(ss, 'DOKUMEN_PENDUKUNG', p.id);
    _writeAudit(ss, user, 'DELETE_DOC', 'DOKUMEN_PENDUKUNG', p.id, 'Menghapus dokumen ' + doc.nama_file);
    return true;
  });
}

function _verifyRealisasi(user, p) {
  return _withLock(function (ss) {
    var real = _readTable(ss, 'REALISASI_INDIKATOR').filter(function (r) { return r.id === p.realisasi_id; })[0];
    if (!real) throw new Error('Realisasi tidak ditemukan.');
    if (p.status === 'Dikembalikan untuk Perbaikan' && !String(p.catatan || '').trim()) {
      throw new Error('Catatan perbaikan wajib diisi saat mengembalikan data.');
    }
    real.status = p.status;
    real.verified_by = user.id;
    real.verified_at = new Date().toISOString();
    real.catatan_verifikator = p.catatan || '';
    _upsertById(ss, 'REALISASI_INDIKATOR', real);

    _appendRow(ss, 'RIWAYAT_VERIFIKASI', {
      id: _uid('VER'),
      realisasi_id: real.id,
      status: p.status,
      verifikator_id: user.id,
      verifikator_nama: user.nama,
      waktu: real.verified_at,
      catatan: real.catatan_verifikator
    });
    _writeAudit(ss, user, 'VERIFIKASI', 'REALISASI_INDIKATOR', real.id, p.status + ' (' + real.indikator_id + ')');
    return true;
  });
}

function _correctVerified(user, p) {
  return _withLock(function (ss) {
    var real = _readTable(ss, 'REALISASI_INDIKATOR').filter(function (r) { return r.id === p.realisasi_id; })[0];
    if (!real) throw new Error('Realisasi tidak ditemukan.');
    if (!String(p.alasan || '').trim()) throw new Error('Alasan koreksi wajib diisi.');
    var oldVal = real.realisasi_nilai;
    real.realisasi_nilai = p.realisasi_nilai;
    real.verified_by = user.id;
    real.verified_at = new Date().toISOString();
    real.catatan_verifikator = 'Koreksi tercatat (' + oldVal + ' → ' + p.realisasi_nilai + '): ' + p.alasan;
    _upsertById(ss, 'REALISASI_INDIKATOR', real);

    _appendRow(ss, 'RIWAYAT_VERIFIKASI', {
      id: _uid('VER'),
      realisasi_id: real.id,
      status: 'Koreksi Terverifikasi',
      verifikator_id: user.id,
      verifikator_nama: user.nama,
      waktu: real.verified_at,
      catatan: real.catatan_verifikator
    });
    _writeAudit(ss, user, 'KOREKSI_TERVERIFIKASI', 'REALISASI_INDIKATOR', real.id, real.catatan_verifikator);
    return true;
  });
}

function _saveEvaluasi(user, p) {
  return _withLock(function (ss) {
    var lama = _readTable(ss, 'KENDALA_TINDAKLANJUT').filter(function (k) { return k.id === p.id; })[0];
    if (!_canAccessIndicator(ss, user, p.indikator_id) || (lama && !_canAccessIndicator(ss, user, lama.indikator_id))) {
      throw new Error('Anda tidak memiliki kewenangan pada indikator ini.');
    }
    p.id = p.id || _uid('EVL');
    p.updated_at = new Date().toISOString();
    _upsertById(ss, 'KENDALA_TINDAKLANJUT', p);
    _writeAudit(ss, user, 'EVALUASI', 'KENDALA_TINDAKLANJUT', p.id, 'Update evaluasi ' + p.indikator_id + ' (' + p.status + ')');
    return { id: p.id };
  });
}

function _saveSimpleEntity(user, sheetName, prefix, p, fields) {
  return _withLock(function (ss) {
    var rec = { id: p.id || _uid(prefix) };
    fields.forEach(function (f) { rec[f] = p[f]; });
    _upsertById(ss, sheetName, rec);
    _writeAudit(ss, user, p.id ? 'UPDATE' : 'CREATE', sheetName, rec.id, 'Simpan ' + sheetName + ' ' + rec.id);
    return { id: rec.id };
  });
}

function _savePeriode(user, p) {
  return _withLock(function (ss) {
    var years = _readTable(ss, 'TAHUN_ANGGARAN');
    if (!years.some(function (y) { return String(y.tahun) === String(p.tahun); })) {
      _appendRow(ss, 'TAHUN_ANGGARAN', { tahun: String(p.tahun), label: 'Tahun Anggaran ' + p.tahun, aktif: true });
    }
    _upsertById(ss, 'PERIODE', p);
    _writeAudit(ss, user, 'CREATE', 'PERIODE', p.id, 'Tambah periode ' + p.nama + ' ' + p.tahun);
    return { id: p.id };
  });
}

function _saveUser(user, p) {
  return _withLock(function (ss) {
    var users = _readTable(ss, 'USERS');
    var existing = p.id ? users.filter(function (u) { return u.id === p.id; })[0] : null;
    if (!existing && users.some(function (u) { return String(u.username).toLowerCase() === String(p.username).toLowerCase(); })) {
      throw new Error('Username sudah terdaftar.');
    }
    var salt = existing ? existing.salt : Utilities.getUuid();
    var hash = p.password ? _hash(p.password, salt) : existing.password_hash;
    var rec = {
      id: existing ? existing.id : _uid('USR'),
      username: existing ? existing.username : p.username,
      password_hash: hash,
      salt: salt,
      nama: p.nama,
      role: p.role,
      unit_id: p.unit_id || '',
      pejabat_id: p.pejabat_id || '',
      aktif: p.aktif !== false,
      akses_indikator_ids_json: JSON.stringify(p.akses_indikator_ids || (existing ? _safeJsonParse(existing.akses_indikator_ids_json, []) : []))
    };
    _upsertById(ss, 'USERS', rec);
    _writeAudit(ss, user, existing ? 'UPDATE' : 'CREATE', 'USERS', rec.id, 'Simpan user @' + rec.username + ' (' + rec.role + ')');
    return { id: rec.id };
  });
}

function _savePengaturan(user, p) {
  return _withLock(function (ss) {
    Object.keys(p).forEach(function (k) {
      _write('PENGATURAN', { key: k, value: String(p[k]) }, 'key');
    });
    _writeAudit(ss, user, 'UPDATE', 'PENGATURAN', 'PENGATURAN', 'Pembaruan konfigurasi instansi');
    return true;
  });
}

// ============================================================================
// SHEET HELPERS
// ============================================================================
function _writeAudit(ss, user, aksi, entitas, entitasId, ringkasan) {
  _appendRow(ss, 'AUDIT_LOG', {
    id: _uid('AUD'),
    waktu: new Date().toISOString(),
    user_id: user.id || 'SYSTEM',
    user_nama: user.nama || 'System',
    aksi: aksi,
    entitas: entitas,
    entitas_id: entitasId || '',
    ringkasan: ringkasan
  });
}

function _uid(prefix) {
  return prefix + '-' + Utilities.getUuid().slice(0, 8).toUpperCase();
}

function _boolAktif(o) {
  o.aktif = String(o.aktif) !== 'false';
  return o;
}

function _safeJsonParse(str, fallback) {
  try { return str ? JSON.parse(str) : fallback; } catch (_) { return fallback; }
}
