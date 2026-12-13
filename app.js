// Logika halaman utama setelah login (app.html)
(function () {
  if (!sudahLogin()) { location.replace('index.html'); return; }

  const isi = (id, teks) => { document.getElementById(id).textContent = teks || '-'; };

  function tampilkanProfil(u) {
    isi('nama-pengguna', u.nama_lengkap);
    isi('info-nama', u.nama_lengkap);
    isi('info-email', u.email);
    isi('info-peran', u.nama_role);
    isi('info-unit', u.role_id === 'ROLE_OPERATOR' ? u.nama_unit : (u.nama_unit || 'Seluruh unit kerja'));
    document.getElementById('konten').hidden = false;
    document.getElementById('memuat').hidden = true;
  }

  // Tampilkan dulu data tersimpan, lalu pastikan sesi masih sah di server.
  try { tampilkanProfil(JSON.parse(sessionStorage.getItem(KUNCI_USER))); } catch (e) { /* tunggu server */ }

  panggilApi('saya').then(function (u) {
    sessionStorage.setItem(KUNCI_USER, JSON.stringify(u));
    tampilkanProfil(u);
  }).catch(function (err) {
    document.getElementById('memuat').textContent = err.message;
  });

  document.getElementById('tombol-keluar').addEventListener('click', async function () {
    try { await panggilApi('logout'); } catch (e) { /* tetap keluar */ }
    hapusSesi();
    location.replace('index.html');
  });
})();
