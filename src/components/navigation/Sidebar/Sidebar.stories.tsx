import { choice, example, translated } from "@stories/example";
import { account, brand, links, names, page } from "@stories/sidebar";
import { fn } from "storybook/test";

import Sidebar from "./Sidebar";

export default { title: "Navigation/Sidebar", component: Sidebar };

const report = fn();

export const Playground = example(
	"Sidebar",
	{ ...names(), defaultCollapsed: false, onCollapsedChange: report },
	(props) =>
		page(
			<Sidebar {...props} brand={brand(props.lang)} footer={account(props.lang)}>
				{links(props.lang)}
			</Sidebar>,
			props.lang,
		),
	{ onCollapsedChange: choice("Log the state", report) },
);

export const Translated = translated(Playground, names("ar"));

/** Starts as the icon rail on wider screens. Hover or focus a link for its name, or open a group to see the labels. */
export const Rail = { ...Playground, name: "Rail", args: { ...Playground.args, defaultCollapsed: true } };
