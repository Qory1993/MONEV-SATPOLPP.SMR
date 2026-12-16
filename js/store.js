/**
 * Seed Data Awal Realistis — Satpol PP Kota Samarinda
 * Mengacu pada 20 entitas Google Sheets PRD Bagian 11
 */
window.SeedData = (() => {
  function createInitialDB() {
    return {
      PENGATURAN: {
        nama_pemda: 'Pemerintah Kota Samarinda',
        nama_opd: 'Satuan Polisi Pamong Praja',
        alamat_opd: 'Jl. Balaikota No. 1, Samarinda, Kalimantan Timur',
        kota_ttd: 'Samarinda',
        kepala_nama: 'Anis Siswantini, S.Sos., M.Si',
        kepala_nip: '19720514 199803 2 005',
        kepala_jabatan: 'Kepala Satuan Polisi Pamong Praja',
        kasubbag_nama: 'Qory Ananta, S.STP., M.Si',
        kasubbag_nip: '19880412 201010 1 002',
        max_upload_mb: 10,
        batas_capaian_default: 100,
        tahun_aktif: '2026',
        periode_aktif: 'PER-2026-TW1',
        logo_kop: '',
        updated_at: '2026-12-14T09:00:00Z'
      },

      ROLES: [
        { id: 'ADMIN', nama: 'Admin', deskripsi: 'Mengelola akun, peran, unit kerja, jabatan, dan konfigurasi aplikasi.' },
        { id: 'SUBBAG_PROGRAM', nama: 'Subbagian Program', deskripsi: 'Mengelola master kinerja, indikator, target, PJ, verifikasi, evaluasi, dan laporan.' },
        { id: 'PJ_INDIKATOR', nama: 'PJ Indikator', deskripsi: 'Menginput/mengesahkan realisasi, mengunggah bukti dukung, dan menindaklanjuti catatan verifikasi.' },
        { id: 'OPERATOR', nama: 'Operator', deskripsi: 'Membantu input realisasi dan unggah bukti dukung pada indikator yang diberi akses.' },
        { id: 'PIMPINAN', nama: 'Pimpinan', deskripsi: 'Memantau dashboard capaian lintas unit, kendala, dan tindak lanjut evaluasi.' }
      ],

      UNIT_KERJA: [
        { id: 'UNIT-01', kode: '01', nama: 'Subbagian Program', singkatan: 'Program', warna: '#2b4fa8', aktif: true },
        { id: 'UNIT-02', kode: '02', nama: 'Sekretariat', singkatan: 'Sekretariat', warna: '#0284c7', aktif: true },
        { id: 'UNIT-03', kode: '03', nama: 'Bidang Penegakan Produk Hukum Daerah (PPUD)', singkatan: 'Bid. PPUD', warna: '#7c3aed', aktif: true },
        { id: 'UNIT-04', kode: '04', nama: 'Bidang Ketenteraman dan Ketertiban Umum (Trantibum)', singkatan: 'Bid. Trantibum', warna: '#059669', aktif: true },
        { id: 'UNIT-05', kode: '05', nama: 'Bidang Sumber Daya Aparatur (SDA)', singkatan: 'Bid. SDA', warna: '#d97706', aktif: true },
        { id: 'UNIT-06', kode: '06', nama: 'Bidang Perlindungan Masyarakat (Linmas)', singkatan: 'Bid. Linmas', warna: '#db2777', aktif: true }
      ],

      PEJABAT: [
        { id: 'PJB-01', nama: 'Anis Siswantini, S.Sos., M.Si', nip: '197205141998032005', jabatan: 'Kepala Satuan Polisi Pamong Praja', jenjang: 'Eselon II', unit_id: 'UNIT-02', aktif: true },
        { id: 'PJB-02', nama: 'Drs. Hendra Wijaya, M.AP', nip: '197508192000031004', jabatan: 'Sekretaris Satpol PP', jenjang: 'Eselon III', unit_id: 'UNIT-02', aktif: true },
        { id: 'PJB-03', nama: 'Qory Ananta, S.STP., M.Si', nip: '198804122010101002', jabatan: 'Kepala Subbagian Program', jenjang: 'Eselon IV', unit_id: 'UNIT-01', aktif: true },
        { id: 'PJB-04', nama: 'Surya Pratama, S.H., M.H', nip: '198103222006041007', jabatan: 'Kepala Bidang PPUD', jenjang: 'Eselon III', unit_id: 'UNIT-03', aktif: true },
        { id: 'PJB-05', nama: 'Dedi Kurniawan, S.Sos', nip: '198309112008011003', jabatan: 'Kepala Bidang Trantibum', jenjang: 'Eselon III', unit_id: 'UNIT-04', aktif: true },
        { id: 'PJB-06', nama: 'Rina Marlina, S.Psi., M.M', nip: '198506052009032009', jabatan: 'Kepala Bidang SDA', jenjang: 'Eselon III', unit_id: 'UNIT-05', aktif: true },
        { id: 'PJB-07', nama: 'M. Yusuf Alamsyah, S.IP', nip: '198611172011011005', jabatan: 'Kepala Bidang Linmas', jenjang: 'Eselon III', unit_id: 'UNIT-06', aktif: true },
        { id: 'PJB-08', nama: 'Fajar Ramadhan, S.Kom', nip: '199202142019031004', jabatan: 'Analis Perencanaan Program', jenjang: 'Pelaksana / Fungsional', unit_id: 'UNIT-01', aktif: true }
      ],

      USERS: [
        { id: 'USR-01', username: 'admin', password_demo: 'admin123', nama: 'Administrator Sistem', role: 'ADMIN', unit_id: 'UNIT-01', pejabat_id: 'PJB-08', aktif: true, akses_indikator_ids: [] },
        { id: 'USR-02', username: 'subbag', password_demo: 'subbag123', nama: 'Qory Ananta (Subbag Program)', role: 'SUBBAG_PROGRAM', unit_id: 'UNIT-01', pejabat_id: 'PJB-03', aktif: true, akses_indikator_ids: [] },
        { id: 'USR-03', username: 'pj_trantib', password_demo: 'pj123', nama: 'Dedi Kurniawan (PJ Trantibum)', role: 'PJ_INDIKATOR', unit_id: 'UNIT-04', pejabat_id: 'PJB-05', aktif: true, akses_indikator_ids: [] },
        { id: 'USR-04', username: 'pj_ppud', password_demo: 'pj123', nama: 'Surya Pratama (PJ PPUD)', role: 'PJ_INDIKATOR', unit_id: 'UNIT-03', pejabat_id: 'PJB-04', aktif: true, akses_indikator_ids: [] },
        { id: 'USR-05', username: 'operator', password_demo: 'op123', nama: 'Staf Operator Bidang', role: 'OPERATOR', unit_id: 'UNIT-04', pejabat_id: 'PJB-08', aktif: true, akses_indikator_ids: ['IND-06', 'IND-07', 'IND-08', 'IND-09'] },
        { id: 'USR-06', username: 'pimpinan', password_demo: 'pimpinan123', nama: 'Anis Siswantini (Kasatpol PP)', role: 'PIMPINAN', unit_id: 'UNIT-02', pejabat_id: 'PJB-01', aktif: true, akses_indikator_ids: [] }
      ],

      TAHUN_ANGGARAN: [
        { tahun: '2025', label: 'Tahun Anggaran 2025', aktif: false },
        { tahun: '2026', label: 'Tahun Anggaran 2026', aktif: true },
        { tahun: '2027', label: 'Tahun Anggaran 2027', aktif: false }
      ],

      PERIODE: [
        { id: 'PER-2026-TW1', tahun: '2026', kode: 'TW1', nama: 'Triwulan I', urutan: 1, tenggat: '2026-04-10', aktif: true },
        { id: 'PER-2026-TW2', tahun: '2026', kode: 'TW2', nama: 'Triwulan II', urutan: 2, tenggat: '2026-07-10', aktif: true },
        { id: 'PER-2026-TW3', tahun: '2026', kode: 'TW3', nama: 'Triwulan III', urutan: 3, tenggat: '2026-10-10', aktif: true },
        { id: 'PER-2026-TW4', tahun: '2026', kode: 'TW4', nama: 'Triwulan IV', urutan: 4, tenggat: '2027-01-10', aktif: true },
        { id: 'PER-2026-THN', tahun: '2026', kode: 'THN', nama: 'Tahunan', urutan: 5, tenggat: '2027-01-15', aktif: true },
        { id: 'PER-2025-THN', tahun: '2025', kode: 'THN', nama: 'Tahunan', urutan: 1, tenggat: '2026-01-15', aktif: true }
      ],

      TUJUAN: [
        { id: 'TUJ-01', kode: 'T-01', nama: 'Mewujudkan Ketenteraman, Ketertiban Umum, dan Perlindungan Masyarakat Kota Samarinda yang Kondusif', dokumen_sumber: 'Renstra Satpol PP 2025–2029', aktif: true },
        { id: 'TUJ-02', kode: 'T-02', nama: 'Meningkatkan Tata Kelola Pemerintahan dan Akuntabilitas Kinerja Satpol PP yang Profesional', dokumen_sumber: 'Renstra Satpol PP 2025–2029', aktif: true }
      ],

      SASARAN: [
        { id: 'SAS-01', tujuan_id: 'TUJ-01', kode: 'S-01', nama: 'Meningkatnya Kepatuhan Masyarakat terhadap Perda dan Perkada', aktif: true },
        { id: 'SAS-02', tujuan_id: 'TUJ-01', kode: 'S-02', nama: 'Meningkatnya Ketenteraman, Ketertiban Umum, dan Kesiapsiagaan Linmas', aktif: true },
        { id: 'SAS-03', tujuan_id: 'TUJ-02', kode: 'S-03', nama: 'Meningkatnya Akuntabilitas Kinerja dan Layanan Administrasi Perangkat Daerah', aktif: true }
      ],

      PROGRAM: [
        { id: 'PRG-01', sasaran_id: 'SAS-03', kode: '1.05.01', nama: 'Program Penunjang Urusan Pemerintahan Daerah Kabupaten/Kota', unit_id: 'UNIT-02', aktif: true },
        { id: 'PRG-02', sasaran_id: 'SAS-02', kode: '1.05.02', nama: 'Program Peningkatan Ketenteraman dan Ketertiban Umum', unit_id: 'UNIT-04', aktif: true }
      ],

      KEGIATAN: [
        { id: 'KEG-01', program_id: 'PRG-01', kode: '1.05.01.2.01', nama: 'Perencanaan, Penganggaran, dan Evaluasi Kinerja Perangkat Daerah', unit_id: 'UNIT-01', aktif: true },
        { id: 'KEG-02', program_id: 'PRG-02', kode: '1.05.02.2.01', nama: 'Penanganan Gangguan Ketenteraman dan Ketertiban Umum dalam 1 Daerah Kota', unit_id: 'UNIT-04', aktif: true },
        { id: 'KEG-03', program_id: 'PRG-02', kode: '1.05.02.2.02', nama: 'Penegakan Peraturan Daerah dan Peraturan Kepala Daerah', unit_id: 'UNIT-03', aktif: true },
        { id: 'KEG-04', program_id: 'PRG-02', kode: '1.05.02.2.03', nama: 'Pembinaan Penyidik Pegawai Negeri Sipil (PPNS) Kota', unit_id: 'UNIT-03', aktif: true }
      ],

      SUBKEGIATAN: [
        { id: 'SUB-01', kegiatan_id: 'KEG-01', kode: '1.05.01.2.01.0006', nama: 'Koordinasi dan Penyusunan Laporan Capaian Kinerja dan Ikhtisar Realisasi Kinerja SKPD', unit_id: 'UNIT-01', aktif: true },
        { id: 'SUB-02', kegiatan_id: 'KEG-02', kode: '1.05.02.2.01.0015', nama: 'Pencegahan Gangguan Trantibum melalui Deteksi Dini, Patroli, Pengamanan, dan Pengawalan', unit_id: 'UNIT-04', aktif: true },
        { id: 'SUB-03', kegiatan_id: 'KEG-02', kode: '1.05.02.2.01.0004', nama: 'Pemberdayaan Perlindungan Masyarakat dalam Rangka Ketenteraman dan Ketertiban Umum', unit_id: 'UNIT-06', aktif: true },
        { id: 'SUB-04', kegiatan_id: 'KEG-03', kode: '1.05.02.2.02.0011', nama: 'Penanganan Atas Pelanggaran Peraturan Daerah dan Peraturan Kepala Daerah', unit_id: 'UNIT-03', aktif: true },
        { id: 'SUB-05', kegiatan_id: 'KEG-02', kode: '1.05.02.2.01.0014', nama: 'Peningkatan Kapasitas SDM Satpol PP dan Satlinmas melalui Pelatihan Teknis', unit_id: 'UNIT-05', aktif: true }
      ],

      MASTER_INDIKATOR: [
        {
          id: 'IND-01',
          kode: 'IKU-01',
          nama: 'Persentase Penegakan Perda dan Perkada yang Diselesaikan Sesuai SOP',
          jenis: 'IKU_TUJUAN',
          objek_id: 'TUJ-01',
          satuan: '%',
          metode_hitung: 'MAXIMIZE',
          presisi_desimal: 2,
          batas_min: 0,
          batas_max: 100,
          aturan_pembulatan: 'round',
          definisi: 'Perbandingan jumlah pelanggaran Perda/Perkada yang ditangani tuntas sesuai SOP terhadap total temuan/laporan pelanggaran.',
          sumber_data: 'Bidang PPUD & Register Penegakan Perda',
          dokumen_kinerja: 'Perjanjian Kinerja (PK) Kasatpol PP 2026',
          keterangan: 'Indikator Utama Tujuan 1',
          aktif: true,
          riwayat: [{ waktu: '2026-01-05T08:00:00Z', oleh: 'Subbag Program', ringkasan: 'Inisialisasi master indikator dari PK 2026' }]
        },
        {
          id: 'IND-02',
          kode: 'IKU-02',
          nama: 'Nilai Evaluasi SAKIP Perangkat Daerah',
          jenis: 'IKU_TUJUAN',
          objek_id: 'TUJ-02',
          satuan: 'Poin',
          metode_hitung: 'MAXIMIZE',
          presisi_desimal: 2,
          batas_min: 0,
          batas_max: 100,
          aturan_pembulatan: 'round',
          definisi: 'Nilai hasil evaluasi Akuntabilitas Kinerja Instansi Pemerintah Satpol PP oleh Inspektorat Daerah.',
          sumber_data: 'LHE SAKIP Inspektorat Kota Samarinda',
          dokumen_kinerja: 'Renstra & PK Satpol PP 2026',
          keterangan: 'Kategori BB/A',
          aktif: true,
          riwayat: []
        },
        {
          id: 'IND-03',
          kode: 'IKU-03',
          nama: 'Rata-rata Waktu Respon Penanganan Gangguan Trantibum',
          jenis: 'IKU_SASARAN',
          objek_id: 'SAS-02',
          satuan: 'Menit',
          metode_hitung: 'MINIMIZE',
          presisi_desimal: 1,
          batas_min: 0,
          batas_max: 120,
          aturan_pembulatan: 'round',
          definisi: 'Rata-rata selisih waktu sejak pengaduan gangguan trantibum diterima hingga tim tiba/merespons di lokasi (semakin rendah semakin baik).',
          sumber_data: 'Log Pusat Pengaduan & Patroli Trantibum',
          dokumen_kinerja: 'IKU RPJMD / Renstra 2026',
          keterangan: 'Semakin rendah semakin baik',
          aktif: true,
          riwayat: []
        },
        {
          id: 'IND-04',
          kode: 'IKU-04',
          nama: 'Indeks Kepuasan Masyarakat (IKM) Layanan Satpol PP',
          jenis: 'IKU_SASARAN',
          objek_id: 'SAS-03',
          satuan: 'Nilai',
          metode_hitung: 'MAXIMIZE',
          presisi_desimal: 2,
          batas_min: 0,
          batas_max: 100,
          aturan_pembulatan: 'round',
          definisi: 'Skor survei kepuasan masyarakat terhadap layanan ketertiban dan pengaduan Satpol PP.',
          sumber_data: 'Laporan Survei IKM Sekretariat',
          dokumen_kinerja: 'Renja Satpol PP 2026',
          keterangan: '',
          aktif: true,
          riwayat: []
        },
        {
          id: 'IND-05',
          kode: 'IKK-01',
          nama: 'Persentase Warga Negara yang Memperoleh Layanan Ketenteraman dan Ketertiban Umum (SPM)',
          jenis: 'IKK',
          objek_id: '',
          satuan: '%',
          metode_hitung: 'MAXIMIZE',
          presisi_desimal: 2,
          batas_min: 0,
          batas_max: 100,
          aturan_pembulatan: 'round',
          definisi: 'Capaian Standar Pelayanan Minimal (SPM) sub-urusan ketenteraman dan ketertiban umum di Kota Samarinda.',
          sumber_data: 'Aplikasi SPM & Rekap LPPD',
          dokumen_kinerja: 'Permendagri SPM & LPPD 2026',
          keterangan: 'IKK berdiri sendiri sesuai struktur PRD',
          aktif: true,
          riwayat: []
        },
        {
          id: 'IND-06',
          kode: 'PRG-02-01',
          nama: 'Persentase Penyelenggaraan Ketenteraman dan Ketertiban Umum yang Kondusif',
          jenis: 'PROGRAM',
          objek_id: 'PRG-02',
          satuan: '%',
          metode_hitung: 'MAXIMIZE',
          presisi_desimal: 2,
          batas_min: 0,
          batas_max: 100,
          aturan_pembulatan: 'round',
          definisi: 'Persentase kegiatan patroli, pengamanan, dan penanganan gangguan trantibum yang terselesaikan.',
          sumber_data: 'Laporan Bidang Trantibum',
          dokumen_kinerja: 'DPA Satpol PP 2026',
          keterangan: '',
          aktif: true,
          riwayat: []
        },
        {
          id: 'IND-07',
          kode: 'KEG-02-01',
          nama: 'Jumlah Pelanggaran dan Pengaduan Trantibum yang Ditangani',
          jenis: 'KEGIATAN',
          objek_id: 'KEG-02',
          satuan: 'Kasus',
          metode_hitung: 'MAXIMIZE',
          presisi_desimal: 0,
          batas_min: 0,
          batas_max: 120,
          aturan_pembulatan: 'round',
          definisi: 'Total laporan kasus gangguan ketenteraman dan ketertiban umum yang ditangani sepanjang periode.',
          sumber_data: 'Register Pengaduan Trantibum',
          dokumen_kinerja: 'DPA 2026',
          keterangan: '',
          aktif: true,
          riwayat: []
        },
        {
          id: 'IND-08',
          kode: 'SUB-02-01',
          nama: 'Jumlah Laporan Patroli Pencegahan Gangguan Trantibum dan Pengamanan',
          jenis: 'SUBKEGIATAN',
          objek_id: 'SUB-02',
          satuan: 'Laporan',
          metode_hitung: 'MAXIMIZE',
          presisi_desimal: 0,
          batas_min: 0,
          batas_max: 100,
          aturan_pembulatan: 'round',
          definisi: 'Jumlah laporan pelaksanaan patroli rutin, pengamanan objek vital, dan pengawalan.',
          sumber_data: 'Berita Acara Patroli Harian',
          dokumen_kinerja: 'DPA 2026',
          keterangan: '',
          aktif: true,
          riwayat: []
        },
        {
          id: 'IND-09',
          kode: 'SUB-04-01',
          nama: 'Jumlah Laporan Penanganan Atas Pelanggaran Perda dan Perkada Sesuai SOP',
          jenis: 'SUBKEGIATAN',
          objek_id: 'SUB-04',
          satuan: 'Laporan',
          metode_hitung: 'MAXIMIZE',
          presisi_desimal: 0,
          batas_min: 0,
          batas_max: 100,
          aturan_pembulatan: 'round',
          definisi: 'Jumlah laporan penindakan/penertiban pelanggaran Perda dan Perkada oleh Bidang PPUD.',
          sumber_data: 'BAP & Laporan Penertiban PPUD',
          dokumen_kinerja: 'DPA 2026',
          keterangan: '',
          aktif: true,
          riwayat: []
        },
        {
          id: 'IND-10',
          kode: 'SUB-01-01',
          nama: 'Jumlah Laporan Capaian Kinerja dan Ikhtisar Realisasi Kinerja SKPD',
          jenis: 'SUBKEGIATAN',
          objek_id: 'SUB-01',
          satuan: 'Laporan',
          metode_hitung: 'MAXIMIZE',
          presisi_desimal: 0,
          batas_min: 0,
          batas_max: 100,
          aturan_pembulatan: 'round',
          definisi: 'Jumlah dokumen laporan kinerja periodik (RFK/LKjIP/Monev) yang disusun tepat waktu.',
          sumber_data: 'Arsip Subbagian Program',
          dokumen_kinerja: 'DPA 2026',
          keterangan: '',
          aktif: true,
          riwayat: []
        },
        {
          id: 'IND-11',
          kode: 'SUB-03-01',
          nama: 'Jumlah Dokumen Pemberdayaan Satlinmas dalam Rangka Trantibum',
          jenis: 'SUBKEGIATAN',
          objek_id: 'SUB-03',
          satuan: 'Dokumen',
          metode_hitung: 'MAXIMIZE',
          presisi_desimal: 0,
          batas_min: 0,
          batas_max: 100,
          aturan_pembulatan: 'round',
          definisi: 'Dokumen pelaksanaan pembinaan dan pemberdayaan anggota Satlinmas di kelurahan/kecamatan.',
          sumber_data: 'Laporan Bidang Linmas',
          dokumen_kinerja: 'DPA 2026',
          keterangan: '',
          aktif: true,
          riwayat: []
        }
      ],

      PENANGGUNG_JAWAB: [
        { id: 'PJ-01', indikator_id: 'IND-01', pejabat_id: 'PJB-04', unit_id: 'UNIT-03', mulai_berlaku: '2026-01-01', selesai_berlaku: '', aktif: true, catatan: 'SK Kasatpol PP Penetapan PJ Indikator 2026' },
        { id: 'PJ-02', indikator_id: 'IND-02', pejabat_id: 'PJB-03', unit_id: 'UNIT-01', mulai_berlaku: '2026-01-01', selesai_berlaku: '', aktif: true, catatan: 'SK Kasatpol PP Penetapan PJ Indikator 2026' },
        { id: 'PJ-03', indikator_id: 'IND-03', pejabat_id: 'PJB-05', unit_id: 'UNIT-04', mulai_berlaku: '2026-01-01', selesai_berlaku: '', aktif: true, catatan: 'Penanggung Jawab Respon Cepat Trantibum' },
        { id: 'PJ-04', indikator_id: 'IND-04', pejabat_id: 'PJB-02', unit_id: 'UNIT-02', mulai_berlaku: '2026-01-01', selesai_berlaku: '', aktif: true, catatan: 'Sekretariat pelaksana survei IKM' },
        { id: 'PJ-05', indikator_id: 'IND-05', pejabat_id: 'PJB-05', unit_id: 'UNIT-04', mulai_berlaku: '2026-01-01', selesai_berlaku: '', aktif: true, catatan: 'Koordinator Data SPM Trantibum' },
        { id: 'PJ-06', indikator_id: 'IND-06', pejabat_id: 'PJB-05', unit_id: 'UNIT-04', mulai_berlaku: '2026-01-01', selesai_berlaku: '', aktif: true, catatan: '' },
        { id: 'PJ-07', indikator_id: 'IND-07', pejabat_id: 'PJB-05', unit_id: 'UNIT-04', mulai_berlaku: '2026-01-01', selesai_berlaku: '', aktif: true, catatan: '' },
        { id: 'PJ-08', indikator_id: 'IND-08', pejabat_id: 'PJB-05', unit_id: 'UNIT-04', mulai_berlaku: '2026-01-01', selesai_berlaku: '', aktif: true, catatan: '' },
        { id: 'PJ-09', indikator_id: 'IND-09', pejabat_id: 'PJB-04', unit_id: 'UNIT-03', mulai_berlaku: '2026-01-01', selesai_berlaku: '', aktif: true, catatan: '' },
        { id: 'PJ-10', indikator_id: 'IND-10', pejabat_id: 'PJB-03', unit_id: 'UNIT-01', mulai_berlaku: '2026-01-01', selesai_berlaku: '', aktif: true, catatan: '' }
        // IND-11 sengaja belum ditetapkan PJ untuk mendemonstrasikan penanda TGT-04
      ],

      TARGET_INDIKATOR: [
        { id: 'TGT-01', indikator_id: 'IND-01', tahun: '2026', periode_id: 'PER-2026-TW1', target_nilai: 85, target_tahunan: 90, keterangan: 'Target Triwulan I' },
        { id: 'TGT-02', indikator_id: 'IND-02', tahun: '2026', periode_id: 'PER-2026-TW1', target_nilai: 75, target_tahunan: 78, keterangan: 'Evaluasi internal TW1' },
        { id: 'TGT-03', indikator_id: 'IND-03', tahun: '2026', periode_id: 'PER-2026-TW1', target_nilai: 30, target_tahunan: 30, keterangan: 'Maksimal 30 menit respon' },
        { id: 'TGT-04', indikator_id: 'IND-04', tahun: '2026', periode_id: 'PER-2026-TW1', target_nilai: 84, target_tahunan: 85, keterangan: '' },
        { id: 'TGT-05', indikator_id: 'IND-05', tahun: '2026', periode_id: 'PER-2026-TW1', target_nilai: 100, target_tahunan: 100, keterangan: 'Target SPM Nasional 100%' },
        { id: 'TGT-06', indikator_id: 'IND-06', tahun: '2026', periode_id: 'PER-2026-TW1', target_nilai: 88, target_tahunan: 92, keterangan: '' },
        { id: 'TGT-07', indikator_id: 'IND-07', tahun: '2026', periode_id: 'PER-2026-TW1', target_nilai: 60, target_tahunan: 240, keterangan: '' },
        { id: 'TGT-08', indikator_id: 'IND-08', tahun: '2026', periode_id: 'PER-2026-TW1', target_nilai: 12, target_tahunan: 48, keterangan: '4 laporan/bulan' },
        { id: 'TGT-09', indikator_id: 'IND-09', tahun: '2026', periode_id: 'PER-2026-TW1', target_nilai: 15, target_tahunan: 60, keterangan: '' },
        { id: 'TGT-10', indikator_id: 'IND-10', tahun: '2026', periode_id: 'PER-2026-TW1', target_nilai: 3, target_tahunan: 12, keterangan: '' }
      ],

      REALISASI_INDIKATOR: [
        {
          id: 'REAL-01', indikator_id: 'IND-01', tahun: '2026', periode_id: 'PER-2026-TW1',
          realisasi_nilai: 82.5, keterangan: 'Sebagian besar kasus PKL dan reklame telah ditangani sesuai SOP.',
          status: 'Terverifikasi', input_by: 'USR-04', pj_id: 'PJB-04',
          submitted_at: '2026-04-04T10:15:00Z', verified_by: 'USR-02', verified_at: '2026-04-05T14:20:00Z',
          catatan_verifikator: 'Sesuai rekap register penertiban Q1.'
        },
        {
          id: 'REAL-02', indikator_id: 'IND-02', tahun: '2026', periode_id: 'PER-2026-TW1',
          realisasi_nilai: 76.4, keterangan: 'Penilaian mandiri SAKIP triwulan I meningkat pada komponen pengukuran.',
          status: 'Terverifikasi', input_by: 'USR-02', pj_id: 'PJB-03',
          submitted_at: '2026-04-03T09:00:00Z', verified_by: 'USR-02', verified_at: '2026-04-03T11:30:00Z',
          catatan_verifikator: 'Dokumen LHE internal lengkap.'
        },
        {
          id: 'REAL-03', indikator_id: 'IND-03', tahun: '2026', periode_id: 'PER-2026-TW1',
          realisasi_nilai: 26, keterangan: 'Rata-rata waktu respon tim URC Trantibum mencapai 26 menit (lebih cepat dari batas 30 menit).',
          status: 'Menunggu Verifikasi', input_by: 'USR-05', pj_id: 'PJB-05',
          submitted_at: '2026-04-06T08:40:00Z', verified_by: '', verified_at: '',
          catatan_verifikator: ''
        },
        {
          id: 'REAL-04', indikator_id: 'IND-05', tahun: '2026', periode_id: 'PER-2026-TW1',
          realisasi_nilai: 94.2, keterangan: 'Masih ada 2 laporan kelurahan yang sedang direkap.',
          status: 'Dikembalikan untuk Perbaikan', input_by: 'USR-03', pj_id: 'PJB-05',
          submitted_at: '2026-04-05T13:10:00Z', verified_by: 'USR-02', verified_at: '2026-04-06T09:10:00Z',
          catatan_verifikator: 'Mohon lampirkan rekap berita acara layanan SPM bulan Maret sebelum diverifikasi.'
        },
        {
          id: 'REAL-05', indikator_id: 'IND-07', tahun: '2026', periode_id: 'PER-2026-TW1',
          realisasi_nilai: 54, keterangan: '54 kasus pengaduan trantibum selesai ditindaklanjuti.',
          status: 'Terverifikasi', input_by: 'USR-05', pj_id: 'PJB-05',
          submitted_at: '2026-04-04T15:00:00Z', verified_by: 'USR-02', verified_at: '2026-04-05T10:00:00Z',
          catatan_verifikator: 'Terverifikasi sesuai log aduan.'
        },
        {
          id: 'REAL-06', indikator_id: 'IND-08', tahun: '2026', periode_id: 'PER-2026-TW1',
          realisasi_nilai: 12, keterangan: '12 laporan patroli rutin dan pengamanan telah disusun.',
          status: 'Menunggu Verifikasi', input_by: 'USR-05', pj_id: 'PJB-05',
          submitted_at: '2026-04-07T09:20:00Z', verified_by: '', verified_at: '',
          catatan_verifikator: ''
        },
        {
          id: 'REAL-07', indikator_id: 'IND-09', tahun: '2026', periode_id: 'PER-2026-TW1',
          realisasi_nilai: 11, keterangan: 'Draft rekap operasi Yustisi dan penertiban Perda.',
          status: 'Draft', input_by: 'USR-04', pj_id: 'PJB-04',
          submitted_at: '', verified_by: '', verified_at: '',
          catatan_verifikator: ''
        },
        {
          id: 'REAL-08', indikator_id: 'IND-10', tahun: '2026', periode_id: 'PER-2026-TW1',
          realisasi_nilai: 3, keterangan: 'Laporan RFK Januari, Februari, dan Maret selesai tepat waktu.',
          status: 'Terverifikasi', input_by: 'USR-02', pj_id: 'PJB-03',
          submitted_at: '2026-04-02T16:00:00Z', verified_by: 'USR-02', verified_at: '2026-04-02T16:30:00Z',
          catatan_verifikator: 'Lengkap.'
        }
      ],

      DOKUMEN_PENDUKUNG: [
        {
          id: 'DOK-01', realisasi_id: 'REAL-01', indikator_id: 'IND-01', tahun: '2026', periode_id: 'PER-2026-TW1',
          nama_file: 'Rekap_Penegakan_Perda_TW1_2026.pdf', tipe_file: 'pdf', ukuran_bytes: 482310,
          drive_file_id: 'demo-drive-01', drive_url: '#', uploaded_by: 'USR-04', uploaded_at: '2026-04-04T10:14:00Z',
          keterangan: 'Register penegakan Perda & BAP Q1'
        },
        {
          id: 'DOK-02', realisasi_id: 'REAL-02', indikator_id: 'IND-02', tahun: '2026', periode_id: 'PER-2026-TW1',
          nama_file: 'LHE_SAKIP_Internal_TW1_2026.pdf', tipe_file: 'pdf', ukuran_bytes: 318020,
          drive_file_id: 'demo-drive-02', drive_url: '#', uploaded_by: 'USR-02', uploaded_at: '2026-04-03T08:59:00Z',
          keterangan: 'Kertas kerja evaluasi SAKIP internal'
        },
        {
          id: 'DOK-03', realisasi_id: 'REAL-03', indikator_id: 'IND-03', tahun: '2026', periode_id: 'PER-2026-TW1',
          nama_file: 'Log_Respon_Patroli_URC_TW1.xlsx', tipe_file: 'xlsx', ukuran_bytes: 128400,
          drive_file_id: 'demo-drive-03', drive_url: '#', uploaded_by: 'USR-05', uploaded_at: '2026-04-06T08:38:00Z',
          keterangan: 'Data log waktu respon pengaduan masyarakat'
        },
        {
          id: 'DOK-04', realisasi_id: 'REAL-05', indikator_id: 'IND-07', tahun: '2026', periode_id: 'PER-2026-TW1',
          nama_file: 'Rekap_Pengaduan_Trantibum_Q1.pdf', tipe_file: 'pdf', ukuran_bytes: 615200,
          drive_file_id: 'demo-drive-04', drive_url: '#', uploaded_by: 'USR-05', uploaded_at: '2026-04-04T14:58:00Z',
          keterangan: 'Bukti dokumentasi penanganan 54 aduan'
        },
        {
          id: 'DOK-05', realisasi_id: 'REAL-08', indikator_id: 'IND-10', tahun: '2026', periode_id: 'PER-2026-TW1',
          nama_file: 'Tanda_Terima_Laporan_RFK_Q1.pdf', tipe_file: 'pdf', ukuran_bytes: 215000,
          drive_file_id: 'demo-drive-05', drive_url: '#', uploaded_by: 'USR-02', uploaded_at: '2026-04-02T15:58:00Z',
          keterangan: 'Bukti penyampaian laporan RFK Jan-Mar'
        }
      ],

      RIWAYAT_VERIFIKASI: [
        { id: 'VER-01', realisasi_id: 'REAL-01', status: 'Terverifikasi', verifikator_id: 'USR-02', verifikator_nama: 'Qory Ananta (Subbag Program)', waktu: '2026-04-05T14:20:00Z', catatan: 'Sesuai rekap register penertiban Q1.' },
        { id: 'VER-02', realisasi_id: 'REAL-02', status: 'Terverifikasi', verifikator_id: 'USR-02', verifikator_nama: 'Qory Ananta (Subbag Program)', waktu: '2026-04-03T11:30:00Z', catatan: 'Dokumen LHE internal lengkap.' },
        { id: 'VER-03', realisasi_id: 'REAL-04', status: 'Dikembalikan untuk Perbaikan', verifikator_id: 'USR-02', verifikator_nama: 'Qory Ananta (Subbag Program)', waktu: '2026-04-06T09:10:00Z', catatan: 'Mohon lampirkan rekap berita acara layanan SPM bulan Maret sebelum diverifikasi.' },
        { id: 'VER-04', realisasi_id: 'REAL-05', status: 'Terverifikasi', verifikator_id: 'USR-02', verifikator_nama: 'Qory Ananta (Subbag Program)', waktu: '2026-04-05T10:00:00Z', catatan: 'Terverifikasi sesuai log aduan.' },
        { id: 'VER-05', realisasi_id: 'REAL-08', status: 'Terverifikasi', verifikator_id: 'USR-02', verifikator_nama: 'Qory Ananta (Subbag Program)', waktu: '2026-04-02T16:30:00Z', catatan: 'Lengkap.' }
      ],

      KENDALA_TINDAKLANJUT: [
        {
          id: 'EVL-01', indikator_id: 'IND-01', tahun: '2026', periode_id: 'PER-2026-TW1',
          kendala: 'Keterbatasan personel PPNS saat operasi penertiban serentak di 3 kecamatan.',
          rekomendasi: 'Penjadwalan piket gabungan Bidang PPUD dan Trantibum serta pengusulan diklat PPNS.',
          pj_tl_pejabat_id: 'PJB-04', tenggat: '2026-05-30', status: 'Dalam Proses',
          progres_catatan: 'Draft jadwal operasi gabungan telah disusun.', updated_at: '2026-04-08T10:00:00Z'
        },
        {
          id: 'EVL-02', indikator_id: 'IND-07', tahun: '2026', periode_id: 'PER-2026-TW1',
          kendala: 'Lonjakan aduan PKL musiman menjelang hari besar membuat 6 kasus bergeser ke awal TW II.',
          rekomendasi: 'Optimalisasi patroli preventif pada titik rawan pagi dan malam.',
          pj_tl_pejabat_id: 'PJB-05', tenggat: '2026-05-15', status: 'Selesai',
          progres_catatan: '6 kasus sisa telah diselesaikan pada minggu ke-1 April.', updated_at: '2026-04-09T14:15:00Z'
        }
      ],

      AUDIT_LOG: [
        { id: 'AUD-01', waktu: '2026-04-02T16:30:00Z', user_id: 'USR-02', user_nama: 'Qory Ananta (Subbag Program)', aksi: 'VERIFIKASI_SETUJU', entitas: 'REALISASI_INDIKATOR', entitas_id: 'REAL-08', ringkasan: 'Menyetujui realisasi IND-10 Periode TW1 2026 (3 Laporan).' },
        { id: 'AUD-02', waktu: '2026-04-05T14:20:00Z', user_id: 'USR-02', user_nama: 'Qory Ananta (Subbag Program)', aksi: 'VERIFIKASI_SETUJU', entitas: 'REALISASI_INDIKATOR', entitas_id: 'REAL-01', ringkasan: 'Menyetujui realisasi IND-01 Periode TW1 2026 (82.5%).' },
        { id: 'AUD-03', waktu: '2026-04-06T09:10:00Z', user_id: 'USR-02', user_nama: 'Qory Ananta (Subbag Program)', aksi: 'VERIFIKASI_KEMBALIKAN', entitas: 'REALISASI_INDIKATOR', entitas_id: 'REAL-04', ringkasan: 'Mengembalikan realisasi IND-05 untuk melengkapi berita acara Maret.' }
      ]
    };
  }

  return { createInitialDB };
})();
