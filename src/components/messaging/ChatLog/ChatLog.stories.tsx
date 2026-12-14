import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { conversation, history } from "@stories/messaging";

import ChatLog from "./ChatLog";

export default { title: "Messaging/ChatLog", component: ChatLog };

export const Playground = example("ChatLog", { ...conversation, followLatest: true }, (props) => (
	<ChatLog {...props}>{props.lang === "ar" ? ar.history : history}</ChatLog>
));

export const Translated = translated(Playground, { "aria-label": "محادثة بخصوص الطلب رقم ١٠٤٢" });
