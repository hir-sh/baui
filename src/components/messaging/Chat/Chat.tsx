import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/** Compose a heading, ChatLog and ChatComposer inside a named conversation. */
const Chat = ({ className, ...props }: ComponentPropsWithRef<"section">) => (
	<section className={classes("aui-panel aui-chat", className)} {...props} />
);

export default Chat;
