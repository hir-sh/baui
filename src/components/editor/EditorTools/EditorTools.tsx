import { type Editor, useEditorState } from "@tiptap/react";
import type { ReactElement, ReactNode } from "react";

import EditorTool from "@/components/editor/EditorTool";
import { can, canLink, type IconCommand, linkKeys, linkPath, run } from "@/shared/editor/tools";
import type { RichTextLabels } from "@/types/editor";

interface EditorToolsProps {
	/** More tools of the same kind, after these. */
	children?: ReactNode;
	editor: Editor;
	labels: RichTextLabels;
	tools: readonly IconCommand[];
	/** Opens the field for an address. With it the group ends on the tool for links. */
	onLink?: (() => void) | undefined;
}

/** Tools that belong together. Each shows whether the caret stands in what it makes, and rests where it can't work. */
const EditorTools = ({ children, editor, labels, onLink, tools }: EditorToolsProps): ReactElement => {
	const state = useEditorState({
		editor,
		selector: (now) => ({
			active: tools.filter(({ isActive }) => isActive(now.editor)).map(({ id }) => id),
			link: now.editor.isActive("link"),
			linkable: canLink(now.editor),
			possible: tools.filter((tool) => can(now.editor, tool)).map(({ id }) => id),
		}),
	});
	return (
		<div className="baui-editor-group">
			{tools.map((tool) => (
				<EditorTool
					key={tool.id}
					disabled={!state.possible.includes(tool.id)}
					icon={tool.path}
					keys={tool.keys}
					label={labels[tool.id]}
					pressed={tool.once === true ? undefined : state.active.includes(tool.id)}
					onPress={() => {
						run(editor, tool);
					}}
				/>
			))}
			{onLink && (
				<EditorTool
					disabled={!state.linkable}
					icon={linkPath}
					keys={linkKeys}
					label={labels.link}
					pressed={state.link}
					onPress={onLink}
				/>
			)}
			{children}
		</div>
	);
};

export default EditorTools;
