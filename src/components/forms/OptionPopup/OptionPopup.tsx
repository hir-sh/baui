import type { ReactNode } from "react";

interface OptionPopupProps {
	/** The list of options, open or closed. */
	children: ReactNode;
	/** Text below the options, such as "Loading cities…". The field announces it, so screen readers skip this copy. */
	message: string | undefined;
	open: boolean;
}

// The field owns the keyboard, so pressing an option, the edge or the scroll bar leaves focus there.
const keepFocus = (event: Event) => {
	event.preventDefault();
};

// A drawer, a dialog or a scrolling table would cut off a list inside it, so the open list becomes a popover in the
// top layer. Browsers that cannot anchor it to the field there keep it in place below the field. The attribute comes
// and goes with the open list, because it hides the element wherever popovers cannot open. React calls the cleanup
// instead of passing null.
const lift = (list: HTMLDivElement) => {
	list.addEventListener("mousedown", keepFocus);
	if ("showPopover" in list && CSS.supports("anchor-scope: all")) {
		list.popover = "manual";
		list.showPopover();
	}
	return () => {
		list.removeEventListener("mousedown", keepFocus);
		list.popover = null;
	};
};

/** The surface below a text field that shows its options. The box around both needs the anchor name --baui-options. */
const OptionPopup = ({ children, message, open }: OptionPopupProps) => (
	<div ref={open ? lift : undefined} className="baui-suggest-popup" hidden={!open} tabIndex={-1}>
		{children}
		{message !== undefined && <p aria-hidden="true">{message}</p>}
	</div>
);

export default OptionPopup;
