import { example } from "@stories/example";
import { conversation, history } from "@stories/messaging";

import ChatLog from "./ChatLog";

export default { title: "Messaging/ChatLog", component: ChatLog };

export const Playground = example("ChatLog", { ...conversation, followLatest: true }, (props) => (
	<ChatLog {...props}>{history}</ChatLog>
));
