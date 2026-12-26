import { act, fireEvent, render, screen } from "@testing-library/react";
import { fakeBrowser } from "@tests/editor/editor";
import { labels } from "@tests/editor/labels";
import type { Editor } from "@tiptap/react";
import { type ComponentProps, createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";

import Field from "@/components/forms/Field";

import RichText from "./RichText";

fakeBrowser();

type Props = Partial<ComponentProps<typeof RichText>>;

const probe = (got: { editor?: Editor }) => ({
	icon: <i />,
	id: "probe",
	label: "Probe",
	onSelect: (editor: Editor) => {
		got.editor = editor;
	},
});

const got: { editor?: Editor } = {};
const tools = [probe(got)];

const current = () => {
	fireEvent.click(screen.getByRole("button", { name: "Probe" }));
	if (!got.editor) {
		throw new Error("The tool got no editor");
	}
	return got.editor;
};

const write = (html: string) => {
	const editor = current();
	act(() => {
		editor.commands.setContent(html);
	});
};

const show = (props: Props = {}) => {
	const ref = createRef<HTMLTextAreaElement>();
	const view = render(<RichText ref={ref} aria-label="Body" labels={labels} tools={tools} {...props} />);
	if (!ref.current) {
		throw new Error("The ref got no field");
	}
	return { ...view, field: ref.current, text: screen.getByRole("textbox", { name: "Body" }) };
};

it("is a field with the HTML until scripts run, and then an editor in its place", () => {
	const onValueChange = vi.fn();
	const page = (
		<RichText
			aria-label="Body"
			defaultValue="<p>One</p>"
			labels={labels}
			name="body"
			placeholder="Write"
			onValueChange={onValueChange}
		/>
	);
	const container = document.body.appendChild(document.createElement("div"));
	container.innerHTML = renderToString(page);
	const field = screen.getByRole("textbox", { name: "Body" });
	expect(field.tagName).toBe("TEXTAREA");
	expect(field).toHaveValue("<p>One</p>");
	expect(field).toHaveAttribute("placeholder", "Write");
	expect(field).not.toHaveAttribute("tabindex");
	expect(field).not.toHaveAttribute("aria-hidden");
	expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
	const onRecoverableError = vi.fn();
	render(page, { container, hydrate: true, onRecoverableError });
	expect(field).toHaveAttribute("aria-hidden", "true");
	expect(field).toHaveAttribute("tabindex", "-1");
	expect(screen.getByRole("textbox", { name: "Body" })).toHaveTextContent("One");
	expect(screen.getByRole("toolbar")).toBeInTheDocument();
	expect(onRecoverableError).not.toHaveBeenCalled();
	// What people changed in the field just before arrives in the editor.
	fireEvent.change(field, { target: { value: "<p>Two</p>" } });
	expect(screen.getByRole("textbox", { name: "Body" })).toHaveTextContent("Two");
	expect(onValueChange).toHaveBeenCalledExactlyOnceWith("<p>Two</p>");
});

it("puts the look on its frame, and everything else on the native field", () => {
	const { container, field, text } = show({
		className: "own",
		dir: "rtl",
		id: "body",
		lang: "ar",
		name: "body",
		required: true,
		style: { color: "red" },
	});
	const frame = container.firstElementChild;
	expect(frame).toHaveClass("baui-rich-text", "own");
	expect(frame).toHaveAttribute("dir", "rtl");
	expect(frame).toHaveAttribute("lang", "ar");
	expect(frame).toHaveStyle({ color: "rgb(255, 0, 0)" });
	expect(field).toHaveAttribute("id", "body");
	expect(field).toHaveAttribute("name", "body");
	expect(field).toBeRequired();
	expect(field).not.toHaveAttribute("dir");
	expect(text).toHaveAttribute("aria-required", "true");
	expect(text).not.toHaveAttribute("aria-labelledby");
	expect(text).not.toHaveAttribute("aria-invalid");
	expect(text).not.toHaveAttribute("aria-describedby");
});

it("takes its name, help and error from a Field", () => {
	const { container } = render(
		<Field error="Write a text" help="For the overview" label="Short version">
			{(control) => <RichText {...control} labels={labels} />}
		</Field>,
	);
	const text = screen.getByRole("textbox", { name: "Short version" });
	expect(text).toHaveAttribute("aria-invalid", "true");
	expect(text).toHaveAccessibleDescription(/Write a text/u);
	const field = container.querySelector("textarea");
	const label = container.querySelector("label");
	expect(label?.id).toBe(`${field?.id ?? ""}-label-0`);
});

it("keeps the id that a label has, and takes the name of several", () => {
	render(
		<>
			<label htmlFor="body" id="first">
				Article
			</label>
			<label htmlFor="body">in English</label>
			<RichText id="body" labels={labels} />
		</>,
	);
	expect(screen.getByRole("textbox", { name: "Article in English" })).toHaveAttribute(
		"aria-labelledby",
		"first body-label-1",
	);
});

it("prefers the name that it is given to its label, and hands its field to a new ref", () => {
	const [first, second] = [vi.fn(), vi.fn()];
	const page = (ref: (node: HTMLTextAreaElement | null) => void) => (
		<>
			<label htmlFor="body">Article</label>
			<RichText ref={ref} aria-label="Body" id="body" labels={labels} />
		</>
	);
	const { rerender } = render(page(first));
	expect(screen.getByRole("textbox", { name: "Body" })).not.toHaveAttribute("aria-labelledby");
	rerender(page(second));
	expect(first).toHaveBeenLastCalledWith(null);
	expect(second).toHaveBeenLastCalledWith(expect.any(HTMLTextAreaElement));
});

it("has a hint while it is empty, and sends nothing then", () => {
	const onValueChange = vi.fn();
	const { field, text } = show({ onValueChange, placeholder: "Write" });
	expect(field).toHaveValue("");
	expect(text).toHaveAttribute("aria-placeholder", "Write");
	write("<p>One</p>");
	expect(field).toHaveValue("<p>One</p>");
	expect(text).not.toHaveAttribute("aria-placeholder");
	expect(onValueChange).toHaveBeenLastCalledWith("<p>One</p>");
	write("");
	expect(field).toHaveValue("");
	expect(text).toHaveAttribute("aria-placeholder", "Write");
	expect(onValueChange).toHaveBeenLastCalledWith("");
});

it("moves a focus on the native field into the text, or into the HTML", () => {
	const { field, text } = show();
	act(() => {
		field.focus();
	});
	expect(text).toHaveFocus();
	fireEvent.click(screen.getByRole("button", { name: "html" }));
	act(() => {
		field.focus();
	});
	expect(screen.getByRole("textbox", { name: "html" })).toHaveFocus();
});

it("starts anew with another value, and goes on with the one that it gave", () => {
	const Page = () => {
		const [html, setHtml] = useState("<p>One</p>");
		return (
			<>
				<RichText aria-label="Body" labels={labels} tools={tools} value={html} onValueChange={setHtml} />
				<button
					type="button"
					onClick={() => {
						setHtml("<p>Three</p>");
					}}
				>
					Replace
				</button>
			</>
		);
	};
	render(<Page />);
	const first = current();
	write("<p>Two</p>");
	expect(current()).toBe(first);
	expect(screen.getByRole("textbox", { name: "Body" })).toHaveTextContent("Two");
	fireEvent.click(screen.getByRole("button", { name: "Replace" }));
	expect(current()).not.toBe(first);
	expect(screen.getByRole("textbox", { name: "Body" })).toHaveTextContent("Three");
});

it("shows the value it is given, whatever people write", () => {
	const { field } = show({ value: "<p>Fixed</p>" });
	write("<p>Other</p>");
	expect(field).toHaveValue("<p>Fixed</p>");
	expect(screen.getByRole("textbox", { name: "Body" })).toHaveTextContent("Fixed");
});

it.each([
	[{ defaultValue: "<p>First</p>" }, "First"],
	[{}, ""],
])("goes back to its first text %j when the form does", async (props, expected) => {
	const ref = vi.fn();
	const { unmount } = render(
		<form>
			<RichText ref={ref} aria-label="Body" labels={labels} name="body" tools={tools} {...props} />
			<button type="reset">Reset</button>
		</form>,
	);
	expect(ref).toHaveBeenCalledWith(expect.any(HTMLTextAreaElement));
	write("<p>Second</p>");
	expect(screen.getByRole("textbox", { name: "Body" })).toHaveTextContent("Second");
	fireEvent.click(screen.getByRole("button", { name: "Reset" }));
	await vi.waitFor(() => {
		expect(screen.getByRole("textbox", { name: "Body" }).textContent).toBe(expected);
	});
	unmount();
	expect(ref).toHaveBeenLastCalledWith(null);
});
