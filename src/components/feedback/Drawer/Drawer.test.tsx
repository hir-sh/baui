import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Drawer from "./Drawer";

it("keeps the same dialog and draft when a side panel becomes a sheet", () => {
	const ref = createRef<HTMLDialogElement>();
	const panel = (
		<Drawer ref={ref} aria-labelledby="title" className="draft" open>
			<h2 id="title">Notes</h2>
			<textarea aria-label="Comment" />
		</Drawer>
	);
	const { rerender } = render(panel);
	const dialog = screen.getByRole("dialog", { name: "Notes" });
	expect(dialog).toBe(ref.current);
	expect(dialog).toHaveClass("baui-drawer", "baui-dialog", "draft");
	expect(dialog).toHaveAttribute("data-edge", "end");
	screen.getByRole<HTMLTextAreaElement>("textbox").value = "Keep me";
	rerender(<Drawer {...panel.props} edge="bottom" />);
	expect(dialog).toHaveAttribute("data-edge", "bottom");
	expect(screen.getByRole("textbox")).toHaveValue("Keep me");
});
