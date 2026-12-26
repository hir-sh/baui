import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/**
 * Compose a heading, ChatLog and ChatComposer inside a named conversation.
 *
 * @use A conversation people take part in, with messages and a field to answer.
 * @instead Timeline for a history nobody answers.
 * @instead InboxLayout when there are several conversations.
 * @avoid Notes under a record that nobody answers soon. A Timeline fits those.
 */
const Chat = ({ className, ...props }: ComponentPropsWithRef<"section">) => (
	<section className={classes("baui-panel baui-chat", className)} {...props} />
);

export default Chat;
