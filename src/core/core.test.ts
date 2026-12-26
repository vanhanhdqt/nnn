import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeFileBuffer, maskSensitiveValue } from './fileAnalyzer.ts';
import {
  calculateServiceQuote,
  formatVnd,
  validateDomainOrUrl,
  validateEmail,
  validateVietnamesePhone,
} from './pricingEngine.ts';
import { buildProjectReportMarkdown } from './reportBuilder.ts';
import { createInitialSeedState } from './seedData.ts';
import { ServiceType, SeverityLevel } from './types.ts';
import { evaluateWebsitePosture } from './websitePosture.ts';

test('pricingEngine calculates VND quote, retest, express SLA, and positive margin', () => {
  const quote = calculateServiceQuote({
    serviceType: ServiceType.WebsiteAssessment,
    assetCount: 2,
    includeRetest: true,
    expressDelivery: true,
    monthlyRetainer: false,
  });

  // Base 8.5M + 1 extra 3.2M = 11.7M; retest 20% = 2.34M; express 25% = 2.925M -> 16.965M
  assert.equal(quote.basePriceVnd, 8500000);
  assert.equal(quote.extraAssetsVnd, 3200000);
  assert.equal(quote.retestVnd, 2340000);
  assert.equal(quote.expressSurchargeVnd, 2925000);
  assert.equal(quote.totalPriceVnd, 16965000);
  assert.equal(quote.slaDays, 3);
  assert.ok(quote.projectedMarginPercent > 30);
  assert.equal(formatVnd(1490000), '1.490.000₫');
});

test('Vietnamese phone, email, and domain validators work strictly', () => {
  assert.equal(validateVietnamesePhone('0901234567'), true);
  assert.equal(validateVietnamesePhone('+84 912 345 678'), true);
  assert.equal(validateVietnamesePhone('12345'), false);

  assert.equal(validateEmail('khachhang@congty.vn'), true);
  assert.equal(validateEmail('khong-hop-le'), false);

  assert.equal(validateDomainOrUrl('https://portal.doanhnghiep.vn/login'), 'portal.doanhnghiep.vn');
  assert.equal(validateDomainOrUrl('not a domain'), null);
});

test('fileAnalyzer detects disguised PE executable inside .pdf extension', () => {
  const fakePdfBytes = Buffer.concat([Buffer.from([0x4d, 0x5a, 0x90, 0x00]), Buffer.from('This program cannot be run in DOS mode')]);
  const res = analyzeFileBuffer({
    fileName: 'hoa_don_thang_12.pdf',
    bytes: fakePdfBytes,
    consentAcceptedAt: '2026-12-02T10:00:00+07:00',
  });

  assert.equal(res.extensionMismatch, true);
  assert.equal(res.maxSeverity, SeverityLevel.Critical);
  assert.ok(res.findings.some((f) => f.title.includes('thực thi nhị phân')));
});

test('fileAnalyzer masks API keys and Vietnamese phone numbers in evidence', () => {
  const secretRaw = 'sk-proj1234567890ABCDEFGH';
  const masked = maskSensitiveValue(secretRaw);
  assert.ok(!masked.includes('1234567890'));

  const payload = Buffer.from(
    `Cấu hình API:\nOPENAI_KEY=${secretRaw}\nHotline: 0912345678\nLink: https://example.vn/docs`,
    'utf8'
  );
  const res = analyzeFileBuffer({
    fileName: 'cau_hinh.txt',
    bytes: payload,
    consentAcceptedAt: '2026-12-02T10:00:00+07:00',
  });

  assert.equal(res.maxSeverity, SeverityLevel.Critical);
  const allEvidence = res.findings.map((f) => f.sanitizedEvidence).join(' ');
  assert.ok(!allEvidence.includes(secretRaw), 'Plaintext secret must never appear in evidence');
  assert.ok(!allEvidence.includes('0912345678'), 'Plaintext phone must be masked in evidence');
});

test('fileAnalyzer detects Office macro indicator in .docm archive', () => {
  const docmBytes = Buffer.concat([
    Buffer.from([0x50, 0x4b, 0x03, 0x04]),
    Buffer.from('word/document.xml word/vbaProject.bin', 'utf8'),
  ]);
  const res = analyzeFileBuffer({
    fileName: 'bao_gia.docm',
    bytes: docmBytes,
    consentAcceptedAt: '2026-12-02T10:00:00+07:00',
  });

  assert.equal(res.extensionMismatch, false);
  assert.equal(res.maxSeverity, SeverityLevel.High);
  assert.ok(res.findings.some((f) => f.title.includes('Macro / VBA')));
});

test('websitePosture flags missing security headers, insecure cookies, and server version disclosure', () => {
  const res = evaluateWebsitePosture({
    domain: 'app.khachhang.vn',
    httpsSupported: true,
    redirectsToHttps: false,
    statusCode: 200,
    responseTimeMs: 110,
    securityTxtFound: false,
    headers: {
      server: 'Apache/2.4.52 (Ubuntu)',
      'set-cookie': 'sid=abc123; Path=/',
    },
  });

  assert.ok(res.findings.some((f) => f.title.includes('HTTP (80) chưa tự động chuyển hướng')));
  assert.ok(res.findings.some((f) => f.title.includes('HSTS')));
  assert.ok(res.findings.some((f) => f.title.includes('HttpOnly')));
  assert.ok(res.findings.some((f) => f.title.includes('tiết lộ chi tiết phiên bản')));
});

test('reportBuilder produces structured Vietnamese Markdown report with disclaimer', () => {
  const seed = createInitialSeedState();
  const md = buildProjectReportMarkdown(seed.projects[0]);
  assert.ok(md.includes('BÁO CÁO ĐÁNH GIÁ BẢO MẬT'));
  assert.ok(md.includes('Không có hệ thống nào được tuyên bố "an toàn tuyệt đối"'));
  assert.ok(md.includes('SAO-01'));
});
