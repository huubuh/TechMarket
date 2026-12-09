-- Bổ sung bộ lọc cho các danh mục chưa lọc được; Laptop và PC nguyên bộ chia thành danh mục con theo nhu cầu.

-- Loa và Webcam chưa có mẫu thông số.
UPDATE categories
SET spec_template = '{"fields": [
        {"key": "brand", "type": "select", "label": "Hãng sản xuất", "filterable": true,
         "options": ["Logitech", "Edifier", "Microlab", "JBL", "Creative", "Khác"]},
        {"key": "connection", "type": "select", "label": "Kết nối", "filterable": true,
         "options": ["Jack 3.5mm", "USB", "Bluetooth"]}]}'::jsonb
WHERE slug = 'loa' AND (spec_template IS NULL OR NOT spec_template ? 'fields');

UPDATE categories
SET spec_template = '{"fields": [
        {"key": "brand", "type": "select", "label": "Hãng sản xuất", "filterable": true,
         "options": ["Logitech", "Razer", "Rapoo", "Khác"]},
        {"key": "resolution", "type": "select", "label": "Độ phân giải", "filterable": true,
         "options": ["720p", "1080p", "2K", "4K"]}]}'::jsonb
WHERE slug = 'webcam' AND (spec_template IS NULL OR NOT spec_template ? 'fields');

-- Thêm lựa chọn "Khác" cho hãng để người bán hãng ngoài danh sách vẫn chọn được.
UPDATE categories c
SET spec_template = jsonb_set(c.spec_template, '{fields}',
        (SELECT jsonb_agg(
                    CASE WHEN f.field ->> 'key' = 'brand' AND NOT (f.field -> 'options') ? 'Khác'
                         THEN jsonb_set(f.field, '{options}', (f.field -> 'options') || '["Khác"]'::jsonb)
                         ELSE f.field END
                    ORDER BY f.ord)
         FROM jsonb_array_elements(c.spec_template -> 'fields') WITH ORDINALITY AS f(field, ord)))
WHERE c.slug IN ('man-hinh', 'thiet-bi-mang', 'ban-phim', 'chuot', 'tai-nghe')
  AND c.spec_template ? 'fields';

-- Bật lọc cho các trường đã có.
CREATE TEMP TABLE spec_filters (slug text, field_key text);

INSERT INTO spec_filters VALUES
  ('man-hinh', 'brand'),
  ('man-hinh', 'screen_size'),
  ('man-hinh', 'resolution'),
  ('man-hinh', 'refresh_rate'),
  ('thiet-bi-mang', 'type'),
  ('thiet-bi-mang', 'brand'),
  ('ban-phim', 'brand'),
  ('ban-phim', 'connection'),
  ('chuot', 'brand'),
  ('chuot', 'connection'),
  ('tai-nghe', 'brand'),
  ('tai-nghe', 'connection');

UPDATE categories c
SET spec_template = jsonb_set(c.spec_template, '{fields}',
        (SELECT jsonb_agg(
                    CASE WHEN sf.field_key IS NOT NULL
                         THEN f.field || '{"filterable": true}'::jsonb
                         ELSE f.field END
                    ORDER BY f.ord)
         FROM jsonb_array_elements(c.spec_template -> 'fields') WITH ORDINALITY AS f(field, ord)
         LEFT JOIN spec_filters sf ON sf.slug = c.slug AND sf.field_key = f.field ->> 'key'))
WHERE c.spec_template ? 'fields'
  AND EXISTS (SELECT 1 FROM spec_filters sf WHERE sf.slug = c.slug);

DROP TABLE spec_filters;

-- Danh mục con của Laptop và PC nguyên bộ, mỗi nhánh có bộ thông số riêng.
CREATE TEMP TABLE base_fields (code text, fields jsonb);

INSERT INTO base_fields VALUES
  ('none', '[]');

CREATE TEMP TABLE child_categories (parent_slug text, slug text, name text, sort int,
                                    base text, extra jsonb, drop_keys text[]);

