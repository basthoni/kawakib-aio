// ==============================================================================
// ALGORITMA 4: HISAB TAQRIBI (SULLAMUN NAYYIRAIN / KLASIK NUSANTARA)
// ==============================================================================

(function () {
  const U = window.AstroUtils;

  // Kemiringan ekliptika tetap tradisi Taqribi: 23° 27'
  const EPS_TAQRIBI = 23.45;
  // Paralaks horizontal rata-rata Bulan: 57' (0.95°)
  const HP_TAQRIBI = 57.0 / 60.0;
  // Semi-diameter rata-rata Matahari (16') & Bulan (15.5')
  const SD_SUN_TAQRIBI = 16.0 / 60.0;
  const SD_MOON_TAQRIBI = 15.5 / 60.0;

  function sunTaqribi(jdUt) {
    // Epok J2000.0 dengan gerak rata-rata & Ta'dil Syams orde pertama (Sullamun Nayyirain)
    const d = jdUt - 2451545.0;
    const L0 = U.normDeg(280.460 + 0.9856474 * d);
    const M = U.normDeg(357.528 + 0.9856003 * d);

    // Ta'dil Syams (Equation of Center) 2 suku utama
    const tadilSyams = 1.915 * U.sinD(M) + 0.020 * U.sinD(2 * M);
    const lon = U.normDeg(L0 + tadilSyams);

    const ra = U.normDeg(U.atan2D(U.cosD(EPS_TAQRIBI) * U.sinD(lon), U.cosD(lon)));
    const dec = U.asinD(U.sinD(EPS_TAQRIBI) * U.sinD(lon));

    // Daqaiqut Tafawut (Equation of Time Taqribi) dalam derajat
    let eotDeg = (((L0 - ra + 180.0) % 360.0 + 360.0) % 360.0) - 180.0;

    return { lon, ra, dec, sd: SD_SUN_TAQRIBI, hp: 8.8 / 3600.0, eotDeg };
  }

  function moonTaqribi(jdUt) {
    const d = jdUt - 2451545.0;
    // Wasath Qamar (L'), Khassah Qamar (M'), Hissah 'Ardh (F), Wasath Syams (L0), Khassah Syams (M)
    const Lp = U.normDeg(218.316 + 13.176396 * d);
    const Mp = U.normDeg(134.963 + 13.064993 * d);
    const F = U.normDeg(93.272 + 13.229350 * d);
    const M = U.normDeg(357.528 + 0.9856003 * d);
    const D = U.normDeg(297.850 + 12.190749 * d);

    // Ta'dil Qamar Taqribi (Equation of Center + Evection + Variation utama)
    const tadilQamar =
      6.289 * U.sinD(Mp) +
      1.274 * U.sinD(2 * D - Mp) +
      0.658 * U.sinD(2 * D) +
      0.214 * U.sinD(2 * Mp) -
      0.186 * U.sinD(M);

    const lon = U.normDeg(Lp + tadilQamar);
    // 'Ardhul Qamar (lintang ekliptika bulan)
    const lat = 5.128 * U.sinD(F) + 0.281 * U.sinD(Mp + F);

    const ra = U.normDeg(U.atan2D(U.sinD(lon) * U.cosD(EPS_TAQRIBI) - U.tanD(lat) * U.sinD(EPS_TAQRIBI), U.cosD(lon)));
    const dec = U.asinD(U.sinD(lat) * U.cosD(EPS_TAQRIBI) + U.cosD(lat) * U.sinD(EPS_TAQRIBI) * U.sinD(lon));

    return { lon, lat, ra, dec, hp: HP_TAQRIBI, sd: SD_MOON_TAQRIBI };
  }

  function findConjunctionNearDate(obsDateUtc) {
    const jdCenter = U.gregorianToJd(obsDateUtc.getUTCFullYear(), obsDateUtc.getUTCMonth() + 1, obsDateUtc.getUTCDate() + 0.5);
    let jdUt = jdCenter;

    // Iterasi Ijtimak Haqiqi Taqribi
    for (let i = 0; i < 10; i++) {
      const s = sunTaqribi(jdUt);
      const m = moonTaqribi(jdUt);
      const diff = (((m.lon - s.lon + 180.0) % 360.0 + 360.0) % 360.0) - 180.0;
      if (Math.abs(diff) < 1e-6) break;
      jdUt -= diff / 12.190749;
    }
    const dtUtcConj = U.jdToDateUtc(jdUt);
    return { jde: jdUt, dtUtcConj, jdUtConj: jdUt };
  }

  function findSunsetTaqribiJdUt(obsDateUtc, lat, lon, elev, opt) {
    const jd0h = U.gregorianToJd(obsDateUtc.getUTCFullYear(), obsDateUtc.getUTCMonth() + 1, obsDateUtc.getUTCDate());
    const sunNoon = sunTaqribi(jd0h + 0.5 - lon / 360.0);

    // Ketinggian ghurub klasik: -(16' + 34' + dip) = -50' (-0.8333°) jika default aktif
    let h0 = 0.0;
    if (opt.use_sd_sunset) h0 -= SD_SUN_TAQRIBI;
    if (opt.use_refraction) h0 -= 34.0 / 60.0;
    if (opt.use_dip && elev > 0) h0 -= (1.76 * Math.sqrt(elev)) / 60.0;

    // Nisfu Qaus Nahar (setengah busur siang)
    const cosT = Math.max(-1.0, Math.min(1.0, (U.sinD(h0) - U.sinD(lat) * U.sinD(sunNoon.dec)) / (U.cosD(lat) * U.cosD(sunNoon.dec))));
    const nisfuQausJam = U.acosD(cosT) / 15.0;

    // Ghurub dalam UT = 12 - EoT - Bujur + Nisfu Qaus
    const ghurubUt = 12.0 - (sunNoon.eotDeg / 15.0) - (lon / 15.0) + nisfuQausJam;
    return jd0h + ghurubUt / 24.0;
  }

  function computePoint(pt, obsDateUtc, jdeConj, opt) {
    const elev = opt.force_0_mdpl ? 0.0 : (pt.elev || 0.0);
    const lat = pt.lat;
    const lon = pt.lon;
    const tz = pt.tz !== undefined ? pt.tz : Math.round(lon / 15.0);

    const jdSunsetUt = findSunsetTaqribiJdUt(obsDateUtc, lat, lon, elev, opt);
    const sun = sunTaqribi(jdSunsetUt);
    const moon = moonTaqribi(jdSunsetUt);

    let hSunTarget = 0.0;
    if (opt.use_sd_sunset) hSunTarget -= SD_SUN_TAQRIBI;
    if (opt.use_refraction) hSunTarget -= 34.0 / 60.0;
    if (opt.use_dip && elev > 0) hSunTarget -= (1.76 * Math.sqrt(elev)) / 60.0;

    const cosTSun = Math.max(-1.0, Math.min(1.0, (U.sinD(hSunTarget) - U.sinD(lat) * U.sinD(sun.dec)) / (U.cosD(lat) * U.cosD(sun.dec))));
    const tSun = U.acosD(cosTSun);

    // Fadhlud Dair / selisih Mathali' (RA Matahari - RA Bulan)
    const deltaAr = (((sun.ra - moon.ra + 180.0) % 360.0 + 360.0) % 360.0) - 180.0;
    const tMoon = tSun + deltaAr;

    // Irtifa' Hilal Hakiki Taqribi
    const sinH0 = U.sinD(lat) * U.sinD(moon.dec) + U.cosD(lat) * U.cosD(moon.dec) * U.cosD(tMoon);
    const h0Moon = U.asinD(sinH0);

    // Koreksi Ikhtilaful Mandzar (Paralaks klasik 57' * cos h0)
    const hTopoMoon = h0Moon - HP_TAQRIBI * U.cosD(h0Moon);

    // Daqaiqul Ikhtilaf (Refraksi tetap dekat ufuk 34' jika aktif)
    const refrM = opt.use_refraction ? (34.0 / 60.0) : 0.0;
    const dipDeg = (opt.use_dip && elev > 0) ? ((1.76 * Math.sqrt(elev)) / 60.0) : 0.0;

    let limbCorr = 0.0;
    if (opt.moon_limb === "upper") limbCorr = SD_MOON_TAQRIBI;
    else if (opt.moon_limb === "lower") limbCorr = -SD_MOON_TAQRIBI;

    const hMoonApp = hTopoMoon + refrM + dipDeg + limbCorr;

    const azSun = U.normDeg(U.atan2D(U.sinD(tSun), U.cosD(tSun) * U.sinD(lat) - U.tanD(sun.dec) * U.cosD(lat)) + 180.0);
    const azMoon = U.normDeg(U.atan2D(U.sinD(tMoon), U.cosD(tMoon) * U.sinD(lat) - U.tanD(moon.dec) * U.cosD(lat)) + 180.0);

    // Bu'du Baina an-Nayyirain (Elongasi geosentris)
    const cosElGeo = U.sinD(sun.dec) * U.sinD(moon.dec) + U.cosD(sun.dec) * U.cosD(moon.dec) * U.cosD(moon.ra - sun.ra);
    const elGeo = U.acosD(cosElGeo);

    const cosElTopo = U.sinD(hSunTarget) * U.sinD(hTopoMoon) + U.cosD(hSunTarget) * U.cosD(hTopoMoon) * U.cosD(azMoon - azSun);
    const elTopo = U.acosD(cosElTopo);

    const umurJam = (jdSunsetUt - jdeConj) * 24.0;

    // Yallop & Odeh tetap dihitung untuk konsistensi kolom tabel & ekspor Excel
    const arcv = hTopoMoon - hSunTarget;
    const daz = Math.abs((((azMoon - azSun + 180.0) % 360.0 + 360.0) % 360.0) - 180.0);
    const arcl = U.acosD(U.cosD(arcv) * U.cosD(daz));
    const sdArcmin = SD_MOON_TAQRIBI * 60.0;
    const wArcmin = sdArcmin * (1.0 - U.cosD(arcl));

    const qVal = (arcv - (11.8371 - 6.3226 * wArcmin + 0.7319 * wArcmin * wArcmin - 0.1018 * Math.pow(wArcmin, 3))) / 10.0;
    const vVal = arcv - (7.1651 - 6.3226 * wArcmin + 0.7319 * wArcmin * wArcmin - 0.1018 * Math.pow(wArcmin, 3));

    let yZona = "F: Di bawah batas Danjon";
    if (qVal > 0.216) yZona = "A: Mudah mata telanjang";
    else if (qVal > -0.014) yZona = "B: Mata telanjang (cerah)";
    else if (qVal > -0.160) yZona = "C: Butuh alat optik dulu";
    else if (qVal > -0.232) yZona = "D: Hanya alat optik";
    else if (qVal > -0.293) yZona = "E: Tidak terlihat optik";

    let oZona = "D: Tidak terlihat";
    if (vVal >= 5.65) oZona = "A: Mata telanjang";
    else if (vVal >= 2.00) oZona = "B: Optik / mata tajam";
    else if (vVal >= -0.96) oZona = "C: Alat optik saja";

    const dtSunsetUtc = U.jdToDateUtc(jdSunsetUt);
    const dtSunsetLokal = new Date(dtSunsetUtc.getTime() + tz * 3600 * 1000);
    // Kaidah klasik Sullamun Nayyirain: Muktsul Hilal = 4 menit per 1 derajat tinggi hilal
    const mukutsKlasikMenit = hMoonApp * 4.0;

    return {
      Kode: pt.kode,
      Markaz_Pesisir: pt.nama,
      Zona: pt.zona || `UTC${tz >= 0 ? "+" : ""}${tz}`,
      Lintang: Number(lat.toFixed(4)),
      Bujur: Number(lon.toFixed(4)),
      Elevasi_m: elev,
      Ghurub_Lokal: U.formatJamStr(dtSunsetLokal),
      h_Hakiki_Deg: Number(hTopoMoon.toFixed(4)),
      h_Hakiki_DMS: U.degToDmsStr(hTopoMoon, true),
      h_MoonCalc_Deg: Number(hMoonApp.toFixed(4)),
      h_MoonCalc_DMS: U.degToDmsStr(hMoonApp, true),
      Az_Bulan_Deg: Number(azMoon.toFixed(3)),
      Az_Matahari_Deg: Number(azSun.toFixed(3)),
      El_Geo_Deg: Number(elGeo.toFixed(4)),
      El_Geo_DMS: U.degToDmsStr(elGeo, false),
      El_Topo_Deg: Number(elTopo.toFixed(4)),
      El_Topo_DMS: U.degToDmsStr(elTopo, false),
      Umur_Hilal_Jam: Number(umurJam.toFixed(2)),
      Lag_Menit: Number(mukutsKlasikMenit.toFixed(1)),
      Yallop_q: Number(qVal.toFixed(3)),
      Yallop_Zona: yZona,
      Odeh_V: Number(vVal.toFixed(3)),
      Odeh_Zona: oZona
    };
  }

  function computeRange(startYear, endYear, opt) {
    const jdStart = U.gregorianToJd(startYear - 1, 11, 1.0);
    const jdEnd = U.gregorianToJd(endYear + 1, 2, 28.0);

    const conjunctions = [];
    let jdScan = jdStart;
    while (jdScan <= jdEnd) {
      const dtProbe = U.jdToDateUtc(jdScan);
      const conj = findConjunctionNearDate(dtProbe);
      if (conjunctions.length === 0 || Math.abs(conj.jdUtConj - conjunctions[conjunctions.length - 1].jdUtConj) > 20.0) {
        conjunctions.push(conj);
      }
      jdScan += 29.530588853;
    }

    const allRecords = [];
    const allDetails = [];

    for (const c of conjunctions) {
      const dtWibC = new Date(c.dtUtcConj.getTime() + 7 * 3600 * 1000);
      const obsDateUtc = new Date(Date.UTC(dtWibC.getUTCFullYear(), dtWibC.getUTCMonth(), dtWibC.getUTCDate()));
      const plus2 = new Date(obsDateUtc.getTime() + 2 * 86400 * 1000);
      const { hYear, hMonth } = U.gregorianToApproxHijri(plus2);
      const bulanNama = `${U.HIJRI_MONTH_NAMES[hMonth - 1]} ${hYear} H`;

      const detailPts = [];
      let imkanCount = 0;
      let wujudCount = 0;
      let maxHPt = null;
      let minHPt = null;

      for (const pt of U.MARKAZ_24) {
        const res = computePoint(pt, obsDateUtc, c.jde, opt);
        res.Bulan_Kemenag = bulanNama;
        res.Tahun_Masehi = obsDateUtc.getUTCFullYear();
        res.Tahun_Hijriah = hYear;
        detailPts.push(res);

        if (res.Umur_Hilal_Jam > 0 && res.h_MoonCalc_Deg > 0) wujudCount += 1;
        if (res.Umur_Hilal_Jam > 0 && res.h_MoonCalc_Deg >= 3.0 && res.El_Geo_Deg >= 6.4) imkanCount += 1;

        if (!maxHPt || res.h_MoonCalc_Deg > maxHPt.h_MoonCalc_Deg) maxHPt = res;
        if (!minHPt || res.h_MoonCalc_Deg < minHPt.h_MoonCalc_Deg) minHPt = res;
      }

      const awalMabimsDt = new Date(obsDateUtc.getTime() + (imkanCount > 0 ? 1 : 2) * 86400 * 1000);
      const statusMabims = imkanCount > 0
        ? `IMKAN RUKYAT (${imkanCount}/24 markaz)`
        : `ISTIKMAL (Belum IR MABIMS)`;

      const awalWhDt = new Date(obsDateUtc.getTime() + (wujudCount > 0 ? 1 : 2) * 86400 * 1000);
      const statusWh = wujudCount > 0 ? `WUJUD (${wujudCount}/24)` : `ISTIKMAL WH`;

      if (awalMabimsDt.getUTCFullYear() >= startYear - 1 && awalMabimsDt.getUTCFullYear() <= endYear + 1) {
        allDetails.push(...detailPts);
        allRecords.push({
          Algoritma: "Hisab Taqribi",
          Tahun_Masehi: awalMabimsDt.getUTCFullYear(),
          Tahun_Hijriah: hYear,
          Bulan_Index: hMonth,
          Bulan_Kemenag: bulanNama,
          Ijtimak_Hari: U.HARI_ID[dtWibC.getUTCDay()],
          Ijtimak_Tanggal: U.formatTanggalId(dtWibC),
          Ijtimak_Jam: `${U.formatJamStr(dtWibC)} WIB`,
          Tanggal_29: U.formatTanggalId(obsDateUtc),
          Obs_Date_UTC: obsDateUtc,
          JDE_Conj: c.jde,
          h_Min_DMS: minHPt.h_MoonCalc_DMS,
          h_Max_DMS: maxHPt.h_MoonCalc_DMS,
          Markaz_Max: maxHPt.Markaz_Pesisir,
          El_Geo_Max: maxHPt.El_Geo_DMS,
          Umur_Max_Jam: maxHPt.Umur_Hilal_Jam,
          Status_MABIMS: statusMabims,
          Is_Imkan: imkanCount > 0,
          Awal_Bulan_Hari: U.HARI_ID[awalMabimsDt.getUTCDay()],
          Awal_Bulan_Tanggal: U.formatTanggalId(awalMabimsDt),
          Status_WH: statusWh,
          Awal_WH_Tanggal: U.formatTanggalId(awalWhDt)
        });
      }
    }

    return { allRecords, allDetails };
  }

  window.KawakibRegistry.register({
    id: "hisab_taqribi",
    name: "Hisab Taqribi (Sullamun Nayyirain / Klasik)",
    shortName: "Hisab Taqribi",
    computeRange,
    computePoint
  });
})();
