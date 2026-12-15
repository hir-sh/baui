import * as Ui from "../../src";
import { type State, states } from "./data";

// Open line icons on a 24-unit grid, drawn for this example.
const paths = {
	agent: "M8 4h8M12 4v3M6 7h12v10H6ZM9 11h.01M15 11h.01M9 14h6M4 10v4M20 10v4",
	arrow: "M7 17 17 7M9 7h8v8",
	back: "m15 6-6 6 6 6",
	bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4ZM10 20h4",
	browser: "M4 5h16v14H4ZM4 9h16M7 7h.01M10 7h.01",
	calendar: "M5 6h14v14H5ZM5 10h14M9 4v4M15 4v4",
	camera: "M4 8h4l2-2h4l2 2h4v11H4ZM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
	check: "m5 12 5 5 9-9",
	chevron: "m9 6 6 6-6 6",
	clock: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
	close: "M6 6l12 12M18 6 6 18",
	flag: "M6 21V4M6 4h11l-2 4 2 4H6",
	home: "M4 11 12 4l8 7v9h-5v-6H9v6H4Z",
	mail: "M4 6h16v12H4ZM4 7l8 6 8-6",
	pause: "M9 6v12M15 6v12",
	pen: "M4 20h4L19 9l-4-4L4 16Z",
	play: "M8 5v14l11-7Z",
	search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4",
	send: "M4 12 20 4l-6 16-3-7Z",
	sparkle: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6",
	stop: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9 9l6 6M15 9l-6 6",
	reel: "M5 5h14v14H5ZM10 9v6l5-3Z",
} as const;

export type IconName = keyof typeof paths;

export const icon = (name: IconName) => (
	<Ui.Icon>
		<path d={paths[name]} />
	</Ui.Icon>
);

/** A status with its icon. Done stays neutral, every other status takes its tone. */
export const StateBadge = ({ state }: { state: State }) => {
	const { icon: symbol, label, tone } = states[state];
	return tone === undefined ? (
		<Ui.Badge icon={icon(symbol)}>{label}</Ui.Badge>
	) : (
		<Ui.Badge icon={icon(symbol)} tone={tone}>
			{label}
		</Ui.Badge>
	);
};
