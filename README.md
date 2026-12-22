# VISCA Kursseite

Eigenstaendige Landingpage fuer den kostenlosen Influencer-Performance-Kurs.

- Texte: `index.html`
- Aussehen: `kurs.css` (Kurs), `styles.css` (Grunddesign)
- Einstiegsvideo: `config.js`
- Pop-up und Formular: `kurs.js`
- Eintragung in Brevo: `api/kurs-lead.js`

Lokal starten: `node server.js`, dann http://localhost:5174/

Das Formular braucht ein Hosting mit Funktionen (z. B. Vercel) sowie BREVO_API_KEY und BREVO_COURSE_LIST_ID
als Umgebungsvariablen. Auf GitHub Pages wird nur die Seite angezeigt, das Absenden ist dort nicht moeglich.
