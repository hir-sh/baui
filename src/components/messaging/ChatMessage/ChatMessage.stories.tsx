import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { conversation, message } from "@stories/messaging";

import ChatLog from "@/components/messaging/ChatLog";

import ChatMessage from "./ChatMessage";

export default { title: "Messaging/ChatMessage", component: ChatMessage };

export const Playground = example("ChatMessage", { ...message, outgoing: false }, (props) => (
	<ChatLog {...conversation}>
		<ChatMessage {...props} />
	</ChatLog>
));

export const Translated = translated(Playground, { ...ar.message });
