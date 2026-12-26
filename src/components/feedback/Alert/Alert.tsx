import type { ComponentPropsWithRef, ReactNode } from "react";

import IconButton from "@/components/actions/IconButton";
import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import { cross } from "@/shared/glyphs";
import type { MessageTone } from "@/shared/tones";

const urgent: ReadonlySet<MessageTone> = new Set(["error", "warning"]);

type AlertProps = ComponentPropsWithRef<"div"> & {
	/** Error, the default, and warning interrupt a screen reader. Info and success wait for a pause. */
	tone?: MessageTone | undefined;
	/** Short bold summary above the message. */
	heading?: ReactNode;
	/** Buttons or links after the message, such as one that fixes the problem. In a narrow alert they stand below it. */
	actions?: ReactNode;
	/** Accessible name of the dismiss button, shown with onDismiss while the alert has content. Omit it to hide the button. */
	dismissLabel?: string | undefined;
	/** Runs when the dismiss button is pressed. Clear the message here; an empty alert shows nothing. */
	onDismiss?: (() => void) | undefined;
};

const message = ({ actions, children, heading }: Pick<AlertProps, "actions" | "children" | "heading">) => {
	const text = (
		<>
			{filled(heading) && <strong className="baui-notice-heading">{heading}</strong>}
			{children}
		</>
	);
	return filled(actions) ? (
		<>
			{[heading, children].some(filled) && <div className="baui-notice-text">{text}</div>}
			<div className="baui-notice-actions">{actions}</div>
		</>
	) : (
		text
	);
};

/**
 * Keep error and warning for urgent problems and include a correction. Use info or success for a banner that can
 * wait, such as a trial that ends soon.
 *
 * @use A message that has to stay in view: a problem people must fix, or news such as a trial that ends soon.
 * @instead Toast for the result of something people just did.
 * @instead Status for a short update right where something changed.
 * @instead Field with `error` when one field is wrong.
 * @tip Say what happened, then what to do about it, and offer that step as an action.
 * @tip Give a tip that belongs to a text `role="note"`. Screen readers then read it in its place and announce nothing.
 * @avoid Good news, or a number of waiting things. Those are a Toast, a Metric or a `count`.
 * @avoid Several at the top of one page.
 */
const Alert = ({
	actions,
	children,
	className,
	dismissLabel,
	heading,
	onDismiss,
	tone = "error",
	...props
}: AlertProps) => (
	<div
		className={classes("baui-notice", className)}
		data-tone={tone}
		role={urgent.has(tone) ? "alert" : "status"}
		{...props}
	>
		{message({ actions, children, heading })}
		{/* A dismiss button needs a name, something to run and something to dismiss. An alert that waits in
		the page for its first error must stay an empty element, which the notice styles leave invisible. */}
		{filled(dismissLabel) && onDismiss !== undefined && [heading, children, actions].some(filled) && (
			<IconButton aria-label={dismissLabel} className="baui-notice-dismiss" variant="quiet" onClick={onDismiss}>
				<Icon>
					<path d={cross} />
				</Icon>
			</IconButton>
		)}
	</div>
);

export default Alert;
