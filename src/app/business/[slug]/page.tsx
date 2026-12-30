import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, MapPin, Navigation, Store } from 'lucide-react';
import BusinessDetails from '../../../components/business-details';
import CategoryIcon from '../../../components/category-icon';
import ClaimButton from '../../../components/claim-button';
import ContactButtons from '../../../components/contact-buttons';
import ItemCard from '../../../components/item-card';
import Shop from '../../../components/shop';
import DealsSection from '../../../components/deals-section';
import SaveButton from '../../../components/save-button';
import ShareButtons from '../../../components/share-buttons';
import { businessAddress, businesses, businessPath, businessPlace, businessUrl, slugOf } from '../../../lib/businesses';
import { loadBusinesses } from '../../../lib/directory';
import { Label, LanguageButton, More, T } from '../../../lib/language';
import { onlineSubmissions } from '../../../lib/features';
import { asCard, isOpen, localItems } from '../../../lib/items';
import { teamWhatsappHref } from '../../../lib/phone';

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 3600; // items past their last day drop off
export const generateStaticParams = () => businesses.map(b => ({ slug: slugOf(b) }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const business = (await loadBusinesses()).find(b => slugOf(b) === slug);
  if (!business) return {};
  const title = `${business.name}, ${businessPlace(business)}`;
  const description = `${business.cat}. ${business.phone ? `Call ${business.phone}. ` : ''}${business.detail}.`;
  return {
    title, description,
    alternates: { canonical: businessUrl(business) },
    openGraph: { title, description, url: businessUrl(business), type: 'website', siteName: 'ChengetAi Market' },
    twitter: { card: 'summary_large_image', title, description },
    // Listings nobody can be reached on, some under a personal name, stay out
    // of search engines until the business is confirmed.
    robots: { index: Boolean(business.phone), follow: true },
  };
}

export default async function BusinessPage({ params }: Props) {
  const { slug } = await params;
  const all = await loadBusinesses();
  const business = all.find(b => slugOf(b) === slug);
  if (!business) notFound();
  const forSale = localItems.filter(x => x.business === slug && isOpen(x)).map(asCard);
  const similar = all.filter(b => b !== business && b.cat === business.cat && b.phone)
    .sort((a, b) => Number(b.hub === business.hub) - Number(a.hub === business.hub)).slice(0, 4);

  return <>
    <header className="top">
      <Link className="brand" href="/"><i><Store/></i><span>ChengetAi Market</span></Link>
      <LanguageButton/>
      <Link className="text-button" href="/#directory"><ArrowLeft/> <T say="Directory"/></Link>
    </header>
    <main className="business">
      <section className="band">
        <div className="card-main">
          <span className="card-icon"><CategoryIcon category={business.cat}/></span>
          <div className="card-text">
            <h1>{business.name}</h1>
            <p><Label>{business.cat}</Label></p>
            <p className="card-place"><MapPin/> {businessAddress(business)}</p>
          </div>
          <SaveButton name={business.name}/>
        </div>
        {business.phone ? <ContactButtons name={business.name} phone={business.phone}/>
          : <p className="notice"><span><T say="We don't have a phone number for this business yet."/> <a href={teamWhatsappHref(`Hello, I have a phone number for ${business.name} (${business.hub}) on ChengetAi Market: `)} target="_blank" rel="noopener noreferrer"><T say="Send it to us on WhatsApp"/></a></span></p>}
        <a className="button find" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${business.name}, ${business.address ?? businessAddress(business)}, Zimbabwe`)}`} target="_blank" rel="noopener noreferrer"><Navigation/> <T say="Search on Google Maps"/></a>
        {onlineSubmissions && business.confirmed && <Shop slug={slug} name={business.name}/>}
        {forSale.length > 0 && <><h2><T say="For sale"/></h2><ul className="items">{forSale.map(x => <ItemCard key={x.id} item={x}/>)}</ul></>}
        <div className="card-details"><BusinessDetails business={business}/></div>
        <h2><T say="Share this business"/></h2>
        <ShareButtons business={business}/>
      </section>
      <DealsSection businesses={all} only={business}/>
      <section className="band">
        {!business.confirmed && <ClaimButton business={business}/>}
        {similar.length > 0 && <><h2><More category={business.cat}/></h2>
          <ul className="links">{similar.map(b => <li key={slugOf(b)}><Link href={businessPath(b)} prefetch={false}><b>{b.name}</b><span>{businessPlace(b)}</span></Link></li>)}</ul></>}
      </section>
    </main>
    <footer className="band"><b>ChengetAi Market</b><span><T say="Harare and Domboshava, Zimbabwe"/> · © 2026</span></footer>
  </>;
}
