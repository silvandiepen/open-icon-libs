import { createRouter, createWebHistory } from "vue-router";

import { routes } from "./routes";

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (to.hash) return { el: to.hash, top: 96 };
    // Typing in a search box only changes the query; the page stays where it is.
    if (to.path === from.path) return false;
    return { top: 0 };
  },
});
