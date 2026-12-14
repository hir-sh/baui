import type { Item } from "@/types/navigation";

/** Mark the current step active. Nest a link for a step the user can revisit. */
const Step = ({ active = false, children, ...props }: Item) => (
	<li aria-current={active ? "step" : undefined} {...props}>
		<span>{children}</span>
	</li>
);

export default Step;
