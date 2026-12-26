import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

type ProseProps = ComponentPropsWithRef<"div">;

/**
 * Gives plain HTML the look of an article: line length, line height, bullets and room above headings. It styles
 * headings, paragraphs, lists, links, quotes, tables, code and pictures, so text from an editor or a Markdown file needs
 * no classes. Components inside keep their own look.
 *
 * @use Text people read: a help article, a post, terms or a changelog.
 * @instead Text for the words of an app.
 * @instead DataTable for figures people sort, or a table of many columns.
 * @instead List for rows of things to open.
 * @tip Start with a sentence that gives the answer, and break the text with a heading every few paragraphs.
 * @tip Put a TableOfContents beside it in an AsideLayout once it has more than three headings.
 * @avoid Whole pages in it. It is only as wide as a line can be read.
 */
const Prose = ({ className, ...props }: ProseProps): ReactElement => (
	<div {...props} className={classes("baui-prose", className)} />
);

export default Prose;
