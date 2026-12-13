// Penghubung ke backend (Google Apps Script). Dipakai oleh semua halaman.
const KUNCI_TOKEN = 'emonev_token';
const KUNCI_USER = 'emonev_user';

class GalatApi extends Error {
  constructor(pesan, kode) { super(pesan); this.kode = kode || 'GALAT'; }
}

function simpanSesi(token, user) {
  sessionStorage.setItem(KUNCI_TOKEN, token);
  sessionStorage.setItem(KUNCI_USER, JSON.stringify(user));
}

function hapusSesi() {
  sessionStorage.removeItem(KUNCI_TOKEN);
  sessionStorage.removeItem(KUNCI_USER);
}

function sudahLogin() {
  return !!sessionStorage.getItem(KUNCI_TOKEN);
}

// Memanggil satu aksi di backend. Mengembalikan data, atau melempar GalatApi berisi pesan yang mudah dipahami.
async function panggilApi(aksi, data) {
  if (!CONFIG.API_URL || CONFIG.API_URL.indexOf('https://script.google.com') !== 0) {
    throw new GalatApi('Alamat backend belum diatur. Isi API_URL pada file config.js.', 'KONFIG');
  }
  let respons;
  try {
    respons = await fetch(CONFIG.API_URL, {
      method: 'POST',
      // text/plain menghindari pemeriksaan CORS tambahan yang tidak didukung Apps Script
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ aksi: aksi, token: sessionStorage.getItem(KUNCI_TOKEN) }, data || {}))
    });
  } catch (e) {
    throw new GalatApi('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.', 'JARINGAN');
  }
  let hasil;
  try {
    hasil = await respons.json();
  } catch (e) {
    throw new GalatApi('Jawaban server tidak dapat dibaca. Pastikan deployment Web App diatur "Siapa saja" dan memakai URL /exec.', 'RESPONS');
  }
  if (!hasil.ok) {
    if (hasil.kode === 'SESI_HABIS' || hasil.kode === 'BELUM_LOGIN') {
      hapusSesi();
      location.replace('index.html?pesan=sesi');
    }
    throw new GalatApi(hasil.pesan || 'Terjadi kesalahan.', hasil.kode);
  }
  return hasil.data;
}
