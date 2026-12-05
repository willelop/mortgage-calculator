/** Serialize a 2-D table as CSV text (Excel-friendly: UTF-8 BOM, ; separator
 *  so de-DE Excel opens it without import dialogs, CRLF line endings).
 *  Pure — downloadCsv() prepends the download plumbing around this. */
export function toCsv(headers: string[], rows: (string | number)[][]): string {
  const esc = (v: string | number): string => {
    const s = String(v);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers, ...rows].map((r) => r.map(esc).join(';'));
  return '\ufeff' + lines.join('\r\n');
}

/** Download a 2-D table as a CSV file. */
export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const blob = new Blob([toCsv(headers, rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Delay revocation so mobile Safari has time to initiate the blob download.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
