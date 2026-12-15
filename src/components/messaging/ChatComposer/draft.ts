import {
	type ComponentPropsWithRef,
	type CompositionEvent,
	type InputEvent,
	type KeyboardEvent,
	type ReactNode,
	useId,
	useRef,
	useState,
} from "react";

export type Field = ComponentPropsWithRef<"textarea"> & { name: string };

const size = (value: Field["value"]) => String(value ?? "").length;

const isSubmit = (element: Element): element is HTMLButtonElement | HTMLInputElement =>
	(element instanceof HTMLButtonElement || element instanceof HTMLInputElement) && element.type === "submit";

/** Submit like Enter in a single-line field: through the first send button, and not while it is disabled. */
const submitOnEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => {
	const { form } = event.currentTarget;
	if (
		form === null ||
		event.defaultPrevented ||
		event.key !== "Enter" ||
		event.shiftKey ||
		event.nativeEvent.isComposing
	) {
		return;
	}
	event.preventDefault();
	const submitter = Array.from(form.elements).find(isSubmit);
	if (submitter?.matches(":disabled") !== true) {
		form.requestSubmit(submitter);
	}
};

/** Wire the reply field: a stable id, Enter to submit and the draft length for a remaining count. */
export const useDraft = (field: Field, enterSubmits: boolean) => {
	const fallbackId = useId();
	const [typed, setTyped] = useState(() => size(field.defaultValue));
	// Safari sends the Enter that confirms an IME composition after compositionend, before its keyup.
	const confirmingRef = useRef(false);
	const { defaultValue, enterKeyHint, id = fallbackId, onCompositionEnd, onInput, onKeyDown, onKeyUp, value } = field;
	return {
		id,
		length: value === undefined ? typed : size(value),
		reset: () => {
			setTyped(size(defaultValue));
		},
		events: {
			enterKeyHint: enterKeyHint ?? (enterSubmits ? ("send" as const) : undefined),
			onInput: (event: InputEvent<HTMLTextAreaElement>) => {
				setTyped(event.currentTarget.value.length);
				onInput?.(event);
			},
			onCompositionEnd: (event: CompositionEvent<HTMLTextAreaElement>) => {
				confirmingRef.current = true;
				onCompositionEnd?.(event);
			},
			onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => {
				onKeyDown?.(event);
				if (enterSubmits && !confirmingRef.current) {
					submitOnEnter(event);
				}
			},
			onKeyUp: (event: KeyboardEvent<HTMLTextAreaElement>) => {
				confirmingRef.current = false;
				onKeyUp?.(event);
			},
		},
	};
};

const shown = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== "";

/** Link the hint and the remaining count to the field after any description it already has. */
export const noteIds = (id: string, hint: ReactNode, left: ReactNode, own?: string) => {
	const hintId = shown(hint) ? `${id}-hint` : undefined;
	const leftId = shown(left) ? `${id}-left` : undefined;
	return { hintId, leftId, describedBy: [own, hintId, leftId].filter(Boolean).join(" ") || undefined };
};
