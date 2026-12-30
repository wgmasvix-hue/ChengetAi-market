import type { Business } from '../lib/businesses';

export default function BusinessDetails({ business: b }: { business: Business }) {
  return <>
    {b.description && <p>{b.description}</p>}
    <dl>
      {b.address && <div><dt>Address</dt><dd>{b.address}</dd></div>}
      {b.hours && <div><dt>Hours</dt><dd>{b.hours}</dd></div>}
      {b.rating && <div><dt>Public rating</dt><dd>{b.rating}</dd></div>}
      <div><dt>Source</dt><dd>{b.confirmed ? 'Confirmed by the owner.' : `${b.source}. Not yet confirmed by the owner.`}</dd></div>
    </dl>
  </>;
}