INSERT INTO child_categories VALUES
  ('laptop', 'laptop-gaming', 'Laptop gaming', 0, 'none',
   '[{"key": "brand", "type": "select", "label": "Hãng sản xuất", "filterable": true,
      "options": ["ASUS", "MSI", "Dell", "HP", "Lenovo", "Acer", "Gigabyte", "Khác"]},
     {"key": "gpu", "type": "select", "label": "Card đồ họa", "filterable": true,
      "options": ["RTX 2050/3050", "RTX 3060", "RTX 4050", "RTX 4060", "RTX 4070 trở lên", "AMD Radeon"]},
     {"key": "refresh_rate", "type": "select", "label": "Tần số quét", "filterable": true,
      "options": ["120Hz", "144Hz", "165Hz", "240Hz"]},
     {"key": "ram", "type": "select", "label": "Dung lượng RAM", "filterable": true,
      "options": ["8GB", "16GB", "32GB", "64GB"]},
     {"key": "cpu", "type": "text", "label": "Chip CPU"},
     {"key": "storage", "type": "text", "label": "Ổ cứng"},
     {"key": "display_size", "type": "select", "label": "Kích thước màn hình", "filterable": true,
      "options": ["13.3 inch", "14.0 inch", "15.6 inch", "16.0 inch", "17.3 inch"]}]', '{}'),
  ('laptop', 'laptop-van-phong', 'Laptop văn phòng', 1, 'none',
   '[{"key": "brand", "type": "select", "label": "Hãng sản xuất", "filterable": true,
      "options": ["ASUS", "MSI", "Dell", "HP", "Lenovo", "Acer", "Gigabyte", "Khác"]},
     {"key": "cpu_tier", "type": "select", "label": "Dòng CPU", "filterable": true,
      "options": ["Core i3", "Core i5", "Core i7", "Core Ultra", "Ryzen 3", "Ryzen 5", "Ryzen 7"]},
     {"key": "cpu", "type": "text", "label": "Chip CPU"},
     {"key": "ram", "type": "select", "label": "Dung lượng RAM", "filterable": true,
      "options": ["8GB", "16GB", "32GB", "64GB"]},
     {"key": "storage", "type": "text", "label": "Ổ cứng"},
     {"key": "display_size", "type": "select", "label": "Kích thước màn hình", "filterable": true,
      "options": ["13.3 inch", "14.0 inch", "15.6 inch", "16.0 inch", "17.3 inch"]},
     {"key": "weight_kg", "type": "number", "label": "Trọng lượng (kg)"}]', '{}'),
  ('laptop', 'laptop-sinh-vien', 'Laptop sinh viên', 2, 'none',
   '[{"key": "brand", "type": "select", "label": "Hãng sản xuất", "filterable": true,
      "options": ["ASUS", "MSI", "Dell", "HP", "Lenovo", "Acer", "Gigabyte", "Khác"]},
     {"key": "cpu_tier", "type": "select", "label": "Dòng CPU", "filterable": true,
      "options": ["Celeron/Pentium", "Core i3", "Core i5", "Ryzen 3", "Ryzen 5"]},
     {"key": "ram", "type": "select", "label": "Dung lượng RAM", "filterable": true,
      "options": ["4GB", "8GB", "16GB"]},
     {"key": "storage", "type": "text", "label": "Ổ cứng"},
     {"key": "display_size", "type": "select", "label": "Kích thước màn hình", "filterable": true,
      "options": ["13.3 inch", "14.0 inch", "15.6 inch", "16.0 inch", "17.3 inch"]},
     {"key": "battery_health", "type": "number", "label": "Pin còn (%)"}]', '{}'),
  ('laptop', 'laptop-mong-nhe', 'Laptop mỏng nhẹ', 3, 'none',
   '[{"key": "brand", "type": "select", "label": "Hãng sản xuất", "filterable": true,
      "options": ["ASUS", "MSI", "Dell", "HP", "Lenovo", "Acer", "Gigabyte", "Khác"]},
     {"key": "weight_class", "type": "select", "label": "Cân nặng", "filterable": true,
      "options": ["Dưới 1.2kg", "1.2-1.5kg", "Trên 1.5kg"]},
     {"key": "battery_life", "type": "select", "label": "Thời lượng pin", "filterable": true,
      "options": ["Dưới 6 giờ", "6-10 giờ", "Trên 10 giờ"]},
     {"key": "cpu_tier", "type": "select", "label": "Dòng CPU", "filterable": true,
      "options": ["Core i5", "Core i7", "Core Ultra", "Ryzen 5", "Ryzen 7"]},
     {"key": "ram", "type": "select", "label": "Dung lượng RAM", "filterable": true,
      "options": ["8GB", "16GB", "32GB"]},
     {"key": "storage", "type": "text", "label": "Ổ cứng"},
     {"key": "display_size", "type": "select", "label": "Kích thước màn hình", "filterable": true,
      "options": ["13.3 inch", "14.0 inch", "15.6 inch", "16.0 inch", "17.3 inch"]}]', '{}'),
  ('laptop', 'laptop-do-hoa', 'Laptop đồ họa', 4, 'none',
   '[{"key": "brand", "type": "select", "label": "Hãng sản xuất", "filterable": true,
      "options": ["ASUS", "MSI", "Dell", "HP", "Lenovo", "Acer", "Gigabyte", "Khác"]},
     {"key": "gpu", "type": "select", "label": "Card đồ họa", "filterable": true,
      "options": ["Tích hợp", "RTX 3050/4050", "RTX 3060/3070", "RTX 4060/4070", "RTX 4080 trở lên", "Card chuyên dụng (RTX Ada/Quadro)"]},
     {"key": "ram", "type": "select", "label": "Dung lượng RAM", "filterable": true,
      "options": ["16GB", "32GB", "64GB"]},
     {"key": "storage", "type": "text", "label": "Ổ cứng"},
     {"key": "resolution", "type": "select", "label": "Độ phân giải màn hình", "filterable": true,
      "options": ["Full HD", "2K", "3K", "4K"]},
     {"key": "color_gamut", "type": "select", "label": "Độ phủ màu", "filterable": true,
      "options": ["100% sRGB", "100% DCI-P3", "Khác"]},
     {"key": "cpu", "type": "text", "label": "Chip CPU"}]', '{}'),
  ('laptop', 'macbook', 'MacBook', 5, 'none',
   '[{"key": "line", "type": "select", "label": "Dòng máy", "filterable": true,
      "options": ["MacBook Air", "MacBook Pro"]},
     {"key": "chip", "type": "select", "label": "Chip", "filterable": true,
      "options": ["Intel", "M1", "M2", "M3", "M4"]},
     {"key": "ram", "type": "select", "label": "Dung lượng RAM", "filterable": true,
      "options": ["8GB", "16GB", "24GB", "32GB"]},
     {"key": "storage", "type": "text", "label": "Ổ cứng"},
     {"key": "display_size", "type": "select", "label": "Kích thước màn hình", "filterable": true,
      "options": ["13.3 inch", "13.6 inch", "14.2 inch", "15.3 inch", "16.2 inch"]},
     {"key": "battery_health", "type": "number", "label": "Pin còn (%)"}]', '{}'),
  ('pc-nguyen-bo', 'pc-gaming', 'PC gaming', 0, 'none',
   '[{"key": "brand", "type": "select", "label": "Hãng", "filterable": true,
      "options": ["Tự ráp", "Dell", "HP", "Lenovo", "ASUS", "MSI", "Khác"]},
     {"key": "gpu", "type": "select", "label": "Card đồ họa", "filterable": true,
      "options": ["GTX 1650/1660", "RTX 3050/3060", "RTX 4060/5060", "RTX 4070/5070 trở lên", "AMD Radeon"]},
     {"key": "cpu_tier", "type": "select", "label": "Dòng CPU", "filterable": true,
      "options": ["Core i3", "Core i5", "Core i7", "Core i9", "Ryzen 5", "Ryzen 7", "Ryzen 9"]},
     {"key": "ram", "type": "select", "label": "Dung lượng RAM", "filterable": true,
      "options": ["8GB", "16GB", "32GB", "64GB"]},
     {"key": "cpu", "type": "text", "label": "Chip CPU"},
     {"key": "mainboard", "type": "text", "label": "Mainboard"},
     {"key": "storage", "type": "text", "label": "Lưu trữ (SSD/HDD)"},
     {"key": "psu", "type": "text", "label": "Nguồn (PSU)"}]', '{}'),
  ('pc-nguyen-bo', 'pc-van-phong', 'PC văn phòng', 1, 'none',
   '[{"key": "brand", "type": "select", "label": "Hãng", "filterable": true,
      "options": ["Tự ráp", "Dell", "HP", "Lenovo", "ASUS", "Khác"]},
     {"key": "cpu_tier", "type": "select", "label": "Dòng CPU", "filterable": true,
      "options": ["Pentium/Celeron", "Core i3", "Core i5", "Core i7", "Ryzen 3", "Ryzen 5"]},
     {"key": "cpu", "type": "text", "label": "Chip CPU"},
     {"key": "ram", "type": "select", "label": "Dung lượng RAM", "filterable": true,
      "options": ["4GB", "8GB", "16GB", "32GB"]},
     {"key": "storage", "type": "text", "label": "Lưu trữ (SSD/HDD)"}]', '{}'),
  ('pc-nguyen-bo', 'pc-do-hoa', 'PC đồ họa', 2, 'none',
   '[{"key": "brand", "type": "select", "label": "Hãng", "filterable": true,
      "options": ["Tự ráp", "Dell", "HP", "Lenovo", "Khác"]},
     {"key": "gpu", "type": "select", "label": "Card đồ họa", "filterable": true,
      "options": ["RTX 3060/4060", "RTX 4070/5070", "RTX 4080/4090 trở lên", "Card chuyên dụng (RTX Ada/Quadro)"]},
     {"key": "cpu_tier", "type": "select", "label": "Dòng CPU", "filterable": true,
      "options": ["Core i7", "Core i9", "Core Ultra", "Ryzen 7", "Ryzen 9", "Xeon/Threadripper"]},
     {"key": "ram", "type": "select", "label": "Dung lượng RAM", "filterable": true,
      "options": ["32GB", "64GB", "128GB"]},
     {"key": "cpu", "type": "text", "label": "Chip CPU"},
     {"key": "storage", "type": "text", "label": "Lưu trữ (SSD/HDD)"},
     {"key": "psu", "type": "text", "label": "Nguồn (PSU)"}]', '{}'),
  ('pc-nguyen-bo', 'mini-pc', 'Mini PC', 3, 'none',
   '[{"key": "brand", "type": "select", "label": "Hãng", "filterable": true,
      "options": ["Intel NUC", "ASUS", "Lenovo", "Dell", "HP", "Beelink", "Khác"]},
     {"key": "cpu_tier", "type": "select", "label": "Dòng CPU", "filterable": true,
      "options": ["Celeron/N100", "Core i3", "Core i5", "Core i7", "Ryzen"]},
     {"key": "cpu", "type": "text", "label": "Chip CPU"},
     {"key": "ram", "type": "select", "label": "Dung lượng RAM", "filterable": true,
      "options": ["4GB", "8GB", "16GB", "32GB"]},
     {"key": "storage", "type": "text", "label": "Lưu trữ (SSD/HDD)"}]', '{}'),
  ('pc-nguyen-bo', 'pc-all-in-one', 'PC All-in-one', 4, 'none',
   '[{"key": "brand", "type": "select", "label": "Hãng", "filterable": true,
      "options": ["Apple iMac", "Dell", "HP", "Lenovo", "ASUS", "Khác"]},
     {"key": "screen_size", "type": "select", "label": "Kích thước màn hình", "filterable": true,
      "options": ["21.5 inch", "23.8 inch", "24 inch", "27 inch"]},
     {"key": "cpu_tier", "type": "select", "label": "Chip", "filterable": true,
      "options": ["Apple M1", "Apple M3", "Apple M4", "Intel Core", "AMD Ryzen"]},
     {"key": "cpu", "type": "text", "label": "Chip CPU"},
     {"key": "ram", "type": "select", "label": "Dung lượng RAM", "filterable": true,
      "options": ["8GB", "16GB", "32GB"]},
     {"key": "storage", "type": "text", "label": "Lưu trữ (SSD/HDD)"}]', '{}');

