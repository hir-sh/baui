import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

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
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

it("leads with a heading, offers fixes and a named dismiss button", async () => {
	const user = userEvent.setup();
	const onDismiss = vi.fn();
	const onRetry = vi.fn();
	render(
		<Alert
			actions={
				<button type="button" onClick={onRetry}>
					Retry
				</button>
			}
			dismissLabel="Close alert"
			heading="Payment failed"
			onDismiss={onDismiss}
		>
			The card was declined.
		</Alert>,
	);
	expect(screen.getByRole("alert")).toHaveTextContent(/^Payment failedThe card was declined\.Retry$/u);
	expect(screen.getByText("Payment failed").tagName).toBe("STRONG");
	await user.click(screen.getByRole("button", { name: "Retry" }));
	expect(onRetry).toHaveBeenCalledOnce();
	expect(onDismiss).not.toHaveBeenCalled();
	await user.click(screen.getByRole("button", { name: "Close alert" }));
	expect(onDismiss).toHaveBeenCalledOnce();
});

it("leaves no empty heading, actions or unnamed button behind", () => {
	const { rerender } = render(
		<Alert actions={false} dismissLabel="" heading={null} onDismiss={vi.fn()}>
			Saved offline.
		</Alert>,
	);
	expect(screen.getByRole("alert").children).toHaveLength(0);
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
	rerender(<Alert dismissLabel="Close">Saved offline.</Alert>);
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

it("stays an empty live region with a dismiss button set up until an error arrives", () => {
	const { rerender } = render(<Alert dismissLabel="Close" onDismiss={vi.fn()} />);
	expect(screen.getByRole("alert")).toBeEmptyDOMElement();
	rerender(<Alert actions={<button type="button">Retry</button>} dismissLabel="Close" onDismiss={vi.fn()} />);
	expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
	rerender(<Alert dismissLabel="Close" heading="Upload failed" onDismiss={vi.fn()} />);
	expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
});
