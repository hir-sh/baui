import { type ComponentPropsWithRef, type ReactNode, useId } from "react";

import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

type CodeBlockProps = Omit<ComponentPropsWithRef<"figure">, "title"> & {
	/** Name of the code for screen readers when it has no title. */
	"aria-label"?: string;
	/** Controls at the end of the first line, such as a CopyButton with the same text as its value. */
	actions?: ReactNode;
	/** The code as text, or as spans from a highlighter. A span with a data-tone, such as "blue", takes a color that is readable in both themes. */
	children: ReactNode;
	/** The lines take focus, so the arrow keys scroll them. Set -1 when they always fit. */
	tabIndex?: number;
	/** What the code is or where it goes, such as "For your website". */
	title?: ReactNode;
};

/**
 * Several lines of code on a soft ground. Long lines scroll sideways, also with the arrow keys, and read from left to
 * right in every language. Printed lines wrap.
 *
 * @use A snippet to paste somewhere else, a command, a log or an error report.
 * @instead Code for a word within a sentence.
 * @tip Put a CopyButton in `actions` when people need the text elsewhere.
 * @tip Give each block on a page a title of its own, because screen readers list them by it.
 * @avoid Raw errors for people who do not write code. Tell them what happened in words.
 */
const CodeBlock = ({
	actions,
	"aria-label": label,
	children,
	className,
	tabIndex = 0,
	title,
	...props
}: CodeBlockProps) => {
	const id = useId();
	const titled = filled(title);
	return (
		<figure {...props} className={classes("baui-code-block", className)}>
			{titled && <figcaption id={id}>{title}</figcaption>}
			{filled(actions) && <div className="baui-code-actions">{actions}</div>}
			<section
				aria-label={titled ? undefined : label}
				aria-labelledby={titled ? id : undefined}
				className="baui-code-lines baui-scroll-fade"
				tabIndex={tabIndex}
			>
				<pre translate="no">
					<code>{children}</code>
				</pre>
			</section>
		</figure>
	);
};

export default CodeBlock;
