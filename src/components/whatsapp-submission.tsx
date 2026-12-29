import WhatsappForm, { areas } from './whatsapp-form';

type Business = { name: string; cat: string; hub: string };
const categories = ['Groceries & retail', 'Markets & produce', 'Health & wellness', 'Agriculture', 'Hardware & building', 'Food & drink', 'Shopping centres', 'Services', 'Arts & crafts', 'Tourism & accommodation', 'Education & community', 'Other'];

export default function WhatsappSubmission({ business, onClose }: { business: Business | null; onClose: () => void }) {
  const yourName = <label>Your name<input name="name" required minLength={2} maxLength={120} placeholder="Full name"/></label>;

  if (business) return <WhatsappForm eyebrow="BUSINESS OWNERS" title="Claim an existing listing" intro={`Request to manage ${business.name}.`}
    notice="We review every claim before changing a listing. Sending a message does not prove ownership." onClose={onClose}
    message={value => ['Hello, I would like to claim a listing on ChengetAi Market.', `Business: ${business.name}`, `Area: ${business.hub}`, `My name: ${value('name')}`, `My role: ${value('role')}`]}>
    {yourName}
    <label>Your role<select name="role"><option>Owner</option><option>Manager</option><option>Authorised representative</option></select></label>
  </WhatsappForm>;

  return <WhatsappForm eyebrow="COMMUNITY" title="Suggest a business" intro="Help neighbours discover a local business."
    notice="We review every suggestion before adding it to the directory." onClose={onClose}
    message={value => ['Hello, I would like to suggest a business for ChengetAi Market.', `Business: ${value('business')}`, `Category: ${value('category')}`, `Area: ${value('area')}`,
      value('landmark') && `Landmark: ${value('landmark')}`, value('phone') && `Business phone: ${value('phone')}`, value('description') && `Description: ${value('description')}`, `My name: ${value('name')}`]}>
    {yourName}
    <label>Business name<input name="business" required minLength={2} maxLength={120} placeholder="Shop or business name"/></label>
    <label>Category<select name="category">{categories.map(x => <option key={x}>{x}</option>)}</select></label>
    <label>Neighbourhood<select name="area">{areas.map(x => <option key={x}>{x}</option>)}</select></label>
    <label>Landmark / location (optional)<input name="landmark" maxLength={180} placeholder="Nearby centre, road or landmark"/></label>
    <label>Business phone (optional)<input name="phone" type="tel" maxLength={30} placeholder="+263…"/></label>
    <label>Description (optional)<textarea name="description" rows={3} maxLength={500} placeholder="What does this business offer?"/></label>
  </WhatsappForm>;
}
