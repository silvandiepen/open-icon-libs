import { SITE_NAME, SITE_URL } from "@/config/site";

export interface PageMeta {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
}

const setMetaTag = (key: "name" | "property", value: string, content: string): void => {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${key}="${value}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(key, value);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
};

/** Sets the title, description, canonical link and Open Graph tags for one page. */
export const usePageMeta = ({ title, description, path, noindex }: PageMeta): void => {
  const url = `${SITE_URL}${path}`;
  const full = path === "/" ? title : `${title} | ${SITE_NAME}`;

  document.title = full;
  setMetaTag("name", "description", description);
  setMetaTag("property", "og:title", full);
  setMetaTag("property", "og:description", description);
  setMetaTag("property", "og:url", url);
  setMetaTag("property", "og:type", "website");
  setMetaTag("property", "og:site_name", SITE_NAME);

  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }
  canonical.setAttribute("href", url);

  if (noindex) setMetaTag("name", "robots", "noindex, nofollow");
  else document.head.querySelector('meta[name="robots"]')?.remove();
};
