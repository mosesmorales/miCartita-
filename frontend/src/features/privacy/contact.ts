export interface Contact {
  name: string
  /** Where they receive notifications. The law asks for it, not only for a name. */
  address: string
  email: string
}

const {
  VITE_CONTACT_NAME: name,
  VITE_CONTACT_ADDRESS: address,
  VITE_CONTACT_EMAIL: email,
} = import.meta.env

/**
 * Who answers for what the site keeps. It is public on the site, but it comes from Vercel: this
 * repository is public too, and an address written here would stay in its history forever.
 * Null on a laptop and in a preview without those variables. vite.config.ts stops production.
 */
export const contact: Contact | null = name && address && email ? { name, address, email } : null
