import type { ComponentPropsWithRef } from "react";

import Popup, { type PopupState } from "@/components/feedback/Popup";
import { classes } from "@/shared/classes";

type PopoverProps = ComponentPropsWithRef<"section"> &
	PopupState & {
		/** Match the id to the opener's popoverTarget. */
		id: string;
		/** Preferred side of the opener. The panel takes the other side when it only fits there. Leave it out for the roomier side. */
		side?: "top" | "bottom" | undefined;
	};

/** Match id to the button's popoverTarget. Auto mode supports Escape and outside clicks, and closes after a followed link. */
const Popover = ({ className, side, ...props }: PopoverProps) => (
	<Popup as="section" className={classes("baui-popover", className)} data-side={side} {...props} />
);

export default Popover;
