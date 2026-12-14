import type { ComponentPropsWithRef, ReactNode } from "react";

import { classes } from "@/shared/classes";

type DisclosureProps = ComponentPropsWithRef<"details"> & {
	summary: ReactNode;
	summaryProps?: ComponentPropsWithRef<"summary">;
};

/** Give related disclosures the same unique name for a native single-open accordion. */
const Disclosure = ({ children, className, summary, summaryProps, ...props }: DisclosureProps) => (
	<details className={classes("baui-disclosure", className)} {...props}>
		<summary {...summaryProps}>{summary}</summary>
		<div>{children}</div>
	</details>
);

export default Disclosure;
