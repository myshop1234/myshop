-- Seed sample products for shop (run after 005_shop_products.sql)
insert into public.shop_products (slug, name_ar, name_en, category, price_iqd, stock, description_ar) values
  ('iphone-15', 'آيفون 15', 'iPhone 15', 'MOBILE', 1250000, 10, 'هاتف آيفون 15 - 128 جيجا'),
  ('samsung-s24', 'سامسونج جالاكسي S24', 'Samsung Galaxy S24', 'MOBILE', 950000, 8, 'سامسونج جالاكسي S24 - 256 جيجا'),
  ('xiaomi-14', 'شاومي 14', 'Xiaomi 14', 'MOBILE', 650000, 15, 'شاومي 14 - 256 جيجا'),
  ('infinix-note-30', 'انفينكس نوت 30', 'Infinix Note 30', 'MOBILE', 320000, 20, 'انفينكس نوت 30 - 128 جيجا'),
  ('charger-usb-c', 'شاحن USB-C سريع', 'USB-C Fast Charger', 'ACCESSORY', 25000, 50, 'شاحن سريع 25 واط'),
  ('earphones-bt', 'سماعات بلوتوث', 'Bluetooth Earphones', 'ACCESSORY', 45000, 30, 'سماعات لاسلكية عالية الجودة'),
  ('mobile-cover', 'غلاف موبايل متعدد', 'Universal Phone Cover', 'ACCESSORY', 15000, 100, 'غلاف حماية متوافق مع أغلب الموبايلات'),
  ('screen-protector', 'حامي شاشة زجاجي', 'Tempered Glass Screen Protector', 'ACCESSORY', 12000, 80, 'حامي شاشة زجاجي مقوى')
on conflict (slug) do nothing;
