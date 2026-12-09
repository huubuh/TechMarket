-- ================================================
-- V2: Seed categories for hardware marketplace
-- ================================================

-- Root categories
INSERT INTO categories (name, slug, parent_id, icon_url, sort_order, spec_template) VALUES
('Linh kiện PC', 'linh-kien-pc', NULL, '/icons/cpu.svg', 1, NULL),
('Laptop', 'laptop', NULL, '/icons/laptop.svg', 2, NULL),
('Màn hình', 'man-hinh', NULL, '/icons/monitor.svg', 3, NULL),
('Thiết bị ngoại vi', 'thiet-bi-ngoai-vi', NULL, '/icons/keyboard.svg', 4, NULL),
('Thiết bị mạng', 'thiet-bi-mang', NULL, '/icons/network.svg', 5, NULL),
('PC nguyên bộ', 'pc-nguyen-bo', NULL, '/icons/desktop.svg', 6, NULL);

-- Sub-categories for "Linh kiện PC" (id=1)
INSERT INTO categories (name, slug, parent_id, icon_url, sort_order, spec_template) VALUES
('CPU - Bộ vi xử lý', 'cpu', 1, NULL, 1,
 '{"fields": [
    {"key": "brand", "label": "Hãng", "type": "select", "options": ["Intel", "AMD"]},
    {"key": "model", "label": "Model", "type": "text"},
    {"key": "socket", "label": "Socket", "type": "select", "options": ["LGA 1700", "LGA 1851", "AM4", "AM5"]},
    {"key": "cores", "label": "Số nhân", "type": "number"},
    {"key": "threads", "label": "Số luồng", "type": "number"},
    {"key": "base_clock", "label": "Xung cơ bản (GHz)", "type": "number"},
    {"key": "boost_clock", "label": "Xung boost (GHz)", "type": "number"},
    {"key": "tdp", "label": "TDP (W)", "type": "number"},
    {"key": "integrated_gpu", "label": "GPU tích hợp", "type": "boolean"}
  ]}'::jsonb),

('Mainboard - Bo mạch chủ', 'mainboard', 1, NULL, 2,
 '{"fields": [
    {"key": "brand", "label": "Hãng", "type": "select", "options": ["ASUS", "MSI", "Gigabyte", "ASRock"]},
    {"key": "model", "label": "Model", "type": "text"},
    {"key": "socket", "label": "Socket", "type": "select", "options": ["LGA 1700", "LGA 1851", "AM4", "AM5"]},
    {"key": "chipset", "label": "Chipset", "type": "text"},
    {"key": "form_factor", "label": "Form Factor", "type": "select", "options": ["ATX", "Micro-ATX", "Mini-ITX", "E-ATX"]},
    {"key": "ram_type", "label": "Loại RAM", "type": "select", "options": ["DDR4", "DDR5"]},
    {"key": "ram_slots", "label": "Số khe RAM", "type": "number"},
    {"key": "max_ram", "label": "RAM tối đa (GB)", "type": "number"},
    {"key": "m2_slots", "label": "Số khe M.2", "type": "number"}
  ]}'::jsonb),

('VGA - Card đồ họa', 'vga', 1, NULL, 3,
 '{"fields": [
    {"key": "brand", "label": "Hãng sản xuất", "type": "select", "options": ["ASUS", "MSI", "Gigabyte", "EVGA", "Zotac", "Sapphire", "XFX", "PowerColor"]},
    {"key": "gpu_chip", "label": "GPU Chip", "type": "text"},
    {"key": "vram", "label": "VRAM (GB)", "type": "number"},
    {"key": "vram_type", "label": "Loại VRAM", "type": "select", "options": ["GDDR6", "GDDR6X"]},
    {"key": "tdp", "label": "TDP (W)", "type": "number"},
    {"key": "length_mm", "label": "Chiều dài (mm)", "type": "number"},
    {"key": "power_connector", "label": "Đầu nguồn phụ", "type": "text"}
  ]}'::jsonb),

('RAM - Bộ nhớ', 'ram', 1, NULL, 4,
 '{"fields": [
    {"key": "brand", "label": "Hãng", "type": "select", "options": ["Kingston", "Corsair", "G.Skill", "Crucial", "TeamGroup"]},
    {"key": "type", "label": "Loại", "type": "select", "options": ["DDR4", "DDR5"]},
    {"key": "capacity", "label": "Dung lượng (GB)", "type": "number"},
    {"key": "speed", "label": "Tốc độ (MHz)", "type": "number"},
    {"key": "kit", "label": "Số thanh", "type": "select", "options": ["1x", "2x", "4x"]},
    {"key": "cas_latency", "label": "CAS Latency", "type": "text"}
  ]}'::jsonb),

