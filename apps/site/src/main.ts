import "@fontsource-variable/outfit/index.css";
import "open-icon/motion.css";

import { toSvg } from "open-icon/render";
import { createApp } from "vue";

import App from "./App";
import { requireIcon } from "./library/library";
import { router } from "./router";
import "./styles/app.scss";

// The tab icon is one of the library's own, in the accent colour.
const favicon = toSvg(requireIcon("star").data, { size: 64, width: 7 }).replaceAll("currentColor", "#d11f26");
const link = document.createElement("link");
link.rel = "icon";
link.type = "image/svg+xml";
link.href = `data:image/svg+xml,${encodeURIComponent(favicon)}`;
document.head.append(link);

createApp(App).use(router).mount("#app");
