import type { IconName } from "./icons";

// Invented content for a small café that lets agents draft its posts, mail and website changes.

export type Kind = "post" | "story" | "reel" | "website" | "run" | "holiday";

export const kinds: Record<
	Kind,
	{ icon: IconName; label: string; tone: "blue" | "pink" | "peach" | "lime" | "lavender" | "yellow" }
> = {
	post: { icon: "camera", label: "Post", tone: "blue" },
	story: { icon: "camera", label: "Story", tone: "pink" },
	reel: { icon: "reel", label: "Reel", tone: "peach" },
	website: { icon: "browser", label: "Website change", tone: "lime" },
	run: { icon: "sparkle", label: "Agent run", tone: "lavender" },
	holiday: { icon: "flag", label: "Holiday", tone: "yellow" },
};

export type State = "ready" | "posted" | "waiting" | "skipped" | "done" | "live" | "stopped";

export const states: Record<State, { icon: IconName; label: string; tone?: "success" | "warning" | "danger" }> = {
	ready: { icon: "check", label: "Ready", tone: "success" },
	posted: { icon: "check", label: "Posted", tone: "success" },
	live: { icon: "check", label: "Live", tone: "success" },
	waiting: { icon: "clock", label: "Waiting for your OK", tone: "warning" },
	skipped: { icon: "pause", label: "Skipped", tone: "warning" },
	stopped: { icon: "stop", label: "Stopped", tone: "danger" },
	done: { icon: "check", label: "Done" },
};

export const week = [
	{ day: "Mon", date: "7", items: 2 },
	{ day: "Tue", date: "8", items: 1 },
	{ day: "Wed", date: "9", items: 3 },
	{ day: "Thu", date: "10", items: 2, today: true },
	{ day: "Fri", date: "11", items: 1 },
	{ day: "Sat", date: "12", items: 2 },
	{ day: "Sun", date: "13", items: 0 },
];

export const thisWeek = [
	{ id: "menu", kind: "post", state: "posted", time: "Mon 09:00", title: "Spring menu, first look" },
	{ id: "bake", kind: "story", state: "posted", time: "Tue 07:30", title: "Morning bake behind the counter" },
	{ id: "focus", kind: "run", state: "skipped", time: "Wed 06:00", title: "Research for next week's focus" },
	{ id: "hours", kind: "post", state: "ready", time: "Sat 11:30", title: "New opening hours from Monday" },
] as const satisfies readonly { id: string; kind: Kind; state: State; time: string; title: string }[];

export const comingUp = [
	{ id: "hours", kind: "post", state: "ready", time: "Sat 12 Dec, 11:30", title: "New opening hours from Monday" },
	{ id: "latte", kind: "story", time: "Sat 12 Dec, 15:00", title: "Oat latte art in three steps" },
	{ id: "terrace", kind: "website", time: "Sun 13 Dec, 08:00", title: "Terrace page with winter seating" },
	{
		id: "market",
		kind: "reel",
		state: "waiting",
		time: "Mon 14 Dec, 18:00",
		title: "Saturday market stall in 30 seconds",
	},
	{ id: "closed", kind: "holiday", time: "Thu 24 Dec", title: "Closed for the holidays" },
] as const satisfies readonly { id: string; kind: Kind; state?: State; time: string; title: string }[];

export const agents = [
	{
		id: "social",
		icon: "camera",
		name: "Social",
		status: "on",
		summary: "Posts from the week plan",
		tone: "blue",
	},
	{
		id: "mail",
		icon: "mail",
		name: "Mail",
		status: "on",
		summary: "Answers mail, holds odd ones",
		tone: "mint",
	},
	{
		id: "website",
		icon: "browser",
		name: "Website",
		status: "break",
		summary: "Keeps hours and menus current",
		tone: "lime",
	},
	{
		id: "outreach",
		icon: "sparkle",
		name: "Outreach",
		status: "on",
		summary: "Finds local events",
		tone: "lavender",
	},
] as const;

export const runs = [
	{ id: "r1", state: "skipped", time: "Today, 06:00", title: "Menu check before opening", attention: true },
	{ id: "r2", state: "done", time: "Yesterday, 06:00", title: "Opening hours sync" },
	{ id: "r3", state: "live", time: "Tue, 14:10", title: "Terrace page update" },
	{ id: "r4", state: "done", time: "Mon, 09:30", title: "Research for this week's focus" },
] as const;

export const people = {
	noor: "Noor Haddad",
	lena: "Lena Park",
	kofi: "Kofi Mensah",
	ivy: "Ivy Chen",
	ben: "Ben Okafor",
};

export const conversations = [
	{
		id: "noor",
		from: people.noor,
		state: "Draft waits for you",
		tone: "warning",
		when: "18:40",
		preview: "Do you take group bookings for twelve on a Sunday morning?",
	},
	{
		id: "lena",
		from: people.lena,
		state: "Open",
		tone: "warning",
		when: "16:05",
		preview: "Is the terrace heated in the evening now?",
	},
	{
		id: "kofi",
		from: people.kofi,
		state: "Answered by agent",
		tone: "success",
		when: "14:22",
		preview: "Thanks, the oat milk tip worked a treat.",
	},
	{
		id: "ivy",
		from: people.ivy,
		state: "Answered by agent",
		tone: "success",
		when: "Wed",
		preview: "Could you share the allergy list for the spring menu?",
	},
	{
		id: "ben",
		from: people.ben,
		state: "Done, no reply",
		when: "Tue",
		preview: "Lovely morning, see you next week.",
	},
	{
		id: "promo",
		from: "Supplier newsletter",
		state: "No reply needed",
		when: "Mon",
		preview: "Seasonal coffee beans are back in stock.",
	},
] as const;

export const notifications = {
	now: [
		{ id: "n1", icon: "mail", title: "A reply to Noor waits for your OK", time: "18:40", tone: "mint" },
		{
			id: "n2",
			icon: "camera",
			title: "Three posts for next week are ready to review",
			time: "17:15",
			tone: "blue",
		},
	],
	earlier: [
		{
			id: "n3",
			icon: "sparkle",
			title: "Research for next week's focus is done",
			time: "Today, 09:30",
			tone: "lavender",
		},
		{ id: "n4", icon: "camera", title: "Spring menu post went live", time: "Mon, 09:00", tone: "blue" },
		{
			id: "n5",
			icon: "flag",
			title: "Holiday hours were added to the calendar",
			time: "Sun, 18:00",
			tone: "yellow",
		},
		{ id: "n6", icon: "browser", title: "The terrace page changed", time: "Sat, 08:00", tone: "lime" },
	],
} as const;

export const visits = [
	{ label: "Mon", value: 62 },
	{ label: "Tue", value: 48 },
	{ label: "Wed", value: 71 },
	{ label: "Thu", value: 55 },
	{ label: "Fri", value: 90 },
	{ label: "Sat", value: 124 },
	{ label: "Sun", value: 97 },
];
