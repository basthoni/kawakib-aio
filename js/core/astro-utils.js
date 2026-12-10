// ==============================================================================
// CORE ASTRO UTILS: KONSTANTA 24 MARKAZ, KONVERSI JD, DMS/HMS & EPHEMERIS DASAR
// ==============================================================================

window.AstroUtils = (function () {
  const MARKAZ_24 = [
    { kode: "01", nama: "Sabang (Lhoknga)", zona: "WIB", lat: 5.4667, lon: 95.2333, elev: 10.0, tz: 7 },
    { kode: "02", nama: "Medan (Belawan)", zona: "WIB", lat: 3.7833, lon: 98.6833, elev: 5.0, tz: 7 },
    { kode: "03", nama: "Padang (Pantai Padang)", zona: "WIB", lat: -0.9500, lon: 100.3500, elev: 5.0, tz: 7 },
    { kode: "04", nama: "Pekanbaru (Dumai)", zona: "WIB", lat: 1.6833, lon: 101.4500, elev: 5.0, tz: 7 },
    { kode: "05", nama: "Tanjungpinang (Bintan)", zona: "WIB", lat: 0.9167, lon: 104.4500, elev: 10.0, tz: 7 },
    { kode: "06", nama: "Jambi (Kuala Tungkal)", zona: "WIB", lat: -0.8167, lon: 103.4667, elev: 5.0, tz: 7 },
    { kode: "07", nama: "Palembang (Sungsang)", zona: "WIB", lat: -2.3667, lon: 104.9333, elev: 5.0, tz: 7 },
    { kode: "08", nama: "Pangkalpinang (Tanjung Kalian)", zona: "WIB", lat: -2.0667, lon: 105.1333, elev: 10.0, tz: 7 },
    { kode: "09", nama: "Bengkulu (Pantai Panjang)", zona: "WIB", lat: -3.8000, lon: 102.2500, elev: 5.0, tz: 7 },
    { kode: "10", nama: "Bandar Lampung (Kalianda)", zona: "WIB", lat: -5.7500, lon: 105.5833, elev: 10.0, tz: 7 },
    { kode: "11", nama: "Serang (Anyer)", zona: "WIB", lat: -6.0667, lon: 105.8833, elev: 5.0, tz: 7 },
    { kode: "12", nama: "Jakarta (Ancol)", zona: "WIB", lat: -6.1167, lon: 106.8500, elev: 5.0, tz: 7 },
    { kode: "13", nama: "Pelabuhan Ratu (Sukabumi)", zona: "WIB", lat: -6.9833, lon: 106.5500, elev: 10.0, tz: 7 },
    { kode: "14", nama: "Semarang (Marina)", zona: "WIB", lat: -6.9500, lon: 110.3833, elev: 5.0, tz: 7 },
    { kode: "15", nama: "Yogyakarta (Parangkusumo)", zona: "WIB", lat: -8.0167, lon: 110.3167, elev: 10.0, tz: 7 },
    { kode: "16", nama: "Surabaya (Kenjeran / Condrodipo)", zona: "WIB", lat: -7.2333, lon: 112.8000, elev: 10.0, tz: 7 },
    { kode: "17", nama: "Pontianak (Pantai Jungkat)", zona: "WIB", lat: 0.0667, lon: 109.1833, elev: 5.0, tz: 7 },
    { kode: "18", nama: "Palangkaraya (Kuala Pembuang)", zona: "WIB", lat: -3.3833, lon: 112.5500, elev: 5.0, tz: 7 },
    { kode: "19", nama: "Banjarmasin (Takisung)", zona: "WITA", lat: -3.8667, lon: 114.6167, elev: 5.0, tz: 8 },
    { kode: "20", nama: "Samarinda (Balikpapan)", zona: "WITA", lat: -1.2667, lon: 116.8333, elev: 10.0, tz: 8 },
    { kode: "21", nama: "Denpasar (Kuta)", zona: "WITA", lat: -8.7167, lon: 115.1667, elev: 5.0, tz: 8 },
    { kode: "22", nama: "Mataram (Loang Baloq)", zona: "WITA", lat: -8.6000, lon: 116.0667, elev: 5.0, tz: 8 },
    { kode: "23", nama: "Kupang (Oesapa)", zona: "WITA", lat: -10.1500, lon: 123.6333, elev: 10.0, tz: 8 },
    { kode: "24", nama: "Makassar (Losari) & Jayapura", zona: "WIT", lat: -2.5333, lon: 140.7167, elev: 10.0, tz: 9 }
  ];

  const HIJRI_MONTH_NAMES = [
    "Muharram", "Safar", "Rabiulawal", "Rabiulakhir",
    "Jumadilawal", "Jumadilakhir", "Rajab", "Syaban",
    "Ramadhan", "Syawal", "Zulkaidah", "Zulhijah"
  ];

  const HARI_ID = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const BULAN_ID = [
    "", "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  function normDeg(x) { return ((x % 360.0) + 360.0) % 360.0; }
  function sinD(x) { return Math.sin(x * Math.PI / 180.0); }
  function cosD(x) { return Math.cos(x * Math.PI / 180.0); }
  function tanD(x) { return Math.tan(x * Math.PI / 180.0); }
  function asinD(x) { return Math.asin(Math.max(-1.0, Math.min(1.0, x))) * 180.0 / Math.PI; }
  function acosD(x) { return Math.acos(Math.max(-1.0, Math.min(1.0, x))) * 180.0 / Math.PI; }
  function atan2D(y, x) { return Math.atan2(y, x) * 180.0 / Math.PI; }

  function degToDmsStr(deg, signed = true) {
    if (deg === null || deg === undefined || isNaN(deg)) return "-";
    const sign = deg < 0 ? "-" : (signed ? "+" : "");
    const val = Math.abs(deg);
    let d = Math.floor(val);
    const mFloat = (val - d) * 60.0;
    let m = Math.floor(mFloat);
    let s = (mFloat - m) * 60.0;
    if (s >= 59.995) { s = 0.0; m += 1; }
    if (m >= 60) { m = 0; d += 1; }
    return `${sign}${String(d).padStart(2, "0")}° ${String(m).padStart(2, "0")}' ${s.toFixed(2).padStart(5, "0")}"`;
  }

  function formatTanggalId(dt) {
    return `${String(dt.getUTCDate()).padStart(2, "0")} ${BULAN_ID[dt.getUTCMonth() + 1]} ${dt.getUTCFullYear()}`;
  }

  function formatJamStr(dt) {
    return `${String(dt.getUTCHours()).padStart(2, "0")}:${String(dt.getUTCMinutes()).padStart(2, "0")}:${String(dt.getUTCSeconds()).padStart(2, "0")}`;
  }

  function gregorianToJd(year, month, day) {
    let y = year;
    let m = month;
    if (m <= 2) { y -= 1; m += 12; }
    const a = Math.floor(y / 100);
    const b = 2 - a + Math.floor(a / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5;
  }

  function jdToDateUtc(jd) {
    const jdPlus = jd + 0.5;
    const z = Math.floor(jdPlus);
    const f = jdPlus - z;
    let a = z;
    if (z >= 2299161) {
      const alpha = Math.floor((z - 1867216.25) / 36524.25);
      a = z + 1 + alpha - Math.floor(alpha / 4);
    }
    const b = a + 1524;
    const c = Math.floor((b - 122.1) / 365.25);
    const d = Math.floor(365.25 * c);
    const e = Math.floor((b - d) / 30.6001);
    const dayDecimal = b - d - Math.floor(30.6001 * e) + f;
    const day = Math.floor(dayDecimal);
    const fracDay = dayDecimal - day;
    const month = e < 14 ? e - 1 : e - 13;
    const year = month > 2 ? c - 4716 : c - 4715;
    const totalSec = Math.round(fracDay * 86400.0);
    return new Date(Date.UTC(year, month - 1, day, 0, 0, totalSec));
  }

  function deltaTSeconds(year) {
    const t = (year - 2000.0) / 100.0;
    if (year >= 2005 && year <= 2050) {
      const u = year - 2000.0;
      return 62.92 + 0.32217 * u + 0.005589 * u * u;
    }
    return 64.0 + 62.0 * t + 32.0 * t * t;
  }

  function gregorianToApproxHijri(dtUtc) {
    const jd = gregorianToJd(dtUtc.getUTCFullYear(), dtUtc.getUTCMonth() + 1, dtUtc.getUTCDate());
    let l = Math.floor(jd - 1948440 + 10632);
    const n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    const j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    const m = Math.floor((24 * l) / 709);
    const y = 30 * n + j - 30;
    return { hYear: y, hMonth: m };
  }

  function generateEclipsesForYear(year) {
    function besselElements(k, isSolar) {
      const T = k / 1236.85;
      const jde =
        2451550.09766 + 29.530588861 * k + 0.00015437 * T * T -
        0.000000150 * Math.pow(T, 3) + 0.00000000073 * Math.pow(T, 4);
      const M = normDeg(2.5534 + 29.10535670 * k - 0.0000014 * T * T);
      const Mp = normDeg(201.5643 + 385.81693528 * k + 0.0107582 * T * T + 0.00001238 * Math.pow(T, 3));
      const F = normDeg(160.7108 + 390.67050284 * k - 0.0016118 * T * T - 0.00000227 * Math.pow(T, 3));
      const omega = normDeg(124.7746 - 1.56375588 * k + 0.0020672 * T * T);
      const E = 1.0 - 0.002516 * T - 0.0000074 * T * T;
      const F1 = F - 0.02665 * sinD(omega);
      const A1 = normDeg(299.77 + 0.107408 * k - 0.009173 * T * T);

      const cMp = isSolar ? -0.4075 : -0.4065;
      const cM = isSolar ? 0.1721 : 0.1727;

      const jdeMax =
        jde + cMp * sinD(Mp) + cM * E * sinD(M) + 0.0161 * sinD(2 * Mp) -
        0.0097 * sinD(2 * F1) + 0.0073 * E * sinD(Mp - M) - 0.0050 * E * sinD(Mp + M) -
        0.0023 * sinD(Mp - 2 * F1) + 0.0021 * E * sinD(2 * M) + 0.0012 * sinD(Mp + 2 * F1) +
        0.0006 * E * sinD(2 * Mp + M) - 0.0004 * sinD(3 * Mp) - 0.0003 * E * sinD(M + 2 * F1) +
        0.0003 * sinD(A1);

      const P =
        0.2070 * E * sinD(M) + 0.0024 * E * sinD(2 * M) - 0.0392 * sinD(Mp) +
        0.0116 * sinD(2 * Mp) - 0.0073 * E * sinD(Mp + M) + 0.0067 * E * sinD(Mp - M) +
        0.0118 * sinD(2 * F1);
      const Q =
        5.2207 - 0.0048 * E * cosD(M) + 0.0020 * E * cosD(2 * M) - 0.3299 * cosD(Mp) -
        0.0060 * E * cosD(Mp + M) + 0.0041 * E * cosD(Mp - M);
      const W = Math.abs(cosD(F1));
      const gamma = (P * cosD(F1) + Q * sinD(F1)) * (1.0 - 0.0048 * W);
      const u =
        0.0059 + 0.0046 * E * cosD(M) - 0.0182 * cosD(Mp) +
        0.0004 * cosD(2 * Mp) - 0.0005 * cosD(M + Mp);

      return { jdeMax, gamma, u };
    }

    const kStart = Math.floor((year - 2000.0) * 12.3685) - 2;
    const kEnd = Math.ceil((year + 1.0 - 2000.0) * 12.3685) + 2;
    const results = [];

    for (let kInt = kStart; kInt <= kEnd; kInt++) {
      // Gerhana Matahari (k bilangan bulat)
      const elS = besselElements(kInt, true);
      const absG = Math.abs(elS.gamma);
      if (absG <= 1.5433 + elS.u) {
        const epochYearS = 2000.0 + (elS.jdeMax - 2451545.0) / 365.25;
        const dtSec = deltaTSeconds(epochYearS);
        const jdUt = elS.jdeMax - dtSec / 86400.0;
        const dtWib = new Date(jdToDateUtc(jdUt).getTime() + 7 * 3600 * 1000);
        if (dtWib.getUTCFullYear() === year) {
          let jenis = "Gerhana Matahari Sebagian (GMS)";
          if (absG < 0.9972) {
            if (elS.u < 0) {
              jenis = "Gerhana Matahari Total (GMT)";
            } else if (elS.u > 0.0047) {
              jenis = "Gerhana Matahari Cincin (GMC)";
            } else {
              const uCrit = 0.00464 * Math.sqrt(Math.max(0.0, 1.0 - elS.gamma * elS.gamma));
              jenis = elS.u < uCrit
                ? "Gerhana Matahari Hibrida (GMH)"
                : "Gerhana Matahari Cincin (GMC)";
            }
          }
          const mag = Math.max(0.0, (1.5433 + elS.u - absG) / (0.5461 + 2 * elS.u));
          results.push({
            Tahun: year,
            Kategori: "Matahari",
            Jenis_Gerhana: jenis,
            Hari: HARI_ID[dtWib.getUTCDay()],
            Tanggal: formatTanggalId(dtWib),
            Puncak_WIB: `${formatJamStr(dtWib)} WIB`,
            Gamma: Number(elS.gamma.toFixed(4)),
            Magnitudo: Number(mag.toFixed(3))
          });
        }
      }

      // Gerhana Bulan (k kelipatan setengah)
      const elM = besselElements(kInt + 0.5, false);
      const absGm = Math.abs(elM.gamma);
      const magPenumbra = (1.5573 + elM.u - absGm) / 0.5450;
      const magUmbra = (1.0128 - elM.u - absGm) / 0.5450;
      if (magPenumbra > 0) {
        const epochYearM = 2000.0 + (elM.jdeMax - 2451545.0) / 365.25;
        const dtSec = deltaTSeconds(epochYearM);
        const jdUt = elM.jdeMax - dtSec / 86400.0;
        const dtWib = new Date(jdToDateUtc(jdUt).getTime() + 7 * 3600 * 1000);
        if (dtWib.getUTCFullYear() === year) {
          let jenis = "Gerhana Bulan Penumbra (GBP)";
          let magShow = magPenumbra;
          if (magUmbra >= 1.0) { jenis = "Gerhana Bulan Total (GBT)"; magShow = magUmbra; }
          else if (magUmbra > 0.0) { jenis = "Gerhana Bulan Sebagian (GBS)"; magShow = magUmbra; }
          results.push({
            Tahun: year,
            Kategori: "Bulan",
            Jenis_Gerhana: jenis,
            Hari: HARI_ID[dtWib.getUTCDay()],
            Tanggal: formatTanggalId(dtWib),
            Puncak_WIB: `${formatJamStr(dtWib)} WIB`,
            Gamma: Number(elM.gamma.toFixed(4)),
            Magnitudo: Number(magShow.toFixed(3))
          });
        }
      }
    }
    return results;
  }

  return {
    MARKAZ_24,
    HIJRI_MONTH_NAMES,
    HARI_ID,
    BULAN_ID,
    normDeg,
    sinD,
    cosD,
    tanD,
    asinD,
    acosD,
    atan2D,
    degToDmsStr,
    formatTanggalId,
    formatJamStr,
    gregorianToJd,
    jdToDateUtc,
    deltaTSeconds,
    gregorianToApproxHijri,
    generateEclipsesForYear
  };
})();
