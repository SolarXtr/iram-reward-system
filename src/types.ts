/**
 * Types & Interfaces for Med NU Research Reward & Page Charge System
 * Based on Naresuan University Faculty of Medicine Announcement (May 27, 2024 / B.E. 2567)
 */

export type RequestType = 'reward_only' | 'page_charge_only' | 'both';

export type ArticleType = 
  | 'research_article'     // บทความวิจัย / บทความปริทัศน์ / Guidelines
  | 'other_academic';      // Case report, Case series, Clinical note, Technical note

export type AuthorRole = 
  | 'first_author'         // First Author
  | 'corresponding_author' // Corresponding Author
  | 'co_author';           // Co-author (Allowed only for International Q1-Q2, 50% reward)

export type JournalScope = 'international' | 'national';

export type DatabaseName = 
  | 'Web of Science' 
  | 'Scopus' 
  | 'PubMed' 
  | 'SJR (SCImago)' 
  | 'TCI Tier 1' 
  | 'TCI Tier 2';

export type QuartileRank = 'Q1_Tier1' | 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'TCI_1' | 'TCI_2';

export interface PublicRewardSummaryBucket {
  allocatedBudget?: number;
  totalApplications: number;
  totalRequestedAmount: number;
  committedAmount?: number;
  committedCount?: number;
  paidAmount: number;
  paidCount: number;
  approvedPendingAmount?: number;
  approvedPendingCount?: number;
  underReviewAmount?: number;
  underReviewCount?: number;
  pendingAmount: number;
  pendingCount: number;
  remainingBudget?: number;
  projectedRemainingBudget?: number;
  rewardAmount: number;
  pageChargeAmount: number;
  quartileCounts: Record<QuartileRank, number>;
}

export interface PublicRewardSummary extends PublicRewardSummaryBucket {
  fiscalYear?: number | 'all';
  availableFiscalYears?: number[];
  byFiscalYear?: Record<string, PublicRewardSummaryBucket>;
}

export type WorkflowStepId = 
  | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 
  | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19;

export interface WorkflowStep {
  stepNumber: WorkflowStepId;
  title: string;
  responsibleParty: 'นักวิจัย' | 'ผู้ประสานงานวิจัย' | 'ผู้บริหาร' | 'งานนโยบายและแผน' | 'งานการเงิน' | 'นักวิจัย/เลขานุการ' | 'เจ้าหน้าที่งานวิจัย' | 'เจ้าหน้าที่นโยบายและแผน' | 'เจ้าหน้าที่การเงิน' | string;
  slaDays?: number; // working days
  description: string;
  completedAt?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'returned';
  notes?: string;
  documentRef?: string;
  phase?: 1 | 2 | 3;
  phaseTitle?: string;
  actionNote?: string;
  isFeedbackLoop?: boolean;
}

export type ApplicationStatus = 
  | 'draft'               // ร่างคำขอ
  | 'submitted'           // ยื่นคำขอแล้ว (รอ จนท. ตรวจสอบ)
  | 'staff_verified'      // จนท. ตรวจสอบผ่าน จัดทำบันทึกข้อความ
  | 'researcher_signed'   // นักวิจัยลงนามและแนบเอกสารแล้ว
  | 'admin_review'        // อยู่ระหว่างผู้บริหารพิจารณา (หัวหน้าภาค / รองคณบดี)
  | 'budget_verified'     // งานนโยบาย/การเงิน ทานงบประมาณ
  | 'dean_approved'       // คณบดีอนุมัติเรียบร้อย
  | 'finance_processing'  // งานการเงินจัดทำฎีกาเบิกจ่าย
  | 'paid'                // โอนเงินเข้าบัญชีเรียบร้อยแล้ว
  | 'rejected'            // ส่งกลับแก้ไข / ไม่อนุมัติ
  | 'closed'              // ปิดงานสมบูรณ์
  | 'trash';              // ถังขยะ (Soft Delete - กู้คืนได้)

export interface DocumentAttachment {
  id: string;
  title: string;
  type: 
    | 'reprint' 
    | 'quartile_proof' 
    | 'invoice' 
    | 'bank_book' 
    | 'id_card' 
    | 'payment_receipt' 
    | 'acceptance_letter'
    | 'transfer_slip';
  fileUrl?: string;
  fileName: string;
  fileSize: string;
  uploadedAt: string;
  verified: boolean;
}

export interface ResearchApplication {
  id: string;
  trackingNo: string; // e.g. AWP69-054
  fiscalYear: number; // e.g. 2569
  createdAt: string;
  updatedAt: string;

