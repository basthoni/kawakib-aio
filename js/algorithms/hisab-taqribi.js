/**
 * js/algos/hisab-taqribi.js
 * Algoritma Hisab Taqribi Klasik Nusantara (Sullam an-Nayyirain / Fath ar-Rauf al-Manan)
 * Standar Perbandingan Blanko Hisab Rukyat Kemenag RI - Kawakib Institute
 */
(function (global) {
  'use strict';

  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;

  function norm360(d) {
    let r = d % 360;
    return r < 0 ? r + 360 : r;
  }

  function sinD(d) { return Math.sin(d * DEG2RAD); }
  function cosD(d) { return Math.cos(d * DEG2RAD); }
  function tanD(d) { return Math.tan(d * DEG2RAD); }
  function asinD(x) { return Math.asin(Math.max(-1, Math.min(1, x))) * RAD2DEG; }
  function atan2D(y, x) { return Math.atan2(y, x) * RAD2DEG; }

  // Harakat (Gerakan Rata-rata) dan Ta'dil (Persamaan Pusat) Taqribi
  function taqribiElements(jdUT) {
    // Hari dari J2000.0 (UT)
    const d = jdUT - 2451545.0;

    // Wasath as-Syams (Bujur rata-rata Matahari) & Khashah as-Syams (Anomali Matahari)
    const wasathSyams = norm360(280.460 + 0.9856474 * d);
    const khashahSyams = norm360(357.528 + 0.9856003 * d);

    // Ta'dil as-Syams (Persamaan pusat Matahari derajat 1 & 2)
    const tadilSyams = 1.915 * sinD(khashahSyams) + 0.020 * sinD(2 * khashahSyams);
    const muqawwamSyams = norm360(wasathSyams + tadilSyams); // Bujur hakiki Matahari

    // Wasath al-Qamar (Bujur rata-rata Bulan) & Khashah al-Qamar (Anomali Bulan)
    const wasathQamar = norm360(218.316 + 13.176396 * d);
    const khashahQamar = norm360(134.963 + 13.064993 * d);
    const hisshahArdh = norm360(93.272 + 13.229350 * d); // Argumen lintang (F)

    // Ta'dil al-Qamar (Persamaan pusat utama + Evection taqribi)
    const buDuMutlaq = norm360(wasathQamar - wasathSyams); // Elongasi rata-rata (D)
    const tadilQamar = 6.289 * sinD(khashahQamar)
                     + 1.274 * sinD(2 * buDuMutlaq - khashahQamar)
                     + 0.658 * sinD(2 * buDuMutlaq)
                     + 0.214 * sinD(2 * khashahQamar);

    const muqawwamQamar = norm360(wasathQamar + tadilQamar); // Bujur hakiki Bulan
    const ardhQamar = 5.128 * sinD(hisshahArdh); // Lintang ekliptika Bulan (Urudl)

    return {
      wasathSyams,
      khashahSyams,
      muqawwamSyams,
      wasathQamar,
      khashahQamar,
      muqawwamQamar,
      ardhQamar,
      buDuMutlaq
    };
  }

  // Pencari Waktu Ijtimak Taqribi (Sabaq / Kecepatan relatif 12° 11' 26.7" per hari)
  function findConjunction(jdGuess) {
    let jd = jdGuess;
    const sabaqHarian = 12.190749; // Kecepatan relatif rata-rata Bulan - Matahari (deg/hari)
    for (let i = 0; i < 8; i++) {
      const el = taqribiElements(jd);
      let buDu = el.muqawwamQamar - el.muqawwamSyams; // Bu'du baina an-Nayyirain
      while (buDu > 180) buDu -= 360;
      while (buDu < -180) buDu += 360;
      if (Math.abs(buDu) < 1e-5) break;
      jd -= buDu / sabaqHarian;
    }
    return jd;
  }

  // Ghurub Taqribi (Nisfu Qaus an-Nahar + Ta'dil az-Zaman / Equation of Time)
  function findSunset(jdMidnightUT, lat, lon) {
    const jdNoonEst = jdMidnightUT + (12.0 - lon / 15.0) / 24.0;
    const el = taqribiElements(jdNoonEst);
    const eps = 23.4393;

    // Mail as-Syams (Deklinasi Matahari)
    const mailSyams = asinD(sinD(eps) * sinD(el.muqawwamSyams));
    // Mathali' al-Baladiyah / Right Ascension
    const raSyams = norm360(atan2D(cosD(eps) * sinD(el.muqawwamSyams), cosD(el.muqawwamSyams)));

    // Daqaiq at-Tafawut (Equation of Time dalam menit)
    let eotDeg = el.wasathSyams - raSyams;
    while (eotDeg > 180) eotDeg -= 360;
    while (eotDeg < -180) eotDeg += 360;
    const eotHours = eotDeg / 15.0;

    // Nisfu Qaus an-Nahar (Setengah busur siang dengan koreksi ufuk 50' = 0.8333°)
    const cosH0 = (sinD(-0.8333) - sinD(lat) * sinD(mailSyams)) / (cosD(lat) * cosD(mailSyams));
    const H0 = Math.acos(Math.max(-1, Math.min(1, cosH0))) * RAD2DEG;
    const nisfuQausHours = H0 / 15.0;

    // Waktu Ghurub Lokal (LMT) = 12:00 - EoT + Nisfu Qaus -> konversi ke UT
    const ghurubLocalHours = 12.0 - eotHours + nisfuQausHours;
    return jdMidnightUT + (ghurubLocalHours - lon / 15.0) / 24.0;
  }

  // Evaluasi Hilal Taqribi (Sullam an-Nayyirain / Fath ar-Rauf al-Manan)
  function computeForLocation({ jdMidnightUT, jdIjtimak, lat, lon }) {
    const jdGhurub = findSunset(jdMidnightUT, lat, lon);
    const el = taqribiElements(jdGhurub);
    const eps = 23.4393;

    // Koordinat Ekuatorial Matahari
    const raSun = norm360(atan2D(cosD(eps) * sinD(el.muqawwamSyams), cosD(el.muqawwamSyams)));
    const decSun = asinD(sinD(eps) * sinD(el.muqawwamSyams));

    // Koordinat Ekuatorial Bulan (dengan Ardh al-Qamar)
    const raMoon = norm360(atan2D(sinD(el.muqawwamQamar) * cosD(eps) - tanD(el.ardhQamar) * sinD(eps), cosD(el.muqawwamQamar)));
    const decMoon = asinD(sinD(el.ardhQamar) * cosD(eps) + cosD(el.ardhQamar) * sinD(eps) * sinD(el.muqawwamQamar));

    // Bu'du baina an-Nayyirain (Selisih bujur ekliptika & selisih Mathali'/RA)
    let selisihBujur = el.muqawwamQamar - el.muqawwamSyams;
    while (selisihBujur > 180) selisihBujur -= 360;
    while (selisihBujur < -180) selisihBujur += 360;

    let muktsuDeg = raMoon - raSun; // Lama hilal di atas ufuk dalam derajat (busur)
    while (muktsuDeg > 180) muktsuDeg -= 360;
    while (muktsuDeg < -180) muktsuDeg += 360;

    // Irtifa' al-Hilal Taqribi Klasik (Kaidah Sullam an-Nayyirain: h ≈ 12/25 * Muktsu, dikoreksi lintang & deklinasi)
    const cosH0Sun = (sinD(-0.8333) - sinD(lat) * sinD(decSun)) / (cosD(lat) * cosD(decSun));
    const HSun = Math.acos(Math.max(-1, Math.min(1, cosH0Sun))) * RAD2DEG;
    const HMoon = HSun - muktsuDeg;

    // Tinggi hakiki Taqribi (proyeksi bola tanpa koreksi paralaks/refraksi)
    const altMoonHakiki = asinD(sinD(lat) * sinD(decMoon) + cosD(lat) * cosD(decMoon) * cosD(HMoon));
    // Tinggi kaidah rumus cepat Sullam (12/25 * selisih bujur) sebagai pembanding internal
    const altSullam12_25 = (12.0 / 25.0) * selisihBujur;

    const azSun = norm360(atan2D(sinD(HSun), cosD(HSun) * sinD(lat) - tanD(decSun) * cosD(lat)) + 180);
    const azMoon = norm360(atan2D(sinD(HMoon), cosD(HMoon) * sinD(lat) - tanD(decMoon) * cosD(lat)) + 180);

    // Elongasi (Busur jarak Matahari - Bulan)
    const cosEl = sinD(decSun) * sinD(decMoon) + cosD(decSun) * cosD(decMoon) * cosD(raMoon - raSun);
    const elGeo = Math.acos(Math.max(-1, Math.min(1, cosEl))) * RAD2DEG;

    const umurJam = (jdGhurub - jdIjtimak) * 24.0;
    // Kriteria klasik Sullam an-Nayyirain / Taqribi (umumnya h >= 2° atau umur >= 8 jam)
    const taqribiImkan = (altMoonHakiki >= 2.0);

    return {
      algorithmId: 'hisab-taqribi',
      algorithmName: 'Hisab Taqribi (Sullam an-Nayyirain)',
      jdIjtimak,
      jdGhurub,
      deltaT: 0, // Hisab Taqribi klasik berbasis waktu hakiki/UT tanpa Delta-T
      sun: {
        lon: el.muqawwamSyams,
        ra: raSun,
        dec: decSun,
        altTrue: -0.8333,
        az: azSun,
        sd: 0.2667
      },
      moon: {
        lon: el.muqawwamQamar,
        lat: el.ardhQamar,
        ra: raMoon,
        dec: decMoon,
        altGeo: altMoonHakiki,
        altTopo: altMoonHakiki, // Taqribi tidak memisahkan paralaks toposentris
        altApparent: altMoonHakiki,
        altLowerLimb: altMoonHakiki - 0.25,
        altSullamKlasik: altSullam12_25,
        az: azMoon,
        hp: 0.95,
        sd: 0.25
      },
      elGeo,
      elTopo: elGeo,
      umurJam,
      mabimsImkan: taqribiImkan
    };
  }

  const HisabTaqribi = {
    id: 'hisab-taqribi',
    name: 'Hisab Taqribi (Sullam an-Nayyirain)',
    shortName: 'Hisab Taqribi',
    description: 'Hisab klasik berbasis harakat rata-rata dan ta\'dil (Sullam an-Nayyirain / Fath ar-Rauf al-Manan) tanpa koreksi paralaks modern.',
    findConjunction,
    findSunset,
    computeForLocation
  };

  global.HisabTaqribi = HisabTaqribi;
  if (global.KawakibRegistry && typeof global.KawakibRegistry.register === 'function') {
    global.KawakibRegistry.register(HisabTaqribi);
  }
})(typeof window !== 'undefined' ? window : globalThis);
