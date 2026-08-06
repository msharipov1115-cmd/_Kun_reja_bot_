# Kun reja — Telegram bot bilan ulash

Siz botni allaqachon yaratgansiz (@BotFather orqali token olgansiz). Endi shu appni
o'sha botga ulash uchun quyidagi qadamlarni bajaring.

## 1. Loyihani serverga joylashtirish

Bu papkani (kun-reja-bot) biror joyda doim ishlab turadigan serverga joylashtirish kerak.

Eng oson yo'l — Railway.app yoki Render.com (ikkalasida ham bepul reja bor):

1. Railway yoki Render'da "New Project" -> "Deploy from GitHub repo" -> shu repo'ni tanlang
2. Build/Start buyrug'i avtomatik aniqlanadi (npm install va npm start)
3. Environment Variables bo'limiga qo'shing:
   - BOT_TOKEN — @BotFather bergan tokeningiz
   - PUBLIC_URL — Railway/Render sizga beradigan https manzil
4. Deploy tugagach, sizga https manzil beriladi — shuni saqlab qo'ying

## 2. Botga Mini App tugmasini ulash

1. Telegram'da @BotFather'ga o'ting
2. /mybots -> o'z botingizni tanlang
3. Bot Settings -> Menu Button -> Configure Menu Button
4. So'ralganda 1-qadamdagi PUBLIC_URL manzilini kiriting
5. Tugma nomini kiriting, masalan: Kun reja

## 3. Qanday ishlaydi

- Ilova ochilganda foydalanuvchining Telegram ismi va ID'si avtomatik olinadi
- Har kim o'z vazifasini qo'shadi, hammasi bitta umumiy jadvalda ko'rinadi
- Har 15 daqiqada server tekshiradi: vazifa vaqtigacha 12 soatdan kam qolgan va hali
  bajarilmagan bo'lsa, o'sha odamga Telegram orqali avtomatik xabar yuboriladi
- Vazifani tahrirlash yoki o'chirish istalgan vaqtda mumkin
