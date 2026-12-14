import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Popover from "./Popover";

it("defaults to light dismissal and allows manual control", () => {
	const { rerender } = render(
		<Popover aria-label="Notifications" className="updates" id="messages">
			No messages
		</Popover>,
	);
	const panel = screen.getByLabelText("Notifications");
	expect(panel).not.toBeVisible();
	expect(panel).toHaveClass("baui-popover", "updates");
	expect(panel).toHaveAttribute("id", "messages");
	expect(panel).toHaveAttribute("popover", "auto");
	expect(panel).toHaveTextContent("No messages");
	rerender(<Popover id="messages" popover="manual" />);
	expect(panel).toHaveAttribute("popover", "manual");
});
