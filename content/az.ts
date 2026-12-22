import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
import * as ex from "./examples";
import { fromPlain, numbersFor } from "./format";

const { amt, num } = numbersFor("az");
const azn = (n: number) => `${amt(n)} AZN`;
const line = (id: string) => ex.maintenance.lines.find((l) => l.id === id)?.annual ?? 0;
const { dutyUsdPerCc: duty, excise, utilisationFee } = CUSTOMS_AZ;

export const azContent = fromPlain({
  fuel: {
    metaTitle: "Yanacaq xərci kalkulyatoru – sərfiyyat və qiymət",
    metaDescription:
      "Yola nə qədər yanacaq gedəcəyini və neçəyə başa gələcəyini hesablayın. Km və ya mil, L/100 km, istənilən valyuta. Pulsuz, qeydiyyatsız.",
    h1: "Yanacaq xərci kalkulyatoru",
    intro:
      "Məsafəni, avtomobilin sərfiyyatını və yanacağın qiymətini yazın. Sərfiyyatı bilmirsinizsə, avtomobilinizi markaya və modelə görə tapın. Nə qədər yanacaq gedəcəyini, neçəyə başa gələcəyini və 100 km üçün xərci görəcəksiniz. Heç nə göndərilmir, hesablama brauzerinizdə aparılır.",
    formula: `
Bütün rəqəmlər əvvəlcə eyni vahidlərə çevrilir: kilometr, litr və 100 km üçün litr. Ona görə fərqli vahidlər nəticəni təhrif etmir.

1. **İşlənən yanacaq** = məsafə (km) × sərfiyyat (L/100 km) ÷ 100
2. **Yanacaq xərci** = işlənən yanacaq (L) × 1 litrin qiyməti. ABŞ qalonunun qiyməti 3,785411784-ə bölünür.
3. **100 km üçün xərc** = sərfiyyat (L/100 km) × 1 litrin qiyməti. 100 mil üçün xərc bunun 1,609344 mislidir.

Hesablama tam dəqiqliklə aparılır, yuvarlaqlaşdırma yalnız ekranda edilir. Buna görə 100 km üçün xərc ilə ümumi məbləğ həmişə uyğun gəlir.`,
    assumptions: `
- MPG — ABŞ MPG-sidir (1 ABŞ qalonu = 3,785411784 L). Britaniya MPG-si hələ dəstəklənmir.
- Çevirmə: MPG (ABŞ) = 235,214583 ÷ L/100 km; km/L = 100 ÷ L/100 km.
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
        "Vahiddən asılıdır. L/100 km-də kiçik rəqəm yaxşıdır, km/L və MPG-də isə böyük rəqəm. Kalkulyator vahidləri özü çevirir, cihaz panelinizdəki vahidi seçin.",
      ],
      [
        "Britaniya MPG-sini yaza bilərəm?",
        "Birbaşa yox. Britaniya qalonu ABŞ qalonundan böyükdür, əvvəlcə çevirin: ABŞ MPG-si = Britaniya MPG-si × 0,8327. Və ya vahidi L/100 km seçib həmin rəqəmi yazın.",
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
  trip: {
    metaTitle: "Səfər xərci kalkulyatoru – yol səfərinin büdcəsi",
    metaDescription:
      "Səfər büdcənizi hesablayın: yanacaq, yol haqqı, dayanacaq və digər xərclər, adambaşı bölgü ilə. Km və ya mil, istənilən valyuta. Pulsuz.",
    h1: "Səfər xərci kalkulyatoru",
    intro:
      "Yola çıxırsınız? Məsafəni, avtomobilin sərfiyyatını və yanacağın qiymətini yazın, sonra yol haqqını, dayanacağı və digər xərcləri əlavə edin. Ümumi məbləği, adambaşı xərci və bir kilometrin qiymətini görəcəksiniz.",
    formula: `
1. **Səfərin məsafəsi** = yazdığınız məsafə; “Gediş-gəliş” seçilibsə, ikiqat.
2. **İşlənən yanacaq** = səfərin məsafəsi (km) × sərfiyyat (L/100 km) ÷ 100, **yanacaq xərci** = işlənən yanacaq × 1 litrin qiyməti.
3. **Əlavələr** = yol haqqı + dayanacaq + digər xərclər, yazdığınız kimi.
4. **Cəmi** = yanacaq xərci + əlavələr. **Bir nəfər üçün** = cəmi ÷ nəfər sayı. **1 km üçün** = cəmi ÷ səfərin məsafəsi.`,
    assumptions: `
- Yol haqqı, dayanacaq və digər xərclər bütün səfər üçün cəmi məbləğdir. Gediş-gəlişdə ikiqat sayılmır, tam məbləği özünüz yazın.
- Nəfər sayı ən azı 1 olan tam ədəd olmalıdır. Tək gedirsinizsə, boş qoyun.
- MPG — ABŞ MPG-sidir. Yanacağın qiymətini siz yazırsınız, canlı qiymət yoxdur.
- Şossedə və dağ yolunda sərfiyyat orta rəqəmdən xeyli fərqlənə bilər.`,
    scenario:
      "Üç dost 100 km-ə 7 L yandıran avtomobillə 320 km uzaqdakı dəniz kənarına gedib qayıdır. Yanacağın litri 1,75, yol haqqı cəmi 24, dayanacaq 30.",
    steps: [
      ["Səfərin məsafəsi: 320 × 2", `${num(ex.trip.tripDistance, 0)} km`],
      ["İşlənən yanacaq: 640 × 7 ÷ 100", `${num(ex.trip.fuelLitres)} L`],
      ["Yanacaq xərci: 44,8 L × 1,75", amt(ex.trip.fuelCost)],
      ["Əlavələr: 24 + 30", amt(ex.trip.additionalCosts)],
      ["Səfərin cəmi xərci", amt(ex.trip.totalTripCost)],
      ["Bir nəfər üçün (÷ 3)", amt(ex.trip.costPerPerson)],
    ],
    conclusion: `Hər kəs ${amt(ex.trip.costPerPerson)} ödəyir. Gedilən hər kilometr ${num(ex.trip.costPerDistanceUnit, 3)} başa gəlir.`,
    faqs: [
      [
        "Bir istiqaməti yazım, yoxsa gediş-gəlişi?",
        "İkisi də olar. Bir istiqaməti yazıb “Gediş-gəliş” xanasını işarələyin, məsafə ikiqat götürüləcək. Ya da bütün məsafəni yazıb xananı boş saxlayın. Nəticədə həqiqətən istifadə olunan məsafə göstərilir.",
      ],
      [
        "Yol haqqı gediş-gəlişdə niyə ikiqat olmur?",
        "Yol haqqı və dayanacaq çox vaxt istiqamətə və saata görə dəyişir, bəzi yollar isə yalnız bir tərəfə ödənişlidir. Təxmin etməmək üçün CarMetric yazdığınız məbləği olduğu kimi əlavə edir.",
      ],
      [
        "Xərc yol yoldaşları arasında necə bölünür?",
        "Bərabər: yanacaq və əlavələr daxil bütün məbləğ nəfər sayına bölünür. Kimsə nəyisə ayrıca ödəyibsə, onu öz aranızda hesablaşın.",
      ],
      [
        "Avtomobilin köhnəlməsi daxildir?",
        "Xeyr, yalnız yazdığınız xərclər. Şin və servis payını əlavə etmək üçün [texniki xidmət kalkulyatorunda](/car-maintenance-cost) bir kilometrin xərcini tapıb “Digər xərclər” xanasına yazın.",
      ],
    ],
  },
  ownership: {
    metaTitle: "Avtomobil sahibliyi xərci – aylıq və illik hesablama",
    metaDescription:
      "Avtomobilin ayda və ildə əslində neçəyə başa gəldiyini hesablayın: yanacaq, sığorta, vergi, servis, dayanacaq, kredit və ayrıca göstərilən dəyər itkisi.",
    h1: "Avtomobil sahibliyi xərci kalkulyatoru",
    intro:
      "Alış qiyməti yalnız başlanğıcdır. Sürüşünüzü, yanacağı və cari xərcləri yazın, hər ay hesabınızdan nə qədər pul çıxdığını və ayrıca, dəyər itkisi nəzərə alınanda sahibliyin iqtisadi xərcini görün.",
    formula: `
Bütün daimi xərclər əvvəlcə illik məbləğə çevrilir:

- İllik yanacaq = illik məsafə (km) × sərfiyyat (L/100 km) ÷ 100 × 1 litrin qiyməti.
- İllik dayanacaq və kredit ödənişi = aylıq məbləğ × 12.
- Sığorta, vergi, texniki xidmət və digər xərclər onsuz da illikdir.

Sonra CarMetric iki rəqəm göstərir və onları bilərəkdən heç vaxt toplamır:

1. **Pul çıxışı** = cari xərclər + kredit ödənişləri + sahiblik müddətinə bölünmüş birdəfəlik ödənişlər. Bu, büdcənizin hər ay hiss etdiyi rəqəmdir.
2. **İqtisadi xərc** = cari xərclər + bölünmüş birdəfəlik ödənişlər + **dəyər itkisi**. Aylıq dəyər itkisi = (alış qiyməti − gözlənilən satış dəyəri) ÷ (il × 12). Kredit ödənişləri daxil deyil, çünki onlar dəyər itkisində artıq nəzərə alınan alış qiymətini qaytarır.`,
    assumptions: `
- Həm kredit ödənişini, həm də tam alış qiymətini saymaq avtomobili iki dəfə saymaq olardı. Ona görə iki ayrı görünüş var.
- Kredit faizi real xərcdir, amma əsas borcla nisbəti müddət boyu dəyişir. Onu iqtisadi xərcə daxil etmək istəyirsinizsə, illik təxmini faizi “Digər xərclər” xanasına yazın. Cəmi faizi [avtokredit kalkulyatoru](/auto-loan-calculator) göstərir.
- Satış dəyəri alış qiymətindən yüksək ola bilər, amma bu, nikbin ssenari kimi işarələnir və mənfi dəyər itkisi verir.
- Bütün məbləğlər sizin öz təxmininizdir. Hazır qiymətlər və sığorta təklifləri yoxdur.`,
    scenario:
      "İldə 15 000 km, 100 km-ə 7 L, yanacağın litri 1,50; ildə sığorta 900, vergi 300, texniki xidmət 600; ayda dayanacaq 50 və kredit ödənişi 400; ildə digər xərclər 200. Avtomobil 30 000-ə alınıb, birdəfəlik ödənişlər 1 200, 5 ildən sonra 15 000-ə satılması gözlənilir.",
    steps: [
      ["İllik yanacaq: 1 050 L × 1,50", amt(ex.ownership.annualFuelCost)],
      ["İllik cari xərclər", amt(ex.ownership.annualRunningCost)],
      ["Aylıq dəyər itkisi: 15 000 ÷ 60", amt(ex.ownership.monthlyDepreciation ?? 0)],
      ["Ayda birdəfəlik ödənişlər: 1 200 ÷ 60", amt(ex.ownership.monthlyOneTimeFees ?? 0)],
      ["Aylıq pul çıxışı", amt(ex.ownership.cashFlow.monthly)],
      ["Aylıq iqtisadi xərc", amt(ex.ownership.economic.monthly)],
    ],
    conclusion: `Kredit davam etdikcə hesabdan ayda təxminən ${amt(ex.ownership.cashFlow.monthly)} çıxır. İqtisadi xərc isə ayda ${amt(ex.ownership.economic.monthly)}, yəni bir kilometrə ${num(ex.ownership.economic.costPerDistanceUnit, 3)} təşkil edir və avtomobilin kreditlə alınıb-alınmamasından asılı deyil.`,
    faqs: [
      [
        "Büdcə üçün hansı rəqəmə baxım?",
        "Aylıq büdcə üçün pul çıxışına baxın, bank hesabınız məhz onu görür. Avtomobilləri müqayisə etmək, saxlamaq və ya dəyişmək qərarı üçün isə iqtisadi xərcə baxın: o, kredit bitəndən sonra da davam edən dəyər itkisini göstərir.",
      ],
      [
        "Kredit ödənişi niyə iqtisadi xərcə daxil deyil?",
        "Kredit ödənişi əsasən alış qiymətinin hissə-hissə qaytarılmasıdır. Dəyər itkisi həmin qiymətin həqiqətən itirdiyiniz hissəsini artıq göstərir. Kreditin də əlavə olunması avtomobili iki dəfə saymaq olardı.",
      ],
      [
        "Satış dəyərini necə təxmin edim?",
        "Eyni modelin satmaq istədiyiniz yaşda və yürüşdə olan elanlarına baxın və ehtiyatlı rəqəm götürün. Bazar dəyişkəndir, ona görə bir pessimist, bir də nikbin rəqəm yoxlayın.",
      ],
      [
        "Avtomobili nağd almışam. Nə yazım?",
        "Kredit ödənişini boş qoyun, alış qiymətini, satış dəyərini və sahiblik müddətini yazın. Pul çıxışı cari xərcləri göstərəcək, iqtisadi xərcə dəyər itkisi əlavə olunacaq.",
      ],
      [
        "Bir kilometrin xərci nəyə lazımdır?",
        "Fərqli məsafə sürülən avtomobilləri müqayisə etmək və ya uzaq iş yolunun sərfəli olub-olmadığını anlamaq üçün. Bu, illik xərcin illik məsafəyə bölünməsidir.",
      ],
    ],
  },
  loan: {
    metaTitle: "Avtokredit kalkulyatoru – aylıq ödəniş və faiz",
    metaDescription:
      "Qiymət, ilkin ödəniş, trade-in, komissiya, faiz və müddətə görə avtokreditin aylıq ödənişini və cəmi faizini hesablayın, əlavə ödənişin təsirini görün.",
    h1: "Avtokredit kalkulyatoru",
    intro:
      "Avtomobilin qiymətini, ilkin ödənişi, illik faizi və müddəti yazın. Aylıq ödənişi, kredit boyu ödəyəcəyiniz faizi və illər üzrə cədvəli görəcəksiniz. Əlavə aylıq ödəniş yazsanız, krediti nə qədər tez bağlayacağınız da hesablanacaq.",
    formula: `
1. **Kredit məbləği (P)** = avtomobilin qiyməti + komissiyalar (yalnız kreditə əlavə olunubsa) − ilkin ödəniş − trade-in.
2. **Aylıq dərəcə (r)** = illik faiz ÷ 100 ÷ 12.
3. **Aylıq ödəniş** = P × r × (1 + r)^n^ ÷ ((1 + r)^n^ − 1), burada n ayların sayıdır. Faiz 0% olduqda ödəniş sadəcə P ÷ n-dir.
4. **Cəmi faiz** = ödəniş × n − P.
5. **Əlavə ödənişlər** ay-ay hesablanır: qalığa aylıq faiz əlavə olunur, sonra ödəniş və əlavə məbləğ çıxılır, qalıq sıfıra çatana qədər.`,
    assumptions: `
- Sabit illik faiz və hər ayın sonunda edilən bərabər ödənişlər.
- Əvvəlcədən ödənilən komissiyalar ayrıca göstərilir və kredit məbləğinə daxil deyil.
- Vergi, qeydiyyat, sığorta və bankın xüsusi şərtləri daxil deyil. Ödəniş tarixi və yuvarlaqlaşdırmaya görə bankın rəqəmi bir az fərqli ola bilər.
- Bu, nümunəvi hesablamadır, kredit təklifi və ya məsləhət deyil.`,
    scenario:
      "Qiyməti 30 000 olan avtomobil: ilkin ödəniş 5 000, trade-in 2 000, kreditə əlavə olunan komissiya 500, illik 6%, 60 ay.",
    steps: [
      ["Kredit məbləği: 30 000 + 500 − 5 000 − 2 000", amt(ex.loan.amountFinanced)],
      ["Aylıq dərəcə: 6 ÷ 100 ÷ 12", num(ex.loan.monthlyRate, 3)],
      ["Aylıq ödəniş", amt(ex.loan.monthlyPayment)],
      ["60 ay üçün cəmi faiz", amt(ex.loan.totalInterest)],
      ["Ayda 100 əlavə ödənişlə bağlanır", `${ex.loan.extra?.payoffMonths ?? 0} ay`],
      ["Faizə qənaət", amt(ex.loan.extra?.interestSaved ?? 0)],
    ],
    conclusion: `Hər ay 100 artıq ödəmək krediti ${ex.loan.extra?.monthsSaved} ay tez bağlayır və faizdə ${amt(ex.loan.extra?.interestSaved ?? 0)} qənaət verir.`,
    faqs: [
      [
        "İllik faiz dərəcəsi nədir?",
        "Bu, borcun bir illik qiymətidir. Bəzi banklar komissiyaları da daxil olan “faktiki illik faiz dərəcəsi” göstərir. CarMetric yazdığınız rəqəmi sabit illik faiz kimi götürür və hər ay üçün 12-yə bölür.",
      ],
      [
        "Komissiyaları kreditə əlavə edim, yoxsa əvvəlcədən ödəyim?",
        "Kreditə əlavə etsəniz, bu gün cibinizdə pul qalır, amma bütün müddət boyu həmin məbləğə də faiz ödəyirsiniz. “Komissiyaları kreditə əlavə et” xanası ilə iki halda cəmi faizi müqayisə edin.",
      ],
      [
        "Uzun müddət daha ucuzdur?",
        "Aylıq ödəniş azalır, amma faizi daha uzun ödədiyiniz üçün ümumi məbləğ artır. Uzun müddətdə borcun bir müddət avtomobilin dəyərindən çox olması ehtimalı da yüksəkdir.",
      ],
      [
        "Əlavə ödəniş hesablaması nə qədər dəqiqdir?",
        "Hər əlavə ödənişin birbaşa əsas borca getdiyi və bankın vaxtından əvvəl ödənişə görə haqq tutmadığı nəzərdə tutulur. Hər ikisini bankınızdan dəqiqləşdirin.",
      ],
      [
        "İlkin ödəniş niyə qiymətdən çox ola bilməz?",
        "Kredit məbləği mənfi ola bilməz. İlkin ödəniş və trade-in bütün qiyməti örtürsə, götürüləcək kredit də yoxdur.",
      ],
    ],
  },
  maintenance: {
    metaTitle: "Texniki xidmət xərci kalkulyatoru – servis büdcəsi",
    metaDescription:
      "Öz servis qiymətləriniz və intervallarınızla real texniki xidmət büdcəsi qurun: yağ, şin, əyləc, akkumulyator və təmir, aylıq və illik.",
    h1: "Texniki xidmət xərci kalkulyatoru",
    intro:
      "Servis xərcləri birdən gəlir: bu ay yağ, o biri ay şin. Hər işin neçəyə başa gəldiyini və nə qədər tez-tez olduğunu yazın, CarMetric onu hər ay kənara qoymalı olduğunuz sabit məbləğə çevirsin.",
    formula: `
Hər iş seçdiyiniz bir üsulla illik xərcə çevrilir:

- **Vaxta görə**: illik xərc = bir dəfənin qiyməti × 12 ÷ servislər arasındakı ay sayı.
- **Məsafəyə görə**: illik xərc = bir dəfənin qiyməti × illik məsafə ÷ servislər arasındakı məsafə.
- **İllik** məbləğlər, məsələn, təmir ehtiyatı, yazıldığı kimi götürülür.

İllik büdcə bütün işlərin cəmidir, aylıq büdcə isə onun 12-yə bölünməsidir. Hər iş yalnız bir üsulla hesablanır, heç nə iki dəfə sayılmır.`,
    assumptions: `
- Qiymətlər və intervallar sizin öz planınızdır. CarMetric istehsalçının servis cədvəlini vermir və avtomobilə diaqnoz qoymur.
- İşi məsafəyə görə yazıb illik məsafəni boş qoysanız, o, təxmin edilmir, “daxil edilməyib” kimi göstərilir.
- Faktiki intervallar istehsalçının tövsiyəsindən, sürüş şəraitindən, avtomobilin yaşından və istifadəsindən asılıdır.`,
    scenario:
      "Hər 6 aydan bir 80-ə yağ dəyişimi, hər 40 000 km-dən bir 800-ə şin dəsti (ildə 15 000 km sürülür) və ildə 500 təmir ehtiyatı.",
    steps: [
      ["Yağ: 80 × 12 ÷ 6", amt(line("oil"))],
      ["Şin: 800 × 15 000 ÷ 40 000", amt(line("tyres"))],
      ["Təmir ehtiyatı", amt(line("repairs"))],
      ["İllik büdcə", amt(ex.maintenance.annualBudget)],
      ["Aylıq büdcə (÷ 12)", amt(ex.maintenance.monthlyBudget)],
    ],
    conclusion: `Ayda ${amt(ex.maintenance.monthlyBudget)} kənara qoymaq orta hesabla hər üç xərci örtür.`,
    faqs: [
      [
        "Düzgün servis intervalını haradan tapım?",
        "İstifadə təlimatından, servis kitabçasından və ya dilerdən. Çox avtomobildə “hansı tez çatarsa” qaydası var, məsələn, 12 ay və ya 15 000 km. Sizin sürüşünüzdə hansı tez çatırsa, onu seçin.",
      ],
      [
        "Hər iş üçün niyə vaxt və ya məsafədən birini seçməliyəm?",
        "Eyni işi hər iki üsulla saymaq xərci ikiqat göstərərdi. Bir üsul büdcəni düzgün saxlayır və hər rəqəmin haradan gəldiyi aydın olur.",
      ],
      [
        "Gözlənilməz təmirə nə qədər ayırım?",
        "Avtomobilin yaşından, yürüşündən və etibarlılığından çox asılıdır. Zəmanəti bitmiş köhnə avtomobilə adətən daha çox ehtiyat lazımdır. Varsa, öz təmir tarixçənizə əsaslanın.",
      ],
      [
        "Bunu sahiblik kalkulyatoruna da yazım?",
        "Bəli. İllik büdcəni [sahiblik xərci kalkulyatorunda](/car-ownership-cost) “Texniki xidmət” xanasına köçürün, onu yanacaq, sığorta və dəyər itkisi ilə birlikdə görəcəksiniz.",
      ],
    ],
  },
  ev: {
    metaTitle: "Elektromobil doldurma xərci kalkulyatoru",
    metaDescription:
      "Elektromobili doldurmağın neçəyə başa gəldiyini hesablayın: itkilər, ev və stansiya qiyməti, benzin və ya dizel avtomobili ilə müqayisə. Pulsuz.",
    h1: "Elektromobil doldurma xərci kalkulyatoru",
    intro:
      "Elektromobilin sizə neçəyə başa gəldiyini hesablayın. Məsafəni, avtomobilin sərfiyyatını və elektrikin qiymətini, istəsəniz ev və stansiya qiymətini ayrıca yazın. CarMetric doldurma zamanı itən enerjini də nəzərə alır.",
    formula: `
1. **Batareya enerjisi** = məsafə (km) × sərfiyyat (kVt·saat/100 km) ÷ 100. Digər vahidlər (km/kVt·saat, mil/kVt·saat, kVt·saat/100 mil) əvvəlcə çevrilir.
2. **Şəbəkə enerjisi** = batareya enerjisi ÷ (1 − doldurma itkisi %). Sayğacın və ya stansiyanın sizdən pul aldığı enerji budur.
3. **Doldurma xərci** = şəbəkə enerjisi × 1 kVt·saat qiyməti. Ev və stansiya ayrıdırsa: şəbəkə enerjisi × ev payı × ev qiyməti + şəbəkə enerjisi × (1 − ev payı) × stansiya qiyməti.
4. **100 km üçün xərc** = doldurma xərci ÷ məsafə × 100.`,
    assumptions: `
- Sərfiyyat avtomobilə, sürətə, temperatura, qızdırıcı və kondisionerə görə dəyişir. Avtomobilinizin oxşar sürüşdə göstərdiyi rəqəmi yazın.
- Doldurma itkisi stansiyaya və şəraitə görə fərqlənir. CarMetric yazdığınız faizi götürür (boşdursa, 0%) və 30%-dən yuxarı olanda xəbərdarlıq edir.
- Stansiyaların qoşulma və abunə haqları daxil deyil, istəsəniz, onları 1 kVt·saat qiymətinə qatın.
- Benzinlə müqayisə yazdığınız sərfiyyat və yanacaq qiyməti ilə aparılır və yalnız enerji xərcini əhatə edir.`,
    scenario:
      "100 km-ə 18 kVt·saat işlədən elektromobillə 1 000 km, doldurma itkisi 10%. Doldurmanın 70%-i evdə, 1 kVt·saat 0,20-dən, 30%-i stansiyada, 0,50-dən. Müqayisə üçün 100 km-ə 7 L yandıran benzinli avtomobil, yanacağın litri 1,80.",
    steps: [
      ["Batareya enerjisi: 1 000 × 18 ÷ 100", `${num(ex.ev.energyAtBattery, 1)} kVt·saat`],
      ["Şəbəkə enerjisi: 180 ÷ 0,9", `${num(ex.ev.energyFromGrid, 1)} kVt·saat`],
      ["Evdə: 140 kVt·saat × 0,20", amt(ex.ev.homeCost ?? 0)],
      ["Stansiyada: 60 kVt·saat × 0,50", amt(ex.ev.publicCost ?? 0)],
      ["Doldurma xərci", amt(ex.ev.chargingCost)],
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
        "Ev və stansiyanı niyə ayırım?",
        "Sürətli stansiyada 1 kVt·saat çox vaxt evdəkindən baha olur, ona görə nisbət xərcə ciddi təsir edir. Ev payını dəyişib fərqə baxın.",
      ],
      [
        "“Bir doldurma” xanası nə verir?",
        "Bir dəfəyə batareyaya nə qədər enerji əlavə etdiyinizi yazın, məsələn, 60 kVt·saatlıq batareyada 10%-dən 80%-ə 42 kVt·saatdır. Həmin doldurmanın qiymətini və təxminən neçə kilometr yol verdiyini görəcəksiniz.",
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
    intro:
      "Azərbaycana avtomobil gətirirsiniz? Qiymətini, mühərrik həcmini, yaşını və yanacaq növünü yazın. İdxal rüsumunu, aksizi, ƏDV-ni və yığımları manatla, habelə avtomobilin sizə cəmi neçəyə başa gəldiyini görəcəksiniz.",
    formula: `
1. **Gömrük dəyəri** = avtomobilin qiyməti + sərhədə qədər daşınma və sığorta, manatla.
2. **İdxal rüsumu** = mühərrik həcmi × 1 sm³ üçün dollar dərəcəsi × məzənnə. 1 ilə qədər: ${duty.smallEngineMaxCc} sm³-ə qədər ${num(duty.new.small)} $, ondan yuxarı ${num(duty.new.large)} $. Daha köhnə: ${num(duty.used.small)} $ və ${num(duty.used.large)} $. Elektromobil 3 ilə qədər rüsum ödəmir, sonra gömrük dəyərinin 15%-ni ödəyir.
3. **Aksiz** = 2000 sm³-ə qədər hər sm³ üçün ${amt(excise[0].perCc)} AZN. 2000-dən 3000 sm³-ə qədər ${excise[1].base} AZN və 2000-dən yuxarı hər sm³ üçün ${excise[1].perCc} AZN, 3000-dən sonra kəskin artır. 7 ildən köhnə avtomobildə benzin üçün 1,5-ə, dizel üçün 2-yə vurulur. Elektromobil aksiz ödəmir.
4. **ƏDV** = (gömrük dəyəri + rüsum + aksiz + gömrük yığımı + şəhadətnamə) × 18%.
5. **Yığımlar** = gömrük dəyərinə görə gömrük yığımı (15–1000 AZN), nəqliyyat vasitəsinin şəhadətnaməsi 30 AZN, elektron xidmət 30 AZN + ƏDV, utilizasiya haqqı isə 4 yaşdan ${utilisationFee.from4To7} AZN, 7 yaşdan ${utilisationFee.over7} AZN.`,
    assumptions: `
- Dərəcələr ${CUSTOMS_AZ.asOf}-cı ildə gətirilən minik avtomobilləri üçündür. Rüsum, aksiz, ƏDV və gömrük yığımları Dövlət Gömrük Komitəsinin dərc etdiyi sənədlərə, utilizasiya haqqı isə mətbuat xülasələrinə əsaslanır. Yekun məbləği Komitə müəyyən edir.
- Elektrik və hibrid avtomobillər ƏDV ödəyir: 2026-cı ildə Vergi Məcəlləsi onları azad etmir. Hibridlərin rüsumu və aksizi həmin həcmli digər avtomobillərlə eynidir.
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
});
