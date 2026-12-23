import { formats } from "../format";

const f = formats("en-US");

export const chat = {
	messages: "Messages",
	unread: "Unread",
	unreadCount: (count: number) => `${f.count(count)} unread`,
	states: { waiting: "Waiting for you", solved: "Solved" },
	select: "Select",
	done: "Done",
	selectThread: (name: string) => `Select the conversation with ${name}`,
	selected: (count: number) => `${f.count(count)} selected`,
	markRead: "Mark as read",
	markUnread: "Mark as unread",
	read: "Read",
	log: (name: string) => `Conversation with ${name}`,
	threads: {
		sophia: { when: "9:40 AM", preview: "Thank you! Can it go to my office instead?" },
		james: { when: "9:12 AM", preview: "Can I change the size of my sneakers?" },
		maya: { when: f.day(12), preview: "Thanks, I love the watch!" },
		noah: { when: "Dec 9", preview: "Can I pay in Canadian dollars?" },
	},
	earlier: "Load earlier messages",
	loading: "Loading earlier messages",
	before: ["Hi! Does the Pulse Watch come with a charger?", "It does. The charger is in the box."],
	yesterday: "Yesterday",
	today: "Today",
	lines: [
		"My Pulse Watch arrived, but the charger was not in the box.",
		"Sorry about that! I am sending one today at no cost.",
		"Thank you! Can it go to my office instead?",
	],
	system: "Charger added to order #1037, free of charge.",
	you: "You",
	sent: "Sent",
	typing: "Sophia is typing",
	reply: "Reply",
	placeholder: "Write a reply",
	hint: "Enter sends. Shift+Enter adds a line.",
	send: "Send",
};
