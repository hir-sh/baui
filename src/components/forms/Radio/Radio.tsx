import type { ReactElement } from "react";

import Choice, { type ChoiceProps } from "@/components/forms/Choice";

/** Give related radios the same name and distinct values. */
const Radio = (props: ChoiceProps): ReactElement => <Choice {...props} type="radio" />;

export default Radio;
