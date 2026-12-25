import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Checkbox from "@/components/forms/Checkbox";
import Chip from "@/components/forms/Chip";
import ChipGroup from "@/components/forms/ChipGroup";
import Radio from "@/components/forms/Radio";
import Rating from "@/components/forms/Rating";
import Segmented from "@/components/forms/Segmented";

import FieldGroup from "./FieldGroup";

it("asks one question for several controls and describes it with its note and its error", () => {
	const ref = createRef<HTMLFieldSetElement>();
	const group = (error?: string) => (
		<FieldGroup
			ref={ref}
			aria-describedby="price"
			className="delivery"
			error={error}
			help="We call first."
			label="How should it arrive?"
			required
		>
			{(control) => <Radio {...control} label="By van" name="way" required />}
		</FieldGroup>
	);
	const { rerender } = render(group());
	const fieldset = screen.getByRole("group", { name: "How should it arrive?" });
	expect(fieldset).toBe(ref.current);
	expect(fieldset).toHaveClass("baui-field", "baui-field-group", "delivery");
	expect(fieldset.firstElementChild?.localName).toBe("legend");
	expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true");
	expect(fieldset).toHaveAttribute("aria-describedby", `price ${screen.getByText("We call first.").id}`);
	expect(screen.getByRole("radio")).not.toHaveAttribute("aria-invalid");
	rerender(group("Pick one way."));
	expect(fieldset).toHaveAccessibleDescription("We call first. Pick one way.");
	expect(screen.getByRole("alert")).toHaveTextContent("Pick one way.");
	expect(screen.getByRole("radio")).toBeInvalid();
});

it("takes plain controls, sets them side by side and disables all of them", () => {
	render(
		<FieldGroup label="Extras" layout="row" disabled>
			<Checkbox label="Assembly" />
			<Checkbox label="Pick up the old one" />
		</FieldGroup>,
	);
	const fieldset = screen.getByRole("group", { name: "Extras" });
	expect(fieldset).not.toHaveAttribute("aria-describedby");
	expect(screen.queryByText("*")).toBeNull();
	const boxes = screen.getAllByRole("checkbox");
	expect(boxes[0]?.closest(".baui-field-set[data-layout='row']")).toContainElement(boxes[1] ?? null);
	for (const box of boxes) {
		expect(box).toBeDisabled();
	}
});

it("names a rating, segments or chips without a name of their own, so there is one group", () => {
	const options = [{ label: "Small", value: "s" }];
	render(
		<>
			<FieldGroup error="Pick a number of stars." label="How was it?">
				{(control) => <Rating {...control} labels={["1 star"]} name="stars" />}
			</FieldGroup>
			<FieldGroup error="Pick a size." label="Size">
				{(control) => <Segmented {...control} name="size" options={options} />}
			</FieldGroup>
			<FieldGroup label="Why?">
				<ChipGroup>
					<Chip>Too big</Chip>
				</ChipGroup>
			</FieldGroup>
		</>,
	);
	expect(screen.getAllByRole("group").map((group) => group.querySelector("legend")?.textContent)).toEqual([
		"How was it?",
		"Size",
		"Why?",
	]);
	for (const name of ["1 star", "Small"]) {
		expect(screen.getByRole("radio", { name }).closest("fieldset")).toHaveAttribute("role", "none");
	}
	expect(screen.getByRole("radio", { name: "Small" })).toBeInvalid();
});
