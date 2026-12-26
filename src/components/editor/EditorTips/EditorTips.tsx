import { type Editor, isNodeSelection, useEditorState } from "@tiptap/react";
import { type ComponentProps, type ReactElement, useEffect, useState } from "react";

import Toolbar from "@/components/actions/Toolbar";
import EditorPopup from "@/components/editor/EditorPopup";
import EditorPrompt from "@/components/editor/EditorPrompt";
import EditorTools from "@/components/editor/EditorTools";
import { setLink } from "@/shared/editor/links";
import { marks, title } from "@/shared/editor/tools";
import type { RichTextLabels } from "@/types/editor";

interface EditorTipsProps {
	/** Whether people are in the text or its tools. */
	active: boolean;
	editor: Editor;
	labels: RichTextLabels;
	/** Whether the field for the address of a link is open. */
	linking: boolean;
	onLink: () => void;
	/** Closes that field again. */
	onLinked: () => void;
}

type Prompt = Pick<
	ComponentProps<typeof EditorPrompt>,
	"label" | "onCancel" | "onRemove" | "onSave" | "placeholder" | "start"
>;

// The attribute of a link or a picture as text.
const attribute = (attributes: Record<string, unknown>, name: string) => {
	const value = attributes[name];
	return typeof value === "string" ? value : "";
};

const selection = ({ editor }: { editor: Editor }) => {
	const { doc, selection: at } = editor.state;
	const node = isNodeSelection(at) ? at.node : undefined;
	return {
		// The next picture may take the place of one that is gone, so the place alone does not tell them apart.
		picture:
			node?.type.name === "image"
				? [at.from, attribute(node.attrs, "src"), attribute(node.attrs, "alt")].join(" ")
				: undefined,
		words: node === undefined && doc.textBetween(at.from, at.to).trim() !== "",
	};
};

// Browsers stop showing a selection once a field takes the focus, so the words to link are marked by hand.
const mark = (editor: Editor) => {
	const { from, to } = editor.state.selection;
	const [start, end] = [editor.view.domAtPos(from), editor.view.domAtPos(to)];
	const words = document.createRange();
	words.setStart(start.node, start.offset);
	words.setEnd(end.node, end.offset);
	CSS.highlights.set("baui-editor-link", new Highlight(words));
	return () => {
		CSS.highlights.delete("baui-editor-link");
	};
};

const linkPrompt = ({ editor, labels, onLinked }: EditorTipsProps): Prompt => ({
	label: labels.address,
	placeholder: labels.addressHint,
	start: attribute(editor.getAttributes("link"), "href"),
	onCancel: () => {
		editor.commands.focus();
		onLinked();
	},
	onRemove: editor.isActive("link")
		? () => {
				setLink(editor, "");
				onLinked();
			}
		: undefined,
	onSave: (address) => {
		setLink(editor, address);
		onLinked();
	},
});

const picturePrompt = ({ editor, labels }: EditorTipsProps, onRemoved: () => void): Prompt => ({
	label: labels.description,
	placeholder: labels.description,
	start: attribute(editor.getAttributes("image"), "alt"),
	onCancel: () => {
		editor.commands.focus();
	},
	onRemove: () => {
		editor.chain().focus().deleteSelection().run();
		onRemoved();
	},
	onSave: (alt) => {
		editor.chain().focus().updateAttributes("image", { alt }).run();
	},
});

/** What opens at the selection: a few tools for words, the address of a link or the description of a picture. */
const EditorTips = (props: EditorTipsProps): ReactElement => {
	const { active, editor, labels, linking, onLink } = props;
	const { picture, words } = useEditorState({ editor, selector: selection });
	const [removed, setRemoved] = useState(0);
	const countRemoved = () => {
		setRemoved(removed + 1);
	};
	useEffect(() => (linking && "highlights" in CSS ? mark(editor) : undefined), [editor, linking]);
	if (linking || picture !== undefined) {
		return (
			<EditorPopup editor={editor} open={linking || active}>
				<EditorPrompt
					key={linking ? "link" : `${String(removed)} ${String(picture)}`}
					{...(linking ? linkPrompt(props) : picturePrompt(props, countRemoved))}
					focused={linking}
					inputMode={linking ? "url" : undefined}
					removeLabel={labels.remove}
					saveLabel={labels.save}
				/>
			</EditorPopup>
		);
	}
	return (
		<EditorPopup className="baui-editor-tools" editor={editor} open={active && words}>
			<Toolbar aria-label={labels.selection}>
				<EditorTools editor={editor} labels={labels} tools={[...marks, title]} onLink={onLink} />
			</Toolbar>
		</EditorPopup>
	);
};

export default EditorTips;
