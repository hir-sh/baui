import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { composer, Replies } from "@stories/messaging";

import Stack from "@/components/layout/Stack";

import ChatComposer from "./ChatComposer";

export default { title: "Messaging/ChatComposer", component: ChatComposer };

export const Playground = example("ChatComposer", composer, (props) => (
	<Stack>
		<Replies {...props} />
	</Stack>
));

export const Translated = translated(Playground, { ...ar.composer });
