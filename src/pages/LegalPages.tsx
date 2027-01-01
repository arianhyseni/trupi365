import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { t } from '../i18n';
import logo from '../assets/objects/logo.webp';
import { PageHead } from '../components/PageHead';
import { Poster } from '../components/Poster';
import { Rich } from '../components/Rich';
import { contactEmail } from '../data/contact';

// Drafts until a lawyer has read them. When the site starts to keep, show or send something new, change these texts too.
const UPDATED = '30/12/2026';

function LegalPage({ title, description, path, children }: { title: string; description: string; path: string; children: ReactNode }) {
  return (
    <>
      <PageHead title={title} description={description} path={path} />
      <Poster title={title} image={logo} size={[220, 340]}><p>{t('Përditësuar më {date}', { date: UPDATED })}</p></Poster>
      <section className="section gutter"><div className="legal form-page">{children}</div></section>
    </>
  );
}

const Email = () => <a href={`mailto:${contactEmail}`}>{contactEmail}</a>;

/** Who answers for the site. The owner wants the business name here, never a person's name. */
function Responsible() {
  return (
    <>
      <h2>{t('Kush përgjigjet')}</h2>
      <p>{t('Trupi365 përgjigjet për këtë faqe dhe për të dhënat e tua.')}</p>
      {contactEmail && <p><Rich text="Na shkruaj te {email}." values={{ email: <Email /> }} /></p>}
    </>
  );
}

