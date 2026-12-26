import {
	type ComponentPropsWithRef,
	type ReactNode,
	type RefObject,
	useEffect,
	useId,
	useImperativeHandle,
	useRef,
	useState,
} from "react";

import DialogFrame, { type DialogFrameProps } from "@/components/feedback/DialogFrame";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import { chain, direct } from "@/shared/events";
import type { CloseReason } from "@/types/overlay";

import { useClosing } from "./closing";

type DialogProps = Omit<ComponentPropsWithRef<"dialog">, "open"> &
	DialogFrameProps & {
		/** Controlled state. A modal dialog opens once scripts run and undoes a native change that onOpenChange does not apply. Without modal, this is the native open attribute. */
		open?: boolean | undefined;
		/** Initial state when open is not set. */
		defaultOpen?: boolean | undefined;
		/** Runs when the dialog opens or closes. Closing adds a reason: "escape" for Escape, a back gesture or requestClose, "outside" for a press outside, "close" for a button, a dialog form or a script. */
		onOpenChange?: ((open: boolean, reason?: CloseReason) => void) | undefined;
		/** Open and defaultOpen use showModal, which keeps focus inside and the page inert. Otherwise they render the native open attribute. */
		modal?: boolean | undefined;
		/** Focus this element on opening. Otherwise a framed dialog starts at the first field of its form instead of its close button, if that field is in view, and any other at its first focusable element. */
		initialFocus?: RefObject<HTMLElement | null> | undefined;
		/** Focus this element after closing instead of the element focused before opening. */
		returnFocus?: RefObject<HTMLElement | null> | undefined;
	};

type StateProps = Pick<DialogProps, "initialFocus" | "onOpenChange" | "open"> &
	Record<"defaultOpen" | "modal", boolean>;

const fields =
	"form :is(input:not([type=hidden], [type=submit], [type=button], [type=reset]), select, textarea):enabled";

// The browser would start at the close button in the header. A field below the visible part would skip what stands
// above it, such as terms to read. On a small screen the body is longer than the dialog, which scrolls as a whole.
const firstField = (dialog: HTMLDialogElement) => {
	const body = dialog.querySelector(".baui-dialog-body");
	const field = body?.querySelector<HTMLElement>(fields);
	const end = (element: Element) => element.getBoundingClientRect().bottom;
	// What an app has focused in the body stays.
	if (!body || !field || body.contains(document.activeElement)) {
		return undefined;
	}
	// One pixel more, because the dialog may still grow into place and browsers round.
	return end(field) <= Math.min(end(body), end(dialog)) + 1 ? field : undefined;
};

const focusStart = (dialog: HTMLDialogElement, initialFocus: DialogProps["initialFocus"]) => {
	(initialFocus?.current ?? firstField(dialog))?.focus();
};

// Only showModal() makes a modal dialog, so a modal dialog follows its state here. Counting
// native changes reapplies an open prop the parent kept. A non-modal dialog renders the open
// attribute instead, where a native close sticks until the prop changes, as it always has.
const useOpenState = (
	dialogRef: RefObject<HTMLDialogElement | null>,
	{ defaultOpen, initialFocus, modal, onOpenChange, open }: StateProps,
) => {
	const [state, setState] = useState(defaultOpen);
	const [changes, setChanges] = useState(0);
	const shown = open ?? state;
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog || !modal || dialog.open === shown) {
			return;
		}
		if (shown) {
			dialog.showModal();
			focusStart(dialog, initialFocus);
		} else {
			dialog.close();
		}
	}, [changes, dialogRef, initialFocus, modal, shown]);
	const change = (next: boolean, ...reason: CloseReason[]) => {
		setState(next);
		setChanges((count) => count + 1);
		if (next !== open) {
			onOpenChange?.(next, ...reason);
		}
	};
	return { change, shown };
};

type FrameProps = DialogFrameProps & Pick<DialogProps, "children" | "id">;

const idOf = (part: ReactNode, id: string) => (filled(part) ? id : undefined);

// Without a header or footer, the dialog holds its children alone and scrolls as a whole.
const useFrame = ({ children, id, ...parts }: FrameProps) => {
	const generatedId = useId();
	const target = id ?? generatedId;
	if (!Object.values(parts).some(filled)) {
		return { children, id };
	}
	return {
		"aria-describedby": idOf(parts.description, `${target}-description`),
		"aria-labelledby": idOf(parts.heading, `${target}-heading`),
		children: (
			<DialogFrame {...parts} target={target}>
				{children}
			</DialogFrame>
		),
		"data-framed": "",
		id: target,
	};
};

/**
 * Give it a heading, a description, a closeLabel and a footer that stay in view while the body scrolls. Or name it
 * with aria-labelledby and include a close action. Open it with a show-modal command Button, or with modal and open
 * or defaultOpen. On a phone it comes up from the bottom.
 *
 * @use A short task or a question that must be answered before going on, such as a refund or a deletion.
 * @instead Drawer for details or longer forms people read next to the page.
 * @instead Popover for a small extra that can be ignored.
 * @instead Toast to confirm something. Offer Undo there instead of asking first when a step can be taken back.
 * @tip Name the task in the heading and repeat the verb on the button: "Refund order", then "Refund £40".
 * @avoid "Are you sure?" before something that can be taken back. Do it and offer Undo in a Toast.
 * @avoid A dialog that opens another one.
 */
const Dialog = ({
	actions,
	children,
	className,
	closeLabel,
	defaultOpen = false,
	description,
	footer,
	heading,
	id,
	initialFocus,
	modal = false,
	onCancel,
	onClose,
	onOpenChange,
	onToggle,
	open,
	ref,
	returnFocus,
	...props
}: DialogProps) => {
	// Effects read the element from this ref. The caller's ref gets it before its own effects run.
	const dialogRef = useRef<HTMLDialogElement>(null);
	useImperativeHandle<HTMLDialogElement | null, HTMLDialogElement | null>(ref, () => dialogRef.current, []);
	const { change, shown } = useOpenState(dialogRef, { defaultOpen, initialFocus, modal, onOpenChange, open });
	const { cancel, takeReason } = useClosing(dialogRef);
	const frame = useFrame({ actions, children, closeLabel, description, footer, heading, id });
	return (
		<dialog
			{...frame}
			{...props}
			ref={dialogRef}
			className={classes("baui-dialog", className)}
			open={modal ? undefined : shown}
			onCancel={chain(direct(cancel), onCancel)}
			onClose={chain(
				direct(() => {
					returnFocus?.current?.focus();
					change(false, takeReason());
				}),
				onClose,
			)}
			onToggle={chain(
				direct((event) => {
					if (event.newState === "open") {
						focusStart(event.currentTarget, initialFocus);
						change(true);
					}
				}),
				onToggle,
			)}
		/>
	);
};

export default Dialog;
