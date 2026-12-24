import { example, translated } from "@stories/example";

import Heading from "@/components/foundations/Heading";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import InboxStepLink from "./InboxStepLink";

export default { title: "Messaging/InboxStepLink", component: InboxStepLink };

export const Playground = example(
	"InboxStepLink",
	{ children: "Conversations", href: "#conversations", to: "list" },
	(props) => (
		<Panel style={{ maxWidth: "20rem" }}>
			<Stack>
				<InboxStepLink {...props} />
				<Heading>{props.lang === "ar" ? "ليلى حسن" : "Avery Lee"}</Heading>
			</Stack>
		</Panel>
	),
);

export const Translated = translated(Playground, { children: "المحادثات" });

/** An arrow alone at the start of a ChatHeader. */
export const Arrow = {
	...Playground,
	args: { "aria-label": "Conversations", href: "#conversations", to: "list" },
};
