import {
  BarChart3,
  Package,
  PlusCircle,
  Settings,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react";

export interface SellerCenterNavItem {
  path: string;
  label: string;
  title: string;
  icon: LucideIcon;
  end?: boolean;
}

export const sellerCenterNavigation: SellerCenterNavItem[] = [
  {
    path: "/seller-center",
    label: "Tổng quan & Doanh thu",
    title: "Tổng quan doanh thu cửa hàng",
    icon: BarChart3,
    end: true,
  },
  {
    path: "/seller-center/listings",
    label: "Sản phẩm cửa hàng",
    title: "Quản lý sản phẩm cửa hàng",
    icon: Package,
    end: true,
  },
  {
    path: "/seller-center/listings/create",
    label: "Đăng sản phẩm mới",
    title: "Đăng sản phẩm cửa hàng",
    icon: PlusCircle,
    end: true,
  },
  {
    path: "/seller-center/orders",
    label: "Đơn bán cửa hàng",
    title: "Quản lý đơn bán cửa hàng",
    icon: ShoppingBag,
    end: true,
  },
  {
    path: "/seller-center/profile",
    label: "Hồ sơ cửa hàng",
    title: "Cài đặt hồ sơ cửa hàng",
    icon: Settings,
    end: true,
  },
];
