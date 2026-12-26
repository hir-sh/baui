import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

/** One step of Steps. */
export interface StepItem {
	/** What to do, such as "Turn off the water". */
	title: string;
	/** How to do it: text, a Picture or anything else. */
	content?: ReactNode;
}

type StepsProps = Omit<ComponentPropsWithRef<"ol">, "children"> & {
	/** The steps in their order. */
	steps: readonly StepItem[];
	/** Level of the step titles, one below the heading above them. Defaults to 3. */
	headingLevel?: 2 | 3 | 4;
};

const headings = { 2: "h2", 3: "h3", 4: "h4" } as const;

/**
 * A numbered instruction. Browsers write the numbers in the digits of the page's language.
 *
 * @use How something is done, in an article or on a landing page: three to eight steps.
 * @instead Stepper to show how far somebody is in a form.
 * @instead Timeline for what happened.
 * @tip Start every title with a verb and give one thing to do in each step.
 * @avoid Steps in any order. That is a list.
 */
const Steps = ({ className, headingLevel = 3, steps, ...props }: StepsProps): ReactElement => {
	const Title = headings[headingLevel];
	return (
		<ol {...props} className={classes("baui-steps", className)}>
			{steps.map(({ content, title }) => (
				<li key={title}>
					<Title className="baui-steps-title">{title}</Title>
					{filled(content) && <div>{content}</div>}
				</li>
			))}
		</ol>
	);
};

export default Steps;
