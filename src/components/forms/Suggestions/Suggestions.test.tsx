import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it } from "vitest";

import Suggestions from "./Suggestions";

it("isolates repeated lists and submits text outside the suggestions", async () => {
	const user = userEvent.setup();
	const ref = createRef<HTMLInputElement>();
	const list = createRef<HTMLDataListElement>();
	render(
		<form aria-label="Locations">
			<Suggestions
				ref={ref}
				aria-label="From"
				className="origin"
				name="from"
				options={[{ value: "LHR", label: "London" }]}
			/>
			<Suggestions
				aria-label="To"
				listProps={{ ref: list, id: "destinations" }}
				options={[{ value: "Berlin" }]}
				type="search"
			/>
		</form>,
	);
	const from = screen.getByLabelText<HTMLInputElement>("From");
	const to = screen.getByLabelText<HTMLInputElement>("To");
	expect(from).toBe(ref.current);
	expect(from).toHaveClass("baui-input", "baui-suggestions", "origin");
	expect(from).toHaveAttribute("type", "text");
	expect(from.list?.options[0]).toMatchObject({ label: "London", value: "LHR" });
	expect(to.list).toBe(list.current);
	expect(to).toHaveAttribute("type", "search");
	expect(to).toHaveAttribute("list", "destinations");
	expect(to.list?.options[0]).toMatchObject({ label: "Berlin", value: "Berlin" });
	await user.type(from, "Zürich");
	expect(new FormData(screen.getByRole<HTMLFormElement>("form")).get("from")).toBe("Zürich");
});
