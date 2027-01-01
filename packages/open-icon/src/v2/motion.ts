export { motionCss } from './generated/motion.js';

const ICON = 'svg[data-motion]';

/** Also looks inside web components, which a plain query does not reach. */
const findIcon = (scope: Element | ShadowRoot): Element | null => {
	const own = 'shadowRoot' in scope && scope.shadowRoot ? findIcon(scope.shadowRoot) : null;
	if (own) return own;
	const direct = scope.querySelector(ICON);
	if (direct) return direct;
	for (const { shadowRoot } of scope.querySelectorAll('*')) {
		const nested = shadowRoot && findIcon(shadowRoot);
		if (nested) return nested;
	}
	return null;
};

/** Plays the movement of an icon with `motionOn="click"`. Takes the icon, or the button around it. */
export const playMotion = async (element: Element): Promise<void> => {
	const svg = element.matches(ICON) ? element : findIcon(element);
	if (!svg) return;
	svg.removeAttribute('data-motion-playing');
	svg.getBoundingClientRect(); // Lets the browser see the icon at rest, so a second click starts again.
	svg.setAttribute('data-motion-playing', '');
	const movements = svg.getAnimations({ subtree: true });
	const results = await Promise.allSettled(movements.map(({ finished }) => finished));
	// A newer click cancels these movements and takes over.
	if (results.every(({ status }) => status === 'fulfilled')) svg.removeAttribute('data-motion-playing');
};
