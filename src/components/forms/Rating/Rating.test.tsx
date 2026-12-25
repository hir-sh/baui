import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import Rating from "./Rating";

const labels = ["1 star", "2 stars", "3 stars"];
const star = (name: string) => screen.getByRole("radio", { name });

it("names a group of star radios that a form submits by number", async () => {
	const ref = createRef<HTMLFieldSetElement>();
	render(
		<form aria-label="Feedback">
			<Rating ref={ref} aria-label="Rate order" className="order" labels={labels} name="rating" required />
		</form>,
	);
	const group = screen.getByRole("group", { name: "Rate order" });
	expect(group).toBe(ref.current);
	expect(group).toHaveClass("baui-rating", "order");
	expect(
		screen.getAllByRole("radio").map((radio) => [radio.getAttribute("value"), radio.hasAttribute("required")]),
	).toEqual([
		["1", true],
		["2", true],
		["3", true],
	]);
	expect(screen.queryByRole("radio", { checked: true })).toBeNull();
	await userEvent.click(star("2 stars"));
	expect(Object.fromEntries(new FormData(screen.getByRole("form")))).toEqual({ rating: "2" });
});

it("starts from defaultValue and reports each choice", async () => {
	const onValueChange = vi.fn();
	render(
		<Rating aria-label="Rate order" defaultValue={2} labels={labels} name="rating" onValueChange={onValueChange} />,
	);
	expect(star("2 stars")).toBeChecked();
	await userEvent.click(star("3 stars"));
	expect(star("3 stars")).toBeChecked();
	expect(onValueChange).toHaveBeenCalledExactlyOnceWith(3);
});

it("follows value when controlled and keeps it without a listener", async () => {
	const { rerender } = render(<Rating aria-label="Rate order" labels={labels} name="rating" value={1} />);
	expect(star("1 star")).toBeChecked();
	await userEvent.click(star("3 stars"));
	expect(star("1 star")).toBeChecked();
	rerender(<Rating aria-label="Rate order" labels={labels} name="rating" value={3} />);
	expect(star("3 stars")).toBeChecked();
	expect(star("1 star")).not.toBeChecked();
});

it("clears with null, shows nothing out of range and follows the arrow keys", async () => {
	const onValueChange = vi.fn();
	const { rerender } = render(
		<Rating aria-label="Rate order" labels={labels} name="rating" value={2} onValueChange={onValueChange} />,
	);
	rerender(
		<Rating aria-label="Rate order" labels={labels} name="rating" value={null} onValueChange={onValueChange} />,
	);
	expect(screen.queryByRole("radio", { checked: true })).toBeNull();
	rerender(<Rating aria-label="Rate order" labels={labels} name="rating" value={7} onValueChange={onValueChange} />);
	expect(screen.queryByRole("radio", { checked: true })).toBeNull();
	rerender(<Rating aria-label="Rate order" labels={labels} name="rating" value={2} onValueChange={onValueChange} />);
	star("2 stars").focus();
	await userEvent.keyboard("{ArrowRight}");
	expect(onValueChange).toHaveBeenLastCalledWith(3);
});

it("disables every star and returns to defaultValue when its form resets", async () => {
	render(
		<form aria-label="Feedback">
			<Rating aria-label="Rate order" defaultValue={1} labels={labels} name="rating" />
			<button type="reset">Reset</button>
		</form>,
	);
	await userEvent.click(star("3 stars"));
	await userEvent.click(screen.getByRole("button", { name: "Reset" }));
	expect(star("1 star")).toBeChecked();
	render(<Rating aria-label="Rate later" labels={labels} name="later" disabled />);
	for (const radio of within(screen.getByRole("group", { name: "Rate later" })).getAllByRole("radio")) {
		expect(radio).toBeDisabled();
	}
});

it("renders the chosen star in server markup", () => {
	const markup = renderToStaticMarkup(
		<Rating aria-label="Rate order" defaultValue={3} labels={labels} name="rating" />,
	);
	expect(markup.match(/checked=""/gu)).toHaveLength(1);
	expect(markup.match(/<svg[^>]*><path d="m12 3\.5 /gu)).toHaveLength(3);
	expect(markup).toMatch(/aria-label="3 stars"[^>]* checked=""/u);
});

it("takes its name from a heading and marks an error on the group", () => {
	render(
		<>
			<h2 id="question">How was it?</h2>
			<Rating aria-labelledby="question" labels={labels} name="rating" aria-invalid />
		</>,
	);
	expect(screen.getByRole("group", { name: "How was it?" })).toHaveAttribute("data-invalid", "true");
});
