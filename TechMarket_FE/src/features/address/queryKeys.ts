export const addressQueryKeys = {
  all: ['address'] as const,
  provinces: () => ['address', 'provinces'] as const,
  province: (provinceCode: string | number) =>
    ['address', 'province', String(provinceCode)] as const,
  mine: (userId: string) => ['address', 'mine', userId] as const,
};
