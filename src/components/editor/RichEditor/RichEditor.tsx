import { type Editor, EditorContent, type Extensions, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { type FocusEvent, type PointerEvent, type ReactElement, useRef, useState } from "react";

import EditorBar from "@/components/editor/EditorBar";
import EditorSource from "@/components/editor/EditorSource";
import EditorTips from "@/components/editor/EditorTips";
import { formatHtml } from "@/shared/editor/html";
import { pickWord } from "@/shared/editor/links";
import { insertPictures, picture, picturesIn, type Upload } from "@/shared/editor/pictures";
import type { RichTextLabels, RichTextTool } from "@/types/editor";

interface RichEditorProps {
	/** What the text says about itself: its name, description and state. */
	attributes: Record<string, string>;
	/** The HTML it starts with. */
	content: string;
	extensions: Extensions;
	labels: RichTextLabels;
	tools: readonly RichTextTool[];
	onChange: (html: string) => void;
	onPicture: Upload | undefined;
}

// Made on demand, so an app that only imports the file runs none of it.
const kit = () => [
	StarterKit.configure({
		heading: { levels: [2, 3, 4] },
		// Underlined words look like a link.
		underline: false,
		link: { openOnClick: false, HTMLAttributes: { class: null, rel: null, target: null } },
		dropcursor: { class: "baui-editor-drop", color: false },
	}),
	picture(),
];

// An editor keeps an empty line at the end, so people can go on after a picture. It is no part of the text.
const htmlOf = (editor: Editor) => (editor.isEmpty ? "" : editor.getHTML().replace(/(?:<p><\/p>)+$/u, ""));

const useText = ({ attributes, content, extensions, onChange, onPicture }: RichEditorProps) => {
	const editorRef = useRef<Editor>(null);
	const [all] = useState(() => [...kit(), ...extensions]);
	const take = (data: DataTransfer | null, at?: number) => {
		const files = picturesIn(data);
		if (!editorRef.current || !onPicture || files.length === 0) {
			return false;
		}
		void insertPictures(editorRef.current, files, onPicture, at);
		return true;
	};
	return useEditor({
		content,
		extensions: all,
		injectCSS: false,
		// RichText draws it only in the browser. Tiptap would otherwise wait in every Next.js app, and complain there.
		immediatelyRender: true,
		editorProps: {
			attributes: {
				...attributes,
				class: "baui-prose baui-editor-text",
				role: "textbox",
				"aria-multiline": "true",
			},
			handlePaste: (_view, event) => take(event.clipboardData),
			handleDrop: (view, event, _slice, moved) =>
				!moved && take(event.dataTransfer, view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos),
		},
		onBeforeCreate: ({ editor }) => {
			editorRef.current = editor;
		},
		onUpdate: ({ editor }) => {
			onChange(htmlOf(editor));
		},
	});
};

// People may look up an address in another window meanwhile. The page then keeps its focus, and so the field stays open.
const leaves = ({ currentTarget, relatedTarget, target }: FocusEvent) =>
	target !== document.activeElement && !currentTarget.contains(relatedTarget);

// Whether people are in the editor, and whether they are writing the address of a link.
const usePlace = (editor: Editor) => {
	const [active, setActive] = useState(false);
	const [linking, setLinking] = useState(false);
	const [pressed, setPressed] = useState(false);
	return {
		// What opens at the words waits until the pointer has let go of them.
		active: active && !pressed,
		linking,
		openLink: () => {
			pickWord(editor);
			setLinking(true);
		},
		closeLink: () => {
			setLinking(false);
		},
		events: {
			onBlur: (event: FocusEvent) => {
				if (leaves(event)) {
					setActive(false);
					setLinking(false);
				}
			},
			onFocus: ({ target }: FocusEvent) => {
				setActive(true);
				// Back in the text, nobody is writing an address any more.
				setLinking(linking && target !== editor.view.dom);
			},
			onPointerDown: ({ target }: PointerEvent) => {
				setPressed(target instanceof Element && editor.view.dom.contains(target));
				const end = new AbortController();
				for (const name of ["pointerup", "pointercancel"]) {
					window.addEventListener(
						name,
						() => {
							setPressed(false);
							end.abort();
						},
						{ signal: end.signal },
					);
				}
			},
		},
	};
};

/** The editor itself, once scripts run: the bar, the text or its HTML, and what opens at the selected words. */
const RichEditor = (props: RichEditorProps): ReactElement => {
	const { attributes, labels, onPicture, tools } = props;
	const editor = useText(props);
	const [source, setSource] = useState<string>();
	const { active, closeLink, events, linking, openLink } = usePlace(editor);
	return (
		<div
			className="baui-editor"
			role="presentation"
			{...events}
			onKeyDown={(event) => {
				if ((event.ctrlKey || event.metaKey) && event.key === "k" && source === undefined) {
					event.preventDefault();
					openLink();
				}
			}}
		>
			<EditorBar
				editor={editor}
				labels={labels}
				source={source !== undefined}
				tools={tools}
				onLink={openLink}
				onPictures={onPicture && ((files) => void insertPictures(editor, files, onPicture))}
				onSource={() => {
					setSource(source === undefined ? formatHtml(htmlOf(editor)) : undefined);
				}}
			/>
			<EditorContent className="baui-editor-page" editor={editor} hidden={source !== undefined} />
			{source === undefined ? (
				<EditorTips
					active={active}
					editor={editor}
					labels={labels}
					linking={linking}
					onLink={openLink}
					onLinked={closeLink}
				/>
			) : (
				<EditorSource
					describedBy={attributes["aria-describedby"]}
					label={labels.html}
					value={source}
					onChange={(next) => {
						setSource(next);
						// The text takes what it knows, so nothing else gets into the page.
						editor.commands.setContent(next);
					}}
				/>
			)}
		</div>
	);
};

export default RichEditor;
