export interface CsvSection {
  title?: string;
  headers: string[];
  rows: Array<Array<string | number | null | undefined>>;
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let text = String(value);
  // Chống CSV formula injection khi mở bằng Excel
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** Xuất nhiều bảng dữ liệu thành 1 file CSV chuẩn UTF-8 BOM (mở tiếng Việt chuẩn trong Excel). */
export function downloadCsv(filename: string, sections: CsvSection[]) {
  const lines: string[] = [];

  sections.forEach((section, index) => {
    if (index > 0) lines.push('');
    if (section.title) {
      lines.push(escapeCsvCell(section.title));
    }
    lines.push(section.headers.map(escapeCsvCell).join(','));
    for (const row of section.rows) {
      lines.push(row.map(escapeCsvCell).join(','));
    }
  });

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
