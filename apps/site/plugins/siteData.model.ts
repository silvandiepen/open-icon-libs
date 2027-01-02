export interface SiteIcon {
  name: string;
  /** Name of the component and data export, such as `IconBell`. */
  exportName: string;
  label: string;
  description: string;
  category: string;
  family: string;
  tags: string[];
  aliases: string[];
  /** File in `icons-src` the icon was drawn from. */
  source: string;
  /** Its names in 1.x. Empty for an icon that is new in 2.0. */
  formerly: string[];
}

export interface SiteCategory {
  id: string;
  label: string;
  description: string;
}

export interface SiteData {
  icons: SiteIcon[];
  categories: SiteCategory[];
}

/** What became of one 1.x icon. */
export interface LegacyDrawing {
  /** Its name in 1.x, such as `ui/folder-add`. */
  name: string;
  /** `same` drawing, a `similar` one that replaces it, or `gone`. */
  status: "same" | "similar" | "combined" | "gone";
  /** The base of a combined replacement, which has no drawing or page of its own. */
  base?: string;
  /** The icon to use in 2.0. */
  replacement?: string;
  note?: string;
  /** The drawing, as the 1.x transform renders it. */
  svg: string;
}

export interface SiteDoc {
  title: string;
  html: string;
}
