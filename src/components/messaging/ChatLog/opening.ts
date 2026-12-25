/**
 * A log that follows replies stands at its end, so a draft taller than the log would show its buttons before its text.
 * It opens at its start instead, once, and only for a reader who is at the newest message. Without scripts it opens at
 * its end, below its note.
 */
export const opening = () => {
	let seen: Element | undefined;
	return (history: Element) => {
		const latest = [...history.children].findLast((child) => child.matches(".baui-chat-message"));
		const log = history.closest<HTMLElement>('[data-follow="true"]');
		if (
			latest instanceof HTMLElement &&
			latest !== seen &&
			latest.dataset["draft"] === "true" &&
			log?.scrollTop === 0
		) {
			const edge = history.getBoundingClientRect().bottom - log.getBoundingClientRect().bottom;
			log.scrollTop = Math.min(0, latest.getBoundingClientRect().top - log.getBoundingClientRect().top + edge);
		}
		seen = latest;
	};
};
