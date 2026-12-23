import Badge from "@/components/data/Badge";
import { filled } from "@/shared/content";
import type { Counted } from "@/types/navigation";

/** The count pill after the label of a link. An absent, zero, false or empty count renders nothing. */
const LinkCount = ({ count, countLabel }: Counted) =>
	filled(count) &&
	count !== 0 && (
		<>
			{/* Keeps the count apart from the label when both are read as the link's name. */}{" "}
			<Badge className="baui-navbar-count" variant="count">
				<span aria-hidden={countLabel === undefined ? undefined : true}>{count}</span>
				{countLabel !== undefined && <span className="baui-sr">{countLabel}</span>}
			</Badge>
		</>
	);

export default LinkCount;
