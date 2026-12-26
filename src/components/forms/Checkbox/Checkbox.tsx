import { type ReactElement, type RefCallback, useCallback, useLayoutEffect, useState } from "react";

import Choice, { type ChoiceProps } from "@/components/forms/Choice";
import { shareRef } from "@/shared/refs";

type CheckboxProps = ChoiceProps & {
	/** Show a mixed state until you clear it, for example while only some nested items are checked. Needs scripts. */
	indeterminate?: boolean;
};

/**
 * Use checked or defaultChecked. Supply a value when several checkboxes share a form name.
 *
 * @use Any number of choices from a list, or one thing to agree to before sending a form.
 * @instead Switch for a setting that applies at once.
 * @instead Radio when only one choice is possible.
 * @instead Chip for filters above a list.
 * @tip Put several that answer one question into a FieldGroup.
 * @tip Write what is true when it is checked.
 * @avoid A label that says no, such as "Do not send". A check then means the opposite.
 */
const Checkbox = ({ indeterminate = false, onChange, ref, ...props }: CheckboxProps): ReactElement => {
	// The mixed state exists only as a DOM property. Keep a setter for the attached input.
	const [mark, setMark] = useState<(mixed: boolean) => void>();
	// Pass the element to the caller's ref once. A changing mixed state must not reattach it.
	const attach: RefCallback<HTMLInputElement> = useCallback(
		(node: HTMLInputElement) => {
			setMark(() => (mixed: boolean) => {
				node.indeterminate = mixed;
			});
			return shareRef(ref, node);
		},
		[ref],
	);
	useLayoutEffect(() => {
		mark?.(indeterminate);
	}, [indeterminate, mark]);
	return (
		<Choice
			{...props}
			ref={attach}
			type="checkbox"
			onChange={(event) => {
				onChange?.(event);
				// A click clears the DOM state. Keep it in step with the prop, like a controlled value.
				event.currentTarget.indeterminate = indeterminate;
			}}
		/>
	);
};

export default Checkbox;
