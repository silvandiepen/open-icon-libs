// Code for one icon with the settings on screen. Only what differs from the defaults is written.
import type { IconDisplaySettings } from "@/composables/useIconSettings/useIconSettings.model";
import { DEFAULTS, styleVariables } from "@/composables/useIconSettings/useIconSettings";

export interface SnippetIcon {
  name: string;
  exportName: string;
  label: string;
  /** For a ready-made combination: `combined/<name>`, where it is imported from. */
  from?: string;
}

/** A sign on the icon: what to import, and from where. */
export interface SnippetSign {
  name: string;
  exportName: string;
  from: string;
}

export const FRAMEWORKS = [
  { id: "vue", label: "Vue" },
  { id: "react", label: "React" },
  { id: "angular", label: "Angular" },
  { id: "wc", label: "Web component" },
  { id: "svg", label: "SVG" },
] as const;

export type Framework = Exclude<(typeof FRAMEWORKS)[number]["id"], "svg">;

const css = (variables: Record<string, string>): string =>
  Object.entries(variables)
    .map(([key, value]) => `${key}: ${value}`)
    .join("; ");

const join = (attributes: (string | false | undefined)[]): string => attributes.filter(Boolean).join(" ");

/** An icon can be its own sign, such as a heart on a heart: one import is enough then. */
const isSame = (icon: SnippetIcon, sign: SnippetSign): boolean => icon.exportName === sign.exportName;

/** `combineIcons` has an exclamation mark of its own, with the name of the icon: the sign is renamed then. */
const signName = (icon: SnippetIcon, sign: SnippetSign): string =>
  sign.from === "open-icon/combine" && isSame(icon, sign) ? `${sign.exportName}Sign` : sign.exportName;

/** Imports for a combined icon. The sign can come from the same module as `combineIcons`. */
const combineImports = (icon: SnippetIcon, sign: SnippetSign): string => {
  const own = sign.from === "open-icon/combine";
  const name = own && isSame(icon, sign) ? `${sign.exportName} as ${signName(icon, sign)}` : sign.exportName;
  return [
    `import { combineIcons${own ? `, ${name}` : ""} } from "open-icon/combine";`,
    `import { ${icon.exportName} } from "open-icon/icons/${icon.name}";`,
    ...(own || isSame(icon, sign) ? [] : [`import { ${sign.exportName} } from "${sign.from}";`]),
  ].join("\n");
};

const pascal = (name: string): string => name.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join("");

export const snippet = (framework: Framework, icon: SnippetIcon, settings: IconDisplaySettings, sign?: SnippetSign, motion?: string, at?: string): string => {
  const { size } = settings;
  const width = settings.width === DEFAULTS.width ? undefined : settings.width;
  const variables = styleVariables(settings);
  const styled = Object.keys(variables).length > 0;
  const name = sign ? `${pascal(icon.name)}${pascal(sign.name)}` : icon.exportName;
  const combine = sign && `combineIcons(${icon.exportName}, ${signName(icon, sign)}${at ? `, { at: "${at}" }` : ""})`;
  /** Where the component or the data of the icon on its own comes from. */
  const module = (library: string): string => (icon.from ? `${library}/${icon.from}` : `${library}/icons`);
  const data = `open-icon/${icon.from ?? `icons/${icon.name}`}`;

  const styles = motion ? 'import "open-icon/motion.css";\n' : "";
  const moves = motion && `motion="${motion}"`;

  if (framework === "vue") {
    return `<script setup lang="ts">
${styles}${sign ? `import { createIcon } from "vue-open-icon/create";\n${combineImports(icon, sign)}\n\nconst ${name} = createIcon(${combine});` : `import { ${name} } from "${module("vue-open-icon")}";`}
</script>

<template>
  <${name} ${join([`:size="${size}"`, width !== undefined && `:width="${width}"`, styled && `style="${css(variables)}"`, moves, moves && 'motion-on="hover"', `label="${icon.label}"`])} />
</template>`;
  }

  if (framework === "react") {
    const style = Object.entries(variables)
      .map(([key, value]) => `"${key}": "${value}"`)
      .join(", ");
    const attributes = join([`size={${size}}`, width !== undefined && `width={${width}}`, styled && `style={{ ${style} } as CSSProperties}`, moves, moves && 'motionOn="hover"', `label="${icon.label}"`]);
    return `${styled ? 'import type { CSSProperties } from "react";\n' : ""}${styles}${sign ? `import { createIcon } from "react-open-icon/create";\n${combineImports(icon, sign)}\n\nconst ${name} = createIcon(${combine});` : `import { ${name} } from "${module("react-open-icon")}";`}

export const Example = () => (
  <${name} ${attributes} />
);`;
  }

  if (framework === "angular") {
    const attributes = join([`[icon]="icon"`, `[size]="${size}"`, width !== undefined && `[width]="${width}"`, styled && `style="${css(variables)}"`, moves, moves && 'motionOn="hover"', `label="${icon.label}"`]);
    return `${motion ? "// Add open-icon/motion.css to the styles in angular.json.\n" : ""}import { Component } from "@angular/core";
import { OpenIcon } from "ng-open-icon/component";
${sign ? combineImports(icon, sign) : `import { ${name} } from "${data}";`}

@Component({
  selector: "app-example",
  standalone: true,
  imports: [OpenIcon],
  template: \`<open-icon ${attributes} />\`,
})
export class ExampleComponent {
  readonly icon = ${combine ?? name};
}`;
  }

  const attributes = join([`name="${icon.name}"`, sign && `sign="${sign.name}"`, at && `sign-at="${at}"`, `size="${size}"`, width !== undefined && `width="${width}"`, styled && `style="${css(variables)}"`, moves, moves && 'motion-on="hover"', `label="${icon.label}"`]);
  return `<script type="module">
  import { defineIconElement } from "wc-open-icon/element";${motion ? '\n  import { motionCss } from "open-icon/motion";' : ""}
  ${sign ? combineImports(icon, isSame(icon, sign) ? { ...sign, from: `open-icon/icons/${icon.name}` } : sign).replace(/\n/g, "\n  ") : `import { ${name} } from "${data}";`}

  defineIconElement({ icons: [${sign && !isSame(icon, sign) ? `${icon.exportName}, ${sign.exportName}` : icon.exportName}]${sign ? ", combine: combineIcons" : ""}${motion ? ", motion: motionCss" : ""} });
</script>

<open-icon ${attributes}></open-icon>`;
};
