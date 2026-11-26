interface SpecHighlight {
  key: string;
  // Đơn vị thêm vào khi giá trị là số.
  unit?: string;
}

// Thông số chính hiện trên thẻ tin, theo từng danh mục.
const MACHINE_HIGHLIGHTS: SpecHighlight[] = [
  { key: 'cpu_tier' },
  { key: 'gpu' },
  { key: 'ram' },
  { key: 'storage' },
];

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
  'laptop-gaming': MACHINE_HIGHLIGHTS,
  'laptop-van-phong': MACHINE_HIGHLIGHTS,
  'laptop-sinh-vien': MACHINE_HIGHLIGHTS,
  'laptop-mong-nhe': MACHINE_HIGHLIGHTS,
  'laptop-do-hoa': MACHINE_HIGHLIGHTS,
  macbook: [{ key: 'chip' }, { key: 'ram' }, { key: 'storage' }],
  'pc-gaming': MACHINE_HIGHLIGHTS,
  'pc-van-phong': MACHINE_HIGHLIGHTS,
  'pc-do-hoa': MACHINE_HIGHLIGHTS,
  'mini-pc': MACHINE_HIGHLIGHTS,
  'pc-all-in-one': MACHINE_HIGHLIGHTS,
};
