// ==============================================================================
// ALGORITMA 2: EPHEMERIS MODERN (VSOP87 / ELP2000-82 HIGH-PRECISION)
// ==============================================================================

(function () {
  const U = window.AstroUtils;

  function sunVsop87(jde) {
    const T = (jde - 2451545.0) / 36525.0;
    const tau = T / 10.0;

    // Seri periodik utama VSOP87 Bumi (L0, L1, L2) -> dikonversi ke geosentris Matahari
    const L0Terms = [
      [175347046, 0, 0], [3341656, 4.6692568, 6283.07585],
      [34894, 4.6261, 12566.1517], [3497, 2.7441, 5753.3849],
      [3418, 2.8289, 3.5231], [3136, 3.6277, 77713.7715],
      [2676, 4.4181, 7860.4194], [2343, 6.1352, 3930.2097],
      [1324, 0.7425, 11506.7698], [1273, 2.0371, 529.691],
      [1199, 1.1096, 1577.3435], [990, 5.233, 5884.927],
      [902, 2.045, 26.298], [857, 3.508, 398.149],
      [780, 1.179, 5223.694], [753, 2.533, 5507.553],
      [505, 4.583, 18849.228], [492, 4.205, 775.523],
      [357, 2.92, 0.067], [317, 5.849, 11790.629]
    ];
    const L1Terms = [
      [628331966747, 0, 0], [206059, 2.678235, 6283.07585],
      [4303, 2.6351, 12566.1517], [425, 1.59, 3.523],
      [119, 5.796, 26.298], [109, 2.966, 1577.344]
    ];
    const L2Terms = [
      [52919, 0, 0], [8720, 1.0721, 6283.0758],
      [309, 0.867, 12566.152]
    ];
    const R0Terms = [
      [100013989, 0, 0], [1670700, 3.0984635, 6283.07585],
      [13956, 3.05525, 12566.1517], [3084, 5.1985, 77713.7715],
      [1628, 1.1739, 5753.3849], [1576, 2.8469, 7860.4194],
      [925, 5.453, 11506.77], [542, 4.564, 3930.21],
      [472, 3.661, 5884.927], [346, 0.964, 5507.553]
    ];
    const R1Terms = [
      [103019, 1.10749, 6283.07585], [1721, 1.0644, 12566.1517]
    ];

    let L0 = 0, L1 = 0, L2 = 0, R0 = 0, R1 = 0;
    for (const [A, B, C] of L0Terms) L0 += A * Math.cos(B + C * tau);
    for (const [A, B, C] of L1Terms) L1 += A * Math.cos(B + C * tau);
    for (const [A, B, C] of L2Terms) L2 += A * Math.cos(B + C * tau);
    for (const [A, B, C] of R0Terms) R0 += A * Math.cos(B + C * tau);
    for (const [A, B, C] of R1Terms) R1 += A * Math.cos(B + C * tau);

    const earthLonRad = (L0 + L1 * tau + L2 * tau * tau) / 1e8;
    const R = (R0 + R1 * tau) / 1e8;

    let sunLonDeg = U.normDeg((earthLonRad * 180.0 / Math.PI) + 180.0);
    // Konversi FK5 -> Ekuator/Ekliptika dinamis
    const lambdaP = sunLonDeg - 1.397 * T - 0.00031 * T * T;
    sunLonDeg = U.normDeg(sunLonDeg - 0.09033 / 3600.0);
    const sunLatDeg = (0.03916 * (U.cosD(lambdaP) - U.sinD(lambdaP))) / 3600.0;

    // Nutasi & Aberasi presisi
    const omega = 125.04452 - 1934.136261 * T;
    const Lsun = 280.4665 + 36000.7698 * T;
    const Lmoon = 218.3165 + 481267.8813 * T;
    const nutLon = (-17.20 * U.sinD(omega) - 1.32 * U.sinD(2 * Lsun) - 0.23 * U.sinD(2 * Lmoon) + 0.21 * U.sinD(2 * omega)) / 3600.0;
    const nutObl = (9.20 * U.cosD(omega) + 0.57 * U.cosD(2 * Lsun) + 0.10 * U.cosD(2 * Lmoon) - 0.09 * U.cosD(2 * omega)) / 3600.0;
    const aberration = (-20.4898 / R) / 3600.0;

    const appLon = U.normDeg(sunLonDeg + nutLon + aberration);
    const eps0 = 23.0 + (26.0 + (21.448 - T * (46.8150 + T * (0.00059 - T * 0.001813))) / 60.0) / 60.0;
    const eps = eps0 + nutObl;

    const ra = U.normDeg(U.atan2D(U.sinD(appLon) * U.cosD(eps) - U.tanD(sunLatDeg) * U.sinD(eps), U.cosD(appLon)));
    const dec = U.asinD(U.sinD(sunLatDeg) * U.cosD(eps) + U.cosD(sunLatDeg) * U.sinD(eps) * U.sinD(appLon));
    const sd = (959.63 / R) / 3600.0;
    const hp = (8.794 / R) / 3600.0;

    return { lon: appLon, lat: sunLatDeg, ra, dec, R, sd, hp, eps, nutLon };
  }

  function moonElp2000(jde) {
    const T = (jde - 2451545.0) / 36525.0;
    const T2 = T * T, T3 = T2 * T, T4 = T3 * T;

    const Lp = U.normDeg(218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841.0 - T4 / 65194000.0);
    const D = U.normDeg(297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868.0 - T4 / 113065000.0);
    const M = U.normDeg(357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000.0);
    const Mp = U.normDeg(134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699.0 - T4 / 14712000.0);
    const F = U.normDeg(93.2720950 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000.0 + T4 / 863310000.0);

    const A1 = U.normDeg(119.75 + 131.849 * T);
    const A2 = U.normDeg(53.09 + 479264.290 * T);
    const A3 = U.normDeg(313.45 + 481266.484 * T);
    const E = 1.0 - 0.002516 * T - 0.0000074 * T2;

    // 36 suku periodik utama ELP2000-82 (bujur & jarak)
    const lrTable = [
      [0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111],
      [2, 0, 0, 0, 658314, -2955968], [0, 0, 2, 0, 213618, -569925],
      [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149],
      [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138],
      [2, 0, 1, 0, 53322, -170733], [2, -1, 0, 0, 45758, -204586],
      [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743],
      [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321],
      [0, 0, 1, 2, -12528, 0], [0, 0, 1, -2, 10980, 79661],
      [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210],
      [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208],
      [2, 1, 0, 0, -6766, 30824], [1, 0, -1, 0, -5163, -8379],
      [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831],
      [2, 0, 2, 0, 3994, -10445], [4, 0, 0, 0, 3861, -11650],
      [2, 0, -3, 0, 3665, 14403], [0, 1, -2, 0, -2689, -7003],
      [2, 0, -1, 2, -2602, 0], [2, -1, -2, 0, 2390, 10056],
      [1, 0, 1, 0, -2348, 6322], [2, -2, 0, 0, 2236, -9884],
      [0, 1, 2, 0, -2120, 5751], [0, 2, 0, 0, -2069, 0],
      [2, -2, -1, 0, 2048, -4950], [2, 0, 1, -2, -1773, 4130]
    ];

    const bTable = [
      [0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693],
      [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271],
      [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266],
      [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324],
      [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463],
      [2, -1, 0, 1, 2211], [2, -1, -1, -1, 2065], [0, 1, -1, -1, -1870],
      [4, 0, -1, -1, 1828], [0, 1, 0, 1, -1794]
    ];

    let sumL = 0.0, sumR = 0.0, sumB = 0.0;
    for (const [dc, mc, mpc, fc, cL, cR] of lrTable) {
      const f = mc === 0 ? 1.0 : (Math.abs(mc) === 1 ? E : E * E);
      const arg = dc * D + mc * M + mpc * Mp + fc * F;
      sumL += cL * f * U.sinD(arg);
      if (cR !== 0) sumR += cR * f * U.cosD(arg);
    }
    sumL += 3958 * U.sinD(A1) + 1962 * U.sinD(Lp - F) + 318 * U.sinD(A2);

    for (const [dc, mc, mpc, fc, cB] of bTable) {
      const f = mc === 0 ? 1.0 : (Math.abs(mc) === 1 ? E : E * E);
      sumB += cB * f * U.sinD(dc * D + mc * M + mpc * Mp + fc * F);
    }
    sumB += -2235 * U.sinD(Lp) + 382 * U.sinD(A3) + 175 * U.sinD(A1 - F) + 175 * U.sinD(A1 + F) + 127 * U.sinD(Lp - Mp) - 115 * U.sinD(Lp + Mp);

    const omega = 125.04452 - 1934.136261 * T;
    const Lsun = 280.4665 + 36000.7698 * T;
    const nutLon = (-17.20 * U.sinD(omega) - 1.32 * U.sinD(2 * Lsun)) / 3600.0;
    const nutObl = (9.20 * U.cosD(omega) + 0.57 * U.cosD(2 * Lsun)) / 3600.0;

    const lon = U.normDeg(Lp + sumL / 1e6 + nutLon);
    const lat = sumB / 1e6;
    const distKm = 385000.56 + sumR / 1000.0;

    const eps0 = 23.0 + (26.0 + (21.448 - T * (46.8150 + T * (0.00059 - T * 0.001813))) / 60.0) / 60.0;
    const eps = eps0 + nutObl;

    const ra = U.normDeg(U.atan2D(U.sinD(lon) * U.cosD(eps) - U.tanD(lat) * U.sinD(eps), U.cosD(lon)));
    const dec = U.asinD(U.sinD(lat) * U.cosD(eps) + U.cosD(lat) * U.sinD(eps) * U.sinD(lon));
    const hp = U.asinD(6378.137 / distKm);
    const sd = 0.272481 * hp;

    return { lon, lat, ra, dec, distKm, hp, sd };
  }

  function gastDeg(jdUt, jde) {
    const T = (jdUt - 2451545.0) / 36525.0;
    const gmst = U.normDeg(
      280.46061837 +
      360.98564736629 * (jdUt - 2451545.0) +
      0.000387933 * T * T -
      Math.pow(T, 3) / 38710000.0
    );
    const Te = (jde - 2451545.0) / 36525.0;
    const omega = 125.04452 - 1934.136261 * Te;
    const nutLon = (-17.20 * U.sinD(omega)) / 3600.0;
    const eps = 23.439291 - 0.0130042 * Te;
    return U.normDeg(gmst + nutLon * U.cosD(eps));
  }

  function topocentricAltAz(raDeg, decDeg, hpDeg, jdUt, jde, lat, lon, elev) {
    const gast = gastDeg(jdUt, jde);
    const lst = U.normDeg(gast + lon);
    let H = U.normDeg(lst - raDeg);
    if (H > 180.0) H -= 360.0;

    // Ellipsoid WGS84 (f = 1/298.257223563, b/a = 0.9966471893)
    const bOverA = 0.9966471893;
    const u = Math.atan(bOverA * U.tanD(lat));
    const rhoSinPhi = bOverA * Math.sin(u) + (elev / 6378137.0) * U.sinD(lat);
    const rhoCosPhi = Math.cos(u) + (elev / 6378137.0) * U.cosD(lat);

    const sinPi = U.sinD(hpDeg);
    const deltaRa = U.atan2D(
      -rhoCosPhi * sinPi * U.sinD(H),
      U.cosD(decDeg) - rhoCosPhi * sinPi * U.cosD(H)
    );
    const raTopo = U.normDeg(raDeg + deltaRa);
    let HTopo = U.normDeg(lst - raTopo);
    if (HTopo > 180.0) HTopo -= 360.0;

    const decTopo = U.atan2D(
      (U.sinD(decDeg) - rhoSinPhi * sinPi) * U.cosD(deltaRa),
      U.cosD(decDeg) - rhoCosPhi * sinPi * U.cosD(H)
    );

    const sinHTopo = U.sinD(lat) * U.sinD(decTopo) + U.cosD(lat) * U.cosD(decTopo) * U.cosD(HTopo);
    const hTopo = U.asinD(sinHTopo);

    const yAzT = U.sinD(HTopo);
    const xAzT = U.cosD(HTopo) * U.sinD(lat) - U.tanD(decTopo) * U.cosD(lat);
    const azTopo = U.normDeg(U.atan2D(yAzT, xAzT) + 180.0);
    return { hTopo, azTopo, raTopo, decTopo };
  }

  function angularSepDeg(ra1, dec1, ra2, dec2) {
    // Rumus Haversine bola untuk stabilitas numerik pada elongasi kecil
    const dDec = (dec2 - dec1) / 2.0;
    const dRa = (ra2 - ra1) / 2.0;
    const a = U.sinD(dDec) * U.sinD(dDec) + U.cosD(dec1) * U.cosD(dec2) * U.sinD(dRa) * U.sinD(dRa);
    return 2.0 * U.asinD(Math.min(1.0, Math.sqrt(Math.max(0.0, a))));
  }

  function refractionBennett(hDeg, pressureMbar = 1010.0, tempC = 28.0) {
    if (hDeg < -3.0) return 0.0;
    const rArcmin = (1.0 / U.tanD(hDeg + 7.31 / (hDeg + 4.4))) + 0.0013515;
    const ptFactor = (pressureMbar / 1010.0) * (283.0 / (273.0 + tempC));
    return (rArcmin * ptFactor) / 60.0;
  }

  function findSunsetJdUt(obsDateUtc, lat, lon, elev, opt) {
    const tzEst = lon / 15.0;
    const jd0h = U.gregorianToJd(obsDateUtc.getUTCFullYear(), obsDateUtc.getUTCMonth() + 1, obsDateUtc.getUTCDate());
    let jdCur = jd0h + (18.0 - tzEst) / 24.0;
    const dtSec = U.deltaTSeconds(obsDateUtc.getUTCFullYear() + (obsDateUtc.getUTCMonth() + 0.5) / 12.0);

    for (let i = 0; i < 7; i++) {
      const jde = jdCur + dtSec / 86400.0;
      const sun = sunVsop87(jde);
      let targetH = 0.0;
      if (opt.use_sd_sunset) targetH -= sun.sd;
      if (opt.use_refraction) targetH -= refractionBennett(0.0, opt.pressure_mbar, opt.temp_c);
      if (opt.use_dip && elev > 0) targetH -= 0.0293 * Math.sqrt(elev);

      const hCur = topocentricAltAz(sun.ra, sun.dec, sun.hp, jdCur, jde, lat, lon, elev).hTopo;
      const epsJd = 1.0 / 1440.0;
      const sunP = sunVsop87(jde + epsJd);
      const hP = topocentricAltAz(sunP.ra, sunP.dec, sunP.hp, jdCur + epsJd, jde + epsJd, lat, lon, elev).hTopo;
      const dhDjd = (hP - hCur) / epsJd;
      if (Math.abs(dhDjd) < 1e-6) break;
      jdCur -= (hCur - targetH) / dhDjd;
    }
    return jdCur;
  }

  function findConjunctionNearDate(obsDateUtc) {
    const jdCenter = U.gregorianToJd(obsDateUtc.getUTCFullYear(), obsDateUtc.getUTCMonth() + 1, obsDateUtc.getUTCDate() + 0.5);
    const dtSec = U.deltaTSeconds(obsDateUtc.getUTCFullYear() + (obsDateUtc.getUTCMonth() + 0.5) / 12.0);
    let jde = jdCenter + dtSec / 86400.0;

    for (let i = 0; i < 14; i++) {
      const s = sunVsop87(jde);
      const m = moonElp2000(jde);
      const diff = (((m.lon - s.lon + 180.0) % 360.0 + 360.0) % 360.0) - 180.0;
      if (Math.abs(diff) < 1e-8) break;
      const eps = 1.0 / 1440.0;
      const s2 = sunVsop87(jde + eps);
      const m2 = moonElp2000(jde + eps);
      const diff2 = (((m2.lon - s2.lon + 180.0) % 360.0 + 360.0) % 360.0) - 180.0;
      const rate = (diff2 - diff) / eps;
      jde -= diff / (Math.abs(rate) > 1 ? rate : 12.190749);
    }
    const jdUtConj = jde - dtSec / 86400.0;
    const dtUtcConj = U.jdToDateUtc(jdUtConj);
    return { jde, dtUtcConj, jdUtConj };
  }

  function computePoint(pt, obsDateUtc, jdeConj, opt) {
    const elev = opt.force_0_mdpl ? 0.0 : (pt.elev || 0.0);
    const lat = pt.lat;
    const lon = pt.lon;
    const tz = pt.tz !== undefined ? pt.tz : Math.round(lon / 15.0);

    const jdSunsetUt = findSunsetJdUt(obsDateUtc, lat, lon, elev, opt);
    const dtSec = U.deltaTSeconds(obsDateUtc.getUTCFullYear() + (obsDateUtc.getUTCMonth() + 0.5) / 12.0);
    const jdeSunset = jdSunsetUt + dtSec / 86400.0;

    const sun = sunVsop87(jdeSunset);
    const moon = moonElp2000(jdeSunset);

    const sunTopo = topocentricAltAz(sun.ra, sun.dec, sun.hp, jdSunsetUt, jdeSunset, lat, lon, elev);
    const moonTopo = topocentricAltAz(moon.ra, moon.dec, moon.hp, jdSunsetUt, jdeSunset, lat, lon, elev);

    const refrM = opt.use_refraction ? refractionBennett(moonTopo.hTopo, opt.pressure_mbar, opt.temp_c) : 0.0;
    const dipDeg = (opt.use_dip && elev > 0) ? (0.0293 * Math.sqrt(elev)) : 0.0;

    let limbCorr = 0.0;
    if (opt.moon_limb === "upper") limbCorr = moon.sd;
    else if (opt.moon_limb === "lower") limbCorr = -moon.sd;

    const hMoonApp = moonTopo.hTopo + refrM + dipDeg + limbCorr;

    const elGeo = angularSepDeg(sun.ra, sun.dec, moon.ra, moon.dec);
    const elTopo = angularSepDeg(sunTopo.azTopo, sunTopo.hTopo, moonTopo.azTopo, moonTopo.hTopo);

    const umurJam = (jdeSunset - jdeConj) * 24.0;

    const arcv = moonTopo.hTopo - sunTopo.hTopo;
    const daz = Math.abs((((moonTopo.azTopo - sunTopo.azTopo + 180.0) % 360.0 + 360.0) % 360.0) - 180.0);
    const arcl = U.acosD(U.cosD(arcv) * U.cosD(daz));
    const sdArcmin = moon.sd * 60.0;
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
    const lagMin = hMoonApp * 4.0 / Math.max(0.3, U.cosD(lat) * U.cosD(moon.dec));

    return {
      Kode: pt.kode,
      Markaz_Pesisir: pt.nama,
      Zona: pt.zona || `UTC${tz >= 0 ? "+" : ""}${tz}`,
      Lintang: Number(lat.toFixed(4)),
      Bujur: Number(lon.toFixed(4)),
      Elevasi_m: elev,
      Ghurub_Lokal: U.formatJamStr(dtSunsetLokal),
      h_Hakiki_Deg: Number(moonTopo.hTopo.toFixed(4)),
      h_Hakiki_DMS: U.degToDmsStr(moonTopo.hTopo, true),
      h_MoonCalc_Deg: Number(hMoonApp.toFixed(4)),
      h_MoonCalc_DMS: U.degToDmsStr(hMoonApp, true),
      Az_Bulan_Deg: Number(moonTopo.azTopo.toFixed(3)),
      Az_Matahari_Deg: Number(sunTopo.azTopo.toFixed(3)),
      El_Geo_Deg: Number(elGeo.toFixed(4)),
      El_Geo_DMS: U.degToDmsStr(elGeo, false),
      El_Topo_Deg: Number(elTopo.toFixed(4)),
      El_Topo_DMS: U.degToDmsStr(elTopo, false),
      Umur_Hilal_Jam: Number(umurJam.toFixed(2)),
      Lag_Menit: Number(lagMin.toFixed(1)),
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
          Algoritma: "Ephemeris Modern",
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
    id: "ephemeris_modern",
    name: "Ephemeris Modern (VSOP87 / ELP2000-82)",
    shortName: "Ephemeris Modern",
    computeRange,
    computePoint
  });
})();
