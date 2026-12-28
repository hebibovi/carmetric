import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
import * as ex from "./examples";
import { fromPlain, numbersFor } from "./format";

const { amt, num } = numbersFor("az");
const azn = (n: number) => `${amt(n)} ₼`;
const line = (id: string) => ex.maintenance.lines.find((l) => l.id === id)?.annual ?? 0;
const { dutyUsdPerCc: duty, excise, utilisationFee } = CUSTOMS_AZ;

export const azContent = fromPlain({
  fuel: {
    metaTitle: "Yanacaq xərci kalkulyatoru – sərfiyyat və qiymət",
    metaDescription:
      "Yola nə qədər yanacaq gedəcəyini və neçəyə başa gələcəyini hesablayın. Km və ya mil, L/100 km, istənilən valyuta. Pulsuz, qeydiyyatsız.",
    h1: "Yanacaq xərci kalkulyatoru",
    formula: `
Bütün rəqəmlər əvvəlcə eyni vahidlərə çevrilir: kilometr, litr və 100 km üçün litr. Ona görə fərqli vahidlər nəticəni təhrif etmir.

1. **İşlənən yanacaq** = məsafə (km) × sərfiyyat (L/100 km) ÷ 100
2. **Yanacaq xərci** = işlənən yanacaq (L) × 1 litrin qiyməti.
3. **100 km üçün xərc** = sərfiyyat (L/100 km) × 1 litrin qiyməti. 100 mil üçün xərc bunun 1,609344 mislidir.

Hesablama tam dəqiqliklə aparılır, yuvarlaqlaşdırma yalnız ekranda edilir. Buna görə 100 km üçün xərc ilə ümumi məbləğ həmişə uyğun gəlir.`,
    assumptions: `
- Çevirmə: km/L = 100 ÷ L/100 km.
- Sərfiyyat bütün yol boyu sabit sayılır. Əslində o, sürətə, yükə, havaya, relyefə və tıxaca görə dəyişir.
- Yanacağın qiyməti sizin yazdığınız rəqəmdir. CarMetric-də canlı qiymət yoxdur.`,
    scenario:
      "100 km-ə 6,5 L yandıran avtomobillə 250 km yol, yanacağın litri 1,80 (hansı valyutadan istifadə edirsinizsə).",
    steps: [
      ["İşlənən yanacaq: 250 × 6,5 ÷ 100", `${num(ex.fuel.fuelLitres)} L`],
      ["Yanacaq xərci: 16,25 L × 1,80", amt(ex.fuel.fuelCost)],
      ["100 km üçün xərc: 6,5 × 1,80", amt(ex.fuel.costPer100Km)],
    ],
    conclusion: `Yolun yanacaq xərci ${amt(ex.fuel.fuelCost)}, yəni bir kilometrə təxminən ${num(ex.fuel.costPerDistanceUnit, 3)}.`,
    faqs: [
      [
        "Avtomobilimin real sərfiyyatını necə öyrənim?",
        "Ən etibarlı rəqəm özünüzünküdür: bakı doldurun, gündəlik yürüş sayğacını sıfırlayın, adi qaydada sürün və yenidən doldurun. Əlavə olunan litr ÷ gedilən km × 100 = L/100 km. Rəsmi sınaq rəqəmləri adətən gündəlik sürüşdən aşağı olur, onları başlanğıc kimi götürün.",
      ],
      [
        "Rəqəmin böyük, yoxsa kiçik olması yaxşıdır?",
        "Vahiddən asılıdır. L/100 km-də kiçik rəqəm yaxşıdır, km/L-də isə böyük rəqəm. Kalkulyator vahidləri özü çevirir, cihaz panelinizdəki vahidi seçin.",
      ],
      [
        "Vahidi dəyişəndə yazdığım rəqəmlər niyə dəyişir?",
        "Nəticə eyni qalsın deyə. Məsələn, km-dən milə keçəndə 100 km 62,1371 mil olur. Hər çevirmədən sonra bunu bildirən qeyd çıxır.",
      ],
      [
        "CarMetric bugünkü yanacaq qiymətini bilir?",
        "Xeyr. Qiymətlər ölkəyə, yanacaqdoldurma məntəqəsinə və günə görə dəyişir. Dəqiq hesablama üçün qəbzdəki və ya kolonkadakı qiyməti yazın. Manat seçiləndə ana səhifədə hazır qiymət təklifləri var, onlar sabit rəqəmlərdir.",
      ],
    ],
  },
  loan: {
    metaTitle: "Avtokredit kalkulyatoru – aylıq ödəniş və faiz",
    metaDescription:
      "Qiymət, ilkin ödəniş, faiz və müddətə görə avtokreditin aylıq ödənişini, cəmi faizini və ödəniş cədvəlini hesablayın.",
    h1: "Avtokredit kalkulyatoru",
    formula: `
1. **Kredit məbləği (P)** = avtomobilin qiyməti − ilkin ödəniş.
2. **Aylıq dərəcə (r)** = illik faiz ÷ 100 ÷ 12.
3. **Aylıq ödəniş** = P × r × (1 + r)^n^ ÷ ((1 + r)^n^ − 1), burada n ayların sayıdır. Faiz 0% olduqda ödəniş sadəcə P ÷ n-dir.
4. **Cəmi faiz** = ödəniş × n − P.`,
    assumptions: `
- Sabit illik faiz və hər ayın sonunda edilən bərabər ödənişlər.
- Köhnə avtomobilinizi hesaba verirsinizsə, onun dəyərini ilkin ödənişə əlavə edin.
- Bankın komissiyası, vergi, qeydiyyat, sığorta və bankın xüsusi şərtləri daxil deyil. Ödəniş tarixi və yuvarlaqlaşdırmaya görə bankın rəqəmi bir az fərqli ola bilər.
- Bu, nümunəvi hesablamadır, kredit təklifi və ya məsləhət deyil.`,
    scenario: "Qiyməti 30 000 olan avtomobil: ilkin ödəniş 5 000, illik 6%, 60 ay.",
    steps: [
      ["Kredit məbləği: 30 000 − 5 000", amt(ex.loan.amountFinanced)],
      ["Aylıq dərəcə: 6 ÷ 100 ÷ 12", num(ex.loan.monthlyRate, 3)],
      ["Aylıq ödəniş", amt(ex.loan.monthlyPayment)],
      ["60 ay üçün cəmi faiz", amt(ex.loan.totalInterest)],
    ],
    conclusion: `Ayda ${amt(ex.loan.monthlyPayment)} ödəyirsiniz, avtomobil isə faizlə birlikdə ${amt(ex.loan.totalCostOfVehicle)} başa gəlir.`,
    faqs: [
      [
        "İllik faiz dərəcəsi nədir?",
        "Bu, borcun bir illik qiymətidir. Bəzi banklar komissiyaları da daxil olan “faktiki illik faiz dərəcəsi” göstərir. CarMetric yazdığınız rəqəmi sabit illik faiz kimi götürür və hər ay üçün 12-yə bölür.",
      ],
      [
        "Uzun müddət daha ucuzdur?",
        "Aylıq ödəniş azalır, amma faizi daha uzun ödədiyiniz üçün ümumi məbləğ artır. Uzun müddətdə borcun bir müddət avtomobilin dəyərindən çox olması ehtimalı da yüksəkdir.",
      ],
      [
        "İlkin ödəniş niyə qiymətdən çox ola bilməz?",
        "Kredit məbləği mənfi ola bilməz. İlkin ödəniş bütün qiyməti örtürsə, götürüləcək kredit də yoxdur.",
      ],
    ],
  },
  maintenance: {
    metaTitle: "Texniki xidmət xərci kalkulyatoru – servis büdcəsi",
    metaDescription:
      "Öz servis qiymətləriniz və intervallarınızla real texniki xidmət büdcəsi qurun: yağ, şin, əyləc, akkumulyator və təmir, aylıq və illik.",
    h1: "Texniki xidmət xərci kalkulyatoru",
    formula: `
Hər iş illik xərcə çevrilir:

- **Vaxta görə** (akkumulyator, texniki baxış): illik xərc = bir dəfənin qiyməti × 12 ÷ servislər arasındakı ay sayı.
- **Məsafəyə görə** (yağ, şin, əyləc): illik xərc = bir dəfənin qiyməti × illik məsafə ÷ servislər arasındakı məsafə.
- **Təmir və digər** xərclər illik məbləğdir, yazıldığı kimi götürülür.

İllik büdcə bütün işlərin cəmidir, aylıq büdcə isə onun 12-yə bölünməsidir.`,
    assumptions: `
- Qiymətlər və intervallar sizin öz planınızdır. CarMetric istehsalçının servis cədvəlini vermir və avtomobilə diaqnoz qoymur.
- İllik məsafəni boş qoysanız, yağ, şin və əyləc təxmin edilmir, “daxil edilməyib” kimi göstərilir.
- Faktiki intervallar istehsalçının tövsiyəsindən, sürüş şəraitindən, avtomobilin yaşından və istifadəsindən asılıdır.`,
    scenario:
      "Hər 10 000 km-dən bir 80-ə yağ dəyişimi, hər 40 000 km-dən bir 800-ə şin dəsti (ildə 15 000 km sürülür) və ildə 500 təmir xərci.",
    steps: [
      ["Yağ: 80 × 15 000 ÷ 10 000", amt(line("oil"))],
      ["Şin: 800 × 15 000 ÷ 40 000", amt(line("tyres"))],
      ["Təmir və digər", amt(line("repairs"))],
      ["İllik büdcə", amt(ex.maintenance.annualBudget)],
      ["Aylıq büdcə (÷ 12)", amt(ex.maintenance.monthlyBudget)],
    ],
    conclusion: `Ayda ${amt(ex.maintenance.monthlyBudget)} kənara qoymaq orta hesabla hər üç xərci örtür.`,
    faqs: [
      [
        "Düzgün servis intervalını haradan tapım?",
        "İstifadə təlimatından, servis kitabçasından və ya dilerdən. Yağ üçün çox vaxt “hansı tez çatarsa” qaydası var, məsələn, 10 000 km və ya 12 ay.",
      ],
      [
        "Gözlənilməz təmirə nə qədər ayırım?",
        "Avtomobilin yaşından, yürüşündən və etibarlılığından çox asılıdır. Zəmanəti bitmiş köhnə avtomobilə adətən daha çox ehtiyat lazımdır. Varsa, öz təmir tarixçənizə əsaslanın.",
      ],
    ],
  },
  ev: {
    metaTitle: "Elektromobil doldurma xərci kalkulyatoru",
    metaDescription:
      "Elektromobili doldurmağın neçəyə başa gəldiyini hesablayın: itkilər, 100 km-in qiyməti, benzin və ya dizel avtomobili ilə müqayisə. Pulsuz.",
    h1: "Elektromobil doldurma xərci kalkulyatoru",
    formula: `
1. **Batareya enerjisi** = məsafə (km) × sərfiyyat (kVt·saat/100 km) ÷ 100. Digər vahidlər (km/kVt·saat, mil/kVt·saat, kVt·saat/100 mil) əvvəlcə çevrilir.
2. **Şəbəkə enerjisi** = batareya enerjisi ÷ (1 − 10% doldurma itkisi). Sayğacın və ya stansiyanın sizdən pul aldığı enerji budur.
3. **Doldurma xərci** = şəbəkə enerjisi × 1 kVt·saat qiyməti.
4. **100 km üçün xərc** = doldurma xərci ÷ məsafə × 100.`,
    assumptions: `
- Sərfiyyat avtomobilə, sürətə, temperatura, qızdırıcı və kondisionerə görə dəyişir. Avtomobilinizin oxşar sürüşdə göstərdiyi rəqəmi yazın.
- Doldurma itkisi 10% götürülür, adətən 5–20% olur. Avtomobili siyahıdan seçəndə itki əlavə olunmur, çünki sınaq göstəricisinə artıq daxildir.
- Həm evdə, həm stansiyada doldurursunuzsa, 1 kVt·saatın orta qiymətini yazın.
- Stansiyaların qoşulma və abunə haqları daxil deyil, istəsəniz, onları 1 kVt·saat qiymətinə qatın.
- Benzinlə müqayisə yazdığınız sərfiyyat və yanacaq qiyməti ilə aparılır və yalnız enerji xərcini əhatə edir.`,
    scenario:
      "100 km-ə 18 kVt·saat işlədən elektromobillə 1 000 km, doldurma itkisi 10%, 1 kVt·saat 0,30. Müqayisə üçün 100 km-ə 7 L yandıran benzinli avtomobil, yanacağın litri 1,80.",
    steps: [
      ["Batareya enerjisi: 1 000 × 18 ÷ 100", `${num(ex.ev.energyAtBattery, 1)} kVt·saat`],
      ["Şəbəkə enerjisi: 180 ÷ 0,9", `${num(ex.ev.energyFromGrid, 1)} kVt·saat`],
      ["Doldurma xərci: 200 kVt·saat × 0,30", amt(ex.ev.chargingCost)],
      ["Eyni məsafə benzinlə: 70 L × 1,80", amt(ex.ev.comparison?.fuelCost ?? 0)],
    ],
    conclusion: `Bu ssenaridə doldurma ${amt(ex.ev.chargingCost)}, yəni 100 km üçün ${amt(ex.ev.costPer100Km)} başa gəlir. Bu, eyni məsafəni benzinlə getməkdən ${amt(ex.ev.comparison?.savings ?? 0)} ucuzdur.`,
    faqs: [
      [
        "Doldurma itkisi nədir?",
        "Elektrikin bir hissəsi doldurma cihazında, kabeldə və batareyada istiliyə çevrilir. Ona görə şəbəkədən alınan enerji batareyaya çatandan çoxdur. Soyuqda yavaş AC doldurmada itki adətən daha yüksək olur. Siz şəbəkə enerjisinə pul ödəyirsiniz, CarMetric hər iki rəqəmi göstərir.",
      ],
      [
        "mil/kVt·saat-ı kVt·saat/100 km-ə necə çevirim?",
        "kVt·saat/100 km = 100 ÷ (mil/kVt·saat × 1,609344). Məsələn, 4 mil/kVt·saat təxminən 15,5 kVt·saat/100 km-dir. Özünüz hesablamağa ehtiyac yoxdur, sərfiyyat xanasında vahidi seçin.",
      ],
      [
        "CarMetric mənim elektrik tarifimi bilir?",
        "Xeyr. Tarif təchizatçıya, istehlak həcminə və stansiyaya görə dəyişir. Hesabınızdakı və ya doldurma tətbiqindəki 1 kVt·saat qiymətini yazın.",
      ],
    ],
  },
  customs: {
    metaTitle: "Avtomobil gömrük kalkulyatoru – rüsum, aksiz, ƏDV",
    metaDescription:
      "Azərbaycana gətirilən avtomobilin gömrük xərcini hesablayın: idxal rüsumu, aksiz, ƏDV, yığımlar və utilizasiya haqqı, mühərrik həcminə, yaşa və yanacağa görə.",
    h1: "Avtomobil gömrük kalkulyatoru",
    formula: `
1. **Gömrük dəyəri** = avtomobilin qiyməti + sərhədə qədər daşınma və sığorta, manatla.
2. **İdxal rüsumu** = mühərrik həcmi × 1 sm³ üçün dollar dərəcəsi × məzənnə (1 $ = ${num(CUSTOMS_AZ.usdRate)} ₼). 1 ilə qədər: ${duty.smallEngineMaxCc} sm³-ə qədər ${num(duty.new.small)} $, ondan yuxarı ${num(duty.new.large)} $. Daha köhnə: ${num(duty.used.small)} $ və ${num(duty.used.large)} $. Elektromobil 3 ilə qədər rüsum ödəmir, sonra gömrük dəyərinin 15%-ni ödəyir.
3. **Aksiz** = 2000 sm³-ə qədər hər sm³ üçün ${amt(excise[0].perCc)} ₼. 2000-dən 3000 sm³-ə qədər ${excise[1].base} ₼ və 2000-dən yuxarı hər sm³ üçün ${excise[1].perCc} ₼, 3000-dən sonra kəskin artır. 7 ildən köhnə avtomobildə benzin üçün 1,5-ə, dizel üçün 2-yə vurulur. Elektromobil aksiz ödəmir.
4. **ƏDV** = (gömrük dəyəri + rüsum + aksiz + gömrük yığımı + şəhadətnamə) × 18%.
5. **Yığımlar** = gömrük dəyərinə görə gömrük yığımı (15–1000 ₼), nəqliyyat vasitəsinin şəhadətnaməsi 30 ₼, elektron xidmət 30 ₼ + ƏDV, utilizasiya haqqı isə 4 yaşdan ${utilisationFee.from4To7} ₼, 7 yaşdan ${utilisationFee.over7} ₼.`,
    assumptions: `
- Dərəcələr ${CUSTOMS_AZ.asOf}-cı ildə gətirilən minik avtomobilləri üçündür. Rüsum, aksiz, ƏDV və gömrük yığımları Dövlət Gömrük Komitəsinin dərc etdiyi sənədlərə, utilizasiya haqqı isə mətbuat xülasələrinə əsaslanır. Yekun məbləği Komitə müəyyən edir.
- Elektrik və hibrid avtomobillər ƏDV ödəyir: 2026-cı ildə Vergi Məcəlləsi onları azad etmir. Hibridin rüsumu və aksizi həmin mühərrikli adi avtomobillə eynidir. Dizel hibrid üçün “Dizel” seçin.
- Mühərrik həcmini qeydiyyat sənədindəki dəqiq rəqəmlə yazın. 1498 və 1598 sm³ fərqli rüsum dərəcəsinə düşür.
- Seçdiyiniz valyutadan asılı olmayaraq nəticə həmişə manatladır.`,
    scenario:
      "12 000 dollara alınmış, beş yaşlı, 2000 sm³ benzin mühərrikli avtomobil. Daşınma 1 500 dollar, məzənnə 1,70.",
    steps: [
      ["Gömrük dəyəri: 13 500 × 1,70", azn(ex.customs.customsValue)],
      ["İdxal rüsumu: 2000 × 1,20 $ × 1,70", azn(ex.customs.duty)],
      ["Aksiz: 2000 × 0,30", azn(ex.customs.excise)],
      ["ƏDV: dəyər, rüsum, aksiz və yığımların 18%-i", azn(ex.customs.vat)],
      [
        "Gömrük yığımı, şəhadətnamə və elektron xidmət",
        azn(ex.customs.clearanceFee + ex.customs.certificateFee + ex.customs.electronicServiceFee),
      ],
      ["Utilizasiya haqqı", azn(ex.customs.utilisationFee)],
    ],
    conclusion: `Gömrük xərci cəmi ${azn(ex.customs.totalCharges)}, avtomobil isə bütövlükdə ${azn(ex.customs.landedCost)} başa gəlir.`,
    faqs: [
      [
        "Elektromobil 2026-cı ildə ƏDV ödəyir?",
        "Bəli. Elektrik və hibrid minik avtomobilləri üçün güzəşt 2026-cı ilin Vergi Məcəlləsində yoxdur, ona görə 18% tutulur. Elektromobillər yenə də aksiz ödəmir, istehsaldan sonra ilk üç il idxal rüsumu da yoxdur.",
      ],
      [
        "7 ildən köhnə avtomobil niyə bu qədər baha başa gəlir?",
        "2026-cı il yanvarın 1-dən onun aksizi benzin üçün 1,5-ə, dizel üçün 2-yə vurulur, utilizasiya haqqı da yüksəkdir. ƏDV isə artmış məbləğdən hesablanır.",
      ],
      [
        "İdxal rüsumu nə vaxt tutulmur?",
        "Avtomobil Azərbaycanla azad ticarət sazişi olan ölkədə istehsal olunubsa, həmin ölkədən göndərilibsə və CT-1 mənşə sertifikatı varsa. Aksiz, ƏDV və yığımlar yenə ödənilir.",
      ],
      [
        "Gömrüyün saytındakı kalkulyator niyə başqa rəqəm göstərir?",
        "2026-cı ilin dekabrında yoxlayanda orada 7 ildən köhnə avtomobillər üçün əvvəlki əmsallar (1,2 və 1,5), elektrik və hibrid avtomobillər üçün müddəti bitmiş ƏDV güzəşti tətbiq olunurdu, utilizasiya haqqı isə göstərilmirdi. 7 ilə qədər benzin və dizel avtomobillərində həmin haqdan başqa hər şey uyğun gəlməlidir.",
      ],
      [
        "Gömrük mənim qiymətimdən fərqli qiymət götürə bilər?",
        "Bəli. Bəyan edilən qiymət çox aşağı görünsə, gömrük avtomobili özü qiymətləndirə bilər. Bu, ƏDV-ni, köhnə elektromobillərdə isə rüsumu da artırır.",
      ],
    ],
  },
  import: {
    metaTitle: "Maşını xaricdən gətirmək neçəyə başa gəlir",
    metaDescription:
      "Xaricdən gətirilən maşının tam xərcini hesablayın: qiymət, daşınma, gömrük, digər xərclər və kreditin faizi. Aylıq ödəniş də görünür.",
    h1: "Maşını xaricdən gətirmək neçəyə başa gəlir",
    formula: `
1. **Kreditsiz** = avtomobilin qiyməti + daşınma və sığorta + gömrük xərci + digər xərclər.
2. **Gömrük xərci** [gömrük kalkulyatorunda](/customs-calculator) olduğu kimi hesablanır.
3. **İlkin ödəniş** = həmin məbləğ × seçdiyiniz faiz. Qalanı kreditdir.
4. **Kreditin faizi** = aylıq ödəniş × ay sayı − kredit, [avtokredit kalkulyatorunda](/auto-loan-calculator) olduğu kimi.
5. **Cəmi** = kreditsiz xərc + kreditin faizi.`,
    assumptions: `
- Bütün məbləğlər manatladır. Dollarla qiymət rəsmi məzənnə ilə çevrilir.
- Kreditin ilkin ödənişdən başqa bütün xərcləri örtdüyü qəbul edilir. Bank onların yalnız bir hissəsini verə bilər.
- Bankın komissiyası və kreditin icbari sığortası daxil deyil. Onları “Digər xərclər” xanasına yazın.
- Gömrük avtomobil qeydiyyata alınmazdan əvvəl ödənilir, ona görə bankdan pulu nə vaxt verdiyini soruşun.`,
    scenario:
      "12 000 dollara alınmış, beş yaşlı, 2000 sm³ benzin mühərrikli avtomobil. Daşınma 1 500 dollar, digər xərclər 500 ₼. İlkin ödəniş 20%, 40 ay, illik 12%.",
    steps: [
      ["Avtomobil və daşınma", azn(ex.carImport.customs.customsValue)],
      ["Gömrük xərci", azn(ex.carImport.customs.totalCharges)],
      ["Kreditsiz", azn(ex.carImport.cashCost)],
      ["Kreditin faizi", azn(ex.carImport.loan?.totalInterest ?? 0)],
      ["Aylıq ödəniş", azn(ex.carImport.loan?.monthlyPayment ?? 0)],
    ],
    conclusion: `Avtomobil cəmi ${azn(ex.carImport.totalCost)} başa gəlir.`,
    faqs: [
      [
        "Cəmi məbləğ niyə qiymətlə gömrüyün cəmindən çoxdur?",
        "Çünki kreditin faizi də daxildir. “Kreditsiz” sətri pulu birdəfəyə ödəsəniz, neçəyə başa gələcəyini göstərir.",
      ],
      [
        "Gömrük kalkulyatorundan sonra maşını yenidən yazmalıyam?",
        "Xeyr. Maşın və qiyməti hər iki səhifədə eyni qalır, yalnız saytı yeniləyəndə silinir.",
      ],
    ],
  },
});
