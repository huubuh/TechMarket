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
  laptop: [{ key: 'cpu' }, { key: 'ram' }, { key: 'storage' }],
  'man-hinh': [{ key: 'screen_size' }, { key: 'panel_type' }, { key: 'resolution' }, { key: 'refresh_rate' }],
  'ban-phim': [{ key: 'layout' }, { key: 'switch_type' }, { key: 'connection' }],
  chuot: [{ key: 'connection' }, { key: 'dpi', unit: ' DPI' }],
  'tai-nghe': [{ key: 'design' }, { key: 'connection' }],
  'pc-nguyen-bo': [{ key: 'cpu' }, { key: 'vga' }, { key: 'ram' }],
  'thiet-bi-mang': [{ key: 'type' }, { key: 'standard' }],
};
