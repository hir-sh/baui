import { fireEvent, render, screen } from "@testing-library/react";
import type { Editor } from "@tiptap/react";
import type { ComponentProps } from "react";
import { vi } from "vitest";

import RichEditor from "@/components/editor/RichEditor";

import { labels } from "./labels";

/** Shows the editor and hands out Tiptap's own, the way a tool of the app gets it. */
export const showEditor = (content: string, props: Partial<ComponentProps<typeof RichEditor>> = {}) => {
	const onChange = vi.fn();
	const got: { editor?: Editor } = {};
	const probe = {
		icon: <i />,
		id: "probe",
		label: "Probe",
		onSelect: (editor: Editor) => {
			got.editor = editor;
		},
	};
	render(
		<>
			<RichEditor
				attributes={{ "aria-label": "Body" }}
				content={content}
				extensions={[]}
				labels={labels}
				tools={[probe]}
				onChange={onChange}
				onPicture={undefined}
				{...props}
			/>
			<button type="button">Elsewhere</button>
		</>,
	);
	fireEvent.click(screen.getByRole("button", { name: "Probe" }));
	if (!got.editor) {
		throw new Error("The tool got no editor");
	}
	return { editor: got.editor, onChange, text: screen.getByRole("textbox", { name: "Body" }) };
};
