import type { ReactElement } from "react";

import Choice, { type ChoiceProps } from "@/components/forms/Choice";

/** Use a stable label for a setting that takes effect immediately. */
const Switch = (props: ChoiceProps): ReactElement => <Choice {...props} type="switch" />;

export default Switch;
