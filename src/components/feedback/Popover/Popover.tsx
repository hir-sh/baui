import type { ComponentPropsWithRef } from "react";

import Popup, { type PopupState } from "@/components/feedback/Popup";
import { classes } from "@/shared/classes";

type PopoverProps = ComponentPropsWithRef<"section"> &
	PopupState & {
		/** Match the id to the opener's popoverTarget. */
		id: string;
		/** Preferred side of the opener, bottom by default. The panel takes the other side when it only fits there. */
		side?: "top" | "bottom" | undefined;
	};

/**
 * Match id to the button's popoverTarget. Auto mode supports Escape and outside clicks, and closes after a followed
 * link.
 *
 * @use A small extra that opens next to its button and can be ignored, such as notifications or a filter.
 * @instead Dialog when people have to decide or fill in more than two fields.
 * @instead Menu for a list of actions.
 * @instead Tooltip for a few words of help.
 * @avoid Something people must not miss, such as an error.
 */
const Popover = ({ className, side, ...props }: PopoverProps) => (
	<Popup as="section" className={classes("baui-popover", className)} data-side={side} {...props} />
);

export default Popover;
