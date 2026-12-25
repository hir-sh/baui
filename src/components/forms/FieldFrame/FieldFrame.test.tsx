import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { messages } from "@/shared/content";

import FieldFrame from "./FieldFrame";

it("names a control and puts its note and its error below it", () => {
	const { container } = render(
		<FieldFrame label="Name" labelFor="name" notes={messages("name", "As on the bell", "Too long")} required>
			<input id="name" />
		</FieldFrame>,
	);
	expect(screen.getByRole("textbox", { name: "Name" })).toBeVisible();
	expect(Array.from(container.children, ({ id, localName }) => `${localName} ${id}`.trim())).toEqual([
		"label",
		"input name",
		"small name-help",
		"small name-error",
	]);
	expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true");
});

it("names a group with a legend and puts its note before the controls", () => {
	render(
		<fieldset>
			<FieldFrame label="Size" notes={messages("size", "As in the photo", "Pick one")} required={undefined}>
				<input aria-label="Small" type="radio" />
			</FieldFrame>
		</fieldset>,
	);
	const group = screen.getByRole("group", { name: "Size" });
	expect(Array.from(group.children, ({ id, localName }) => `${localName} ${id}`.trim())).toEqual([
		"legend",
		"small size-help",
		"input",
		"small size-error",
	]);
	expect(screen.getByRole("alert")).toHaveTextContent("Pick one");
	expect(screen.queryByText("*")).toBeNull();
});
