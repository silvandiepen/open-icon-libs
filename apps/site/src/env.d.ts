declare module "virtual:site-data" {
  const data: import("../plugins/siteData.model").SiteData;
  export default data;
}
declare module "virtual:site-legacy" {
  const drawings: import("../plugins/siteData.model").LegacyDrawing[];
  export default drawings;
}
declare module "virtual:site-docs" {
  const docs: Record<string, import("../plugins/siteData.model").SiteDoc>;
  export default docs;
}
