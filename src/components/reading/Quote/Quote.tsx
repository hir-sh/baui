import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

type QuoteProps = ComponentPropsWithRef<"figure"> & {
	/** The words, without quotation marks. */
	children: ReactNode;
	/** Who said it. */
	by: ReactNode;
	/** What the person does, such as "Runs a bakery in Ulm". */
	detail?: ReactNode;
	/** An Avatar with an empty alt. */
	media?: ReactNode;
	/** "lg" for a voice that leads a part of a landing page. */
	size?: "md" | "lg" | undefined;
	/** Address of the source. */
	cite?: string;
};

/**
 * Words somebody said, with their name. Browsers add the quotation marks of the page's language.
 *
 * @use A voice of a customer on a landing page, or a passage from somewhere else in an article.
 * @instead Alert with `role="note"` for a note of your own.
 * @tip One specific sentence with a number or a thing in it says more than praise.
 * @avoid Invented people. Leave it out until somebody said something.
 */
const Quote = ({ by, children, cite, className, detail, media, size, ...props }: QuoteProps): ReactElement => (
	<figure {...props} className={classes("baui-quote", className)} data-size={size}>
		<blockquote cite={cite}>
			<q>{children}</q>
		</blockquote>
		<figcaption>
			{media}
			<span>
				<strong>{by}</strong>
				{filled(detail) && <small>{detail}</small>}
			</span>
		</figcaption>
	</figure>
);

export default Quote;
