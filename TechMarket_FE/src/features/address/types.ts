export interface Ward {
  code: number;
  name: string;
  province_code?: number;
}

export interface Province {
  code: number;
  name: string;
  wards?: Ward[];
}

export interface ProvinceOption {
  code: string;
  name: string;
}
