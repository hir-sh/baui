import { expect, it } from "vitest";

import { tokens } from "../src/tokens/index.ts";
import { tokenNames } from "../tools/styles.ts";

it("exposes a live reference for every CSS token, including responsive overrides", () => {
	expect(tokens).toEqual(Object.fromEntries(tokenNames().map((name) => [name, `var(${name})`])));
});
