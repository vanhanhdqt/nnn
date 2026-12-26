export interface SampleFileTemplate {
  id: string;
  label: string;
  description: string;
  fileName: string;
  contentBase64: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function textToBase64(text: string): string {
  return bytesToBase64(new TextEncoder().encode(text));
}

function makeDocmBytes(): Uint8Array {
  const header = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
  const body = new TextEncoder().encode(
    ' [Content_Types].xml word/document.xml word/vbaProject.bin <dc:creator>ketoan01</dc:creator> http://203.113.140.25/update.ps1'
  );
  const combined = new Uint8Array(header.length + body.length);
  combined.set(header, 0);
  combined.set(body, header.length);
  return combined;
}

export const SAMPLE_FILE_TEMPLATES: SampleFileTemplate[] = [
  {
    id: 'sample-pdf-leak',
    label: 'Tài liệu API nội bộ (.pdf)',
    description: 'PDF có /OpenAction, đường dẫn nội bộ và chuỗi Bearer token',
    fileName: 'tai_lieu_tich_hop_api_v2.pdf',
    contentBase64: textToBase64(
      '%PDF-1.7\n1 0 obj\n<< /Type /Catalog /OpenAction << /S /JavaScript /JS (app.alert("check")) >> >>\nendobj\n/Author (nguyen.minh)\nC:\\Users\\nguyen.minh\\Documents\\DuAnMoi\nAuthorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.sampletoken12345\nLiên hệ kỹ thuật: 0901234567 · dev@saomaisoft.vn\nhttps://api-staging.saomaisoft.vn/v2/orders\n%%EOF'
    ),
  },
  {
    id: 'sample-docm-macro',
    label: 'Hợp đồng giả mạo có Macro (.docm)',
    description: 'Gói OOXML chứa vbaProject.bin và liên kết IP trực tiếp',
    fileName: 'hop_dong_dich_vu_2026.docm',
    contentBase64: bytesToBase64(makeDocmBytes()),
  },
  {
    id: 'sample-csv-clean',
    label: 'Bảng đối soát chuẩn (.csv)',
    description: 'Tệp CSV sạch đúng định dạng, không chứa secret hoặc macro',
    fileName: 'bang_doi_soat_thang_11.csv',
    contentBase64: textToBase64(
      'ma_don,ngay_giao_dich,gia_tri_vnd,trang_thai\nORD-1024,28/11/2026,8500000,Hoan_tat\nORD-1025,29/11/2026,1490000,Cho_duyet\n'
    ),
  },
];
