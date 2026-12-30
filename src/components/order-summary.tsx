import { money, type Order } from '../lib/market';

const shop = { new: 'New', accepted: 'Accepted', ready: 'Ready', completed: 'Completed', cancelled: 'Cancelled' };
const buyer = { ...shop, new: 'Waiting for the business', accepted: 'Accepted, being prepared' };
const tones = { new: 'gold', accepted: '', ready: 'gold', completed: '', cancelled: 'red' };

export default function OrderSummary({ order: x, customer = false }: { order: Order; customer?: boolean }) {
  return <>
    <span className={`tag ${tones[x.status]}`}>{(customer ? buyer : shop)[x.status]}</span>
    <p><b>Order {x.number}</b> · {new Date(x.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {x.delivery ? 'Delivery' : 'Collection'}</p>
    <ul className="history">{x.items.map((y, i) => <li key={i}><span>{y.quantity} × {y.name}</span><b>{money(Math.round(y.price * 100) * y.quantity / 100)}</b></li>)}<li><b>Total</b><b>{money(x.total)}</b></li></ul>
    {x.address && <p>Deliver to: {x.address}</p>}
    {x.note && <p>Note: {x.note}</p>}
  </>;
}
