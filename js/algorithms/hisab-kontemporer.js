/**
 * js/algos/hisab-kontemporer.js
 * Algoritma Hisab Kontemporer (Meeus Standard / Parameter Kemenag RI)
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

  // Polinomial Delta-T Standar Hisab Kontemporer
  function deltaTKontemporer(jd) {
    const y = 2000 + (jd - 2451545.0) / 365.25;
    const t = (y - 2000) / 100.0;
    return 63.86 + 0.3345 * (y - 2000) - 0.060374 * t * t + 0.0017275 * t * t * t;
  }

  // Matahari Kontemporer
  function sunPosition(jde) {
    const T = (jde - 2451545.0) / 36525.0;
    const L0 = norm360(280.46645 + 36000.76983 * T + 0.0003032 * T * T);
    const M  = norm360(357.52910 + 35999.05030 * T - 0.0001559 * T * T - 0.00000048 * T * T * T);
    const e  = 0.016708617 - 0.000042037 * T - 0.0000001236 * T * T;

    const C = (1.914600 - 0.004817 * T - 0.000014 * T * T) * sinD(M)
            + (0.019993 - 0.000101 * T) * sinD(2 * M)
            + 0.000290 * sinD(3 * M);

    const trueLon = norm360(L0 + C);
    const omega = norm360(125.04 - 1934.136 * T);
    const appLon = norm360(trueLon - 0.00569 - 0.00478 * sinD(omega));
    const eps = 23.4392911 - 0.013004167 * T + 0.00256 * cosD(omega);

    const R = (1.000001018 * (1 - e * e)) / (1 + e * cosD(M + C));
    const ra = norm360(atan2D(cosD(eps) * sinD(appLon), cosD(appLon)));
    const dec = asinD(sinD(eps) * sinD(appLon));
    const sd = 0.266564 / R;
    const hp = 0.0024428 / R;

    return { lon: appLon, trueLon, ra, dec, sd, hp, eps };
  }

  // Bulan Kontemporer (24 Suku Utama)
  function moonPosition(jde) {
    const T = (jde - 2451545.0) / 36525.0;
    const T2 = T * T, T3 = T2 * T;

    const Lp = norm360(218.3164591 + 481267.88134236 * T - 0.0013268 * T2 + T3 / 538841);
    const D  = norm360(297.8502042 + 445267.1115168 * T - 0.0016300 * T2 + T3 / 545868);
    const M  = norm360(357.5291092 + 35999.0502909 * T - 0.0001536 * T2);
    const Mp = norm360(134.9634114 + 477198.8676313 * T + 0.0089970 * T2 + T3 / 69699);
    const F  = norm360(93.2720993 + 483202.0175273 * T - 0.0034029 * T2 - T3 / 3526000);
    const E  = 1 - 0.002516 * T - 0.0000074 * T2;

    let dL = 6.288774 * sinD(Mp)
           + 1.274027 * sinD(2 * D - Mp)
           + 0.658314 * sinD(2 * D)
           + 0.213618 * sinD(2 * Mp)
           - 0.185116 * E * sinD(M)
           - 0.114332 * sinD(2 * F)
           + 0.058793 * sinD(2 * D - 2 * Mp)
           + 0.057066 * E * sinD(2 * D - M - Mp)
           + 0.053322 * sinD(2 * D + Mp)
           + 0.045758 * E * sinD(2 * D - M)
           - 0.040923 * E * sinD(M - Mp)
           - 0.034720 * sinD(D)
           - 0.030383 * E * sinD(M + Mp)
           + 0.015327 * sinD(2 * D - 2 * F)
           - 0.012528 * sinD(Mp + 2 * F)
           + 0.010980 * sinD(Mp - 2 * F)
           + 0.010675 * sinD(4 * D - Mp)
           + 0.010034 * sinD(3 * Mp);

    let dB = 5.128122 * sinD(F)
           + 0.280602 * sinD(Mp + F)
           + 0.277693 * sinD(Mp - F)
           + 0.173237 * sinD(2 * D - F)
           + 0.055413 * sinD(2 * D - Mp + F)
           + 0.046271 * sinD(2 * D - Mp - F)
           + 0.032573 * sinD(2 * D + F)
           + 0.017198 * sinD(2 * Mp + F);

    let dR = -20905.355 * cosD(Mp)
           - 3699.111 * cosD(2 * D - Mp)
           - 2955.968 * cosD(2 * D)
           - 569.925 * cosD(2 * Mp)
           + 48.888 * E * cosD(M)
           - 152.138 * E * cosD(2 * D - M - Mp)
           - 170.733 * cosD(2 * D + Mp)
           - 204.586 * E * cosD(2 * D - M);

    const omega = norm360(125.04452 - 1934.136261 * T);
    const dPsi = (-17.20 * sinD(omega) - 1.32 * sinD(2 * norm360(280.4665 + 36000.7698 * T))) / 3600.0;
    const eps = 23.4392911 - 0.013004167 * T + 0.00256 * cosD(omega);

    const trueLon = norm360(Lp + dL);
    const appLon = norm360(trueLon + dPsi);
    const lat = dB;
    const distKm = 385000.56 + dR;

    const ra = norm360(atan2D(sinD(appLon) * cosD(eps) - tanD(lat) * sinD(eps), cosD(appLon)));
    const dec = asinD(sinD(lat) * cosD(eps) + cosD(lat) * sinD(eps) * sinD(appLon));
    const hp = asinD(6378.14 / distKm);
    const sd = 0.2725 * hp;

    return { lon: appLon, trueLon, lat, ra, dec, hp, sd, eps };
  }

  function gastDeg(jdUT, jde) {
    const T = (jdUT - 2451545.0) / 36525.0;
    const gmst = norm360(280.46061837 + 360.98564736629 * (jdUT - 2451545.0) + 0.000387933 * T * T);
    const omega = norm360(125.04452 - 1934.136261 * T);
    const dPsi = (-17.20 * sinD(omega)) / 3600.0;
    return norm360(gmst + dPsi * cosD(23.43929));
  }

  // Pencari Ijtimak Kontemporer (Meeus Ch. 49 initial estimate + iterasi)
  function findConjunction(jdGuess) {
    let jd = jdGuess;
    for (let i = 0; i < 12; i++) {
      const jde = jd + deltaTKontemporer(jd) / 86400.0;
      const sun = sunPosition(jde);
      const moon = moonPosition(jde);
      let diff = moon.trueLon - sun.trueLon;
      while (diff > 180) diff -= 360;
      while (diff < -180) diff += 360;
      if (Math.abs(diff) < 1e-6) break;
      jd -= diff / 12.19075;
    }
    return jd;
  }

  // Ghurub Standar Kemenag: h = -(34' + sd + dip) dengan dip = 1.76' * sqrt(elev)
  function findSunset(jdMidnightUT, lat, lon, elev = 0) {
    let jd = jdMidnightUT + (18.0 - lon / 15.0) / 24.0;
    const dipDeg = (1.76 / 60.0) * Math.sqrt(Math.max(0, elev));
    for (let i = 0; i < 10; i++) {
      const jde = jd + deltaTKontemporer(jd) / 86400.0;
      const sun = sunPosition(jde);
      const gast = gastDeg(jd, jde);
      const H = norm360(gast + lon - sun.ra);
      const alt = asinD(sinD(lat) * sinD(sun.dec) + cosD(lat) * cosD(sun.dec) * cosD(H));
      const target = -(34.0 / 60.0 + sun.sd + dipDeg);
      const err = alt - target;
      if (Math.abs(err) < 1e-5) break;
      jd += (err / (15.0 * Math.max(0.15, cosD(lat) * cosD(sun.dec)))) / 24.0;
    }
    return jd;
  }

  function computeForLocation({ jdMidnightUT, jdIjtimak, lat, lon, elev = 0 }) {
    const jdGhurub = findSunset(jdMidnightUT, lat, lon, elev);
    const jde = jdGhurub + deltaTKontemporer(jdGhurub) / 86400.0;

    const sun = sunPosition(jde);
    const moon = moonPosition(jde);
    const gast = gastDeg(jdGhurub, jde);

    const HSun = norm360(gast + lon - sun.ra);
    const altSunGeo = asinD(sinD(lat) * sinD(sun.dec) + cosD(lat) * cosD(sun.dec) * cosD(HSun));
    const azSun = norm360(atan2D(sinD(HSun), cosD(HSun) * sinD(lat) - tanD(sun.dec) * cosD(lat)) + 180);

    const HMoon = norm360(gast + lon - moon.ra);
    const altMoonGeo = asinD(sinD(lat) * sinD(moon.dec) + cosD(lat) * cosD(moon.dec) * cosD(HMoon));
    const azMoon = norm360(atan2D(sinD(HMoon), cosD(HMoon) * sinD(lat) - tanD(moon.dec) * cosD(lat)) + 180);

    // Koreksi Paralaks, Refraksi & Dip Standar Hisab Kontemporer Indonesia
    const parallax = moon.hp * cosD(altMoonGeo);
    const altMoonTopo = altMoonGeo - parallax;
    const dipDeg = (1.76 / 60.0) * Math.sqrt(Math.max(0, elev));
    const refr = altMoonTopo > -1.5 ? (0.0167 / tanD(Math.max(altMoonTopo, -0.5) + 7.31 / (Math.max(altMoonTopo, -0.5) + 4.4))) : 0;
    const altMoonMari = altMoonTopo + refr + dipDeg - moon.sd;

    const cosElGeo = sinD(sun.dec) * sinD(moon.dec) + cosD(sun.dec) * cosD(moon.dec) * cosD(moon.ra - sun.ra);
    const elGeo = Math.acos(Math.max(-1, Math.min(1, cosElGeo))) * RAD2DEG;

    const umurJam = (jdGhurub - jdIjtimak) * 24.0;
    const mabimsImkan = (altMoonTopo >= 3.0 && elGeo >= 6.4);

    return {
      algorithmId: 'hisab-kontemporer',
      algorithmName: 'Hisab Kontemporer (Meeus / Kemenag RI)',
      jdIjtimak,
      jdGhurub,
      deltaT: deltaTKontemporer(jdGhurub),
      sun: {
        lon: sun.lon,
        ra: sun.ra,
        dec: sun.dec,
        altTrue: altSunGeo,
        az: azSun,
        sd: sun.sd
      },
      moon: {
        lon: moon.lon,
        lat: moon.lat,
        ra: moon.ra,
        dec: moon.dec,
        altGeo: altMoonGeo,
        altTopo: altMoonTopo,
        altApparent: altMoonTopo + refr,
        altLowerLimb: altMoonMari,
        az: azMoon,
        hp: moon.hp,
        sd: moon.sd
      },
      elGeo,
      elTopo: elGeo,
      umurJam,
      mabimsImkan
    };
  }

  const HisabKontemporer = {
    id: 'hisab-kontemporer',
    name: 'Hisab Kontemporer (Meeus / Kemenag RI)',
    shortName: 'Hisab Kontemporer',
    description: 'Hisab Kontemporer standar Kemenag RI dengan koreksi paralaks horizontal, refraksi atmosfer, kerendahan ufuk (dip), dan semi-diameter.',
    deltaT: deltaTKontemporer,
    findConjunction,
    findSunset,
    computeForLocation
  };

  global.HisabKontemporer = HisabKontemporer;
  if (global.KawakibRegistry && typeof global.KawakibRegistry.register === 'function') {
    global.KawakibRegistry.register(HisabKontemporer);
  }
})(typeof window !== 'undefined' ? window : globalThis);
