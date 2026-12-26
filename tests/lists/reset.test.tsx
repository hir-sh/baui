import { render, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { expect, it, vi } from "vitest";

import CodeField from "@/components/inputs/CodeField";
import DatePicker from "@/components/inputs/DatePicker";
import NumberField from "@/components/inputs/NumberField";
import RangeSlider from "@/components/inputs/RangeSlider";
import Slider from "@/components/inputs/Slider";

interface Kept {
	onValueChange: (value: unknown) => void;
}

const month = { next: "Next month", open: "Open calendar", previous: "Previous month" };
const ends = ["Lowest", "Highest"] as const;
const steps = { decreaseLabel: "Fewer", increaseLabel: "More" };

// Each field as an app shows it that keeps the value itself: as it was loaded, and after people changed it.
it.each<[name: string, field: (changed: boolean, kept: Kept) => ReactElement, loaded: unknown]>([
	["Slider", (changed, kept) => <Slider {...kept} max={500} value={changed ? 400 : 250} />, 250],
	[
		"RangeSlider",
		(changed, kept) => <RangeSlider {...kept} labels={ends} value={changed ? [0, 9] : [20, 60]} />,
		[20, 60],
	],
	["NumberField", (changed, kept) => <NumberField {...kept} {...steps} value={changed ? 7 : 2} />, 2],
	[
		"NumberField without a number",
		(changed, kept) => <NumberField {...kept} {...steps} value={changed ? 7 : null} />,
		null,
	],
	[
		"DatePicker",
		(changed, kept) => (
			<DatePicker {...kept} labels={month} lang="en" value={changed ? "2027-03-01" : "2027-01-14"} />
		),
		"2027-01-14",
	],
	["CodeField", (changed, kept) => <CodeField {...kept} value={changed ? "48" : "12"} />, "12"],
])("a form reset asks for the first value of a controlled %s", async (_, field, loaded) => {
	const onValueChange = vi.fn();
	const { rerender } = render(<form aria-label="Edit">{field(false, { onValueChange })}</form>);
	rerender(<form aria-label="Edit">{field(true, { onValueChange })}</form>);
	screen.getByRole<HTMLFormElement>("form").reset();
	await waitFor(() => {
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith(loaded);
	});
});

it("goes back to the default of a controlled field that has one", async () => {
	const onValueChange = vi.fn();
	render(
		<form aria-label="Edit">
			<Slider defaultValue={30} value={70} onValueChange={onValueChange} />
		</form>,
	);
	screen.getByRole<HTMLFormElement>("form").reset();
	await waitFor(() => {
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith(30);
	});
});
