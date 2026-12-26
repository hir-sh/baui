import { type ReactElement, type ReactNode, useEffect, useState, useSyncExternalStore } from "react";

import Button from "@/components/actions/Button";
import { classes } from "@/shared/classes";
import type { ButtonProps } from "@/types/actions";

// The labels share one grid cell by position, so Button's icons would shift them. Copying has no
// busy state, so Button's loading output would only add a second live region.
type CopyButtonProps = Omit<
	ButtonProps,
	"children" | "command" | "commandfor" | "endIcon" | "loading" | "loadingLabel" | "startIcon" | "value"
> & {
	/** The visible label, such as "Copy key". It stays the button's name while the result shows. */
	children: ReactNode;
	/** The text to copy, such as an API key or an invite link. */
	value: string;
	/** Shows in place of the label for two seconds and is announced after copying, such as "Copied". */
	copiedLabel: string;
	/** Shows in place of the label and is announced when the browser blocks the clipboard, such as "Copy failed". */
	failedLabel: string;
};

// A new object per press restarts the timer. A repeated result is not announced again.
type Result = { state: "copied" | "failed" } | undefined;

const subscribe = () => () => undefined;

// An async function turns a missing clipboard, as on plain http, into a rejection.
const copy = async (value: string) => navigator.clipboard.writeText(value);

const report = (value: string, setResult: (result: Result) => void) => {
	copy(value).then(
		() => {
			setResult({ state: "copied" });
		},
		() => {
			setResult({ state: "failed" });
		},
	);
};

/**
 * Copies a value, such as an API key or a link, with one press. Show the value beside it so people can also select
 * it by hand. Copying needs scripts, so the button stays hidden until they run.
 *
 * @use A value people need elsewhere, such as a link, a tracking number or a code.
 * @instead Button for everything else that happens on a press.
 * @avoid One beside every value of a page. Offer it where people really paste the value.
 */
const CopyButton = ({
	children,
	className,
	copiedLabel,
	failedLabel,
	hidden,
	onClick,
	value,
	variant = "secondary",
	...props
}: CopyButtonProps): ReactElement => {
	const [result, setResult] = useState<Result>();
	// The server renders the button hidden; the browser shows it once scripts run.
	const scripted = useSyncExternalStore(
		subscribe,
		() => true,
		() => false,
	);
	useEffect(() => {
		if (result === undefined) {
			return undefined;
		}
		const timer = setTimeout(() => {
			setResult(undefined);
		}, 2000);
		return () => {
			clearTimeout(timer);
		};
	}, [result]);
	const state = result?.state ?? "idle";
	return (
		<>
			<Button
				{...props}
				className={classes("baui-copy-button", className)}
				data-state={state}
				hidden={hidden ?? !scripted}
				variant={variant}
				onClick={(event) => {
					onClick?.(event);
					if (!event.defaultPrevented) {
						report(value, setResult);
					}
				}}
			>
				{/* The labels share one cell, so the width never jumps. Only the output announces the result. */}
				<span>{children}</span>
				<span aria-hidden="true">{copiedLabel}</span>
				<span aria-hidden="true">{failedLabel}</span>
			</Button>
			<output className="baui-sr">{{ copied: copiedLabel, failed: failedLabel, idle: "" }[state]}</output>
		</>
	);
};

export default CopyButton;
