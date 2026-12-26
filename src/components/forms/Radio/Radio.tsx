import type { ReactElement } from "react";

import Choice, { type ChoiceProps } from "@/components/forms/Choice";

/**
 * Give related radios the same name and distinct values.
 *
 * @use One of a few choices that need an explanation, such as delivery options.
 * @instead Segmented for short choices without one.
 * @instead Select for more than about six.
 * @instead Checkbox when several can be true.
 * @tip Put them into a FieldGroup. Its label asks the question.
 * @avoid Leaving all of them empty when most people take the same one.
 */
const Radio = (props: ChoiceProps): ReactElement => <Choice {...props} type="radio" />;

export default Radio;
