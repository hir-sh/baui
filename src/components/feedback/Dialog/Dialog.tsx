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

import IconButton from "@/components/actions/IconButton";
import Heading from "@/components/foundations/Heading";
import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import { chain, direct } from "@/shared/events";

import { type CloseReason, useClosing } from "./closing";

type DialogProps = Omit<ComponentPropsWithRef<"dialog">, "open"> & {
	/** Controlled state. A modal dialog opens once scripts run and undoes a native change that onOpenChange does not apply. Without modal, this is the native open attribute. */
	open?: boolean | undefined;
	/** Initial state when open is not set. */
	defaultOpen?: boolean | undefined;
	/** Runs when the dialog opens or closes. Closing adds a reason: "escape" for Escape, a back gesture or requestClose, "outside" for a press outside, "close" for a button, a dialog form or a script. */
	onOpenChange?: ((open: boolean, reason?: CloseReason) => void) | undefined;
	/** Open and defaultOpen use showModal, which keeps focus inside and the page inert. Otherwise they render the native open attribute. */
	modal?: boolean | undefined;
	/** Focus this element on opening instead of the first focusable element. */
	initialFocus?: RefObject<HTMLElement | null> | undefined;
	/** Focus this element after closing instead of the element focused before opening. */
	returnFocus?: RefObject<HTMLElement | null> | undefined;
	/** Title in a header that stays in view while the body scrolls. It also names the dialog. */
	heading?: ReactNode;
	/** Controls between the heading and the close button, such as "Mark all read". */
	actions?: ReactNode;
	/** Accessible name of a close button at the end of the header. Omit it or leave it empty to add your own. */
	closeLabel?: string | undefined;
	/** Buttons in a row that stays in view under the scrolling body. One that submits a form in the body needs that form's id as its form attribute. */
	footer?: ReactNode;
};

type StateProps = Pick<DialogProps, "initialFocus" | "onOpenChange" | "open"> &
	Record<"defaultOpen" | "modal", boolean>;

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
			initialFocus?.current?.focus();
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

type HeaderProps = Pick<DialogProps, "actions" | "closeLabel" | "heading"> & { headingId: string; target: string };

// The header keeps the title, actions and close button together above the scrolling body.
// Divs, because a header or footer inside a dialog would count as the page's banner or contentinfo.
const header = ({ actions, closeLabel, heading, headingId, target }: HeaderProps) => (
	<div className="baui-dialog-header">
		{filled(heading) && <Heading id={headingId}>{heading}</Heading>}
		{filled(actions) && <div className="baui-dialog-actions">{actions}</div>}
		{filled(closeLabel) && (
			<IconButton aria-label={closeLabel} command="close" commandfor={target} variant="quiet">
				<Icon>
					<path d="m6 6 12 12M18 6 6 18" />
				</Icon>
			</IconButton>
		)}
	</div>
);

type FrameProps = Pick<DialogProps, "actions" | "children" | "closeLabel" | "footer" | "heading" | "id">;

// Without a header or footer, the dialog holds its children alone and scrolls as a whole.
const useFrame = ({ actions, children, closeLabel, footer, heading, id }: FrameProps) => {
	const generatedId = useId();
	const target = id ?? generatedId;
	const headingId = `${target}-heading`;
	const titled = [heading, actions, closeLabel].some(filled);
	if (!titled && !filled(footer)) {
		return { children, id };
	}
	return {
		"aria-labelledby": filled(heading) ? headingId : undefined,
		children: (
			<>
				{titled && header({ actions, closeLabel, heading, headingId, target })}
				<div className="baui-dialog-body">{children}</div>
				{filled(footer) && <div className="baui-dialog-footer">{footer}</div>}
			</>
		),
		"data-framed": "",
		id: target,
	};
};

/**
 * Give it a heading, a closeLabel and a footer that stay in view while the body scrolls. Or name it with
 * aria-labelledby and include a close action. Open it with a show-modal command Button, or with modal and open
 * or defaultOpen.
 */
const Dialog = ({
	actions,
	children,
	className,
	closeLabel,
	defaultOpen = false,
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
	const frame = useFrame({ actions, children, closeLabel, footer, heading, id });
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
						initialFocus?.current?.focus();
						change(true);
					}
				}),
				onToggle,
			)}
		/>
	);
};

export default Dialog;
