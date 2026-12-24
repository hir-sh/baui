import { useState } from "react";

import { useShop } from "../shop";

export const valuesOf = (form: HTMLFormElement): Record<string, string> =>
	Object.fromEntries(
		Array.from(new FormData(form)).flatMap(([name, value]) => (typeof value === "string" ? [[name, value]] : [])),
	);

/** What people left in a form of the settings, or nothing when they never touched it. */
export const useKept = (form: string) => {
	const { forms } = useShop();
	const [values] = useState(forms[form]?.values);
	return values;
};
