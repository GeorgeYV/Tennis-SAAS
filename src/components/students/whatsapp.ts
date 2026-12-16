// Country code added to local numbers ("099 123 4567"). The academy launches
// in Ecuador; numbers typed with "+" keep their own code.
const DEFAULT_COUNTRY_CODE = '593'

// Number in the international form WhatsApp links need (digits only, with
// country code), or null when it does not look like a phone number.
export function toWhatsAppNumber(phone: string): string | null {
  const trimmed = phone.trim()
  let digits = trimmed.replace(/\D/g, '')
  if (trimmed.startsWith('+')) {
    // Already international.
  } else if (digits.startsWith('00')) {
    digits = digits.slice(2)
  } else if (digits.startsWith('0')) {
    digits = DEFAULT_COUNTRY_CODE + digits.slice(1)
  } else if (!digits.startsWith(DEFAULT_COUNTRY_CODE)) {
    digits = DEFAULT_COUNTRY_CODE + digits
  }
  return digits.length >= 10 && digits.length <= 15 ? digits : null
}

export function whatsAppLink(phone: string): string | null {
  const number = toWhatsAppNumber(phone)
  return number ? `https://wa.me/${number}` : null
}
