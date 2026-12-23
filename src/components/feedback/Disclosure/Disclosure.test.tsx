import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, type Mock, vi } from "vitest";

import Disclosure from "./Disclosure";

it("only closes the open item in the same group and reports both changes", async () => {
	const user = userEvent.setup();
	const ref = createRef<HTMLDetailsElement>();
	const today = vi.fn();
	const yesterday = vi.fn();
	render(
		<>
			<Disclosure ref={ref} className="current" name="period" summary="Today" open onOpenChange={today}>
				No orders
			</Disclosure>
			<Disclosure name="period" summary="Yesterday" summaryProps={{ lang: "en" }} onOpenChange={yesterday}>
				Five orders
			</Disclosure>
			<Disclosure summary="Filters" open>
				Paid
			</Disclosure>
		</>,
	);
	expect(ref.current).toHaveClass("baui-disclosure", "current");
	const toggle = screen.getByText("Yesterday");
	expect(toggle).toHaveAttribute("lang", "en");
	expect(screen.getByText("Five orders")).not.toBeVisible();
	await user.click(toggle);
	expect(screen.getByText("Five orders")).toBeVisible();
	expect(screen.getByText("No orders")).not.toBeVisible();
	expect(screen.getByText("Paid")).toBeVisible();
	await waitFor(() => {
		expect(today).toHaveBeenCalledExactlyOnceWith(false);
	});
	expect(yesterday).toHaveBeenCalledExactlyOnceWith(true);
});

// The first toggle event comes from rendering open. Pressing the summary then reports the close.
const closeByPress = async (onToggle: Mock, onOpenChange: Mock) => {
	const content = screen.getByText("Paid");
	await waitFor(() => {
		expect(onToggle).toHaveBeenCalledOnce();
	});
	expect(content).toBeVisible();
	expect(onOpenChange).not.toHaveBeenCalled();
	await userEvent.click(screen.getByText("Filters"));
	await waitFor(() => {
		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
	});
	return content;
};

it("reports changes people make without echoing the first render", async () => {
	const onOpenChange = vi.fn();
	const onToggle = vi.fn();
	render(
		<Disclosure summary="Filters" defaultOpen onOpenChange={onOpenChange} onToggle={onToggle}>
			Paid
		</Disclosure>,
	);
	const content = await closeByPress(onToggle, onOpenChange);
	expect(content).not.toBeVisible();
	expect(onToggle).toHaveBeenCalledTimes(2);
});

it("follows the open prop and reports only changes people make", async () => {
	const onOpenChange = vi.fn();
	const onToggle = vi.fn();
	const view = (open: boolean) => (
		<Disclosure open={open} summary="Filters" onOpenChange={onOpenChange} onToggle={onToggle}>
			Paid
		</Disclosure>
	);
	const { rerender } = render(view(false));
	rerender(view(true));
	const content = await closeByPress(onToggle, onOpenChange);
	rerender(view(false));
	expect(content).not.toBeVisible();
	expect(onOpenChange).toHaveBeenCalledOnce();
});

it("reports nothing when a section inside it closes", async () => {
	const onOpenChange = vi.fn();
	const onInnerChange = vi.fn();
	render(
		<Disclosure summary="Filters" open onOpenChange={onOpenChange}>
			<Disclosure summary="Status" defaultOpen onOpenChange={onInnerChange}>
				Paid
			</Disclosure>
		</Disclosure>,
	);
	await userEvent.click(screen.getByText("Status"));
	await waitFor(() => {
		expect(onInnerChange).toHaveBeenCalledExactlyOnceWith(false);
	});
	expect(onOpenChange).not.toHaveBeenCalled();
	expect(screen.getByText("Status")).toBeVisible();
});
