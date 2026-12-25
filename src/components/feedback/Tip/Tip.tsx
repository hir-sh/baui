import type { ReactNode } from "react";

import { attach } from "./attach";

// React calls the function it gets back as the tip leaves, instead of passing null.
const join = (tip: HTMLElement) => {
	const control = tip.nextElementSibling;
	const leave = control instanceof HTMLElement ? attach(control, tip) : undefined;
	return () => {
		leave?.();
	};
};

/**
 * The words that a control shows about itself. It stands right before the control and never inside, so its text stays out
 * of the control's name, and rules for what follows a control, such as an open Menu, still reach it. It listens to a
 * control that it does not render, so it shares only its look with Tooltip, which has a button and a state of its own.
 */
const Tip = ({ children, id }: { children: ReactNode; id: string }) => (
	<span ref={join} className="baui-tooltip" data-side="top" id={id} popover="hint" role="tooltip">
		<span>{children}</span>
	</span>
);

export default Tip;
