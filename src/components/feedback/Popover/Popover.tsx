import { type ComponentPropsWithRef, type Ref, useCallback, useEffect, useRef } from "react";

import { classes } from "@/shared/classes";

type PopoverProps = ComponentPropsWithRef<"section"> & {
	/** Match the id to the opener's popoverTarget. */
	id: string;
	/** Show or hide the popover from state. Escape and outside clicks still close it, so update open from onOpenChange. */
	open?: boolean;
	/** Called with true or false whenever the popover opens or closes, including light dismissal. */
	onOpenChange?: (open: boolean) => void;
};

const assign = (ref: Ref<HTMLElement> | undefined, node: HTMLElement | null) => {
	if (typeof ref === "function") {
		ref(node);
	} else if (ref) {
		ref.current = node;
	}
};

/** Match id to the button's popoverTarget. Auto mode supports Escape and outside clicks. */
const Popover = ({ className, onOpenChange, onToggle, open, popover = "auto", ref, ...props }: PopoverProps) => {
	const panelRef = useRef<HTMLElement | null>(null);
	const attach = useCallback(
		(node: HTMLElement | null) => {
			panelRef.current = node;
			assign(ref, node);
		},
		[ref],
	);
	useEffect(() => {
		// Browsers without popovers show the panel inline, so there is nothing to toggle.
		const panel = panelRef.current;
		if (open !== undefined && panel !== null && "togglePopover" in panel) {
			panel.togglePopover(open);
		}
	}, [open]);
	return (
		<section
			className={classes("baui-popover", className)}
			popover={popover}
			{...props}
			ref={attach}
			onToggle={(event) => {
				onToggle?.(event);
				onOpenChange?.(event.newState === "open");
			}}
		/>
	);
};

export default Popover;
