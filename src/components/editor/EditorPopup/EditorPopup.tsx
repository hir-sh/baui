import { type Editor, isNodeSelection, posToDOMRect, useEditorState } from "@tiptap/react";
import { type ReactElement, type ReactNode, useLayoutEffect, useRef } from "react";

import Popup from "@/components/feedback/Popup";
import { classes } from "@/shared/classes";

interface EditorPopupProps {
	children: ReactNode;
	className?: string | undefined;
	editor: Editor;
	open: boolean;
}

// The box around the selected words, or around a selected picture.
const selected = ({ state: { selection }, view }: Editor) => {
	const node = isNodeSelection(selection) ? view.nodeDOM(selection.from) : null;
	return node instanceof Element ? node.getBoundingClientRect() : posToDOMRect(view, selection.from, selection.to);
};

/**
 * What opens at the selected text. CSS can't anchor to a selection, so an empty box takes its place in the text. From
 * there on CSS keeps the popup beside it and on the screen.
 */
const EditorPopup = ({ children, className, editor, open }: EditorPopupProps): ReactElement => {
	const markRef = useRef<HTMLSpanElement>(null);
	// Every change of the text can move the selection.
	useEditorState({ editor, selector: ({ transactionNumber }) => transactionNumber });
	useLayoutEffect(() => {
		const box = markRef.current;
		const around = box?.parentElement;
		if (open && box && around) {
			const frame = around.getBoundingClientRect();
			const bar = around.querySelector(".baui-editor-bar")?.getBoundingClientRect();
			const { height, left, top, width } = selected(editor);
			Object.assign(box.style, {
				left: `${String(left - frame.left)}px`,
				top: `${String(top - frame.top)}px`,
				width: `${String(width)}px`,
				height: `${String(height)}px`,
			});
			// The popup is a little lower than the bar with its margins, so this much room is enough above the words.
			box.toggleAttribute("data-below", bar !== undefined && top - bar.bottom < bar.height);
		}
	});
	return (
		<>
			<span ref={markRef} className="baui-editor-mark" />
			<Popup as="div" className={classes("baui-editor-popup", className)} open={open} popover="manual">
				{open && children}
			</Popup>
		</>
	);
};

export default EditorPopup;
