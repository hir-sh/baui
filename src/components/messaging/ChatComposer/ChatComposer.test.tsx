import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type SubmitEvent } from "react";
import { expect, it, vi } from "vitest";

import ChatComposer from "./ChatComposer";

/** Fire the beforeinput a key makes: a line break unless init says otherwise. Returns false when prevented. */
const type = (target: HTMLElement, init: InputEventInit = {}) =>
	fireEvent(
		target,
		new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "insertLineBreak", ...init }),
	);

it("runs form actions only for valid replies and keeps line breaks in the payload", async () => {
	const user = userEvent.setup();
	const sent: FormData[] = [];
	const ref = createRef<HTMLTextAreaElement>();
	render(
		<ChatComposer
			action={(data) => {
				sent.push(data);
			}}
			aria-label="Respond"
			className="reply"
			field={{ name: "body", ref, required: true }}
			label="Message"
			submitOnEnter
		>
			<button name="intent" type="submit" value="send">
				Send
			</button>
		</ChatComposer>,
	);
	expect(screen.getByRole("form", { name: "Respond" })).toHaveClass("baui-chat-composer", "reply");
	const field = screen.getByRole("textbox", { name: "Message" });
	expect(field).toBe(ref.current);
	expect(field).toHaveAttribute("rows", "1");
	expect(field).toHaveAttribute("enterkeyhint", "send");
	await user.click(screen.getByRole("button", { name: "Send" }));
	expect(field).toBeInvalid();
	expect(sent).toHaveLength(0);
	await user.type(field, "Hello{Shift>}{Enter}{/Shift}Sam");
	expect(sent).toHaveLength(0);
	await user.type(field, "{Enter}");
	expect(sent).toHaveLength(1);
	expect(sent[0]?.get("body")).toBe("Hello\nSam");
	expect(sent[0]?.get("intent")).toBe("send");
});

it("sends only line breaks typed with Enter, not composed text, Shift+Enter or Enter a field handles", async () => {
	const user = userEvent.setup();
	const submit = vi.fn((event: SubmitEvent) => {
		event.preventDefault();
	});
	const keys = vi.fn();
	const composer = (enter: boolean, handled = false) => (
		<ChatComposer
			attachments={<textarea aria-label="Caption" />}
			field={{
				enterKeyHint: "done",
				name: "body",
				onKeyDown: (event) => {
					keys(event.key);
					if (handled) {
						event.preventDefault();
					}
				},
			}}
			label="Message"
			submitOnEnter={enter}
			onSubmit={submit}
		/>
	);
	const { rerender } = render(composer(true));
	const field = screen.getByRole("textbox", { name: "Message" });
	expect(field).toHaveAttribute("enterkeyhint", "done");
	// Safari sends the Enter that confirms composed text after compositionend; it inserts the text, not a line.
	fireEvent.compositionEnd(field);
	fireEvent.keyDown(field, { key: "Enter" });
	expect(type(field, { data: "Kit", inputType: "insertFromComposition" })).toBe(true);
	expect(type(field, { isComposing: true })).toBe(true);
	expect(type(screen.getByRole("textbox", { name: "Caption" }))).toBe(true);
	fireEvent.keyDown(field, { key: "Enter", shiftKey: true });
	expect(type(field)).toBe(true);
	expect(submit).not.toHaveBeenCalled();
	fireEvent.keyDown(field, { key: "Enter" });
	expect(type(field)).toBe(false);
	expect(submit).toHaveBeenCalledTimes(1);
	// Text committed without a key, such as a candidate picked by touch, leaves the next Enter working.
	fireEvent.compositionEnd(field);
	expect(type(field)).toBe(false);
	expect(submit).toHaveBeenCalledTimes(2);
	rerender(composer(true, true));
	await user.type(field, "{Enter}");
	expect(submit).toHaveBeenCalledTimes(2);
	rerender(composer(false));
	await user.type(field, "Hi{Enter}there");
	expect(field).toHaveValue("Hi\nthere");
	expect(submit).toHaveBeenCalledTimes(2);
	expect(keys).toHaveBeenCalledWith("Enter");
});

it("submits with Enter through the first send button and waits while it is disabled", () => {
	const submit = vi.fn((event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
	});
	const composer = (ready: boolean) => (
		<ChatComposer field={{ name: "body" }} label="Message" submitOnEnter onSubmit={submit}>
			<button type="button">Attach</button>
			<input disabled={!ready} type="submit" value="Send" />
			<button type="submit">Schedule</button>
		</ChatComposer>
	);
	const { rerender } = render(composer(false));
	const field = screen.getByRole("textbox");
	expect(type(field)).toBe(false);
	expect(submit).not.toHaveBeenCalled();
	rerender(composer(true));
	type(field);
	expect(submit.mock.calls[0]?.[0].nativeEvent.submitter).toBe(screen.getByRole("button", { name: "Send" }));
});

