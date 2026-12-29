import { onlineSubmissions } from '../lib/features';
import BusinessSubmission from './business-submission';
import WhatsappSubmission from './whatsapp-submission';

// The claim and add-a-business form that is in use.
export default onlineSubmissions ? BusinessSubmission : WhatsappSubmission;
