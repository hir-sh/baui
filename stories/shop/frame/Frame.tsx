import { type ReactNode, useEffect, useRef } from "react";

import * as Ui from "../../../src";
import { conversations } from "../data/story";
import type { Route } from "../route";
import { useShop } from "../shop";
import { useText } from "../text";
import { Dock } from "./Dock";
import { Navigation } from "./Navigation";
import { Notifications } from "./Notifications";
import { Search } from "./Search";

/** Archive and similar actions take their own button away. The focus then goes on from the page and is not lost. */
const useFocusKeeper = () => {
	const mainRef = useRef<HTMLElement>(null);
	const usedRef = useRef<Element>(null);
	useEffect(() => {
		if (usedRef.current?.isConnected === false && document.activeElement === document.body) {
			mainRef.current?.focus({ preventScroll: true });
		}
	});
	return { mainRef, usedRef };
};

/** The sidebar, the dock of phones, the search and the messages around every page. */
export const Frame = ({ children, route }: { children: ReactNode; route: Route }) => {
	const { arabic, locale, say } = useText();
	const { waiting } = useShop();
	const { mainRef, usedRef } = useFocusKeeper();
	return (
		<Ui.Shell
			className="shop"
			dir={arabic ? "rtl" : "ltr"}
			lang={arabic ? locale : "en-GB"}
			onFocus={({ target }) => {
				usedRef.current = target;
			}}
		>
			<Ui.SkipLink href="#main">{say("Skip to the page", "انتقل إلى الصفحة")}</Ui.SkipLink>
			<Navigation {...route} />
			<main ref={mainRef} id="main" tabIndex={-1}>
				{children}
			</main>
			<Dock page={route.page} />
			<Search />
			<Notifications />
			<Ui.VisuallyHidden>
				<Ui.Status>
					{waiting > 0 && waiting < conversations.length ? say("New messages", "رسائل جديدة") : ""}
				</Ui.Status>
			</Ui.VisuallyHidden>
		</Ui.Shell>
	);
};
