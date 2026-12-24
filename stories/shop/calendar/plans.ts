import { arrival, type Plan, plans as known } from "../data/events";
import { useShop } from "../shop";

/** Everything in the calendar, or on one day, in the order of the clock. */
export const usePlans = (day?: number): readonly Plan[] => {
	const { catalog, ordered, plans } = useShop();
	const arriving = catalog.filter(({ id }) => ordered.includes(id)).map(arrival);
	return [...known, ...arriving, ...plans]
		.filter((plan) => day === undefined || (plan.day <= day && (plan.until ?? plan.day) >= day))
		.toSorted((a, b) => a.day - b.day || (a.from ?? 0) - (b.from ?? 0));
};
