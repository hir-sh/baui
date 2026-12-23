import { render } from "@testing-library/react";
import { expect, test } from "vitest";

import LinkCount from "./LinkCount";

const view = (props: Parameters<typeof LinkCount>[0]) => render(<LinkCount {...props} />).container;

test("a pill follows a space, so the count stays apart from the label in the link's name", () => {
	const container = view({ count: 7 });
	expect(container.textContent).toBe(" 7");
	expect(container.lastElementChild).toHaveClass("baui-badge", "baui-navbar-count");
	expect(container.lastElementChild).toHaveAttribute("data-variant", "count");
	expect(container.querySelector("[aria-hidden]")).toBeNull();
});

test("a label is read in place of the number", () => {
	const container = view({ count: 2, countLabel: "2 unread" });
	expect(container.querySelector("[aria-hidden='true']")).toHaveTextContent(/^2$/u);
	expect(container.querySelector(".baui-sr")).toHaveTextContent("2 unread");
});

test("an absent, zero, false or empty count renders nothing", () => {
	for (const count of [undefined, 0, false, ""]) {
		expect(view({ count, countLabel: "None" })).toBeEmptyDOMElement();
	}
});
