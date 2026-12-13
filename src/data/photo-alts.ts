/** Persian alt text for the brand photo set. Keys match filenames without extension. */
export const photoAlts = {
  "hero-greenhouse-01": "گلخانه شیشه‌ای با ردیف سینی نشا روی بستر تیره، نور صبح از سقف",
  "hero-peat-substrate-01": "بافت نزدیک پیت ماس تیره و الیافی، آماده مخلوط کردن در بستر کشت",
  "hero-peat-bog-dawn-01": "تورب‌زار در روشنایی سپیده‌دم، خاستگاه طبیعی پیت ماس",
  "product-bag-70l-studio-01": "کیسه ۷۰ لیتری RUSSOPEAT، کرم‌رنگ، کنار توده‌ای از پیت ماس",
  "product-bag-250l-studio-01": "کیسه ۲۵۰ لیتری RUSSOPEAT، ایستاده، کنار توده‌ای از پیت ماس",
  "product-bag-300l-studio-01": "کیسه ۳۰۰ لیتری سبز RUSSOPEAT، مربعی، کنار توده‌ای از پیت ماس",
  "product-bags-lineup-studio-01": "سه کیسه RUSSOPEAT در اندازه ۷۰، ۲۵۰ و ۳۰۰ لیتر کنار هم",
  "product-bags-warehouse-01": "چیدمان کیسه‌های RUSSOPEAT در انبار، آماده ارسال",
  "texture-white-peat-01": "نمای نزدیک پیت ماس سفید یا بلوند، رشته‌های روشن اسفاگنوم",
  "texture-black-peat-01": "نمای نزدیک پیت ماس سیاه، بافت تیره و ریزتر",
  "texture-grades-fine-medium-coarse-01": "سه گرید پیت کنار هم: ریز و پودری، متوسط دانه‌ای، و درشت الیافی",
  "usage-seedling-trays-01": "سینی‌های نشا پر از بستر تیره در گلخانه",
  "usage-mixing-perlite-01": "مخلوط کردن پیت ماس با دانه‌های سفید پرلیت",
  "usage-potting-berries-01": "کاشت بوته توت در گلدانی با بستر پیت",
  "usage-mushroom-01": "طبقه‌های پرورش قارچ دکمه‌ای روی خاک پوششی تیره",
  "trust-nursery-01": "فضای خزانه و تولید نشا، ردیف سینی‌های سبز",
  "trust-farmers-01": "دو کشت‌کار در گلخانه در حال نشاکاری روی بستر تیره",
  "trust-delivery-loading-01": "بارگیری کیسه‌های پیت ماس برای ارسال",
  "blog-roots-water-01": "ریشه گیاه در بستر مرطوب، موضوع نگهداری آب پیت ماس",
  "blog-peatland-sustainability-01": "سطح یک تورب‌زار، یادآور تشکیل آهسته پیت ماس",
} as const;

export type PhotoId = keyof typeof photoAlts;

export function bagPhotoId(volumeLiters: number): PhotoId {
  if (volumeLiters <= 70) return "product-bag-70l-studio-01";
  if (volumeLiters >= 300) return "product-bag-300l-studio-01";
  return "product-bag-250l-studio-01";
}
