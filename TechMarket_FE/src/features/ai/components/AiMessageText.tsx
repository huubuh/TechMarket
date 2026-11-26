import type { ReactNode } from "react";
import Link from "@/components/ui/Link";

const INLINE = /(\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\([^)\s]+\))/g;
const LINK = /^\[([^\]]+)\]\(([^)\s]+)\)$/;
const BULLET = /^\s*[-*•]\s+/;
const TABLE_ROW = /^\s*\|.*\|\s*$/;
const TABLE_RULE = /^\s*\|(\s*:?-{3,}:?\s*\|)+\s*$/;

function tableCells(line: string): string[] {
  return line.trim().replace(/^\||\|$/g, "").split("|").map((cell) => cell.trim());
}

// Chữ đậm, chữ nghiêng và liên kết trong một dòng.
function renderInline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, index) => {
    if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index} className="font-semibold">{part.slice(2, -2)}</strong>;
    }
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    const link = LINK.exec(part);
    if (!link) return part;
    const [, label, href] = link;
    const external = /^https?:\/\//.test(href);
    // Chỉ nhận đường dẫn trong trang hoặc http(s), còn lại hiện như chữ thường.
    if (!external && (!href.startsWith("/") || href.startsWith("//"))) return label;
    return (
      <Link
        key={index}
        href={href}
        className="font-medium underline underline-offset-2"
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {label}
      </Link>
    );
  });
}

// Hiển thị câu trả lời của trợ lý: đoạn văn, gạch đầu dòng, bảng so sánh và định dạng đơn giản.
export default function AiMessageText({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let bullets: string[] = [];
  let table: string[] = [];

  // Dòng đầu là tên các món, cột đầu là tên thông số.
  const flushTable = () => {
    if (table.length === 0) return;
    const [head, ...body] = table.filter((line) => !TABLE_RULE.test(line)).map(tableCells);
    if (!head) {
      table = [];
      return;
    }
    blocks.push(
      <div key={blocks.length} className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="bg-slate-50 text-slate-700">
            <tr>
              {head.map((cell, index) => (
                <th key={index} scope="col" className="px-2.5 py-1.5 font-semibold">{renderInline(cell)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {body.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-t border-slate-100">
                {row.map((cell, index) => index === 0 ? (
                  <th key={index} scope="row" className="whitespace-nowrap px-2.5 py-1.5 font-medium text-slate-600">
                    {renderInline(cell)}
                  </th>
                ) : (
                  <td key={index} className="px-2.5 py-1.5 text-slate-800">{renderInline(cell)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>,
    );
    table = [];
  };

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    const lines = paragraph;
    blocks.push(
      <p key={blocks.length}>
        {lines.map((line, index) => (
          <span key={index}>
            {renderInline(line)}
            {index < lines.length - 1 && <br />}
          </span>
        ))}
      </p>,
    );
    paragraph = [];
  };
  const flushBullets = () => {
    if (bullets.length === 0) return;
    const items = bullets;
    blocks.push(
      <ul key={blocks.length} className="list-disc space-y-1 pl-5">
        {items.map((item, index) => <li key={index}>{renderInline(item)}</li>)}
      </ul>,
    );
    bullets = [];
  };

  for (const line of text.split("\n")) {
    if (TABLE_ROW.test(line)) {
      flushParagraph();
      flushBullets();
      table.push(line);
      continue;
    }
    flushTable();
    if (BULLET.test(line)) {
      flushParagraph();
      bullets.push(line.replace(BULLET, ""));
    } else if (line.trim() === "") {
      flushParagraph();
      flushBullets();
    } else {
      flushBullets();
      paragraph.push(line);
    }
  }
  flushParagraph();
  flushBullets();
  flushTable();

  return <div className="space-y-2">{blocks}</div>;
}
