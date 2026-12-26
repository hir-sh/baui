// Short examples that `baui-catalog show <Name>` prints. Text that people format while they write.
import { Icon } from "baui";
import { RichText, type RichTextLabels, type RichTextTool } from "baui/editor";
import { useState } from "react";

// Every word comes from your app, so translate these once and share them.
const labels: RichTextLabels = {
	toolbar: "Formatting",
	selection: "Selected text",
	style: "Text style",
	text: "Text",
	heading: "Heading",
	subheading: "Subheading",
	codeBlock: "Code block",
	bold: "Bold",
	italic: "Italic",
	strike: "Strikethrough",
	link: "Link",
	bulletList: "Bullet list",
	numberedList: "Numbered list",
	quote: "Quote",
	insert: "Insert",
	picture: "Picture",
	divider: "Dividing line",
	undo: "Undo",
	redo: "Redo",
	html: "HTML",
	htmlHint: "You are editing the HTML.",
	address: "Address of the link",
	addressHint: "example.com/page",
	description: "What the picture shows",
	save: "Save",
	remove: "Remove",
};

// A tool of your app. It gets Tiptap's editor, so everything that Tiptap can do is open to it.
const signature: RichTextTool = {
	id: "signature",
	label: "Signature",
	icon: (
		<Icon>
			<path d="M4 17c4 0 5-11 8-11s-2 11 1 11 3-4 7-4" />
		</Icon>
	),
	place: "insert",
	onSelect: (editor) => {
		editor.chain().focus().insertContent("<p>Warm regards, your team at the shop</p>").run();
	},
};

// Send the file to your server and return its address, or undefined after you told people that it failed.
const store = async (file: File) => {
	const response = await fetch("/api/pictures", { body: file, method: "POST" });
	return response.ok ? response.text() : undefined;
};

export const RichTextExample = () => {
	const [html, setHtml] = useState("<p>A chair for long evenings, made of <strong>smoked oak</strong>.</p>");
	return (
		<RichText
			aria-label="Description of the chair"
			labels={labels}
			name="description"
			placeholder="What makes it special?"
			tools={[signature]}
			value={html}
			onPicture={store}
			onValueChange={setHtml}
		/>
	);
};

export { labels };
