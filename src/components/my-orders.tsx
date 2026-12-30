'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { errorText, market, type MyOrder } from '../lib/market';
import OrderSummary from './order-summary';
import PersonContact from './person-contact';

export default function MyOrders() {
  const [orders, setOrders] = useState<MyOrder[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(() => market<MyOrder[]>('my_orders', {}, 'shop').then(setOrders, () => {}), []);
  useEffect(() => { load(); }, [load]);
  if (!orders.length) return null;

  async function cancel(id: string) {
    if (!window.confirm('Cancel this order?')) return;
    setError('');
    try { await market('set_status', { p_id: id, p_status: 'cancelled' }, 'shop'); } catch (e) { setError(errorText(e)); }
    load();
  }

  return <><h2>Your orders</h2>{error && <p className="error" role="alert">{error}</p>}
    <ul className="cards">{orders.map(x => <li className="card" key={x.id}>
      <OrderSummary order={x} customer/>
      <h3><Link href={`/business/${x.slug}`}>{x.business}</Link></h3>
      {x.business_phone && ['new', 'accepted', 'ready'].includes(x.status) && <PersonContact person={{ name: '', phone: x.business_phone }} message={`Hello, I am asking about my order ${x.number} on ChengetAi Market.`}/>}
      {x.status === 'new' && <button className="text-button" onClick={() => cancel(x.id)}>Cancel order</button>}
    </li>)}</ul></>;
}
