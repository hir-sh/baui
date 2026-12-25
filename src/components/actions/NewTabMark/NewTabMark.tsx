import Icon from "@/components/foundations/Icon";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import { outward } from "@/shared/glyphs";

/** Ends a link that opens a new tab: an arrow to see and a label to hear. Without a label it renders nothing. */
const NewTabMark = ({ label }: { label: string }) =>
	label === "" ? null : (
		<>
			{" "}
			<Icon className="baui-new-tab">
				<path d={outward} />
			</Icon>
			<VisuallyHidden>{label}</VisuallyHidden>
		</>
	);

export default NewTabMark;
