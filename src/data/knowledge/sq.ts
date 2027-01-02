import { BEGINNER_ROUNDS, EASY_WORK, MORE_WORK, MOVE_SECONDS, ROUND_REST } from '../hiitProgram';
import { CHANGE_WEEKS, COMBINATION_STEPS, MORE_MINUTES, START_MINUTES, STEP_BEATS } from '../aerobicsProgram';
import { FEWEST_SETS, GENTLE_AGE, LOW_IMPACT_BMI, MUSCLE_MOST_SETS, SENIOR_AGE, SMALL_WEEKLY_SETS, afterBirthReps, cardio, gentleReps, lighter, seniorRest, setsByLevel, weightSteps } from '../fitnessProgram';
import { FIRST_ROUNDS, MOST_ROUNDS, roundReps } from '../functionalProgram';
import { liftRhythm } from '../liftRhythm';
import { FULL_START, KNEE_START, TEST_AGAIN_DAYS, waistLimits } from '../startTest';
import { EASY_MINUTES, FAST_MINUTES, FINISH_MINUTES, START_MINUTES as SLOW_START } from '../../lib/fasterWalk';
import { runLimits } from '../../lib/runLoad';
import { RUNS_A_WEEK, WALK_MINUTES, runWeeks } from '../../lib/runPlan';
import { LAST_SWIM, SWIMS_A_WEEK, longestSwim, swimWeeks } from '../../lib/swimPlan';
import { lightSetReps, warmUpSteps } from '../../lib/warmUp';
import { sleepRules } from '../../lib/sleep';
import { EASY_WEEKS } from '../../lib/progress';

const to = (range: readonly number[]) => range.join('–');

interface Section { title: string; rules: Record<string, string> }
const section = <R extends Record<string, string>>(title: string, rules: R): { title: string; rules: { [K in keyof R]: string } } => ({ title, rules });

/**
 * The approved rules in words, for the file that admins download on "Njohuritë". It is a function, because the admin panel changes some numbers.
 * The trainer approved them in https://claude.ai/artifact/WSyqiPpyhChx7LK83iybV4. When a rule changes in the code, change it here and in en.ts too.
 * The keys are in the file for other sites, so they stay the same.
 */
