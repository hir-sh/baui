import { AllComponents as Parts } from "@stories/all/AllComponents";
import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { overview } from "@stories/layout";
import { Shop } from "@stories/shop/Shop";
import { Landing as LandingPage } from "@stories/starters";

import Heading from "@/components/foundations/Heading";
import Dashboard from "@/components/layout/Dashboard";
import Stack from "@/components/layout/Stack";

import Shell from "./Shell";

export default { title: "Layout/Shell", component: Shell };

/**
 * The flagship: the back office of a furniture shop. Pack an order, answer a customer, plan a day or look at two years
 * of sales. Every number comes from the same orders. The direction toolbar switches it to Arabic.
 */
export const Forma = {
	render: (_args: object, { globals }: { globals: Record<string, unknown> }) => (
		<Shop locale={globals["direction"] === "rtl" ? "ar" : "en"} />
	),
};

/** The same shop in Arabic, right to left, with Arabic digits, dates and plural forms. */
export const FormaArabic = { ...Forma, name: "Forma Arabic", globals: { direction: "rtl" } };

/** A page for people who do not know the product yet: what it is, how it works, what it costs. */
export const Landing = {
	name: "Forma Landing",
	render: (_args: object, { globals }: { globals: Record<string, unknown> }) => (
		<LandingPage mode={globals["mode"] === "dark" ? "dark" : "light"} />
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
