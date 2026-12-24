import type { Page } from "../route";
import { useShop } from "../shop";
import { useText } from "../text";

export const useCount = () => {
	const { count, plural } = useText();
	const { toPack, waiting } = useShop();
	return (page: Page) => {
		if (page === "orders" && toPack.length) {
			return {
				count: count(toPack.length),
				countLabel: plural(
					toPack.length,
					{ one: "# to pack", other: "# to pack" },
					{ one: "طلب واحد للتغليف", two: "طلبان للتغليف", few: "# طلبات للتغليف", other: "# طلبًا للتغليف" },
				),
			};
		}
		if (page === "inbox" && waiting) {
			return {
				count: count(waiting),
				countLabel: plural(
					waiting,
					{ one: "# unread", other: "# unread" },
					{ one: "رسالة غير مقروءة", two: "رسالتان غير مقروءتين", other: "# غير مقروءة" },
				),
			};
		}
		return {};
	};
};
