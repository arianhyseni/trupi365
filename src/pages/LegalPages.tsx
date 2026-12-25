import type { ReactNode } from 'react';

// Draft texts. A lawyer should check them before launch, and they still need the owner's name and a contact address.
const UPDATED = '25/12/2026';

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="section gutter">
      <title>{`${title}, Trupi365`}</title>
      <div className="legal">
        <h1 className="title">{title}</h1>
        <p className="muted">Përditësuar më {UPDATED}</p>
        {children}
      </div>
    </section>
  );
}

export function PrivacyPage() {
  return (
    <LegalPage title="Privatësia">
      <h2>Çfarë ruajmë</h2>
      <ul>
        <li><b>Llogarinë:</b> email-in dhe fjalëkalimin. Fjalëkalimi ruhet i koduar, ne nuk mund ta lexojmë. Nëse hyn me Google, prej tij marrim email-in, emrin dhe foton e profilit, jo fjalëkalimin.</li>
        <li><b>Trupin:</b> gjininë, vitin e lindjes, dhe gjatësinë e peshën nëse i shkruan.</li>
        <li><b>Stërvitjen:</b> sportin, emrin, qëllimin, përvojën, a je stërvitur rregullisht në 3 muajt e fundit, vendin, pajisjet, ditët dhe minutat që zgjedh.</li>
        <li><b>Stërvitjet e bëra:</b> datën, kohëzgjatjen, ushtrimet dhe rezultatin e çdo serie që shënon.</li>
        <li><b>Shëndetin:</b> përgjigjet Po ose Jo, pjesët e trupit ku ke dhimbje dhe konfirmimin tënd se mjeku është pajtuar. I ruajmë vetëm nëse pajtohesh.</li>
      </ul>
      <h2>Pse i ruajmë</h2>
      <p>Për ta krijuar programin tënd dhe për të ta treguar në çdo pajisje. Gjininë e përdorim për ta vizatuar trupin. Vitin e lindjes e përdorim për përsëritjet, pushimet dhe ushtrimet që i përshtaten moshës, kurse gjatësinë dhe peshën për këshillën e ecjes. Çdo anëtar merr edhe një numër, që programi të mos jetë i njëjtë me të të tjerëve. Rezultatet e stërvitjeve i përdorim për të të treguar çfarë bëre herën e kaluar, për të të sugjeruar peshën dhe ushtrimet e radhës, kalendarin dhe javët radhazi. Përgjigjet për shëndetin i përdorim për të të paralajmëruar kur duhet të flasësh me mjekun, për ta zgjedhur nivelin e programit dhe për t'i hequr ushtrimet që ngarkojnë pjesët ku ke dhimbje. Nuk i shesim të dhënat dhe nuk i përdorim për reklama.</p>
      <h2>Kush i sheh</h2>
      <p>Anëtarët e tjerë nuk i shohin dot të dhënat e tua. Administratorët e Trupi365 shohin email-in, emrin, përgjigjet për stërvitjen (sportin, qëllimin, përvojën, vendin, ditët dhe minutat) dhe cilat stërvitje i ke bërë e kur, për ta mirëmbajtur faqen dhe për të të ndihmuar. Përgjigjet për shëndetin nuk shfaqen në panelin e tyre. Pronari ka edhe qasje teknike në bazën e të dhënave dhe e përdor vetëm për mirëmbajtje ose kur na kërkon ndihmë.</p>
      <h2>Ku ruhen</h2>
      <p>Baza e të dhënave është te Supabase, në Frankfurt të Gjermanisë. Faqja shpërndahet nga Cloudflare. Butoni për hyrje me Google te "Hyr" dhe "Regjistrohu" ngarkohet nga Google. Shfletuesi yt ruan hyrjen në llogari, që të mos hysh çdo herë nga e para, dhe stërvitjen e hapur, derisa ta mbarosh ose ta hedhësh. Ruan edhe nëse e ke kthyer trupin me rrëshqitje, që këshilla të mos dalë më.</p>
      <h2>Të drejtat e tua</h2>
      <p>Te "Profili im", shenja e personit lart djathtas, mund t'i shohësh dhe t'i ndryshosh përgjigjet, t'i fshish ato për shëndetin, ose ta fshish krejt llogarinë. Te "Kalendari" mund ta ndryshosh ose ta fshish çdo stërvitje. Fshirja nga baza bëhet menjëherë.</p>
    </LegalPage>
  );
}

export function TermsPage() {
  return (
    <LegalPage title="Kushtet">
      <h2>Për kë është</h2>
      <p>Trupi365 është për persona 18 vjeç ose më shumë. Tani për tani është falas.</p>
      <h2>Nuk zëvendëson mjekun</h2>
      <p>Programet dhe këshillat janë informata të përgjithshme për stërvitjen, jo këshillë mjekësore. Nëse ke dhimbje, sëmundje ose je shtatzënë, pyet mjekun para se të fillosh. Ndalo menjëherë nëse ndien dhimbje të mprehtë, dhimbje në gjoks ose marramendje.</p>
      <h2>Llogaria jote</h2>
      <p>Jep një email që e përdor vetë dhe mos ia trego askujt fjalëkalimin. Mund ta fshish llogarinë kur të duash.</p>
      <h2>Ndryshimet</h2>
      <p>Trupi365 është ende në ndërtim, prandaj përmbajtja dhe këto kushte mund të ndryshojnë.</p>
    </LegalPage>
  );
}
