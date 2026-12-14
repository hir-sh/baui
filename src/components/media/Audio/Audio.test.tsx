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
