import { type ComponentPropsWithRef, type ReactElement, useState } from "react";

import Input from "@/components/forms/Input";
import { useControlled } from "@/hooks/useControlled";
import { useField } from "@/hooks/useField";
import { classes } from "@/shared/classes";
import { chain } from "@/shared/events";

import { selectCell, tidy } from "./code";

type CodeFieldProps = Omit<
	ComponentPropsWithRef<"input">,
	"children" | "defaultValue" | "maxLength" | "type" | "value"
> & {
	/** How many characters the code has. Defaults to 6. */
	length?: number;
	/** Take letters too, and write them as capitals. Otherwise the field keeps digits only. */
	letters?: boolean;
	/** The code when you keep the state. Pair with onValueChange. */
	value?: string;
	/** The first characters when the field keeps its own state. */
	defaultValue?: string;
	/** Receives what was typed or pasted so far, without spaces and dashes. */
	onValueChange?: ((code: string) => void) | undefined;
	/** Runs once the last character is there. Check the code then, so nobody has to press a button. */
	onComplete?: ((code: string) => void) | undefined;
};

/**
 * One native text input drawn as a row of cells, so pasting, autofill from a message and screen readers work as in any
 * field. Props and ref reach the input.
 *
 * @use A short code from a message, an email or an authenticator app.
 * @instead PasswordField for a password.
 * @instead Input for a voucher or anything else without a fixed length.
 * @tip Check the code in `onComplete`, and offer to send a new one right below.
 * @avoid Emptying the field after a wrong code. People often have one digit to correct.
 */
const CodeField = ({
	className,
	defaultValue = "",
	length = 6,
	letters = false,
	onChange,
	onClick,
	onComplete,
	onSelect,
	onValueChange,
	ref,
	style,
	value,
	...props
}: CodeFieldProps): ReactElement => {
	const [code, setCode] = useControlled<string>(value, () => defaultValue, onValueChange);
	const [, attach] = useField(ref, () => {
		setCode(defaultValue);
	});
	// Where the next character goes. The caret itself is not to see.
	const [caret, setCaret] = useState(code.length);
	const next = Math.min(caret, code.length, length - 1);
	return (
		<span className={classes("baui-code-field", className)} style={style}>
			<Input
				autoCapitalize={letters ? "characters" : undefined}
				autoComplete="one-time-code"
				inputMode={letters ? "text" : "numeric"}
				pattern={`${letters ? String.raw`[\p{L}\p{N}]` : String.raw`\d`}{${String(length)}}`}
				spellCheck={false}
				{...props}
				ref={attach}
				type="text"
				value={code}
				onChange={chain((event) => {
					// The input holds the clean code before anyone hears of it, so onComplete can send the form.
					const { code: typed, place } = tidy(event.currentTarget, { length, letters });
					setCode(typed);
					setCaret(place);
					if (typed.length === length && typed !== code) {
						onComplete?.(typed);
					}
				}, onChange)}
				onClick={chain((event) => {
					setCaret(selectCell(event, length));
				}, onClick)}
				onSelect={chain(({ currentTarget }) => {
					setCaret(Number(currentTarget.selectionStart));
				}, onSelect)}
			/>
			<span aria-hidden="true">
				{Array.from({ length }, (_, index) => (
					<span key={index} data-next={index === next || undefined}>
						{code[index]}
					</span>
				))}
			</span>
		</span>
	);
};

export default CodeField;
