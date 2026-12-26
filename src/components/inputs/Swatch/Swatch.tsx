import type { ComponentPropsWithRef, CSSProperties, ReactElement, ReactNode } from "react";

import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

type SwatchProps = Omit<ComponentPropsWithRef<"input">, "children" | "color" | "src" | "type"> & {
	/** Name of the color or material, such as "Smoked oak". It stands below the sample. */
	label: string;
	/** The color, as any CSS color. */
	color?: string;
	/** A picture of the material in place of a color. */
	src?: string;
	/** A short addition, such as "+ €40" or "Sold out". Screen readers hear it after the name. */
	detail?: ReactNode;
	/** Leave out the text below the sample. Write the chosen name beside the question then. Screen readers still hear it. */
	hideLabel?: boolean;
};

/**
 * A native radio that shows a color or a material. Give the ones that belong together the same name.
 *
 * @use Choosing a color, a fabric or a wood by looking at it.
 * @instead Radio when the words matter more than the look.
 * @instead ChipGroup for sizes and other short words.
 * @tip Put them into a Cluster in a FieldGroup, and show the chosen one on the picture of the product.
 * @tip Keep a sold out one in the row with `disabled`, so people see that it exists.
 * @avoid `hideLabel` without the chosen name in words nearby. Many people cannot tell two greens apart.
 */
const Swatch = ({
	className,
	color,
	detail,
	hideLabel = false,
	label,
	src,
	style,
	...props
}: SwatchProps): ReactElement => {
	const look: CSSProperties = {
		backgroundColor: color,
		backgroundImage: src === undefined ? undefined : `url("${src}")`,
	};
	return (
		<label className={classes("baui-swatch", className)} data-hide-label={hideLabel || undefined} style={style}>
			<input {...props} type="radio" />
			<span aria-hidden="true" className="baui-swatch-sample" style={look} />
			<span className="baui-swatch-text">
				{label}
				{filled(detail) && <small>{detail}</small>}
			</span>
		</label>
	);
};

export default Swatch;