export function PrivacyPage() {
  return (
    <LegalPage title={t('Politika e privatësisë')} description={t('Çfarë të dhënash ruan Trupi365, pse i ruan dhe si t’i fshish.')} path="/privatesia">
      <Responsible />
      <h2>{t('Çfarë ruajmë')}</h2>
      <ul>
        <li><Rich text="<b>Llogarinë:</b> email-in, gjuhën dhe fjalëkalimin. Fjalëkalimi ruhet i koduar, ne nuk mund ta lexojmë. Nëse hyn me Google, prej tij marrim email-in, emrin dhe foton e profilit, jo fjalëkalimin." /> {t('Nëse e ndez hyrjen në dy hapa, ruajmë edhe çelësin që e lidh me telefonin tënd.')}</li>
        <li><Rich text={'<b>Foton:</b> cilën nga fotot tona zgjedh te "Profili im". Nuk është foto e jotja.'} /></li>
        <li><Rich text="<b>Trupin:</b> gjininë, vitin e lindjes, dhe gjatësinë e peshën nëse i shkruan. Për peshën ruajmë edhe datën e çdo shënimi dhe peshën që synon." /></li>
        <li><Rich text="<b>Stërvitjen:</b> sportin, emrin, qëllimin, përvojën, a je stërvitur rregullisht në 3 muajt e fundit, vendin, pajisjet, ditët dhe minutat që zgjedh." /></li>
        <li><Rich text="<b>Programin tënd:</b> ushtrimet që ndërron, heq ose shton, dhe a i do kërcimet. Nëse bën një vetë, edhe ditët, emrat, dosjet, seritë, pushimet dhe javët që zgjedh, dhe ushtrimet që krijon vetë. Nëse i shkruan, edhe peshën më të madhe që ngre një herë, dhe datën e tentativat e garës." /></li>
        <li><Rich text="<b>Stërvitjet e bëra:</b> datën, kohëzgjatjen, ushtrimet, rezultatin e çdo serie që shënon, sa e rëndë ishte stërvitja, dhe nëse i shkruan, shënimet, energjinë dhe lodhjen. Edhe ecjet, vrapimet e të tjera që shton vetë: kohën dhe kilometrat. Prej tyre llogarisim rekordet, raportet dhe vitin tënd." /></li>
        <li><Rich text="<b>Shëndetin:</b> përgjigjet Po ose Jo, edhe për shtatzëninë dhe lindjen, pjesët e trupit ku ke dhimbje dhe konfirmimin tënd se mjeku është pajtuar. I ruajmë vetëm nëse pajtohesh." /></li>
        <li><Rich text="<b>Testin:</b> nëse e bën, datën, sa pompa, ulje dhe sekonda bëre, masën e belit dhe pulsin. I ruajmë vetëm nëse pajtohesh." /></li>
        <li><Rich text="<b>Masat e trupit:</b> nëse i shënon, sa centimetra janë beli, vithet, gjoksi, krahu, kofsha dhe pulpa, dhe datën. I ruajmë vetëm nëse pajtohesh." /></li>
        <li><Rich text="<b>Gjumin:</b> nëse e shënon, kur të zuri gjumi, kur u zgjove, si u ndjeve, a të mori shumë kohë të flije dhe gjumin e ditës. I ruajmë vetëm nëse pajtohesh." /></li>
        <li><Rich text="<b>Orën:</b> nëse e lidh në aplikacion, kur e nise dhe e mbarove çdo stërvitje, kilometrat, hapat, kaloritë, rrahjet e zemrës për çdo minutë, dhe aplikacionin nga i cili erdhën. I ruajmë vetëm nëse pajtohesh. Rrugën nuk e lexojmë." /></li>
        <li><Rich text="<b>Të dhëna teknike:</b> kur hyn, adresën IP dhe llojin e shfletuesit. Duhen që faqja të punojë dhe të jetë e sigurt." /></li>
        <li><Rich text={'<b>Mesazhet:</b> atë që na shkruan te "Na shkruaj", përgjigjet tona, kur u lexuan dhe nëse t\'i kemi ndaluar mesazhet. I lexojnë administratorët e Trupi365. Për shëndetin shkruaj vetëm atë që dëshiron ta dimë.'} /></li>
        <li><Rich text="<b>Email-et që na shkruan:</b> adresën tënde dhe atë që na shkruan, që të të përgjigjemi." /></li>
      </ul>
      <h2>{t('Pse i përdorim')}</h2>
      <ul>
        <li><Rich text="<b>Për programin tënd:</b> gjinia, mosha, qëllimi dhe përgjigjet për stërvitjen i zgjedhin ushtrimet, përsëritjet dhe pushimet. Stërvitjet e bëra i përdorim për peshën dhe ushtrimet e radhës, për kalendarin dhe për progresin." /></li>
        <li><Rich text="<b>Për këshillat:</b> gjatësinë dhe peshën i përdorim për ecjen, ushqimin dhe progresin. Për ushqimin dhe gjumin shikojmë edhe moshën, qëllimin, ditët e stërvitjes dhe, nëse i ke dhënë, përgjigjet për shëndetin." /></li>
        <li><Rich text="<b>Për sigurinë tënde:</b> përgjigjet për shëndetin na tregojnë kur duhet të flasësh me mjekun, cili nivel të përshtatet dhe cilat ushtrime duhen hequr." /></li>
        <li><Rich text="<b>Rezultatet e testit:</b> na tregojnë cili nivel dhe cilat pompa të përshtaten, dhe si po shkon progresi yt." /></li>
        <li><Rich text="<b>Masat e trupit:</b> i përdorim vetëm për të të treguar si ndryshojnë. Nuk e ndryshojnë programin tënd." /></li>
        <li><Rich text={'<b>Të dhënat nga ora:</b> i përdorim vetëm për kalendarin, për progresin dhe për të të treguar si ishte stërvitja. I lexojmë nga Health Connect vetëm kur hapet aplikacioni ose kur shtyp "Kontrollo tani".'} /></li>
      </ul>
      <p>{t('Programin dhe këshillat i zgjedh kompjuteri me rregulla të caktuara. Ato janë vetëm sugjerime dhe mund t\'i ndryshosh.')}</p>
      <p>{t('Nuk i shesim të dhënat dhe nuk i përdorim për reklama.')}</p>
      <p>{t('Të dhënat nga Health Connect i përdorim sipas rregullave të Health Connect, edhe atyre për përdorimin e kufizuar. Nuk ia japim askujt për reklama, dhe nuk i shesim.')}</p>
      <h2>{t('Mbi çfarë baze ligjore')}</h2>
      <ul>
        <li><Rich text="<b>Kushtet që pranon:</b> llogarinë, përgjigjet dhe stërvitjet i përdorim që të ta japim shërbimin. Pa to nuk mund ta bëjmë programin tënd." /></li>
        <li><Rich text="<b>Pajtimi yt:</b> të dhënat për shëndetin, gjumin, testin, masat e trupit dhe matjet nga ora. Faqja punon edhe pa to, dhe pajtimin mund ta tërheqësh kur të duash. Kjo nuk e ndryshon atë që është bërë më parë." /></li>
        <li><Rich text="<b>Interesi ynë i ligjshëm:</b> të dhënat teknike, për ta mbajtur faqen të sigurt." /></li>
      </ul>
      <p>{t('Gjatësinë dhe peshën i shkruan vetëm nëse do, dhe mund t\'i fshish.')}</p>
      <h2>{t('Kush i sheh')}</h2>
      <p>{t('Anëtarët e tjerë nuk i shohin dot të dhënat e tua. Administratorët e Trupi365 shohin email-in, emrin, përgjigjet për stërvitjen (sportin, qëllimin, përvojën, vendin, ditët dhe minutat) dhe cilat stërvitje i ke bërë e kur, për ta mirëmbajtur faqen dhe për të të ndihmuar.')}</p>
      <p>{t('Shëndeti, gjumi, testi, masat e trupit, matjet nga ora, gjinia, gjatësia, pesha dhe rezultatet e serive nuk shfaqen në panelin e tyre. Pronari ka edhe qasje teknike në bazën e të dhënave dhe e përdor vetëm për mirëmbajtje ose kur na kërkon ndihmë.')}</p>
      <h2>{t('Si i mbrojmë')}</h2>
      <p>{t('Lidhja me faqen dhe me bazën e të dhënave është e koduar (HTTPS). Baza e kontrollon çdo kërkesë, dhe çdo anëtar arrin vetëm te të dhënat e veta.')}</p>
      <h2>{t('Cilat kompani na ndihmojnë')}</h2>
      <ul>
        <li><Rich text="<b>Supabase</b> e mban bazën e të dhënave dhe llogaritë, në Frankfurt të Gjermanisë." /></li>
        <li><Rich text="<b>Cloudflare</b> e shpërndan faqen, nga serveri më i afërt me ty." /></li>
        <li><Rich text={'<b>Resend</b> i dërgon email-et për llogarinë dhe njoftimin kur të përgjigjemi te "Mesazhet", pa tekstin e mesazhit. Adresa jote dhe email-i ruhen në SHBA për 30 ditë.'} /></li>
        <li><Rich text={'<b>Google</b> e ngarkon butonin e vet te "Hyr" dhe "Regjistrohu", dhe e di kur hyn me të.'} /></li>
        <li><Rich text="Email-et që na shkruan i pranon Cloudflare dhe na i dërgon te Gmail, që është i Google." /></li>
      </ul>
      <p>{t('Disa prej tyre janë në SHBA ose kanë punonjës jashtë Evropës. Për këtë kanë kontrata mbrojtëse (klauzolat standarde të BE-së). Të dhënat ua japim edhe autoriteteve, vetëm kur na e kërkon ligji.')}</p>
      <h2>{t('Çfarë ruan shfletuesi yt')}</h2>
      <p>{t('Hyrjen në llogari, gjuhën, pamjen e çelët ose të errët, fjalët e faqes, stërvitjen e hapur, testin e pambaruar derisa ta mbyllësh faqen, a e ke lënë testin për më vonë, përgjigjet e tua për mesazhet në krye të Java ime dhe ditën kur nise qëllimin, ndryshimet e paruajtura të programit tënd, zërin e orës, pushimin mes serive, kilogramë ose paund, dhe nëse e ke kthyer trupin me rrëshqitje. Të gjitha duhen që faqja të punojë. Nuk përdorim cookie për reklama ose për të të ndjekur. Butoni i Google mund t\'i vendosë cookie-t e veta.')}</p>
      <p><Rich text="<b>Aplikacioni për telefon</b> ruan edhe një kopje të të dhënave të tua në telefon, që të punojë pa internet, stërvitjet që presin të dërgohen dhe orën e kujtesës. Kopja fshihet kur del nga llogaria." /></p>
      <p>{t('Mosha dhe sporti që zgjedh në faqen e parë mbeten në adresën e faqes derisa të regjistrohesh. Nëse regjistrohesh me email, i ruajmë te llogaria jote, që t\'i plotësojmë te pyetjet e para edhe në një pajisje tjetër.')}</p>
      <h2>{t('Sa gjatë i ruajmë')}</h2>
      <p>{t('Derisa t\'i fshish vetë ose ta fshish llogarinë. Atëherë hiqen menjëherë nga baza. Regjistrat teknikë të Supabase fshihen pas rreth një dite. Nëse llogarinë ta fshin një administrator, na mbetet vetëm data dhe një numër pa emër e pa email.')}</p>
      <p>{t('Email-et që na shkruan i fshijmë kur na e kërkon.')}</p>
      <p><Rich text="Hapat, dhe çfarë fshihet, i gjen te <a>Fshi llogarinë</a>. Aty shkruan edhe si ta kërkosh fshirjen kur nuk mund të hysh." tags={{ a: <Link to="/fshi-llogarine" /> }} /></p>
      <h2>{t('Të drejtat e tua')}</h2>
      <ul>
        <li><Rich text={'Te "Profili im", shenja e personit lart djathtas, mund t\'i shohësh dhe t\'i ndryshosh përgjigjet, t\'i fshish ato për shëndetin, ose ta fshish krejt llogarinë.'} /></li>
        <li><Rich text={'Te "Kalendari" mund ta ndryshosh ose ta fshish çdo stërvitje, dhe te "Progresi" çdo shënim për peshën.'} /></li>
        <li><Rich text={'Te "Progresi" mund ta fshish edhe çdo test. Kur i fshin të gjitha, tërhiqet edhe pajtimi yt.'} /></li>
        <li><Rich text={'Te "Masat e trupit" mund ta fshish çdo shënim ose të gjitha. Kur i fshin të gjitha, tërhiqet edhe pajtimi yt.'} /></li>
        <li><Rich text={'Te "Profili im", "Ora jote", mund ta shkëputësh orën ose t\'i fshish të dhënat e saj. Kur i fshin, tërhiqet edhe pajtimi yt. Lejen mund ta heqësh edhe te Health Connect në telefon.'} /></li>
        <li><Rich text={'Te "Gjumi" mund ta ndryshosh ose ta fshish çdo shënim. Kur i fshin të gjitha, tërhiqet edhe pajtimi yt.'} /></li>
        <li><Rich text={'Te "Na shkruaj" mund ta fshish krejt bisedën me ne.'} /></li>
        <li><Rich text="Mund të kërkosh edhe një kopje të të dhënave të tua, t'i marrësh me vete te një shërbim tjetër, ta kufizosh përdorimin e tyre ose ta kundërshtosh." /></li>
      </ul>
      {contactEmail && <p><Rich text="Për këto na shkruaj te {email}. Përgjigjemi brenda 30 ditësh." values={{ email: <Email /> }} /></p>}
      <p>{t('Nëse mendon se nuk i kemi trajtuar mirë të dhënat, mund të ankohesh te autoriteti i vendit tënd: në Kosovë te Agjencia për Informim dhe Privatësi, në Shqipëri te Komisioneri për të Drejtën e Informimit dhe Mbrojtjen e të Dhënave Personale, në vendet e tjera te autoriteti për mbrojtjen e të dhënave.')}</p>
      <h2>{t('Ndryshimet')}</h2>
      <p>{t('Kur ndryshon diçka e rëndësishme, e përditësojmë këtë faqe dhe të njoftojmë para se të vlejë. Nëse na duhet pajtimi yt, ta kërkojmë përsëri.')}</p>
    </LegalPage>
  );
}

