import { type ComponentPropsWithRef, type Ref, useCallback, useEffect, useRef } from "react";

import { classes } from "@/shared/classes";
import { chain, direct } from "@/shared/events";

type PopoverProps = ComponentPropsWithRef<"section"> & {
	/** Match the id to the opener's popoverTarget. */
	id: string;
	/** Show or hide the popover from state. Escape and outside clicks still close it, so update open from onOpenChange. */
	open?: boolean;
	/** Called with true or false whenever the popover opens or closes, including light dismissal. */
	onOpenChange?: (open: boolean) => void;
};

// A control outside the panel that opens it by click. Opening from state anchors the panel to it too.
// A commandfor control opens the panel only with an opening command.
const openers =
	':is([popovertarget]:not([popovertargetaction="hide"]), [commandfor]:is([command="show-popover"], [command="toggle-popover"]))';

const opener = (panel: HTMLElement) => {
	const root = panel.getRootNode();
	const scope = root instanceof ShadowRoot ? root : panel.ownerDocument;
	return Array.from(scope.querySelectorAll<HTMLElement>(openers)).find(
		(node) =>
			!panel.contains(node) &&
			(node.getAttribute("popovertarget") ?? node.getAttribute("commandfor")) === panel.id,
	);
};

// Browsers without toggle options read the object as true, which still opens the panel.
const toggleOptions = (panel: HTMLElement, open: boolean) => {
	const source = open ? opener(panel) : undefined;
	return source ? { force: true, source } : open;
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
			panel.togglePopover(toggleOptions(panel, open));
		}
	}, [open]);
	return (
		<section
			className={classes("baui-popover", className)}
			popover={popover}
			{...props}
			ref={attach}
			onToggle={chain(
				(event) => {
					onToggle?.(event);
				},
				direct((event) => {
					onOpenChange?.(event.newState === "open");
				}),
			)}
		/>
	);
};

export default Popover;
