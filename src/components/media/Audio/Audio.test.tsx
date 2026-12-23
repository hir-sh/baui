import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Audio from "./Audio";

it("keeps controls, source order and a labeled audio caption track", () => {
	const ref = createRef<HTMLAudioElement>();
	const captions = { label: "Deutsch", src: "voice.vtt", srcLang: "de" };
	render(
		<Audio ref={ref} aria-label="Sprachnachricht" captions={captions} className="note" preload="none">
			<source src="voice.opus" type="audio/ogg" />
		</Audio>,
	);
	const player = screen.getByLabelText("Sprachnachricht");
	expect(player).toBe(ref.current);
	expect(player).toHaveClass("baui-audio", "note");
	expect(player).toHaveAttribute("controls");
	expect(player).toHaveAttribute("preload", "none");
	expect(player.firstElementChild).toHaveAttribute("src", "voice.opus");
	const track = player.lastElementChild;
	expect(track).toHaveAttribute("kind", "captions");
	expect(track).toHaveAttribute("src", "voice.vtt");
	expect(track).toHaveAttribute("srclang", "de");
	expect(track).toHaveAttribute("label", "Deutsch");
});

it("keeps caption tracks for more languages alongside the required one", () => {
	render(
		<Audio aria-label="Voice note" captions={{ default: true, label: "English", src: "en.vtt", srcLang: "en" }}>
			<track kind="captions" label="العربية" src="ar.vtt" srcLang="ar" />
		</Audio>,
	);
	const tracks = screen.getByLabelText("Voice note").querySelectorAll("track");
	expect(Array.from(tracks, (track) => [track.kind, track.srclang, track.default])).toEqual([
		["captions", "ar", false],
		["captions", "en", true],
	]);
});
