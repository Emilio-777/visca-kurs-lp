/*
 * Konfiguration der Kursseite (nur oeffentliche Werte, hier steht nie ein Schluessel).
 *
 * courseFormEndpoint: Funktion fuer die Eintragung (api/kurs-lead.js, Brevo-Kursliste).
 *
 * >>> FINALES EINSTIEGSVIDEO HIER EINTRAGEN <<<
 * courseIntroVideo.src: MP4-Datei (H.264, "faststart"), z. B. "assets/videokurs/einstiegsvideo.mp4". Aktuell: Platzhalter.
 * courseIntroVideo.vimeo: alternativ eine Vimeo-ID (nur die Zahl), wird nur genutzt, wenn src leer ist.
 */
window.VISCA_CONFIG = {
  courseFormEndpoint: "/api/kurs-lead",
  courseIntroVideo: {
    src: "assets/videokurs/einstiegsvideo-platzhalter.mp4",
    vimeo: "",
    poster: ""
  }
};
