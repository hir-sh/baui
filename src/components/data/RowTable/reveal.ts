import type { FocusEvent } from "react";

/**
 * Browsers leave a control where it is while a part of it shows. In a header that scrolls sideways this one scrolls into
 * view in full. A press keeps its place, or the control would move away below the pointer. Test pages such as jsdom
 * cannot scroll.
 */
export const reveal = ({ target }: FocusEvent) => {
	if ("scrollIntoView" in target && target.matches("thead :focus-visible")) {
		target.scrollIntoView({ block: "nearest", inline: "nearest" });
	}
};
