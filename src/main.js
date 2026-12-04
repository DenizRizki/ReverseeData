import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import './style.css';

createApp(App).use(router).mount('#app');

// Keep the splash up briefly so the animation is visible on fast loads.
const splash = document.getElementById('splash');
if (splash) {
  const delay = Math.max(0, 900 - performance.now());
  setTimeout(() => {
    splash.classList.add('is-hidden');
    setTimeout(() => splash.remove(), 500);
  }, delay);
}
