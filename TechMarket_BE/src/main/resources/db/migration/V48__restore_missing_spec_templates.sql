-- Bổ sung mẫu thông số cho các danh mục chưa có.

-- Spec template for Laptop (slug = 'laptop')
UPDATE categories
SET spec_template = '{"fields": [
  {"key": "brand", "label": "Hãng sản xuất", "type": "select", "options": ["ASUS", "MSI", "Dell", "HP", "Lenovo", "Acer", "Apple MacBook", "Gigabyte"]},
  {"key": "cpu", "label": "Chip CPU", "type": "text", "placeholder": "VD: Core i7-13700H, Ryzen 7 7840HS, M2..."},
  {"key": "ram", "label": "Dung lượng RAM", "type": "select", "options": ["8GB", "16GB", "32GB", "64GB"]},
  {"key": "storage", "label": "Ổ cứng", "type": "text", "placeholder": "VD: SSD 512GB NVMe"},
  {"key": "display_size", "label": "Kích thước màn hình", "type": "select", "options": ["13.3 inch", "14.0 inch", "15.6 inch", "16.0 inch", "17.3 inch"]},
  {"key": "vga", "label": "Card đồ họa (VGA)", "type": "text", "placeholder": "VD: RTX 4060 8GB, RTX 3050, Card onboard"},
  {"key": "weight_kg", "label": "Trọng lượng (kg)", "type": "number"}
]}'::jsonb
WHERE (slug = 'laptop' OR name = 'Laptop') AND spec_template IS NULL;

-- Spec template for Màn hình (slug = 'man-hinh')
UPDATE categories
SET spec_template = '{"fields": [
  {"key": "brand", "label": "Hãng sản xuất", "type": "select", "options": ["ASUS", "MSI", "Dell", "LG", "Samsung", "AOC", "Gigabyte", "ViewSonic"]},
  {"key": "screen_size", "label": "Kích thước màn hình", "type": "select", "options": ["24 inch", "27 inch", "32 inch", "34 inch UltraWide", "22 inch"]},
  {"key": "resolution", "label": "Độ phân giải", "type": "select", "options": ["Full HD (1920x1080)", "2K QHD (2560x1440)", "4K UHD (3840x2160)"]},
  {"key": "refresh_rate", "label": "Tần số quét (Hz)", "type": "select", "options": ["60Hz", "75Hz", "100Hz", "144Hz", "165Hz", "180Hz", "240Hz"]},
  {"key": "panel_type", "label": "Tấm nền", "type": "select", "options": ["IPS", "VA", "TN", "OLED"]}
]}'::jsonb
WHERE (slug = 'man-hinh' OR name = 'Màn hình') AND spec_template IS NULL;

-- Spec template for Bàn phím (slug = 'ban-phim')
UPDATE categories
SET spec_template = '{"fields": [
  {"key": "brand", "label": "Hãng sản xuất", "type": "select", "options": ["Logitech", "Razer", "Corsair", "Akko", "FL-Esports", "Keychron", "Dareu"]},
  {"key": "connection", "label": "Kết nối", "type": "select", "options": ["Có dây USB", "Wireless 2.4G + Bluetooth", "Ba chế độ (Type-C/2.4G/BT)"]},
  {"key": "switch_type", "label": "Loại Switch", "type": "select", "options": ["Red Switch (Linear)", "Blue Switch (Clicky)", "Brown Switch (Tactile)", "Custom Hotswap", "Phím cao su"]},
  {"key": "layout", "label": "Layout phím", "type": "select", "options": ["Fullsize 104 phím", "TKL 87 phím", "75%", "68/65%", "Mini 60%"]}
]}'::jsonb
WHERE (slug = 'ban-phim' OR name = 'Bàn phím') AND spec_template IS NULL;

-- Spec template for Chuột (slug = 'chuot')
UPDATE categories
SET spec_template = '{"fields": [
  {"key": "brand", "label": "Hãng sản xuất", "type": "select", "options": ["Logitech", "Razer", "SteelSeries", "Glorious", "Pulsar", "VGN", "Dareu"]},
  {"key": "connection", "label": "Kết nối", "type": "select", "options": ["Có dây USB", "Không dây Wireless 2.4G", "Wireless + Bluetooth"]},
  {"key": "dpi", "label": "Độ nhạy tối đa (DPI)", "type": "number"},
  {"key": "weight_g", "label": "Trọng lượng (g)", "type": "number"}
]}'::jsonb
WHERE (slug = 'chuot' OR name = 'Chuột') AND spec_template IS NULL;

-- Spec template for Tai nghe (slug = 'tai-nghe')
UPDATE categories
SET spec_template = '{"fields": [
  {"key": "brand", "label": "Hãng sản xuất", "type": "select", "options": ["HyperX", "Logitech", "Razer", "SteelSeries", "Corsair", "Sony"]},
  {"key": "connection", "label": "Kết nối", "type": "select", "options": ["Jack 3.5mm", "USB 7.1", "Wireless 2.4G", "Bluetooth"]},
  {"key": "design", "label": "Kiểu tai nghe", "type": "select", "options": ["Over-ear (Chụp tai)", "In-ear (Nhét tai)", "Earbuds"]},
  {"key": "has_mic", "label": "Tích hợp Micro", "type": "boolean"}
]}'::jsonb
WHERE (slug = 'tai-nghe' OR name = 'Tai nghe') AND spec_template IS NULL;

-- Spec template for PC nguyên bộ (slug = 'pc-nguyen-bo')
UPDATE categories
SET spec_template = '{"fields": [
  {"key": "cpu", "label": "Chip CPU", "type": "text", "placeholder": "VD: Intel Core i5-12400F, Ryzen 5 5600..."},
  {"key": "mainboard", "label": "Mainboard", "type": "text", "placeholder": "VD: B760M, B550..."},
  {"key": "ram", "label": "Dung lượng RAM", "type": "select", "options": ["16GB", "32GB", "64GB", "8GB"]},
  {"key": "vga", "label": "Card đồ họa (VGA)", "type": "text", "placeholder": "VD: RTX 3060 12GB, RTX 4070..."},
  {"key": "storage", "label": "Lưu trữ (SSD/HDD)", "type": "text", "placeholder": "VD: SSD 512GB NVMe"},
  {"key": "psu", "label": "Nguồn (PSU)", "type": "text", "placeholder": "VD: 650W 80 Plus Bronze"}
]}'::jsonb
WHERE (slug = 'pc-nguyen-bo' OR name = 'PC nguyên bộ') AND spec_template IS NULL;

-- Spec template for Thiết bị mạng (slug = 'thiet-bi-mang')
UPDATE categories
SET spec_template = '{"fields": [
  {"key": "brand", "label": "Hãng sản xuất", "type": "select", "options": ["TP-Link", "ASUS", "Tenda", "MikroTik", "D-Link"]},
  {"key": "type", "label": "Loại thiết bị", "type": "select", "options": ["Router Wi-Fi", "Bộ phát Mesh Wi-Fi", "Switch chia mạng", "Card mạng Wi-Fi/LAN"]},
  {"key": "standard", "label": "Chuẩn Wi-Fi", "type": "select", "options": ["Wi-Fi 6 (802.11ax)", "Wi-Fi 5 (802.11ac)", "Wi-Fi 7"]}
]}'::jsonb
WHERE (slug = 'thiet-bi-mang' OR name = 'Thiết bị mạng') AND spec_template IS NULL;
