/**
 * Mesin Perhitungan Kinerja E-MONEV SATPOL PP SMR
 * Mengacu pada PRD Bagian 8 (Aturan Perhitungan Kinerja)
 */
window.Calc = (() => {
  function toNumber(val) {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  }

  function applyRounding(value, decimals = 2, mode = 'round') {
    const factor = Math.pow(10, Number.isInteger(decimals) ? decimals : 2);
    if (mode === 'floor') return Math.floor(value * factor) / factor;
    if (mode === 'ceil') return Math.ceil(value * factor) / factor;
    return Math.round(value * factor) / factor;
  }

  function getPredikat(capaian) {
    if (capaian === null || capaian === undefined) {
      return { label: 'Belum dapat dihitung', tone: 'slate' };
    }
    if (capaian >= 90) return { label: 'Sangat Baik', tone: 'emerald' };
    if (capaian >= 75) return { label: 'Baik', tone: 'blue' };
    if (capaian >= 55) return { label: 'Cukup', tone: 'amber' };
    return { label: 'Kurang', tone: 'rose' };
  }

  /**
   * Hitung capaian sebuah indikator berdasarkan target, realisasi, dan konfigurasi rumus master indikator.
   */
  function hitungCapaian(indikator, targetVal, realisasiVal) {
    const t = toNumber(targetVal);
    const r = toNumber(realisasiVal);
    const decimals = Number.isInteger(Number(indikator?.presisi_desimal)) ? Number(indikator.presisi_desimal) : 2;
    const roundingMode = indikator?.aturan_pembulatan || 'round';
    const minCap = indikator?.batas_min !== '' && indikator?.batas_min !== undefined && indikator?.batas_min !== null ? Number(indikator.batas_min) : 0;
    const maxCap = indikator?.batas_max !== '' && indikator?.batas_max !== undefined && indikator?.batas_max !== null ? Number(indikator.batas_max) : null;
    const metode = indikator?.metode_hitung || 'MAXIMIZE';

    if (r === null) {
      return {
        computable: false,
        capaian: null,
        statusKhusus: 'Belum ada realisasi',
        predikat: getPredikat(null),
        tercapai: false
      };
    }

    if (t === null || t === 0) {
      return {
        computable: false,
        capaian: null,
        statusKhusus: t === 0 ? 'Target bernilai 0 (tidak dapat dibagi)' : 'Target belum ditetapkan',
        predikat: getPredikat(null),
        tercapai: false
      };
    }

    let raw = null;
    if (metode === 'MAXIMIZE') {
      raw = (r / t) * 100;
    } else if (metode === 'MINIMIZE') {
      raw = ((2 * t - r) / t) * 100;
    } else if (metode === 'MINIMIZE_RATIO') {
      if (r <= 0) {
        return {
          computable: false,
          capaian: null,
          statusKhusus: 'Realisasi ≤ 0 tidak valid untuk rasio terbalik',
          predikat: getPredikat(null),
          tercapai: false
        };
      }
      raw = (t / r) * 100;
    } else if (metode === 'EXACT') {
      raw = (1 - Math.abs(r - t) / Math.abs(t)) * 100;
    } else {
      return {
        computable: false,
        capaian: null,
        statusKhusus: 'Metode hitung tidak dikenali',
        predikat: getPredikat(null),
        tercapai: false
      };
    }

    if (!Number.isFinite(raw)) {
      return {
        computable: false,
        capaian: null,
        statusKhusus: 'Rumus tidak dapat dihitung',
        predikat: getPredikat(null),
        tercapai: false
      };
    }

    if (minCap !== null && Number.isFinite(minCap)) {
      raw = Math.max(minCap, raw);
    }
    if (maxCap !== null && Number.isFinite(maxCap)) {
      raw = Math.min(maxCap, raw);
    }

    const capaian = applyRounding(raw, decimals, roundingMode);
    const tercapai = metode === 'MINIMIZE' || metode === 'MINIMIZE_RATIO'
      ? r <= t
      : metode === 'EXACT'
        ? capaian >= 100
        : r >= t;

    return {
      computable: true,
      capaian,
      statusKhusus: null,
      predikat: getPredikat(capaian),
      tercapai
    };
  }

  function formatAngka(val, decimals = 2) {
    const n = toNumber(val);
    if (n === null) return '-';
    if (Number.isInteger(n)) return n.toLocaleString('id-ID');
    return n.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: decimals });
  }

  return {
    toNumber,
    hitungCapaian,
    getPredikat,
    formatAngka
  };
})();