export function TermsPage() {
  return (
    <LegalPage title={t('Kushtet')} description={t('Kushtet për përdorimin e Trupi365.')} path="/kushtet">
      <Responsible />
      <h2>{t('Për kë është')}</h2>
      <p>{t('Trupi365 është për persona 18 vjeç ose më shumë. Këto kushte vlejnë kur krijon llogari.')}</p>
      <h2>{t('Çfarë merr')}</h2>
      <p>{t('Një program stërvitjeje sipas përgjigjeve të tua, ushtrime me figura, kalendarin dhe këshilla për ushqimin e gjumin. Nuk mund të të premtojmë një rezultat të caktuar, sepse ai varet edhe nga ti.')}</p>
      <p>{t('Tani për tani është falas. Nëse më vonë ka pako me pagesë, të tregojmë çmimin më parë dhe nuk paguan asgjë pa e zgjedhur vetë.')}</p>
      <h2>{t('Nuk zëvendëson mjekun')}</h2>
      <p>{t('Programet dhe këshillat janë informata të përgjithshme për stërvitjen, jo këshillë mjekësore. Nëse ke dhimbje, sëmundje ose je shtatzënë, pyet mjekun para se të fillosh. Ndalo menjëherë nëse ndien dhimbje të mprehtë, dhimbje në gjoks ose marramendje.')}</p>
      <p>{t('Trupi365 nuk është pajisje mjekësore. Nuk diagnostikon, nuk trajton, nuk shëron dhe nuk parandalon asnjë sëmundje.')}</p>
      <p>{t('Përgjigju saktë te pyetjet, sepse programi mbështetet në to. Zgjidh një peshë që e mban mirë dhe stërvitu në një vend të sigurt.')}</p>
      <h2>{t('Llogaria jote')}</h2>
      <p>{t('Jep një email që e përdor vetë dhe mos ia trego askujt fjalëkalimin. Mund ta fshish llogarinë kur të duash.')} <Link to="/fshi-llogarine">{t('Fshi llogarinë')}</Link></p>
      <p>{t('Mos u përpiq të hysh në llogari të tjera, ta dëmtosh faqen ose ta kopjosh me program. Kush e bën këtë, mund të bllokohet ose t\'i fshihet llogaria.')}</p>
      <h2>{t('Përmbajtja')}</h2>
      <p>{t('Programet, tekstet dhe figurat janë për përdorimin tënd personal. Mos i shit dhe mos i publiko diku tjetër pa lejen tonë. Shënimet e tua mbeten të tuat.')}</p>
      <h2>{t('Përgjegjësia jonë')}</h2>
      <p>{t('Përpiqemi që faqja të jetë e saktë dhe të punojë gjithmonë, por mund të ketë gabime ose ndërprerje. Nuk përgjigjemi për dëmin që vjen kur nuk ndiqen këto kushte ose këshillat e sigurisë.')}</p>
      <p>{t('Kjo nuk e kufizon përgjegjësinë që kemi sipas ligjit, për shembull për dëm të shkaktuar me qëllim ose nga pakujdesia e rëndë, dhe as të drejtat që ke si konsumator në vendin tënd.')}</p>
      <h2>{t('Ndryshimet')}</h2>
      <p>{t('Trupi365 është ende në ndërtim, prandaj përmbajtja mund të ndryshojë. Kur ndryshojnë këto kushte, të njoftojmë më parë. Nëse nuk pajtohesh, mund ta fshish llogarinë.')}</p>
    </LegalPage>
  );
}
