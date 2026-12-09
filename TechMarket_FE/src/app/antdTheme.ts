import type { ThemeConfig } from "antd";

const cssToken = (name: string, fallback: string) => {
  if (typeof document === "undefined") return fallback;
  return (
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
    fallback
  );
};

/**
 * Ant Design is kept for data-heavy and admin flows, but its tokens come from
 * the same semantic CSS variables as the Tailwind/Radix primitives.
 */
export function createAntdTheme(): ThemeConfig {
  const primary = cssToken("--tm-primary", "#0f172a");
  const primaryHover = cssToken("--tm-primary-light", "#1e293b");
  const primaryActive = cssToken("--tm-primary-dark", "#020617");
  const page = cssToken("--tm-page", "#f8fafc");
  const surface = cssToken("--tm-surface", "#ffffff");
  const text = cssToken("--tm-text", "#0f172a");
  const textRegular = cssToken("--tm-text-regular", "#334155");
  const muted = cssToken("--tm-text-muted", "#94a3b8");
  const border = cssToken("--tm-border", "#e2e8f0");
  const borderLight = cssToken("--tm-border-light", "#f1f5f9");
  const focusRing = cssToken("--tm-focus-ring", "rgb(15 23 42 / 0.14)");
  const shadowSm = cssToken(
    "--shadow-sm",
    "0 1px 3px rgb(15 23 42 / 0.06), 0 1px 2px rgb(15 23 42 / 0.04)",
  );
  const shadowLg = cssToken(
    "--shadow-lg",
    "0 10px 15px -3px rgb(15 23 42 / 0.08), 0 4px 6px -4px rgb(15 23 42 / 0.04)",
  );
  const shadowXl = cssToken(
    "--shadow-xl",
    "0 20px 25px -5px rgb(15 23 42 / 0.1), 0 8px 10px -6px rgb(15 23 42 / 0.05)",
  );

  return {
    token: {
      colorPrimary: primary,
      colorPrimaryHover: primaryHover,
      colorPrimaryActive: primaryActive,
      colorBgLayout: page,
      colorBgContainer: surface,
      colorBgElevated: surface,
      colorText: textRegular,
      colorTextHeading: text,
      colorTextSecondary: muted,
      colorTextPlaceholder: muted,
      colorBorder: border,
      colorBorderSecondary: borderLight,
      colorFillAlter: page,
      colorFillSecondary: page,
      fontFamily:
        '"Plus Jakarta Sans", Inter, ui-sans-serif, system-ui, sans-serif',
      fontSize: 14,
      borderRadius: 12,
      borderRadiusLG: 16,
      borderRadiusSM: 8,
      controlHeight: 40,
      controlHeightSM: 36,
      controlHeightLG: 44,
      lineWidth: 1,
      boxShadow: shadowSm,
      boxShadowSecondary: shadowLg,
    },
    components: {
      Button: {
        borderRadius: 12,
        borderRadiusLG: 16,
        borderRadiusSM: 8,
        primaryShadow: "none",
        defaultShadow: "none",
        defaultBorderColor: border,
        defaultColor: textRegular,
        defaultHoverBg: page,
        defaultHoverBorderColor: primaryHover,
        defaultHoverColor: text,
      },
      Input: {
        activeBorderColor: primary,
        hoverBorderColor: primaryHover,
        activeShadow: `0 0 0 3px ${focusRing}`,
        borderRadius: 12,
        borderRadiusLG: 16,
        borderRadiusSM: 8,
      },
      Select: {
        activeBorderColor: primary,
        hoverBorderColor: primaryHover,
        activeOutlineColor: focusRing,
        optionSelectedBg: page,
        optionActiveBg: page,
        controlItemBgActiveHover: borderLight,
        borderRadius: 12,
        borderRadiusLG: 16,
        borderRadiusSM: 8,
      },
      Modal: {
        contentBg: surface,
        headerBg: surface,
        footerBg: surface,
        borderRadiusLG: 24,
        boxShadow: shadowXl,
      },
      Table: {
        headerBg: page,
        headerColor: text,
        rowHoverBg: page,
        borderColor: borderLight,
        headerBorderRadius: 12,
        cellPaddingBlock: 12,
        cellPaddingInline: 16,
      },
      Tabs: {
        itemColor: muted,
        itemHoverColor: textRegular,
        itemSelectedColor: primary,
        itemActiveColor: primary,
        inkBarColor: primary,
      },
      Card: {
        borderRadiusLG: 24,
        boxShadowTertiary: shadowSm,
      },
    },
  };
}
