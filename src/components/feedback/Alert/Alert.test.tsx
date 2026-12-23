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

it.each(["info", "success"] as const)("lets a banner with the %s tone wait for a pause", async (tone) => {
	const onDismiss = vi.fn();
	render(
		<Alert
			actions={<a href="#plans">See plans</a>}
			dismissLabel="Dismiss"
			heading="Your trial ends in 5 days"
			tone={tone}
			onDismiss={onDismiss}
		>
			Pick a plan to keep your store open.
		</Alert>,
	);
	const banner = screen.getByRole("status");
	expect(banner).toHaveAttribute("data-tone", tone);
	expect(banner).toHaveTextContent("Your trial ends in 5 daysPick a plan to keep your store open.See plans");
	expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	await userEvent.setup().click(screen.getByRole("button", { name: "Dismiss" }));
	expect(onDismiss).toHaveBeenCalledOnce();
});

it("keeps a role of its own", () => {
	render(
		<Alert role="note" tone="info">
			Pick orders up by 4 PM.
		</Alert>,
	);
	expect(screen.getByRole("note")).toHaveTextContent("Pick orders up by 4 PM.");
});
