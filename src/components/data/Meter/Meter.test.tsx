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
