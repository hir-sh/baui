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
