import * as Ui from "../../../src";
import type { Customer } from "../data/customers";
import { picture, productOf } from "../data/products";
import type { Conversation, Message } from "../data/story";
import { Portrait } from "../parts";
import { useShop } from "../shop";
import { now, useText } from "../text";

const Attached = ({ message }: { message: Message }) => {
	const { money, of } = useText();
	const { priceOf } = useShop();
	const product = message.product === undefined ? undefined : productOf(message.product);
	return (
		<div className="shop-attached">
			{message.picture !== undefined && <img alt="" className="shop-photo" src={picture(message.picture)} />}
			{product && (
				<Ui.Tile
					description={money(priceOf(product))}
					headingLevel={4}
					href={`#products/${product.id}`}
					image={picture(product.id)}
					title={of(product.name)}
					tone={product.tone}
				/>
			)}
		</div>
	);
};

export const Log = ({ conversation, customer }: { conversation: Conversation; customer: Customer }) => {
	const { of, say, time, when } = useText();
	const { messages } = useShop();
	const days = Map.groupBy(messages(conversation), ({ day }) => day);
	return (
		<Ui.ChatLog
			key={conversation.id}
			aria-label={say(`Messages with ${of(customer.name)}`, `الرسائل مع ${of(customer.name)}`)}
			latestLabel={say("To the newest message", "إلى أحدث رسالة")}
			followLatest
		>
			{[...days].flatMap(([day, said]) => [
				<h3 key={day}>{when(day)}</h3>,
				...said.map((message) => (
					<Ui.ChatMessage
						key={message.id}
						meta={time(message.minutes)}
						outgoing={message.from === "shop"}
						sender={
							<Ui.VisuallyHidden>
								{message.from === "shop" ? say("You", "أنت") : of(customer.given)}
							</Ui.VisuallyHidden>
						}
						{...(message.from === "shop"
							? {
									status:
										message.day === 0 && message.minutes === now
											? say("Sent", "أُرسلت")
											: say("Read", "قُرئت"),
								}
							: { avatar: <Portrait customer={customer} size="md" /> })}
					>
						{of(message.text)}
						{(message.picture ?? message.product) !== undefined && <Attached message={message} />}
					</Ui.ChatMessage>
				)),
			])}
		</Ui.ChatLog>
	);
};
