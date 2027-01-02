import type { CombineOptions, SignCorner } from 'open-icon/combine';
import { toSvg, type IconData, type IconSettings } from 'open-icon/render';
import { switchSvg } from 'open-icon/switch';

export interface IconElementOptions {
	/** Defaults to `open-icon`. */
	tag?: string;
	/** Icons that come with your bundle. */
	icons?: IconData[];
	/** Called for a name that is not in `icons`, such as `loadIcon` from `open-icon/lookup`. */
	load?: (name: string) => Promise<IconData>;
	/** `combineIcons` from `open-icon/combine`, for `<open-icon name="folder" sign="add">`. */
	combine?: (base: IconData, sign: IconData, options?: CombineOptions) => IconData;
	/** `motionCss` from `open-icon/motion`, when icons may move. Page styles don't reach inside the element. */
	motion?: string;
}

/** Registers `<open-icon name="bell" size="24" width="6" label="Notifications">`. Does nothing on a server. */
export const defineIconElement = ({ tag = 'open-icon', icons = [], load, combine, motion = '' }: IconElementOptions = {}): void => {
	if (!globalThis.customElements || globalThis.customElements.get(tag)) return;
	const known = new Map(icons.map((icon) => [icon.name, icon]));
	/** The movement stylesheet, read once and shared by every element. */
	let sheet: CSSStyleSheet | undefined;

	class IconElement extends HTMLElement {
		static observedAttributes = ['name', 'sign', 'sign-at', 'size', 'width', 'label', 'motion', 'motion-on', 'on'];
		readonly #root = this.attachShadow({ mode: 'open' });
		/** What is drawn now, apart from `on`. */
		#drawn?: { icon: IconData; settings: string };

		constructor() {
			super();
			if (motion && 'adoptedStyleSheets' in this.#root) {
				if (!sheet) {
					sheet = new CSSStyleSheet();
					sheet.replaceSync(motion);
				}
				this.#root.adoptedStyleSheets = [sheet];
			}
		}

		connectedCallback(): void {
			void this.#render();
		}

		attributeChangedCallback(): void {
			if (this.isConnected) void this.#render();
		}

		async #find(name: string): Promise<IconData | undefined> {
			let icon = known.get(name);
			if (!icon && name) {
				try {
					if (!load) throw new Error(`The icon "${name}" is not in the icons given to defineIconElement.`);
					icon = await load(name);
					known.set(name, icon);
				} catch (error) {
					console.error(error);
				}
			}
			return icon;
		}

		#combined(base: IconData, sign: IconData): IconData | undefined {
			try {
				if (!combine) throw new Error('To use `sign`, give `combineIcons` to defineIconElement as `combine`.');
				return combine(base, sign, { at: (this.getAttribute('sign-at') ?? undefined) as SignCorner | undefined });
			} catch (error) {
				console.error(error);
				return undefined;
			}
		}

		async #render(): Promise<void> {
			const asked = (): string => `${this.getAttribute('name') ?? ''} ${this.getAttribute('sign') ?? ''}`;
			const wanted = asked();
			const signName = this.getAttribute('sign');
			const name = this.getAttribute('name') ?? '';
			// Without waiting for icons that are here already, so they draw at once.
			let icon = known.get(name) ?? (await this.#find(name));
			const sign = signName ? (known.get(signName) ?? (await this.#find(signName))) : undefined;
			// A name changed while this one was loading; the newer render draws it.
			if (wanted !== asked()) return;
			if (signName) icon = icon && sign ? this.#combined(icon, sign) : undefined;
			const setting = (key: string): string | undefined => this.getAttribute(key) ?? undefined;
			if (!icon) {
				this.#root.innerHTML = '';
				this.#drawn = undefined;
				return;
			}
			const settings: IconSettings = {
				size: setting('size'),
				width: setting('width'),
				label: setting('label'),
				motion: setting('motion') as IconSettings['motion'],
				motionOn: setting('motion-on') as IconSettings['motionOn'],
			};
			const on = this.hasAttribute('on');
			const svg = this.#root.querySelector('svg');
			const key = JSON.stringify(settings);
			if (svg && this.#drawn?.icon === icon && this.#drawn.settings === key) {
				switchSvg(svg, icon, { ...settings, on });
				return;
			}
			this.#root.innerHTML = `<style>:host{display:inline-block;line-height:0}${sheet ? '' : motion}</style>${toSvg(icon, { ...settings, on: on || icon.nodes.some(({ state, turn }) => state || turn) ? on : undefined })}`;
			this.#drawn = { icon, settings: key };
		}
	}
	globalThis.customElements.define(tag, IconElement);
};
