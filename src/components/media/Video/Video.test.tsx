import { fireEvent, render, screen } from "@testing-library/react";
import { captions, fire, handled, model, shape, videoLabels } from "@tests/controls/media";
import { createRef } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import Video from "./Video";

const fullscreen = { element: null as Element | null, enabled: true };

beforeEach(() => {
	fullscreen.element = null;
	fullscreen.enabled = true;
	Object.defineProperties(document, {
		fullscreenElement: { configurable: true, get: () => fullscreen.element },
		fullscreenEnabled: { configurable: true, get: () => fullscreen.enabled },
	});
});

afterEach(() => {
	Reflect.deleteProperty(document, "fullscreenElement");
	Reflect.deleteProperty(document, "fullscreenEnabled");
	// jsdom has no Fullscreen API, so removing the stubs restores it.
	Reflect.deleteProperty(document, "exitFullscreen");
	Reflect.deleteProperty(HTMLElement.prototype, "requestFullscreen");
});

it("supports inline playback with a poster, captions and an additional descriptions track", () => {
	const track = createRef<HTMLTrackElement>();
	render(
		<Video
			aria-label="Guide"
			captions={{ default: true, label: "English", ref: track, src: "guide.vtt", srcLang: "en" }}
			className="help"
			poster="guide.jpg"
			src="guide.mp4"
		>
			<track kind="descriptions" label="Descriptions" src="details.vtt" srcLang="en" />
		</Video>,
	);
	const video = screen.getByLabelText("Guide");
	expect(video).toHaveClass("baui-video", "help");
	expect(video).toHaveAttribute("src", "guide.mp4");
	expect(video).toHaveAttribute("poster", "guide.jpg");
	expect(video).toHaveAttribute("controls");
	expect(video).toHaveAttribute("playsinline");
	expect(video.firstElementChild).toHaveAttribute("kind", "descriptions");
	expect(video.lastElementChild).toBe(track.current);
	expect(track.current).toHaveAttribute("kind", "captions");
	expect(track.current).toHaveAttribute("default");
	expect(track.current).toHaveAttribute("src", "guide.vtt");
});

it("toggles the captions track marked default, else the required one, and ignores other kinds", () => {
	const descriptions = { kind: "descriptions", mode: "disabled" };
	const arabic = { kind: "subtitles", mode: "disabled" };
	const french = { kind: "captions", mode: "disabled" };
	const english = { kind: "captions", mode: "disabled" };
	const media = model([descriptions, arabic, french, english]);
	render(
		<Video ref={media.attach} aria-label="Guide" captions={captions} labels={videoLabels}>
			<track kind="descriptions" src="d.vtt" srcLang="en" default />
		</Video>,
	);
	const toggle = screen.getByRole("button", { name: "Captions" });
	expect(toggle).toHaveAttribute("aria-pressed", "false");
	fireEvent.click(toggle);
	expect([descriptions.mode, arabic.mode, french.mode, english.mode]).toEqual([
		"disabled",
		"disabled",
		"disabled",
		"showing",
	]);
	fire(media.list, "change");
	expect(toggle).toHaveAttribute("aria-pressed", "true");
	fireEvent.click(toggle);
	expect(english.mode).toBe("hidden");
	fire(media.list, "change");
	expect(toggle).toHaveAttribute("aria-pressed", "false");

	const chosen = media.element().querySelector("track");
	Object.defineProperty(chosen, "track", { value: arabic });
	chosen?.setAttribute("kind", "subtitles");
	fireEvent.click(toggle);
	expect([arabic.mode, english.mode]).toEqual(["showing", "hidden"]);
});

it("shows the subtitles marked default when default descriptions come before them", () => {
	const descriptions = { kind: "descriptions", mode: "disabled" };
	const french = { kind: "subtitles", mode: "disabled" };
	const english = { kind: "captions", mode: "disabled" };
	const tracks = [descriptions, french, english];
	const media = model(tracks);
	render(
		<Video ref={media.attach} aria-label="Guide" captions={captions} labels={videoLabels}>
			<track kind="descriptions" src="d.vtt" srcLang="en" default />
			<track kind="subtitles" label="Français" src="fr.vtt" srcLang="fr" default />
		</Video>,
	);
	for (const [index, node] of media.element().querySelectorAll("track").entries()) {
		Object.defineProperty(node, "track", { value: tracks[index] });
	}
	fireEvent.click(screen.getByRole("button", { name: "Captions" }));
	expect(tracks.map((track) => track.mode)).toEqual(["disabled", "showing", "disabled"]);
});

it("leaves other kinds of track alone when a video has no captions track to show", () => {
	const chapters = { kind: "chapters", mode: "showing" };
	render(<Video ref={model([chapters]).attach} aria-label="Guide" captions={captions} labels={videoLabels} />);
	expect(screen.getByRole("button", { name: "Captions" })).toHaveAttribute("aria-pressed", "false");
	fireEvent.click(screen.getByRole("button", { name: "Captions" }));
	expect(chapters.mode).toBe("showing");
});

it("fills the screen with the whole player and returns to the page", async () => {
	const media = model();
	// A spy would handle the rejection itself, so a plain function records the calls.
	const requested: Element[] = [];
	const request = async function (this: Element) {
		requested.push(this);
		return Promise.reject(new TypeError("Denied"));
	};
	const exit = vi.fn(() => Promise.resolve());
	HTMLElement.prototype.requestFullscreen = request;
	document.exitFullscreen = exit;
	render(<Video ref={media.attach} aria-label="Guide" captions={captions} labels={videoLabels} />);
	const player = screen.getByRole("group", { name: "Guide" });
	const toggle = screen.getByRole("button", { name: "Full screen" });
	const opening = shape("Full screen");
	expect(opening).toMatch(/^M\d/u);
	expect(shape("Captions")).toMatch(/^M\d/u);
	expect(toggle).toHaveAttribute("aria-pressed", "false");
	await expect(
		handled(() => {
			fireEvent.click(toggle);
		}),
	).resolves.toBe(true);
	expect(requested).toEqual([player]);
	fullscreen.element = player;
	fire(document, "fullscreenchange");
	expect(toggle).toHaveAttribute("aria-pressed", "true");
	expect(shape("Full screen")).toMatch(/^M\d/u);
	expect(shape("Full screen")).not.toBe(opening);
	fireEvent.click(toggle);
	expect(exit).toHaveBeenCalledOnce();
	expect(requested).toHaveLength(1);
});

it("leaves out full screen where the page may not use it", () => {
	fullscreen.enabled = false;
	render(<Video ref={model().attach} aria-label="Guide" captions={captions} labels={videoLabels} />);
	expect(screen.getByRole("button", { name: "Captions" })).toBeInTheDocument();
	expect(screen.queryByRole("button", { name: "Full screen" })).toBeNull();
});
