import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { composer, Replies } from "@stories/messaging";

import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import ChatComposer from "./ChatComposer";

export default { title: "Messaging/ChatComposer", component: ChatComposer };

const charactersLeft = (left: number) => `${String(left)} characters left`;

export const Playground = example(
	"ChatComposer",
	{
		...composer,
		field: { ...composer.field, maxLength: 500 },
		hint: "Enter sends. Shift+Enter adds a line.",
		remaining: charactersLeft,
		disabled: false,
		sending: false,
		submitOnEnter: true,
	},
	(props) => (
		<Panel>
			<Stack>
				<Replies {...props} />
			</Stack>
		</Panel>
	),
	{
		remaining: {
			control: "select",
			options: ["Characters left", "Hidden"],
			mapping: { "Characters left": charactersLeft, Hidden: undefined },
		},
	},
);

export const Translated = translated(Playground, {
	...ar.composer,
	field: { ...ar.composer.field, maxLength: 500 },
	hint: "اضغط Enter للإرسال و Shift+Enter لسطر جديد.",
	remaining: (left) => `${left.toLocaleString("ar-EG")} حرفًا متبقيًا`,
});

export const Sending = { ...Playground, args: { ...Playground.args, sending: true } };

export const Closed = {
	...Playground,
	args: { ...Playground.args, disabled: true, hint: "This conversation is closed." },
};
