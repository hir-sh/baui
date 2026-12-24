import { type ComponentPropsWithRef, type MouseEvent, useEffect, useImperativeHandle, useRef, useState } from "react";

import { classes } from "@/shared/classes";
import { direct } from "@/shared/events";

export interface PopupState {
	/** Show or hide the panel from state. Escape and outside clicks still close it, so update open from onOpenChange. */
	open?: boolean | undefined;
	/** Show the panel once scripts run, until a user action hides it. */
	defaultOpen?: boolean | undefined;
	/** Called with true or false whenever the panel opens or closes, including light dismissal. */
	onOpenChange?: ((open: boolean) => void) | undefined;
}

type PopupProps = Omit<ComponentPropsWithRef<"section">, keyof PopupState> &
	PopupState & {
		/** The element to render. */
		as: "div" | "section";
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

// A followed link leaves the panel behind, also when a router changes the page in place. A link that opens
// another tab or saves a file keeps the reader here. React only reports clicks of the main button.
const followed = 'a[href]:not([download]):is(:not([target]), [target=""], [target="_self" i])';

const follows = ({ altKey, ctrlKey, metaKey, nativeEvent, shiftKey }: MouseEvent) => {
	// The path also holds what a web component draws inside the link, or a link that it draws itself.
	const link = nativeEvent.composedPath().some((node) => node instanceof Element && node.matches(followed));
	return link && ![altKey, ctrlKey, metaKey, shiftKey].includes(true);
};

/** The native popover under Popover and Menu: its open state, the control it belongs to and closing after a followed link. */
const Popup = ({
	as: Panel,
	className,
	defaultOpen,
	onClick,
	onOpenChange,
	onToggle,
	open,
	popover = "auto",
	ref,
	...props
}: PopupProps) => {
	// Effects read the element from this ref. The caller's ref gets it before its own effects run.
	const panelRef = useRef<HTMLDivElement>(null);
	useImperativeHandle<HTMLElement | null, HTMLElement | null>(ref, () => panelRef.current, []);
	const [initial] = useState(defaultOpen);
	const shown = open ?? initial;
	useEffect(() => {
		// Browsers without popovers show the panel inline, so there is nothing to toggle.
		const panel = panelRef.current;
		if (shown !== undefined && panel !== null && "togglePopover" in panel) {
			panel.togglePopover(toggleOptions(panel, shown));
		}
	}, [shown]);
	const events: Pick<PopupProps, "onClick" | "onToggle"> = {
		onClick: (event) => {
			onClick?.(event);
			const panel: Partial<HTMLElement> = event.currentTarget;
			// The app closes a manual popover itself.
			if (popover !== "manual" && follows(event)) {
				panel.hidePopover?.();
			}
		},
		onToggle: (event) => {
			onToggle?.(event);
			direct<typeof event>(({ newState }) => {
				onOpenChange?.(newState === "open");
			})(event);
		},
	};
	return (
		<Panel popover={popover} {...props} ref={panelRef} className={classes("baui-overlay", className)} {...events} />
	);
};

export default Popup;
