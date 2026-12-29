// Zimbabwean mobile networks. Landline and VoIP numbers (e.g. 0867…) can be
// called but should not be offered as WhatsApp contacts.
const ZW_MOBILE = /^\+2637[1378]\d{7}$/;

function normalise(phone: string) {
  return phone.replace(/[^\d+]/g, '');
}

export function telHref(phone: string) {
  return `tel:${normalise(phone)}`;
}

export function whatsappHref(phone: string, businessName: string) {
  const number = normalise(phone);
  if (!ZW_MOBILE.test(number)) return null;
  const text = encodeURIComponent(`Hello, I found ${businessName} on ChengetAi Market.`);
  return `https://wa.me/${number.slice(1)}?text=${text}`;
}
