import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Meter from "./Meter";

it("keeps native thresholds and a localized reading when the value changes", () => {
	const ref = createRef<HTMLMeterElement>();
	const reading = (value: number) => (
		<>
			<label htmlFor="usage">Speicher</label>
			<Meter
				ref={ref}
				aria-valuetext={`${String(value)} GB belegt`}
				className="quota"
				high={90}
				id="usage"
				low={10}
				max={100}
				min={0}
				optimum={20}
				value={value}
			/>
		</>
	);
	const { rerender } = render(reading(18));
	const gauge = screen.getByRole("meter", { name: "Speicher" });
	expect(gauge).toBe(ref.current);
	expect(gauge).toHaveClass("baui-meter", "quota");
	expect(ref.current).toMatchObject({ low: 10, high: 90, optimum: 20, value: 18 });
	rerender(reading(92));
	expect(gauge).toHaveAttribute("aria-valuetext", "92 GB belegt");
	expect(ref.current?.value).toBe(92);
});

it("names the meter with a visible label and reads its share of the range", () => {
	const { rerender } = render(<Meter label="Storage" lang="en" max={120} min={20} value={70} />);
	const gauge = screen.getByRole("meter", { name: "Storage" });
	expect(gauge).toHaveAttribute("aria-valuetext", "50%");
	expect(screen.getByText("50%")).toBeVisible();
	rerender(<Meter dir="rtl" label="Storage" lang="en" value={0.25} />);
	expect(gauge).toHaveAttribute("aria-valuetext", "25%");
	expect(gauge.parentElement).toHaveAttribute("dir", "rtl");
	rerender(
		<Meter
			formatOptions={{ style: "unit", unit: "gigabyte" }}
			id="disk"
			label="Storage"
			lang="en"
			max={100}
			value={82}
		/>,
	);
	expect(screen.getByRole("meter", { name: "Storage" })).toHaveAttribute("id", "disk");
	expect(gauge).toHaveAttribute("aria-valuetext", "82 GB");
	rerender(<Meter label="Storage" lang="en" max={5} min={5} value={5} />);
	expect(gauge).toHaveAttribute("aria-valuetext", "100%");
	rerender(<Meter formatOptions={{ style: "decimal" }} label="Storage" lang="en" max={100} min={20} value={140} />);
	expect(gauge).toHaveAttribute("aria-valuetext", "100");
	rerender(<Meter label="Storage" max={100} value={82} valueLabel="82 of 100 GB" />);
	expect(gauge).toHaveAttribute("aria-valuetext", "82 of 100 GB");
	rerender(<Meter label="Storage" max={100} value={82} valueLabel={<b>82 GB</b>} />);
	expect(gauge).not.toHaveAttribute("aria-valuetext");
	expect(screen.getByText("82 GB")).toBeVisible();
});

it("leaves an unlabelled meter without an id of its own", () => {
	render(<Meter aria-label="Battery" value={0.6} />);
	expect(screen.getByRole("meter", { name: "Battery" })).not.toHaveAttribute("id");
});

it("marks a limit on the bar and warns above it unless the thresholds say otherwise", () => {
	const ref = createRef<HTMLMeterElement>();
	const { container, rerender } = render(
		<Meter ref={ref} label="Weekly usage" lang="en" limit={0.8} limitLabel="Limit 80%" value={0.87} />,
	);
	const gauge = screen.getByRole("meter", { name: "Weekly usage" });
	expect(gauge).toBe(ref.current);
	expect(gauge).toHaveAccessibleDescription("Limit 80%");
	expect(gauge).toHaveAttribute("aria-valuetext", "87%");
	expect(ref.current).toMatchObject({ high: 0.8, optimum: 0 });
	expect(container.querySelector(".baui-gauge-limit")).toHaveStyle({ insetInlineStart: "calc(80% - 1px)" });
	rerender(
		<Meter
			aria-label="Weekly usage"
			dir="rtl"
			high={110}
			lang="en"
			limit={95}
			max={120}
			min={20}
			optimum={120}
			value={70}
		/>,
	);
	expect(container.querySelector(".baui-gauge")).toHaveAttribute("dir", "rtl");
	const unlabelled = screen.getByRole("meter", { name: "Weekly usage" });
	expect(unlabelled).toMatchObject({ high: 110, optimum: 120 });
	expect(unlabelled).toHaveAccessibleDescription("75%");
	expect(container.querySelector(".baui-gauge-limit")).toHaveStyle({ insetInlineStart: "calc(75% - 1px)" });
	expect(screen.queryByText("50%")).toBeNull();
	rerender(<Meter aria-label="Weekly usage" limit={60} low={10} max={100} value={50} />);
	expect(screen.getByRole("meter")).toMatchObject({ high: 60, optimum: 10 });
	rerender(<Meter aria-label="Weekly usage" limit={60} max={100} min="20" value={50} />);
	expect(screen.getByRole("meter")).toMatchObject({ high: 60, optimum: 20 });
});

it("passes a tone to the meter only when the caller sets one", () => {
	const { rerender } = render(<Meter label="Storage" value={0.4} />);
	const gauge = screen.getByRole("meter", { name: "Storage" });
	expect(gauge).not.toHaveAttribute("data-tone");
	rerender(<Meter label="Storage" tone="mint" value={0.4} />);
	expect(gauge).toHaveAttribute("data-tone", "mint");
});
