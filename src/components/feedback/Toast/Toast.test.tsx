import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Toast from "./Toast";

it("keeps the live region available between announcements", () => {
	const { rerender } = render(<Toast aria-label="Updates" className="activity" />);
	const live = screen.getByRole("status", { name: "Updates" });
	expect(live).toHaveClass("baui-toast", "activity");
	rerender(<Toast>Saved report</Toast>);
	expect(live).toHaveTextContent("Saved report");
	rerender(<Toast />);
	expect(live).toBeInTheDocument();
	expect(live).toBeEmptyDOMElement();
});
