import { useEffect, useState, useSyncExternalStore } from "react";

import { type Page, pages } from "./data";

const subscribe = (onChange: () => void) => {
	addEventListener("hashchange", onChange);
	return () => {
		removeEventListener("hashchange", onChange);
	};
};

// A dialog stays modal when a link or the back button hides its page, which would block the whole store.
const closeHidden = () => {
	for (const layer of document.querySelectorAll<HTMLElement>("dialog:modal, :popover-open")) {
		if (layer instanceof HTMLDialogElement && !layer.checkVisibility()) {
			layer.close();
		} else if (layer.popover !== null && !layer.checkVisibility()) {
			layer.hidePopover();
		}
	}
};

/**
 * The page named by the address bar's fragment, so links, history and bookmarks stay native.
 * CSS shows it through :target. This hook tells the navigation, the title and the skip link.
 */
export const usePage = (): { page: Page; fragment: string } => {
	const fragment = useSyncExternalStore(
		subscribe,
		() => location.hash.slice(1),
		() => "",
	);
	useEffect(() => {
		// A bookmarked fragment is looked up before the pages render. Following it again finds its page.
		if (location.hash && !document.querySelector(":target")) {
			location.replace(location.hash);
		}
	}, []);
	useEffect(closeHidden, [fragment]);
	return { page: pages.find(({ page }) => page === fragment)?.page ?? "overview", fragment };
};

// Between a phone and a wide desktop the sidebar would take a third of the page.
const tablet = "(39rem <= width < 76rem)";
const watchTablet = (onChange: () => void) => {
	const query = matchMedia(tablet);
	query.addEventListener("change", onChange);
	return () => {
		query.removeEventListener("change", onChange);
	};
};

/** Starts the sidebar as an icon rail on tablets. The menu button overrules that. */
export const useRail = () => {
	const narrow = useSyncExternalStore(
		watchTablet,
		() => matchMedia(tablet).matches,
		() => false,
	);
	const [choice, setChoice] = useState<boolean>();
	return { collapsed: choice ?? narrow, onCollapsedChange: setChoice };
};

const findDialog = (id: string) => {
	const dialog = document.getElementById(id);
	return dialog instanceof HTMLDialogElement ? dialog : undefined;
};

/** Opens a dialog of the current page from a script, such as after a day in the calendar was picked. */
export const showDialog = (id: string) => {
	findDialog(id)?.showModal();
};

/** Goes to a dialog's page and opens it there. On a hidden page, it would block the store without being seen. */
export const showDialogOn = (page: Page, id: string) => {
	location.hash = page;
	showDialog(id);
};

/** Closes a dialog of the store from a script, such as the drawer below a finished dialog. */
export const closeDialog = (id: string) => {
	findDialog(id)?.close();
};