it("blocks a second submission while sending and disables every control when closed", async () => {
	const user = userEvent.setup();
	const submit = vi.fn((event: SubmitEvent) => {
		event.preventDefault();
	});
	const composer = (sending: boolean, disabled = false) => (
		<ChatComposer disabled={disabled} field={{ name: "body" }} label="Message" sending={sending} onSubmit={submit}>
			<button type="submit">Send</button>
			<button type="button">Attach</button>
		</ChatComposer>
	);
	const { rerender } = render(composer(true));
	const send = screen.getByRole("button", { name: "Send" });
	expect(send.closest("form")).toHaveAttribute("aria-busy", "true");
	await user.click(send);
	expect(submit).not.toHaveBeenCalled();
	expect(screen.getByRole("textbox")).toBeEnabled();
	rerender(composer(false));
	expect(send.closest("form")).toHaveAttribute("aria-busy", "false");
	expect(screen.getByRole("textbox")).not.toHaveAttribute("enterkeyhint");
	expect(type(screen.getByRole("textbox"))).toBe(true);
	expect(submit).not.toHaveBeenCalled();
	await user.click(send);
	expect(submit).toHaveBeenCalledTimes(1);
	rerender(composer(false, true));
	expect(screen.getByRole("group")).toBeDisabled();
	expect(screen.getByRole("textbox")).toBeDisabled();
	expect(screen.getByRole("button", { name: "Attach" })).toBeDisabled();
});

it("keeps the form action from running while a reply is sending", async () => {
	const user = userEvent.setup();
	const sent = vi.fn();
	render(
		<ChatComposer action={sent} field={{ name: "body" }} label="Message" sending>
			<button type="submit">Send</button>
		</ChatComposer>,
	);
	await user.click(screen.getByRole("button", { name: "Send" }));
	expect(sent).not.toHaveBeenCalled();
});

it("describes the field with its hint and the characters left, and resets the count with the form", async () => {
	const user = userEvent.setup();
	const input = vi.fn();
	const reset = vi.fn();
	render(
		<ChatComposer
			attachments={<span>invoice.pdf</span>}
			field={{
				"aria-describedby": "policy",
				defaultValue: "Hi",
				id: "reply",
				maxLength: 10,
				name: "body",
				onInput: input,
			}}
			hint="Enter sends"
			label="Message"
			remaining={(left) => `${String(left)} left`}
			hideLabel
			onReset={reset}
		>
			<button type="reset">Clear</button>
		</ChatComposer>,
	);
	const field = screen.getByRole("textbox", { name: "Message" });
	expect(screen.getByText("Message")).toHaveClass("baui-sr");
	const frame = field.parentElement;
	expect(frame).toHaveClass("baui-chat-composer-field");
	expect(screen.getByText("invoice.pdf").parentElement).toHaveClass("baui-chat-attachments");
	expect(frame?.firstElementChild).toContainElement(screen.getByText("invoice.pdf"));
	expect(frame?.lastElementChild).toContainElement(screen.getByRole("button", { name: "Clear" }));
	expect(frame).not.toContainElement(screen.getByText("Enter sends"));
	expect(field).toHaveAttribute("id", "reply");
	expect(field).toHaveAttribute("aria-describedby", "policy reply-hint reply-left");
	expect(screen.getByText("Enter sends")).toHaveAttribute("id", "reply-hint");
	expect(screen.getByText("8 left").parentElement).toHaveClass("baui-chat-composer-notes");
	await user.type(field, " Sam");
	expect(screen.getByText("4 left")).toHaveAttribute("id", "reply-left");
	expect(screen.getByText("4 left")).toHaveClass("baui-chat-composer-left");
	expect(input).toHaveBeenCalledTimes(4);
	await user.click(screen.getByRole("button", { name: "Clear" }));
	expect(reset).toHaveBeenCalledTimes(1);
	expect(screen.getByText("8 left")).toBeInTheDocument();
});

it("counts a controlled draft and omits notes it cannot show", () => {
	const { rerender } = render(
		<ChatComposer
			field={{ maxLength: 20, name: "body", onChange: () => undefined, value: "Ready" }}
			label="Message"
			remaining={(left) => `${String(left)} left`}
		/>,
	);
	expect(screen.getByText("15 left").parentElement?.children).toHaveLength(1);
	expect(screen.getByRole("textbox")).toHaveAccessibleDescription("15 left");
	// A controlled value can be longer than maxLength, since the browser limits only what people type.
	rerender(
		<ChatComposer
			field={{ maxLength: 3, name: "body", onChange: () => undefined, value: "Ready" }}
			label="Message"
			remaining={(left) => `${String(left)} left`}
		/>,
	);
	expect(screen.getByText("0 left")).toBeInTheDocument();
	rerender(
		<ChatComposer
			field={{ maxLength: 10, name: "body" }}
			hint=""
			label="Message"
			remaining={(left) => `${String(left)} left`}
		/>,
	);
	expect(screen.getByRole("textbox")).toHaveAccessibleDescription("10 left");
	rerender(
		<ChatComposer field={{ maxLength: 20, name: "body" }} hint={null} label="Message" remaining={() => false} />,
	);
	const field = screen.getByRole("textbox", { name: "Message" });
	expect(field).not.toHaveAttribute("aria-describedby");
	expect(screen.getByText("Message")).not.toHaveClass("baui-sr");
	expect(field.closest("form")?.querySelector(".baui-chat-composer-notes, .baui-chat-attachments")).toBeNull();
});
