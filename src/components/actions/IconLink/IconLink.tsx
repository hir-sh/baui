import type { ComponentProps, ReactElement } from "react";

import Link from "@/components/actions/Link";
import { classes } from "@/shared/classes";

type IconLinkProps = Omit<ComponentProps<typeof Link>, "newTabLabel"> &
	({ "aria-label": string } | { "aria-labelledby": string });

/**
 * A single icon that leads to another page. Give it a translated name for the place, with aria-label or
 * aria-labelledby.
 *
 * @use A place whose symbol everyone knows, such as back to the list, a profile on another site or the cart.
 * @instead IconButton when something happens on this page.
 * @instead Link when the symbol needs a word.
 * @avoid A symbol that people have to guess. Then write the word.
 * @tip Name the place: "Back to all orders", not "Back".
 */
const IconLink = ({ className, variant = "secondary", ...props }: IconLinkProps): ReactElement => (
	<Link {...props} className={classes("baui-icon-button", className)} variant={variant} />
);

export default IconLink;
