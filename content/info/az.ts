import { CUSTOMS_AZ } from "@/lib/constants/customs-az";
import { SITE } from "@/lib/constants/site";
import { LANG_KEY, PREFS_KEY } from "@/lib/storage/keys";
import { CATALOG_YEARS } from "@/lib/vehicles/catalog";
import type { InfoContent, InfoId } from "./index";

export const az: Record<InfoId, InfoContent> = {
  about: {
    metaTitle: "Roadsum haqqında",
    metaDescription:
      "Roadsum avtomobil xərclərini brauzerinizdə hesablayan pulsuz kalkulyatorlardır: qeydiyyatsız, canlı qiymət iddiası olmadan, açıq düsturlarla.",
    title: "Roadsum haqqında",
    lead: "Avtomobilin əsl xərci üçün pulsuz kalkulyatorlar.",
    body: `
- Yanacaq, avtokredit, texniki xidmət, elektromobil və Azərbaycan gömrüyünün xərcləri.
- Qeydiyyat yoxdur. Yazdığınız rəqəmlər brauzerinizdə qalır.
- Hər nəticənin düsturu açıqdır: [necə hesablayırıq](/how-we-calculate).
- Nəticələr təxminidir, qiymət təklifi və ya məsləhət deyil: [məsuliyyətdən imtina](/disclaimer).

## Maşın şəkilləri

3D modellər [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) lisenziyası ilədir, rəngləri və işığı dəyişdirilib. Roadsum avtomobil istehsalçıları ilə əlaqəli deyil.

- [2013 BMW M5 (F10)](https://sketchfab.com/3d-models/2013-bmw-m5-f10-4dbe6c6a8b0846e2830c08a1946daa3d), DisneyCars
- [Mercedes E Class W212](https://sketchfab.com/3d-models/mercedes-e-class-w212-119c5e10733142b197aa53b86f6aeb04), Peter_D
- [Mercedes Benz S500 W222](https://sketchfab.com/3d-models/mercedes-benz-s500-w222-s-class-0059e0a0748643b2b49385fe848e6abe), qfep
- [2026 Mitsubishi Outlander ES](https://sketchfab.com/3d-models/2026-mitsubishi-outlander-es-6347047d7187409aa85df73559f5298e), twr422
- [Kia Sportage](https://sketchfab.com/3d-models/kia-sportage-98a84407998a4bc6b4dee912b289f15b), karaman.arman
- [Tesla 2018 Model 3](https://sketchfab.com/3d-models/tesla-2018-model-3-5ef9b845aaf44203b6d04e2c677e444f), Ameer Studio`,
  },
  "how-we-calculate": {
    metaTitle: "Necə hesablayırıq – metodika",
    metaDescription:
      "Hər Roadsum kalkulyatorunun düsturu, vahid çevirmələri və fərziyyələri, sadə dildə.",
    title: "Necə hesablayırıq",
    lead: "Əsas düsturlar. Təfərrüat və nümunə hər kalkulyatorun altındadır.",
    body: `
- [Yanacaq](/fuel-cost-calculator) = məsafə × sərfiyyat ÷ 100 × qiymət.
- [Avtokredit](/auto-loan-calculator): ödəniş = P × r × (1 + r)^n^ ÷ ((1 + r)^n^ − 1). P kredit məbləği, r aylıq faiz, n ayların sayıdır.
- [Texniki xidmət](/car-maintenance-cost), illik = qiymət × 12 ÷ servislər arasındakı ay, yaxud qiymət × illik məsafə ÷ servislər arasındakı məsafə.
- [Elektromobil](/ev-charging-cost) = məsafə × sərfiyyat ÷ 100 ÷ (1 − 10% itki) × qiymət.
- [Gömrük xərcləri](/customs-calculator) = rüsum + aksiz + 18% ƏDV + yığımlar, ${CUSTOMS_AZ.asOf}-ci ilin dərəcələri ilə. Tam xərcə qiymət, daşınma, digər xərclər və kreditin faizi də daxildir.
- [İllik xərc](/yearly-car-cost) = yanacaq + servis + sığorta + 12 kredit ödənişi.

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
      "Roadsum hesablamaları brauzerinizdə aparır. Hesab açmaq yoxdur, yazdıqlarınız serverə göndərilmir, yalnız görünüş seçimləri cihazınızda saxlanılır.",
    title: "Məxfilik",
    lead: "Yazdığınız rəqəmlər cihazınızdan çıxmır və saxlanılmır.",
    body: `
- **Brauzerinizdə saxlanılır:** yalnız ölçü vahidi, valyuta və dil, \`${PREFS_KEY}\` və \`${LANG_KEY}\` açarları ilə.
- **Bizdə yoxdur:** hesab, kuki, reklam və izləmə. Analitika söndürülüb. Bu dəyişsə, əvvəlcə bu səhifədə yazılacaq.
- **Hostinq xidməti görür:** IP ünvanı kimi standart texniki məlumatı və hansı markanın faylını yüklədiyinizi. Yazdıqlarınızı görmür.
- **Zaryadka xəritəsi** yalnız siz “Xəritəni göstər” basanda PlugShare saytından yüklənir. Onda PlugShare və onun istifadə etdiyi Google xəritəsi IP ünvanınızı görür və kuki istifadə edə bilər. Yerinizi yalnız icazə versəniz bilir.
- **Paylaş düyməsi** nəticəni yalnız özünüz seçdiyiniz tətbiqə göndərir. Mesajdakı linkdə avtomobil və rəqəmlər də var: linki alan onları görür, hostinq xidməti görmür.

{{clearData}}`,
  },
  disclaimer: {
    metaTitle: "Məsuliyyətdən imtina",
    metaDescription:
      "Roadsum nəticələri yazdığınız rəqəmlərə əsaslanan təxmini hesablamalardır, qiymət təklifi, maliyyə, kredit, sığorta və ya texniki məsləhət deyil.",
    title: "Məsuliyyətdən imtina",
    lead: "Roadsum təxmini hesab verir, qiymət təklifi yox.",
    body: `
- Real xərc sürüş tərzindən, tıxacdan, günün qiymətindən, bankın şərtlərindən və avtomobilin vəziyyətindən asılıdır.
- Buradakı heç nə maliyyə, kredit, vergi, sığorta və ya texniki məsləhət deyil.
- Sərfiyyat göstəriciləri, gömrük dərəcələri və təklif olunan yanacaq qiymətləri sabit rəqəmlərdir və köhnələ bilər.
- Saytda səhv olmadığına zəmanət verə bilmərik. Qərardan əvvəl vacib rəqəmləri yoxlayın.`,
  },
  contact: {
    metaTitle: "Əlaqə",
    metaDescription:
      "Hesablama, xəta və ya yeni imkan təklifi barədə Roadsum ilə necə əlaqə saxlamaq olar.",
    title: "Əlaqə",
    lead: "Səhv gördünüz və ya təklifiniz var? Bizə yazın.",
    body: `
[${SITE.contactEmail}](mailto:${SITE.contactEmail})

Hesablama səhvi üçün kalkulyatorun adını, vahidləri və yazdığınız rəqəmləri göstərin.`,
  },
};
