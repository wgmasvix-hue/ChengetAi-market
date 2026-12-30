import AreaOptions from './area-options';
import { areas } from '../lib/areas';
import WhatsappForm from './whatsapp-form';
import { useLanguage } from '../lib/language';

export default function RequestForm({ item, area, onClose }: { item: string; area: string; onClose: () => void }) {
  const { t, label } = useLanguage();
  return <WhatsappForm title={t('Ask for something')} intro={t('Tell us what you need and we will ask local businesses that may have it.')}
    notice={t('By sending this, you agree that we may pass your request, name and WhatsApp number to local businesses so they can reply. We cannot promise an offer.')} onClose={onClose}
    message={value => ['Hello, I am looking for something on ChengetAi Market.', `Looking for: ${value('item')}`, value('budget') && `Budget: ${value('budget')}`, `Area: ${value('area')}`, `Needed: ${value('when')}`,
      value('details') && `Details: ${value('details')}`, `My name: ${value('name')}`, 'You may share this request and my number with local businesses.']}>
    <label>{t('What are you looking for?')}<input name="item" required minLength={2} maxLength={120} defaultValue={item} placeholder={t('e.g. 10 bags of cement, a plumber')}/></label>
    <label>{t('Budget (optional)')}<input name="budget" maxLength={60} placeholder={t('e.g. US$20')}/></label>
    <label>{t('Your area')}<select name="area" required defaultValue={areas.includes(area) ? area : ''}><option value="" disabled>{t('Choose one')}</option><AreaOptions/></select></label>
    <label>{t('When do you need it?')}<select name="when">{['Today', 'This week', 'This month', 'No rush'].map(x => <option key={x} value={x}>{label(x)}</option>)}</select></label>
    <label>{t('Details (optional)')}<textarea name="details" rows={2} maxLength={500} placeholder={t('Size, brand, quantity or condition')}/></label>
  </WhatsappForm>;
}
