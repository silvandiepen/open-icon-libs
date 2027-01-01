import { toSvg, type IconData, type IconSettings } from 'open-icon/render';

export interface IconElementOptions {
	/** Defaults to `open-icon`. */
	tag?: string;
	/** Icons that come with your bundle. */
	icons?: IconData[];
	/** Called for a name that is not in `icons`, such as `loadIcon` from `open-icon/lookup`. */
	load?: (name: string) => Promise<IconData>;
	/** `motionCss` from `open-icon/motion`, when icons may move. Page styles don't reach inside the element. */
	motion?: string;
}

/** Registers `<open-icon name="bell" size="24" width="6" label="Notifications">`. Does nothing on a server. */
export const defineIconElement = ({ tag = 'open-icon', icons = [], load, motion = '' }: IconElementOptions = {}): void => {
	if (!globalThis.customElements || globalThis.customElements.get(tag)) return;
	const known = new Map(icons.map((icon) => [icon.name, icon]));

	class IconElement extends HTMLElement {
		static observedAttributes = ['name', 'size', 'width', 'label', 'motion', 'motion-on'];
		readonly #root = this.attachShadow({ mode: 'open' });

		connectedCallback(): void {
			void this.#render();
		}

		attributeChangedCallback(): void {
			if (this.isConnected) void this.#render();
		}

		async #render(): Promise<void> {
			const name = this.getAttribute('name') ?? '';
			let icon = known.get(name);
			if (!icon && name) {
				try {
					if (!load) throw new Error(`The icon "${name}" is not in the icons given to defineIconElement.`);
					icon = await load(name);
					known.set(name, icon);
				} catch (error) {
					console.error(error);
				}
				// The name changed while this one was loading; the newer render draws it.
				if (name !== (this.getAttribute('name') ?? '')) return;
			}
			const setting = (key: string): string | undefined => this.getAttribute(key) ?? undefined;
			this.#root.innerHTML = icon
				? `<style>:host{display:inline-block;line-height:0}${motion}</style>${toSvg(icon, { size: setting('size'), width: setting('width'), label: setting('label'), motion: setting('motion') as IconSettings['motion'], motionOn: setting('motion-on') as IconSettings['motionOn'] })}`
				: '';
		}
	}
	globalThis.customElements.define(tag, IconElement);
};
