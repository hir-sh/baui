import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import NumberField from "./NumberField";

const labels = { decreaseLabel: "Fewer", increaseLabel: "More" };
const field = () => screen.getByRole<HTMLInputElement>("spinbutton");
const fewer = () => screen.getByRole("button", { name: "Fewer" });
const more = () => screen.getByRole("button", { name: "More" });

it("is a native number input between two buttons outside the tab order", async () => {
	const ref = createRef<HTMLInputElement>();
	render(
		<form aria-label="Order">
			<NumberField
				{...labels}
				ref={ref}
				aria-label="Pieces"
				className="wide"
				defaultValue={2}
				lang="de"
				name="pieces"
				style={{ margin: 0 }}
			/>
		</form>,
	);
	expect(field()).toBe(ref.current);
	expect(field()).toHaveAttribute("inputmode", "numeric");
	expect(screen.getByRole("form")).toHaveFormValues({ pieces: 2 });
	expect(field()).toHaveClass("baui-input", "wide");
	expect(field()).toHaveStyle({ margin: 0 });
	expect(field().parentElement).toHaveAttribute("lang", "de");
	expect(field().parentElement).not.toHaveAttribute("data-full-width");
	await userEvent.tab();
	expect(field()).toHaveFocus();
	await userEvent.tab();
	expect(document.body).toHaveFocus();
	expect([fewer(), more()].map((button) => button.querySelector("path")?.getAttribute("d"))).toEqual([
		"M6 12h12",
		"M12 6v12M6 12h12",
	]);
});

it("steps with the buttons and reports like a typed number", async () => {
	const onChange = vi.fn();
	const onValueChange = vi.fn();
	const native = vi.fn();
	render(
		<NumberField
			{...labels}
			aria-label="Pieces"
			defaultValue={2}
			step={2}
			onChange={onChange}
			onValueChange={onValueChange}
		/>,
	);
	for (const type of ["change", "input"]) {
		document.body.addEventListener(type, native);
	}
	await userEvent.click(more());
	expect(field()).toHaveValue(4);
	expect(onValueChange).toHaveBeenLastCalledWith(4);
	await userEvent.click(fewer());
	await userEvent.click(fewer());
	expect(field()).toHaveValue(0);
	expect(onChange).toHaveBeenCalledTimes(3);
	expect(native).toHaveBeenCalledTimes(6);
});

it("stops at both ends and keeps the focus there", async () => {
	const onValueChange = vi.fn();
	render(
		<NumberField {...labels} aria-label="Pieces" defaultValue={2} max={3} min={1} onValueChange={onValueChange} />,
	);
	expect(fewer()).not.toHaveAttribute("aria-disabled");
	expect(more()).not.toHaveAttribute("aria-disabled");
	await userEvent.click(more());
	expect(more()).toHaveAttribute("aria-disabled", "true");
	await userEvent.click(more());
	expect(more()).toHaveFocus();
	expect(onValueChange).toHaveBeenCalledExactlyOnceWith(3);
	await userEvent.click(fewer());
	await userEvent.click(fewer());
	expect(fewer()).toHaveAttribute("aria-disabled", "true");
	await userEvent.click(fewer());
	expect(field()).toHaveValue(1);
});

it("is empty without a number and tells so when people clear it", async () => {
	const onValueChange = vi.fn();
	render(<NumberField {...labels} aria-label="Pieces" min={1} fullWidth onValueChange={onValueChange} />);
	expect(field()).toHaveValue(null);
	expect(field().parentElement).toHaveAttribute("data-full-width", "true");
	expect(fewer()).not.toHaveAttribute("aria-disabled");
	await userEvent.type(field(), "7");
	expect(onValueChange).toHaveBeenLastCalledWith(7);
	await userEvent.clear(field());
	expect(onValueChange).toHaveBeenLastCalledWith(null);
	expect(field()).toHaveValue(null);
});

it.each([
	{ defaultValue: 4, max: 5, min: 0, step: 2 },
	{ defaultValue: 0.3, max: 0.35, min: 0, step: 0.1 },
	{ defaultValue: 5, max: 5 },
])("stops at the last step of %o", async (range) => {
	const onValueChange = vi.fn();
	render(<NumberField {...labels} {...range} aria-label="Pieces" onValueChange={onValueChange} />);
	expect(more()).toHaveAttribute("aria-disabled", "true");
	await userEvent.click(more());
	expect(onValueChange).not.toHaveBeenCalled();
	await userEvent.click(fewer());
	expect(onValueChange).toHaveBeenCalledOnce();
	expect(more()).not.toHaveAttribute("aria-disabled");
});

it("stays silent when the browser has no step left below the highest number", async () => {
	const heard = vi.fn();
	render(<NumberField {...labels} aria-label="Pieces" defaultValue={2} max={5} step={2} />);
	field().addEventListener("input", heard);
	field().addEventListener("change", heard);
	await userEvent.click(more());
	expect(field()).toHaveValue(4);
	expect(heard).toHaveBeenCalledTimes(2);
	await userEvent.click(more());
	expect(field()).toHaveValue(4);
	expect(heard).toHaveBeenCalledTimes(2);
});

it("follows a controlled number and an empty one", async () => {
	const { rerender } = render(<NumberField {...labels} aria-label="Pieces" value={5} />);
	await userEvent.click(more());
	expect(field()).toHaveValue(5);
	rerender(<NumberField {...labels} aria-label="Pieces" value={null} />);
	expect(field()).toHaveValue(null);
	rerender(<NumberField {...labels} aria-label="Pieces" value={8} />);
	expect(field()).toHaveValue(8);
});

it("returns to its first number with the form", async () => {
	const { rerender } = render(
		<form aria-label="Order">
			<NumberField {...labels} aria-label="Pieces" defaultValue={2} />
		</form>,
	);
	await userEvent.click(more());
	screen.getByRole<HTMLFormElement>("form").reset();
	await waitFor(() => {
		expect(field()).toHaveValue(2);
	});
	rerender(
		<form aria-label="Order">
			<NumberField key="empty" {...labels} aria-label="Pieces" />
		</form>,
	);
	await userEvent.type(field(), "4");
	screen.getByRole<HTMLFormElement>("form").reset();
	await waitFor(() => {
		expect(field()).toHaveValue(null);
	});
});

it.each([{ disabled: true }, { readOnly: true }])("offers no buttons with %o", (props) => {
	render(<NumberField {...labels} {...props} aria-label="Pieces" defaultValue={2} />);
	expect(fewer()).toBeDisabled();
	expect(more()).toBeDisabled();
});
