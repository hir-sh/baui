import {
	type ComponentPropsWithRef,
	type ReactNode,
	type RefObject,
	useCallback,
	useEffect,
	useImperativeHandle,
	useRef,
	useState,
} from "react";

import IconButton from "@/components/actions/IconButton";
import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

type ToastProps = ComponentPropsWithRef<"output"> & {
	/** Milliseconds until onDismiss runs. Pointer or keyboard focus inside pauses the count, which restarts when both leave. */
	duration?: number | undefined;
	/** Runs when the duration ends or the dismiss button is pressed. Show the next message here to start a fresh count. */
	onDismiss?: (() => void) | undefined;
	/** Accessible name of the dismiss button. Omit it or leave it empty to hide the button. */
	dismissLabel?: string | undefined;
	/** One short action for the message, such as an Undo Button. */
	action?: ReactNode;
};

// Each dismissal starts a fresh count, so a queue that shows its next message in onDismiss
// gives that message the full duration. The latest callback runs without restarting the count.
const useCountdown = (active: boolean, duration: number | undefined, onDismiss: (() => void) | undefined) => {
	const dismissRef = useRef(onDismiss);
	useEffect(() => {
		dismissRef.current = onDismiss;
	});
	const [round, setRound] = useState(0);
	const dismiss = useCallback(() => {
		setRound((count) => count + 1);
		dismissRef.current?.();
	}, []);
	useEffect(() => {
		if (!active || duration === undefined) {
			return undefined;
		}
		const timer = setTimeout(dismiss, duration);
		return () => {
			clearTimeout(timer);
		};
	}, [active, dismiss, duration, round]);
	return dismiss;
};

// Pointer or keyboard focus inside the toast holds the count. A mouse click focuses a button
// without :focus-visible, so after the pointer leaves, the next message still times out.
// Moving focus between its buttons fires focusout and focusin in one task, so React renders
// only the final state. A removed button may never report focusout, so clearing the message
// also clears the hold.
const useHold = (toastRef: RefObject<HTMLOutputElement | null>, message: boolean) => {
	const [pointer, setPointer] = useState(false);
	const [focus, setFocus] = useState(false);
	const [shown, setShown] = useState(message);
	if (shown !== message) {
		setShown(message);
		if (!message) {
			setPointer(false);
			setFocus(false);
		}
	}
	useEffect(() => {
		const toast = toastRef.current;
		const listeners = Object.entries({
			focusin: ({ target }: Event) => {
				setFocus(target instanceof Element && target.matches(":focus-visible"));
			},
			focusout: () => {
				setFocus(false);
			},
			pointerenter: () => {
				setPointer(true);
			},
			pointerleave: () => {
				setPointer(false);
			},
		});
		for (const [type, listener] of listeners) {
			toast?.addEventListener(type, listener);
		}
		return () => {
			for (const [type, listener] of listeners) {
				toast?.removeEventListener(type, listener);
			}
		};
	}, [toastRef]);
	return pointer || focus;
};

/** Keep one toast mounted and show one message at a time. Replace children to announce the next message. */
const Toast = ({ action, children, className, dismissLabel, duration, onDismiss, ref, ...props }: ToastProps) => {
	// Effects read the element from this ref. The caller's ref gets it before its own effects run.
	const toastRef = useRef<HTMLOutputElement>(null);
	useImperativeHandle<HTMLOutputElement | null, HTMLOutputElement | null>(ref, () => toastRef.current, []);
	const message = filled(children);
	const held = useHold(toastRef, message);
	const dismiss = useCountdown(message && !held, duration, onDismiss);
	return (
		<output {...props} ref={toastRef} className={classes("baui-toast", className)}>
			{message && (
				<>
					<span>
						<span>{children}</span>
						{action}
					</span>
					{filled(dismissLabel) ? (
						<IconButton aria-label={dismissLabel} variant="quiet" onClick={dismiss}>
							<Icon>
								<path d="m6 6 12 12M18 6 6 18" />
							</Icon>
						</IconButton>
					) : null}
				</>
			)}
		</output>
	);
};

export default Toast;
