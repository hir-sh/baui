import type { ReactElement } from "react";

import Choice, { type ChoiceProps } from "@/components/forms/Choice";

/** Supply a value when several checkboxes share a form name. */
const Checkbox = (props: ChoiceProps): ReactElement => <Choice {...props} type="checkbox" />;

export default Checkbox;