  // Researcher Profile (Complies with PDPA)
  applicantUserId?: string; // Foreign Key อ้างอิง irUser.id บน Cloudflare D1
  applicantName: string; // ชื่อ-นามสกุล ผู้ขอรับทุน
  academicPosition: string; // ตำแหน่งทางวิชาการ
  department: string; // ภาควิชา/หน่วยงาน
  phone: string; // เบอร์โทรศัพท์ภายใน
  email: string; // อีเมลผู้ใช้ (NU Account)
  /** @deprecated ยกเลิกการจัดเก็บข้อมูลธนาคารและบัตรประชาชนในระบบออนไลน์ตามหลัก PDPA Data Minimization */
  bankName?: string;
  /** @deprecated ยกเลิกการจัดเก็บเลขที่บัญชีธนาคารในระบบออนไลน์ */
  bankAccountNo?: string;
  /** @deprecated ยกเลิกการจัดเก็บเลขประจำตัวประชาชนในระบบออนไลน์ */
  idCardNo?: string;
  pdpaConsentAccepted?: boolean; // ได้รับความยินยอมตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562
  pdpaConsentDate?: string; // วันเวลาที่ให้ความยินยอม

  // Request Details
  requestType: RequestType;
  articleTitle: string;
  journalName: string;
  journalScope: JournalScope;
  database: DatabaseName;
  /** ชื่อคอลัมน์ฐานข้อมูลฝั่ง Cloudflare D1 (สำรอง/ส่งต่อให้ Worker API ควบคู่กับ database) */
  databaseName?: DatabaseName;
  quartile: QuartileRank;
  isTier1Top10?: boolean;
  authorRole: AuthorRole;
  articleType: ArticleType;

  // Publication Details
  issn?: string;
  doi?: string;
  volumeIssue?: string; // Vol. 18 No. 1
  databaseYear?: string; // ปีของฐานข้อมูล เช่น '2025'
  vol?: string; // เล่มที่ เช่น '18' หรือ '-'
  no?: string; // ฉบับที่ เช่น '1' หรือ '-'
  publishMonth?: string; // เดือน เช่น 'January' หรือ '-'
  publishYear?: string; // ปี ค.ศ. เช่น '2026'
  pages?: string; // หน้า/เลขหน้า เช่น '123-130' หรือ '-'
  publishedDate: string; // วันที่ตีพิมพ์
  acceptedDate?: string;
  within24Months: boolean;
  notForGraduation: boolean;
  medNuAffiliationDeclared: boolean;
  notPreviouslyClaimed?: boolean;

  // Financial Figures (Calculated & Claimed)
  claimedRewardAmount: number; // เงินรางวัลที่คำนวณได้
  claimedPageChargeAmount: number; // ค่าตีพิมพ์ที่จ่ายจริงตามใบเสร็จ
  approvedPageChargeAmount: number; // ค่าตีพิมพ์ที่คณะสนับสนุนตามเกณฑ์
  totalClaimedAmount: number; // รวมเงินที่ขอเบิก
  actualPaidAmount?: number; // ยอดเงินที่โอนจริง
  pageChargePaidDate?: string; // วันที่จ่ายค่าเพจชาร์จจริง (สำหรับแสดงในใบรับรองการจ่ายเงิน ข้อ 46)

  // Government & Financial References
  internalDocNo?: string; // เลขที่หนังสือ อว 0603.10.10/066
  memoDocNo?: string; // Alias for internalDocNo
  deptCode?: string; // รหัสหน่วยงานสารบรรณ เช่น '10', '14', '02'
  docRunningNo?: string; // เลขลำดับหนังสือออก เช่น '066'
  officialDocDate?: string; // วันที่ลงนามในหนังสือราชการ เช่น '26 มกราคม 2569'
  disbursementDocRunningNo?: string; // เลขลำดับหนังสือออกของบันทึกขออนุมัติเบิกเงิน เช่น '095'
  disbursementOfficialDocDate?: string; // วันที่ของบันทึกขออนุมัติเบิกเงิน เช่น '2 ตุลาคม 2569'
  disbursementInternalDocNo?: string; // เลขเต็ม อว... ของบันทึกขออนุมัติเบิกเงิน
  isOnlineReviewComplete?: boolean; // สถานะตรวจบันทึกและแก้ไขออนไลน์ครบ 100% หรือไม่
  onlineReviewNotes?: string;
  researchDocRecNo?: string; // เลขรับงานวิจัย 0205 / เวลา 9.00 น.
  financeDocRecNo?: string; // เลขรับงานคลัง 2154/69
  disbursementVoucherNo?: string; // เลขที่ฎีกาเบิกเงิน 3606/69
  blueSlipNo?: string; // เลขใบ BLUE SLIP 4604 / SMU 208000/69
  budgetExpenseCode?: string; // หมวดเงินอุดหนุน โครงการส่งเสริมพัฒนาการวิจัย/นวัตกรรม

