import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/**
 * Set rows for a fixed initial height or omit it to grow with the content.
 *
 * @use Text of more than one line, such as a note.
 * @instead Input for one line.
 * @instead ChatComposer to answer in a conversation.
 * @avoid Two lines for a long answer. The height says how much people should write.
 */
const Textarea = ({ className, ...props }: ComponentPropsWithRef<"textarea">): ReactElement => (
	<textarea {...props} className={classes("baui-textarea", className)} />
);

export default Textarea;
