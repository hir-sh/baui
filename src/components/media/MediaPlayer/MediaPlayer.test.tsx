import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { captions, fire, handled, labels, model, shape } from "@tests/controls/media";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import Audio from "@/components/media/Audio";

import { clock } from "./playback";

it("keeps the browser's controls without scripts, and without labels in the browser", () => {
	const html = renderToStaticMarkup(<Audio aria-label="Voice note" captions={captions} labels={labels} />);
	expect(html).toMatch(/^<div><audio controls="" aria-label="Voice note" class="baui-audio">/u);
	expect(html).not.toContain("Play");
	const { container } = render(<Audio aria-label="Voice note" captions={captions} />);
	expect(container.firstElementChild).toBe(screen.getByLabelText("Voice note"));
	expect(screen.getByLabelText("Voice note")).toHaveAttribute("controls");
});

it("keeps class, style and native props on the media element, and styles the panel with playerProps", () => {
	const look = { className: "note", "data-test": "native", style: { maxWidth: "20rem" } };
	const panel = { className: "wide", id: "panel", style: { marginBlock: "1rem" } };
	const media = model();
	render(
		<Audio
			ref={media.attach}
			{...look}
			aria-label="Voice note"
			captions={captions}
			labels={labels}
			playerProps={panel}
		/>,
	);
	expect(media.element()).toHaveClass("baui-audio", "note");
	expect(media.element()).toHaveAttribute("style", "max-width: 20rem;");
	expect(media.element()).toHaveAttribute("data-test", "native");
	const group = screen.getByRole("group", { name: "Voice note" });
	expect(group).toHaveClass("baui-player", "wide");
	expect(group).toHaveAttribute("id", "panel");
	expect(group).toHaveAttribute("style", "margin-block: 1rem;");
	const html = renderToStaticMarkup(<Audio {...look} captions={captions} labels={labels} playerProps={panel} />);
	expect(html).toMatch(
		/^<div class="wide" id="panel" style="margin-block:1rem"><audio controls="" data-test="native" style="max-width:20rem" class="baui-audio note">/u,
	);
	const native = renderToStaticMarkup(<Audio {...look} captions={captions} controls={false} playerProps={panel} />);
	expect(native).toMatch(/^<audio data-test="native" style="max-width:20rem" class="baui-audio note">/u);
});

it("replaces the browser's controls with a named group that plays, pauses, seeks and mutes", () => {
	const media = model();
	render(
		<Audio ref={media.attach} aria-label="Voice note" captions={captions} dir="rtl" labels={labels} lang="en" />,
	);
	const group = screen.getByRole("group", { name: "Voice note" });
	expect(group).toHaveClass("baui-player");
	expect(group).toHaveAttribute("dir", "rtl");
	expect(group).toHaveAttribute("lang", "en");
	const audio = media.element();
	expect(group.querySelector("audio")).toBe(audio);
	expect(audio).toHaveClass("baui-audio");
	expect(audio).not.toHaveAttribute("controls");
	expect(screen.queryByRole("button", { name: "Captions" })).toBeNull();
	expect(screen.queryByRole("button", { name: "Full screen" })).toBeNull();

	const playing = shape("Play");
	expect(playing).toMatch(/^M\d/u);
	fireEvent.click(screen.getByRole("button", { name: "Play" }));
	expect(media.state.paused).toBe(false);
	fire(audio, "play");
	expect(shape("Pause")).toMatch(/^M\d/u);
	expect(shape("Pause")).not.toBe(playing);
	fireEvent.click(screen.getByRole("button", { name: "Pause" }));
	expect(media.state.paused).toBe(true);
	fire(audio, "pause");
	expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();

	const slider = screen.getByRole("slider", { name: "Seek" });
	expect(slider).toHaveAttribute("max", "0");
	media.state.duration = 90;
	fire(audio, "durationchange");
	fireEvent.change(slider, { target: { value: "45" } });
	expect(media.state.time).toBe(45);
	fire(audio, "timeupdate");
	expect(slider).toHaveAttribute("aria-valuetext", "0:45 / 1:30");
	expect(slider.style.getPropertyValue("--baui-player-done")).toBe("50%");
	expect(group).toHaveTextContent("0:451:30");

	const mute = screen.getByRole("button", { name: "Mute" });
	const sound = shape("Mute");
	expect(sound).toMatch(/^M\d/u);
	expect(mute).toHaveAttribute("aria-pressed", "false");
	fireEvent.click(mute);
	expect(media.state.muted).toBe(true);
	fire(audio, "volumechange");
	expect(mute).toHaveAttribute("aria-pressed", "true");
	expect(shape("Mute")).toMatch(/^M\d/u);
	expect(shape("Mute")).not.toBe(sound);
	fireEvent.click(mute);
	expect(media.state.muted).toBe(false);
});

