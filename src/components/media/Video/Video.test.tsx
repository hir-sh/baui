import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Video from "./Video";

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
