import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import Slider from "./Slider";

const slider = () => screen.getByRole<HTMLInputElement>("slider");
const move = (value: number) => fireEvent.change(slider(), { target: { value } });
const euro = (value: number) => `€${String(value)}`;

it("is a native range input that shows its value above the track", () => {
	const ref = createRef<HTMLInputElement>();
	render(
		<form aria-label="Plan">
			<Slider
				ref={ref}
				aria-label="Goal"
				className="wide"
				defaultValue={250}
				formatValue={euro}
				max={1000}
				name="goal"
				step={10}
				style={{ maxWidth: "320px" }}
			/>
		</form>,
	);
	expect(slider()).toBe(ref.current);
	expect(slider()).toHaveAttribute("type", "range");
	expect(slider()).toHaveAttribute("min", "0");
	expect(slider()).toHaveAttribute("max", "1000");
	expect(slider()).toHaveAttribute("step", "10");
	expect(slider()).toHaveAttribute("aria-valuetext", "€250");
	expect(screen.getByRole("form")).toHaveFormValues({ goal: "250" });
	expect(screen.getByText("€250")).toHaveAttribute("aria-hidden", "true");
	const around = document.querySelector(".baui-slider");
	expect(around).toHaveClass("wide");
	expect(around).toHaveStyle({ maxWidth: "320px" });
	expect(document.querySelector<HTMLElement>(".baui-slider-track")?.style.getPropertyValue("--baui-slider-to")).toBe(
		"0.25",
	);
	expect(document.querySelector<HTMLElement>(".baui-slider-knob")?.style.getPropertyValue("--baui-slider-at")).toBe(
		"0.25",
	);
});

it("runs from 0 to 100 in steps of 1 and starts at the lowest value", () => {
	const { rerender } = render(<Slider aria-label="Volume" />);
	expect(slider()).toHaveAttribute("max", "100");
	expect(slider()).toHaveAttribute("step", "1");
	expect(slider()).toHaveValue("0");
	rerender(<Slider key="size" aria-label="Size" min={20} />);
	expect(slider()).toHaveValue("20");
	expect(slider()).toHaveAttribute("aria-valuetext", "20");
});

it.each([
	[{ defaultValue: 275, max: 1000, step: 50 }, "300"],
	[{ defaultValue: 2000, max: 1000, min: 50, step: 100 }, "950"],
	[{ defaultValue: -5, min: 10 }, "10"],
	[{ defaultValue: 0.3, max: 1, step: 0.1 }, "0.3"],
	[{ defaultValue: 0.9, max: 0.9, step: 0.3 }, "0.9"],
])("shows the value that the browser takes for %o", (props, shown) => {
	render(<Slider aria-label="Goal" {...props} />);
	expect(slider()).toHaveValue(shown);
	expect(slider()).toHaveAttribute("aria-valuetext", shown);
});

it("keeps its own value and reports each new one", () => {
	const onChange = vi.fn();
	const onValueChange = vi.fn();
	render(<Slider aria-label="Volume" onChange={onChange} onValueChange={onValueChange} />);
	move(40);
	expect(slider()).toHaveValue("40");
	expect(screen.getByText("40")).toBeInTheDocument();
	expect(onValueChange).toHaveBeenCalledExactlyOnceWith(40);
	expect(onChange).toHaveBeenCalledOnce();
});

it("follows a controlled value", () => {
	const { rerender } = render(<Slider aria-label="Volume" value={10} />);
	move(40);
	expect(slider()).toHaveValue("10");
	rerender(<Slider aria-label="Volume" value={60} />);
	expect(slider()).toHaveValue("60");
});

it("returns to its first value with the form, unless the reset is canceled", async () => {
	const { unmount } = render(
		<form aria-label="Plan">
			<Slider aria-label="Volume" defaultValue={30} />
		</form>,
	);
	const form = screen.getByRole<HTMLFormElement>("form");
	const stop = (event: Event) => {
		event.preventDefault();
	};
	move(70);
	form.addEventListener("reset", stop);
	fireEvent.reset(form);
	await new Promise((resolve) => {
		setTimeout(resolve, 20);
	});
	expect(screen.getByText("70")).toBeInTheDocument();
	form.removeEventListener("reset", stop);
	form.reset();
	await waitFor(() => {
		expect(screen.getByText("30")).toBeInTheDocument();
	});
	unmount();
	form.reset();
});

it("returns to the lowest value without a first one", async () => {
	render(
		<form aria-label="Plan">
			<Slider aria-label="Volume" min={5} />
		</form>,
	);
	move(70);
	screen.getByRole<HTMLFormElement>("form").reset();
	await waitFor(() => {
		expect(screen.getByText("5")).toBeInTheDocument();
	});
});

it("resets to the newest first value, and leaves a removed slider alone", async () => {
	const onValueChange = vi.fn();
	const view = (there: boolean, first: number) => (
		<form aria-label="Plan">
			{there && <Slider aria-label="Volume" defaultValue={first} onValueChange={onValueChange} />}
		</form>
	);
	const { rerender } = render(view(true, 30));
	rerender(view(true, 45));
	const form = screen.getByRole<HTMLFormElement>("form");
	form.reset();
	await waitFor(() => {
		expect(onValueChange).toHaveBeenLastCalledWith(45);
	});
	form.reset();
	rerender(view(false, 45));
	form.reset();
	await new Promise((resolve) => {
		setTimeout(resolve, 20);
	});
	expect(onValueChange).toHaveBeenCalledOnce();
});

it("hands its input to a ref that changes", () => {
	const [first, second] = [createRef<HTMLInputElement>(), createRef<HTMLInputElement>()];
	const { rerender } = render(<Slider ref={first} aria-label="Volume" />);
	rerender(<Slider ref={second} aria-label="Volume" />);
	expect(first.current).toBeNull();
	expect(second.current).toBe(slider());
});

it("passes the marks on and leaves out the value", () => {
	render(
		<Slider
			aria-label="Size"
			defaultValue={30}
			marks={[{ label: "Small", value: 20 }]}
			max={60}
			min={20}
			hideValue
		/>,
	);
	expect(screen.getByText("Small")).toBeInTheDocument();
	expect(document.querySelector(".baui-slider-value")).toBeNull();
});
