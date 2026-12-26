import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Stars from "./Stars";

const row = () => document.querySelector<HTMLElement>(".baui-stars-row");
const share = () => row()?.style.getPropertyValue("--baui-stars-share");

it("fills the stars by the share of the score", () => {
	const { rerender } = render(
		<Stars className="score" id="s" label="4.5 out of 5 stars" value={4.5}>
			128 reviews
		</Stars>,
	);
	const stars = row();
	expect(screen.getByText("4.5 out of 5 stars")).toBeInTheDocument();
	expect(stars).toHaveAttribute("aria-hidden", "true");
	expect(share()).toBe("0.9");
	expect(stars?.style.getPropertyValue("--baui-stars-count")).toBe("5");
	expect(stars?.parentElement).toHaveClass("baui-stars", "score");
	expect(stars?.parentElement).toHaveAttribute("id", "s");
	expect(stars?.parentElement).toHaveTextContent("128 reviews");
	for (const [value, text] of [
		[12, "1"],
		[-1, "0"],
		[5, "0.5"],
	] as const) {
		rerender(<Stars label="Score" max={10} value={value} />);
		expect(share()).toBe(text);
	}
	expect(row()?.style.getPropertyValue("--baui-stars-count")).toBe("10");
});
