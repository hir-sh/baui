import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, vi } from "vitest";

import { createToasts, Toast } from "@/index";

// Every file that imports these helpers runs on a fake clock.
beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

export const wait = (time: number) => {
	act(() => {
		vi.advanceTimersByTime(time);
	});
};

export const live = () => screen.getByRole("status");
export const button = (name: string) => screen.getByRole("button", { name });
export const press = (name: string) => {
	fireEvent.click(button(name));
};
export const focus = (name: string) => {
	act(() => {
		button(name).focus();
	});
};

/** Runs a change and the microtasks after it, as between two events of a real page. */
export const settle = async (change: () => void) => {
	await act(async () => {
		change();
		await Promise.resolve();
	});
};

export const open = (props: Partial<Parameters<typeof Toast>[0]> = {}) => {
	const toasts = createToasts<ReactNode>();
	const show = (...message: Parameters<typeof toasts.show>) => {
		const close = vi.fn<() => void>();
		act(() => {
			close.mockImplementation(toasts.show(...message));
		});
		return close;
	};
	render(
		<>
			<button type="button">Save</button>
			<Toast dismissLabel="Dismiss" toasts={toasts} {...props} />
		</>,
	);
	return { show, toasts };
};