  // Payment Tracking
  paymentDate?: string; // วันที่โอนเงิน
  paymentTransferSlipUrl?: string; // ลิงก์สลิปโอนเงิน
  paymentStatus: 'unpaid' | 'processing' | 'transferred';
  paymentNotifiedAt?: string;

  // Workflow
  currentStep: WorkflowStepId;
  status: ApplicationStatus;
  timeline: WorkflowStep[];
  attachments: DocumentAttachment[];
  coordinatorNotes?: string;
  staffNotes?: string; // Alias for coordinatorNotes
  deletedAt?: string; // วันที่ย้ายไปถังขยะ
  deletedBy?: string; // ผู้ที่ย้ายไปถังขยะ

  // Line Notification Status
  lineNotified: boolean;
  lineLastSentAt?: string;
  calendarSynced: boolean;

  // Quota & Strategy Planner (Draft Preparation & 24-Month Rule)
  isCarryOverToNextYear?: boolean; // ตั้งใจเก็บไว้เบิกในปีงบประมาณถัดไป
  plannedFiscalYear?: number; // ปีงบประมาณที่วางแผนจะยื่นเบิก
}

export interface ResearcherQuota {
  researcherName: string;
  department: string;
  fiscalYear: number;
  maxLimit: number; // 150,000 บาท ตามข้อ 12
  usedAmount: number;
  pendingAmount: number;
  remainingAmount: number;
}

export type LineMilestoneType = 
  | 'application_submitted' 
  | 'document_verified' 
  | 'dean_approved' 
  | 'payment_transferred';

export interface LineNotificationRecord {
  id: string;
  trackingNo: string;
  milestone: LineMilestoneType;
  title: string;
  recipientName: string;
  recipientEmail: string;
  amount: number;
  details: string;
  timestamp: string;
  channel: string; // e.g. '@414jvrca'
  status: 'delivered' | 'pending' | 'failed';
}

export interface LineNotificationPayload {
  toUserId?: string;
  trackingNo: string;
  milestone?: LineMilestoneType;
  researcherName: string;
  articleTitle: string;
  statusText: string;
  amountText: string;
  actionUrl: string;
  timestamp: string;
}

export interface CalendarEventSchedule {
  id: string;
  title: string;
  date: string;
  time: string;
  type: 'committee_meeting' | 'payment_round' | 'sla_deadline' | 'submission_deadline';
  location: string;
  description: string;
  googleCalendarUrl?: string;
}

export type UserRole = 'researcher' | 'dept_secretary' | 'coordinator' | 'finance' | 'executive' | 'admin';

export interface UserProfile {
  id: string;
  name: string;
  titleTh?: string; // คำนำหน้าไทย เช่น ผศ.นพ., ศ.ดร., นพ., พญ., นาย
  firstNameTh?: string; // ชื่อภาษาไทย
  lastNameTh?: string; // นามสกุลภาษาไทย
  titleEn?: string; // คำนำหน้าอังกฤษ เช่น Asst. Prof. Dr., Prof., Dr.
  firstNameEn?: string; // ชื่อภาษาอังกฤษ
  lastNameEn?: string; // นามสกุลภาษาอังกฤษ
  shortNameEn?: string; // ชื่อย่อจำแนกบทความ เช่น Srisingh K., Tapprom A.
  aliases?: Array<{ shortName: string; type?: string; archivedAt?: string }>; // นามแฝง/ชื่อเดิม
  academicPosition: string; // e.g. เจ้าหน้าที่วิจัย, ผู้ช่วยศาสตราจารย์
  administrativePosition?: string; // e.g. ปฏิบัติหน้าที่ในตำแหน่งหัวหน้าหน่วยบริหารและจัดการงานวิจัย
  department: string;
  scopusAuthorId?: string; // รหัส Scopus Author ID
  orcid?: string; // รหัส ORCID
  phone: string;
  email: string;
  /** @deprecated ยกเลิกการจัดเก็บชื่อธนาคารในระบบออนไลน์ */
  bankName?: string;
  /** @deprecated ยกเลิกการจัดเก็บเลขบัญชีธนาคารในระบบออนไลน์ */
  bankAccountNo?: string;
  /** @deprecated ยกเลิกการจัดเก็บเลขบัตรประชาชนในระบบออนไลน์ */
  idCardNo?: string;
  role: UserRole;
  roles?: UserRole[]; // e.g. ['researcher', 'coordinator', 'admin']
  isNuAccount: boolean;
  status?: 'active' | 'suspended';
  isPendingProfile?: boolean; // ผู้ใช้ใหม่ที่รอเปิดสิทธิ์นักวิจัยและยืนยันข้อมูลสังกัด
  createdAt?: string;
  lastLoginAt?: string;
}

