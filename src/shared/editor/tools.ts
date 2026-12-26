import type { ChainedCommands, Editor } from "@tiptap/core";

/** The names of the tools, which are also those of their labels. */
type ToolId =
	| "bold"
	| "bulletList"
	| "codeBlock"
	| "heading"
	| "italic"
	| "numberedList"
	| "quote"
	| "redo"
	| "strike"
	| "subheading"
	| "text"
	| "undo";

interface EditorCommand {
	id: ToolId;
	command: (chain: ChainedCommands) => ChainedCommands;
	/** Whether the caret stands in what the command makes. */
	isActive: (editor: Editor) => boolean;
}

export interface IconCommand extends EditorCommand {
	/** Only does something once, so its button is never pressed. */
	once?: boolean;
	/** The lines of its symbol. */
	path: string;
	/** What does the same together with Control, or Command on a Mac. */
	keys: string;
}

const never = () => false;
const isHeading = (editor: Editor) => editor.isActive("heading", { level: 2 });

/** What people do to a few words. */
export const marks: readonly IconCommand[] = [
	{
		id: "bold",
		path: "M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z",
		keys: "B",
		command: (chain) => chain.toggleBold(),
		isActive: (editor) => editor.isActive("bold"),
	},
	{
		id: "italic",
		path: "M10 5h8M6 19h8M14 5l-4 14",
		keys: "I",
		command: (chain) => chain.toggleItalic(),
		isActive: (editor) => editor.isActive("italic"),
	},
	{
		id: "strike",
		path: "M5 12h14M16 7.5C15.4 5.9 13.9 5 12 5c-2.3 0-4 1.2-4 3 0 1 .4 1.7 1 2.2M8 16.5c.6 1.6 2.1 2.5 4 2.5 2.3 0 4-1.2 4-3 0-.6-.1-1-.3-1.4",
		keys: "Shift+S",
		command: (chain) => chain.toggleStrike(),
		isActive: (editor) => editor.isActive("strike"),
	},
];

/** Turns a paragraph into a heading and back. */
export const title: IconCommand = {
	id: "heading",
	path: "M6 5v14M18 5v14M6 12h12",
	keys: "Alt+2",
	command: (chain) => chain.toggleHeading({ level: 2 }),
	isActive: isHeading,
};

/** The symbol of a link, which opens a field for its address. */
export const linkPath =
	"M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1";
export const linkKeys = "K";

/** What people do to whole paragraphs. */
export const blocks: readonly IconCommand[] = [
	{
		id: "bulletList",
		path: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
		keys: "Shift+8",
		command: (chain) => chain.toggleBulletList(),
		isActive: (editor) => editor.isActive("bulletList"),
	},
	{
		id: "numberedList",
		path: "M10 6h10M10 12h10M10 18h10M4 5l1.5-1v5M4 14.5c.3-1 2.5-1.2 2.5.3 0 1-2.5 1.7-2.5 3.2h2.6",
		keys: "Shift+7",
		command: (chain) => chain.toggleOrderedList(),
		isActive: (editor) => editor.isActive("orderedList"),
	},
	{
		id: "quote",
		path: "M9 7H5v5h4zm0 5c0 2.5-1 4-3 5M19 7h-4v5h4zm0 5c0 2.5-1 4-3 5",
		keys: "Shift+B",
		command: (chain) => chain.toggleBlockquote(),
		isActive: (editor) => editor.isActive("blockquote"),
	},
];

export const history: readonly IconCommand[] = [
	{
		id: "undo",
		path: "M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3",
		keys: "Z",
		once: true,
		command: (chain) => chain.undo(),
		isActive: never,
	},
	{
		id: "redo",
		path: "m16 5 4 4-4 4M20 9H10a5.5 5.5 0 0 0 0 11h3",
		keys: "Shift+Z",
		once: true,
		command: (chain) => chain.redo(),
		isActive: never,
	},
];

/** The styles of a paragraph. Plain text comes first, and stands for whatever is none of the others. */
export const styles: readonly EditorCommand[] = [
	{ id: "text", command: (chain) => chain.setParagraph(), isActive: never },
	{
		id: "heading",
		command: (chain) => chain.setHeading({ level: 2 }),
		isActive: isHeading,
	},
	{
		id: "subheading",
		command: (chain) => chain.setHeading({ level: 3 }),
		isActive: (editor) => editor.isActive("heading", { level: 3 }),
	},
	{
		id: "codeBlock",
		command: (chain) => chain.setCodeBlock(),
		isActive: (editor) => editor.isActive("codeBlock"),
	},
];

/** A line between two parts of the text. */
export const divider: Pick<EditorCommand, "command"> = { command: (chain) => chain.setHorizontalRule() };

/** Runs a command and puts the caret back into the text. */
export const run = (editor: Editor, { command }: Pick<EditorCommand, "command">) => {
	command(editor.chain().focus()).run();
};

/** Whether a command would change anything where the caret stands. */
export const can = (editor: Editor, { command }: Pick<EditorCommand, "command">) => command(editor.can().chain()).run();

/** Whether the text can hold a link where the caret stands. Code can't, and neither can a picture. */
export const canLink = (editor: Editor) => can(editor, { command: (chain) => chain.setLink({ href: "/" }) });
