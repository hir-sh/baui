import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import CodeBlock from "./CodeBlock";

it("names the scrolling code by its title and keeps every line and tab", () => {
	const ref = createRef<HTMLElement>();
	render(
		<CodeBlock ref={ref} aria-label="Not read" className="embed" id="embed" title="For your website">
			{"<script\n\tasync>"}
		</CodeBlock>,
	);
	expect(ref.current).toBe(screen.getByRole("figure"));
	expect(ref.current).toHaveClass("baui-code-block", "embed");
	expect(ref.current).toHaveAttribute("id", "embed");
	const code = screen.getByRole("region", { name: "For your website" });
	expect(code.textContent).toBe("<script\n\tasync>");
	expect(code).not.toHaveAttribute("aria-label");
	expect(code.firstElementChild).toHaveAttribute("translate", "no");
	expect(code).toHaveAttribute("tabindex", "0");
	expect(screen.getByRole("figure").children).toHaveLength(2);
});

it("takes a label in place of an empty title, controls and the spans of a highlighter", () => {
	render(
		<CodeBlock actions={<button type="button">Copy</button>} aria-label="Command" tabIndex={-1} title="">
			curl <span data-tone="blue">--head</span>
		</CodeBlock>,
	);
	const figure = screen.getByRole("figure");
	expect(figure).not.toHaveAttribute("aria-label");
	expect(figure.querySelector("figcaption")).toBeNull();
	const code = screen.getByRole("region", { name: "Command" });
	expect(code).not.toHaveAttribute("aria-labelledby");
	expect(code).toHaveTextContent("curl --head");
	expect(code).toHaveAttribute("tabindex", "-1");
	expect(screen.getByRole("button", { name: "Copy" }).parentElement).toHaveClass("baui-code-actions");
	expect(screen.getByRole("button").compareDocumentPosition(code)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});