// ==========================================
// DRI NU DISBURSEMENT TRACKING (ม.นเรศวร)
// ==========================================
export interface NuDisbursementRecord {
  id: string;
  researcherUserId?: string; // Foreign Key อ้างอิง irUser.id บน Cloudflare D1
  researcherName: string; // ชื่อนักวิจัย (เช่น รองศาสตราจารย์ แพทย์หญิงรสสุคนธ์ คชรัตน์)
  articleTitle: string; // ชื่อผลงาน/บทความวิจัย
  department: string; // หน่วยงาน เช่น คณะแพทยศาสตร์
  submissionDate: string; // วันที่ยื่นคำร้องผ่านระบบ มน.
  claimType: string; // ประเภท: 'รางวัลการตีพิมพ์และ Page Charge' | 'รางวัลการตีพิมพ์' | 'ค่าตีพิมพ์ (Page Charge)'
  status: string; // สถานะของ มน. เช่น 'อยู่ระหว่างการจัดส่งเอกสาร', 'ส่งการเงินรวมศูนย์เพื่อเบิกจ่าย', 'อนุมัติแล้ว', 'จ่ายเงินแล้ว', 'ไม่อนุมัติ'
  approvedDate?: string; // วันที่อนุมัติเบิกของ มน.
  paymentDate?: string; // วันที่จ่ายเงิน/โอนเงินของ มน.
  rewardAmount?: number; // เงินรางวัลส่วนของ มน. (บาท)
  pageChargeAmount?: number; // ค่าตีพิมพ์/เพจชาร์จส่วนของ มน. (บาท)
  totalAmount?: number; // ยอดรวมเงินรางวัลและค่าตีพิมพ์ส่วนของ มน. (บาท)
  fiscalYear?: number; // ปีงบประมาณ เช่น 2570, 2569, 2568
  matchedFacultyTrackingNo?: string; // รหัสคำขอของคณะแพทยศาสตร์ที่ตรงกัน (เช่น AWP69-69001)
  facultyTrackingNo?: string; // เลขที่คำขอคณะฯ (เช่น 69001, 2203)
  facultyStatus?: string; // สถานะเบิกจ่ายฝั่งคณะฯ ('paid' | 'submitted' | 'approved')
  disbursementVoucherNo?: string; // เลขที่ฎีกาเบิกจ่ายของคณะแพทยฯ (เช่น รด.0544/305022 หรือ 2203, 2204)
  facultyPaymentDate?: string; // วันที่จ่ายเงินฝั่งคณะแพทยฯ
  facultyRewardAmount?: number; // เงินรางวัลส่วนของคณะฯ (บาท)
  facultyPageChargeAmount?: number; // ค่าตีพิมพ์ส่วนของคณะฯ (บาท)
  facultyTotalAmount?: number; // ยอดรวมส่วนของคณะฯ (บาท)
  nuDisbursementVoucherNo?: string; // เลขคำสั่งจ่ายของ มน. (เช่น PV0204..., AP0200...)
  isNuPaidConfirmed?: boolean; // ยืนยันสถานะจ่ายเงินแล้วจาก ASPxGridView ของ มน.
  fileDownloadUrl?: string; // ลิงก์ดาวน์โหลดเอกสารจากระบบ มน. (ถ้ามี)
  notes?: string; // บันทึกข้อความเพิ่มเติม
  createdAt: string;
  updatedAt: string;
}

// ==========================================
// AUDIT LOG & RETENTION TYPES
// ==========================================
export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userId?: string;
  userName?: string;
  userRole?: string;
  action: string;
  targetType?: string;
  targetId?: string;
  details?: string;
  ipAddress?: string;
  tableName?: string;
  recordId?: string;
  performedBy?: string;
  oldData?: string;
  newData?: string;
}

export interface AuditRetentionSummary {
  expiredCount: number;
  oldestTimestamp: string | null;
  totalCount: number;
  cutoffDate: string;
  retentionDays: number;
}


