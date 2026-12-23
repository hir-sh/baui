import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import Toast from "./Toast";

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

it("keeps the live region available between announcements", () => {
	const ref = createRef<HTMLOutputElement>();
	const { rerender } = render(<Toast ref={ref} aria-label="Updates" className="activity" />);
	const live = screen.getByRole("status", { name: "Updates" });
	expect(ref.current).toBe(live);
	expect(live).toHaveClass("baui-toast", "activity");
	rerender(<Toast>Saved report</Toast>);
	expect(live).toHaveTextContent("Saved report");
	for (const empty of [undefined, null, false, ""]) {
		rerender(<Toast dismissLabel="Dismiss">{empty}</Toast>);
		expect(live).toBeInTheDocument();
		expect(live).toBeEmptyDOMElement();
	}
	rerender(<Toast>{0}</Toast>);
	expect(live).toHaveTextContent(/^0$/u);
});

it("dismisses after the duration with the latest callback", () => {
	const first = vi.fn();
	const latest = vi.fn();
	const { rerender } = render(
		<Toast duration={4000} onDismiss={first}>
			Report sent
		</Toast>,
	);
	act(() => {
		vi.advanceTimersByTime(3000);
	});
	rerender(
		<Toast duration={4000} onDismiss={latest}>
			Report sent
		</Toast>,
	);
	act(() => {
		vi.advanceTimersByTime(999);
	});
	expect(latest).not.toHaveBeenCalled();
	act(() => {
		vi.advanceTimersByTime(1);
	});
	expect(latest).toHaveBeenCalledOnce();
	expect(first).not.toHaveBeenCalled();
});

it("hands the live region to a callback ref and cleans up on unmount", () => {
	const seen = vi.fn();
	const { unmount } = render(
		<Toast
			ref={(node) => {
				seen(node);
				return () => {
					seen("detached");
				};
			}}
			duration={1000}
		>
			Saved
		</Toast>,
	);
	const toast = screen.getByRole("status");
	expect(seen).toHaveBeenCalledExactlyOnceWith(toast);
	expect(vi.getTimerCount()).toBe(1);
	unmount();
	expect(seen).toHaveBeenLastCalledWith("detached");
	for (const type of ["focusin", "focusout", "pointerenter", "pointerleave"]) {
		fireEvent(toast, new Event(type));
	}
	fireEvent(document, new Event("visibilitychange"));
	fireEvent.focus(window);
	fireEvent.blur(window);
	expect(vi.getTimerCount()).toBe(0);
});

it("keeps holding when a message appears under the pointer", () => {
	const onDismiss = vi.fn();
	const { rerender } = render(<Toast duration={1000} onDismiss={onDismiss} />);
	fireEvent.pointerEnter(screen.getByRole("status"));
	rerender(
		<Toast duration={1000} onDismiss={onDismiss}>
			Saved
		</Toast>,
	);
	act(() => {
		vi.advanceTimersByTime(5000);
	});
	expect(onDismiss).not.toHaveBeenCalled();
	fireEvent.pointerLeave(screen.getByRole("status"));
	act(() => {
		vi.advanceTimersByTime(1000);
	});
	expect(onDismiss).toHaveBeenCalledOnce();
});

it("gives each queued message the full duration", () => {
	const Queue = () => {
		const [queue, setQueue] = useState(["Saved", "Sent", "Archived"]);
		return (
			<Toast
				dismissLabel="Dismiss"
				duration={1000}
				onDismiss={() => {
					setQueue((rest) => rest.slice(1));
				}}
			>
				{queue[0]}
			</Toast>
		);
	};
	render(<Queue />);
	const live = screen.getByRole("status");
	const wait = (ms: number) => {
		act(() => {
			vi.advanceTimersByTime(ms);
		});
	};
	wait(1000);
	expect(live).toHaveTextContent("Sent");
	wait(600);
	fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
	expect(live).toHaveTextContent("Archived");
	wait(999);
	expect(live).toHaveTextContent("Archived");
	wait(1);
	expect(live).toBeEmptyDOMElement();
});

it("releases the hold when the focused action leaves with its message", () => {
	const onDismiss = vi.fn();
	const view = (message?: string) => (
		<Toast action={<button type="button">Undo</button>} duration={1000} onDismiss={onDismiss}>
			{message}
		</Toast>
	);
	const { rerender } = render(view("Order archived"));
	act(() => {
		screen.getByRole("button", { name: "Undo" }).focus();
	});
	rerender(view());
	rerender(view("Order restored"));
	act(() => {
		vi.advanceTimersByTime(1000);
	});
	expect(onDismiss).toHaveBeenCalledOnce();
});

it("waits without a message or a duration", () => {
	const onDismiss = vi.fn();
	const { rerender } = render(<Toast duration={1000} onDismiss={onDismiss} />);
	act(() => {
		vi.advanceTimersByTime(2000);
	});
	rerender(<Toast onDismiss={onDismiss}>Saved</Toast>);
	act(() => {
		vi.advanceTimersByTime(60_000);
	});
	expect(onDismiss).not.toHaveBeenCalled();
});

it("pauses while the pointer or focus is inside and restarts the count after both leave", () => {
	const onDismiss = vi.fn();
	const onBlur = vi.fn();
	const onPointerLeave = vi.fn();
	render(
		<>
			<button type="button">Orders</button>
			<Toast
				actions={<button type="button">Undo</button>}
				dismissLabel="Dismiss"
				duration={1000}
				onBlur={onBlur}
				onDismiss={onDismiss}
				onPointerLeave={onPointerLeave}
			>
				Order archived
			</Toast>
		</>,
	);
	const toast = screen.getByRole("status");
	const wait = (time: number) => {
		act(() => {
			vi.advanceTimersByTime(time);
		});
	};
	const focus = (name: string) => {
		act(() => {
			screen.getByRole("button", { name }).focus();
		});
	};
	fireEvent.pointerEnter(toast);
	wait(5000);
	focus("Undo");
	fireEvent.pointerLeave(toast);
	expect(onPointerLeave).toHaveBeenCalledOnce();
	wait(5000);
	focus("Dismiss");
	wait(5000);
	expect(onDismiss).not.toHaveBeenCalled();
	focus("Orders");
	expect(onBlur).toHaveBeenCalledTimes(2);
	wait(999);
	expect(onDismiss).not.toHaveBeenCalled();
	wait(1);
	expect(onDismiss).toHaveBeenCalledOnce();
});

it("offers an action and a named dismiss button", async () => {
	vi.useRealTimers();
	const user = userEvent.setup();
	const onDismiss = vi.fn();
	const { rerender } = render(
		<Toast action={<button type="button">Undo</button>} onDismiss={onDismiss}>
			Order archived
		</Toast>,
	);
	expect(screen.getAllByRole("button")).toHaveLength(1);
	rerender(
		<Toast actions={<button type="button">Undo</button>} dismissLabel="" onDismiss={onDismiss}>
			Order archived
		</Toast>,
	);
	expect(screen.getAllByRole("button")).toHaveLength(1);
	await user.click(screen.getByRole("button", { name: "Undo" }));
	expect(onDismiss).not.toHaveBeenCalled();
	rerender(
		<Toast dismissLabel="Close notice" onDismiss={onDismiss}>
			Order archived
		</Toast>,
	);
	await user.click(screen.getByRole("button", { name: "Close notice" }));
	expect(onDismiss).toHaveBeenCalledOnce();
	expect(screen.getByRole("status")).toHaveTextContent("Order archived");
});
