/**
 * Konfigurasi & Konstanta Aplikasi E-MONEV SATPOL PP SMR
 * Mengacu pada PRD v1.0 (14 Desember 2026)
 */
window.APP_CONFIG = {
  APP_NAME: 'E-MONEV SATPOL PP SMR',
  VERSION: '1.0.0',
  // Tempelkan URL Web App Google Apps Script (/exec) di bawah ini sebelum push ke GitHub
  // agar seluruh pengguna yang membuka GitHub Pages otomatis terhubung ke Google Sheets & Drive.
  DEFAULT_GAS_URL: 'https://script.google.com/macros/s/AKfycbyNDcXRP0djKAjYvhCDNORQC0kreLBCVMp8OnpeInbPIGWsu5SLCIDLCQQ9kdJ0DzPxWA/exec',
  STORAGE_KEY: 'emonev_satpolpp_smr_db_v1',
  GAS_URL_KEY: 'emonev_satpolpp_smr_gas_url',
  SESSION_KEY: 'emonev_satpolpp_smr_session',

  ROLES: {
    ADMIN: { code: 'ADMIN', label: 'Admin', badge: 'ADMIN' },
    SUBBAG_PROGRAM: { code: 'SUBBAG_PROGRAM', label: 'Subbagian Program', badge: 'SUBBAG PROGRAM' },
    PJ_INDIKATOR: { code: 'PJ_INDIKATOR', label: 'PJ Indikator', badge: 'PJ INDIKATOR' },
    OPERATOR: { code: 'OPERATOR', label: 'Operator', badge: 'OPERATOR' },
    PIMPINAN: { code: 'PIMPINAN', label: 'Pimpinan', badge: 'PIMPINAN' }
  },

   JENIS_INDIKATOR: [
    { code: 'IKU_TUJUAN', label: 'IKU (Indikator Tujuan)', short: 'IKU Tujuan', attachTo: 'TUJUAN', attachLabel: 'Tujuan' },
    { code: 'IKU_SASARAN', label: 'IKU (Indikator Sasaran)', short: 'IKU Sasaran', attachTo: 'SASARAN', attachLabel: 'Sasaran' },
    { code: 'IKK', label: 'IKK (Indikator Kinerja Kunci)', short: 'IKK', attachTo: 'STANDALONE', attachLabel: 'Berdiri Sendiri' },
    { code: 'PROGRAM', label: 'Indikator Program', short: 'Program', attachTo: 'PROGRAM', attachLabel: 'Program' },
    { code: 'KEGIATAN', label: 'Indikator Kegiatan', short: 'Kegiatan', attachTo: 'KEGIATAN', attachLabel: 'Kegiatan' },
    { code: 'SUBKEGIATAN', label: 'Indikator Subkegiatan', short: 'Subkegiatan', attachTo: 'SUBKEGIATAN', attachLabel: 'Subkegiatan' }
  ],

  METODE_HITUNG: [
    {
      code: 'MAXIMIZE',
      label: 'Semakin Tinggi Semakin Baik (Maximize)',
      desc: 'Capaian = (Realisasi / Target) × 100%'
    },
    {
      code: 'MINIMIZE',
      label: 'Semakin Rendah Semakin Baik (Minimize)',
      desc: 'Capaian = ((2 × Target - Realisasi) / Target) × 100%'
    },
    {
      code: 'MINIMIZE_RATIO',
      label: 'Semakin Rendah Semakin Baik (Rasio Terbalik)',
      desc: 'Capaian = (Target / Realisasi) × 100% (jika Realisasi > 0)'
    },
    {
      code: 'EXACT',
      label: 'Target Tepat (Kesesuaian)',
      desc: 'Capaian = (1 - |Realisasi - Target| / Target) × 100%'
    }
  ],

  STATUS_DATA: {
    DRAFT: 'Draft',
    DIKIRIM: 'Dikirim',
    MENUNGGU_VERIFIKASI: 'Menunggu Verifikasi',
    DIKEMBALIKAN: 'Dikembalikan untuk Perbaikan',
    TERVERIFIKASI: 'Terverifikasi'
  },

  STATUS_TL: ['Belum Mulai', 'Dalam Proses', 'Selesai'],

  JENJANG_PEJABAT: ['Eselon I', 'Eselon II', 'Eselon III', 'Eselon IV', 'Pelaksana / Fungsional'],

  ALLOWED_EXTENSIONS: ['pdf', 'xlsx', 'docx', 'jpg', 'jpeg', 'png'],
  MAX_FILE_SIZE_MB: 10
};
