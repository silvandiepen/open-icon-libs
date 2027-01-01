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
  /** The 1.x drawing of that file, as the 1.x transform renders it. */
  legacySvg: string;
}

export interface SiteCategory {
  id: string;
  label: string;
  description: string;
}

export interface FolderProgress {
  folder: string;
  total: number;
  moved: number;
}

export interface SiteProgress {
  /** SVG files in `icons-src`. */
  total: number;
  /** Of those files, how many a 2.0 icon is drawn from. */
  moved: number;
  folders: FolderProgress[];
}

export interface SiteData {
  icons: SiteIcon[];
  categories: SiteCategory[];
  progress: SiteProgress;
}

export interface LegacyDrawing {
  /** Path below `icons-src`. */
  source: string;
  name: string;
  folder: string;
  svg: string;
}

export interface SiteDoc {
  title: string;
  html: string;
}
