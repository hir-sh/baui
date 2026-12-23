import { choice, example, translated } from "@stories/example";
import { brand, fixed, links, names, page } from "@stories/sidebar";
import { fn } from "storybook/test";

import Sidebar from "./Sidebar";

export default { title: "Navigation/Sidebar", component: Sidebar };

const report = fn();
const states = { control: "select", options: [false, true, "auto"] };

export const Playground = example(
	"Sidebar",
	{ ...names(), defaultCollapsed: false, onCollapsedChange: report },
	(props) =>
		page(
			<Sidebar {...props} brand={brand(props.lang)} {...fixed(props.lang)}>
				{links(props.lang)}
			</Sidebar>,
			props.lang,
		),
	{ collapsed: states, defaultCollapsed: states, onCollapsedChange: choice("Log the state", report) },
);

export const Translated = translated(Playground, names("ar"));

/** Starts as the icon rail on wider screens. Hover or focus a link for its name, or open a group to see the labels. */
export const Rail = { ...Playground, name: "Rail", args: { ...Playground.args, defaultCollapsed: true } };

/** The page decides, for example while its own list needs the room, so no menu button shows. A group opens the labels over the page. */
export const PageOwned = {
	...Playground,
	name: "Page owned",
	args: { ...Playground.args, collapsed: true, onCollapsedChange: undefined },
};

/** A rounded panel beside the page instead of the window's edge. */
export const Floating = { ...Playground, name: "Floating", args: { ...Playground.args, variant: "floating" as const } };

/** Icons on tablets and labels from 76rem, until someone presses the menu button. */
export const Automatic = {
	...Playground,
	name: "Automatic",
	args: { ...Playground.args, defaultCollapsed: "auto" as const },
};
