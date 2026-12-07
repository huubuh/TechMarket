/**
 * Ant Design entry point for feature code.
 *
 * Keeping the dependency behind this module lets us tune or replace a
 * component without spreading AntD imports across every page. Global visual
 * tokens are configured in `src/app/antdTheme.ts`.
 */
import "dayjs/locale/vi";
import { message as antdMessage } from "antd";
import type { MessageType } from "antd/es/message/interface";

// Giới hạn tối đa 3 toast lỗi/cảnh báo hiển thị cùng lúc
antdMessage.config({
  maxCount: 3,
  duration: 2.5,
});

// Tắt toàn bộ toast thông báo thành công/thông tin để tránh gây rối mắt khi thao tác bình thường;
// chỉ giữ lại toast error/warning khi thực sự có lỗi cần người dùng chú ý.
const noopToast = (): MessageType => {
  const fn = (() => undefined) as MessageType;
  fn.then = (resolve) => Promise.resolve(true).then(resolve);
  return fn;
};

const message: typeof antdMessage = {
  ...antdMessage,
  success: noopToast as typeof antdMessage.success,
  info: noopToast as typeof antdMessage.info,
};

export {
  Button,
  DatePicker,
  Drawer,
  Dropdown,
  Input,
  Modal,
  Progress,
  Segmented,
  Select,
  Skeleton,
  Slider,
  Table,
  Tabs,
  Tree,
} from "antd";
export { message };
export { default as datePickerViVN } from "antd/es/date-picker/locale/vi_VN";

export type { TableColumnsType, TreeProps } from "antd";
