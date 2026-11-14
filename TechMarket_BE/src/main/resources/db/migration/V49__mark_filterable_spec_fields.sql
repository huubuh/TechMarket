-- Đánh dấu các trường thông số dùng để lọc tin theo từng danh mục linh kiện.

CREATE TEMP TABLE spec_filters (slug text, field_key text, extra jsonb);

INSERT INTO spec_filters VALUES
  ('cpu', 'brand', '{}'),
  ('cpu', 'socket', '{}'),
  ('cpu', 'integrated_gpu', '{}'),
  ('mainboard', 'brand', '{}'),
  ('mainboard', 'socket', '{}'),
  ('mainboard', 'form_factor', '{}'),
  ('mainboard', 'ram_type', '{}'),
  ('vga', 'brand', '{}'),
  ('vga', 'vram', '{"unit": "GB", "filterOptions": ["4", "6", "8", "10", "12", "16", "20", "24"]}'),
  ('vga', 'vram_type', '{}'),
  ('ram', 'brand', '{}'),
  ('ram', 'type', '{}'),
  ('ram', 'capacity', '{"unit": "GB", "filterOptions": ["4", "8", "16", "32", "64"]}'),
  ('psu', 'brand', '{}'),
  ('psu', 'wattage', '{"unit": "W", "filterOptions": ["450", "550", "650", "750", "850", "1000", "1200"]}'),
  ('psu', 'efficiency', '{}'),
  ('psu', 'modular', '{}'),
  ('storage', 'brand', '{}'),
  ('storage', 'type', '{}'),
  ('storage', 'interface', '{}'),
  ('storage', 'capacity', '{"filterOptions": ["128GB", "256GB", "512GB", "1TB", "2TB", "4TB"]}'),
  ('case-vo-may-tinh', 'brand', '{}'),
  ('case-vo-may-tinh', 'form_factor', '{}'),
  ('case-vo-may-tinh', 'side_panel', '{}'),
  ('tan-nhiet-cpu', 'brand', '{}'),
  ('tan-nhiet-cpu', 'type', '{}');

UPDATE categories c
SET spec_template = jsonb_set(
        c.spec_template,
        '{fields}',
        (SELECT jsonb_agg(
                    CASE WHEN sf.field_key IS NOT NULL
                         THEN f.field || '{"filterable": true}'::jsonb || sf.extra
                         ELSE f.field END
                    ORDER BY f.ord)
         FROM jsonb_array_elements(c.spec_template -> 'fields') WITH ORDINALITY AS f(field, ord)
         LEFT JOIN spec_filters sf ON sf.slug = c.slug AND sf.field_key = f.field ->> 'key'))
WHERE c.spec_template ? 'fields'
  AND EXISTS (SELECT 1 FROM spec_filters sf WHERE sf.slug = c.slug);

DROP TABLE spec_filters;
