import { useEffect, useSyncExternalStore } from "react";

const pages = [
	"home",
	"orders",
	"products",
	"inbox",
	"customers",
	"calendar",
	"analytics",
	"settings",
	"more",
] as const;
export type Page = (typeof pages)[number];

const subscribe = (onChange: () => void) => {
	addEventListener("hashchange", onChange);
	return () => {
		removeEventListener("hashchange", onChange);
	};
};

const find = (address: string) => pages.find((page) => page === address.split("/")[0]);

// How far down people left each address. The way back from an order, and the browser's, leads to the same row.
const left = new Map<string, number>();
const seen = "seen";
let latest = "home";
let top = 0;

const read = () => {
	const address = location.hash.slice(1) || "home";
	// A link to a part of the page, such as the skip link, stays on its page.
	if (find(address) && address !== latest) {
		left.set(latest, scrollY);
		const back = history.state === seen || latest.startsWith(`${address}/`);
		top = back ? (left.get(address) ?? 0) : 0;
		latest = address;
	}
	return latest;
};

export interface Route {
	page: Page;
	/** What is open on the page, such as an order number. */
	id: string | undefined;
}

/** The page and what is open on it, from the address. Links, bookmarks and the back button stay native. */
export const useRoute = (): Route => {
	const address = useSyncExternalStore(subscribe, read, () => "home");
	const [, ...rest] = address.split("/");
	const page = find(address) ?? "home";
	useEffect(() => {
		history.scrollRestoration = "manual";
		scrollTo({ top, behavior: "instant" });
		history.replaceState(seen, "");
	}, [address]);
	return { page, id: rest.join("/") || undefined };
};

// The widths from which SplitLayout (52rem) and InboxLayout (39rem) put the list beside what is open, plus the folded
// sidebar and the gutters around them. They change with those layouts.
const rooms = { inbox: 48, split: 62 };

/** Whether the page has room for a list beside what is open. */
export const useRoom = (layout: keyof typeof rooms) => {
	const query = `(width >= ${String(rooms[layout])}rem)`;
	return useSyncExternalStore(
		(onChange) => {
			const media = matchMedia(query);
			media.addEventListener("change", onChange);
			return () => {
				media.removeEventListener("change", onChange);
			};
		},
		() => matchMedia(query).matches,
		() => true,
	);
};

export const go = (address: string) => {
	location.hash = address;
};
