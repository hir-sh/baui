import { type ComponentPropsWithRef, type ReactNode, useImperativeHandle, useRef } from "react";
import { createPortal } from "react-dom";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import { cross } from "@/shared/glyphs";
import type { ToastOptions } from "@/shared/toasts";

import { useCountdown } from "./useCountdown";
import { useFocusReturn } from "./useFocusReturn";
import { useLayer } from "./useLayer";
import { type ToastSource, useMessage } from "./useMessage";

type ToastProps = ComponentPropsWithRef<"output"> & {
	/** Shows messages from createToasts one after the other. While one shows, it replaces children, actions and tone. */
	toasts?: ToastSource | undefined;
	/** Milliseconds until onDismiss runs, 6000 for messages from toasts unless set. The count pauses under the pointer, with keyboard focus inside and while the window is in the background, then restarts. */
	duration?: number | undefined;
	/** Runs when the duration of the Toast's own children ends or their dismiss button is pressed, not for messages from toasts. Show the next message here to start a fresh count. */
	onDismiss?: (() => void) | undefined;
	/** Accessible name of the dismiss button. Omit it or leave it empty to hide the button. */
	dismissLabel?: string | undefined;
	/** One short action for the message, such as an Undo Button. */
	actions?: ReactNode;
	/** The earlier name of actions, which still works. */
	action?: ReactNode;
	/** Adds a symbol in the color of its kind. Leave it out for a neutral message. */
	tone?: ToastOptions["tone"];
};

const actionButton = ({ label, onAction }: NonNullable<ToastOptions["action"]>, dismiss: () => void) => (
	<Button
		variant="secondary"
		onClick={() => {
			dismiss();
			onAction();
		}}
	>
		{label}
	</Button>
);

const dismissButton = (label: string, dismiss: () => void) => (
	<IconButton aria-label={label} variant="quiet" onClick={dismiss}>
		<Icon>
			<path d={cross} />
		</Icon>
	</IconButton>
);

/**
 * Mount one Toast per app and pass it a store from createToasts, so any code can show a message. Without a store,
 * replace children to announce the next message. While a modal dialog is open, the message moves into it and covers
 * it, so its buttons keep working. It is dark in both themes.
 *
 * @use The result of something people just did, such as "Order packed", with Undo.
 * @instead Alert for a problem that stays until it is fixed.
 * @instead Status next to a form that is still in view.
 * @tip Keep it to one short sentence and one action.
 * @avoid The only way to do something, or an error people have to fix. It goes away.
 */
const Toast = ({
	action,
	actions = action,
	children,
	className,
	dismissLabel,
	duration,
	onDismiss,
	ref,
	toasts,
	tone,
	...props
}: ToastProps) => {
	// Effects read the element from this ref. The caller's ref gets it before its own effects run.
	const toastRef = useRef<HTMLOutputElement>(null);
	const { layer, settled } = useLayer();
	useImperativeHandle<HTMLOutputElement | null, HTMLOutputElement | null>(
		ref,
		() => (layer ? layer.querySelector("output") : toastRef.current),
		[layer],
	);
	useFocusReturn(toastRef, layer);
	const shown = useMessage(toasts, { duration, message: children, tone });
	const message = settled && filled(shown.message);
	const dismiss = useCountdown(toastRef, {
		duration: shown.duration,
		id: shown.id,
		message,
		onDismiss: () => {
			if (shown.close) {
				shown.close();
			} else {
				onDismiss?.();
			}
		},
	});
	const region = (
		<output
			data-theme="dark"
			{...props}
			ref={toastRef}
			className={classes("baui-toast", className)}
			data-tone={shown.tone}
		>
			{message && (
				<>
					{/* A new key inserts the same words again, which announces a repeated message. It also keeps
					    a held Enter from pressing the action of the next one. */}
					<span key={shown.id}>
						<span className="baui-toast-message">{shown.message}</span>
						{shown.action ? actionButton(shown.action, dismiss) : shown.id === undefined && actions}
					</span>
					{filled(dismissLabel) ? dismissButton(dismissLabel, dismiss) : null}
				</>
			)}
		</output>
	);
	return layer ? createPortal(region, layer) : region;
};

export default Toast;
