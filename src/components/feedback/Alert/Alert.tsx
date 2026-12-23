import type { ComponentPropsWithRef, ReactNode } from "react";

import IconButton from "@/components/actions/IconButton";
import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import type { MessageTone } from "@/shared/tones";

const urgent: ReadonlySet<MessageTone> = new Set(["error", "warning"]);

type AlertProps = ComponentPropsWithRef<"div"> & {
	/** Error, the default, and warning interrupt a screen reader. Info and success wait for a pause. */
	tone?: MessageTone | undefined;
	/** Short bold summary above the message. */
	heading?: ReactNode;
	/** Buttons or links below the message, such as one that fixes the problem. */
	actions?: ReactNode;
	/** Accessible name of the dismiss button, shown with onDismiss while the alert has content. Omit it to hide the button. */
	dismissLabel?: string | undefined;
	/** Runs when the dismiss button is pressed. Clear the message here; an empty alert shows nothing. */
	onDismiss?: (() => void) | undefined;
};

/**
 * Keep error and warning for urgent problems and include a correction. Use info or success for a banner that can wait,
 * such as a trial that ends soon.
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
		{filled(heading) && <strong className="baui-notice-heading">{heading}</strong>}
		{children}
		{filled(actions) && <div className="baui-notice-actions">{actions}</div>}
		{/* A dismiss button needs a name, something to run and something to dismiss. An alert that waits in
		the page for its first error must stay an empty element, which the notice styles leave invisible. */}
		{filled(dismissLabel) && onDismiss !== undefined && [heading, children, actions].some(filled) && (
			<IconButton aria-label={dismissLabel} className="baui-notice-dismiss" variant="quiet" onClick={onDismiss}>
				<Icon>
					<path d="m6 6 12 12M18 6 6 18" />
				</Icon>
			</IconButton>
		)}
	</div>
);

export default Alert;
