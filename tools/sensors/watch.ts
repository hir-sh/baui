import { watch } from "chokidar";

import { changes } from "./inputs.ts";
import { fast } from "./plan.ts";
import { lock, run } from "./run.ts";

const release = lock("watcher");
const watcher = watch(".", {
	ignoreInitial: true,
	followSymlinks: false,
	ignored:
		/(^|[/\\])(?:\.git|node_modules|dist|ref|coverage|reports|test-results|playwright-report|\.stryker-tmp|\.husky[/\\]_)(?:[/\\]|$)|\.(?:tgz|log|tsbuildinfo)$/u,
});
const queue = new Set<string>();
let pending: NodeJS.Timeout | undefined;
let active = false;
let stopped = false;

const stop = async (code = 0) => {
	stopped = true;
	clearTimeout(pending);
	await watcher.close();
	process.exitCode = code;
};

const drain = async (reschedule: () => void) => {
	const paths = [...queue];
	queue.clear();
	active = true;
	try {
		const ok = await run("watch", fast(paths, true));
		const changed = queue.size > 0;
		if (!ok) {
			for (const path of paths) {
				queue.add(path);
			}
		}
		active = false;
		if (changed) {
			reschedule();
		}
	} catch (error) {
		process.stderr.write(`${String(error)}\n`);
		await stop(1);
	}
};

const schedule = () => {
	clearTimeout(pending);
	if (!active && !stopped) {
		pending = setTimeout(() => {
			void drain(schedule);
		}, 350);
	}
};

watcher.on("all", (_, path) => {
	queue.add(path);
	schedule();
});
watcher.on("ready", () => {
	for (const path of changes()) {
		queue.add(path);
	}
	schedule();
});
watcher.on("error", (err) => {
	process.stderr.write(`${String(err)}\n`);
	void stop(1);
});
process.once("exit", release);
process.once("SIGINT", () => {
	void stop();
});
process.once("SIGTERM", () => {
	void stop();
});
