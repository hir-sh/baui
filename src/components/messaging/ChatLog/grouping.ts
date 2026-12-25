import { opening } from "./opening";

const parts = {
	name: ".baui-chat-bubble > header",
	time: ".baui-chat-bubble > .baui-chat-body > .baui-chat-time",
	status: ".baui-chat-details > small",
};

/** The words of a message's own part, not of a message quoted in it. */
const words = (message: Element, part: keyof typeof parts) =>
	message.querySelector(`:scope > .baui-chat-content > ${parts[part]}`)?.textContent ?? "";

const repeats = (message: Element, next: Element, part: keyof typeof parts) =>
	words(message, part) !== "" && words(message, part) === words(next, part);

const outgoing = '[data-outgoing="true"]';
const reply = '.baui-chat-message:not([data-draft="true"], [data-system="true"])';

/** Whether the next element is a message of the same person. Notes, drafts and headings start over. */
const continues = (message: Element, next: Element) =>
	[message, next].every((element) => element.matches(reply)) &&
	message.matches(outgoing) === next.matches(outgoing) &&
	repeats(message, next, "name");

const markGroups = (history: Element) => {
	const messages = [...history.children];
	const joined = messages.map((message, index) => {
		const previous = messages[index - 1];
		return previous !== undefined && continues(previous, message);
	});
	for (const [index, message] of messages.entries()) {
		const next = joined[index + 1] === true ? messages[index + 1] : undefined;
		message.toggleAttribute("data-continued", joined[index]);
		message.toggleAttribute("data-same-time", next !== undefined && repeats(message, next, "time"));
		message.toggleAttribute("data-same-status", next !== undefined && repeats(message, next, "status"));
	}
};

/**
 * CSS cannot compare the names of two messages, so mark which ones continue the message above and which leave
 * their time or status to the message below. Reading the page instead of the children also covers messages inside other
 * components. Without scripts every message keeps its name, time and status.
 */
export const watchGroups = (history: HTMLDivElement) => {
	const open = opening();
	const update = () => {
		markGroups(history);
		open(history);
	};
	update();
	const observer = new MutationObserver(update);
	observer.observe(history, { characterData: true, childList: true, subtree: true });
	return () => {
		observer.disconnect();
	};
};
