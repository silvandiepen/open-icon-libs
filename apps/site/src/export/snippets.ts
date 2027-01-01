// Code for one icon with the settings on screen. Only what differs from the defaults is written.
import type { IconDisplaySettings } from "@/composables/useIconSettings/useIconSettings.model";
import { DEFAULTS, styleVariables } from "@/composables/useIconSettings/useIconSettings";

export interface SnippetIcon {
  name: string;
  exportName: string;
  label: string;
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

export const snippet = (framework: Framework, icon: SnippetIcon, settings: IconDisplaySettings): string => {
  const { size } = settings;
  const width = settings.width === DEFAULTS.width ? undefined : settings.width;
  const variables = styleVariables(settings);
  const styled = Object.keys(variables).length > 0;
  const name = icon.exportName;

  if (framework === "vue") {
    return `<script setup lang="ts">
import { ${name} } from "vue-open-icon/icons";
</script>

<template>
  <${name} ${join([`:size="${size}"`, width !== undefined && `:width="${width}"`, styled && `style="${css(variables)}"`, `label="${icon.label}"`])} />
</template>`;
  }

  if (framework === "react") {
    const style = Object.entries(variables)
      .map(([key, value]) => `"${key}": "${value}"`)
      .join(", ");
    const attributes = join([`size={${size}}`, width !== undefined && `width={${width}}`, styled && `style={{ ${style} } as CSSProperties}`, `label="${icon.label}"`]);
    return `${styled ? 'import type { CSSProperties } from "react";\n' : ""}import { ${name} } from "react-open-icon/icons";

export const Example = () => (
  <${name} ${attributes} />
);`;
  }

  if (framework === "angular") {
    const attributes = join([`[icon]="icon"`, `[size]="${size}"`, width !== undefined && `[width]="${width}"`, styled && `style="${css(variables)}"`, `label="${icon.label}"`]);
    return `import { Component } from "@angular/core";
import { OpenIcon } from "ng-open-icon/component";
import { ${name} } from "open-icon/icons/${icon.name}";

@Component({
  selector: "app-example",
  standalone: true,
  imports: [OpenIcon],
  template: \`<open-icon ${attributes} />\`,
})
export class ExampleComponent {
  readonly icon = ${name};
}`;
  }

  const attributes = join([`name="${icon.name}"`, `size="${size}"`, width !== undefined && `width="${width}"`, styled && `style="${css(variables)}"`, `label="${icon.label}"`]);
  return `<script type="module">
  import { defineIconElement } from "wc-open-icon/element";
  import { ${name} } from "open-icon/icons/${icon.name}";

  defineIconElement({ icons: [${name}] });
</script>

<open-icon ${attributes}></open-icon>`;
};
