import * as Ui from "../../src";
import { type Buyer, image } from "./data";
import { customerName, useCopy } from "./locale";

/** A customer's portrait, or their initials when there is none. The name stands beside it. */
export const Portrait = ({ customer, size }: { customer: Buyer; size?: "sm" | "lg" | "xl" }) => {
	const t = useCopy();
	return (
		<Ui.Avatar
			alt=""
			className="store-portrait"
			name={customerName(t, customer)}
			{...(typeof customer === "string" && { src: image(customer) })}
			{...(size && { size })}
		/>
	);
};

export const Person = ({ customer }: { customer: Buyer }) => (
	<span className="store-person">
		<Portrait customer={customer} /> <span>{customerName(useCopy(), customer)}</span>
	</span>
);
