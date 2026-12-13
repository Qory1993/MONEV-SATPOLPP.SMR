// Logika halaman login (index.html)
(function () {
  if (sudahLogin()) { location.replace('app.html'); return; }

  const form = document.getElementById('form-login');
  const tombol = document.getElementById('tombol-masuk');
  const pesan = document.getElementById('pesan');

  if (new URLSearchParams(location.search).get('pesan') === 'sesi') {
    tampilkan('Sesi Anda telah berakhir. Silakan masuk kembali.', 'info');
  }

  function tampilkan(teks, jenis) {
    pesan.textContent = teks;
    pesan.className = 'pesan pesan-' + jenis;
    pesan.hidden = false;
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    pesan.hidden = true;
    tombol.disabled = true;
    tombol.textContent = 'Memproses...';
    try {
      const d = await panggilApi('login', {
        email: document.getElementById('email').value.trim(),
        password: document.getElementById('password').value
      });
      simpanSesi(d.token, d.user);
      location.replace('app.html');
    } catch (err) {
      tampilkan(err.message, 'galat');
      tombol.disabled = false;
      tombol.textContent = 'Masuk';
      document.getElementById('password').value = '';
    }
  });
})();
