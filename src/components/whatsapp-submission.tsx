import AreaOptions from './area-options';
import { categories } from '../lib/businesses';
import WhatsappForm from './whatsapp-form';
import { useLanguage } from '../lib/language';

type Business = { name: string; cat: string; hub: string };

export default function WhatsappSubmission({ business, onClose }: { business: Business | null; onClose: () => void }) {
  const { t, label } = useLanguage();
  if (business) return <WhatsappForm title={t('Claim this listing')} intro={t('Request to manage {name}.', { name: business.name })}
    notice={t('We review every claim before changing a listing. Sending a message does not prove ownership.')} onClose={onClose}
    message={value => ['Hello, I would like to claim a listing on ChengetAi Market.', `Business: ${business.name}`, `Area: ${business.hub}`, `My name: ${value('name')}`, `My role: ${value('role')}`]}>
    <label>{t('Your role')}<select name="role">{['Owner', 'Manager', 'Authorised representative'].map(x => <option key={x} value={x}>{label(x)}</option>)}</select></label>
  </WhatsappForm>;

  return <WhatsappForm title={t('Add a business')} intro={t('Your own, or one you know.')}
    notice={t('We review every suggestion before adding it to the directory.')} onClose={onClose}
    message={value => ['Hello, I would like to suggest a business for ChengetAi Market.', `Business: ${value('business')}`, `Category: ${value('category')}`, `Area: ${value('area')}`,
      value('landmark') && `Landmark: ${value('landmark')}`, value('phone') && `Business phone: ${value('phone')}`, value('description') && `Description: ${value('description')}`, `My name: ${value('name')}`]}>
    <label>{t('Business name')}<input name="business" required minLength={2} maxLength={120} placeholder={t('Shop or business name')}/></label>
    <label>{t('Category')}<select name="category">{[...categories, 'Other'].map(x => <option key={x} value={x}>{label(x)}</option>)}</select></label>
    <label>{t('Area')}<select name="area" required defaultValue=""><option value="" disabled>{t('Choose one')}</option><AreaOptions/></select></label>
    <label>{t('Landmark (optional)')}<input name="landmark" maxLength={180} placeholder={t('Nearby centre, road or landmark')}/></label>
    <label>{t('Business phone (optional)')}<input name="phone" type="tel" maxLength={30} placeholder="+263…"/></label>
    <label>{t('What does it offer? (optional)')}<textarea name="description" rows={3} maxLength={500}/></label>
  </WhatsappForm>;
}
