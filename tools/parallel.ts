import { availableParallelism } from "node:os";

// Small machines such as CI runners keep the tested minimum. Larger machines use a share of their cores.
export const workers = (minimum: number, share: number) =>
	Math.max(minimum, Math.floor(availableParallelism() * share));

// From this many cores, verification overlaps independent stages.
export const overlapStages = () => availableParallelism() >= 8;

// Spread items over a few long-lived lanes, such as browser pages, and keep results in input order.
export const inLanes = async <Item, Result>(
	count: number,
	items: readonly Item[],
	start: () => Promise<(item: Item) => Promise<Result>> | ((item: Item) => Promise<Result>),
) => {
	const results: Result[] = [];
	const queue = items.entries();
	const lane = async () => {
		const run = await start();
		for (const [index, item] of queue) {
			results[index] = await run(item);
		}
	};
	await Promise.all(Array.from({ length: Math.min(count, items.length) }, lane));
	return results;
};
