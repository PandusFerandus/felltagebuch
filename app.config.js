// Ergänzt app.json um Einstellungen, die nur in bestimmten Fällen gelten.
//
// baseUrl: Die Web-Vorschau liegt auf GitHub Pages im Unterordner
// /felltagebuch. Diese Einstellung darf nur beim Web-Build gelten
// (npm run build:web setzt WEB_BASE_URL). Bei den Handy-Builds würde sie
// einen Ordner "felltagebuch" neben der Programmdatei "Felltagebuch" anlegen,
// und das scheitert auf dem Mac (Groß-/Kleinschreibung zählt dort nicht).
module.exports = ({ config }) => {
  const baseUrl = process.env.WEB_BASE_URL;
  if (!baseUrl) return config;
  return {
    ...config,
    experiments: { ...config.experiments, baseUrl },
  };
};
