import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import { classes } from "@/shared/classes";

type InputProps = ComponentPropsWithRef<"input"> & {
	/** Icon-sized content before the value, such as a magnifier or a currency sign. Clicks on it reach the field. */
	start?: ReactNode;
	/** Content after the value that fits a target-size square, such as a unit, a shortcut hint or an IconButton. */
	end?: ReactNode;
};

// Conditional slots such as {busy && <Icon />} may pass false, null or "", which leave no slot.
const present = (node: ReactNode) => node !== undefined && node !== null && typeof node !== "boolean" && node !== "";

/** Use any native type, including date, search, range and color. Props and ref reach the native input. */
const Input = ({ className, end, start, ...props }: InputProps): ReactElement => {
	const input = <input {...props} className={classes("baui-input", className)} />;
	if (!present(start) && !present(end)) {
		return input;
	}
	return (
		<span className="baui-input-group">
			{present(start) && <span className="baui-input-start">{start}</span>}
			{input}
			{present(end) && <span className="baui-input-end">{end}</span>}
		</span>
	);
};

export default Input;
