interface Company {
  name: string;
  address: string;
  registrationNumber: string;
}

/**
 * The company that answers for the site and for the data of its members. The law asks for it on the privacy page, so
 * fill it in before launch. It has to be the company, never the name of a person: this repository is public.
 */
export const company: Company | null = null as Company | null;
