import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it } from "vitest";

import Swatch from "./Swatch";

const sample = () => document.querySelector(".baui-swatch-sample");

it("is a native radio named by its color and its addition", async () => {
	const ref = createRef<HTMLInputElement>();
	render(
		<form aria-label="Order">
			<Swatch
				ref={ref}
				className="wide"
				color="#6b4a34"
				detail="+ €40"
				label="Smoked oak"
				name="wood"
				value="smoked"
			/>
			<Swatch color="#d7b98e" label="Natural oak" name="wood" value="natural" defaultChecked />
		</form>,
	);
	const smoked = screen.getByRole("radio", { name: /^Smoked oak\s*\+ €40$/u });
	expect(smoked).toBe(ref.current);
	expect(smoked).toHaveClass("wide");
	expect(smoked.parentElement).toHaveClass("baui-swatch", { exact: true });
	expect(smoked.parentElement).not.toHaveAttribute("data-hide-label");
	await userEvent.click(screen.getByText("Smoked oak"));
	expect(screen.getByRole("form")).toHaveFormValues({ wood: "smoked" });
	expect(sample()).toHaveStyle({ backgroundColor: "#6b4a34" });
	expect(sample()).toHaveAttribute("aria-hidden", "true");
	expect(screen.getByRole("radio", { name: "Natural oak" }).parentElement?.querySelector("small")).toBeNull();
});

it("shows a picture of the material and can hide its name", () => {
	render(<Swatch label="Linen" src="/linen.webp" style={{ margin: 0 }} hideLabel />);
	expect(sample()?.getAttribute("style")).toContain("/linen.webp");
	const swatch = screen.getByRole("radio", { name: "Linen" });
	expect(swatch.parentElement).toHaveAttribute("data-hide-label", "true");
	expect(swatch).toHaveStyle({ margin: 0 });
});

it("takes a picture whose address holds quotes", () => {
	render(<Swatch label="Dots" src={`data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>`} />);
	expect(sample()?.getAttribute("style")).toContain(String.raw`xmlns=\"http`);
});

it("draws no picture for a plain color", () => {
	render(<Swatch color="red" label="Red" />);
	expect(sample()?.getAttribute("style")).not.toContain("background-image");
});
