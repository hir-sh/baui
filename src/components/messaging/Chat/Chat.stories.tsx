import { example } from "@stories/example";
import { composer, conversation, Replies } from "@stories/messaging";

import Heading from "@/components/foundations/Heading";

import Chat from "./Chat";

export default { title: "Messaging/Chat", component: Chat };

export const Playground = example("Chat", conversation, (props) => (
	<Chat {...props}>
		<Heading>Order #1042</Heading>
		<Replies {...composer} />
	</Chat>
));
