/* Danke-Seite: Ziel der Growth-Analyse-Buttons kommt aus config.js (growthAnalysisUrl). */
(function () {
  'use strict';
  var url = (window.VISCA_CONFIG || {}).growthAnalysisUrl;
  document.querySelectorAll('.js-ga').forEach(function (cta) {
    if (url) cta.href = url;
    cta.addEventListener('click', function () {
      if (window.dataLayer) window.dataLayer.push({ event: 'growth_analyse_klick' });
    });
  });
})();
