/**
 * js/algos/ephemeris-modern.js
 * Algoritma Ephemeris Modern (VSOP87 Truncated + ELP-2000/82 + Delta-T Modern)
 * Standar Perbandingan Blanko Hisab Rukyat Kemenag RI - Kawakib Institute
 */
(function (global) {
  'use strict';

  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;

  function norm360(deg) {
    let r = deg % 360;
    return r < 0 ? r + 360 : r;
  }

  function sinD(d) { return Math.sin(d * DEG2RAD); }
  function cosD(d) { return Math.cos(d * DEG2RAD); }
  function tanD(d) { return Math.tan(d * DEG2RAD); }
  function asinD(x) { return Math.asin(Math.max(-1, Math.min(1, x))) * RAD2DEG; }
  function atan2D(y, x) { return Math.atan2(y, x) * RAD2DEG; }

  // Model Delta-T Modern (Espenak & Meeus polynomial, dalam detik)
  function deltaTModern(jd) {
    const year = 2000 + (jd - 2451545.0) / 365.25;
    const t = (year - 2000) / 100;
    if (year >= 2005 && year <= 2050) {
      const u = year - 2000;
      return 62.92 + 0.32217 * u + 0.005589 * u * u;
    }
    if (year > 2050 && year <= 2150) {
      const u = (year - 1820) / 100;
      return -20 + 32 * u * u - 0.5628 * (2150 - year);
    }
    return 64.0 + 32.0 * t * t;
  }

  // Nutasi & Kemiringan Ekliptika Sejati (Meeus Ch. 22)
  function nutationAndObliquity(jde) {
    const T = (jde - 2451545.0) / 36525.0;
    const omega = norm360(125.04452 - 1934.136261 * T + 0.0020708 * T * T);
    const L = norm360(280.4665 + 36000.7698 * T);
    const Lp = norm360(218.3165 + 481267.8813 * T);

    const dPsi = (-17.20 * sinD(omega) - 1.32 * sinD(2 * L) - 0.23 * sinD(2 * Lp) + 0.21 * sinD(2 * omega)) / 3600.0;
    const dEps = (9.20 * cosD(omega) + 0.57 * cosD(2 * L) + 0.10 * cosD(2 * Lp) - 0.09 * cosD(2 * omega)) / 3600.0;

    const eps0 = 23 + 26 / 60 + 21.448 / 3600 - (46.8150 * T + 0.00059 * T * T - 0.001813 * T * T * T) / 3600.0;
    return { dPsi, eps: eps0 + dEps };
  }

  // Posisi Geosentris Matahari (VSOP87 Truncated, Meeus Ch. 25)
  function sunGeocentric(jde) {
    const T = (jde - 2451545.0) / 36525.0;
    const L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
    const M = norm360(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
    const e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T * T;

    const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sinD(M)
            + (0.019993 - 0.000101 * T) * sinD(2 * M)
            + 0.000289 * sinD(3 * M);

    const trueLon = norm360(L0 + C);
    const v = M + C;
    const R = (1.000001018 * (1 - e * e)) / (1 + e * cosD(v)); // AU

    const omega = norm360(125.04 - 1934.136 * T);
    const { dPsi, eps } = nutationAndObliquity(jde);
    const appLon = norm360(trueLon - 0.00569 - 0.00478 * sinD(omega));

    const ra = norm360(atan2D(cosD(eps) * sinD(appLon), cosD(appLon)));
    const dec = asinD(sinD(eps) * sinD(appLon));
    const sd = (959.63 / R) / 3600.0; // Semi-diameter (deg)
    const hp = (8.794 / R) / 3600.0;  // Horizontal parallax (deg)

    return { lon: appLon, trueLon, lat: 0, ra, dec, distAU: R, sd, hp, eps, dPsi };
  }

  // Posisi Geosentris Bulan (ELP-2000/82 Seri Utama, Meeus Ch. 47)
  function moonGeocentric(jde) {
    const T = (jde - 2451545.0) / 36525.0;
    const T2 = T * T, T3 = T2 * T, T4 = T3 * T;

    const Lp = norm360(218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000);
    const D  = norm360(297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000);
    const M  = norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000);
    const Mp = norm360(134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000);
    const F  = norm360(93.2720950 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000);

    const A1 = norm360(119.75 + 131.849 * T);
    const A2 = norm360(53.09 + 479264.290 * T);
    const A3 = norm360(313.45 + 481266.484 * T);
    const E = 1 - 0.002516 * T - 0.0000074 * T2;
    const E2 = E * E;

    // Tabel suku utama Longitude & Distance [d, m, mp, f, sl, sr]
    const lonTerms = [
      [0, 0, 1, 0, 6288774, -20905355],
      [2, 0, -1, 0, 1274027, -3699111],
      [2, 0, 0, 0, 658314, -2955968],
      [0, 0, 2, 0, 213618, -569925],
      [0, 1, 0, 0, -185116, 48888],
      [0, 0, 0, 2, -114332, -3149],
      [2, 0, -2, 0, 58793, 246158],
      [2, -1, -1, 0, 57066, -152138],
      [2, 0, 1, 0, 53322, -170733],
      [2, -1, 0, 0, 45758, -204586],
      [0, 1, -1, 0, -40923, -129620],
      [1, 0, 0, 0, -34720, 108743],
      [0, 1, 1, 0, -30383, 104755],
      [2, 0, 0, -2, 15327, 10321],
      [0, 0, 1, 2, -12528, 0],
      [0, 0, 1, -2, 10980, 79661],
      [4, 0, -1, 0, 10675, -34782],
      [0, 0, 3, 0, 10034, -23210],
      [4, 0, -2, 0, 8548, -21636],
      [2, 1, -1, 0, -7888, 24208],
      [2, 1, 0, 0, -6766, 30824],
      [1, 0, -1, 0, -5163, -8379],
      [1, 1, 0, 0, 4987, -16675],
      [2, -1, 1, 0, 4036, -12831],
      [2, 0, 2, 0, 3994, -10445],
      [4, 0, 0, 0, 3861, -11650],
      [2, 0, -3, 0, 3665, 14403],
      [0, 1, -2, 0, -2689, -7003],
      [2, 0, -1, 2, -2602, 0],
      [2, -1, -2, 0, 2390, 10056],
      [1, 0, 1, 0, -2348, 6322],
      [2, -2, 0, 0, 2236, -9884],
      [0, 1, 2, 0, -2120, 5751],
      [0, 2, 0, 0, -2069, 0],
      [2, -2, -1, 0, 2048, -4950],
      [2, 0, 1, -2, -1773, 4130],
      [2, 0, 0, 2, -1595, 0],
      [4, -1, -1, 0, 1215, -3958],
      [0, 0, 2, 2, -1110, 0],
      [3, 0, -1, 0, -892, 3258]
    ];

    // Tabel suku utama Latitude [d, m, mp, f, sb]
    const latTerms = [
      [0, 0, 0, 1, 5128122],
      [0, 0, 1, 1, 280602],
      [0, 0, 1, -1, 277693],
      [2, 0, 0, -1, 173237],
      [2, 0, -1, 1, 55413],
      [2, 0, -1, -1, 46271],
      [2, 0, 0, 1, 32573],
      [0, 0, 2, 1, 17198],
      [2, 0, 1, -1, 9266],
      [0, 0, 2, -1, 8822],
      [2, -1, 0, -1, 8216],
      [2, 0, -2, -1, 4324],
      [2, 0, 1, 1, 4200],
      [2, 1, 0, -1, -3359],
      [2, -1, -1, 1, 2463],
      [2, -1, 0, 1, 2211],
      [2, -1, -1, -1, 2065],
      [0, 1, -1, -1, -1870],
      [4, 0, -1, -1, 1828],
      [0, 1, 0, 1, -1794]
    ];

    let sumL = 0, sumR = 0;
    for (let i = 0; i < lonTerms.length; i++) {
      const [d, m, mp, f, sl, sr] = lonTerms[i];
      const arg = d * D + m * M + mp * Mp + f * F;
      const mult = Math.abs(m) === 1 ? E : (Math.abs(m) === 2 ? E2 : 1);
      sumL += sl * mult * sinD(arg);
      sumR += sr * mult * cosD(arg);
    }
    sumL += 3958 * sinD(A1) + 1962 * sinD(Lp - F) + 318 * sinD(A2);

    let sumB = 0;
    for (let i = 0; i < latTerms.length; i++) {
      const [d, m, mp, f, sb] = latTerms[i];
      const arg = d * D + m * M + mp * Mp + f * F;
      const mult = Math.abs(m) === 1 ? E : (Math.abs(m) === 2 ? E2 : 1);
      sumB += sb * mult * sinD(arg);
    }
    sumB += -2235 * sinD(Lp) + 382 * sinD(A3) + 175 * sinD(A1 - F) + 175 * sinD(A1 + F) + 127 * sinD(Lp - Mp) - 115 * sinD(Lp + Mp);

    const { dPsi, eps } = nutationAndObliquity(jde);
    const trueLon = norm360(Lp + sumL / 1000000.0);
    const appLon = norm360(trueLon + dPsi);
    const lat = sumB / 1000000.0;
    const distKm = 385000.56 + sumR / 1000.0;

    const ra = norm360(atan2D(sinD(appLon) * cosD(eps) - tanD(lat) * sinD(eps), cosD(appLon)));
    const dec = asinD(sinD(lat) * cosD(eps) + cosD(lat) * sinD(eps) * sinD(appLon));
    const hp = asinD(6378.14 / distKm);
    const sd = 0.272481 * hp;

    return { lon: appLon, trueLon, lat, ra, dec, distKm, hp, sd, eps, dPsi };
  }

  // Greenwich Apparent Sidereal Time (GAST) dalam derajat
  function gastDeg(jdUT, jde) {
    const T = (jdUT - 2451545.0) / 36525.0;
    const gmst = norm360(280.46061837 + 360.98564736629 * (jdUT - 2451545.0) + 0.000387933 * T * T - (T * T * T) / 38710000);
    const { dPsi, eps } = nutationAndObliquity(jde);
    return norm360(gmst + dPsi * cosD(eps));
  }

  // Konversi Geosentris -> Toposentris & Horizon (Azimut Utara->Timur, Altitude)
  function toTopocentricHorizon(body, jdUT, jde, latDeg, lonDeg, elevM = 0) {
    const gast = gastDeg(jdUT, jde);
    const lst = norm360(gast + lonDeg);
    const H = norm360(lst - body.ra);

    // Geocentric latitude correction (WGS84 flattening f = 1/298.257223563)
    const f = 1 / 298.257223563;
    const b_a = 1 - f;
    const u = Math.atan(b_a * tanD(latDeg));
    const rhoSinPhi = b_a * Math.sin(u) + (elevM / 6378137.0) * sinD(latDeg);
    const rhoCosPhi = Math.cos(u) + (elevM / 6378137.0) * cosD(latDeg);

    const sinPi = sinD(body.hp);
    const cosDec = cosD(body.dec);
    const sinDec = sinD(body.dec);
    const cosH = cosD(H);
    const sinH = sinD(H);

    const dAlpha = atan2D(-rhoCosPhi * sinPi * sinH, cosDec - rhoCosPhi * sinPi * cosH);
    const raTopo = norm360(body.ra + dAlpha);
    const decTopo = atan2D((sinDec - rhoSinPhi * sinPi) * cosD(dAlpha), cosDec - rhoCosPhi * sinPi * cosH);

    const HTopo = norm360(lst - raTopo);
    const sinAlt = sinD(latDeg) * sinD(decTopo) + cosD(latDeg) * cosD(decTopo) * cosD(HTopo);
    const altTrue = asinD(sinAlt);

    // Azimut diukur dari Utara (0°) searah jarum jam ke Timur (90°), Selatan (180°), Barat (270°)
    const az = norm360(atan2D(sinD(HTopo), cosD(HTopo) * sinD(latDeg) - tanD(decTopo) * cosD(latDeg)) + 180);

    // Refraksi Bennett (untuk alt > -2°)
    let refr = 0;
    if (altTrue > -2.0) {
      const h = Math.max(altTrue, -1.0);
      refr = (1.0 / tanD(h + 7.31 / (h + 4.4))) / 60.0;
    }

    return {
      raTopo,
      decTopo,
      altTrue,
      altApparent: altTrue + refr,
      az,
      refr,
      sd: body.sd
    };
  }

  // Pencari Waktu Ijtimak (Konjungsi Geosentris) dekat perkiraan JD
  function findConjunction(jdGuess) {
    let jd = jdGuess;
    for (let iter = 0; iter < 15; iter++) {
      const dt = deltaTModern(jd) / 86400.0;
      const jde = jd + dt;
      const sun = sunGeocentric(jde);
      const moon = moonGeocentric(jde);
      let diff = moon.trueLon - sun.trueLon;
      while (diff > 180) diff -= 360;
      while (diff < -180) diff += 360;
      if (Math.abs(diff) < 1e-7) break;
      // Kecepatan relatif rata-rata ~12.19075 deg/hari
      jd -= diff / 12.19075;
    }
    return jd;
  }

  // Pencari Waktu Ghurub (Matahari Terbenam Upper Limb) pada tanggal lokal
  function findSunset(jdMidnightUT, latDeg, lonDeg, elevM = 0) {
    // Perkiraan ghurub pukul 18:00 waktu lokal
    let jd = jdMidnightUT + (18.0 - lonDeg / 15.0) / 24.0;
    const dip = 0.0347 * Math.sqrt(Math.max(0, elevM));
    const targetAlt = -(0.8333 + dip); // 34' refraksi + 16' semi-diameter + dip

    for (let iter = 0; iter < 12; iter++) {
      const dt = deltaTModern(jd) / 86400.0;
      const jde = jd + dt;
      const sun = sunGeocentric(jde);
      const topo = toTopocentricHorizon(sun, jd, jde, latDeg, lonDeg, elevM);
      const err = topo.altTrue - targetAlt;
      if (Math.abs(err) < 1e-6) break;
      const cosPhiCosDec = Math.max(0.1, cosD(latDeg) * cosD(topo.decTopo));
      jd += (err / (15.0 * cosPhiCosDec)) / 24.0;
    }
    return jd;
  }

  // Evaluasi Lengkap Hilal pada Satu Markaz & Satu Tanggal
  function computeForLocation({ jdMidnightUT, jdIjtimak, lat, lon, elev = 0 }) {
    const jdGhurub = findSunset(jdMidnightUT, lat, lon, elev);
    const dt = deltaTModern(jdGhurub) / 86400.0;
    const jde = jdGhurub + dt;

    const sunGeo = sunGeocentric(jde);
    const moonGeo = moonGeocentric(jde);
    const sunTopo = toTopocentricHorizon(sunGeo, jdGhurub, jde, lat, lon, elev);
    const moonTopo = toTopocentricHorizon(moonGeo, jdGhurub, jde, lat, lon, elev);

    // Elongasi Geosentris & Toposentris (Busur sudut Bulan - Matahari)
    const cosElGeo = sinD(sunGeo.dec) * sinD(moonGeo.dec) + cosD(sunGeo.dec) * cosD(moonGeo.dec) * cosD(moonGeo.ra - sunGeo.ra);
    const elGeo = Math.acos(Math.max(-1, Math.min(1, cosElGeo))) * RAD2DEG;

    const cosElTopo = sinD(sunTopo.decTopo) * sinD(moonTopo.decTopo) + cosD(sunTopo.decTopo) * cosD(moonTopo.decTopo) * cosD(moonTopo.raTopo - sunTopo.raTopo);
    const elTopo = Math.acos(Math.max(-1, Math.min(1, cosElTopo))) * RAD2DEG;

    const umurJam = (jdGhurub - jdIjtimak) * 24.0;
    const mabimsImkan = (moonTopo.altTrue >= 3.0 && elGeo >= 6.4);

    return {
      algorithmId: 'ephemeris-modern',
      algorithmName: 'Ephemeris Modern (VSOP87 / ELP-2000)',
      jdIjtimak,
      jdGhurub,
      deltaT: deltaTModern(jdGhurub),
      sun: {
        lon: sunGeo.lon,
        ra: sunGeo.ra,
        dec: sunGeo.dec,
        altTrue: sunTopo.altTrue,
        az: sunTopo.az,
        sd: sunGeo.sd
      },
      moon: {
        lon: moonGeo.lon,
        lat: moonGeo.lat,
        ra: moonGeo.ra,
        dec: moonGeo.dec,
        raTopo: moonTopo.raTopo,
        decTopo: moonTopo.decTopo,
        altGeo: asinD(sinD(lat) * sinD(moonGeo.dec) + cosD(lat) * cosD(moonGeo.dec) * cosD(norm360(gastDeg(jdGhurub, jde) + lon - moonGeo.ra))),
        altTopo: moonTopo.altTrue,
        altApparent: moonTopo.altApparent,
        altLowerLimb: moonTopo.altTrue - moonGeo.sd,
        az: moonTopo.az,
        hp: moonGeo.hp,
        sd: moonGeo.sd
      },
      elGeo,
      elTopo,
      umurJam,
      mabimsImkan
    };
  }

  const EphemerisModern = {
    id: 'ephemeris-modern',
    name: 'Ephemeris Modern (VSOP87 / ELP-2000)',
    shortName: 'Ephemeris Modern',
    description: 'Hisab presisi tinggi berbasis seri periodik VSOP87 & ELP-2000/82 dengan koreksi nutasi, paralaks elipsoid WGS84, dan model Delta-T modern.',
    deltaT: deltaTModern,
    sunGeocentric,
    moonGeocentric,
    toTopocentricHorizon,
    findConjunction,
    findSunset,
    computeForLocation
  };

  global.EphemerisModern = EphemerisModern;
  if (global.KawakibRegistry && typeof global.KawakibRegistry.register === 'function') {
    global.KawakibRegistry.register(EphemerisModern);
  }
})(typeof window !== 'undefined' ? window : globalThis);
