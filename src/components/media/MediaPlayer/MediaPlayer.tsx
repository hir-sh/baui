import { type CSSProperties, type HTMLAttributes, type ReactElement, useState } from "react";

import IconButton from "@/components/actions/IconButton";
import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import type { MediaLabels, PlayerProps, VideoLabels } from "@/types/media";

import {
	clock,
	type Playback,
	seek,
	toggleCaptions,
	toggleFill,
	toggleMute,
	togglePlay,
	usePlayback,
} from "./playback";

interface MediaPlayerProps {
	/** Names for the player's own controls. Without them the browser's controls stay. */
	labels: MediaLabels | VideoLabels | undefined;
	/** The media element's name, direction and language, which the controls share. */
	media: Pick<HTMLAttributes<HTMLElement>, "aria-label" | "aria-labelledby" | "dir" | "lang">;
	/** Props for the panel around the media element. */
	player: PlayerProps | undefined;
	/** Renders the media element with these props spread last. */
	children: (own: Own) => ReactElement;
}

/** Whether the browser's controls show. Without labels the media element's own props decide. */
interface Own {
	controls?: boolean;
}

interface Parts {
	labels: MediaLabels | VideoLabels;
	lang: string | undefined;
	playback: Playback;
}

// Open line icons on the 24-unit grid. Media symbols keep their direction in right-to-left pages.
const paths = {
	play: "M8 5.5v13L18.5 12z",
	pause: "M9 6v12M15 6v12",
	sound: "M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11",
	muted: "M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM16 9.5l5 5M21 9.5l-5 5",
	captions: "M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM7 11h3M13 11h4M7 15h5M15 15h2",
	fill: "M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3",
	leave: "M9 4v3a2 2 0 0 1-2 2H4M20 9h-3a2 2 0 0 1-2-2V4M15 20v-3a2 2 0 0 1 2-2h3M4 15h3a2 2 0 0 1 2 2v3",
};

const icon = (path: string) => (
	<Icon>
		<path d={path} />
	</Icon>
);

// A toggle keeps its name, and the pressed state says whether it is on.
const toggle = (label: string, pressed: boolean, path: string, onClick: () => void) => (
	<IconButton aria-label={label} aria-pressed={pressed} variant="quiet" onClick={onClick}>
		{icon(path)}
	</IconButton>
);

// The slider carries both times for assistive technology, so the visible ones are hidden from it.
const timeline = ({ labels, lang, playback }: Parts) => {
	const elapsed = clock(playback.time, lang);
	const total = clock(playback.duration, lang);
	const share = playback.duration > 0 ? playback.time / playback.duration : 0;
	// The fill reads the share as a custom property, since CSS cannot read the value attribute.
	const done: CSSProperties & Record<"--baui-player-done", string> = {
		"--baui-player-done": `${String(share * 100)}%`,
	};
	return (
		<div className="baui-player-timeline">
			<input
				aria-label={labels.seek}
				aria-valuetext={labels.position?.(elapsed, total) ?? `${elapsed} / ${total}`}
				className="baui-player-seek"
				max={playback.duration}
				min={0}
				step="any"
				style={done}
				type="range"
				value={playback.time}
				onChange={(event) => {
					seek(playback.media, event.currentTarget.valueAsNumber);
				}}
			/>
			<span aria-hidden="true">{elapsed}</span>
			<span aria-hidden="true">{total}</span>
		</div>
	);
};

const tools = ({ labels, playback }: Parts) => (
	<div className="baui-player-tools">
		{toggle(labels.mute, playback.muted, playback.muted ? paths.muted : paths.sound, () => {
			toggleMute(playback.media);
		})}
		{"captions" in labels &&
			toggle(labels.captions, playback.captions, paths.captions, () => {
				toggleCaptions(playback.media);
			})}
		{"fullscreen" in labels &&
			playback.canFill &&
			toggle(labels.fullscreen, playback.full, playback.full ? paths.leave : paths.fill, () => {
				toggleFill(playback.frame);
			})}
	</div>
);

const bar = (parts: Parts) => (
	<div className="baui-player-bar">
		<IconButton
			aria-label={parts.playback.paused ? parts.labels.play : parts.labels.pause}
			variant="primary"
			onClick={() => {
				togglePlay(parts.playback.media);
			}}
		>
			{icon(parts.playback.paused ? paths.play : paths.pause)}
		</IconButton>
		{timeline(parts)}
		{tools(parts)}
	</div>
);

// The group shares the media element's name, so the controls are announced in context. This matters
// most for audio, which browsers hide without controls.
const group = (media: MediaPlayerProps["media"]) => ({
	"aria-label": media["aria-label"],
	"aria-labelledby": media["aria-labelledby"],
	role: "group",
});

/**
 * Replaces the browser's media controls with Forma controls once scripts run. Until then, and
 * without labels, the browser's controls stay. The media element keeps its state: the controls
 * only call it and follow its events.
 */
const MediaPlayer = ({ children, labels, media: { dir, lang, ...media }, player }: MediaPlayerProps): ReactElement => {
	const [frame, setFrame] = useState<HTMLDivElement | null>(null);
	const playback = usePlayback(frame);
	if (labels === undefined) {
		return children({});
	}
	// The server and the first render keep the browser's controls. The frame finds its media element after that.
	const ready = playback !== undefined;
	return (
		<div
			{...player}
			ref={setFrame}
			className={ready ? classes("baui-player", player?.className) : player?.className}
			dir={dir}
			lang={lang}
			{...(ready ? group(media) : {})}
		>
			{children({ controls: !ready })}
			{ready && bar({ labels, lang, playback })}
		</div>
	);
};

export default MediaPlayer;
