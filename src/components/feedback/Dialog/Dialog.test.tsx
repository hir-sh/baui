import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Dialog from "./Dialog";

it("exposes the native dialog to its caller and uses a visible title", () => {
	const ref = createRef<HTMLDialogElement>();
	render(
		<Dialog ref={ref} aria-labelledby="heading" className="export" open>
			<h2 id="heading">Export report</h2>
		</Dialog>,
	);
	const dialog = screen.getByRole("dialog", { name: "Export report" });
	expect(ref.current).toBe(dialog);
	expect(ref.current?.open).toBe(true);
	expect(dialog).toHaveClass("baui-dialog", "export");
});