it.each(["durationchange", "emptied", "loadedmetadata", "pause", "play", "seeking", "timeupdate", "volumechange"])(
	"shows the media's state again after %s",
	(type) => {
		const media = model();
		render(<Audio ref={media.attach} aria-label="Voice note" captions={captions} labels={labels} />);
		Object.assign(media.state, { duration: 3725, muted: true, paused: false, time: 65 });
		fire(media.element(), type);
		expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "1:05 / 1:02:05");
		expect(screen.getByRole("button", { name: "Pause" })).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Mute" })).toHaveAttribute("aria-pressed", "true");
	},
);

it("reads the position with the caller's words and the page language's digits", () => {
	const media = model();
	const position = (elapsed: string, total: string) => `${elapsed} من ${total}`;
	render(
		<Audio ref={media.attach} captions={captions} labels={{ ...labels, position }} lang="ar-EG" title="ملاحظة" />,
	);
	media.state.duration = 5;
	fire(screen.getByTitle("ملاحظة"), "loadedmetadata");
	expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "٠:٠٠ من ٠:٠٥");
	expect(screen.getByRole("group")).not.toHaveAttribute("aria-label");
});

it("follows the language the player inherits until it goes", async () => {
	const media = model();
	const player = <Audio ref={media.attach} captions={captions} labels={labels} title="Note" />;
	const { container, unmount } = render(<section lang="ar-EG">{player}</section>);
	media.state.duration = 65;
	fire(media.element(), "durationchange");
	const read = () => screen.getByRole("slider").getAttribute("aria-valuetext");
	expect(read()).toBe("٠:٠٠ / ١:٠٥");
	container.querySelector("section")?.setAttribute("lang", "en");
	await waitFor(() => {
		expect(read()).toBe("0:00 / 1:05");
	});
	const stop = vi.spyOn(MutationObserver.prototype, "disconnect");
	unmount();
	expect(stop).toHaveBeenCalled();
});

it("names the group like the media element and keeps a live stream's slider at its start", () => {
	const media = model();
	render(
		<>
			<h2 id="title">Station</h2>
			<Audio ref={media.attach} aria-labelledby="title" captions={captions} labels={labels} />
		</>,
	);
	media.state.duration = Number.POSITIVE_INFINITY;
	media.state.time = 12;
	fire(media.element(), "durationchange");
	expect(screen.getByRole("group", { name: "Station" })).toContainElement(media.element());
	expect(screen.getByRole("slider")).toHaveAttribute("max", "0");
	expect(screen.getByRole("slider").style.getPropertyValue("--baui-player-done")).toBe("0%");
});

it("keeps showing a paused player when the browser blocks playback", async () => {
	const media = model();
	media.state.play = async () => Promise.reject(new DOMException("Blocked", "NotAllowedError"));
	render(<Audio ref={media.attach} aria-label="Voice note" captions={captions} labels={labels} />);
	await expect(
		handled(() => {
			fireEvent.click(screen.getByRole("button", { name: "Play" }));
		}),
	).resolves.toBe(true);
	media.state.paused = true;
	fire(media.element(), "pause");
	expect(screen.getByRole("button", { name: "Play" })).toBeInTheDocument();
});

it("stops following the media element once the player goes", () => {
	const media = model();
	const signals: AbortSignal[] = [];
	const followed = new Set<EventTarget>();
	// React adds listeners of its own without a signal, so only the player's are collected.
	const listen = function (this: EventTarget, ...[, , options]: Parameters<EventTarget["addEventListener"]>) {
		if (typeof options === "object" && options.signal) {
			signals.push(options.signal);
			followed.add(this);
		}
	};
	vi.spyOn(EventTarget.prototype, "addEventListener").mockImplementation(listen);
	const { unmount } = render(
		<Audio ref={media.attach} aria-label="Voice note" captions={captions} labels={labels} />,
	);
	for (const target of [media.element(), media.list, document]) {
		expect(followed).toContain(target);
	}
	expect(signals.every((signal) => !signal.aborted)).toBe(true);
	unmount();
	expect(signals.every((signal) => signal.aborted)).toBe(true);
});

it("reads times as a clock in the page's digits", () => {
	// An empty or malformed page language falls back to the browser's instead of throwing.
	expect(clock(65, "")).toBe(clock(65, undefined));
	expect(clock(65, "en_US")).toBe(clock(65, undefined));
	expect(clock(0, "en")).toBe("0:00");
	expect(clock(59.9, "en")).toBe("0:59");
	expect(clock(605, "en")).toBe("10:05");
	expect(clock(3599, "en")).toBe("59:59");
	expect(clock(3600, "en")).toBe("1:00:00");
	expect(clock(36_061, "en")).toBe("10:01:01");
	expect(clock(65, "ar-EG")).toBe("١:٠٥");
});
