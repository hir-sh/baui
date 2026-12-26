import { type KeyboardEvent, type ReactElement, useEffect, useRef, useState } from "react";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Input from "@/components/forms/Input";
import Icon from "@/components/foundations/Icon";

interface EditorPromptProps {
	/** Moves the caret into the field when it opens. */
	focused?: boolean | undefined;
	inputMode?: "url" | undefined;
	label: string;
	placeholder?: string | undefined;
	removeLabel: string;
	saveLabel: string;
	/** What the field holds at first. */
	start: string;
	onCancel: () => void;
	onRemove: (() => void) | undefined;
	onSave: (value: string) => void;
}

// Enter would send the form around the text, and Escape would close a dialog around it. While people compose a word, as
// in Japanese, both keys belong to that.
const answer = (event: KeyboardEvent, keys: Partial<Record<string, () => void>>) => {
	const act = keys[event.key];
	if (act && !event.nativeEvent.isComposing) {
		event.preventDefault();
		act();
	}
};

/**
 * One field with a button, such as for the address of a link. It is no form of its own, because the text may already
 * stand in one, and HTML allows no form in another.
 */
const EditorPrompt = ({
	focused = false,
	inputMode,
	label,
	onCancel,
	onRemove,
	onSave,
	placeholder,
	removeLabel,
	saveLabel,
	start,
}: EditorPromptProps): ReactElement => {
	const [value, setValue] = useState(start);
	const fieldRef = useRef<HTMLInputElement>(null);
	useEffect(() => {
		// The popup around it is open by now. The page stays where it is.
		if (focused) {
			fieldRef.current?.focus({ preventScroll: true });
		}
	}, [focused]);
	const save = () => {
		onSave(value);
	};
	return (
		<div className="baui-editor-prompt">
			<Input
				ref={fieldRef}
				aria-label={label}
				inputMode={inputMode}
				placeholder={placeholder}
				value={value}
				onChange={({ currentTarget }) => {
					setValue(currentTarget.value);
				}}
				onKeyDown={(event) => {
					answer(event, { Enter: save, Escape: onCancel });
				}}
			/>
			<Button variant="primary" onClick={save}>
				{saveLabel}
			</Button>
			{onRemove && (
				<IconButton aria-label={removeLabel} tip={removeLabel} variant="quiet" onClick={onRemove}>
					<Icon>
						<path d="M5 7h14M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
					</Icon>
				</IconButton>
			)}
		</div>
	);
};

export default EditorPrompt;
