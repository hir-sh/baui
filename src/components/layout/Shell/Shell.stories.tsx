import { AllComponents as Parts } from "@stories/all/AllComponents";
import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { Store } from "@stories/forma/Store";
import { overview } from "@stories/layout";
import { Shop } from "@stories/shop/Shop";

import Heading from "@/components/foundations/Heading";
import Dashboard from "@/components/layout/Dashboard";
import Stack from "@/components/layout/Stack";

import Shell from "./Shell";

export default { title: "Layout/Shell", component: Shell };

/**
 * The flagship: an online shop's back office. The sidebar and the search palette open its nine pages, from orders and
 * stock to the calendar and the storefront. The direction toolbar switches it to Arabic.
 */
export const Forma = {
	render: (_args: object, { globals }: { globals: Record<string, unknown> }) => (
		<Store locale={globals["direction"] === "rtl" ? "ar" : "en"} />
	),
};

/** The same store in Arabic, right to left, with Arabic digits, dates and plural forms. */
export const FormaArabic = { ...Forma, name: "Forma Arabic", globals: { direction: "rtl" } };

/** The back office of a furniture shop. */
export const FormaShop = {
	render: (_args: object, { globals }: { globals: Record<string, unknown> }) => (
		<Shop locale={globals["direction"] === "rtl" ? "ar" : "en"} />
	),
};

/** The own example of every public component on one page. The direction toolbar switches to the Arabic ones. */
export const AllComponents = {
	render: (_args: object, { globals }: { globals: Record<string, unknown> }) => (
		<Parts language={globals["direction"] === "rtl" ? "Translated" : "Playground"} />
	),
};

export const Playground = example("Shell", {}, (props) => (
	<Shell {...props}>
		<Stack>
			<Heading level={1}>{props.lang === "ar" ? "نظرة عامة على المتجر" : "Overview"}</Heading>
			<Dashboard>{props.lang === "ar" ? ar.overview : overview}</Dashboard>
		</Stack>
	</Shell>
));

export const Translated = translated(Playground);
