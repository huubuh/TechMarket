/**
 * Ant Design entry point for feature code.
 *
 * Keeping the dependency behind this module lets us tune or replace a
 * component without spreading AntD imports across every page. Global visual
 * tokens are configured in `src/app/antdTheme.ts`.
 */
export {
  Button,
  Drawer,
  Dropdown,
  Input,
  Modal,
  Progress,
  Segmented,
  Select,
  Skeleton,
  Table,
  Tabs,
  Tree,
  message,
} from "antd";

export type { TableColumnsType, TreeProps } from "antd";
