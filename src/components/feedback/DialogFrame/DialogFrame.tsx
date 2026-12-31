import type { ReactNode } from "react";

import IconButton from "@/components/actions/IconButton";
import Heading from "@/components/foundations/Heading";
import Icon from "@/components/foundations/Icon";
import { filled } from "@/shared/content";
import { cross } from "@/shared/glyphs";

import { useSwipe } from "./swipe";

export interface DialogFrameProps {
	/** Title in a header that stays in view while the body scrolls. It also names the dialog. */
	heading?: ReactNode;
	/** Short explanation below the heading, such as what happens next. It also describes the dialog. */
	description?: ReactNode;
	/** Controls between the heading and the close button, such as "Mark all read". */
	actions?: ReactNode;
	/** Accessible name of a close button at the end of the header. Omit it or leave it empty to add your own. */
	closeLabel?: string | undefined;
	/** Buttons in a row that stays in view under the scrolling body, with the main action last. One that submits a form in the body needs that form's id as its form attribute. */
	footer?: ReactNode;
}

/**
 * The header, body and footer inside a Dialog. Only the body scrolls. On a phone the header is also the handle that
 * swipes the sheet closed. Pass the dialog's id as target, which the close
 * button and the dialog's name refer to. The parts are divs, because a header or footer inside a dialog would count as
 * the page's banner or contentinfo.
 */
const DialogFrame = ({
	actions,
	children,
	closeLabel,
	description,
	footer,
	heading,
	target,
}: DialogFrameProps & { children?: ReactNode; target: string }) => {
	const swipe = useSwipe();
	return (
		<>
			{[actions, closeLabel, description, heading].some(filled) && (
				<div className="baui-dialog-header" {...swipe}>
					{filled(heading) && <Heading id={`${target}-heading`}>{heading}</Heading>}
					{filled(description) && (
						<div className="baui-dialog-description" id={`${target}-description`}>
							{description}
						</div>
					)}
					{filled(actions) && <div className="baui-dialog-actions">{actions}</div>}
					{filled(closeLabel) && (
						<IconButton aria-label={closeLabel} command="close" commandfor={target} variant="quiet">
							<Icon>
								<path d={cross} />
							</Icon>
						</IconButton>
					)}
				</div>
			)}
			{filled(children) && <div className="baui-dialog-body">{children}</div>}
			{filled(footer) && <div className="baui-dialog-footer">{footer}</div>}
		</>
	);
};

export default DialogFrame;
