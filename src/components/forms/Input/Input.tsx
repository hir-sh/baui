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

// How wide characters are, in digits. The guesses are rather too wide, so no font lets the text touch the value.
const widths: readonly (readonly [RegExp, number])[] = [
	[/\p{M}/u, 0],
	[/[\s!'(),./:;fijlrt|]/u, 0.5],
	[/[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\p{Emoji_Presentation}\uff01-\uffe6]/u, 2],
	[/[%@MWmw]/u, 1.7],
	[/\p{Lu}/u, 1.3],
];
const widthOf = (character: string) => widths.find(([kind]) => kind.test(character))?.[1] ?? 1;

// The padding of the field makes room for text by its characters. Anything else gets the room of an icon.
const prefix = (start: ReactNode): ComponentPropsWithRef<"span"> & { "data-prefix"?: true } => {
	if (typeof start !== "string" || start === "") {
		return {};
	}
	const style: CSSProperties & { "--baui-input-prefix": number } = {
		"--baui-input-prefix": Array.from(start, widthOf).reduce((sum, width) => sum + width, 0),
	};
	return { "data-prefix": true, style };
};

/**
 * Use any native type, including date, search, range and color. Props and ref reach the native input.
 *
 * @use A short piece of text or a number, inside a Field.
 * @instead Textarea for more than one line.
 * @instead Select when the possible answers are known.
 * @instead Radio for a few known answers that need an explanation.
 * @instead Suggestions to help with a search.
 * @tip Set `type`, `inputMode` and `autoComplete`, so phones show the right keys and fill it in.
 * @avoid `type="number"` for something nobody counts with, such as a postal code.
 */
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
