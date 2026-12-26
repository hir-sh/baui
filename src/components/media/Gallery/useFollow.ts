import { useEffect, useState } from "react";

/** Keeps the current one of a row in view. Only the row scrolls, never the page around it. */
export const useFollow = (index: number) => {
	const [row, setRow] = useState<HTMLElement | null>(null);
	useEffect(() => {
		const current = row?.children.item(index);
		if (!row || !current) {
			return;
		}
		const [box, view] = [current.getBoundingClientRect(), row.getBoundingClientRect()];
		// How far it stands out at the left, or else at the right. This way it needs no direction of the text.
		const left = Math.min(box.left - view.left, 0) || Math.max(box.right - view.right, 0);
		if (left !== 0) {
			row.scrollBy({ left });
		}
	}, [index, row]);
	return setRow;
};
