# A new rule: pay first, prove the address later

*From Ottilie Brandvold.*

Too many people get lost between "Order" and the mail with the link. From now on nobody has to prove their address before they pay.

As soon as somebody has pressed "Order" and we know whose basket it is, the order goes on: the goods are held and we ask for the money, whether the address is confirmed or not. So registering with a basket for which "Order" was pressed is enough. All mails about the order go to that address, confirmed or not.

But no parcel leaves for an address that is not confirmed. When the money is confirmed, we write the order and send `order-confirmed` as always. If the address is confirmed by then, we book the courier at once, as always. If not, we book the courier as soon as it is. If the address is not confirmed three days after we heard that the money is confirmed, we call the order off: the money goes back, the goods go free, and we send `cancelled`. Until the courier is booked the customer can cancel, of course: also then the money goes back, the goods go free, and we send `cancelled`.

The link itself works as before: good for 24 hours, a new one after a late click or a new registration. The website still lets nobody sign in whose address is not confirmed.

Everything else stays as it is.
