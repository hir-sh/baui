import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Alert from "./Alert";

it("adds an urgent correction to an existing live region", () => {
	const { rerender } = render(<Alert className="save" />);
	const alert = screen.getByRole("alert");
	expect(alert).toHaveClass("baui-notice", "save");
	expect(alert).toHaveAttribute("data-tone", "error");
	expect(alert).toBeEmptyDOMElement();
	rerender(<Alert tone="warning">Reconnect to save your report.</Alert>);
	expect(alert).toHaveTextContent("Reconnect to save your report.");
	expect(alert).toHaveAttribute("data-tone", "warning");
});
