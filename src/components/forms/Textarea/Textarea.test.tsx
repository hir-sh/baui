import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it } from "vitest";

import Textarea from "./Textarea";

it("keeps the initial rows and limits edits across lines", async () => {
	const user = userEvent.setup();
	render(<Textarea aria-label="Notes" className="memo" defaultValue="Draft" maxLength={9} rows={4} />);
	const notes = screen.getByRole("textbox", { name: "Notes" });
	expect(notes).toHaveClass("baui-textarea", "memo");
	expect(notes).toBeInstanceOf(HTMLTextAreaElement);
	expect(notes).toHaveValue("Draft");
	expect(notes).toHaveAttribute("rows", "4");
	await user.type(notes, "{End}{Enter}Memo");
	expect(notes).toHaveValue("Draft\nMem");
});
