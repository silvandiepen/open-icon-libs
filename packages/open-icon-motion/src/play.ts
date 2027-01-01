const TARGET = '[data-motion]';

/** Also looks inside web components, which a plain query does not reach. */
const findTarget = (scope: Element | ShadowRoot): Element | null => {
	const own = 'shadowRoot' in scope && scope.shadowRoot ? findTarget(scope.shadowRoot) : null;
	if (own) return own;
	const direct = scope.querySelector(TARGET);
	if (direct) return direct;
	for (const { shadowRoot } of scope.querySelectorAll('*')) {
		const nested = shadowRoot && findTarget(shadowRoot);
		if (nested) return nested;
	}
	return null;
};

/**
 * Plays the movement of an element with `data-motion-on="click"`. Takes the element, or something around
 * it such as the button around an icon.
 */
export const playMotion = async (element: Element): Promise<void> => {
	const target = element.matches(TARGET) ? element : findTarget(element);
	if (!target) return;
	target.removeAttribute('data-motion-playing');
	target.getBoundingClientRect(); // Lets the browser see the element at rest, so a second click starts again.
	target.setAttribute('data-motion-playing', '');
	// A movement that repeats forever, such as a spinner inside a button, never finishes: don't wait for it.
	const movements = target.getAnimations({ subtree: true }).filter(({ effect }) => effect?.getComputedTiming().endTime !== Infinity);
	const results = await Promise.allSettled(movements.map(({ finished }) => finished));
	// A newer click cancels these movements and takes over.
	if (results.every(({ status }) => status === 'fulfilled')) target.removeAttribute('data-motion-playing');
};
