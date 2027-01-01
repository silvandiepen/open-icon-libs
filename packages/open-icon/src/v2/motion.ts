export { motionCss } from './generated/motion.js';

/** Plays the movement of an icon with `motionOn="click"`. Takes the icon, or the button around it. */
export const playMotion = async (element: Element): Promise<void> => {
	const scope = element.shadowRoot ?? element;
	const svg = element.matches('svg[data-motion]') ? element : scope.querySelector('svg[data-motion]');
	if (!svg) return;
	svg.removeAttribute('data-motion-playing');
	svg.getBoundingClientRect(); // Lets the browser see the icon at rest, so a second click starts again.
	svg.setAttribute('data-motion-playing', '');
	const movements = svg.getAnimations({ subtree: true });
	const results = await Promise.allSettled(movements.map(({ finished }) => finished));
	// A newer click cancels these movements and takes over.
	if (results.every(({ status }) => status === 'fulfilled')) svg.removeAttribute('data-motion-playing');
};
