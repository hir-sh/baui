import { example, translated } from "@stories/example";

import Panel from "@/components/layout/Panel";

import InboxStepLink from "./InboxStepLink";

export default { title: "Messaging/InboxStepLink", component: InboxStepLink };

export const Playground = example(
	"InboxStepLink",
	{ children: "Conversations", href: "#conversations", to: "list" },
	(props) => (
		<Panel style={{ maxWidth: "20rem" }}>
			<InboxStepLink {...props} />
		</Panel>
	),
);

export const Translated = translated(Playground, { children: "المحادثات" });

/** An arrow alone at the start of a ChatHeader. */
export const Arrow = {
	...Playground,
	args: { "aria-label": "Conversations", href: "#conversations", to: "list" },
};
