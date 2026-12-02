import { ResearchApplication } from '../types';

export interface DraftComplianceCheckResult {
  isReady: boolean;
  complianceCount: number; // 0..4
  pdpaAccepted: boolean;
  missingQualifications: string[];
  missingPdpa: boolean;
  missingBasicFields: string[];
}

/**
 * ตรวจสอบความครบถ้วนของการรับรองคุณสมบัติผู้ขอรับทุน (4 ข้อ) และการยินยอม PDPA Consent
 * รวมถึงข้อมูลบังคับพื้นฐาน ก่อนอนุญาตให้ส่งคำขอจากหน้าเตรียมเบิกเข้าสู่ระบบพิจารณา
 */
export function validateDraftReadinessForSubmission(
  draft: Partial<ResearchApplication>
): DraftComplianceCheckResult {
  const missingQualifications: string[] = [];

  const medNuOk = Boolean(draft.medNuAffiliationDeclared);
  const notGradOk = Boolean(draft.notForGraduation);
  const within24Ok = Boolean(draft.within24Months);
  const notPrevClaimedOk = Boolean(draft.notPreviouslyClaimed);

  if (!medNuOk) {
    missingQualifications.push(
      'ข้อ 5(2): ระบุชื่อสังกัด "Faculty of Medicine, Naresuan University" ในบทความอย่างชัดเจน'
    );
  }
  if (!notGradOk) {
    missingQualifications.push(
      'ข้อ 5(4): บทความไม่ได้เป็นส่วนหนึ่งของการจบการศึกษาเพื่อปริญญาของผู้ขอรับทุน'
    );
  }
  if (!within24Ok) {
    missingQualifications.push(
      'ข้อ 6(1): ผลงานได้รับการตีพิมพ์เผยแพร่มาแล้วไม่เกิน 24 เดือนนับถึงวันยื่นเอกสาร'
    );
  }
  if (!notPrevClaimedOk) {
    missingQualifications.push(
      'ข้อ 6(5): ไม่เป็นบทความที่เคยขอรับการสนับสนุนค่าตีพิมพ์หรือรางวัลการตีพิมพ์มาก่อน'
    );
  }

  const complianceCount = [medNuOk, notGradOk, within24Ok, notPrevClaimedOk].filter(Boolean).length;
  const pdpaAccepted = Boolean(draft.pdpaConsentAccepted);
  const missingPdpa = !pdpaAccepted;

  const missingBasicFields: string[] = [];
  if (!draft.articleTitle || !draft.articleTitle.trim()) {
    missingBasicFields.push('ชื่อบทความวิจัย');
  }
  if (!draft.journalName || !draft.journalName.trim()) {
    missingBasicFields.push('ชื่อวารสารวิชาการ');
  }
  if (!draft.department || !draft.department.trim() || draft.department.trim() === '-') {
    missingBasicFields.push('ภาควิชา/หน่วยงานสังกัด');
  }

  const isReady =
    complianceCount === 4 &&
    pdpaAccepted &&
    missingBasicFields.length === 0;

  return {
    isReady,
    complianceCount,
    pdpaAccepted,
    missingQualifications,
    missingPdpa,
    missingBasicFields,
  };
}
