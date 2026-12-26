import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import EditorSource from "./EditorSource";

it("shows the HTML in a field with the same text in color behind it", () => {
	const complaints = vi.spyOn(console, "error");
	const onChange = vi.fn();
	const html = '<p class="lead">One</p>\n\n<p>Two</p>';
	const { container } = render(<EditorSource describedBy="help" label="HTML" value={html} onChange={onChange} />);
	const field = screen.getByRole("textbox", { name: "HTML" });
	expect(field).toHaveValue(html);
	expect(field).toHaveAccessibleDescription("");
	expect(field).toHaveAttribute("aria-describedby", "help");
	expect(field).toHaveAttribute("autocapitalize", "off");
	expect(field).toHaveAttribute("autocomplete", "off");
	expect(field).toHaveAttribute("spellcheck", "false");
	const painted = container.querySelector("pre");
	expect(painted?.textContent).toBe(`${html}\n`);
	expect(painted).toHaveAttribute("aria-hidden", "true");
	expect(painted).toHaveAttribute("translate", "no");
	expect(container.querySelector('[data-tone="value"]')).toHaveTextContent('"lead"');
	expect(complaints).not.toHaveBeenCalled();
	fireEvent.change(field, { target: { value: "<p>New</p>" } });
	expect(onChange).toHaveBeenCalledExactlyOnceWith("<p>New</p>");
});