('Ổ cứng - Lưu trữ', 'storage', 1, NULL, 5,
 '{"fields": [
    {"key": "brand", "label": "Hãng", "type": "select", "options": ["Samsung", "WD", "Seagate", "Kingston", "Crucial"]},
    {"key": "type", "label": "Loại", "type": "select", "options": ["SSD NVMe M.2", "SSD SATA 2.5\"", "HDD 3.5\"", "HDD 2.5\""]},
    {"key": "capacity", "label": "Dung lượng", "type": "text"},
    {"key": "read_speed", "label": "Tốc độ đọc (MB/s)", "type": "number"},
    {"key": "write_speed", "label": "Tốc độ ghi (MB/s)", "type": "number"},
    {"key": "interface", "label": "Giao tiếp", "type": "select", "options": ["PCIe 4.0 x4", "PCIe 5.0 x4", "SATA III"]}
  ]}'::jsonb),

('PSU - Nguồn máy tính', 'psu', 1, NULL, 6,
 '{"fields": [
    {"key": "brand", "label": "Hãng", "type": "select", "options": ["Corsair", "Seasonic", "EVGA", "Cooler Master", "be quiet!"]},
    {"key": "wattage", "label": "Công suất (W)", "type": "number"},
    {"key": "efficiency", "label": "Hiệu suất", "type": "select", "options": ["80+ Bronze", "80+ Silver", "80+ Gold", "80+ Platinum", "80+ Titanium"]},
    {"key": "modular", "label": "Module", "type": "select", "options": ["Full Modular", "Semi Modular", "Non Modular"]},
    {"key": "form_factor", "label": "Form Factor", "type": "select", "options": ["ATX", "SFX", "SFX-L"]}
  ]}'::jsonb),

('Case - Vỏ máy tính', 'case-vo-may-tinh', 1, NULL, 7,
 '{"fields": [
    {"key": "brand", "label": "Hãng", "type": "select", "options": ["NZXT", "Corsair", "Lian Li", "Fractal Design", "Cooler Master"]},
    {"key": "form_factor", "label": "Hỗ trợ", "type": "select", "options": ["ATX", "Micro-ATX", "Mini-ITX", "E-ATX"]},
    {"key": "material", "label": "Chất liệu", "type": "text"},
    {"key": "side_panel", "label": "Panel hông", "type": "select", "options": ["Kính cường lực", "Acrylic", "Thép"]},
    {"key": "max_gpu_length", "label": "Chiều dài VGA tối đa (mm)", "type": "number"},
    {"key": "max_cpu_cooler_height", "label": "Chiều cao tản CPU tối đa (mm)", "type": "number"}
  ]}'::jsonb),

('Tản nhiệt CPU', 'tan-nhiet-cpu', 1, NULL, 8,
 '{"fields": [
    {"key": "brand", "label": "Hãng", "type": "select", "options": ["Noctua", "be quiet!", "Cooler Master", "Deepcool", "NZXT", "Corsair"]},
    {"key": "type", "label": "Loại", "type": "select", "options": ["Tản khí (Air)", "Tản nước AIO 120mm", "Tản nước AIO 240mm", "Tản nước AIO 360mm"]},
    {"key": "socket_support", "label": "Socket hỗ trợ", "type": "text"},
    {"key": "tdp_support", "label": "TDP hỗ trợ (W)", "type": "number"},
    {"key": "height_mm", "label": "Chiều cao (mm)", "type": "number"}
  ]}'::jsonb);

-- Sub-categories for "Thiết bị ngoại vi" (id=4)
INSERT INTO categories (name, slug, parent_id, icon_url, sort_order, spec_template) VALUES
('Bàn phím', 'ban-phim', 4, NULL, 1, NULL),
('Chuột', 'chuot', 4, NULL, 2, NULL),
('Tai nghe', 'tai-nghe', 4, NULL, 3, NULL),
('Loa', 'loa', 4, NULL, 4, NULL),
('Webcam', 'webcam', 4, NULL, 5, NULL);
