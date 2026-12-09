interface SpecHighlight {
  key: string;
  // Đơn vị thêm vào khi giá trị là số.
  unit?: string;
}

// Thông số chính hiện trên thẻ tin, theo từng danh mục.
export const SPEC_HIGHLIGHTS: Record<string, SpecHighlight[]> = {
  cpu: [{ key: 'model' }, { key: 'socket' }, { key: 'cores', unit: ' nhân' }],
  mainboard: [{ key: 'chipset' }, { key: 'socket' }, { key: 'form_factor' }],
  vga: [{ key: 'gpu_chip' }, { key: 'vram', unit: 'GB' }, { key: 'vram_type' }],
  ram: [{ key: 'type' }, { key: 'capacity', unit: 'GB' }, { key: 'speed', unit: 'MHz' }],
  psu: [{ key: 'wattage', unit: 'W' }, { key: 'efficiency' }, { key: 'modular' }],
  storage: [{ key: 'type' }, { key: 'capacity' }],
  'case-vo-may-tinh': [{ key: 'form_factor' }, { key: 'side_panel' }],
  'tan-nhiet-cpu': [{ key: 'type' }, { key: 'tdp_support', unit: 'W' }],
  'man-hinh': [{ key: 'screen_size' }, { key: 'panel_type' }, { key: 'resolution' }, { key: 'refresh_rate' }],
  'ban-phim': [{ key: 'layout' }, { key: 'switch_type' }, { key: 'connection' }],
  chuot: [{ key: 'connection' }, { key: 'dpi', unit: ' DPI' }],
  'tai-nghe': [{ key: 'design' }, { key: 'connection' }],
  'thiet-bi-mang': [{ key: 'type' }, { key: 'standard' }],
  'laptop-gaming': [{ key: 'gpu' }, { key: 'refresh_rate' }, { key: 'ram' }],
  'laptop-van-phong': [{ key: 'cpu_tier' }, { key: 'ram' }, { key: 'storage' }],
  'laptop-sinh-vien': [{ key: 'cpu_tier' }, { key: 'ram' }, { key: 'display_size' }],
  'laptop-mong-nhe': [{ key: 'weight_class' }, { key: 'battery_life' }, { key: 'cpu_tier' }],
  'laptop-do-hoa': [{ key: 'gpu' }, { key: 'ram' }, { key: 'resolution' }],
  macbook: [{ key: 'line' }, { key: 'chip' }, { key: 'ram' }, { key: 'storage' }],
  'pc-gaming': [{ key: 'gpu' }, { key: 'cpu_tier' }, { key: 'ram' }],
  'pc-van-phong': [{ key: 'cpu_tier' }, { key: 'ram' }, { key: 'storage' }],
  'pc-do-hoa': [{ key: 'gpu' }, { key: 'cpu_tier' }, { key: 'ram' }],
  'mini-pc': [{ key: 'cpu_tier' }, { key: 'ram' }, { key: 'storage' }],
  'pc-all-in-one': [{ key: 'screen_size' }, { key: 'cpu_tier' }, { key: 'ram' }],
};
