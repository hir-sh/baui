import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { composer, conversation, keys, Replies } from "@stories/messaging";

import Heading from "@/components/foundations/Heading";

import Chat from "./Chat";

export default { title: "Messaging/Chat", component: Chat };

export const Playground = example("Chat", conversation, (props) => (
	<Chat {...props}>
		<Heading>{props.lang === "ar" ? "الطلب رقم ١٠٤٢" : "Order #1042"}</Heading>
		<Replies
			{...(props.lang === "ar" ? ar.composer : composer)}
			hint={props.lang === "ar" ? keys.ar : keys.en}
			lang={props.lang}
			hideLabel
		/>
	</Chat>
));

export const Translated = translated(Playground, { "aria-label": "متابعة طلب العميل رقم ١٠٤٢" });
