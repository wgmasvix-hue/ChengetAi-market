import { placeName } from './areas';
import { siteUrl } from './site';

export type Business = {
  name: string; hub: string; cat: string; detail: string; source: string;
  phone?: string; description?: string; hours?: string; address?: string; rating?: string;
  slug?: string; // set to the old address when renaming, so shared links keep working
  confirmed?: boolean; // the owner's claim was approved
};

export const categories = ['Groceries & retail', 'Markets & produce', 'Health & wellness', 'Agriculture', 'Hardware & building', 'Food & drink', 'Shopping centres', 'Services', 'Arts & crafts', 'Tourism & accommodation', 'Education & community'];

export const businesses: Business[] = [
  {name:'Showground Vegetables Market',hub:'Showground',cat:'Markets & produce',detail:'Fresh produce market · stall pins need confirmation',source:'Public place listing',address:'C5JM+223, Domboshawa, Zimbabwe',description:'Community fresh-produce market serving local growers, households and traders. Public directory listing describes a daily market.',hours:'Listed daily, 04:00–18:30',rating:'4.4/5 (24 public reviews)'},
  {name:'Domboshava Showground Flea Market',hub:'Showground',cat:'Markets & produce',detail:'Local traders and independent stalls',source:'Public map listing',address:'Chirombo Village, Showground, Domboshava',description:'Open-air flea market area with independent traders and informal retail stalls. Individual stall names and contacts need to be collected.',hours:'Listed daily, 06:00–18:30',rating:'3.8/5 (169 public reviews)'},
  {name:'Gain Cash & Carry Domboshava',hub:'Showground',cat:'Groceries & retail',detail:'47 Chirodzero Road, Showground Shopping Centre',phone:'+263 867 700 9611',address:'Gain Building, Showground Shopping Centre, Domboshava',description:'Cash-and-carry grocery retailer for household shopping and bulk purchases. Public directory also identifies it as a Mukuru collection partner; confirm current services before visiting.',hours:'Listed daily, 08:00–17:00',rating:'3.3/5 (4 public reviews)',source:'Public directory'},
  {name:'Showground Pharmacy',hub:'Showground',cat:'Health & wellness',detail:'212 Chirodzero Business Centre',phone:'+263 77 163 2537',source:'Health facility register'},
  {name:'Showground Medical Centre',hub:'Showground',cat:'Health & wellness',detail:'21 Chirodzero Business Centre',source:'Health facility register'},
  {name:'Showground Medical Centre – Dental',hub:'Showground',cat:'Health & wellness',detail:'231 Chirodzero Business Centre',source:'Health facility register'},
  {name:'FeedMix Domboshava',hub:'Showground',cat:'Agriculture',detail:'Chirowodza Complex · location to recheck',source:'Merchant directory'},
  {name:'Joyous Wholesale and Retail',hub:'Showground',cat:'Groceries & retail',detail:'Showground · outlet details to confirm',source:'Public directory'},
  {name:'Novatek Domboshava',hub:'Showground',cat:'Agriculture',detail:'Showground · outlet details to confirm',source:'Public directory'},
  {name:'Saidi tuckshop',hub:'Showground',cat:'Groceries & retail',detail:'Showground',phone:'+263 71 255 6814',source:'Public listing'},
  {name:'Ebenezer Groceries',hub:'Showground',cat:'Groceries & retail',detail:'Domboshawa Road · exact pin unconfirmed',source:'Community lead'},
  {name:'KM Bottle Store',hub:'Showground',cat:'Food & drink',detail:'Chirodzero Business Centre · verify outlet',source:'Merchant register'},
  {name:'Joylink Shop',hub:'Showground',cat:'Groceries & retail',detail:'Chirodzero Business Centre · verify outlet',source:'Merchant register'},
  {name:'Nyakabambo Investment',hub:'Showground',cat:'Services',detail:'Showground · business type to confirm',source:'Merchant register'},
  {name:'Munashe Munyanyi',hub:'Showground',cat:'Services',detail:'Gukwe Village · trading name to confirm',source:'Merchant register'},
  {name:'Domboshava MedClinic',hub:'Mungate',cat:'Health & wellness',detail:'Mungate Business Centre, after Caves turn-off',phone:'+263 778 225 022',address:'Mungate Business Centre, just after Domboshava Caves turn-off',description:'Private healthcare provider listed in the PSMAS Domboshava provider network for general practitioner and maternity services. Call ahead to confirm clinician availability and services.',hours:'Public map listing reports 24-hour operation; confirm directly',rating:'4.9/5 (18 public reviews)',source:'PSMAS provider network and public map listing'},
  {name:'Smart Yield (Insight Design)',hub:'Mungate',cat:'Agriculture',detail:'Mungate Shopping Centre',phone:'+263 773 372 329',source:'Distributor directory'},
  {name:'Matope Stores',hub:'Mungate',cat:'Groceries & retail',detail:'Mungate Business Centre',source:'Merchant register',description:'Local grocery retailer recorded at Mungate Business Centre. Current trading name, product range and phone number require confirmation.'},
  {name:'Chihwa Stores',hub:'Mungate',cat:'Groceries & retail',detail:'Mungate Business Centre · merchant name to confirm',source:'Merchant register',description:'Merchant record identifies a store at Mungate Business Centre. Confirm current shop identity and operating details.'},
  {name:'Egenes Augusto',hub:'Mungate',cat:'Services',detail:'Mungate Business Centre · category to confirm',source:'Merchant register',description:'Business/person name listed at Mungate Business Centre. Trading name and service category need owner confirmation.'},
  {name:'Hightower Investments',hub:'Mungate',cat:'Services',detail:'Molife Turnoff, Mungate Village',source:'Merchant register',description:'Investment/business listing associated with Molife Turnoff, Mungate Village. Actual customer-facing service needs confirmation.'},
  {name:'Chawaz Hardware',hub:'Mungate',cat:'Hardware & building',detail:'Shop 5, Chaitonga Family Complex',source:'Merchant register',description:'Hardware outlet listed at Shop 5, Chaitonga Family Complex. Confirm current stock and opening hours.'},
  {name:'MoLIFE Shopping Centre',hub:'Mungate',cat:'Shopping centres',detail:'Chigiji Road · tenants not confirmed',source:'Public place listing',address:'C47V+MGW, Chigiji Road, Domboshawa',description:'Local shopping centre serving nearby residents and passers-by. Public map listing includes customer reviews; tenant directory is not available.',rating:'3.7/5 (30 public reviews)'},
  {name:'Mverechena Shopping Centre',hub:'Mverechena',cat:'Shopping centres',detail:'Zimbiru / Mverechena, Domboshava',source:'Public map listing',address:'94FW+PRV, Domboshawa Road, Zimbabwe',description:'Community shopping hub in the Zimbiru/Mverechena area. Public listings describe it as a compact business centre for everyday shopping and services.',phone:'+263 71 082 2664',rating:'3.7/5 (174 public reviews)'},
  {name:'Dana Meats Domboshava',hub:'Mverechena',cat:'Food & drink',detail:'Shop 1, Mverechena Shopping Centre · pin to recheck',source:'Merchant directory',address:'Shop 1, Mverechena Shopping Centre, Domboshava',description:'Meat and butcher retail outlet listed at Mverechena Shopping Centre. Product range and opening hours should be confirmed with the shop.',rating:'Location listed in Stanbic POS directory'},
  {name:'Fivet Animal Health Domboshawa',hub:'Mverechena',cat:'Agriculture',detail:'231 Zimbiru Township · pin to recheck',source:'Merchant directory',address:'231 Zimbiru Township, Domboshava',description:'Animal-health and veterinary/agricultural supply business. Contact details and product availability need owner confirmation.',rating:'Address listed in Stanbic POS directory'},
  {name:'Earlybird Butchery',hub:'Mverechena',cat:'Food & drink',detail:'4 Zimbiru Business Centre',source:'Merchant register',address:'4 Zimbiru Business Centre, Mverechena',description:'Local butchery serving the Zimbiru/Mverechena trading area. Confirm product range, contact number and opening hours.',rating:'Address listed in Steward Bank POS directory'},
  {name:'Tred Rite Three',hub:'Mverechena',cat:'Groceries & retail',detail:'Zimbiru Business Centre',source:'Steward Bank POS directory',address:'Zimbiru Business Centre, Mverechena',description:'Retailer recorded at Zimbiru Business Centre. Store category and trading details need owner confirmation.'},
  {name:'Tred Rite Two',hub:'Mverechena',cat:'Groceries & retail',detail:'Zimbiru Business Centre',source:'Steward Bank POS directory',address:'Zimbiru Business Centre, Mverechena',description:'Retailer recorded at Zimbiru Business Centre. Store category and trading details need owner confirmation.'},
  {name:'ARTGALZIM Center Domboshava',hub:'Mverechena',cat:'Arts & crafts',detail:'Mverechena Business Centre, Domboshawa Road',phone:'+263 77 633 0869',source:'Public listing',description:'Arts and crafts/community creative centre listed at Mverechena Business Centre. Confirm current activities, visitor access and contact details before visiting.'},
  {name:'Mataruse Shopping Complex',hub:'Mverechena',cat:'Shopping centres',detail:'Domboshawa Road · tenants not confirmed',source:'Public place listing',address:'Domboshawa Road, Zimbabwe',description:'Local shopping complex listed along Domboshawa Road. Individual tenant names and services are not yet confirmed.'},
  {name:'Nash Grocery and Butchery',hub:'Showground',cat:'Groceries & retail',detail:'Shop 34, Chirodzero Business Centre',source:'Public business listing · owner confirmation needed'},
  {name:'Gutsa Shopping Centre',hub:'Showground',cat:'Shopping centres',detail:'Gutsa / Showground area · individual tenants not listed',source:'Public place listing',address:'9682+7J9, Showground, Zimbabwe',description:'Neighbourhood shopping centre serving the Gutsa/Showground area. Directory category is shopping mall; individual tenants need verification.'},
  {name:'Denda Shopping Centre',hub:'Other Domboshava',cat:'Shopping centres',detail:'Denda growth point · individual tenants not listed',source:'Public place listing',address:'9748+GX4, Showground, Zimbabwe',description:'Local shopping centre / business hub. Do not confuse it with the separate Denda name in listings; confirm its exact entrance and tenant list.'},
  {name:'Shumba Shopping Centre',hub:'Other Domboshava',cat:'Shopping centres',detail:'Domboshawa · individual tenants not listed',source:'Public place listing',address:'C727+6GV, Domboshawa, Zimbabwe',description:'Local shopping centre serving nearby households with day-to-day convenience retail.',phone:'+263 77 680 6670',rating:'4.8/5 (5 public reviews)'},
  {name:'Mungate Business Centre',hub:'Mungate',cat:'Shopping centres',detail:'Mungate Village, Domboshava Road',source:'Public place listing',address:'Mungate Village, Domboshava Road',description:'Local shopping centre serving nearby residents around the Mungate trading hub. Tenants, services and opening hours vary and should be confirmed.'},
  {name:'Profeeds Domboshava',hub:'Showground',cat:'Agriculture',detail:'Stand 48, Chirodzero',source:'Bank merchant register · owner confirmation needed',description:'Agricultural feed supplier listed at Stand 48, Chirodzero. Confirm whether this is a customer-facing retail outlet and check stock availability.'},
  {name:'Gift Chari Munatswa',hub:'Showground',cat:'Services',detail:'Chirodzero Shopping Centre · business category to confirm',source:'Bank merchant register · owner confirmation needed'},
  {name:'M. Nthlula Investments',hub:'Showground',cat:'Services',detail:'Chirodzero Business Centre · service category to confirm',source:'Bank merchant register · owner confirmation needed'},
  {name:'Tapiwa Sawaje',hub:'Showground',cat:'Services',detail:'Stand 69, Chirodzero Business Centre · business category to confirm',source:'Bank merchant register · owner confirmation needed'},
  {name:'Zvorwadza Hardware',hub:'Other Domboshava',cat:'Hardware & building',detail:'Gukwe Village, Domboshava Business Centre',source:'Bank merchant register · owner confirmation needed'},
  {name:'Cheapest Hardware',hub:'Other Domboshava',cat:'Hardware & building',detail:'Parirewa Village, Domboshava',source:'Bank merchant register · owner confirmation needed'},
  {name:'Yako Hardware',hub:'Other Domboshava',cat:'Hardware & building',detail:'Mudzimu Village, Domboshava',source:'Bank merchant register · owner confirmation needed'},
  {name:'Super Cheap Groceries',hub:'Other Domboshava',cat:'Groceries & retail',detail:'Marove Village, Ward 4',source:'Bank merchant register · owner confirmation needed'},
  {name:'Chikohora Kitchen Boutique',hub:'Other Domboshava',cat:'Food & drink',detail:'Gukwe Village',source:'Bank merchant register · owner confirmation needed'},
  {name:'Chiroodza Clothing Shop',hub:'Other Domboshava',cat:'Groceries & retail',detail:'Near Parirewa High School',source:'Bank merchant register · owner confirmation needed'},
  {name:'Zambezi Link Investments',hub:'Other Domboshava',cat:'Services',detail:'Stand 103, Town Centre · service category to confirm',source:'Bank merchant register · owner confirmation needed'},
  {name:'Leeroy Murape',hub:'Mungate',cat:'Services',detail:'Mungate Village · trading name and service to confirm',source:'Bank merchant register · owner confirmation needed',description:'Business name and location appear in a bank merchant register. Product/service category and direct contact details are not yet independently confirmed.'},
  {name:'Cave Affair',hub:'Other Domboshava',cat:'Tourism & accommodation',detail:'Domboshava Caves area · restaurant and hospitality venue',source:'Public venue listing',description:'Restaurant and hospitality venue associated with the Domboshava Caves area. Public video coverage identifies it as a dining destination; confirm current menu, hours and booking arrangements.',rating:'Public visitor reviews vary by platform'},
  {name:'Pasichigare Resort',hub:'Other Domboshava',cat:'Tourism & accommodation',detail:'Nyamande area, Domboshava',phone:'+263 713 939 288',source:'Public tourism listing',description:'Resort in the Nyamande area of Domboshava. Call ahead to confirm accommodation, activities, prices and availability.'},
  {name:'Basecamp Domboshava',hub:'Other Domboshava',cat:'Tourism & accommodation',detail:'Domboshava · hiking, camping and guided outdoor experiences',source:'Official business website',description:'Outdoor adventure and nature experience provider in Domboshava. Confirm guided activities, access conditions and current booking arrangements directly.'},
  {name:'Domboshava Caves and National Monument',hub:'Other Domboshava',cat:'Tourism & accommodation',detail:'Heritage and rock-art attraction · visitor details should be confirmed',source:'Public tourism listing',address:'Domboshava Caves / National Monument area',description:'National heritage attraction known for granite hill formations and rock art. Check access arrangements and weather before visiting.'},
  {name:'Domboshava Training Centre',hub:'Other Domboshava',cat:'Education & community',detail:'Domboshava area',source:'Open map listing'},
  {name:'Happy Friends School',hub:'Other Domboshava',cat:'Education & community',detail:'Domboshava area',source:'Open map listing'},
  {name:'Chogugudza School',hub:'Other Domboshava',cat:'Education & community',detail:'Chogugudza Village, Domboshava',source:'Public geographic reference'},
  {name:'Zimbiru Primary School',hub:'Mverechena',cat:'Education & community',detail:'Zimbiru Village, near Mverechena',source:'Public geographic reference'},
  {name:'Parirewa Primary School',hub:'Other Domboshava',cat:'Education & community',detail:'Parirewa Village, Domboshava',source:'Public geographic reference'},
  {name:'Parirewa Secondary School',hub:'Other Domboshava',cat:'Education & community',detail:'Parirewa Village, Domboshava',source:'Public geographic reference'},
  {name:'CHIDAZ HARDWARE',hub:'Other Domboshava',cat:'Hardware & building',detail:'Mutake turn-off, Domboshawa Road',phone:'+263 78 649 7766',address:'Mutake turn-off, Domboshawa Road, Domboshawa',description:'Local hardware and building-supplies shop serving the Mutake area. Public business listing describes general construction and maintenance supplies.',hours:'Listed Mon–Sat 06:00–18:00; Sun 06:00–17:00',rating:'4.7/5 (19 public reviews)',source:'Public map listing'},
  {name:'Home Choice Hardware',hub:'Showground',cat:'Hardware & building',detail:'Showground, Domboshava',phone:'+263 77 351 3300',address:'Showground, Domboshava',description:'Hardware shop serving Showground. Public customer feedback highlights agrochemical and farming-related supplies; verify stock and prices directly.',hours:'Public listing has varying daily hours; call to confirm',rating:'4.5/5 (2 public reviews)',source:'Public map listing'},
  {name:"Tiwie's Hardware",hub:'Showground',cat:'Hardware & building',detail:'53 Showground, Domboshava',phone:'+263 77 793 7543',address:'53 Showground, Domboshava',description:'Neighbourhood hardware shop for everyday repair and building needs. Public feedback describes friendly local service.',hours:'Listed Mon–Fri 07:00–18:00; Sat 07:00–18:00',rating:'4.0/5 (3 public reviews)',source:'Public map listing'},
  {name:'Raymond Marufu Grocery Stores',hub:'Other Domboshava',cat:'Groceries & retail',detail:'85WG+238, Domboshawa',phone:'+263 77 869 5609',address:'85WG+238, Domboshawa, Zimbabwe',description:'Local grocery/tuckshop-style store serving nearby households with everyday essentials. Public feedback is based on a small number of reviews.',hours:'Public listing hours appear inconsistent; call before visiting',rating:'5.0/5 (4 public reviews)',source:'Public map listing'}
];

const slugify = (name: string) => name.toLowerCase().normalize('NFKD').replace(/['’\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const slugOf = (b: Business) => b.slug ?? slugify(b.name);
export const businessPath = (b: Business) => `/business/${slugOf(b)}`;
export const businessUrl = (b: Business) => siteUrl + businessPath(b);
export const businessPlace = (b: Business) => placeName(b.hub);

// Where it is on one line, without naming a place twice.
export function businessAddress(b: Business) {
  const same = (x: string) => x.toLowerCase().replace(/domboshawa/g, 'domboshava');
  return [b.detail, ...businessPlace(b).split(', ').filter(x => !same(b.detail).includes(same(x)))].join(', ');
}

const bySlug = new Map(businesses.map(b => [slugOf(b), b]));
if (bySlug.size !== businesses.length) throw new Error('Two businesses share the same page address. Give one of them a different slug.');

// A free page address for a new business. Slugs in use must not be reused.
export function newSlug(name: string, area: string, used: string[]) {
  const base = slugify(name) || 'business';
  const options = [base, `${base}-${slugify(area)}`, ...Array.from({ length: 50 }, (_, i) => `${base}-${i + 2}`)];
  return options.find(x => !used.includes(x) && !bySlug.has(x))!;
}
