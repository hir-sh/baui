import type { Editor } from "@tiptap/react";
import { type ReactElement, useId, useRef } from "react";

import IconButton from "@/components/actions/IconButton";
import Menu from "@/components/actions/Menu";
import MenuGroup from "@/components/actions/MenuGroup";
import MenuItem from "@/components/actions/MenuItem";
import Icon from "@/components/foundations/Icon";
import { divider, run } from "@/shared/editor/tools";
import type { RichTextLabels, RichTextTool } from "@/types/editor";

interface EditorInsertProps {
	editor: Editor;
	labels: RichTextLabels;
	/** The tools of the app that belong into this menu. */
	tools: readonly RichTextTool[];
	/** Takes the chosen pictures. Without it the menu offers none. */
	onPictures: ((files: File[]) => void) | undefined;
}

const Own = ({ editor, tools }: Pick<EditorInsertProps, "editor" | "tools">) =>
	tools.map((tool) => (
		<MenuItem
			key={tool.id}
			onClick={() => {
				tool.onSelect(editor);
			}}
		>
			{tool.icon}
			{tool.label}
		</MenuItem>
	));

/** The menu behind the plus: a picture, a dividing line and what the app adds. */
const EditorInsert = ({ editor, labels, onPictures, tools }: EditorInsertProps): ReactElement => {
	const id = useId();
	const filesRef = useRef<HTMLInputElement>(null);
	return (
		<>
			<IconButton
				aria-haspopup="menu"
				aria-label={labels.insert}
				popoverTarget={id}
				tip={labels.insert}
				variant="quiet"
			>
				<Icon>
					<path d="M12 5v14M5 12h14" />
				</Icon>
			</IconButton>
			<Menu aria-label={labels.insert} className="baui-editor-insert" id={id}>
				{onPictures && (
					<MenuItem onClick={() => filesRef.current?.click()}>
						<Icon>
							<path d="M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9h.01" />
						</Icon>
						{labels.picture}
					</MenuItem>
				)}
				<MenuItem
					onClick={() => {
						run(editor, divider);
					}}
				>
					<Icon>
						<path d="M4 12h16" />
					</Icon>
					{labels.divider}
				</MenuItem>
				{tools.length > 0 && (
					<MenuGroup>
						<Own editor={editor} tools={tools} />
					</MenuGroup>
				)}
			</Menu>
			<input
				ref={filesRef}
				accept="image/*"
				aria-label={labels.picture}
				type="file"
				hidden
				multiple
				onChange={({ currentTarget }) => {
					onPictures?.(Array.from(currentTarget.files ?? []));
					// Choosing the same file again counts as a change too.
					currentTarget.value = "";
				}}
			/>
		</>
	);
};

export default EditorInsert;
