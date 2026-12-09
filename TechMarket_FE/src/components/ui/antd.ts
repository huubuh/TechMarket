/**
 * Ant Design entry point for feature code.
 *
 * Keeping the dependency behind this module lets us tune or replace a
 * component without spreading AntD imports across every page. Global visual
 * tokens are configured in `src/app/antdTheme.ts`.
 */
import "dayjs/locale/vi";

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
  message,
} from "antd";
export { default as datePickerViVN } from "antd/es/date-picker/locale/vi_VN";

export type { TableColumnsType, TreeProps } from "antd";
