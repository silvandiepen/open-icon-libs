import type { RouteRecordRaw } from "vue-router";

export const routes: RouteRecordRaw[] = [
  { path: "/", component: () => import("@/views/HomeView") },
  { path: "/icons", component: () => import("@/views/IconsView") },
  { path: "/icons/:name", component: () => import("@/views/IconView"), props: true },
  { path: "/progress", component: () => import("@/views/ProgressView") },
  { path: "/start", component: () => import("@/views/StartView") },
  { path: "/migrating", component: () => import("@/views/DocView"), props: { slug: "migrating" } },
  { path: "/docs", component: () => import("@/views/DocsView") },
  { path: "/docs/migrating", redirect: "/migrating" },
  { path: "/docs/:slug", component: () => import("@/views/DocView"), props: true },
  { path: "/support", component: () => import("@/views/SupportView") },
  { path: "/:pathMatch(.*)*", component: () => import("@/views/NotFoundView") },
];
