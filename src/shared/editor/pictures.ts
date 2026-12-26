import { type Editor, mergeAttributes, Node } from "@tiptap/core";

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

export type Upload = (file: File) => Promise<string | undefined>;

/** Uploads pictures one after another and puts each into the text, selected, so its description comes next. */
export const insertPictures = async (editor: Editor, files: readonly File[], upload: Upload, at?: number) => {
	let next = at;
	for (const file of files) {
		const src = await upload(file);
		if (editor.isDestroyed) {
			return;
		}
		if (src === undefined) {
			continue;
		}
		const { doc, selection } = editor.state;
		// People may have gone on writing, so the place can lie behind the end by now.
		const place = Math.min(next ?? selection.to, doc.content.size);
		editor.chain().focus().insertContentAt(place, { type: "image", attrs: { src } }).run();
		// It takes the place of an empty line, or parts the line in two, so it starts right around that place.
		let found = false;
		editor.state.doc.descendants((node, position) => {
			if (!found && position >= place - 1 && node.attrs["src"] === src) {
				found = editor.commands.setNodeSelection(position);
			}
		});
		// The others of the same drop follow this one.
		next = at === undefined ? undefined : editor.state.selection.to;
	}
};
