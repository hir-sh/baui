import {
	type ComponentPropsWithRef,
	type InputEvent,
	type KeyboardEvent,
	useCallback,
	useId,
	useRef,
	useState,
} from "react";

export type Field = ComponentPropsWithRef<"textarea"> & { name: string };

const size = (value: Field["value"]) => String(value ?? "").length;

const isSubmit = (element: Element): element is HTMLButtonElement | HTMLInputElement =>
	(element instanceof HTMLButtonElement || element instanceof HTMLInputElement) && element.type === "submit";

/** The form of the reply field, when the event comes from that field and not from an attachment. */
const replyForm = (target: EventTarget | null, fieldId: string) =>
	target instanceof HTMLTextAreaElement && target.id === fieldId ? target.form : null;

/**
 * Submit a line break typed with Enter in the reply field, like Enter in a single-line field: through the
 * first send button, and not while it is disabled. The Enter that confirms composed text never inserts one.
 */
const submitLineBreak = (event: globalThis.InputEvent, fieldId: string, shift: boolean) => {
	const form = replyForm(event.target, fieldId);
	if (form === null || event.inputType !== "insertLineBreak" || event.isComposing || shift) {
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
	// A line break carries no modifier keys, so remember whether Shift was held for it.
	const shiftRef = useRef(false);
	const { defaultValue, enterKeyHint, id = fallbackId, onInput, onKeyDown, value } = field;
	const listen = useCallback(
		(body: HTMLElement | null) => {
			// Without a cleanup to return, React calls this with null when the field goes away.
			if (!enterSubmits || body === null) {
				return undefined;
			}
			const lineBreak = (event: globalThis.InputEvent) => {
				submitLineBreak(event, id, shiftRef.current);
			};
			body.addEventListener("beforeinput", lineBreak);
			return () => {
				body.removeEventListener("beforeinput", lineBreak);
			};
		},
		[enterSubmits, id],
	);
	return {
		id,
		length: value === undefined ? typed : size(value),
		listen,
		reset: () => {
			setTyped(size(defaultValue));
		},
		fieldProps: {
			enterKeyHint: enterKeyHint ?? (enterSubmits ? ("send" as const) : undefined),
			onInput: (event: InputEvent<HTMLTextAreaElement>) => {
				setTyped(event.currentTarget.value.length);
				onInput?.(event);
			},
			onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => {
				shiftRef.current = event.shiftKey;
				onKeyDown?.(event);
			},
		},
	};
};
