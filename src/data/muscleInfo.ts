import type { Muscle } from './muscles';
import { t } from '../i18n';

export interface MuscleInfo {
  /** The names used in anatomy books. */
  latin: string;
  /** What the muscle does, in everyday words. */
  text: string;
}

// Draft content. The names and explanations still need the trainer's approval.
export const muscleInfo: Record<Muscle, MuscleInfo> = {
  gluteal: { latin: 'Gluteus maximus, medius, minimus', text: t('Këtu është muskuli më i madh i trupit. Vithet e shtyjnë trupin lart dhe përpara kur ngrihesh nga karrigia, ngjit shkallët ose vrapon. Pjesa anësore e mban legenin drejt kur qëndron në një këmbë.') },
  quadriceps: { latin: 'Quadriceps femoris', text: t('Katër muskuj në pjesën e përparme të kofshës. E drejtojnë gjurin dhe punojnë sa herë ulesh, ngrihesh ose zbret shkallët.') },
  hamstring: { latin: 'Biceps femoris, semitendinosus, semimembranosus', text: t('Tre muskuj në pjesën e prapme të kofshës. E përkulin gjurin dhe e çojnë këmbën prapa, p.sh. kur vrapon ose ngre diçka nga toka.') },
  calves: { latin: 'Gastrocnemius, soleus', text: t('Muskujt prapa kërcirit. Të ngrenë në majë të gishtave dhe të shtyjnë përpara në çdo hap, kur ecën, vrapon ose kërcen.') },
  chest: { latin: 'Pectoralis major, minor', text: t('Muskujt e mëdhenj përpara. Shtyjnë krahët përpara dhe i afrojnë para trupit, p.sh. kur shtyn një derë ose bën pompa.') },
  'upper-back': { latin: 'Latissimus dorsi, rhomboidei, teres major', text: t('Muskujt e gjerë të shpinës. Tërheqin krahët poshtë dhe prapa, i afrojnë shpatullat dhe ndihmojnë të qëndrosh drejt.') },
  'lower-back': { latin: 'Erector spinae', text: t('Muskujt anash shtyllës kurrizore. E mbajnë shpinën drejt kur qëndron, përkulesh ose ngre peshë.') },
  deltoids: { latin: 'Deltoideus', text: t('Muskuli që mbulon supin. Ka tri pjesë: përpara, anash dhe prapa. E ngre krahun në çdo drejtim, p.sh. kur vendos diçka në një raft të lartë.') },
  biceps: { latin: 'Biceps brachii', text: t('Muskuli në pjesën e përparme të krahut. E përkul bërrylin dhe e kthen pëllëmbën lart, p.sh. kur mban ose tërheq diçka.') },
  triceps: { latin: 'Triceps brachii', text: t('Muskuli në pjesën e prapme të krahut. E drejton bërrylin dhe punon në çdo shtytje, p.sh. te pompat.') },
  abs: { latin: 'Rectus abdominis', text: t('Muskuli përpara barkut. E përkul trupin përpara dhe, bashkë me muskujt e tjerë të barkut, e mban trupin të fortë kur ngre ose shtyn diçka.') },
  obliques: { latin: 'Obliquus externus, internus', text: t('Muskujt në anët e barkut. E rrotullojnë dhe e përkulin trupin anash, dhe e mbajnë të palëvizur kur mban peshë në njërën dorë.') },
  adductors: { latin: 'Adductores', text: t('Muskujt në anën e brendshme të kofshës. I afrojnë këmbët dhe e mbajnë legenin të qëndrueshëm kur ecën, ulesh ose bën hap anash.') },
  trapezius: { latin: 'Trapezius', text: t('Muskul i gjerë nga qafa deri në mes të shpinës. I ngre shpatullat, i tërheq prapa dhe i mban në vend kur mban peshë.') },
  forearm: { latin: 'Flexores et extensores antebrachii', text: t('Muskujt mes bërrylit dhe dorës. Lëvizin kyçin e dorës dhe gishtat, dhe të japin forcë për ta mbajtur fort shufrën ose peshën e dorës.') },
  neck: { latin: 'Sternocleidomastoideus, splenius', text: t('Muskujt që e mbajnë kokën dhe e lëvizin përpara, prapa dhe anash.') },
  tibialis: { latin: 'Tibialis anterior', text: t('Muskuli përpara kërcirit. E ngre majën e këmbës lart, që të mos pengohesh kur ecën ose vrapon.') },
};
