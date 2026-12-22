import { useEffect, useState } from "react";

/** Stands in for a request to a server: idle until start runs, busy for a moment, then done. */
export const useRequest = (duration = 1200) => {
	const [state, setState] = useState<"idle" | "busy" | "done">("idle");
	useEffect(() => {
		if (state !== "busy") {
			return undefined;
		}
		const timer = setTimeout(() => {
			setState("done");
		}, duration);
		return () => {
			clearTimeout(timer);
		};
	}, [duration, state]);
	return {
		state,
		start: () => {
			setState("busy");
		},
	};
};
