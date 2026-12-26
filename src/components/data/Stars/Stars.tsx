import type { ComponentPropsWithRef, CSSProperties, ReactElement, ReactNode } from "react";

import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import { classes } from "@/shared/classes";

type StarsProps = Omit<ComponentPropsWithRef<"span">, "children"> & {
	/** The score, such as 4.5. Stars fill by its share, so halves and tenths show. */
	value: number;
	/** What screen readers hear, such as "4.5 out of 5 stars". */
	label: string;
	/** How many stars there are. Defaults to 5. */
	max?: number;
	/** What stands after the stars, such as "4.5" or a link to the 128 reviews. */
	children?: ReactNode;
};

/**
 * Shows a score that others gave. It takes the size of the text around it.
 *
 * @use The score of a product, a place or a person, with how many people gave it.
 * @instead Rating to ask for a score.
 * @instead Meter for a level, such as free space.
 * @tip Write how many people voted right after the stars. A 5.0 from two people is not a 4.6 from two hundred.
 * @avoid Stars without the number in words nearby. The difference between 4.4 and 4.6 cannot be seen.
 */
const Stars = ({ children, className, label, max = 5, value, ...props }: StarsProps): ReactElement => {
	const style: CSSProperties & Record<`--baui-stars-${"count" | "share"}`, number> = {
		"--baui-stars-count": max,
		"--baui-stars-share": Math.min(Math.max(value / max, 0), 1),
	};
	return (
		<span {...props} className={classes("baui-stars", className)}>
			<span aria-hidden="true" className="baui-stars-row" style={style} />
			<VisuallyHidden>{label}</VisuallyHidden>
			{children}
		</span>
	);
};

export default Stars;
