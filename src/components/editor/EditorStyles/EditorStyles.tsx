import { type Editor, useEditorState } from "@tiptap/react";
import { type ReactElement, useId } from "react";

import Button from "@/components/actions/Button";
import Menu from "@/components/actions/Menu";
import MenuGroup from "@/components/actions/MenuGroup";
import { run, styles } from "@/shared/editor/tools";
import type { RichTextLabels } from "@/types/editor";

interface EditorStylesProps {
	editor: Editor;
	labels: RichTextLabels;
}

/** The menu with text, headings and code. Its button says which of them the caret stands in. */
const EditorStyles = ({ editor, labels }: EditorStylesProps): ReactElement => {
	const id = useId();
	const current = useEditorState({
		editor,
		selector: (state) => styles.find(({ isActive }) => isActive(state.editor))?.id ?? "text",
	});
	return (
		<>
			<Button aria-haspopup="menu" className="baui-editor-style" popoverTarget={id} variant="quiet">
				{labels[current]}
				<span aria-hidden="true" className="baui-chevron" />
			</Button>
			<Menu aria-label={labels.style} id={id}>
				<MenuGroup
					aria-label={labels.style}
					options={styles.map((style) => ({
						value: style.id,
						label: <span data-style={style.id}>{labels[style.id]}</span>,
					}))}
					value={current}
					onValueChange={(next) => {
						styles
							.filter((style) => style.id === next)
							.forEach((style) => {
								run(editor, style);
							});
					}}
				/>
			</Menu>
		</>
	);
};

export default EditorStyles;
