import WhatsappForm, { areas } from './whatsapp-form';

export default function RequestForm({ item, area, onClose }: { item: string; area: string; onClose: () => void }) {
  return <WhatsappForm eyebrow="I'M LOOKING FOR" title="Tell us what you need" intro="We will ask local businesses that may have it."
    notice="By sending this, you agree that we may pass your request, name and WhatsApp number to local businesses so they can reply. We cannot promise an offer." onClose={onClose}
    message={value => ['Hello, I am looking for something on ChengetAi Market.', `Looking for: ${value('item')}`, value('budget') && `Budget: ${value('budget')}`, `Area: ${value('area')}`, `Needed: ${value('when')}`,
      value('details') && `Details: ${value('details')}`, `My name: ${value('name')}`, 'You may share this request and my number with local businesses.']}>
    <label>What are you looking for?<input name="item" required minLength={2} maxLength={120} defaultValue={item} placeholder="e.g. 10 bags of cement, a plumber"/></label>
    <label>Budget (optional)<input name="budget" maxLength={60} placeholder="e.g. US$20"/></label>
    <label>Your area<select name="area" defaultValue={areas.includes(area) ? area : areas[0]}>{areas.map(x => <option key={x}>{x}</option>)}</select></label>
    <label>When do you need it?<select name="when"><option>Today</option><option>This week</option><option>This month</option><option>No rush</option></select></label>
    <label>Details (optional)<textarea name="details" rows={2} maxLength={500} placeholder="Size, brand, quantity or condition"/></label>
    <label>Your name<input name="name" required minLength={2} maxLength={120} placeholder="Full name"/></label>
  </WhatsappForm>;
}
