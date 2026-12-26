import { type ComponentPropsWithRef, type ReactNode, type ToggleEvent, useRef, useState } from "react";

import { classes } from "@/shared/classes";
import { chain } from "@/shared/events";

type DisclosureProps = ComponentPropsWithRef<"details"> & {
	/** Always visible label that opens and closes the content. */
	summary: ReactNode;
	/** Native props for the summary element, such as lang or an id. */
	summaryProps?: ComponentPropsWithRef<"summary">;
	/** Opens or closes the content when it changes. People can still toggle it, so update it from onOpenChange. */
	open?: boolean | undefined;
	/** Opens the content on first render without controlling it afterwards. */
	defaultOpen?: boolean | undefined;
	/** Runs with the new state when people or the browser open or close the content. */
	onOpenChange?: ((open: boolean) => void) | undefined;
};

// Browsers also fire toggle for the first render and for prop changes. The returned handler reports
// only real changes, and none that only follow the open prop.
const useOpenReport = (
	initial: boolean,
	open: boolean | undefined,
	onOpenChange: ((open: boolean) => void) | undefined,
) => {
	const knownRef = useRef(initial);
	return (event: ToggleEvent<HTMLDetailsElement>) => {
		const next = event.currentTarget.open;
		const changed = next !== knownRef.current;
		knownRef.current = next;
		if (changed && next !== open) {
			onOpenChange?.(next);
		}
	};
};

/**
 * Give related disclosures the same unique name for a native single-open accordion.
 *
 * @use Details that only some people need, such as answers to common questions or advanced settings.
 * @instead Tabs for parts of equal weight.
 * @instead Popover for a short extra next to a control.
 * @tip Write the summary so people know what is inside without opening it.
 * @avoid Errors or required fields in it.
 */
const Disclosure = ({
	children,
	className,
	defaultOpen,
	onOpenChange,
	onToggle,
	open,
	summary,
	summaryProps,
	...props
}: DisclosureProps) => {
	const [initial] = useState(defaultOpen);
	const report = useOpenReport(open ?? defaultOpen ?? false, open, onOpenChange);
	return (
		<details
			className={classes("baui-disclosure", className)}
			{...props}
			open={open ?? initial}
			onToggle={chain(report, onToggle)}
		>
			<summary {...summaryProps}>
				{summary}
				<span aria-hidden="true" className="baui-chevron" />
			</summary>
			<div>{children}</div>
		</details>
	);
};

export default Disclosure;
