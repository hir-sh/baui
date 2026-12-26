import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/**
 * A short piece of code within a sentence, such as a key, a file name or a command. It reads from left to right in every
 * language and stays as it is when a browser translates the page.
 *
 * @use A word people type or look for exactly as it stands, in a line of text or a table cell.
 * @instead CodeBlock for several lines, or for something people copy.
 * @instead Kbd for a key to press.
 * @avoid Marking names, buttons or amounts with it.
 */
const Code = ({ className, dir = "ltr", ...props }: ComponentPropsWithRef<"code">) => (
	<code dir={dir} translate="no" {...props} className={classes("baui-code", className)} />
);

export default Code;
