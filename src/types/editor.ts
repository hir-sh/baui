import type { Editor } from "@tiptap/react";
import type { ReactNode } from "react";

/** The words of a RichText, in the language of the page. */
export interface RichTextLabels {
	/** Names the bar with all tools, such as "Formatting". */
	toolbar: string;
	/** Names the few tools at the selected text, such as "Selected text". */
	selection: string;
	/** Names the choice between text, headings and code, such as "Text style". */
	style: string;
	text: string;
	heading: string;
	subheading: string;
	codeBlock: string;
	bold: string;
	italic: string;
	strike: string;
	link: string;
	bulletList: string;
	numberedList: string;
	quote: string;
	/** Names the menu behind the plus. */
	insert: string;
	picture: string;
	/** The line between two parts of the text. */
	divider: string;
	undo: string;
	redo: string;
	/** The button that shows the HTML instead of the text, and back. */
	html: string;
	/** Stands in place of the tools while the HTML shows, such as "You are editing the HTML". */
	htmlHint: string;
	/** Names the field for the address of a link. */
	address: string;
	/** An example in that field, such as "example.com/page". */
	addressHint: string;
	/** Names the field that says what a selected picture shows, for people who do not see it. */
	description: string;
	save: string;
	/** Takes the link off, or the selected picture out. */
	remove: string;
}

/** A tool of your app in the toolbar of a RichText. */
export interface RichTextTool {
	/** Tells the tools apart. */
	id: string;
	/** What it does, in the language of the page. */
	label: string;
	/** An Icon. */
	icon: ReactNode;
	/** "bar", the default, gives it a button of its own. "insert" lists it in the menu behind the plus. */
	place?: "bar" | "insert" | undefined;
	/** Runs on a press, with Tiptap's editor, such as (editor) => editor.chain().focus().insertContent("…").run(). */
	onSelect: (editor: Editor) => void;
	/** Whether the caret stands in what the tool makes, which shows its button as pressed. */
	isActive?: ((editor: Editor) => boolean) | undefined;
}
