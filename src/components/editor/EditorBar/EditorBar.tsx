import { type Editor, useEditorState } from "@tiptap/react";
import type { ReactElement } from "react";

import Button from "@/components/actions/Button";
import Toolbar from "@/components/actions/Toolbar";
import EditorInsert from "@/components/editor/EditorInsert";
import EditorStyles from "@/components/editor/EditorStyles";
import EditorTool from "@/components/editor/EditorTool";
import EditorTools from "@/components/editor/EditorTools";
import Icon from "@/components/foundations/Icon";
import { blocks, history, marks } from "@/shared/editor/tools";
import type { RichTextLabels, RichTextTool } from "@/types/editor";

interface EditorBarProps {
	editor: Editor;
	labels: RichTextLabels;
	/** Whether the HTML shows instead of the text. */
	source: boolean;
	tools: readonly RichTextTool[];
	onLink: () => void;
	onPictures: ((files: File[]) => void) | undefined;
	onSource: () => void;
}

// The app's own buttons in the bar.
const Own = ({ editor, tools }: Pick<EditorBarProps, "editor" | "tools">) => {
	const active = useEditorState({
		editor,
		selector: (now) => tools.filter(({ isActive }) => isActive?.(now.editor) === true).map(({ id }) => id),
	});
	return tools.map((tool) => (
		<EditorTool
			key={tool.id}
			icon={tool.icon}
			label={tool.label}
			pressed={tool.isActive && active.includes(tool.id)}
			onPress={() => {
				tool.onSelect(editor);
			}}
		/>
	));
};

/** The bar with every tool. It stays in view while people scroll through a long text. */
const EditorBar = ({ editor, labels, onLink, onPictures, onSource, source, tools }: EditorBarProps): ReactElement => (
	<div className="baui-editor-bar">
		<Toolbar aria-label={labels.toolbar} className="baui-scroll-fade">
			{source ? (
				<span className="baui-editor-hint">{labels.htmlHint}</span>
			) : (
				<>
					<EditorStyles editor={editor} labels={labels} />
					<EditorTools editor={editor} labels={labels} tools={marks} onLink={onLink} />
					<EditorTools editor={editor} labels={labels} tools={blocks}>
						<Own editor={editor} tools={tools.filter(({ place }) => place !== "insert")} />
						<EditorInsert
							editor={editor}
							labels={labels}
							tools={tools.filter(({ place }) => place === "insert")}
							onPictures={onPictures}
						/>
					</EditorTools>
					<EditorTools editor={editor} labels={labels} tools={history} />
				</>
			)}
			<Button
				aria-pressed={source}
				className="baui-editor-tool baui-editor-view"
				startIcon={
					<Icon>
						<path d="m8 7-5 5 5 5M16 7l5 5-5 5" />
					</Icon>
				}
				variant="quiet"
				onClick={onSource}
			>
				<span>{labels.html}</span>
			</Button>
		</Toolbar>
	</div>
);

export default EditorBar;
