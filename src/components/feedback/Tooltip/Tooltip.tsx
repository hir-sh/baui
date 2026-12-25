import {
	type ComponentPropsWithRef,
	type PointerEvent,
	type ReactNode,
	type RefObject,
	type ToggleEvent,
	useEffect,
	useId,
	useImperativeHandle,
	useRef,
	useState,
} from "react";

import { classes } from "@/shared/classes";
import { direct } from "@/shared/events";

type TooltipProps = Omit<ComponentPropsWithRef<"button">, "popoverTarget" | "popoverTargetAction" | "type"> & {
	/** Short, non-interactive help. It also describes the button. */
	tip: ReactNode;
	/** Controlled visibility. A native change that onOpenChange does not apply is undone. */
	open?: boolean | undefined;
	/** Show the tip once scripts run, until a user action hides it. */
	defaultOpen?: boolean | undefined;
	/** Runs when hover, keyboard focus, activation, Escape or an outside click shows or hides the tip. */
	onOpenChange?: ((open: boolean) => void) | undefined;
	/** Preferred side. The tip flips when it would not fit. */
	side?: "top" | "bottom" | undefined;
	/** Quiet underlines the words with dots. Secondary looks like a secondary Button and also suits an icon alone. */
	variant?: "quiet" | "secondary" | undefined;
};

// Activation, Escape and outside taps are native. Hover and focus need
// help without interest invokers. Older browsers show the text inline.
// Counting native changes reapplies a controlled prop the parent kept.
const useHint = (
	triggerRef: RefObject<HTMLButtonElement | null>,
	{ defaultOpen, onOpenChange, open }: Pick<TooltipProps, "onOpenChange" | "open"> & { defaultOpen: boolean },
) => {
	const hintRef = useRef<HTMLSpanElement>(null);
	const visibleRef = useRef(false);
	const [state, setState] = useState(defaultOpen);
	const [changes, setChanges] = useState(0);
	const shown = open ?? state;
	const reveal = (source: HTMLElement) => {
		const hint: Partial<HTMLElement> | null = hintRef.current;
		hint?.showPopover?.({ source });
	};
	const dismiss = () => {
		const hint: Partial<HTMLElement> | null = hintRef.current;
		hint?.hidePopover?.();
	};
	useEffect(() => {
		const trigger = triggerRef.current;
		if (trigger && shown !== visibleRef.current) {
			if (shown) {
				reveal(trigger);
			} else {
				dismiss();
			}
		}
	}, [changes, shown, triggerRef]);
	const events = {
		onBlur: dismiss,
		onFocus: ({ target }: { target: HTMLElement }) => {
			if (target.matches(":focus-visible")) {
				reveal(target);
			}
		},
		onPointerEnter: ({ pointerType }: PointerEvent) => {
			const trigger = triggerRef.current;
			if (pointerType === "mouse" && trigger?.disabled === false) {
				reveal(trigger);
			}
		},
		onPointerLeave: ({ currentTarget, pointerType }: PointerEvent) => {
			if (pointerType === "mouse" && !currentTarget.querySelector(":focus-visible")) {
				dismiss();
			}
		},
	};
	const onToggle = ({ newState }: ToggleEvent<HTMLSpanElement>) => {
		const next = newState === "open";
		visibleRef.current = next;
		setState(next);
		setChanges((count) => count + 1);
		if (next !== open) {
			onOpenChange?.(next);
		}
	};
	return { events, hintRef, onToggle };
};

/**
 * Words with help of their own. Use a short label or named icon as children, and put the optional help in tip.
 *
 * @use A term or a number that a few words explain, such as what a total includes.
 * @instead Button with `tip` for words about a control, and the same on an IconButton or a Link.
 * @instead Popover for more than a sentence, or anything to press.
 * @instead Field with `help` for something everyone needs to know.
 * @tip Never put anything important there. It does not show on touch until pressed.
 */
const Tooltip = ({
	"aria-describedby": description,
	className,
	defaultOpen = false,
	onOpenChange,
	open,
	ref,
	side = "top",
	tip,
	variant = "quiet",
	...props
}: TooltipProps) => {
	const id = useId();
	// Effects read the trigger from this ref. The caller's ref gets it before its own effects run.
	const triggerRef = useRef<HTMLButtonElement>(null);
	useImperativeHandle<HTMLButtonElement | null, HTMLButtonElement | null>(ref, () => triggerRef.current, []);
	const { events, hintRef, onToggle } = useHint(triggerRef, { defaultOpen, onOpenChange, open });
	return (
		<span className="baui-hint" {...events}>
			<button
				ref={triggerRef}
				aria-describedby={description === undefined ? id : `${description} ${id}`}
				className={classes("baui-hint-trigger", className)}
				data-variant={variant}
				popoverTarget={id}
				type="button"
				{...props}
			/>
			<span
				ref={hintRef}
				className="baui-tooltip"
				data-side={side}
				id={id}
				popover="hint"
				role="tooltip"
				onToggle={direct(onToggle)}
			>
				<span>{tip}</span>
			</span>
		</span>
	);
};

export default Tooltip;
