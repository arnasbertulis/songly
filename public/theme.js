/* global document, localStorage */

// Runs before the first paint, so that a light page does not open dark. It is a
// file of its own because the content security policy forbids inline scripts.
try {
  if (JSON.parse(localStorage.getItem('songly.settings')).theme === 'light') {
    document.documentElement.dataset.theme = 'light'
  }
} catch {
  // Without readable settings, the page keeps the dark theme set in index.html.
}