export const knowledge = () => ({
  sections: {
    answers: section('Çfarë ndryshon çdo përgjigje', {
      sport: 'Sporti: çfarë lloj programi merr anëtari. "Tjetër" merr programin e Fitnesit.',
      goal: 'Qëllimi: përsëritjet, pushimi, seritë në javë dhe sa ecje ose çiklizëm.',
      level: 'Niveli: cilat ushtrime, sa seri dhe sa shpejt vështirësohet.',
      time: 'Ditët dhe minutat: si ndahet java dhe sa seri hyjnë.',
      place: 'Vendi dhe pajisjet: cilat ushtrime janë të mundshme.',
      pain: 'Vendet me dhimbje: ushtrimet që i ngarkojnë hiqen dhe zëvendësohen.',
      health: 'Pyetjet për shëndetin: nëse duhet më parë miratimi i mjekut.',
      body: `Gjatësia dhe pesha: me BMI ${LOW_IMPACT_BMI} ose më shumë, lëvizja është pa goditje dhe pa kërcime.`,
      sex: 'Gjinia: nuk ndryshon as seritë, as përsëritjet. Rregullat janë të njëjta për gratë dhe burrat.',
      different: 'Programe të ndryshme për secilin: çdo anëtar ka një numër që zgjedh mes ushtrimeve po aq të mira për të njëjtët muskuj. Siguria, seritë dhe përsëritjet nuk ndryshojnë.',
    }),
    safety: section('Siguria, para çdo gjëje tjetër', {
      doctor: 'Një "po" te pyetjet për shëndetin: pa program derisa anëtari të thotë se mjeku e miratoi. Pastaj stërvitet në nivelin fillestar, cilindo nivel që ka zgjedhur.',
      pregnancy: 'Shtatzënia: pa program, edhe kur mjeku pajtohet.',
      birth: `Lindje në 12 muajt e fundit: më parë duhet miratimi i mjekut. Pastaj ${EASY_WEEKS} javë të lehta me ${to(afterBirthReps)} përsëritje, pa shtangë të rëndë, kërcime ose ushtrime të forta për barkun. Synimi i ecjes është ${cardio.afterBirth} minuta në javë, në 4 ditë ose më shumë.`,
      inactive: `Pa stërvitje në 3 muajt e fundit: ${EASY_WEEKS} javë të lehta në nivelin fillestar, cilindo nivel që ka zgjedhur.`,
      gentle: `Nga mosha ${GENTLE_AGE} vjeç: ${EASY_WEEKS} javët e para me ${to(gentleReps)} përsëritje dhe peshë më të lehtë.`,
      senior: `Nga mosha ${SENIOR_AGE} vjeç: ${to(gentleReps)} përsëritje, lodhje mesatare (5–6 nga 10), pushim i plotë (${seniorRest.weight} s me peshë, ${seniorRest.other} s pa peshë), pa kërcime dhe ushtrime drejtpeshimi 3 ditë në javë.`,
      jumps: `Kërcimet: vetëm si zgjedhje për të avancuarit që stërviten rregullisht, nën ${SENIOR_AGE} vjeç, me BMI nën ${LOW_IMPACT_BMI}, dhe kurrë me dhimbje te gjunjët, ijet, kyçet e këmbëve ose shpina.`,
      stop: 'Shenjat për të ndaluar: dhimbje në gjoks, marramendje, marrje fryme e pazakontë ose dhimbje e mprehtë. Ndalo dhe pyet mjekun.',
    }),
    test: section('Testi i fillimit', {
      optional: 'Testi bëhet në shtëpi dhe nuk është i detyrueshëm.',
      level: 'Pompat, ngritjet nga karrigia dhe dërrasa vendosin nivelin. Vlen rezultati i mesëm nga tre, ose më i ulëti nga dy.',
      down: 'Një rezultat nën nivelin e anëtarit e ul nivelin.',
      up: 'Faqja ofron vetëm kalimin nga Fillestar në Mesatar, për stërvitje në shtëpi, pas të paktën dy nga tri testeve. Vendos anëtari.',
      push: `Testi zgjedh edhe llojin e parë të pompave. Të paktën ${FULL_START} të plota: të plota. Më pak të plota, ose të paktën ${KNEE_START} në gjunjë: në gjunjë. Përndryshe: në mur.`,
      extras: `Beli dhe testi me shkallë nuk e ndryshojnë kurrë programin. Beli i pjesëtuar me gjatësinë duhet të mbetet nën ${String(waistLimits[0]).replace('.', ',')}.`,
      pain: 'Një vend me dhimbje i heq testet që e ngarkojnë.',
      none: 'Pa test gjatë shtatzënisë, pas një lindjeje të afërt, kur duhet miratimi i mjekut, ose në javët e para të lehta.',
      senior: `Nga ${SENIOR_AGE} vjeç: vetëm ngritjet nga karrigia dhe beli. Pak ngritje e vendosin nivelin te Fillestar.`,
      again: `Faqja e ofron testin përsëri pas ${TEST_AGAIN_DAYS} ditësh.`,
    }),
    fitness: section('Fitnes', {
      beginner: 'Fillestarët marrin numrat e fillestarëve, cilido qoftë qëllimi.',
      big: 'Muskujt e mëdhenj janë gjoksi, shpina e sipërme, kofshët përpara e prapa, vithet dhe supet. Në javët që sugjeron faqja, secili punon rreth dy herë në javë.',
      small: `Muskujt e tjerë marrin rreth ${SMALL_WEEKLY_SETS} seri në javë, kur ka kohë.`,
      sets: `Fillestarët nisin me ${setsByLevel.beginner.usual} seri për ushtrim, të tjerët me ${setsByLevel.middle.usual}. Koha që mbetet shton seri për muskujt që kanë nevojë, deri në ${setsByLevel.beginner.most} dhe ${setsByLevel.middle.most}, ose ${MUSCLE_MOST_SETS} për qëllimin e muskujve. Me pak kohë janë të paktën ${FEWEST_SETS} për shumicën e anëtarëve.`,
      count: 'Një seri numërohet e plotë për muskujt kryesorë të ushtrimit dhe gjysmë për ata që ndihmojnë.',
      rhythm: `Ritmi i ushtrimeve me peshë: ngritja zgjat ${to(liftRhythm.lift)} sekonda, duke nxjerrë frymën. Ulja zgjat ${to(liftRhythm.lower)} sekonda, duke marrë frymë. Anëtarët shohin vetëm frymëmarrjen dhe figurën, jo sekondat. Pa vrull dhe pa e mbajtur frymën. Nuk vlen për ngritjet e shpejta, qëndrimet, ecjet me pesha dhe rrotullimet.`,
      landing: 'Kërcimet që bëhen një nga një: zbrit butë, me gjunjët në vijë me gishtat e këmbës. Ritmi shtohet vetëm kur anëtari zbret butë çdo herë.',
      effort: 'Anëtari ndalon kur mund të bëjë edhe 2–3 përsëritje të mira. Fillestarët ndalojnë me 3–4 të mbetura. As për forcë, as për muskuj nuk duhet shkuar deri në fund të fuqisë.',
      first: 'Pesha e parë: ajo që anëtari mund ta ngrejë 2–3 përsëritje më shumë sesa kërkon programi.',
      reps: 'Vështirësimi: në fillim më shumë përsëritje, deri te numri më i lartë.',
      up: `Kur të gjitha seritë arrijnë numrin më të lartë në dy stërvitje radhazi, rritet pesha. Fillestarët shtojnë ${to(weightSteps.beginner.upper)} kg për trupin e sipërm dhe ${to(weightSteps.beginner.legs)} kg për këmbët, të tjerët ${to(weightSteps.trained.upper)} kg dhe ${to(weightSteps.trained.legs)} kg.`,
      harder: 'Pa pesha, anëtari kalon te një version më i vështirë, për shembull nga pompat në gjunjë te të plotat.',
      down: `Nën numrin më të ulët në dy stërvitje radhazi: pesha ulet rreth ${Math.round((1 - lighter.down) * 100)}%, ose kthehet versioni më i lehtë.`,
      pause: `Pas 2 ose më shumë javësh pa stërvitje: nis përsëri me rreth ${Math.round((1 - lighter.break) * 100)}% më pak peshë.`,
      easier: 'Mesatarët dhe të avancuarit kanë një javë më të lehtë pas çdo 4 javësh, me një seri më pak për ushtrim.',
      change: 'Pas 8 javësh ndryshojnë disa ushtrime të vogla, për larmi. Kryesoret mbeten.',
      easy: `Stërvitja ishte e lehtë, me numrin më të lartë në çdo seri: pesha rritet pas një stërvitjeje në vend të dyve. Nga ${SENIOR_AGE} vjeç, në javët e para të lehta ose me miratimin e mjekut, duhen prapë dy.`,
      hard: 'Stërvitja ishte e rëndë, me një seri nën numrin më të ulët: pesha ulet pas një stërvitjeje. E rëndë me numrin më të lartë: pesha mbetet.',
      tired: 'Dy stërvitje të rënda radhazi: një seri më pak për ushtrim, derisa një stërvitje të mos jetë e rëndë.',
    }),
    cardio: section('Ecja dhe çiklizmi', {
      weight: `Për rënie në peshë: ${cardio.start} minuta ecje në javën e parë, pastaj ${cardio.more} më shumë çdo javë, deri në ${cardio.goal} minuta në javë. Më vonë 200–300.`,
      others: `Për të gjithë të tjerët: ${cardio.goal} minuta në javë si këshillë.`,
      effort: 'Duhet të ndihet si 5–6 nga 10: anëtari mund të flasë, por jo të këndojë. Ritmi i mirë është rreth 100 hapa në minutë, ose rreth 17 në 10 sekonda.',
      pace: 'Ecja e shpejtë nis me hap të lehtë, shpejtohet pak nga pak dhe në fund ngadalësohet.',
      when: 'Bëhet në ditët pa stërvitje force. Ecja mund të ndahet në disa pjesë gjatë ditës.',
    }),
    restDays: section('Ditët e pushimit', {
      offer: 'Në një ditë pa stërvitje, faqja ofron 2 ose 3 gjëra. Asnjëra nuk është e detyrueshme.',
      active: 'Pushim aktiv, për të gjithë: 15–30 minuta ecje, çiklizëm ose not i lehtë, lodhje 2–3 nga 10. Vetëm ky ofrohet pas dy stërvitjeve të rënda, në një javë më të lehtë dhe kur është e vetmja ditë e lirë.',
      careful: `Anëtarët që duhet të kenë kujdes marrin ecje të shpejtë ose aerobi pa kërcime, lodhje 5–6. Këta janë fillestarët, ata në javët e lehta, nga ${SENIOR_AGE} vjeç, me BMI ${LOW_IMPACT_BMI} ose më shumë, me miratimin e mjekut, ose me përgjigje që mungojnë.`,
      fasterWalk: `Ecje me ritëm të ndryshuar: ${FAST_MINUTES} minutë shpejt, pastaj ${EASY_MINUTES} lehtë, me ${SLOW_START} minuta të ngadalta në fillim dhe ${FINISH_MINUTES} në fund, brenda minutave të ecjes. Zgjedhje për ata që ecin pa vështirësi 30 minuta, 2–3 herë në javë. Alternohet me ecjen me ritëm të njëjtë, kurrë dy ditë radhazi. Çdo anëtar mund ta zgjedhë. Para nisjes i thuhet çfarë duhet të ketë parasysh.`,
      middle: 'Mesatar: edhe çiklizëm, ose 1 minutë vrapim dhe 2 minuta ecje me radhë. Një herë në javë një orë HIIT pa kërcime.',
      advanced: 'I avancuar: edhe vrapim. Një herë në javë vrapim ose çiklizëm më i fortë, 7–8 nga 10, ose një orë HIIT pa kërcime.',
      hard: 'Dita e fortë nuk është kurrë pranë një dite për këmbët dhe është 48 orë larg një ore tjetër HIIT. Anëtarët e HIIT dhe të stërvitjes funksionale nuk marrin asgjë të fortë shtesë.',
      running: `Vrapimi që faqja e ofron në ditë pushimi: nën ${SENIOR_AGE} vjeç, BMI nën ${LOW_IMPACT_BMI}, pa dhimbje te gjunjët, ijet, kyçet e këmbëve ose shpina. Nis me 20 minuta, dhe vrapimi më i gjatë rritet më së shumti 10%.`,
      runPlan: `Programi i vrapimit, nga zero në 5 km: ${runWeeks.length} javë, ${RUNS_A_WEEK} vrapime në javë, me të paktën një ditë pushim mes tyre. Nis me 1 minutë vrap dhe 1:30 ecje, tetë herë, dhe në javën e fundit arrin 30 minuta vrap pa ndalur. Pastaj vjen synimi: 5 km me ritmin tënd, edhe me ecje kur duhet, pa kohë për t’u arritur. Çdo vrapim hapet dhe mbyllet me ${WALK_MINUTES} minuta ecje. Është i hapur për çdo anëtar në çdo nivel, dhe mund të zgjidhet çdo javë.`,
      swimPlan: `Programi i notit, te "Aktivitetet": ${swimWeeks.length} javë, ${SWIMS_A_WEEK} seanca në javë, me një ditë mes tyre, ${LAST_SWIM} seanca gjithsej. Seanca e parë ka këmbë me dërrasë dhe 50 m, e dyta pjesë nga 100 deri në 300 m, e treta not pa ndalur, nga ${longestSwim(1)} deri në ${longestSwim(swimWeeks.length)} minuta. Është për ata që notojnë 100 m në rreth 2:45, por është i hapur për çdo anëtar. Para nisjes paralajmërohet dhimbja te qafa, supet ose shpina.`,
      goal: 'Për forcë dhe muskuj, çiklizmi dhe ecja vijnë para vrapimit. Për rënie në peshë, minutat ndjekin synimin e ecjes, dhe minutat e forta numërohen dyfish.',
      birth: 'Viti i parë pas lindjes: vetëm ecje dhe aerobi e lehtë. Gjatë shtatzënisë, ose pa miratimin e nevojshëm të mjekut, nuk ofrohet asgjë.',
      open: `Çdo sport dhe aktivitet është i hapur për çdo anëtar, te faqja "Aktivitetet". Para nisjes anëtari lexon çfarë duhet të ketë parasysh: mosha nga ${SENIOR_AGE} vjeç, BMI ${LOW_IMPACT_BMI} ose më shumë, dhimbje, lindje gjatë vitit të fundit, miratimi i mjekut, javët e para, ose trup që ka nevojë për pushim. Pastaj vendos vetë. Vetëm shtatzënia dhe miratimi i mjekut që mungon e ndalin nisjen.`,
      tooMuch: `Kur vrapon tepër, anëtari merr paralajmërim dhe mund të vazhdojë: më shumë se ${runLimits.beginner.week}, ${runLimits.middle.week} ose ${runLimits.advanced.week} ditë me vrapim në 7 ditë (fillestar, mesatar, i avancuar), më shumë se ${runLimits.beginner.row}, ${runLimits.middle.row} ose ${runLimits.advanced.row} ditë radhazi, dy vrapime në një ditë, ose një vrapim mbi 10% më i gjatë se më i gjati i 30 ditëve të fundit. Anëtarët që duhet të kenë kujdes kanë kufijtë e fillestarëve.`,
    }),
    week: section('Ditët e stërvitjes dhe ndarjet', {
      days: 'Anëtarët i zgjedhin vetë ditët e javës: 2 deri në 4 në çdo sport, dhe deri në 6 në Fitnes.',
      whole: 'Stërvitjet për gjithë trupin: lejohen edhe ditë radhazi, por më mirë është të paktën një ditë pushim mes tyre.',
      hiit: 'HIIT: të paktën 48 orë mes dy orëve.',
      split: 'Faqja sugjeron një ndarje, dhe anëtarët e Fitnesit mund të zgjedhin një tjetër. Dy stërvitje për gjithë trupin për 2 ditë, tri për 3 ditë, trupi i sipërm dhe këmbët për 4 ditë.',
      careful: `Fillestarët, anëtarët nga ${SENIOR_AGE} vjeç, në javët e lehta, ose me miratimin e mjekut: më së shumti 4 ditë force.`,
      once: 'Disa ndarje i punojnë shumicën e muskujve vetëm një herë në javë. Kjo lejohet kur anëtari zgjedh një ndarje të tillë.',
    }),
    travel: section('Udhëtimet dhe javët e ngarkuara', {
      fitness: 'Fitnes: 10 ose 20 minuta për gjithë trupin, pa pajisje. Niveli, mosha, dhimbjet dhe përgjigjja e mjekut vlejnë si gjithmonë. Dy stërvitje ndërrohen me radhë.',
      classes: 'HIIT dhe aerobi: një version 10-minutësh i orës së tyre. Pas një ore HIIT sot ose dje, anëtarët e HIIT marrin stërvitjen pa pajisje.',
      often: 'Të paktën 2 në javë gjatë udhëtimit. Secila numërohet si një nga stërvitjet e planifikuara të javës.',
      missed: 'Stërvitjet e humbura: vazhdo me tjetrën, kurrë dy në një ditë.',
      back: 'Pas 2 ose më shumë javësh vetëm me stërvitje udhëtimi, peshat nisin rreth 20% më të lehta.',
    }),
    warmUp: section('Ngrohja dhe zgjatjet', {
      warmUp: 'Çdo stërvitje nis me ngrohje: 1–2 minuta lëvizje e lehtë, pastaj lëvizje të ngadalta për muskujt e ditës, 30 sekonda secila.',
      light: `Para ushtrimit të parë me peshë ka një seri të lehtë: hapi i parë i ngrohjes, rreth ${warmUpSteps[0].percent}% e peshës së punës ose shtanga bosh, me ${lightSetReps.more} përsëritje më shumë se numri më i lartë i planit, deri në ${lightSetReps.most}. Nuk vlen për stërvitjet në rrethe. Anëtari mund ta kalojë.`,
      stretching: 'Në fund vijnë ecja e ngadaltë dhe zgjatjet për muskujt që punuan, 20 sekonda për çdo anë. Nga 65 vjeç mbahen 30 sekonda për çdo anë.',
    }),
    hiit: section('HIIT', {
      round: `Një rreth ka 4 lëvizje nga ${MOVE_SECONDS} sekonda, puna dhe pushimi bashkë. ${ROUND_REST} sekonda pushim mes rrethëve.`,
      moves: `Një rreth merr një lëvizje nga çdo rresht: këmbët, trupi i sipërm, barku dhe lëvizja e shpejtë. Dy nga katër ndryshojnë çdo ${CHANGE_WEEKS} javë.`,
      easy: `${EASY_WEEKS} javët e para të fillestarëve, dhe gjithmonë nga ${SENIOR_AGE} vjeç: ${EASY_WORK} s punë dhe ${MOVE_SECONDS - EASY_WORK} s pushim, me lodhje mesatare.`,
      rounds: `Fillestarët me 20 minuta ose më shumë nisin me ${BEGINNER_ROUNDS} rrethe. Pjesa e fortë nuk kalon kurrë rreth 20 minuta; koha tjetër shkon për ushtrime të qeta në dysheme.`,
      week: '2 ditë HIIT në javë, me të paktën 48 orë mes tyre. Me 3 ose 4 ditë, të tjerat janë stërvitje force sipas rregullave të Fitnesit.',
      harder: `Vështirësimi: në fillim më shumë rrethe, pastaj ${MORE_WORK} sekonda më shumë punë dhe më pak pushim çdo ${CHANGE_WEEKS} javë.`,
      back: 'Dy orë të rënda radhazi e kthejnë një hap prapa.',
      birth: `Viti i parë pas lindjes: lëvizje të lehta dhe më së shumti ${BEGINNER_ROUNDS} rrethe.`,
      promise: 'HIIT nuk është më i mirë për rënie në peshë se lëvizjet e tjera. Vetëm kursen kohë.',
    }),
    aerobics: section('Aerobi', {
      low: 'Pa kërcime: një këmbë mbetet gjithmonë në dysheme. Hapat me kërcim janë vetëm te Hi-Lo, një zgjedhje sipas rregullave për kërcimet.',
      parts: 'Një orë ka ngrohje, aerobi, Pilates dhe forcë në dysheme, pastaj ngadalësim dhe zgjatje.',
      combination: `Një kombinim ka ${COMBINATION_STEPS} hapa nga ${STEP_BEATS} rrahje. Anëtari e mëson çdo hap veç, pastaj i bashkon. Çdo ${CHANGE_WEEKS} javë ndryshojnë 2 nga 4 hapat.`,
      week: '2–3 orë në javë. Me 4 ditë stërvitjeje, njëra është për ecje të shpejtë.',
      beginner: `Fillestarët nisin me ${START_MINUTES} minuta dhe shtojnë ${MORE_MINUTES} çdo ${CHANGE_WEEKS} javë, deri te minutat që kanë zgjedhur.`,
      harder: 'Vështirësimi: në fillim më shumë minuta, pastaj hapa dhe krahë më të mëdhenj, dhe shpejtësia në fund. Dy orë të rënda radhazi e kthejnë një hap prapa.',
      effort: 'Lodhja është 5–6 nga 10, më vonë 7–8. Anëtari mund të flasë, por jo të këndojë.',
      weight: 'Për rënie në peshë, gjysma e minutave në dysheme shkon për aerobi.',
      strength: 'Për forcë ose muskuj, aerobia nuk mjafton: shto Fitnes 2 ditë.',
      sore: 'Me dhimbje te gjunjët, ijet ose kyçet e këmbëve përdoren vetëm hapat e lehtë.',
      senior: `Nga ${SENIOR_AGE} vjeç: ritëm më i ngadaltë, pa kthesa të shpejta, një karrige pranë dhe drejtpeshim 3 ditë në javë.`,
    }),
    functional: section('Stërvitje funksionale', {
      week: '2–3 ditë në javë. Dita e katërt është për ecje të shpejtë.',
      strength: 'Në fillim 1 ose 2 ushtrime të mëdha, me përsëritjet dhe pushimin e Fitnesit. Stërvitjet 10 dhe 20 minuta nuk i kanë.',
      circuit: `Pastaj rrethe me një ushtrim nga çdo rresht: ulje, shtytje, përkulje, tërheqje, ecje dhe trupi. ${to(roundReps)} përsëritje, ${FIRST_ROUNDS}–${MOST_ROUNDS} rrethe, një minutë mes rrethëve.`,
      harder: `Fillestarët nisin me ${FIRST_ROUNDS} rrethe dhe marrin edhe një çdo ${CHANGE_WEEKS} javë, për sa kohë hyn në minuta. Vetëm të avancuarit marrin rrethe me kohë, një herë në javë.`,
      technique: 'Në fillim teknika, pastaj më shumë rrethe, pastaj më shumë peshë. Shpejtësia vjen në fund. Pa ngritje olimpike.',
      safety: 'Kettlebell vetëm në palestër dhe nga niveli Mesatar. Kërcimet në kuti dhe burpee janë vetëm zgjedhje, sipas rregullave për kërcimet.',
      senior: `Nga ${SENIOR_AGE} vjeç: pushim i plotë, pa ecje ariu dhe pa kettlebell, dhe një ushtrim drejtpeshimi në çdo rreth.`,
    }),
    own: section('Kontrolli i një programi që e bën vetë anëtari', {
      week: 'Seri për një muskul në javë: deri në 20, ose 12 për fillestarët dhe nga 65 vjeç. Mbi 30, ose 20, janë shumë tepër. Vithet mund të kenë edhe gjysmën më shumë.',
      day: 'Seri për një muskul në një stërvitje: deri në 11. Më shumë shtojnë pak.',
      little: 'Më pak se 4 seri në javë është pak punë për një muskul. Çdo muskul i madh duhet të punojë çdo javë.',
      balance: 'Jo më shumë se dyfishi i serive të shtytjes ndaj atyre të tërheqjes.',
      recovery: 'Një muskul i madh nuk punon fort, me 6 seri ose më shumë, dy ditë radhazi.',
      health: 'Ushtrimet që nuk i përshtaten shëndetit, moshës, nivelit ose pajisjeve të anëtarit shënohen, me një tjetër në vend të tyre.',
    }),
    sleep: section('Gjumi', {
      hours: `Mirë për shumicën e të rriturve: ${to(sleepRules.range)} orë. Nga ${SENIOR_AGE} vjeç: ${to(sleepRules.seniorRange)}.`,
      light: `Pas një nate me ${sleepRules.lightTraining / 60} orë ose më pak, stërvitu më lehtë dhe mos provo rekorde.`,
      nap: `Pas më pak se ${sleepRules.range[0]} orësh: rreth 20 minuta gjumë dite, mes orës 13:00 dhe ${sleepRules.lastNapHour}:00.`,
      regular: 'Zgjohu çdo ditë rreth së njëjtës orë.',
      slow: `Vështirësi për të fjetur në ${sleepRules.slowNights} ose më shumë netë në javë: tani për tani pa gjumë dite. Nëse zgjat 3 muaj, fol me mjekun.`,
      birth: 'Pas lindjes: pusho kur fle bebja, dhe kurrë mos i thuaj nënës se fjeti pak.',
    }),
    food: section('Ushqimi', {
      plate: 'Pjata: gjysma perime dhe fruta, një e katërta proteina, një e katërta drithëra të plota.',
      weight: 'Për rënie në peshë: nis nga pijet me sheqer dhe ëmbëlsirat. Jo më shpejt se 0,5 deri 1 kg në javë, dhe pa kapërcyer vakte.',
      strength: 'Për forcë dhe muskuj: proteina në çdo vakt kryesor, një pjesë sa pëllëmba. E njëjta gjë nga mosha 65 vjeç.',
      low: 'Me BMI nën 20 nuk ka këshilla për rënie në peshë.',
      timing: 'Një vakt i madh 3–4 orë para stërvitjes, diçka e vogël 1–3 orë para, dhe një vakt me proteina e drithëra brenda 2 orëve pas saj.',
      drinks: 'Pijet: rreth 1,6 litra në ditë për gratë dhe 2 litra për burrat, kryesisht ujë. Më shumë kur bën vapë dhe kur stërvitesh.',
      doctor: 'Me sëmundje të zemrës, tension të lartë, diabet ose sëmundje të veshkave, pyet mjekun para se ta ndryshosh ushqimin. Gjatë shtatzënisë, pa dieta.',
    }),
  } satisfies Record<string, Section>,
  sources: {
    guidelines: [
      ['ACSM për stërvitjen me peshë, mars 2026: seritë në javë, peshat, stërvitja në shtëpi', 'https://acsm.org/resistance-training-guidelines-update-2026/'],
      ['OBSH për aktivitetin fizik: minutat në javë dhe drejtpeshimi nga 65 vjeç', 'https://www.who.int/europe/news-room/fact-sheets/item/physical-activity'],
      ['ACSM për peshën e trupit: 150 minuta në javë, dhe HIIT krahasuar me lëvizjet e tjera', 'https://experts.umn.edu/en/publications/physical-activity-and-excess-body-weight-and-adiposity-for-adults/'],
      ['Udhëzimi kanadez pas lindjes, 2025, përmbledhje', 'https://www.aafp.org/afp/2026/0900/practice-guidelines-postpartum-physical-activity-sleep'],
      ['ACSM: pyetjet për shëndetin para stërvitjes', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7059860'],
      ['Universiteti i Illinoisit për HIIT: si nisin fillestarët', 'https://extension.illinois.edu/sites/default/files/2023-11/how_to_hiit_factsheet.pdf'],
      ['HIIT me gjithë trupin, përmbledhje e 19 studimeve', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9367756'],
      ['HIIT nga mosha 60 vjeç, përmbledhje e 44 studimeve, 2024', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11393274/'],
      ['NASM për intervalet: pushimi dhe orët në javë për fillestarët', 'https://www.nasm.org/resource-center/blog/training/hiit-programming-a-trainers-guide-to-building-effective-intervals'],
      ['ACSM: shpejtësia e muzikës për stërvitje', 'https://www.acsm.org/wp-content/uploads/2025/02/Music-Tempo-Guidelines-for-Exercise-PDF.pdf'],
      ['Përmbledhje studimesh për stërvitjen funksionale', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7728805/'],
      ['NHS, plani Couch to 5K: javët e programit të vrapimit', 'https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan'],
      ['U.S. Masters Swimming, plani për nivelin mesatar: ideja e programit të notit', 'https://www.usms.org/graphics/fitness/TrainingPlansFitnessSeriesIntermediate.pdf'],
    ] as [name: string, url: string][],
    books: [
      'NSCA Essentials of Personal Training, botimi 2: përsëritjet dhe pushimi sipas qëllimit, shtimi i peshës, javët më të lehta, kërcimet',
      'ACSM Guidelines, botimi 9: të moshuarit, zgjatjet, ecja dhe çiklizmi',
      'ACSM Resources for the Personal Trainer, botimi 4: plani i ecjes',
      'The Modern Art of High Intensity Training: progresi i ngadaltë dhe rikuperimi',
      'Dosja e aerobisë nga fakulteti i trajnerit, 2016–2018: llojet, pjesët e orës, hapat dhe shpejtësitë',
    ],
    own: [
      'Pa burim nga jashtë: numrat për uljen e peshës dhe pas një pushimi, ndryshimi pas 8 javësh, nisja më e lehtë nga 40 vjeç, kufiri i BMI për kërcimet dhe 4 javët e lehta.',
      'Po ashtu pa burim: kohët dhe rrethet e sakta te HIIT, minutat, pushimi dhe rrethet e stërvitjes funksionale, si dhe shpejtësitë dhe numri i kombinimeve te aerobia. Trajneri i miratoi.',
    ],
  },
  words: {
    title: 'Njohuritë e stërvitjes, Trupi365', made: 'Ruajtur më {date}. Numrat janë ata që vlejnë atë ditë.',
    own: 'Të gjitha rregullat janë me fjalët tona. Në këtë skedar nuk ka tekst dhe as foto nga librat.',
    contents: 'Përmbajtja', rules: 'Rregullat', approved: 'Propozimet e miratuara', approvedAbout: 'Nga faqja Njohuritë. Secili me arsyen dhe burimin e vet.', none: 'Ende asnjë propozim i miratuar.',
    exercises: 'Ushtrimet e programeve', exercisesAbout: '"Hiqet" tregon vendet me dhimbje që e përjashtojnë ushtrimin.', sources: 'Burimet', guidelines: 'Udhëzime dhe studime', books: 'Libra', withoutSource: 'Pa burim',
    inUse: 'Vlen tani', replaced: 'E zëvendësoi një propozim i mëvonshëm', built: 'Në faqe', notBuilt: 'I pranuar, ende i pandërtuar', broken: 'Ka gabim dhe nuk përdoret',
    reason: 'Pse', audience: 'Për kë', origin: 'Burimi', number: 'Nr.', insteadOf: 'Në vend të',
    goal: 'Qëllimi', reps: 'Përsëritje', rest: 'Pushimi', weekSets: 'Seri në javë për çdo muskul të madh', level: 'Niveli', work: 'Puna', effort: 'Lodhja, nga 10', minutes: 'Minuta', warmUp: 'Ngrohja', rounds: 'Rrethe', floor: 'Në dysheme',
    coolDown: 'Ngadalësim dhe zgjatje', aerobics: 'Aerobi', strength: 'Forcë', circuit: 'Rrethet', beats: 'Rrahje në minutë', combinations: 'Kombinime', anyGoal: 'Fillestar, çdo qëllim', from65: 'Nga 65 vjeç',
    exercise: 'Ushtrimi', otherName: 'Anglisht', muscles: 'Muskujt kryesorë', from: 'Nga niveli', leftOut: 'Hiqet', split: 'Ndarja', days: 'Ditë', about: 'Përshkrimi', eatOften: 'Ha shpesh', eatLess: 'Ha më rrallë',
    doses: 'Përsëritjet, pushimi dhe seritë në javë', times: 'Puna dhe pushimi', classes: 'Pjesët e një ore', speeds: 'Shpejtësia', splits: 'Ndarjet', foods: 'Ushqimet', withoutWeights: 'Pa peshë', holds: 'Mbajtjet, si dërrasa',
  },
});
