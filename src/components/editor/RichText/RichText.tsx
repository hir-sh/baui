import type { Extensions } from "@tiptap/react";
import {
	type ComponentPropsWithRef,
	type DOMAttributes,
	type FocusEvent,
	type ReactElement,
	type Ref,
	useCallback,
	useId,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";

import RichEditor from "@/components/editor/RichEditor";
import { useField } from "@/hooks/useField";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import { shareRef } from "@/shared/refs";
import type { RichTextLabels, RichTextTool } from "@/types/editor";

// What people do in the text never reaches the native field, so of its events only the browser's own check remains.
type RichTextProps = Omit<
	ComponentPropsWithRef<"textarea">,
	| Exclude<keyof DOMAttributes<HTMLTextAreaElement>, "onInvalid">
	| "autoFocus"
	| "cols"
	| "defaultValue"
	| "disabled"
	| "maxLength"
	| "minLength"
	| "readOnly"
	| "rows"
	| "value"
	| "wrap"
> & {
	/** The words of the toolbar and its fields, in the language of the page. */
	labels: RichTextLabels;
	/** The text as HTML when it keeps its own state. A form sends it under its name. */
	defaultValue?: string | undefined;
	/** The text as HTML when you control it. Pair with onValueChange, and hand back what that gives you. Other HTML starts the editor anew. */
	value?: string | undefined;
	/** Called with the HTML after each change. An empty text gives "". */
	onValueChange?: ((html: string) => void) | undefined;
	/** Called when the focus enters the editor, not when it moves between the text and its tools. */
	onFocus?: ((event: FocusEvent<HTMLDivElement>) => void) | undefined;
	/** Called when the focus leaves the editor with all its tools, such as to check the text then. */
	onBlur?: ((event: FocusEvent<HTMLDivElement>) => void) | undefined;
	/** Stores a picture that people choose, paste or drop, and returns its address, or undefined if that failed. Say then on the page what went wrong. Without it people can't add pictures. */
	onPicture?: ((file: File) => Promise<string | undefined>) | undefined;
	/** Tools of your app: buttons in the bar or entries behind the plus. */
	tools?: readonly RichTextTool[] | undefined;
	/** Tiptap extensions for blocks of your own, such as a product or a table. Without one the editor drops HTML that it does not know. */
	extensions?: Extensions | undefined;
};

const none: never[] = [];
const subscribe = () => () => undefined;

// The server and the first render in the browser draw the same field. The editor takes its place right after.
const useScripted = () =>
	useSyncExternalStore(
		subscribe,
		() => true,
		() => false,
	);

// The label of a Field names a control by its id, which only works for native ones. So the editor points back at it.
const nameOf = (field: HTMLTextAreaElement, id: string) =>
	Array.from(field.labels, (label, place) => {
		label.id ||= `${field.id || id}-label-${String(place)}`;
		return label.id;
	}).join(" ");

// The ids of the field's labels, and the ref that reads them.
const useNames = (ref: Ref<HTMLTextAreaElement> | undefined) => {
	const [named, setNamed] = useState("");
	const id = useId();
	const read = useCallback(
		(node: HTMLTextAreaElement) => {
			setNamed(nameOf(node, id));
			return shareRef(ref, node);
		},
		[id, ref],
	);
	return [named, read] as const;
};

// A label and the browser's own checks move the focus to the field that holds the value. It belongs into the text.
const forward = ({ currentTarget }: FocusEvent<HTMLElement>) => {
	currentTarget.parentElement
		?.querySelector<HTMLElement>('.baui-editor-source > textarea, :not([hidden]) > [role="textbox"]')
		?.focus();
};

// The focus moves between the text and its tools all the time. Only the way in and out concerns the app. A field that
// closes takes the focus with it, and the text gets it a moment later. That is no way in. An editor that starts anew
// loses the focus without a word, so the focus counts for its own round only.
const useCrossing = ({ onBlur, onFocus }: Pick<RichTextProps, "onBlur" | "onFocus">, round: number) => {
	const insideRef = useRef<number>(undefined);
	return {
		onBlur: (event: FocusEvent<HTMLDivElement>) => {
			if (!event.currentTarget.contains(event.relatedTarget)) {
				insideRef.current = undefined;
				onBlur?.(event);
			}
		},
		onFocus: (event: FocusEvent<HTMLDivElement>) => {
			if (insideRef.current !== round) {
				insideRef.current = round;
				onFocus?.(event);
			}
		},
	};
};

/** The HTML and how often the editor started anew, because something other than people's writing changed the text. */
const useHtml = ({
	defaultValue = "",
	onValueChange,
	value,
}: Pick<RichTextProps, "defaultValue" | "onValueChange" | "value">) => {
	const [text, setText] = useState({ html: value ?? defaultValue, round: 0 });
	const renew = (html: string) => {
		setText(({ round }) => ({ html, round: round + 1 }));
	};
	if (value !== undefined && value !== text.html) {
		renew(value);
	}
	return {
		...text,
		/** People changed the field itself, before the editor took its place. */
		enter: (html: string) => {
			renew(html);
			onValueChange?.(html);
		},
		reset: () => {
			renew(value ?? defaultValue);
		},
		write: (html: string) => {
			setText(({ round }) => ({ html, round }));
			onValueChange?.(html);
		},
	};
};

// What the native field says about itself, for the text that stands in for it.
const describe = (props: ComponentPropsWithRef<"textarea">, named: string, empty: boolean) => {
	const entries = {
		"aria-describedby": props["aria-describedby"],
		"aria-invalid": props["aria-invalid"],
		"aria-label": props["aria-label"],
		"aria-labelledby": props["aria-labelledby"] ?? (props["aria-label"] === undefined ? named : undefined),
		"aria-placeholder": empty ? props.placeholder : undefined,
		"aria-required": props.required,
		spellcheck: props.spellCheck === undefined ? undefined : String(props.spellCheck),
	};
	return Object.fromEntries(
		Object.entries(entries)
			.filter(([, value]) => filled(value))
			.map(([name, value]) => [name, String(value)]),
	);
};

/**
 * A text with headings, lists, links and pictures that people format while they write. The bar with all tools stays in
 * view, and the most common ones also appear at the selected words. It gives and takes plain HTML, and shows that HTML
 * to those who want to edit it. Until scripts run it is a field with the HTML.
 *
 * It comes from an entry of its own, and that entry needs Tiptap.
 *
 * @use A text that needs structure, such as an article, a product description or an email.
 * @instead Textarea for a note, a comment or anything without headings.
 * @instead ChatComposer to answer in a conversation.
 * @instead Prose to show the finished text.
 * @tip Give it a page or a wide panel, with the other facts in the `aside` of an AsideLayout.
 * @tip Show the text in Prose, so it looks the same to its readers.
 * @tip Clean the HTML on your server as well before you show it to others. A request can come from anywhere.
 * @tip Add what your app knows as `tools` and `extensions`, such as a product card or a signature.
 * @avoid A second toolbar. Your own tools belong into this one.
 */
const RichText = ({
	className,
	defaultValue,
	dir,
	extensions = none,
	labels,
	lang,
	onBlur,
	onFocus,
	onPicture,
	onValueChange,
	ref,
	style,
	tools = none,
	value,
	...props
}: RichTextProps): ReactElement => {
	const scripted = useScripted();
	const text = useHtml({ defaultValue, onValueChange, value });
	const crossing = useCrossing({ onBlur, onFocus }, text.round);
	const [named, read] = useNames(ref);
	const [, attach] = useField(read, text.reset);
	return (
		<div className={classes("baui-rich-text", className)} dir={dir} lang={lang} style={style} {...crossing}>
			<textarea
				{...props}
				ref={attach}
				aria-hidden={scripted || undefined}
				tabIndex={scripted ? -1 : undefined}
				value={text.html}
				onChange={({ currentTarget }) => {
					text.enter(currentTarget.value);
				}}
				onFocus={forward}
			/>
			{scripted && (
				<RichEditor
					key={text.round}
					attributes={describe(props, named, text.html === "")}
					content={text.html}
					extensions={extensions}
					labels={labels}
					tools={tools}
					onChange={(html) => {
						text.write(html);
					}}
					onPicture={onPicture}
				/>
			)}
		</div>
	);
};

export default RichText;
