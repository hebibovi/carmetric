import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
import { SITE } from "@/lib/constants/site";
import { LANG_KEY, PREFS_KEY } from "@/lib/storage/keys";
import { CATALOG_YEARS } from "@/lib/vehicles/catalog";
import type { InfoContent, InfoId } from "./index";

export const az: Record<InfoId, InfoContent> = {
  about: {
    metaTitle: "CarMetric haqqında",
    metaDescription:
      "CarMetric avtomobil xərclərini brauzerinizdə hesablayan pulsuz kalkulyatorlardır: qeydiyyatsız, canlı qiymət iddiası olmadan, açıq düsturlarla.",
    title: "CarMetric haqqında",
    lead: "Avtomobilin əsl xərci üçün pulsuz kalkulyatorlar.",
    body: `
- Yanacaq, avtokredit, texniki xidmət, elektromobil, Azərbaycan gömrüyü və xaricdən maşın gətirmək.
- Qeydiyyat yoxdur. Yazdığınız rəqəmlər brauzerinizdə qalır.
- Hər nəticənin düsturu açıqdır: [necə hesablayırıq](/how-we-calculate).
- Nəticələr təxminidir, qiymət təklifi və ya məsləhət deyil: [məsuliyyətdən imtina](/disclaimer).`,
  },
  "how-we-calculate": {
    metaTitle: "Necə hesablayırıq – metodika",
    metaDescription:
      "Hər CarMetric kalkulyatorunun düsturu, vahid çevirmələri və fərziyyələri, sadə dildə.",
    title: "Necə hesablayırıq",
    lead: "Əsas düsturlar. Təfərrüat və nümunə hər kalkulyatorun altındadır.",
    body: `
- [Yanacaq](/fuel-cost-calculator) = məsafə × sərfiyyat ÷ 100 × qiymət.
- [Avtokredit](/auto-loan-calculator): ödəniş = P × r × (1 + r)^n^ ÷ ((1 + r)^n^ − 1). P kredit məbləği, r aylıq faiz, n ayların sayıdır.
- [Texniki xidmət](/car-maintenance-cost), illik = qiymət × 12 ÷ servislər arasındakı ay, yaxud qiymət × illik məsafə ÷ servislər arasındakı məsafə.
- [Elektromobil](/ev-charging-cost) = məsafə × sərfiyyat ÷ 100 ÷ (1 − 10% itki) × qiymət.
- [Gömrük](/customs-calculator) = rüsum + aksiz + 18% ƏDV + yığımlar, ${CUSTOMS_AZ.asOf}-cı ilin dərəcələri ilə.
- [Xaricdən gətirmə](/car-import-cost) = qiymət + daşınma + gömrük + digər xərclər + kreditin faizi.

## Bilmək faydalıdır

- Modelə görə sərfiyyat ${CATALOG_YEARS.from}–${CATALOG_YEARS.to}-ci illərdə ABŞ-da satılan avtomobillərin EPA sınaq göstəricisidir. Elektromobillərdə doldurma itkisi artıq daxildir.
- Çin markaları və ABŞ-da satılmayan modellərdə elan edilmiş göstərici verilir. Göstərici tapılmayan modeldə sərfiyyatı özünüz yazırsınız.
- Yeni ABŞ modellərinin adları və illəri: FuelEconomy.gov, [@meterapp/vehicle-db](https://www.npmjs.com/package/@meterapp/vehicle-db) vasitəsilə (CC BY 4.0).
- Valyutanı dəyişəndə yalnız işarə dəyişir, məbləğ çevrilmir.
- Yalnız ekrandakı rəqəmlər yuvarlaqlaşdırılır.`,
  },
  privacy: {
    metaTitle: "Məxfilik",
    metaDescription:
      "CarMetric hesablamaları brauzerinizdə aparır. Hesab açmaq yoxdur, yazdıqlarınız serverə göndərilmir, yalnız görünüş seçimləri cihazınızda saxlanılır.",
    title: "Məxfilik",
    lead: "Yazdığınız rəqəmlər cihazınızdan çıxmır və saxlanılmır.",
    body: `
- **Brauzerinizdə saxlanılır:** yalnız ölçü vahidi, valyuta və dil, \`${PREFS_KEY}\` və \`${LANG_KEY}\` açarları ilə.
- **Yoxdur:** hesab, kuki, reklam və izləmə. Analitika söndürülüb. Bu dəyişsə, əvvəlcə bu səhifədə yazılacaq.
- **Hostinq xidməti görür:** IP ünvanı kimi standart texniki məlumatı və hansı markanın faylını yüklədiyinizi. Yazdıqlarınızı görmür.
- **Paylaş düyməsi** nəticəni yalnız özünüz seçdiyiniz tətbiqə göndərir.

{{clearData}}`,
  },
  disclaimer: {
    metaTitle: "Məsuliyyətdən imtina",
    metaDescription:
      "CarMetric nəticələri yazdığınız rəqəmlərə əsaslanan təxmini hesablamalardır, qiymət təklifi, maliyyə, kredit, sığorta və ya texniki məsləhət deyil.",
    title: "Məsuliyyətdən imtina",
    lead: "CarMetric təxmini hesab verir, qiymət təklifi yox.",
    body: `
- Real xərc sürüş tərzindən, tıxacdan, günün qiymətindən, bankın şərtlərindən və avtomobilin vəziyyətindən asılıdır.
- Buradakı heç nə maliyyə, kredit, vergi, sığorta və ya texniki məsləhət deyil.
- Sərfiyyat göstəriciləri, gömrük dərəcələri və təklif olunan yanacaq qiymətləri sabit rəqəmlərdir və köhnələ bilər.
- Saytda səhv olmadığına zəmanət verə bilmərik. Qərardan əvvəl vacib rəqəmləri yoxlayın.`,
  },
  contact: {
    metaTitle: "Əlaqə",
    metaDescription:
      "Hesablama, xəta və ya yeni imkan təklifi barədə CarMetric ilə necə əlaqə saxlamaq olar.",
    title: "Əlaqə",
    lead: "Səhv gördünüz və ya təklifiniz var? Bizə yazın.",
    body: `
[${SITE.contactEmail}](mailto:${SITE.contactEmail})

Hesablama səhvi üçün kalkulyatorun adını, vahidləri və yazdığınız rəqəmləri göstərin.`,
  },
};
