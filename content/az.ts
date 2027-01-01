import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
import { AZN_FUEL_PRICES } from "@/lib/constants/fuel-prices";
import { INSURANCE_AZ } from "@/lib/constants/insurance-az";
import * as ex from "./examples";
import { fromPlain, numbersFor } from "./format";

const YEAR = AZN_FUEL_PRICES.asOf;
const { amt, num } = numbersFor("az");
const azn = (n: number) => `${amt(n)} ₼`;
const part = (id: string) => ex.yearly.parts.find((p) => p.id === id)?.yearly ?? 0;
const line = (id: string) => ex.maintenance.lines.find((l) => l.id === id)?.annual ?? 0;
const { dutyUsdPerCc: duty, excise, utilisationFee } = CUSTOMS_AZ;

export const azContent = fromPlain({
  fuel: {
    metaTitle: `Yanacaq xərci kalkulyatoru ${YEAR} – maşın nə qədər yandırır`,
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
- Yanacağın qiyməti sizin yazdığınız rəqəmdir. Roadsum-də canlı qiymət yoxdur.`,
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
        "Roadsum bugünkü yanacaq qiymətini bilir?",
        "Xeyr. Qiymətlər ölkəyə, yanacaqdoldurma məntəqəsinə və günə görə dəyişir. Dəqiq hesablama üçün qəbzdəki və ya kolonkadakı qiyməti yazın. Manat seçiləndə ana səhifədə hazır qiymət təklifləri var, onlar sabit rəqəmlərdir.",
      ],
    ],
  },
  loan: {
    metaTitle: "Avtokredit kalkulyatoru – maşın krediti, aylıq ödəniş və faiz",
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
        "Bu, borcun bir illik qiymətidir. Bəzi banklar komissiyaları da daxil olan “faktiki illik faiz dərəcəsi” göstərir. Roadsum yazdığınız rəqəmi sabit illik faiz kimi götürür və hər ay üçün 12-yə bölür.",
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
    metaTitle: "Maşının texniki xidmət xərci – servis kalkulyatoru",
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
- Qiymətlər və intervallar sizin öz planınızdır. Roadsum istehsalçının servis cədvəlini vermir və avtomobilə diaqnoz qoymur.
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
    metaTitle: `Elektromobil doldurma xərci ${YEAR} – evdə və stansiyada`,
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
- Həm evdə, həm stansiyada doldurursunuzsa, orta qiymət evdə doldurulan hissəyə görə hesablanır.
- Qiymət fərqinin çıxma müddəti = fərq ÷ ayda enerjiyə qənaət. Servis, sığorta və satış qiyməti daxil deyil.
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
        "Elektrikin bir hissəsi doldurma cihazında, kabeldə və batareyada istiliyə çevrilir. Ona görə şəbəkədən alınan enerji batareyaya çatandan çoxdur. Soyuqda yavaş AC doldurmada itki adətən daha yüksək olur. Siz şəbəkə enerjisinə pul ödəyirsiniz, Roadsum hər iki rəqəmi göstərir.",
      ],
      [
        "mil/kVt·saat-ı kVt·saat/100 km-ə necə çevirim?",
        "kVt·saat/100 km = 100 ÷ (mil/kVt·saat × 1,609344). Məsələn, 4 mil/kVt·saat təxminən 15,5 kVt·saat/100 km-dir. Özünüz hesablamağa ehtiyac yoxdur, sərfiyyat xanasında vahidi seçin.",
      ],
      [
        "Roadsum mənim elektrik tarifimi bilir?",
        "Xeyr. Tarif təchizatçıya, istehlak həcminə və stansiyaya görə dəyişir. Hesabınızdakı və ya doldurma tətbiqindəki 1 kVt·saat qiymətini yazın.",
      ],
    ],
  },
  customs: {
    metaTitle: `Maşın gömrük kalkulyatoru ${CUSTOMS_AZ.asOf} – rüsum, aksiz, ƏDV`,
    metaDescription:
      "Azərbaycana gətirilən avtomobilin gömrük xərcini hesablayın: idxal rüsumu, aksiz, ƏDV, yığımlar və utilizasiya haqqı, mühərrik həcminə, yaşa və yanacağa görə.",
    h1: "Avtomobilin gömrük xərcləri",
    formula: `
1. **Gömrük dəyəri** = avtomobilin qiyməti + sərhədə qədər daşınma və sığorta, manatla.
2. **İdxal rüsumu** = mühərrik həcmi × 1 sm³ üçün dollar dərəcəsi × məzənnə (1 $ = ${num(CUSTOMS_AZ.usdRate)} ₼). 1 ilə qədər: ${duty.smallEngineMaxCc} sm³-ə qədər ${num(duty.new.small)} $, ondan yuxarı ${num(duty.new.large)} $. Daha köhnə: ${num(duty.used.small)} $ və ${num(duty.used.large)} $. Elektromobil 3 ilə qədər rüsum ödəmir, sonra gömrük dəyərinin 15%-ni ödəyir.
3. **Aksiz** = 2000 sm³-ə qədər hər sm³ üçün ${amt(excise[0].perCc)} ₼. 2000-dən 3000 sm³-ə qədər ${excise[1].base} ₼ və 2000-dən yuxarı hər sm³ üçün ${excise[1].perCc} ₼, 3000-dən sonra kəskin artır. 7 ildən köhnə avtomobildə benzin üçün 1,5-ə, dizel üçün 2-yə vurulur. Elektromobil aksiz ödəmir.
4. **ƏDV** = (gömrük dəyəri + rüsum + aksiz + gömrük yığımı + şəhadətnamə) × 18%.
5. **Yığımlar** = gömrük dəyərinə görə gömrük yığımı (15–1000 ₼), nəqliyyat vasitəsinin şəhadətnaməsi 30 ₼, elektron xidmət 30 ₼ + ƏDV, utilizasiya haqqı isə 4 yaşdan ${utilisationFee.from4To7} ₼, 7 yaşdan ${utilisationFee.over7} ₼.
6. **Tam xərc** = gömrük dəyəri + gömrük xərci + digər xərclər + kreditin faizi. Kredit ilkin ödənişdən başqa hər şeyi örtür.`,
    assumptions: `
- Dərəcələr ${CUSTOMS_AZ.asOf}-ci ildə gətirilən minik avtomobilləri üçündür. Hamısı 2027-ci ilin yanvarında rəsmi qanun mətnləri ilə tutuşdurulub. Yekun məbləği Dövlət Gömrük Komitəsi müəyyən edir.
- Elektrik və hibrid avtomobillər ƏDV ödəyir: 2027-ci ildə Vergi Məcəlləsi onları azad etmir. Hibridin rüsumu və aksizi həmin mühərrikli adi avtomobillə eynidir. Dizel hibrid üçün “Dizel” seçin.
- Mühərrik həcmini qeydiyyat sənədindəki dəqiq rəqəmlə yazın. 1498 və 1598 sm³ fərqli rüsum dərəcəsinə düşür.
- Bankın komissiyası və kreditin icbari sığortası daxil deyil. Onları “Digər xərclər” xanasına yazın. Gömrük qeydiyyatdan əvvəl ödənilir, ona görə bankdan pulu nə vaxt verdiyini soruşun.
- Seçdiyiniz valyutadan asılı olmayaraq nəticə həmişə manatladır.`,
    scenario:
      "12 000 dollara alınmış, beş yaşlı, 2000 sm³ benzin mühərrikli avtomobil. Daşınma 1 500 dollar, məzənnə 1,70. Digər xərclər 500 ₼, ilkin ödəniş 20%, qalanı 40 aylıq kredit, illik 12%.",
    steps: [
      ["Gömrük dəyəri: 13 500 × 1,70", azn(ex.customs.customs.customsValue)],
      ["İdxal rüsumu: 2000 × 1,20 $ × 1,70", azn(ex.customs.customs.duty)],
      ["Aksiz: 2000 × 0,30", azn(ex.customs.customs.excise)],
      ["ƏDV: dəyər, rüsum, aksiz və yığımların 18%-i", azn(ex.customs.customs.vat)],
      [
        "Gömrük yığımı, şəhadətnamə və elektron xidmət",
        azn(
          ex.customs.customs.clearanceFee +
            ex.customs.customs.certificateFee +
            ex.customs.customs.electronicServiceFee,
        ),
      ],
      ["Utilizasiya haqqı", azn(ex.customs.customs.utilisationFee)],
      ["Kreditin faizi", azn(ex.customs.loan?.totalInterest ?? 0)],
    ],
    conclusion: `Gömrük xərci cəmi ${azn(ex.customs.customs.totalCharges)}, avtomobil isə kreditin faizi ilə birlikdə ${azn(ex.customs.totalCost)} başa gəlir.`,
    faqs: [
      [
        "Elektromobil 2027-ci ildə ƏDV ödəyir?",
        "Bəli. Elektrik və hibrid minik avtomobilləri üçün güzəşt 2027-ci ildə qüvvədə olan Vergi Məcəlləsində yoxdur, ona görə 18% tutulur. Elektromobillər yenə də aksiz ödəmir, istehsaldan sonra ilk üç il idxal rüsumu da yoxdur.",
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
  yearly: {
    metaTitle: `Maşının illik xərci ${YEAR} – yanacaq, sığorta, servis, kredit`,
    metaDescription:
      "Maşın ildə neçəyə başa gəlir? Yanacaq, servis, icbari sığorta və kredit bir yerdə: illik, aylıq və 1 km üçün xərc.",
    h1: "Maşının illik xərci",
    formula: `
- **Yanacaq** = illik məsafə × sərfiyyat ÷ 100 × qiymət.
- **Kredit** = aylıq ödəniş × 12.
- **İllik xərc** = yanacaq + servis və təmir + sığorta + kredit. 12-yə böləndə aylıq xərc alınır.`,
    assumptions: `
- Sığorta düymələri Azərbaycandakı icbari sığortanı verir: ${INSURANCE_AZ.base} ₼ × mühərrikin həcmi (1–5) × Bakı üçün ${num(INSURANCE_AZ.baku)}, [Mərkəzi Bankın qaydası](https://e-qanun.az/framework/50079) ilə. Bakıdan kənarda bir az azdır. Az təcrübə, köhnə maşın və qəzalar onu artırır, qəzasız illər azaldır.
- Cərimə, dayanacaq, yuma və maşının ucuzlaşması daxil deyil.`,
    scenario:
      "İldə 15 000 km, 100 km-ə 8 L, benzinin litri 1,35, servis 900, Bakıda sığortalanmış 2.0 L mühərrik, kreditsiz.",
    steps: [
      ["Yanacaq: 15 000 × 8 ÷ 100 × 1,35", amt(part("fuel"))],
      ["Servis və təmir", amt(part("service"))],
      ["Sığorta: 50 × 1,5 × 1,1", amt(part("insurance"))],
      ["İllik xərc", amt(ex.yearly.yearly)],
    ],
    conclusion: `Bu, ayda ${amt(ex.yearly.monthly)}, bir kilometrə ${num(ex.yearly.perDistanceUnit)} deməkdir.`,
    faqs: [
      [
        "Azərbaycanda illik yol vergisi var?",
        "Azərbaycanda qeydiyyatda olan maşın üçün ayrıca hesab gəlmir. Vergi Məcəlləsinə görə (210 və 211-ci maddələr) yol vergisi benzin və dizeldən tutulur, yəni artıq yanacağın qiymətindədir.",
      ],
      [
        "Kredit maşının xərcinə aiddir?",
        "Bu pul hər ay cibinizdən çıxır, ona görə burada göstərilir. Yalnız sürmək neçəyə başa gəldiyini görmək üçün boş saxlayın.",
      ],
    ],
  },
});