INSERT INTO categories (name, slug, parent_id, sort_order)
SELECT ch.name, ch.slug, p.id, ch.sort
FROM child_categories ch JOIN categories p ON p.slug = ch.parent_slug
WHERE NOT EXISTS (SELECT 1 FROM categories c WHERE c.slug = ch.slug);

UPDATE categories c
SET name = ch.name,
    sort_order = ch.sort,
    spec_template = jsonb_build_object('fields',
        COALESCE((SELECT jsonb_agg(f ORDER BY o)
                  FROM base_fields b, jsonb_array_elements(b.fields) WITH ORDINALITY t(f, o)
                  WHERE b.code = ch.base AND NOT (f ->> 'key' = ANY (ch.drop_keys))), '[]'::jsonb)
        || ch.extra)
FROM child_categories ch
WHERE c.slug = ch.slug;

-- Tin đang ở danh mục cha chuyển sang nhánh con: MacBook sang MacBook, còn lại về nhánh văn phòng.
UPDATE listings l
SET category_id = target.id
FROM categories p, categories target
WHERE l.category_id = p.id
  AND p.slug IN ('laptop', 'pc-nguyen-bo')
  AND target.slug = CASE
        WHEN p.slug = 'pc-nguyen-bo' THEN 'pc-van-phong'
        WHEN l.specifications ->> 'brand' = 'Apple MacBook' THEN 'macbook'
        ELSE 'laptop-van-phong'
      END;

UPDATE categories SET spec_template = NULL WHERE slug IN ('laptop', 'pc-nguyen-bo');

DROP TABLE child_categories;
DROP TABLE base_fields;
