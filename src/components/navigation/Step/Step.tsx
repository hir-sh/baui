import type { ReactNode } from "react";

import Icon from "@/components/foundations/Icon";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import type { Item } from "@/types/navigation";

type StepProps = Item & {
	/** Show a check or a problem mark in place of the number. Pair it with statusLabel, as the mark is not read. */
	status?: "complete" | "error";
	/** Words read after the step name for its status, such as "Completed" or "Card declined". */
	statusLabel?: string;
	/** Make the step name a link, such as back to a finished step. */
	href?: string;
	/** Plain text under the step name, such as the address entered there. */
	description?: ReactNode;
};

// A check for a finished step and an exclamation mark for a problem.
const marks = { complete: "m5 12 5 5 9-10", error: "M12 5v8.5m0 5h.01" } as const;

/**
 * One stage of a Stepper. Set active on the current step, which can also have a problem.
 *
 * @use One step in a Stepper.
 */
const Step = ({ active = false, children, description, href, status: state, statusLabel, ...props }: StepProps) => {
	const mark =
		state === undefined ? undefined : (
			<Icon>
				<path d={marks[state]} />
			</Icon>
		);
	// Read right after the name, and part of the link name on a link. The space keeps the words apart.
	const status = statusLabel !== undefined && (
		<>
			{" "}
			<VisuallyHidden>{statusLabel}</VisuallyHidden>
		</>
	);
	return (
		<li aria-current={active ? "step" : undefined} data-status={state} {...props}>
			{/* The item stays a list item, so its mark can show its number. */}
			<span className="baui-step">
				<span aria-hidden="true" className="baui-step-mark">
					{mark}
				</span>
				<span className="baui-step-text">
					{href === undefined ? (
						<span>
							{children}
							{status}
						</span>
					) : (
						<a href={href}>
							{children}
							{status}
						</a>
					)}
					{description !== undefined && <small>{description}</small>}
				</span>
			</span>
		</li>
	);
};

export default Step;
