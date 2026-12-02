import { NuDisbursementRecord } from '../types';

/**
 * Normalize article title for reliable duplicate comparison across Excel imports,
 * manual edits, and cross-browser cache records (strips spaces, punctuation, non-breaking hyphens, etc.).
 */
export function normalizeNuArticleKey(title?: string | null): string {
  if (!title) return '';
  return String(title)
    .toLowerCase()
    .replace(/[^a-z0-9\u0E00-\u0E7F]/g, '');
}

export function normalizeFacultyTrackingKey(trackingNo?: string | null): string {
  if (!trackingNo) return '';
  return String(trackingNo).trim().toUpperCase();
}

/**
 * Compact deterministic hash (FNV-1a 32-bit) for generating repeatable IDs when no Faculty trackingNo exists.
 */
function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Build a deterministic, repeatable ID for NU disbursement records so saving or importing
 * from multiple browsers/days never creates duplicate timestamp-based rows.
 */
export function buildDeterministicNuRecordId(
  fiscalYear?: number | null,
  matchedFacultyTrackingNo?: string | null,
  articleTitle?: string | null
): string {
  const fy = Number(fiscalYear) || 2570;
  const cleanTracking = normalizeFacultyTrackingKey(matchedFacultyTrackingNo).replace(/[^A-Z0-9-]/g, '');
  if (cleanTracking) {
    return `nu-fac-${cleanTracking}`;
  }
  const cleanTitle = normalizeNuArticleKey(articleTitle);
  if (cleanTitle) {
    return `nu-art-${fy}-${fnv1aHex(`${fy}:${cleanTitle}`)}`;
  }
  return `nu-rec-${fy}-${Date.now()}`;
}

/**
 * Rank NU disbursement progression status so smart deduplication always preserves the furthest workflow stage.
 */
export function getNuStatusRank(status?: string | null, isNuPaidConfirmed?: boolean | number | null): number {
  const s = String(status || '').trim();
  if (Boolean(isNuPaidConfirmed) || s.includes('จ่ายเงินแล้ว')) return 5;
  if (s.includes('ส่งการเงินรวมศูนย์')) return 4;
  if (s.includes('อนุมัติแล้ว')) return 3;
  if (s.includes('จัดส่งเอกสาร') || s.includes('เข้าระบบ') || s.includes('อยู่ระหว่าง')) return 2;
  if (s.includes('ไม่อนุมัติ')) return 1;
  return 0; // 'ไม่เข้าเกณฑ์ มน.', 'ยังไม่ได้ยื่น', ''
}

/**
 * Determine whether two NU disbursement records represent the same claim within the same fiscal year.
 * Cross-fiscal-year carry-overs (e.g. FY 2568 vs FY 2569) intentionally remain separate.
 */
export function isSameNuDisbursementIdentity(
  a: Partial<NuDisbursementRecord>,
  b: Partial<NuDisbursementRecord>
): boolean {
  if (a.id && b.id && a.id === b.id) return true;

  const fyA = Number(a.fiscalYear) || 2570;
  const fyB = Number(b.fiscalYear) || 2570;
  if (fyA !== fyB) return false;

  const trackA = normalizeFacultyTrackingKey(a.matchedFacultyTrackingNo || a.facultyTrackingNo);
  const trackB = normalizeFacultyTrackingKey(b.matchedFacultyTrackingNo || b.facultyTrackingNo);
  if (trackA && trackB && trackA === trackB) {
    return true;
  }

  const titleA = normalizeNuArticleKey(a.articleTitle);
  const titleB = normalizeNuArticleKey(b.articleTitle);
  if (titleA.length >= 12 && titleA === titleB) {
    return true;
  }

  return false;
}

function pickValidEarliestDate(dateA?: string | null, dateB?: string | null): string {
  const cleanA = String(dateA || '').trim();
  const cleanB = String(dateB || '').trim();
  const validA = /^\d{4}-\d{2}-\d{2}$/.test(cleanA);
  const validB = /^\d{4}-\d{2}-\d{2}$/.test(cleanB);
  if (validA && validB) return cleanA <= cleanB ? cleanA : cleanB;
  if (validA) return cleanA;
  if (validB) return cleanB;
  return cleanA || cleanB || '';
}

function pickLatestDate(dateA?: string | null, dateB?: string | null): string {
  const cleanA = String(dateA || '').trim();
  const cleanB = String(dateB || '').trim();
  if (cleanA && cleanB) return cleanA >= cleanB ? cleanA : cleanB;
  return cleanA || cleanB || new Date().toISOString().split('T')[0];
}

function pickCanonicalId(idA: string, idB: string): string {
  const isAutoA = idA.startsWith('nu-auto-') || idA.startsWith('nu-import-');
  const isAutoB = idB.startsWith('nu-auto-') || idB.startsWith('nu-import-');
  if (!isAutoA && isAutoB) return idA;
  if (isAutoA && !isAutoB) return idB;
  // Both auto or both canonical: keep the older/smaller ID for stable references
  return idA <= idB ? idA : idB;
}

/**
 * Smart-merge two duplicate NU disbursement records without losing dates, voucher numbers, amounts, or advanced status.
 */
