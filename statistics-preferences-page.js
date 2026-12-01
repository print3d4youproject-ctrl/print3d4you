(function () {
  "use strict";
  var prefs = window.P4MAnalyticsPreferences;
  var status = document.getElementById("status");
  function show() {
    status.textContent = prefs.isExcluded()
      ? "Le tue visite da questo browser sono escluse da Google Analytics."
      : "L’esclusione personale è disattivata. Le statistiche restano soggette alla tua scelta sui cookie.";
  }
  function save(excluded) {
    if (prefs.setExcluded(excluded)) show();
    else status.textContent = "Impossibile salvare la scelta: consenti l’archiviazione dei dati del sito in questo browser e riprova.";
  }
  document.getElementById("exclude").addEventListener("click", function () { save(true); });
  document.getElementById("include").addEventListener("click", function () { save(false); });
  if (location.hash === "#escludi") save(true);
  else show();
})();
