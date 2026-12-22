/**
 * The whole slides a scrolled row shows, its slide count, and whether either end is reached. A row in
 * a hidden page has no size yet, so only its slide count and start are known.
 */
export const measure = (track: Element) => {
	const known = track.clientWidth > 0;
	// Scroll offsets are negative in right-to-left rows.
	const offset = Math.abs(track.scrollLeft);
	const max = track.scrollWidth - track.clientWidth;
	const width = track.firstElementChild?.getBoundingClientRect().width ?? 0;
	// A row without a gap, such as one restyled as flex, reports "normal".
	const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
	const step = Math.max(1, width + gap);
	const shown = Math.max(1, Math.floor((track.clientWidth + gap + 1) / step));
	const count = track.childElementCount;
	const end = known && offset >= max - 1;
	// At the end the last slides show whole, whatever the offset rounds to.
	const first = end ? Math.max(1, count - shown + 1) : Math.round(offset / step) + 1;
	return { count, end, first, known, last: Math.min(count, first + shown - 1), start: offset < 1, track };
};

export type Place = ReturnType<typeof measure>;

/** Scrolls only the row, not the page, so the next or previous slide's leading edge meets the row's. */
export const travel = (track: Element, direction: number) => {
	const slide = track.children.item(measure(track).first - 1 + direction);
	if (slide === null) {
		return;
	}
	const row = track.getBoundingClientRect();
	const box = slide.getBoundingClientRect();
	const rtl = getComputedStyle(track).direction === "rtl";
	track.scrollBy({ left: rtl ? box.right - row.right : box.left - row.left });
};
