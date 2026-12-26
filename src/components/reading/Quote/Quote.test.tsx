import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Quote from "./Quote";

it("ties the words to the person who said them", () => {
	const { rerender } = render(
		<Quote by="Clara Moreau" cite="/clara" className="voice" detail="Runs a bakery" media={<i>CM</i>} size="lg">
			We close on Friday now.
		</Quote>,
	);
	const figure = screen.getByRole("figure");
	expect(figure).toHaveClass("baui-quote", "voice");
	expect(figure).toHaveAttribute("data-size", "lg");
	expect(screen.getByRole("blockquote")).toHaveAttribute("cite", "/clara");
	expect(screen.getByText("We close on Friday now.").tagName).toBe("Q");
	expect(screen.getByText("Runs a bakery").tagName).toBe("SMALL");
	expect(screen.getByText("CM").parentElement?.tagName).toBe("FIGCAPTION");
	rerender(<Quote by="Clara Moreau">We close on Friday now.</Quote>);
	expect(screen.getByText("Clara Moreau").parentElement?.children).toHaveLength(1);
});
