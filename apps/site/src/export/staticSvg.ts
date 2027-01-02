// A self-contained SVG for design tools and files: plain attributes instead of CSS variables.
// The values are read from the browser's computed style, so they follow however the library
// calculates them.
import { toSvg, type IconData } from "open-icon/render";

/** Stands in for "whatever colour the surrounding text has" while the styles are computed. */
const CURRENT = "rgb(1, 2, 3)";

const PROPERTIES = [
  "fill",
  "opacity",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-dasharray",
] as const;

const SVG_DEFAULTS: Record<string, string> = { opacity: "1", stroke: "none", "stroke-dasharray": "none" };

export interface StaticSvgOptions {
  size: number;
  /** Custom properties to apply, width included. */
  variables: Record<string, string>;
}

/** `rgb()` as hex, which every design tool reads; a fully transparent colour is no paint. */
export const toHex = (value: string): string => {
  const match = /^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(value);
  if (!match) return value;
  const [, red, green, blue, alpha] = match;
  if (alpha === "0") return "none";
  if (alpha !== undefined && alpha !== "1") return value;
  return `#${[red, green, blue].map((part) => Number(part).toString(16).padStart(2, "0")).join("")}`;
};

const plain = (property: string, value: string): string => {
  if (value === CURRENT) return "currentColor";
  if (property === "fill" || property === "stroke") return toHex(value);
  if (property === "stroke-dasharray") return value.replace(/px/g, "");
  if (property === "stroke-width") return String(Math.round(parseFloat(value) * 1000) / 1000);
  return value;
};

/** The corners of a computed `polygon()`, as SVG points. */
export const polygonPoints = (clipPath: string): string | undefined =>
  /^polygon\((.*?)\)( view-box)?$/.exec(clipPath)?.[1].replace(/px/g, "").split(", ").map((pair) => pair.replace(" ", ",")).join(" ");

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

/** Design tools ignore the CSS `clip-path` that cuts a base around its sign, so a file gets real `<clipPath>` elements. */
const addCuts = (svg: SVGSVGElement, cuts: Map<SVGElement, string>): void => {
  const ids = new Map<string, string>();
  for (const [shape, points] of cuts) {
    let id = ids.get(points);
    if (!id) {
      id = `cut-${ids.size + 1}`;
      ids.set(points, id);
      const clip = document.createElementNS(SVG_NAMESPACE, "clipPath");
      const polygon = document.createElementNS(SVG_NAMESPACE, "polygon");
      clip.id = id;
      polygon.setAttribute("points", points);
      clip.append(polygon);
      svg.prepend(clip);
    }
    shape.setAttribute("clip-path", `url(#${id})`);
  }
};

export const staticSvg = (icon: IconData, { size, variables }: StaticSvgOptions): string => {
  const host = document.createElement("div");
  host.className = "visually-hidden";
  host.setAttribute("aria-hidden", "true");
  // A shadow root keeps page styles and the page's own icon settings away from the export.
  const root = host.attachShadow({ mode: "open" });
  const frame = document.createElement("div");
  frame.setAttribute("style", `all: initial; color: ${CURRENT}`);
  frame.innerHTML = toSvg(icon, { size });
  root.append(frame);
  document.body.append(host);

  try {
    const svg = frame.firstElementChild as SVGSVGElement;
    for (const [key, value] of Object.entries(variables)) svg.style.setProperty(key, value);
    const shapes = [...svg.children] as SVGElement[];
    const styles = shapes.map((shape) => {
      const computed = getComputedStyle(shape);
      return PROPERTIES.map((property) => [property, plain(property, computed.getPropertyValue(property))] as const);
    });
    const cuts = new Map<SVGElement, string>();
    for (const shape of shapes) {
      const points = polygonPoints(getComputedStyle(shape).clipPath);
      if (points) cuts.set(shape, points);
    }
    shapes.forEach((shape, index) => {
      shape.removeAttribute("style");
      shape.removeAttribute("data-part");
      const paint = Object.fromEntries(styles[index]);
      const stroked = paint.stroke !== "none";
      // Left out: a fill area without a fill colour, and detail that is hidden at this line width.
      if (paint.opacity === "0" || (!stroked && paint.fill === "none")) {
        shape.remove();
        cuts.delete(shape);
        return;
      }
      for (const [property, value] of styles[index]) {
        if (!value || value === SVG_DEFAULTS[property]) continue;
        if (!stroked && property.startsWith("stroke")) continue;
        shape.setAttribute(property, value);
      }
    });
    addCuts(svg, cuts);
    svg.removeAttribute("style");
    svg.removeAttribute("aria-hidden");
    return new XMLSerializer().serializeToString(svg);
  } finally {
    host.remove();
  }
};
