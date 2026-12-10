// ==============================================================================
// REGISTRY ALGORITMA HISAB (PLUG-AND-PLAY UNTUK BERBAGAI KITAB & APLIKASI)
// ==============================================================================

window.KawakibRegistry = (function () {
  const algorithms = new Map();

  function register(algoModule) {
    if (!algoModule || !algoModule.id) {
      throw new Error("Modul algoritma harus memiliki properti 'id'.");
    }
    algorithms.set(algoModule.id, algoModule);
  }

  function get(id) {
    return algorithms.get(id) || Array.from(algorithms.values())[0];
  }

  function getAll() {
    return Array.from(algorithms.values());
  }

  return { register, get, getAll };
})();
