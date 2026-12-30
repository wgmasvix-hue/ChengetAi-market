import SellForm from '../../../components/sell-form';
import WhatsappSell from '../../../components/whatsapp-sell';
import { onlineSubmissions } from '../../../lib/features';

export default function SellPage() {
  return onlineSubmissions ? <SellForm/> : <WhatsappSell/>;
}
