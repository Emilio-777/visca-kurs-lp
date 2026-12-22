/*
 * Konfiguration der Kursseite (nur oeffentliche Werte, hier steht nie ein Schluessel).
 *
 * courseFormEndpoint: Funktion fuer die Eintragung (api/kurs-lead.js, Brevo-Kursliste).
 *
 * >>> EINSTIEGSVIDEO HIER AUSTAUSCHEN <<<
 * courseIntroVideo.src: MP4-Datei (H.264, "faststart"), liegt unter assets/videokurs/. Beim Austausch neuen Dateinamen verwenden.
 * courseIntroVideo.vimeo: alternativ eine Vimeo-ID (nur die Zahl), wird nur genutzt, wenn src leer ist.
 */
window.VISCA_CONFIG = {
  courseFormEndpoint: "/api/kurs-lead",
  courseIntroVideo: {
    src: "assets/videokurs/einstiegsvideo.mp4",
    vimeo: "",
    poster: ""
  }
};
