import { type ComponentPropsWithRef, useId, useRef } from "react";

import { classes } from "@/shared/classes";

type TooltipProps = Omit<ComponentPropsWithRef<"button">, "popoverTarget" | "popoverTargetAction" | "type"> & {
	tip: string;
};

/** Use a short label or named icon as children. Put optional help in tip. */
const Tooltip = ({ "aria-describedby": description, className, tip, ...props }: TooltipProps) => {
	const id = useId();
	const hintRef = useRef<HTMLSpanElement>(null);

	// Activation, Escape and outside taps are native. Hover and focus need
	// help without interest invokers. Older browsers show the text inline.
	const reveal = (source: HTMLElement) => {
		const hint: Partial<HTMLElement> | null = hintRef.current;
		hint?.showPopover?.({ source });
	};
	const dismiss = () => {
		const hint: Partial<HTMLElement> | null = hintRef.current;
		hint?.hidePopover?.();
	};

	return (
		<span
			className="baui-hint"
			onBlur={dismiss}
			onFocus={({ target }) => {
				if (target.matches(":focus-visible")) {
					reveal(target);
				}
			}}
			onPointerEnter={({ currentTarget, pointerType }) => {
				const source = currentTarget.querySelector<HTMLButtonElement>("button:enabled");
				if (pointerType === "mouse" && source) {
					reveal(source);
				}
			}}
			onPointerLeave={({ currentTarget, pointerType }) => {
				if (pointerType === "mouse" && !currentTarget.querySelector(":focus-visible")) {
					dismiss();
				}
			}}
		>
			<button
				aria-describedby={description === undefined ? id : `${description} ${id}`}
				className={classes("baui-hint-trigger", className)}
				popoverTarget={id}
				type="button"
				{...props}
			/>
			<span ref={hintRef} className="baui-tooltip" id={id} popover="hint" role="tooltip">
				<span>{tip}</span>
			</span>
		</span>
	);
};

export default Tooltip;
