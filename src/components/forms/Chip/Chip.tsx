import type { ComponentPropsWithRef, ReactNode } from "react";

import { classes } from "@/shared/classes";
import type { ToneName } from "@/shared/tones";

type ChipProps = Omit<ComponentPropsWithRef<"input">, "type" | "children"> & {
	/** Chip text, such as "Waiting". The whole chip toggles it. */
	children: ReactNode;
	/** Use checkbox, the default, for several picks and radio with a shared name for one. A picked radio stays picked. */
	type?: "checkbox" | "radio";
	/** Leading icon, such as an Icon for the category. */
	icon?: ReactNode;
	/** Number after the text, such as 2 waiting messages; 0 shows too. Pass plain text: screen readers read it last. */
	count?: ReactNode;
	/**
	 * Category color, such as blue for every chip, event and tile about posts. It tints the chip at rest. A checked chip
	 * keeps the dark fill, so its state never depends on the color.
	 */
	tone?: ToneName;
	/** Style or reference the whole chip. Input props and ref stay on the control. */
	labelProps?: Omit<ComponentPropsWithRef<"label">, "htmlFor" | "children">;
};

/**
 * A filter or answer that people toggle. A native checkbox or radio keeps keys and forms working.
 *
 * @use A quick filter or a short answer people tap, such as Seating or Tables above a list of products.
 * @instead Tag for a value that is chosen already and can be removed.
 * @instead Tabs for parts of one record.
 * @instead Checkbox in a form with explanations.
 * @avoid Whole sentences. A chip holds one to three words.
 */
const Chip = ({ children, count, icon, labelProps, tone, type = "checkbox", ...props }: ChipProps) => (
	<label
		data-tone={tone}
		dir={props.dir}
		lang={props.lang}
		{...labelProps}
		className={classes("baui-chip", labelProps?.className)}
	>
		<input {...props} type={type} />
		{icon}
		<span>{children}</span>
		{/* The space keeps the text and the number apart in the accessible name. Flex layout drops it. */}
		{count !== undefined && (
			<>
				{" "}
				<span className="baui-chip-count">{count}</span>
			</>
		)}
	</label>
);

export default Chip;
