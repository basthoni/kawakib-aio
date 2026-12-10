// ==============================================================================
// KAWAKIB UI & VISUALISASI INTERAKTIF (VERCEL STATIC WEB APP)
// ==============================================================================

(function () {
  const U = window.AstroUtils;
  let stateRecords = [];
  let stateDetails = [];
  let stateAllRecords = [];
  let stateAllDetails = [];
  let stateMapGrid = [];
  let stateMapMarkaz = [];

  function getOptions() {
    return {
      force_0_mdpl: document.getElementById("optForce0").checked,
      use_refraction: document.getElementById("optRefraction").checked,
      use_dip: document.getElementById("optDip").checked,
      use_sd_sunset: document.getElementById("optSdSunset").checked,
      moon_limb: document.getElementById("optLimb").value,
      pressure_mbar: parseFloat(document.getElementById("optPressure").value) || 1010.0,
      temp_c: parseFloat(document.getElementById("optTemp").value) || 28.0
    };
  }

  function initSelectors() {
    const selAlgo = document.getElementById("selAlgorithm");
    window.KawakibRegistry.getAll().forEach((algo) => {
      const opt = document.createElement("option");
      opt.value = algo.id;
      opt.textContent = algo.name;
      selAlgo.appendChild(opt);
    });

    const selYear = document.getElementById("selYear");
    for (let y = 2025; y <= 2040; y++) {
      const opt = document.createElement("option");
      opt.value = y;
      opt.textContent = `${y} M`;
      if (y === 2027) opt.selected = true;
      selYear.appendChild(opt);
    }
  }

  function recomputeAndRenderAll() {
    const algoId = document.getElementById("selAlgorithm").value;
    const algo = window.KawakibRegistry.get(algoId);
    const yearSel = parseInt(document.getElementById("selYear").value, 10);
    const opts = getOptions();
    const minY = Math.max(2025, yearSel - 1);
    const maxY = Math.min(2040, yearSel + 1);

    const { allRecords, allDetails } = algo.computeRange(minY, maxY, opts);
    stateAllRecords = allRecords;
    stateAllDetails = allDetails;
    stateRecords = allRecords.filter((r) => r.Tahun_Masehi === yearSel);
    stateDetails = allDetails.filter((d) => d.Tahun_Masehi === yearSel);

    renderCalendarTab(algo, yearSel);
    populateMonthSelectors(allRecords);
    renderMarkazTab();
    renderVisibilityMapTab();
    renderEclipseTab(yearSel);
  }

  function renderCalendarTab(algo, yearSel) {
    document.getElementById("calSummaryInfo").innerHTML =
      `Algoritma aktif: <strong>${algo.name}</strong> • Menampilkan <strong>${stateRecords.length} awal bulan Hijriah</strong> pada tahun <strong>${yearSel} M</strong> ` +
      `(Kriteria IR MABIMS: Tinggi ≥ 3° & Elongasi Geosentrik ≥ 6,4°).`;

    const tbody = document.querySelector("#tblCalendar tbody");
    tbody.innerHTML = "";

    for (const r of stateRecords) {
      const badgeCls = r.Is_Imkan ? "bg-green" : "bg-red";
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${r.Bulan_Kemenag}</strong></td>
        <td>${r.Ijtimak_Hari}</td>
        <td>${r.Ijtimak_Tanggal}</td>
        <td>${r.Ijtimak_Jam}</td>
        <td>${r.Tanggal_29}</td>
        <td>${r.h_Min_DMS}</td>
        <td>${r.h_Max_DMS}</td>
        <td>${r.Markaz_Max}</td>
        <td>${r.El_Geo_Max}</td>
        <td>${r.Umur_Max_Jam}</td>
        <td><span class="badge ${badgeCls}">${r.Status_MABIMS}</span></td>
        <td>${r.Awal_Bulan_Hari}</td>
        <td><strong>${r.Awal_Bulan_Tanggal}</strong></td>
        <td>${r.Awal_WH_Tanggal}</td>
      `;
      tbody.appendChild(tr);
    }
  }

  function populateMonthSelectors(allRecords) {
    const listSource = stateRecords.length > 0 ? stateRecords : allRecords.slice(0, 12);
    const selMkz = document.getElementById("selMonthMarkaz");
    const selMap = document.getElementById("selMonthMap");
    const prevMkz = selMkz.value;
    const prevMap = selMap.value;

    selMkz.innerHTML = "";
    selMap.innerHTML = "";

    for (const r of listSource) {
      const o1 = document.createElement("option");
      o1.value = r.Bulan_Kemenag;
      o1.textContent = r.Bulan_Kemenag;
      selMkz.appendChild(o1);

      const o2 = document.createElement("option");
      o2.value = r.Bulan_Kemenag;
      o2.textContent = `${r.Bulan_Kemenag} (Rukyat: ${r.Tanggal_29})`;
      selMap.appendChild(o2);
    }

    if ([...selMkz.options].some((o) => o.value === prevMkz)) selMkz.value = prevMkz;
    if ([...selMap.options].some((o) => o.value === prevMap)) selMap.value = prevMap;
  }

  function renderMarkazTab() {
    const bulanSel = document.getElementById("selMonthMarkaz").value;
    const rows = stateAllDetails.filter((d) => d.Bulan_Kemenag === bulanSel);
    const tbody = document.querySelector("#tblMarkaz tbody");
    tbody.innerHTML = "";

    for (const d of rows) {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${d.Kode}</td>
        <td><strong>${d.Markaz_Pesisir}</strong></td>
        <td>${d.Zona}</td>
        <td>${d.Ghurub_Lokal}</td>
        <td>${d.h_MoonCalc_DMS}</td>
        <td>${d.El_Geo_DMS}</td>
        <td>${d.El_Topo_DMS}</td>
        <td>${d.Az_Bulan_Deg}°</td>
        <td>${d.Az_Matahari_Deg}°</td>
        <td>${d.Umur_Hilal_Jam}</td>
        <td>${d.Lag_Menit}</td>
        <td>${d.Yallop_q}</td>
        <td>${d.Yallop_Zona}</td>
        <td>${d.Odeh_V}</td>
        <td>${d.Odeh_Zona}</td>
      `;
      tbody.appendChild(tr);
    }
  }

  function classifyPointForMap(res, criterion) {
    const hTop = res.h_MoonCalc_Deg;
    const elG = res.El_Geo_Deg;
    const elT = res.El_Topo_Deg;
    const qVal = res.Yallop_q;
    const vVal = res.Odeh_V;
    const umur = res.Umur_Hilal_Jam;

    if (criterion === "MABIMS") {
      if (umur <= 0 || hTop <= 0) return { tier: 0, label: "Bulan di bawah ufuk / belum ijtimak" };
      if (hTop >= 3.0 && elG >= 6.4) return { tier: 2, label: "Memenuhi IR MABIMS (Alt ≥ 3° & Elo ≥ 6.4°)" };
      return { tier: 1, label: "Wujud belum imkan (0° < h < 3° atau Elo < 6.4°)" };
    }
    if (criterion === "WUJUD") {
      if (umur > 0 && hTop > 0) return { tier: 2, label: "Memenuhi Wujudul Hilal (Sudah ijtimak & h > 0°)" };
      return { tier: 0, label: "Bulan di bawah ufuk / belum ijtimak" };
    }
    if (criterion === "YALLOP") {
      if (qVal > 0.216) return { tier: 3, label: "Zona A: Mudah terlihat mata telanjang (q > 0.216)" };
      if (qVal > -0.014) return { tier: 2, label: "Zona B: Terlihat jika langit cerah (q > -0.014)" };
      if (qVal > -0.232) return { tier: 1, label: "Zona C/D: Memerlukan alat optik (q > -0.232)" };
      return { tier: 0, label: "Zona E/F: Tidak terlihat (q ≤ -0.232)" };
    }
    if (criterion === "ODEH") {
      if (vVal >= 5.65) return { tier: 3, label: "Zona A: Mata telanjang (V ≥ 5.65)" };
      if (vVal >= 2.00) return { tier: 2, label: "Zona B: Optik / mata tajam (V ≥ 2.00)" };
      if (vVal >= -0.96) return { tier: 1, label: "Zona C: Alat optik saja (V ≥ -0.96)" };
      return { tier: 0, label: "Zona D: Tidak terlihat (V < -0.96)" };
    }
    if (umur <= 0 || hTop <= 0) return { tier: 0, label: "Bulan di bawah ufuk / belum ijtimak" };
    if (hTop >= 5.0 && elT >= 8.0) return { tier: 2, label: "Memenuhi Turki 2016 (h ≥ 5° & El.Topo ≥ 8°)" };
    return { tier: 1, label: "Wujud belum memenuhi Turki 2016" };
  }

  function buildVisibilityBands(algo, obsDateUtc, jdeConj, criterion, region, opts) {
    const isGlobal = region === "GLOBAL";
    const latMin = isGlobal ? -60 : -12;
    const latMax = isGlobal ? 60 : 8;
    const latStep = isGlobal ? 2 : 1;
    const lonMin = isGlobal ? -180 : 94;
    const lonMax = isGlobal ? 180 : 142;
    const lonStep = isGlobal ? 2 : 1;

    const tierSpans = { 0: [], 1: [], 2: [], 3: [] };
    const hoverGrid = [];

    for (let lat = latMin; lat <= latMax; lat += latStep) {
      let curTier = null;
      let spanStart = null;
      for (let lon = lonMin; lon <= lonMax; lon += lonStep) {
        const tzH = Math.round(lon / 15.0);
        const pt = { kode: "B", nama: "B", lat, lon, elev: 0.0, tz: tzH };
        const res = algo.computePoint(pt, obsDateUtc, jdeConj, opts);
        const cls = classifyPointForMap(res, criterion);

        if (curTier === null) {
          curTier = cls.tier;
          spanStart = lon;
        } else if (cls.tier !== curTier) {
          tierSpans[curTier].push([lat, spanStart, lon]);
          curTier = cls.tier;
          spanStart = lon;
        }

        if ((lat - latMin) % (latStep * 2) === 0 && (lon - lonMin) % (lonStep * 2) === 0) {
          hoverGrid.push({
            Lintang: lat,
            Bujur: lon,
            h_MoonCalc_DMS: res.h_MoonCalc_DMS,
            El_Geo_Deg: res.El_Geo_Deg,
            El_Topo_Deg: res.El_Topo_Deg,
            Umur_Hilal_Jam: res.Umur_Hilal_Jam,
            Yallop_q: res.Yallop_q,
            Odeh_V: res.Odeh_V,
            Status_Kriteria: cls.label
          });
        }
      }
      if (curTier !== null && spanStart !== null) {
        tierSpans[curTier].push([lat, spanStart, lonMax]);
      }
    }

    const halfLat = latStep / 2.0;
    const polygons = { 0: [], 1: [], 2: [], 3: [] };

    for (const tId of [0, 1, 2, 3]) {
      const spans = tierSpans[tId];
      if (!spans.length) continue;
      const used = new Array(spans.length).fill(false);

      for (let i = 0; i < spans.length; i++) {
        if (used[i]) continue;
        const chain = [spans[i]];
        used[i] = true;
        let curLat = spans[i][0];

        for (let j = i + 1; j < spans.length; j++) {
          if (used[j]) continue;
          const [latJ, sJ, eJ] = spans[j];
          const prev = chain[chain.length - 1];
          if (Math.abs((latJ - curLat) - latStep) < 1e-6 && Math.max(sJ, prev[1]) <= Math.min(eJ, prev[2])) {
            chain.push(spans[j]);
            used[j] = true;
            curLat = latJ;
          }
        }

        const latsPoly = [];
        const lonsPoly = [];
        for (let c = 0; c < chain.length; c++) {
          const [lt, sLon] = chain[c];
          if (c === 0) {
            latsPoly.push(Math.max(-85.0, lt - halfLat));
            lonsPoly.push(sLon);
          }
          latsPoly.push(lt);
          lonsPoly.push(sLon);
          if (c === chain.length - 1) {
            latsPoly.push(Math.min(85.0, lt + halfLat));
            lonsPoly.push(sLon);
          }
        }
        for (let c = chain.length - 1; c >= 0; c--) {
          const [lt, , eLon] = chain[c];
          if (c === chain.length - 1) {
            latsPoly.push(Math.min(85.0, lt + halfLat));
            lonsPoly.push(eLon);
          }
          latsPoly.push(lt);
          lonsPoly.push(eLon);
          if (c === 0) {
            latsPoly.push(Math.max(-85.0, lt - halfLat));
            lonsPoly.push(eLon);
          }
        }
        latsPoly.push(latsPoly[0]);
        lonsPoly.push(lonsPoly[0]);
        polygons[tId].push({ lats: latsPoly, lons: lonsPoly });
      }
    }

    return { polygons, hoverGrid };
  }

  function renderVisibilityMapTab() {
    const algo = window.KawakibRegistry.get(document.getElementById("selAlgorithm").value);
    const bulanSel = document.getElementById("selMonthMap").value;
    const criterion = document.getElementById("selCriterionMap").value;
    const region = document.getElementById("selRegionMap").value;
    const opts = getOptions();

    const rec = stateAllRecords.find((r) => r.Bulan_Kemenag === bulanSel) || stateAllRecords[0];
    if (!rec) return;

    const { polygons, hoverGrid } = buildVisibilityBands(algo, rec.Obs_Date_UTC, rec.JDE_Conj, criterion, region, opts);
    stateMapGrid = hoverGrid;

    const mkzRows = stateAllDetails.filter((d) => d.Bulan_Kemenag === rec.Bulan_Kemenag).map((m) => {
      let evalTxt = "Di Bawah Ufuk / Belum Ijtimak";
      if (criterion === "MABIMS") {
        evalTxt = (m.Umur_Hilal_Jam > 0 && m.h_MoonCalc_Deg >= 3.0 && m.El_Geo_Deg >= 6.4)
          ? "Memenuhi IR MABIMS"
          : (m.Umur_Hilal_Jam > 0 && m.h_MoonCalc_Deg > 0 ? "Wujud Belum Imkan" : evalTxt);
      } else if (criterion === "WUJUD") {
        evalTxt = (m.Umur_Hilal_Jam > 0 && m.h_MoonCalc_Deg > 0) ? "Wujudul Hilal (h > 0°)" : evalTxt;
      } else if (criterion === "YALLOP") {
        evalTxt = `${m.Yallop_Zona} (q=${m.Yallop_q})`;
      } else if (criterion === "ODEH") {
        evalTxt = `${m.Odeh_Zona} (V=${m.Odeh_V})`;
      } else {
        evalTxt = (m.Umur_Hilal_Jam > 0 && m.h_MoonCalc_Deg >= 5.0 && m.El_Topo_Deg >= 8.0)
          ? "Memenuhi Turki 2016"
          : (m.Umur_Hilal_Jam > 0 && m.h_MoonCalc_Deg > 0 ? "Wujud Belum Turki" : evalTxt);
      }
      return { ...m, Evaluasi_Kriteria: evalTxt };
    });
    stateMapMarkaz = mkzRows;

    let tierMeta = {};
    if (criterion === "MABIMS") {
      tierMeta = {
        0: ["Bulan di bawah ufuk / belum ijtimak", "rgba(185, 28, 28, 0.58)", "#991B1B"],
        1: ["Wujud hilal (0° < h < 3° atau Elo < 6,4°)", "rgba(245, 158, 11, 0.55)", "#B45309"],
        2: ["Memenuhi IR MABIMS (Alt Mar'i ≥ 3° & Elo ≥ 6,4°)", "rgba(34, 197, 94, 0.62)", "#15803D"]
      };
    } else if (criterion === "WUJUD") {
      tierMeta = {
        0: ["Bulan di bawah ufuk / belum ijtimak", "rgba(185, 28, 28, 0.58)", "#991B1B"],
        2: ["Memenuhi Wujudul Hilal (Sudah ijtimak & h > 0°)", "rgba(34, 197, 94, 0.62)", "#15803D"]
      };
    } else if (criterion === "YALLOP") {
      tierMeta = {
        0: ["Zona E/F: Tidak terlihat (q ≤ -0,232)", "rgba(185, 28, 28, 0.58)", "#991B1B"],
        1: ["Zona C/D: Memerlukan alat optik (-0,232 < q ≤ -0,014)", "rgba(245, 158, 11, 0.55)", "#B45309"],
        2: ["Zona B: Terlihat jika langit cerah (-0,014 < q ≤ 0,216)", "rgba(74, 222, 128, 0.60)", "#16A34A"],
        3: ["Zona A: Mudah terlihat mata telanjang (q > 0,216)", "rgba(15, 118, 110, 0.68)", "#0F766E"]
      };
    } else if (criterion === "ODEH") {
      tierMeta = {
        0: ["Zona D: Tidak terlihat (V < -0,96)", "rgba(185, 28, 28, 0.58)", "#991B1B"],
        1: ["Zona C: Alat optik saja (-0,96 ≤ V < 2,00)", "rgba(245, 158, 11, 0.55)", "#B45309"],
        2: ["Zona B: Optik / mata tajam (2,00 ≤ V < 5,65)", "rgba(74, 222, 128, 0.60)", "#16A34A"],
        3: ["Zona A: Mata telanjang (V ≥ 5,65)", "rgba(15, 118, 110, 0.68)", "#0F766E"]
      };
    } else {
      tierMeta = {
        0: ["Bulan di bawah ufuk / belum ijtimak", "rgba(185, 28, 28, 0.58)", "#991B1B"],
        1: ["Wujud belum memenuhi Turki 2016", "rgba(245, 158, 11, 0.55)", "#B45309"],
        2: ["Memenuhi Turki 2016 (h ≥ 5° & El.Topo ≥ 8°)", "rgba(34, 197, 94, 0.62)", "#15803D"]
      };
    }

    const traces = [];
    for (const tKey of Object.keys(tierMeta).sort()) {
      const [lbl, fillRgba, lineHex] = tierMeta[tKey];
      const polyList = polygons[tKey] || [];
      polyList.forEach((poly) => {
        traces.push({
          type: "scattergeo",
          lat: poly.lats,
          lon: poly.lons,
          mode: "lines",
          fill: "toself",
          fillcolor: fillRgba,
          line: { color: lineHex, width: 1.4 },
          name: lbl,
          showlegend: false,
          hoverinfo: "name"
        });
      });
    }

    traces.push({
      type: "scattergeo",
      lat: hoverGrid.map((g) => g.Lintang),
      lon: hoverGrid.map((g) => g.Bujur),
      mode: "markers",
      marker: { size: 6, opacity: 0 },
      showlegend: false,
      customdata: hoverGrid.map((g) => [
        g.h_MoonCalc_DMS, g.El_Geo_Deg.toFixed(2), g.El_Topo_Deg.toFixed(2),
        g.Umur_Hilal_Jam.toFixed(2), g.Yallop_q.toFixed(3), g.Odeh_V.toFixed(3), g.Status_Kriteria
      ]),
      hovertemplate:
        "<b>Koordinat:</b> %{lat:.1f}°, %{lon:.1f}°<br>" +
        "<b>Tinggi Hilal:</b> %{customdata[0]}<br>" +
        "<b>Elongasi Geo / Topo:</b> %{customdata[1]}° / %{customdata[2]}°<br>" +
        "<b>Umur Hilal:</b> %{customdata[3]} jam<br>" +
        "<b>Yallop q / Odeh V:</b> %{customdata[4]} / %{customdata[5]}<br>" +
        "<b>Status:</b> %{customdata[6]}<extra></extra>"
    });

    traces.push({
      type: "scattergeo",
      lat: mkzRows.map((m) => m.Lintang),
      lon: mkzRows.map((m) => m.Bujur),
      mode: "markers",
      name: "24 Markaz Pesisir RI",
      marker: { size: 7, color: "#FFFFFF", symbol: "circle", line: { width: 1.5, color: "#0F172A" } },
      text: mkzRows.map((m) => `${m.Markaz_Pesisir} | h=${m.h_MoonCalc_DMS} | ${m.Evaluasi_Kriteria}`),
      hoverinfo: "text",
      showlegend: false
    });

    const geoLayout = region === "ID"
      ? {
          center: { lat: -2.5, lon: 118.0 },
          projection: { scale: 4.2 },
          showland: true, landcolor: "#334155",
          showocean: true, oceancolor: "#0F2942",
          showcountries: true, countrycolor: "#64748B",
          showcoastlines: true, coastlinecolor: "#94A3B8",
          bgcolor: "#0F2942"
        }
      : {
          projection: { type: "equirectangular" },
          lataxis: { range: [-62, 68] },
          lonaxis: { range: [-180, 180] },
          showland: true, landcolor: "#334155",
          showocean: true, oceancolor: "#0F2942",
          showcountries: true, countrycolor: "#64748B",
          showcoastlines: true, coastlinecolor: "#94A3B8",
          bgcolor: "#0F2942"
        };

    Plotly.newPlot("visMapPlot", traces, {
      geo: geoLayout,
      margin: { l: 0, r: 0, t: 0, b: 0 },
      paper_bgcolor: "#0F2942",
      showlegend: false
    }, { responsive: true });

    const critSelect = document.getElementById("selCriterionMap");
    const critLabel = critSelect.options[critSelect.selectedIndex].text;
    document.getElementById("mapBanner").innerHTML = `
      <div class="title">PETA VISIBILITAS HILAL ${critLabel.toUpperCase()} • ${rec.Bulan_Kemenag.toUpperCase()}</div>
      <div class="sub">Rukyat: ${rec.Tanggal_29} • Ijtimak: ${rec.Ijtimak_Hari}, ${rec.Ijtimak_Tanggal} pukul ${rec.Ijtimak_Jam}</div>
    `;

    let legendHtml = `<h4>🎨 Legenda Peta</h4>`;
    for (const tKey of Object.keys(tierMeta).sort((a, b) => b - a)) {
      const [lbl, , lineHex] = tierMeta[tKey];
      legendHtml += `
        <div class="legend-item">
          <span class="legend-swatch" style="background:${lineHex};"></span>
          <span>${lbl}</span>
        </div>`;
    }
    document.getElementById("mapLegendCard").innerHTML = legendHtml;

    document.getElementById("mapNationalSummary").innerHTML =
      `<strong>Kesimpulan MABIMS Nasional:</strong> ${rec.Status_MABIMS} ` +
      `(1 ${rec.Bulan_Kemenag} = <strong>${rec.Awal_Bulan_Hari}, ${rec.Awal_Bulan_Tanggal}</strong>).`;

    const tbody = document.querySelector("#tblMapMarkaz tbody");
    tbody.innerHTML = "";
    for (const m of mkzRows) {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${m.Kode}</td>
        <td><strong>${m.Markaz_Pesisir}</strong></td>
        <td>${m.Zona}</td>
        <td>${m.Ghurub_Lokal}</td>
        <td>${m.h_MoonCalc_DMS}</td>
        <td>${m.El_Geo_DMS}</td>
        <td>${m.El_Topo_DMS}</td>
        <td>${m.Umur_Hilal_Jam}</td>
        <td>${m.Yallop_q}</td>
        <td>${m.Odeh_V}</td>
        <td><strong>${m.Evaluasi_Kriteria}</strong></td>
      `;
      tbody.appendChild(tr);
    }
  }

  function renderEclipseTab(yearSel) {
    const eclipses = U.generateEclipsesForYear(yearSel);
    document.getElementById("eclipseSummaryInfo").innerHTML =
      `Ditemukan <strong>${eclipses.length} peristiwa gerhana</strong> (Matahari & Bulan) pada tahun <strong>${yearSel} M</strong>.`;

    const tbody = document.querySelector("#tblEclipse tbody");
    tbody.innerHTML = "";
    for (const e of eclipses) {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${e.Tahun}</td>
        <td>${e.Kategori}</td>
        <td><strong>${e.Jenis_Gerhana}</strong></td>
        <td>${e.Hari}</td>
        <td>${e.Tanggal}</td>
        <td>${e.Puncak_WIB}</td>
        <td>${e.Gamma}</td>
        <td>${e.Magnitudo}</td>
      `;
      tbody.appendChild(tr);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initSelectors();

    document.getElementById("toggleSettingsBtn").addEventListener("click", () => {
      document.getElementById("settingsPanel").classList.toggle("open");
    });

    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".tab-pane").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(btn.dataset.tab).classList.add("active");
        if (btn.dataset.tab === "tabVisMap") {
          Plotly.Plots.resize("visMapPlot");
        }
      });
    });

    ["selAlgorithm", "selYear", "optForce0", "optRefraction", "optDip", "optSdSunset", "optLimb", "optPressure", "optTemp"].forEach((id) => {
      document.getElementById(id).addEventListener("change", recomputeAndRenderAll);
    });

    document.getElementById("selMonthMarkaz").addEventListener("change", renderMarkazTab);
    ["selMonthMap", "selCriterionMap", "selRegionMap"].forEach((id) => {
      document.getElementById(id).addEventListener("change", renderVisibilityMapTab);
    });

    document.getElementById("btnExportCal").addEventListener("click", () => {
      const yearSel = parseInt(document.getElementById("selYear").value, 10);
      window.KemenagBlankoExporter.exportAllAlgorithmsWorkbook(yearSel, getOptions());
    });

    document.getElementById("btnExportMap").addEventListener("click", () => {
      const bulanSel = document.getElementById("selMonthMap").value;
      window.KemenagBlankoExporter.exportVisibilityMapWorkbook(bulanSel, stateMapMarkaz, stateMapGrid);
    });

    recomputeAndRenderAll();
  });
})();
