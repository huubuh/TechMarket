import {
  FolderTree,
  LayoutDashboard,
  MessageCircle,
  Package,
  ShieldAlert,
  Store,
  Undo2,
  Users,
} from "lucide-react";

export const adminNavigation = [
  {
    path: "/admin",
    label: "Tổng quan",
    description: "Theo dõi hoạt động và các chỉ số của TechMarket.",
    icon: LayoutDashboard,
  },
  {
    path: "/admin/users",
    label: "Người dùng",
    description: "Quản lý tài khoản, vai trò và trạng thái xác thực.",
    icon: Users,
  },
  {
    path: "/admin/sellers",
    label: "Cửa hàng",
    description: "Quản lý cửa hàng, gửi cảnh cáo vi phạm, khóa/mở khóa và duyệt hồ sơ mở shop.",
    icon: Store,
  },
  {
    path: "/admin/listings",
    label: "Tin đăng",
    description:
      "Theo dõi và kiểm duyệt các tin đang hiển thị trên TechMarket.",
    icon: Package,
  },
  {
    path: "/admin/categories",
    label: "Danh mục",
    description: "Tổ chức danh mục và cấu hình thông số sản phẩm.",
    icon: FolderTree,
  },
  {
    path: "/admin/community",
    label: "Cộng đồng",
    description: "Quản lý chuyên mục và kiểm duyệt nội dung thảo luận.",
    icon: MessageCircle,
  },
  {
    path: "/admin/refunds",
    label: "Hoàn tiền",
    description: "Xác nhận hoàn tiền cho đơn đã thanh toán bị hủy.",
    icon: Undo2,
  },
  {
    path: "/admin/reports",
    label: "Báo cáo",
    description: "Tiếp nhận và xử lý báo cáo vi phạm từ người dùng.",
    icon: ShieldAlert,
  },
] as const;
