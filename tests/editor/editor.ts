import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { afterEach, beforeEach, vi } from "vitest";

import { picture } from "@/shared/editor/pictures";

const area = { bottom: 40, height: 20, left: 30, right: 130, top: 20, width: 100, x: 30, y: 20 };

/** jsdom lays nothing out, so this says where the words are. */
export const fakeBrowser = () => {
	beforeEach(() => {
		const rect = { ...area, toJSON: () => area };
		Object.assign(Range.prototype, { getBoundingClientRect: () => rect, getClientRects: () => [rect] });
		Object.assign(document, { elementFromPoint: () => null });
	});
};

/** What people paste or drop. jsdom has no DataTransfer. */
export const transfer = (files: readonly File[]): DataTransfer => ({
	clearData: vi.fn(),
	dropEffect: "none",
	effectAllowed: "all",
	files: Object.assign([...files], { item: (place: number) => files[place] ?? null }),
	getData: () => "",
	items: Object.assign([], { add: vi.fn(), clear: vi.fn(), remove: vi.fn() }),
	setData: vi.fn(),
	setDragImage: vi.fn(),
	types: [],
});

const editors: Editor[] = [];
afterEach(() => {
	for (const editor of editors.splice(0)) {
		editor.destroy();
	}
});

/** An editor without its tools around it. */
export const makeEditor = (content: string) => {
	const element = document.body.appendChild(document.createElement("div"));
	const editor = new Editor({
		content,
		element,
		extensions: [
			StarterKit.configure({ link: { HTMLAttributes: { rel: null, target: null }, openOnClick: false } }),
			picture(),
		],
	});
	editors.push(editor);
	return editor;
};
