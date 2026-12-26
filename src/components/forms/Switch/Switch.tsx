import type { ReactElement } from "react";

import Choice, { type ChoiceProps } from "@/components/forms/Choice";

/**
 * Use a stable label for a setting that takes effect immediately.
 *
 * @use A setting that is on or off and applies at once.
 * @instead Checkbox in a form with a button to save.
 * @instead Segmented for a choice between two named things.
 * @avoid One that only counts after a save button. People leave the page and lose it.
 */
const Switch = (props: ChoiceProps): ReactElement => <Choice {...props} type="switch" />;

export default Switch;
