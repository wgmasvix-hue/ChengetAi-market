// Zimbabwean mobile networks. Landline and VoIP numbers (e.g. 0867…) can be
// called but should not be offered as WhatsApp contacts.
const ZW_MOBILE = /^\+2637[1378]\d{7}$/;

function normalise(phone: string) {
  return phone.replace(/[^\d+]/g, '');
}

export function telHref(phone: string) {
  return `tel:${normalise(phone)}`;
}

export function whatsappTo(phone: string, message: string) {
  const number = normalise(phone);
  return ZW_MOBILE.test(number) ? `https://wa.me/${number.slice(1)}?text=${encodeURIComponent(message)}` : null;
}

export function whatsappHref(phone: string, businessName: string, about?: string) {
  return whatsappTo(phone, `Hello, I found ${businessName} on ChengetAi Market.${about ? ` I am asking about this deal: ${about}` : ''}`);
}

// Receives claims and suggestions until the Supabase sign-in flow is configured.
const TEAM_WHATSAPP = '263784457922';

export function teamWhatsappHref(message: string) {
  return `https://wa.me/${TEAM_WHATSAPP}?text=${encodeURIComponent(message)}`;
}

// Accepts 077…, 77…, 263… and +263….
export function international(input: string) {
  const digits = input.replace(/\D/g, '').replace(/^00/, '');
  if (input.trim().startsWith('+') || /^0{2}/.test(input.trim())) return `+${digits}`;
  if (/^0?7\d{8}$/.test(digits)) return `+263${digits.replace(/^0/, '')}`;
  return `+${digits}`;
}
