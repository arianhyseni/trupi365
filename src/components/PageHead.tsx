import { lang, t } from '../i18n';
import { addressIn } from '../i18n/address';

export const SITE = 'https://trupi365.com';

interface Props {
  /** Without the name of the site, which is added. */
  title: string;
  description: string;
  /** The Albanian address of the page, without the ?query. */
  path: string;
  /** The same page in the other language, when more than the known words differs. */
  otherPath?: string;
  /** The pages above this one and the page itself, which Google shows instead of the address. */
  trail?: { name: string; path: string }[];
}

const full = (language: 'sq' | 'en', pathname: string) => SITE + addressIn(language, { pathname, search: '', hash: '' });

/** Google shows about this much. Ends with a whole word. */
export function shorten(text: string, most = 158): string {
  return text.length <= most ? text : `${text.slice(0, most).replace(/[\s,.:;]+\S*$/, '')}…`;
}

/** What search engines and shared links show of a public page. React moves the tags to the head. The build writes them into the HTML. */
export function PageHead({ title, description, path, otherPath = path, trail }: Props) {
  const address = full(lang, path);
  const other = full(lang === 'en' ? 'sq' : 'en', otherPath);
  const [albanian, english] = lang === 'en' ? [other, address] : [address, other];
  const text = shorten(description);
  const name = title.includes('Trupi365') ? title : `${title} | Trupi365`;
  return (
    <>
      <title>{name}</title>
      <meta name="description" content={text} />
      <link rel="canonical" href={address} />
      <link rel="alternate" hrefLang="sq" href={albanian} />
      <link rel="alternate" hrefLang="en" href={english} />
      <link rel="alternate" hrefLang="x-default" href={albanian} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Trupi365" />
      <meta property="og:locale" content={lang === 'en' ? 'en_US' : 'sq_AL'} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={text} />
      <meta property="og:url" content={address} />
      <meta property="og:image" content={`${SITE}/${lang === 'en' ? 'share-en' : 'share'}.jpg`} />
      <meta name="twitter:card" content="summary_large_image" />
      {trail && <Data value={{ '@type': 'BreadcrumbList', itemListElement: trail.map((step, i) => ({ '@type': 'ListItem', position: i + 1, name: step.name, item: full(lang, step.path) })) }} />}
      {path === '/' && <Data value={{ '@type': 'WebSite', name: 'Trupi365', alternateName: 'trupi365.com', url: full(lang, '/'), inLanguage: lang, publisher: { '@type': 'Organization', name: 'Trupi365', url: SITE, logo: `${SITE}/apple-touch-icon.png`, description: t('Stërvitje në shqip') } }} />}
    </>
  );
}

/** Facts for search engines. They only read this, no browser runs it. */
function Data({ value }: { value: object }) {
  const json = JSON.stringify({ '@context': 'https://schema.org', ...value }).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
