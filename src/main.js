import './styles.css';
import { drawVenue } from './venue.js';
import { loadSampleData } from './store.js';
import { startApp } from './app.js';

drawVenue();
loadSampleData();
startApp();

// When a new version is deployed, the service worker takes over in the
// background; reload once so people see it without clearing their cache.
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!reloaded) { reloaded = true; location.reload(); }
  });
}