export function mergeDuplicateNuRecords(
  first: NuDisbursementRecord,
  second: NuDisbursementRecord
): NuDisbursementRecord {
  const rank1 = getNuStatusRank(first.status, first.isNuPaidConfirmed);
  const rank2 = getNuStatusRank(second.status, second.isNuPaidConfirmed);

  // Winner is higher status rank; on tie, prefer newer updatedAt
  const primary =
    rank2 > rank1 || (rank2 === rank1 && (second.updatedAt || '') > (first.updatedAt || ''))
      ? second
      : first;
  const secondary = primary === first ? second : first;

  const rewardAmount = Math.max(Number(primary.rewardAmount) || 0, Number(secondary.rewardAmount) || 0);
  const pageChargeAmount = Math.max(Number(primary.pageChargeAmount) || 0, Number(secondary.pageChargeAmount) || 0);
  const computedSum = rewardAmount + pageChargeAmount;
  const totalAmount =
    computedSum > 0
      ? computedSum
      : Math.max(Number(primary.totalAmount) || 0, Number(secondary.totalAmount) || 0);

  const facultyRewardAmount = Math.max(
    Number(primary.facultyRewardAmount) || 0,
    Number(secondary.facultyRewardAmount) || 0
  );
  const facultyPageChargeAmount = Math.max(
    Number(primary.facultyPageChargeAmount) || 0,
    Number(secondary.facultyPageChargeAmount) || 0
  );
  const computedFacSum = facultyRewardAmount + facultyPageChargeAmount;
  const facultyTotalAmount =
    computedFacSum > 0
      ? computedFacSum
      : Math.max(Number(primary.facultyTotalAmount) || 0, Number(secondary.facultyTotalAmount) || 0);

  const mergedNotes =
    primary.notes && secondary.notes && primary.notes !== secondary.notes
      ? `${primary.notes} | ${secondary.notes}`
      : primary.notes || secondary.notes;

  const isPaid =
    Boolean(primary.isNuPaidConfirmed) ||
    Boolean(secondary.isNuPaidConfirmed) ||
    String(primary.status || '').includes('จ่ายเงินแล้ว');

  return {
    ...secondary,
    ...primary,
    id: pickCanonicalId(first.id, second.id),
    researcherUserId: primary.researcherUserId || secondary.researcherUserId,
    researcherName: primary.researcherName || secondary.researcherName,
    articleTitle:
      (primary.articleTitle || '').length >= (secondary.articleTitle || '').length
        ? primary.articleTitle
        : secondary.articleTitle,
    department: primary.department || secondary.department || 'คณะแพทยศาสตร์',
    submissionDate: pickValidEarliestDate(first.submissionDate, second.submissionDate),
    claimType: primary.claimType || secondary.claimType || 'รางวัลการตีพิมพ์และ Page Charge',
    status: primary.status || secondary.status || 'อยู่ระหว่างการจัดส่งเอกสาร',
    approvedDate: primary.approvedDate || secondary.approvedDate,
    paymentDate: primary.paymentDate || secondary.paymentDate,
    rewardAmount,
    pageChargeAmount,
    totalAmount,
    fiscalYear: Number(primary.fiscalYear || secondary.fiscalYear) || 2570,
    matchedFacultyTrackingNo: primary.matchedFacultyTrackingNo || secondary.matchedFacultyTrackingNo,
    facultyTrackingNo: primary.facultyTrackingNo || secondary.facultyTrackingNo,
    facultyStatus:
      primary.facultyStatus === 'paid' || secondary.facultyStatus === 'paid'
        ? 'paid'
        : primary.facultyStatus || secondary.facultyStatus,
    disbursementVoucherNo: primary.disbursementVoucherNo || secondary.disbursementVoucherNo,
    facultyPaymentDate: primary.facultyPaymentDate || secondary.facultyPaymentDate,
    facultyRewardAmount,
    facultyPageChargeAmount,
    facultyTotalAmount,
    nuDisbursementVoucherNo: primary.nuDisbursementVoucherNo || secondary.nuDisbursementVoucherNo,
    isNuPaidConfirmed: isPaid,
    fileDownloadUrl: primary.fileDownloadUrl || secondary.fileDownloadUrl,
    notes: mergedNotes,
    createdAt: pickValidEarliestDate(first.createdAt, second.createdAt) || primary.createdAt,
    updatedAt: pickLatestDate(first.updatedAt, second.updatedAt),
  };
}

/**
 * Deduplicate an array of NuDisbursementRecords in memory while preserving order and all enriched fields.
 */
export function deduplicateNuDisbursementList(records: NuDisbursementRecord[]): NuDisbursementRecord[] {
  const result: NuDisbursementRecord[] = [];
  for (const rec of records) {
    if (!rec || !rec.articleTitle) continue;
    const existingIdx = result.findIndex((existing) => isSameNuDisbursementIdentity(existing, rec));
    if (existingIdx >= 0) {
      result[existingIdx] = mergeDuplicateNuRecords(result[existingIdx], rec);
    } else {
      result.push(rec);
    }
  }
  return result;
}

export interface DuplicateNuGroup {
  key: string;
  trackingNo?: string;
  articleTitle: string;
  fiscalYear: number;
  records: NuDisbursementRecord[];
  mergedPreview: NuDisbursementRecord;
}

/**
 * Detect same-fiscal-year duplicate groups in raw records (for Data Health Inspector).
 */
export function findDuplicateNuDisbursementGroups(records: NuDisbursementRecord[]): DuplicateNuGroup[] {
  const groups: NuDisbursementRecord[][] = [];
  for (const rec of records) {
    if (!rec || !rec.articleTitle) continue;
    const group = groups.find((g) => isSameNuDisbursementIdentity(g[0], rec));
    if (group) {
      group.push(rec);
    } else {
      groups.push([rec]);
    }
  }

  return groups
    .filter((g) => g.length > 1)
    .map((g) => {
      const mergedPreview = g.reduce((acc, item) => mergeDuplicateNuRecords(acc, item));
      return {
        key: mergedPreview.id,
        trackingNo: mergedPreview.matchedFacultyTrackingNo || mergedPreview.facultyTrackingNo,
        articleTitle: mergedPreview.articleTitle,
        fiscalYear: Number(mergedPreview.fiscalYear) || 2570,
        records: g,
        mergedPreview,
      };
    });
}
