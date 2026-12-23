import type { ComponentPropsWithRef, CSSProperties, ReactElement, ReactNode } from "react";

import { classes } from "@/shared/classes";

type InputProps = ComponentPropsWithRef<"input"> & {
	/** Content before the value: an icon, or short text such as a currency sign. Clicks on it reach the field. */
	start?: ReactNode;
	/** Content after the value that fits a target-size square, such as a unit, a shortcut hint or an IconButton. */
	end?: ReactNode;
};

// Conditional slots such as {busy && <Icon />} may pass false, null or "", which leave no slot.
const present = (node: ReactNode) => node !== undefined && node !== null && typeof node !== "boolean" && node !== "";

// The padding of the field makes room for text by its length. Narrow characters take about half a digit. Anything else
// gets the room of an icon.
const prefix = (start: ReactNode): ComponentPropsWithRef<"span"> & { "data-prefix"?: true } => {
	if (typeof start !== "string" || start === "") {
		return {};
	}
	const narrow = start.match(/[\s!'(),./:;fijlrt|]/gu)?.length ?? 0;
	const style: CSSProperties & { "--baui-input-prefix": number } = {
		"--baui-input-prefix": start.length - narrow / 2,
	};
	return { "data-prefix": true, style };
};

/** Use any native type, including date, search, range and color. Props and ref reach the native input. */
const Input = ({ className, end, start, ...props }: InputProps): ReactElement => {
	const input = <input {...props} className={classes("baui-input", className)} />;
	if (!present(start) && !present(end)) {
		return input;
	}
	return (
		<span className="baui-input-group" {...prefix(start)}>
			{present(start) && <span className="baui-input-start">{start}</span>}
			{input}
			{present(end) && <span className="baui-input-end">{end}</span>}
		</span>
	);
};

export default Input;
