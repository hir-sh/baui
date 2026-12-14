import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Step from "@/components/navigation/Step";

import Stepper from "./Stepper";

test("long step names stay in reading order", async ({ colorScheme, page }) => {
	const steps = ["Lieferadresse", "Zahlungsinformationen", "Bestellzusammenfassung"];
	await openUI(
		page,
		h(
			Stepper,
			{ lang: "de", "aria-label": "Bestellung" },
			steps.map((name) => h(Step, { key: name }, name)),
		),
		colorScheme,
	);
	await expect(page.getByRole("list", { name: "Bestellung" }).getByRole("listitem")).toHaveText(steps);
});
