import type { Editor } from "@tiptap/core";
// Adds the types of the link commands.
import type {} from "@tiptap/starter-kit";

// Anything else is the name of a website, which people write without its https.
const complete = /^(?:https?:|mailto:|tel:|sms:|[#/?.])/iu;
const mail = /^[^\s@/]+@[^\s@/]+$/u;

/** The address that people mean by what they typed: "example.com" is a website and "me@example.com" a mailbox. */
export const linkAddress = (typed: string) => {
	const address = typed.trim();
	if (address === "" || complete.test(address)) {
		return address;
	}
	return `${mail.test(address) ? "mailto:" : "https://"}${address}`;
};

/** Where the word around a place in a text starts and ends. Between two spaces both are that place. */
export const wordAt = (text: string, place: number) => {
	const start = text.slice(0, place).search(/\S*$/u);
	const end = place + text.slice(place).search(/\s|$/u);
	return [start, end] as const;
};

/** Selects the word around the caret, unless words are selected or the caret stands in a link or between two blocks. */
export const pickWord = (editor: Editor) => {
	const { $from, empty } = editor.state.selection;
	if (!empty || !$from.parent.isTextblock || editor.isActive("link")) {
		return;
	}
	// A line break within the text counts as one character, as it does in the text of the editor.
	const text = $from.parent.textBetween(0, $from.parent.content.size, undefined, " ");
	const [from, to] = wordAt(text, $from.parentOffset);
	editor.commands.setTextSelection({ from: $from.start() + from, to: $from.start() + to });
};

/** Links the selected words. Without any, the address itself becomes the text. An empty address takes the link off. */
export const setLink = (editor: Editor, typed: string) => {
	const href = linkAddress(typed);
	const chain = editor.chain().focus().extendMarkRange("link");
	if (href === "") {
		chain.unsetLink().run();
	} else if (editor.state.selection.empty && !editor.isActive("link")) {
		chain.insertContent({ type: "text", text: typed.trim(), marks: [{ type: "link", attrs: { href } }] }).run();
	} else {
		chain.setLink({ href }).run();
	}
};
