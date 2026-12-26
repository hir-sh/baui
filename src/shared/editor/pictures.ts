import { type Editor, type EditorEvents, mergeAttributes, Node } from "@tiptap/core";

const plain = (names: readonly string[]) => Object.fromEntries(names.map((name) => [name, { default: null }]));

/** A picture on a line of its own, as plain HTML. */
export const picture = () =>
	Node.create({
		name: "image",
		group: "block",
		draggable: true,
		addAttributes: () => ({ ...plain(["src", "title", "width", "height"]), alt: { default: "" } }),
		parseHTML: () => [{ tag: "img[src]" }],
		renderHTML: ({ HTMLAttributes }) => ["img", mergeAttributes(HTMLAttributes)],
	});

/** The pictures among what people paste or drop. */
export const picturesIn = (data: DataTransfer | null) =>
	Array.from(data?.files ?? []).filter(({ type }) => type.startsWith("image/"));

/** Whether text comes along. The names of copied files are none: some systems add them. */
export const hasWords = (data: DataTransfer | null) => {
	const names = new Set(Array.from(data?.files ?? [], ({ name }) => name));
	const lines = data?.getData("text/plain").split(/[\r\n]+/u) ?? [];
	return lines.some((line) => line !== "" && !names.has(line));
};

export type Upload = (file: File) => Promise<string | undefined>;

// Puts a picture into the text and selects it.
const insertPicture = (editor: Editor, src: string, at: number) => {
	const { doc } = editor.state;
	const place = Math.min(at, doc.content.size);
	editor.chain().focus().insertContentAt(place, { type: "image", attrs: { src } }).run();
	// It takes the place of an empty line, or parts the line in two. Between two blocks it starts right at that place.
	const from = doc.resolve(place).parent.isTextblock ? place - 1 : place;
	let found = false;
	editor.state.doc.descendants((node, position) => {
		if (!found && position >= from && node.attrs["src"] === src) {
			found = editor.commands.setNodeSelection(position);
		}
	});
};

/** Uploads pictures one after another and puts each into the text, selected, so its description comes next. */
export const insertPictures = async (editor: Editor, files: readonly File[], upload: Upload, at?: number) => {
	let next = at;
	// People may go on writing during an upload, which moves the place.
	const follow = ({ transaction }: EditorEvents["transaction"]) => {
		next = next === undefined ? undefined : transaction.mapping.map(next);
	};
	editor.on("transaction", follow);
	try {
		for (const file of files) {
			const src = await upload(file);
			if (editor.isDestroyed) {
				return;
			}
			if (src !== undefined) {
				insertPicture(editor, src, next ?? editor.state.selection.to);
				// The others of the same drop follow this one.
				next = at === undefined ? undefined : editor.state.selection.to;
			}
		}
	} finally {
		editor.off("transaction", follow);
	}
};
