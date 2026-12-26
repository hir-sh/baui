import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { fakeBrowser } from "./editor";
import { showEditor } from "./show";

// Tiptap looks for Next.js while it loads.
vi.hoisted(() => {
	Object.assign(globalThis, { next: {} });
});

fakeBrowser();

it("shows the editor at once in a Next.js app", () => {
	const { text } = showEditor("<p>One</p>");
	expect(text).toHaveTextContent("One");
	expect(screen.getByRole("toolbar")).toBeInTheDocument();
});
