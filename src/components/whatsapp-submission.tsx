import { areas, categories } from '../lib/businesses';
import WhatsappForm from './whatsapp-form';

type Business = { name: string; cat: string; hub: string };

export default function WhatsappSubmission({ business, onClose }: { business: Business | null; onClose: () => void }) {
  if (business) return <WhatsappForm title="Claim this listing" intro={`Request to manage ${business.name}.`}
    notice="We review every claim before changing a listing. Sending a message does not prove ownership." onClose={onClose}
    message={value => ['Hello, I would like to claim a listing on ChengetAi Market.', `Business: ${business.name}`, `Area: ${business.hub}`, `My name: ${value('name')}`, `My role: ${value('role')}`]}>
    <label>Your role<select name="role"><option>Owner</option><option>Manager</option><option>Authorised representative</option></select></label>
  </WhatsappForm>;

  return <WhatsappForm title="Add a business" intro="Your own, or one you know."
    notice="We review every suggestion before adding it to the directory." onClose={onClose}
    message={value => ['Hello, I would like to suggest a business for ChengetAi Market.', `Business: ${value('business')}`, `Category: ${value('category')}`, `Area: ${value('area')}`,
      value('landmark') && `Landmark: ${value('landmark')}`, value('phone') && `Business phone: ${value('phone')}`, value('description') && `Description: ${value('description')}`, `My name: ${value('name')}`]}>
    <label>Business name<input name="business" required minLength={2} maxLength={120} placeholder="Shop or business name"/></label>
    <label>Category<select name="category">{[...categories, 'Other'].map(x => <option key={x}>{x}</option>)}</select></label>
    <label>Area<select name="area">{areas.map(x => <option key={x}>{x}</option>)}</select></label>
    <label>Landmark (optional)<input name="landmark" maxLength={180} placeholder="Nearby centre, road or landmark"/></label>
    <label>Business phone (optional)<input name="phone" type="tel" maxLength={30} placeholder="+263…"/></label>
    <label>What does it offer? (optional)<textarea name="description" rows={3} maxLength={500}/></label>
  </WhatsappForm>;
}
