import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement } from "react";

import Alert from "./Alert";

test("an urgent correction wraps in the available width", async ({ colorScheme, page }) => {
	const message = "The connection was interrupted. Reconnect and submit the report again.";
	await openUI(page, createElement(Alert, null, message), colorScheme);
	const error = page.getByRole("alert");
	await expect(error).toHaveText(message);
	expect(await error.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(
		await error.evaluate((el) => el.clientWidth),
	);
});
