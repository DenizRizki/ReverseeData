import { createRouter, createWebHistory } from 'vue-router';
import ArcanistList from './views/ArcanistList.vue';
import ArcanistDetail from './views/ArcanistDetail.vue';
import StageList from './views/StageList.vue';
import MaterialList from './views/MaterialList.vue';
import AboutView from './views/AboutView.vue';
import ErrorView from './views/ErrorView.vue';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'arcanists', component: ArcanistList },
    { path: '/arcanist/:id', name: 'arcanist', component: ArcanistDetail, props: true },
    { path: '/materials', name: 'materials', component: MaterialList },
    { path: '/stages', name: 'stages', component: StageList },
    { path: '/about', name: 'about', component: AboutView },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: ErrorView },
  ],
  scrollBehavior() {
    return { top: 0 };
  },
});

export default router;
