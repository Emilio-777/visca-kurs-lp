/*
 * Konfiguration der Kursseite (nur oeffentliche Werte, hier steht nie ein Schluessel).
 *
 * courseFormEndpoint: Funktion fuer die Eintragung (api/kurs-lead.js, Brevo-Kursliste).
 *
 * thanksPage: Seite nach erfolgreicher Eintragung.
 * growthAnalysisUrl: Ziel ALLER Growth-Analyse-Buttons auf der Danke-Seite: die Brand-Check-Seite aus dem Projekt "Visca LP".
 *   Muss unter DERSELBEN Domain liegen, sonst kommen Name und E-Mail dort nicht an und die Buchung wird keinem Kontakt zugeordnet.
 *   Beim Umzug auf die eigene Domain nur diesen Pfad anpassen.
 *
 * >>> EINSTIEGSVIDEO HIER AUSTAUSCHEN <<<
 * courseIntroVideo.src: MP4-Datei (H.264, "faststart"), liegt unter assets/videokurs/. Beim Austausch neuen Dateinamen verwenden.
 * courseIntroVideo.vimeo: alternativ eine Vimeo-ID (nur die Zahl), wird nur genutzt, wenn src leer ist.
 */
window.VISCA_CONFIG = {
  courseFormEndpoint: "/api/kurs-lead",
  thanksPage: "danke.html",
  growthAnalysisUrl: "/visca-lp/brand-check.html",
  courseIntroVideo: {
    src: "assets/videokurs/einstiegsvideo.mp4",
    vimeo: "",
    poster: ""
  }
};
