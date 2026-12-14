import type { Locator } from "@playwright/test";

import { checkFocus } from "./checks.ts";

export const activateFirst = async (link: Locator, touch: boolean) => {
	if (touch) {
		await link.tap();
	} else {
		await link.page().keyboard.press("Tab");
		await checkFocus(link);
		await link.page().keyboard.press("Enter");
	}
};
