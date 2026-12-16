/**
 * Dashboard View (Menyerupai Referensi UI eSakip + Kebutuhan PRD Bagian 10)
 */
window.ViewsDashboard = (() => {
  let chartInstance = null;
  let state = {
    jenisTab: 'IKU_TUJUAN',
    bottomTab: 'unit',
    filterUnit: '',
    filterPJ: ''
  };

  function getFilteredRecords() {
    const db = Store.getDB();
    const tahun = App.state.tahun;
    const periodeId = App.state.periodeId;
    const user = Store.getCurrentUser();

    let indicators = (db.MASTER_INDIKATOR || []).filter(i => i.aktif !== false);

    // Jika PJ / Operator, tawarkan opsi/cakupan indikator terkait pada mode tertentu
    if (user?.role === 'PJ_INDIKATOR' || user?.role === 'OPERATOR') {
      const own = indicators.filter(ind => Store.canAccessIndicatorForInput(ind));
      if (own.length > 0) indicators = own;
    }

    return indicators.map(ind => {
      const pjRel = Store.getActivePJRecord(ind.id);
      const pejabat = pjRel ? db.PEJABAT.find(p => p.id === pjRel.pejabat_id) : null;
      const unitId = Store.getIndicatorUnitId(ind);
      const unit = unitId ? db.UNIT_KERJA.find(u => u.id === unitId) : null;
      const target = db.TARGET_INDIKATOR.find(t => t.indikator_id === ind.id && t.tahun === tahun && t.periode_id === periodeId) || null;
      const realisasi = db.REALISASI_INDIKATOR.find(r => r.indikator_id === ind.id && r.tahun === tahun && r.periode_id === periodeId) || null;
      const docs = realisasi
        ? db.DOKUMEN_PENDUKUNG.filter(d => d.realisasi_id === realisasi.id)
        : db.DOKUMEN_PENDUKUNG.filter(d => d.indikator_id === ind.id && d.tahun === tahun && d.periode_id === periodeId);

      const hasil = Calc.hitungCapaian(ind, target?.target_nilai, realisasi?.realisasi_nilai);
      const status = realisasi?.status || 'Belum Dilaporkan';

      return {
        ind,
        pjRel,
        pejabat,
        unit,
        target,
        realisasi,
        docs,
        hasil,
        status
      };
    }).filter(row => {
      if (state.filterUnit && row.unit?.id !== state.filterUnit) return false;
      if (state.filterPJ && row.pejabat?.id !== state.filterPJ) return false;
      return true;
    });
  }

  function render() {
    const db = Store.getDB();
    const user = Store.getCurrentUser();
    const tahun = App.state.tahun;
    const periodeObj = db.PERIODE.find(p => p.id === App.state.periodeId);
    const records = getFilteredRecords();

    const totalInd = records.length;
    const withPJ = records.filter(r => Boolean(r.pjRel)).length;
    const withTarget = records.filter(r => Boolean(r.target && r.target.target_nilai !== '' && r.target.target_nilai !== null)).length;
    const terverifikasi = records.filter(r => r.status === 'Terverifikasi');
    const menunggu = records.filter(r => r.status === 'Menunggu Verifikasi' || r.status === 'Dikirim');
    const dikembalikan = records.filter(r => r.status === 'Dikembalikan untuk Perbaikan');
    const draft = records.filter(r => r.status === 'Draft');
    const belumLapor = records.filter(r => r.status === 'Belum Dilaporkan');
    const adaBukti = records.filter(r => r.docs.length > 0).length;

    // Rata-rata capaian dari data terverifikasi (atau semua yang computable jika belum ada terverifikasi)
    const verifiedComputable = terverifikasi.filter(r => r.hasil.computable);
    const allComputable = records.filter(r => r.hasil.computable);
    const avgBase = verifiedComputable.length > 0 ? verifiedComputable : allComputable;
    const avgCapaian = avgBase.length > 0
      ? avgBase.reduce((acc, r) => acc + r.hasil.capaian, 0) / avgBase.length
      : 0;

    // Persentase kelengkapan terverifikasi untuk donut center
    const pctTerverifikasi = totalInd > 0 ? (terverifikasi.length / totalInd) * 100 : 0;

    // Indikator belum lengkap / belum dilaporkan / belum capai target
    const belumLengkap = records.filter(r => r.status === 'Belum Dilaporkan' || r.status === 'Draft' || r.status === 'Dikembalikan untuk Perbaikan' || r.docs.length === 0);
    const belumTercapai = records.filter(r => r.hasil.computable && !r.hasil.tercapai);

    // Kelompokkan indikator belum lengkap per Unit Kerja (untuk kartu bawah kiri mirip "Sub Kegiatan Belum Tertagging")
    const unitAlertsMap = {};
    belumLengkap.forEach(r => {
      const uid = r.unit?.id || 'UNASSIGNED';
      if (!unitAlertsMap[uid]) {
        unitAlertsMap[uid] = {
          nama: r.unit?.nama || 'Belum Ditetapkan Unit / PJ',
          singkatan: r.unit?.singkatan || '??',
          warna: r.unit?.warna || '#64748b',
          count: 0,
          missingPj: 0,
          missingBukti: 0
        };
      }
      unitAlertsMap[uid].count++;
      if (!r.pjRel) unitAlertsMap[uid].missingPj++;
      if (r.docs.length === 0) unitAlertsMap[uid].missingBukti++;
    });
    const unitAlerts = Object.values(unitAlertsMap).sort((a, b) => b.count - a.count);

    // Tab Indikator Kinerja
    const tabRecords = records.filter(r => r.ind.jenis === state.jenisTab);
    const shownTabRecords = tabRecords.slice(0, 5);

    // Ringkasan per Unit Kerja (untuk kartu bawah kanan)
    const unitSummary = (db.UNIT_KERJA || []).map(u => {
      const uRows = records.filter(r => r.unit?.id === u.id);
      const uVerif = uRows.filter(r => r.status === 'Terverifikasi').length;
      const uTunggu = uRows.filter(r => r.status === 'Menunggu Verifikasi' || r.status === 'Dikirim').length;
      const uComp = uRows.filter(r => r.hasil.computable);
      const uAvg = uComp.length ? uComp.reduce((s, x) => s + x.hasil.capaian, 0) / uComp.length : null;
      return { unit: u, total: uRows.length, verif: uVerif, tunggu: uTunggu, avg: uAvg };
    }).filter(x => x.total > 0);

    const tlAktif = (db.KENDALA_TINDAKLANJUT || []).filter(k => k.tahun === tahun);

    const roleSubtitle = user?.role === 'PJ_INDIKATOR' || user?.role === 'OPERATOR'
      ? `Menampilkan ${totalInd} indikator kewenangan Anda pada periode ${periodeObj?.nama || '-'} ${tahun}`
      : `Ringkasan kinerja terpusat · ${periodeObj?.nama || '-'} Tahun ${tahun}`;

    const html = `
      <div class="space-y-5">
        <!-- Filter Bar Ringkas (DASH-04) -->
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-lg font-bold text-slate-800">Dashboard Kinerja</h1>
            <p class="text-xs text-slate-500">${UI.esc(roleSubtitle)}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <select onchange="ViewsDashboard.setFilter('filterUnit', this.value)" class="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none">
              <option value="">Semua Unit Kerja</option>
              ${(db.UNIT_KERJA || []).map(u => `<option value="${u.id}" ${state.filterUnit === u.id ? 'selected' : ''}>${UI.esc(u.singkatan)}</option>`).join('')}
            </select>
            <select onchange="ViewsDashboard.setFilter('filterPJ', this.value)" class="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none">
              <option value="">Semua Penanggung Jawab</option>
              ${(db.PEJABAT || []).map(p => `<option value="${p.id}" ${state.filterPJ === p.id ? 'selected' : ''}>${UI.esc(p.nama)}</option>`).join('')}
            </select>
            ${user?.role === 'PJ_INDIKATOR' || user?.role === 'OPERATOR' ? `
              <button type="button" onclick="App.navigate('realisasi')" class="px-3.5 py-1.5 rounded-xl bg-[#2b4fa8] hover:bg-[#22408c] text-white text-xs font-semibold transition">
                + Input Realisasi
              </button>
            ` : `
              <button type="button" onclick="App.navigate('verifikasi')" class="px-3.5 py-1.5 rounded-xl bg-[#2b4fa8] hover:bg-[#22408c] text-white text-xs font-semibold transition">
                Antrean Verifikasi (${menunggu.length})
              </button>
            `}
          </div>
        </div>

        <!-- Baris 1: 2 Kartu KPI Lebar (persis pola atas eSakip) -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="card-esakip p-5 flex items-center gap-4">
            <div class="w-12 h-12 rounded-full bg-blue-50 border border-blue-100 text-[#2b4fa8] flex items-center justify-center shrink-0">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
            </div>
            <div class="min-w-0 flex-1">
              <div class="text-xs font-medium text-slate-500">Total Indikator Aktif &amp; Kelengkapan Target</div>
              <div class="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">${totalInd} Indikator</div>
              <div class="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-slate-500">
                <span><strong class="text-slate-700">${withPJ}/${totalInd}</strong> memiliki PJ</span>
                <span>•</span>
                <span><strong class="text-slate-700">${withTarget}/${totalInd}</strong> bertarget</span>
                <span>•</span>
                <span><strong class="text-slate-700">${adaBukti}/${totalInd}</strong> berbukti dukung</span>
              </div>
            </div>
          </div>

          <div class="card-esakip p-5 flex items-center gap-4">
            <div class="w-12 h-12 rounded-full bg-blue-50 border border-blue-100 text-[#2b4fa8] flex items-center justify-center shrink-0">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            </div>
            <div class="min-w-0 flex-1">
              <div class="text-xs font-medium text-slate-500">Rata-rata Capaian Kinerja (${verifiedComputable.length ? 'Data Terverifikasi' : 'Sementara'})</div>
              <div class="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">${avgCapaian.toFixed(2)}%</div>
              <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-[11px]">
                <span class="text-emerald-600 font-semibold">${terverifikasi.length} Terverifikasi</span>
                <span class="text-slate-300">•</span>
                <span class="text-blue-600 font-semibold">${menunggu.length} Menunggu</span>
                <span class="text-slate-300">•</span>
                <span class="text-rose-600 font-semibold">${dikembalikan.length} Dikembalikan</span>
                <span class="text-slate-300">•</span>
                <span class="text-amber-600 font-semibold">${draft.length} Draft</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Baris 2: Diagram Donat (Kiri) + Tabel Indikator Kinerja Ber-Tab (Kanan) -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <!-- Diagram Indikator Kinerja -->
          <div class="lg:col-span-5 card-esakip p-5 flex flex-col justify-between">
            <div class="flex items-center justify-between mb-3">
              <h2 class="text-sm font-bold text-slate-800">Diagram Status Pelaporan</h2>
              <span class="text-[11px] text-slate-400 font-medium">${UI.esc(periodeObj?.nama || '')}</span>
            </div>
            <div class="relative w-52 h-52 mx-auto my-2 flex items-center justify-center">
              <canvas id="dashboard-donut-chart"></canvas>
              <div class="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div class="text-2xl font-extrabold text-slate-800 leading-none">${pctTerverifikasi.toFixed(2)}%</div>
                <div class="text-[11px] font-medium text-slate-500 mt-1">Terverifikasi</div>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 text-[11.5px]">
              <div class="flex items-center gap-2 text-slate-600">
                <span class="w-2.5 h-2.5 rounded-full bg-[#2b4fa8] shrink-0"></span>
                <span>Terverifikasi (${terverifikasi.length})</span>
              </div>
              <div class="flex items-center gap-2 text-slate-600">
                <span class="w-2.5 h-2.5 rounded-full bg-[#60a5fa] shrink-0"></span>
                <span>Menunggu (${menunggu.length})</span>
              </div>
              <div class="flex items-center gap-2 text-slate-600">
                <span class="w-2.5 h-2.5 rounded-full bg-[#f43f5e] shrink-0"></span>
                <span>Dikembalikan (${dikembalikan.length})</span>
              </div>
              <div class="flex items-center gap-2 text-slate-600">
                <span class="w-2.5 h-2.5 rounded-full bg-[#cbd5e1] shrink-0"></span>
                <span>Draft/Belum (${draft.length + belumLapor.length})</span>
              </div>
            </div>
          </div>

          <!-- Indikator Kinerja (Tab IKU Tujuan | IKU Sasaran | IKK | Program | Kegiatan | Subkegiatan) -->
          <div class="lg:col-span-7 card-esakip p-5 flex flex-col justify-between">
            <div>
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 mb-3">
                <h2 class="text-sm font-bold text-slate-800">Indikator Kinerja</h2>
                <div class="flex items-center gap-4 overflow-x-auto scrollbar-thin">
                  ${APP_CONFIG.JENIS_INDIKATOR.map(j => `
                    <button type="button" onclick="ViewsDashboard.setJenisTab('${j.code}')"
                      class="tab-btn ${state.jenisTab === j.code ? 'active' : ''}">
                      ${UI.esc(j.short)}
                    </button>
                  `).join('')}
                </div>
              </div>

              <div class="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-400 px-1 pb-2">
                <span>Indikator Kinerja</span>
                <span>Target / Realisasi &amp; Capaian</span>
              </div>

              <div class="divide-y divide-slate-100">
                ${shownTabRecords.length ? shownTabRecords.map(r => {
                  const tVal = r.target ? Calc.formatAngka(r.target.target_nilai) : '-';
                  const rVal = r.realisasi ? Calc.formatAngka(r.realisasi.realisasi_nilai) : '-';
                  const pct = r.hasil.computable ? Math.min(100, Math.max(0, r.hasil.capaian)) : 0;
                  const pctLabel = r.hasil.computable ? `${r.hasil.capaian.toFixed(1)}%` : '-';
                  const barColor = r.status === 'Terverifikasi'
                    ? 'bg-[#2b4fa8]'
                    : r.status === 'Dikembalikan untuk Perbaikan'
                      ? 'bg-rose-500'
                      : 'bg-sky-400';

                  return `
                    <div class="py-2.5 px-1 hover:bg-slate-50/70 rounded-lg transition">
                      <div class="flex items-start justify-between gap-4">
                        <div class="min-w-0 flex-1">
                          <div class="text-[13px] font-medium text-slate-700 leading-snug">${UI.esc(r.ind.nama)}</div>
                          <div class="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-slate-400">
                            <span>${UI.esc(r.ind.kode)}</span>
                            <span>•</span>
                            <span>PJ: ${UI.esc(r.pejabat?.nama || 'Belum ditetapkan')}</span>
                            <span>•</span>
                            ${UI.statusBadge(r.status)}
                          </div>
                        </div>
                        <div class="text-right shrink-0">
                          <div class="text-xs font-semibold text-slate-700">
                            ${tVal} / ${rVal} <span class="text-slate-400 font-normal">(${UI.esc(r.ind.satuan)})</span>
                          </div>
                          <div class="text-xs font-bold ${r.hasil.computable ? 'text-slate-800' : 'text-slate-400'} mt-0.5">
                            ${pctLabel}
                          </div>
                        </div>
                      </div>
                      <div class="mt-2 h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div class="h-full ${barColor} rounded-full transition-all" style="width:${pct}%"></div>
                      </div>
                    </div>
                  `;
                }).join('') : `
                  <div class="py-10 text-center text-xs text-slate-400">
                    Belum ada indikator pada klasifikasi ${UI.esc(APP_CONFIG.JENIS_INDIKATOR.find(j => j.code === state.jenisTab)?.label || state.jenisTab)}.
                  </div>
                `}
              </div>
            </div>

            <div class="pt-3 mt-2 border-t border-slate-100 text-center">
              <button type="button" onclick="App.navigate('master-indikator')" class="text-xs font-semibold text-[#2b4fa8] hover:underline">
                Lihat Selengkapnya &raquo;
              </button>
            </div>
          </div>
        </div>

        <!-- Baris 3: Indikator Belum Dilaporkan (Kiri) + Ringkasan Unit & Tindak Lanjut (Kanan) -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <!-- Indikator Belum Lengkap / Perlu Perhatian -->
          <div class="lg:col-span-6 card-esakip p-5">
            <div class="flex items-center justify-between gap-3 mb-4">
              <div class="flex items-center gap-2.5">
                <h2 class="text-sm font-bold text-slate-800">Indikator Belum Lengkap / Belum Lapor</h2>
                <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-600 border border-rose-200">${belumLengkap.length}</span>
              </div>
              <span class="text-[11px] text-slate-400">Belum tercapai target: <strong class="text-rose-600">${belumTercapai.length}</strong></span>
            </div>

            <div class="space-y-2.5">
              ${unitAlerts.length ? unitAlerts.map(u => `
                <div class="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50 transition">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-9 h-9 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0" style="background:${u.warna}">
                      ${UI.esc(UI.initials(u.singkatan))}
                    </div>
                    <div class="min-w-0">
                      <div class="text-xs font-bold text-slate-800 truncate">${UI.esc(u.nama)}</div>
                      <div class="text-[11px] text-slate-500">
                        ${u.count} indikator perlu kelengkapan${u.missingBukti ? ` · ${u.missingBukti} tanpa bukti dukung` : ''}${u.missingPj ? ` · ${u.missingPj} belum ber-PJ` : ''}
                      </div>
                    </div>
                  </div>
                  <button type="button" onclick="App.navigate('realisasi')" class="text-[11px] font-semibold text-[#2b4fa8] hover:underline shrink-0">
                    Tindak Lanjuti
                  </button>
                </div>
              `).join('') : `
                <div class="py-8 text-center text-xs text-emerald-600 bg-emerald-50/60 rounded-xl border border-emerald-100">
                  Seluruh indikator pada periode ini sudah dilaporkan dan dilengkapi bukti dukung.
                </div>
              `}
            </div>
          </div>

          <!-- Ringkasan Unit Kerja & Tindak Lanjut Evaluasi -->
          <div class="lg:col-span-6 card-esakip p-5">
            <div class="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
              <h2 class="text-sm font-bold text-slate-800">Ringkasan Unit &amp; Tindak Lanjut</h2>
              <div class="flex items-center gap-4">
                <button type="button" onclick="ViewsDashboard.setBottomTab('unit')" class="tab-btn ${state.bottomTab === 'unit' ? 'active' : ''}">Per Unit Kerja</button>
                <button type="button" onclick="ViewsDashboard.setBottomTab('tl')" class="tab-btn ${state.bottomTab === 'tl' ? 'active' : ''}">Tindak Lanjut (${tlAktif.length})</button>
              </div>
            </div>

            ${state.bottomTab === 'unit' ? `
              <div class="overflow-x-auto">
                <table class="w-full text-xs">
                  <thead>
                    <tr class="text-[10.5px] font-bold uppercase text-slate-400 border-b border-slate-100">
                      <th class="text-left py-2">Unit Kerja</th>
                      <th class="text-center py-2">Indikator</th>
                      <th class="text-center py-2">Verif</th>
                      <th class="text-center py-2">Antre</th>
                      <th class="text-right py-2">Capaian</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    ${unitSummary.map(row => `
                      <tr>
                        <td class="py-2.5 font-semibold text-slate-700">${UI.esc(row.unit.singkatan)}</td>
                        <td class="py-2.5 text-center text-slate-600">${row.total}</td>
                        <td class="py-2.5 text-center font-semibold text-emerald-600">${row.verif}</td>
                        <td class="py-2.5 text-center font-semibold text-blue-600">${row.tunggu}</td>
                        <td class="py-2.5 text-right font-bold text-slate-800">${row.avg !== null ? row.avg.toFixed(1) + '%' : '-'}</td>
                      </tr>
                    `).join('') || `<tr><td colspan="5" class="py-6 text-center text-slate-400">Belum ada data unit.</td></tr>`}
                  </tbody>
                </table>
              </div>
            ` : `
              <div class="space-y-2.5">
                ${tlAktif.length ? tlAktif.map(item => {
                  const ind = db.MASTER_INDIKATOR.find(i => i.id === item.indikator_id);
                  const pj = db.PEJABAT.find(p => p.id === item.pj_tl_pejabat_id);
                  const badge = item.status === 'Selesai'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : item.status === 'Dalam Proses'
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200';
                  return `
                    <div class="p-3 rounded-xl border border-slate-100 bg-slate-50/50">
                      <div class="flex items-start justify-between gap-2">
                        <div class="text-xs font-bold text-slate-800">${UI.esc(ind?.kode || '')} — ${UI.esc(ind?.nama || '-')}</div>
                        <span class="px-2 py-0.5 rounded-full text-[10.5px] font-semibold border shrink-0 ${badge}">${UI.esc(item.status)}</span>
                      </div>
                      <p class="text-[11.5px] text-slate-600 mt-1"><strong>Kendala:</strong> ${UI.esc(item.kendala)}</p>
                      <p class="text-[11px] text-slate-500 mt-0.5">PJ TL: ${UI.esc(pj?.nama || '-')} · Tenggat: ${UI.formatDate(item.tenggat)}</p>
                    </div>
                  `;
                }).join('') : `<div class="py-6 text-center text-xs text-slate-400">Belum ada catatan tindak lanjut pada tahun ${tahun}.</div>`}
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    const el = document.getElementById('main-content');
    el.innerHTML = html;
    renderDonutChart([terverifikasi.length, menunggu.length, dikembalikan.length, draft.length + belumLapor.length]);
  }

  function renderDonutChart(counts) {
    const canvas = document.getElementById('dashboard-donut-chart');
    if (!canvas || typeof Chart === 'undefined') return;
    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }
    const sum = counts.reduce((a, b) => a + b, 0);
    chartInstance = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: ['Terverifikasi', 'Menunggu Verifikasi', 'Dikembalikan', 'Draft / Belum Lapor'],
        datasets: [{
          data: sum > 0 ? counts : [0, 0, 0, 1],
          backgroundColor: sum > 0 ? ['#2b4fa8', '#60a5fa', '#f43f5e', '#dce3f2'] : ['#dce3f2'],
          borderWidth: 2,
          borderColor: '#ffffff',
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        cutout: '75%',
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: sum > 0,
            callbacks: {
              label: (ctx) => `${ctx.label}: ${ctx.parsed} indikator`
            }
          }
        }
      }
    });
  }

  function setJenisTab(code) {
    state.jenisTab = code;
    render();
  }

  function setBottomTab(tab) {
    state.bottomTab = tab;
    render();
  }

  function setFilter(key, val) {
    state[key] = val;
    render();
  }

  return {
    render,
    setJenisTab,
    setBottomTab,
    setFilter
  };
})();
