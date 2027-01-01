export interface IconDisplaySettings {
  /** Line width on the 72-unit grid. */
  width: number;
  /** Shown size in pixels. */
  size: number;
  /** Colours are `#rrggbb`, or empty for the library default. */
  line: string;
  accent: string;
  fill: string;
  fillSecondary: string;
  fillOpacity: number;
  cap: "" | "butt" | "round" | "square";
  join: "" | "miter" | "round" | "bevel";
}
