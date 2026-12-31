import type { Metadata } from 'next';
import { marketPhoto } from '../../../lib/market-categories';
import { photoCredits, photoLicence } from '../../../lib/photo-credits';

export const metadata: Metadata = { title: 'Photo credits | ChengetAi Marketplace', robots: { index: false } };

export default function PhotoCredits() {
  return <main className="market narrow">
    <h1>Photo credits</h1>
    <p className="lead">The category and example photos were taken by these people and shared under the <a href={photoLicence}>Creative Commons Attribution 2.0 licence</a>. We cropped them and made them smaller. They do not show items for sale here.</p>
    <ul className="credits">{photoCredits.map(x => <li key={x.file}><img src={marketPhoto(x.file)} alt="" width={64} height={48} loading="lazy"/><span><a href={x.source}>{x.title}</a> by {x.author}</span></li>)}</ul>
  </main>;
}
