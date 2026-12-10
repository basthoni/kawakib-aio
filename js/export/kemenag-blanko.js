// ==============================================================================
// GENERATOR BLANKO EXCEL KEMENAG RI (MULTI-ALGORITMA & RINCIAN 24 MARKAZ)
// ==============================================================================

window.KemenagBlankoExporter = (function () {
  const U = window.AstroUtils;

  function exportAllAlgorithmsWorkbook(yearSel, opts) {
    const wb = XLSX.utils.book_new();
    const minY = Math.max(2025, yearSel - 1);
    const maxY = Math.min(2040, yearSel + 1);
    const allAlgos = window.KawakibRegistry.getAll();

    const komparasiRows = [];

    allAlgos.forEach((algo) => {
      const { allRecords, allDetails } = algo.computeRange(minY, maxY, opts);
      const recsYear = allRecords.filter((r) => r.Tahun_Masehi === yearSel);
      const detsYear = allDetails.filter((d) => d.Tahun_Masehi === yearSel);

      recsYear.forEach((r) => {
        const { Obs_Date_UTC, JDE_Conj, Is_Imkan, ...cleanRow } = r;
        komparasiRows.push(cleanRow);
      });

      const sheetNameDetail = `${algo.shortName.replace(/[:\\/?*\[\]]/g, "")}_24Mkz`.slice(0, 31);
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(detsYear), sheetNameDetail);
    });

    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(komparasiRows), `Rekap_Kalender_${yearSel}`);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(U.MARKAZ_24), "Daftar_24_Markaz");

    const eclipses = U.generateEclipsesForYear(yearSel);
    if (eclipses.length > 0) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(eclipses), `Gerhana_${yearSel}`);
    }

    XLSX.writeFile(wb, `Blanko_Hisab_Kemenag_${yearSel}_Lengkap.xlsx`);
  }

  function exportVisibilityMapWorkbook(bulanLabel, mkzRows, gridRows) {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mkzRows), "Evaluasi_24_Markaz");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(gridRows), "Grid_Visibilitas_Peta");
    const safeName = bulanLabel.replace(/\s+/g, "_");
    XLSX.writeFile(wb, `Peta_Visibilitas_Hilal_${safeName}.xlsx`);
  }

  return {
    exportAllAlgorithmsWorkbook,
    exportVisibilityMapWorkbook
  };
})();
