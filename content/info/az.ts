import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
import { SITE } from "@/lib/constants/site";
import { KM_PER_MILE, LITRES_PER_US_GALLON, MPG_US_FACTOR } from "@/lib/conversions/units";
import { LANG_KEY, PREFS_KEY } from "@/lib/storage/keys";
import { CATALOG_YEARS } from "@/lib/vehicles/catalog";
import type { InfoContent, InfoId } from "./index";

const comma = (n: number) => String(n).replace(".", ",");

export const az: Record<InfoId, InfoContent> = {
  about: {
    metaTitle: "CarMetric haqqında",
    metaDescription:
      "CarMetric avtomobil xərclərini brauzerinizdə hesablayan pulsuz kalkulyatorlardır: qeydiyyatsız, canlı qiymət iddiası olmadan, açıq düsturlarla.",
    title: "CarMetric haqqında",
    lead: "Avtomobil sürməyin və saxlamağın əsl xərci üçün pulsuz və açıq kalkulyatorlar.",
    body: `
Çoxumuz avtomobilimizin qiymətini bilirik, amma onu saxlamağın neçəyə başa gəldiyini yox. CarMetric bu rəqəmi asan tapmaq üçündür: yolun yanacağı, səfər büdcəsi, aylıq sahiblik xərci, kredit ödənişi, servis büdcəsi, elektromobilin doldurulması və Azərbaycanda gömrük xərci.

## CarMetric nə ilə fərqlənir

- **Qeydiyyat yoxdur.** Kalkulyatoru açın və yazmağa başlayın. Hesab açmaq və şəxsi məlumat vermək lazım deyil.
- **Açıq hesablama.** Hər nəticəni açıb düsturu öz rəqəmlərinizlə görə bilərsiniz. Tam üsul [Necə hesablayırıq](/how-we-calculate) səhifəsindədir.
- **Qiymətlər sizindir.** Yanacaq və elektrik üçün “cari qiymət” göstərmirik, çünki sizin ərazinizdə bugünkü qiyməti yoxlaya bilmirik.
- **Hər yerdə işləyir.** Azərbaycan, ingilis və rus dilləri; kilometr və ya mil, litr və ya ABŞ qalonu, L/100 km, km/L və ya ABŞ MPG-si və seçdiyiniz valyuta.

## CarMetric nə deyil

Nəticələr yazdığınız rəqəmlərə əsaslanan təxmini hesablamalardır. Qiymət təklifi, maliyyə, kredit, sığorta və ya texniki məsləhət deyil. Ətraflı: [məsuliyyətdən imtina](/disclaimer).`,
  },
  "how-we-calculate": {
    metaTitle: "Necə hesablayırıq – metodika",
    metaDescription:
      "Hər CarMetric kalkulyatorunun düsturu, vahid çevirmələri və fərziyyələri, sadə dildə.",
    title: "Necə hesablayırıq",
    lead: "Hər nəticə qısa, açıq düsturdan və yazdığınız rəqəmlərdən alınır. Burada bütün üsul var, nəticələri müqayisə edəndə vacib olan qaydalar da daxil.",
    body: `
## Ümumi qaydalar

- Hesablamadan əvvəl bütün rəqəmlər əsas vahidlərə çevrilir: kilometr, litr, sərfiyyat üçün L/100 km, elektromobil üçün kVt·saat və kVt·saat/100 km.
- Hesablama tam dəqiqliklə aparılır. Yuvarlaqlaşdırma yalnız ekranda, səhifənin dilinə və seçdiyiniz valyutaya uyğun edilir.
- Kəsri vergüllə və ya nöqtə ilə yazın, minlikləri ayırmayın, məsələn \`1234,5\` və ya \`1234.5\`. Səhifənin ingiliscə versiyasında yalnız nöqtə qəbul olunur.
- İstəyə bağlı xana boşdursa, bu, sıfır yox, “daxil edilməyib” deməkdir. Standart dəyəri olan xanalarda bu, yanında yazılıb.
- Vahidi dəyişəndə yazdığınız rəqəm də çevrilir (100 km 62,1371 mil olur) ki, nəticə eyni qalsın. Hər çevirmə barədə qeyd çıxır.

## Vahidlərin çevrilməsi

- 1 mil = ${comma(KM_PER_MILE)} km (beynəlxalq mil).
- 1 ABŞ qalonu = ${comma(LITRES_PER_US_GALLON)} litr.
- MPG — ABŞ MPG-sidir: MPG = ${comma(MPG_US_FACTOR)} ÷ L/100 km və L/100 km = ${comma(MPG_US_FACTOR)} ÷ MPG. Britaniya MPG-si hələ dəstəklənmir.
- km/L = 100 ÷ L/100 km.
- Elektromobil: kVt·saat/100 km = 100 ÷ km/kVt·saat = 100 ÷ (mil/kVt·saat × ${comma(KM_PER_MILE)}) = kVt·saat/100 mil ÷ ${comma(KM_PER_MILE)}.

## Valyuta

Valyuta seçimi yalnız məbləğin necə göründüyünü dəyişir. CarMetric valyutaları bir-birinə çevirmir: EUR seçsəniz, yazdığınız hər qiymət avro sayılır. Gömrük kalkulyatorunda isə dollar məzənnəsini özünüz yazırsınız və nəticə manatla verilir.

## Modelə görə sərfiyyat

Rəqəmlər ABŞ Ətraf Mühitin Mühafizəsi Agentliyinin (EPA) açıq məlumatlarından götürülüb: ${CATALOG_YEARS.from}–${CATALOG_YEARS.to}-ci illərdə ABŞ-da satılan avtomobillər, MPG-dən L/100 km-ə çevrilmiş. Mühərriki, sürət qutusu və ötürücüsü eyni olan versiyaların ortası alınıb. Elektromobillərdə kVt·saat rozetkadan ölçülür, yəni doldurma itkisi artıq daxildir; bu rəqəmi elektromobil kalkulyatorunda işlədirsinizsə, itkini 0% yazın. Buraxılan CO₂: bir ABŞ qalonu benzin üçün 8,887 kq, dizel üçün 10,18 kq.

## Yanacaq xərci

İşlənən yanacaq = məsafə (km) × sərfiyyat (L/100 km) ÷ 100. Yanacaq xərci = işlənən yanacaq × 1 litrin qiyməti (qalonun qiyməti ${comma(LITRES_PER_US_GALLON)}-ə bölünür). 100 km üçün xərc = sərfiyyat × 1 litrin qiyməti.

## Səfər xərci

Səfərin məsafəsi yazdığınız məsafədir, gediş-gəlişdə ikiqat götürülür. Yanacaq yuxarıdakı düsturla hesablanır. Yol haqqı, dayanacaq və digər xərclər səfər üzrə cəmi məbləğ kimi əlavə olunur və ikiqat sayılmır. Adambaşı xərc cəmi məbləğin nəfər sayına bölünməsidir.

## Sahiblik xərci

Daimi xərclər illik məbləğə çevrilir (aylıq məbləğ × 12). İki ayrı rəqəm göstərilir və heç vaxt toplanmır:

- **Pul çıxışı**: yanacaq, sığorta, vergi, texniki xidmət, dayanacaq, digər xərclər, kredit ödənişləri və sahiblik müddətinə bölünmüş birdəfəlik ödənişlər.
- **İqtisadi xərc**: eyni cari xərclər və bölünmüş ödənişlər, üstəgəl aylıq dəyər itkisi = (alış qiyməti − satış dəyəri) ÷ (il × 12). Kredit ödənişləri daxil deyil, çünki onlar dəyər itkisində artıq nəzərə alınan alış qiymətini qaytarır.

## Avtokredit

Kredit məbləği = qiymət + kreditə əlavə olunan komissiyalar − ilkin ödəniş − trade-in. Aylıq dərəcə r = illik faiz ÷ 100 ÷ 12, müddət n ay olduqda ödəniş = P × r × (1 + r)^n^ ÷ ((1 + r)^n^ − 1); faiz 0% olduqda P ÷ n. Cəmi faiz = ödəniş × n − P. Əlavə ödənişlər qalıq sıfıra çatana qədər ay-ay hesablanır (ilkin müddətdən uzun olmur).

## Texniki xidmət büdcəsi

Hər iş bir üsulla hesablanır. Vaxta görə: qiymət × 12 ÷ servislər arasındakı ay sayı. Məsafəyə görə: qiymət × illik məsafə ÷ servislər arasındakı məsafə. İllik məbləğlər yazıldığı kimi götürülür. İllik məsafə yazılmayıbsa, məsafəyə görə işlər təxmin edilmir, “daxil edilməyib” kimi göstərilir.

## Elektromobilin doldurulması

Batareya enerjisi = məsafə × sərfiyyat ÷ 100. Şəbəkə enerjisi = batareya enerjisi ÷ (1 − itki %). Xərc = şəbəkə enerjisi × qiymət, ev və stansiya ayrıdırsa: şəbəkə enerjisi × ev payı × ev qiyməti + şəbəkə enerjisi × stansiya payı × stansiya qiyməti. Benzinlə müqayisə yanacaq düsturu və sizin rəqəmlərinizlə aparılır.

## Azərbaycan gömrüyü

Rüsum mühərrikin hər sm³-i üçün dollarla, aksiz hər sm³ üçün manatla hesablanır. ƏDV 18%-dir və gömrük dəyəri, rüsum, aksiz, gömrük yığımı və şəhadətnamənin cəmindən tutulur. Elektron xidmət və utilizasiya haqqı əlavə olunur. Bütün dərəcələr [kalkulyatorun səhifəsindədir](/customs-calculator). Bunlar ${CUSTOMS_AZ.asOf}-cı ilin dərəcələridir, yekun sözü Dövlət Gömrük Komitəsi deyir.

## Nəyi etmirik

- Canlı yanacaq və elektrik qiymətləri, valyuta məzənnələri vermirik.
- İstehsalçının servis cədvəlini və texniki diaqnoz vermirik.
- Maliyyə, kredit, vergi və sığorta məsləhəti vermirik.

## Kalkulyatorlar

{{calculators}}`,
  },
  privacy: {
    metaTitle: "Məxfilik",
    metaDescription:
      "CarMetric hesablamaları brauzerinizdə aparır. Hesab açmaq yoxdur, yazdıqlarınız serverə göndərilmir, yalnız görünüş seçimləri cihazınızda saxlanılır.",
    title: "Məxfilik",
    lead: "Qısası: yazdığınız rəqəmlər cihazınızdan kənara çıxmır.",
    body: `
## Yazdıqlarınızla nə baş verir

Bütün hesablamalar brauzerinizdə, JavaScript ilə aparılır. Məsafə, qiymət, kredit məbləği və digər rəqəmlər CarMetric-ə və ya başqasına göndərilmir və saxlanılmır: səhifəni yeniləyəndə silinir.

Avtomobil markasını seçəndə brauzeriniz həmin markanın sərfiyyat faylını bu saytdan yükləyir. Ona görə hostinq hansı markanın faylının istəndiyini görə bilər, amma modeli, ili və yazdıqlarınızı görmür.

## Brauzerinizdə nə saxlanılır

CarMetric görünüş seçimlərini brauzerin yerli yaddaşında \`${PREFS_KEY}\` və \`${LANG_KEY}\` açarları ilə saxlayır:

- mövzu (tünd və ya açıq),
- ölçü sistemi (metrik və ya ABŞ),
- valyuta kodu (məsələn, AZN),
- seçdiyiniz dil (məsələn, az).

Bu məlumat cihazınızda qalır və sizi tanımaq üçün istifadə olunmur. Brauzerinizin dili yerli olaraq oxunur ki, saytın dili seçilsin, valyuta və ölçü sistemi təklif edilsin. CarMetric bunun üçün IP ünvanınızdan və ya yerinizdən istifadə etmir.

{{clearData}}

## Hesablar, kukilər və izləmə

- Hesab, giriş və ya şəxsi məlumat toplayan forma yoxdur.
- CarMetric öz kukilərini yazmır, reklam və izləmə skripti yoxdur.
- Analitika hazırda söndürülüb. Gələcəkdə qoşulsa, yalnız hansı kalkulyatorun istifadə olunduğunu qeyd edəcək, yazdığınız rəqəmləri heç vaxt; əvvəlcə bu səhifədə xidmətin adı göstəriləcək.

## Hostinq

Hər saytda olduğu kimi, səhifələr göndəriləndə hostinq xidməti standart texniki məlumatı (IP ünvanı, brauzer növü kimi) alır. Bunu hostinq öz məxfilik siyasətinə uyğun idarə edir, kalkulyatorlara yazdıqlarınız bura daxil deyil.`,
  },
  disclaimer: {
    metaTitle: "Məsuliyyətdən imtina",
    metaDescription:
      "CarMetric nəticələri yazdığınız rəqəmlərə əsaslanan təxmini hesablamalardır, qiymət təklifi, maliyyə, kredit, sığorta və ya texniki məsləhət deyil.",
    title: "Məsuliyyətdən imtina",
    lead: "CarMetric təxmini hesablama verir. Onu başlanğıc nöqtəsi kimi götürün.",
    body: `
## Təxmini hesab, qiymət təklifi deyil

Hər nəticə yazdığınız rəqəmlərdən və [metodika səhifəsində](/how-we-calculate) göstərilən düsturlardan alınır. Real xərc CarMetric-in görə bilmədiyi amillərdən asılıdır: sürüş tərzi, tıxac, hava, günün qiyməti, bankın şərtləri, avtomobilin vəziyyəti.

## Peşəkar məsləhət deyil

CarMetric-dəki heç nə maliyyə, kredit, vergi, sığorta və ya texniki məsləhət deyil. Kredit nəticələri nümunə xarakterlidir, sabit faiz və bərabər aylıq ödəniş nəzərdə tutulur, bankınızın rəqəmi fərqli ola bilər. Texniki xidmət büdcəsi servis cədvəli deyil: istehsalçının tövsiyələrinə və ixtisaslı ustaya əməl edin.

## Canlı məlumat yoxdur

CarMetric canlı yanacaq və elektrik qiyməti, valyuta məzənnəsi və ya sığorta təklifi vermir. Modellər üzrə sərfiyyat ABŞ EPA sınaqlarından götürülüb. Gömrük dərəcələri və təklif olunan Azərbaycan yanacaq qiymətləri sabit rəqəmlərdir və köhnələ bilər. Saytdakı nümunə rəqəmlər yalnız izah üçündür və belə də işarələnib. Valyuta seçimi yalnız görünüşü dəyişir, məbləğ çevrilmir.

## Dəqiqlik

Düsturları diqqətlə yoxlayırıq, amma saytda heç bir səhv olmadığına zəmanət verə bilmərik. Mühüm qərardan əvvəl vacib rəqəmləri başqa mənbədən də yoxlayın.`,
  },
  contact: {
    metaTitle: "Əlaqə",
    metaDescription:
      "Hesablama, xəta və ya yeni imkan təklifi barədə CarMetric ilə necə əlaqə saxlamaq olar.",
    title: "Əlaqə",
    lead: "Səhv rəqəm, xəta gördünüz və ya nəsə çatışmır? Bizə yazın.",
    body: `
E-poçt: [${SITE.contactEmail}](mailto:${SITE.contactEmail}).

Hesablama səhvi barədə yazırsınızsa, kalkulyatorun adını, seçdiyiniz vahidləri və yazdığınız rəqəmləri göstərin. CarMetric onları saxlamır, ona görə biz onlara baxa bilmirik.`,
  },
};
