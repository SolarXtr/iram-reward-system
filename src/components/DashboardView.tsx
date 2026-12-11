import React from 'react';
import { 
  Award, 
  Banknote, 
  CheckCircle2, 
  Clock, 
  FileCheck, 
  TrendingUp, 
  ShieldCheck, 
  AlertCircle, 
  Printer, 
  Eye, 
  Send, 
  DollarSign, 
  Building, 
  Layers,
  Lock,
  UserCheck,
  ExternalLink,
  LogIn
} from 'lucide-react';
import {
  PublicRewardSummary,
  PublicRewardSummaryBucket,
  ResearchApplication,
  UserProfile,
  NuDisbursementRecord,
  UserRole,
} from '../types';
import {
  formatBaht,
  getCurrentThaiFiscalYear,
  resolveApplicationFiscalYear,
  getFacultyAllocatedBudget,
  RESEARCHER_PERSONAL_ANNUAL_QUOTA,
} from '../data/regulations';
import { NuDisbursementTable } from './NuDisbursementTable';
import { isSameDepartment } from '../utils/permissionUtils';
import { get19StepDisplayInfo, normalizeWorkflowStep } from '../data/workflow19Steps';

interface DashboardViewProps {
  applications: ResearchApplication[];
  statisticsApplications?: ResearchApplication[];
  publicSummary?: PublicRewardSummary | null;
  isLoadingPublicSummary?: boolean;
  onViewApplication: (app: ResearchApplication) => void;
  onPrintApplication: (app: ResearchApplication) => void;
  onVerifyPayment: (app: ResearchApplication) => void;
  onOpenNewSubmission: () => void;
  currentUser?: UserProfile | null;
  onOpenLoginModal?: () => void;
  currentRole?: UserRole;
  nuDisbursements?: NuDisbursementRecord[];
  onUpdateNuRecord?: (updated: NuDisbursementRecord) => void;
  onDeleteNuRecord?: (record: NuDisbursementRecord) => void;
  onImportNuRecords?: (newRecords: NuDisbursementRecord[]) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  applications,
  statisticsApplications,
  publicSummary,
  isLoadingPublicSummary = false,
  onViewApplication,
  onPrintApplication,
  onVerifyPayment,
  onOpenNewSubmission,
  currentUser,
  onOpenLoginModal,
  currentRole = 'researcher',
  nuDisbursements = [],
  onUpdateNuRecord,
  onDeleteNuRecord,
  onImportNuRecords,
}) => {
  const isGuest = !currentUser;
  const isResearcher = !isGuest && currentRole === 'researcher';
  const isDeptSecretary = !isGuest && currentRole === 'dept_secretary';
  const userEmail = currentUser?.email?.trim().toLowerCase() || '';
  const isMyApplication = (application: ResearchApplication) => {
    const applicationEmail = application.email?.trim().toLowerCase();
    return Boolean(userEmail && applicationEmail && applicationEmail === userEmail);
  };

  const currentThaiFy = React.useMemo(() => getCurrentThaiFiscalYear(), []);
  const [selectedFiscalYear, setSelectedFiscalYear] = React.useState<string>(() =>
    String(getCurrentThaiFiscalYear())
  );

  const authorizedApplications = isGuest ? [] : statisticsApplications ?? applications;
  const submittedAppsAllYears = React.useMemo(() => {
    return authorizedApplications.filter((application) => {
      if (
        application.status === 'draft' ||
        application.status === 'trash' ||
        application.status === 'rejected'
      ) {
        return false;
      }
      if (isResearcher) {
        return isMyApplication(application);
      }
      if (isDeptSecretary) {
        return isSameDepartment(currentUser?.department, application.department) || isMyApplication(application);
      }
      return true;
    });
  }, [authorizedApplications, isResearcher, isDeptSecretary, currentUser?.department, userEmail]);

  const availableFiscalYears = React.useMemo(() => {
    const yearSet = new Set<number>([currentThaiFy, currentThaiFy - 1]);
    if (isGuest) {
      (publicSummary?.availableFiscalYears || []).forEach((fy) => {
        if (Number.isFinite(fy) && fy > 2500) yearSet.add(fy);
      });
    } else {
      submittedAppsAllYears.forEach((app) => {
        const fy = resolveApplicationFiscalYear(app);
        if (Number.isFinite(fy) && fy > 2500) yearSet.add(fy);
      });
    }
    return Array.from(yearSet).sort((a, b) => b - a);
  }, [isGuest, publicSummary?.availableFiscalYears, submittedAppsAllYears, currentThaiFy]);

  const activeYearsWithData = React.useMemo(() => {
    const yearSet = new Set<number>([currentThaiFy]);
    submittedAppsAllYears.forEach((app) => {
      const fy = resolveApplicationFiscalYear(app);
      if (Number.isFinite(fy) && fy > 2500) yearSet.add(fy);
    });
    return Array.from(yearSet).sort((a, b) => b - a);
  }, [submittedAppsAllYears, currentThaiFy]);

  const submittedAppsOnly = React.useMemo(() => {
    if (selectedFiscalYear === 'all') return submittedAppsAllYears;
    return submittedAppsAllYears.filter(
      (app) => String(resolveApplicationFiscalYear(app)) === selectedFiscalYear
    );
  }, [submittedAppsAllYears, selectedFiscalYear]);

  const hasStatistics = isGuest ? Boolean(publicSummary) : true;

  const activeGuestBucket: PublicRewardSummaryBucket | null = React.useMemo(() => {
    if (!isGuest || !publicSummary) return null;
    if (publicSummary.byFiscalYear) {
      if (publicSummary.byFiscalYear[selectedFiscalYear]) {
        return publicSummary.byFiscalYear[selectedFiscalYear];
      }
      const fallbackAllocated = getFacultyAllocatedBudget(selectedFiscalYear);
      return {
        allocatedBudget: fallbackAllocated,
        totalApplications: 0,
        totalRequestedAmount: 0,
        committedAmount: 0,
        committedCount: 0,
        paidAmount: 0,
        paidCount: 0,
        approvedPendingAmount: 0,
        approvedPendingCount: 0,
        underReviewAmount: 0,
        underReviewCount: 0,
        pendingAmount: 0,
        pendingCount: 0,
        remainingBudget: fallbackAllocated,
        projectedRemainingBudget: fallbackAllocated,
        rewardAmount: 0,
        pageChargeAmount: 0,
        quartileCounts: {
          Q1_Tier1: 0,
          Q1: 0,
          Q2: 0,
          Q3: 0,
          Q4: 0,
          TCI_1: 0,
          TCI_2: 0,
        },
      };
    }
    return publicSummary;
  }, [isGuest, publicSummary, selectedFiscalYear]);

  // 3-Bucket Financial & Budget Summary Computation
  const budgetMetrics = React.useMemo(() => {
    if (isGuest) {
      const allocated =
        activeGuestBucket?.allocatedBudget ?? getFacultyAllocatedBudget(selectedFiscalYear);
      const totalApps = activeGuestBucket?.totalApplications ?? 0;
      const requested = activeGuestBucket?.totalRequestedAmount ?? 0;
      const paid = activeGuestBucket?.paidAmount ?? 0;
      const paidCnt = activeGuestBucket?.paidCount ?? 0;
      const approvedPending = activeGuestBucket?.approvedPendingAmount ?? 0;
      const approvedPendingCnt = activeGuestBucket?.approvedPendingCount ?? 0;
      const legacyPending = activeGuestBucket?.pendingAmount ?? 0;
      const legacyPendingCnt = activeGuestBucket?.pendingCount ?? 0;
      const underReview =
        activeGuestBucket?.underReviewAmount ?? Math.max(0, legacyPending - approvedPending);
      const underReviewCnt =
        activeGuestBucket?.underReviewCount ?? Math.max(0, legacyPendingCnt - approvedPendingCnt);
      const committed = activeGuestBucket?.committedAmount ?? paid + approvedPending;
      const committedCnt = activeGuestBucket?.committedCount ?? paidCnt + approvedPendingCnt;
      const remaining = activeGuestBucket?.remainingBudget ?? allocated - committed;
      const projectedRemaining =
        activeGuestBucket?.projectedRemainingBudget ?? allocated - (committed + underReview);
      const rewardsOnly = activeGuestBucket?.rewardAmount ?? 0;
      const pageChargesOnly = activeGuestBucket?.pageChargeAmount ?? 0;

      return {
        budgetCeiling: allocated,
        totalApplications: totalApps,
        totalRequestedAmount: requested,
        committedAmount: committed,
        committedCount: committedCnt,
        totalPaidAmount: paid,
        countPaid: paidCnt,
        approvedPendingAmount: approvedPending,
        approvedPendingCount: approvedPendingCnt,
        underReviewAmount: underReview,
        underReviewCount: underReviewCnt,
        remainingBudget: remaining,
        projectedRemainingBudget: projectedRemaining,
        totalRewardsOnly: rewardsOnly,
        totalPageChargesOnly: pageChargesOnly,
      };
    }

    const budgetCeiling = isResearcher
      ? selectedFiscalYear === 'all'
        ? RESEARCHER_PERSONAL_ANNUAL_QUOTA * Math.max(1, activeYearsWithData.length)
        : RESEARCHER_PERSONAL_ANNUAL_QUOTA
      : getFacultyAllocatedBudget(selectedFiscalYear, activeYearsWithData);

    let requested = 0;
    let paid = 0;
    let paidCnt = 0;
    let approvedPending = 0;
    let approvedPendingCnt = 0;
    let underReview = 0;
    let underReviewCnt = 0;
    let rewardsOnly = 0;
    let pageChargesOnly = 0;

    for (const app of submittedAppsOnly) {
      const tot = Number(app.totalClaimedAmount) || 0;
      const actualPaid = Number(app.actualPaidAmount) || 0;
      const rew = Number(app.claimedRewardAmount) || 0;
      const page =
        app.approvedPageChargeAmount !== undefined && app.approvedPageChargeAmount !== null
          ? Number(app.approvedPageChargeAmount) || 0
          : Number(app.claimedPageChargeAmount) || 0;
      const step19 = normalizeWorkflowStep(app.currentStep || 1);
      const isPaidApp =
        app.paymentStatus === 'transferred' ||
        app.status === 'paid' ||
        app.status === 'closed' ||
        step19 >= 18;
      const isApprovedPendingApp =
        !isPaidApp &&
        (app.status === 'dean_approved' || app.status === 'finance_processing' || step19 >= 7);

      requested += tot;
      rewardsOnly += rew;
      pageChargesOnly += page;

      if (isPaidApp) {
        paidCnt++;
        paid += actualPaid > 0 ? actualPaid : tot;
      } else if (isApprovedPendingApp) {
        approvedPendingCnt++;
        approvedPending += tot;
      } else {
        underReviewCnt++;
        underReview += tot;
      }
    }

    const committed = paid + approvedPending;
    const committedCnt = paidCnt + approvedPendingCnt;
    const remaining = budgetCeiling - committed;
    const projectedRemaining = budgetCeiling - (committed + underReview);

    return {
      budgetCeiling,
      totalApplications: submittedAppsOnly.length,
      totalRequestedAmount: requested,
      committedAmount: committed,
      committedCount: committedCnt,
      totalPaidAmount: paid,
      countPaid: paidCnt,
      approvedPendingAmount: approvedPending,
      approvedPendingCount: approvedPendingCnt,
      underReviewAmount: underReview,
      underReviewCount: underReviewCnt,
      remainingBudget: remaining,
      projectedRemainingBudget: projectedRemaining,
      totalRewardsOnly: rewardsOnly,
      totalPageChargesOnly: pageChargesOnly,
    };
  }, [
    isGuest,
    activeGuestBucket,
    selectedFiscalYear,
    isResearcher,
    activeYearsWithData,
    submittedAppsOnly,
  ]);

  const {
    budgetCeiling,
    totalApplications,
    totalRequestedAmount,
    committedAmount,
    committedCount,
    totalPaidAmount,
    countPaid,
    approvedPendingAmount,
    approvedPendingCount,
    underReviewAmount,
    underReviewCount,
    remainingBudget,
    projectedRemainingBudget,
    totalRewardsOnly,
    totalPageChargesOnly,
  } = budgetMetrics;

  const toBudgetPct = (amount: number) => (budgetCeiling > 0 ? (amount / budgetCeiling) * 100 : 0);
  const formatPctLabel = (pct: number, rawAmount: number) => {
    if (rawAmount === 0) return '0%';
    if (pct > 0 && pct < 0.1) return '<0.1%';
    return `${pct.toFixed(1)}%`;
  };

  const committedPct = toBudgetPct(committedAmount);
  const totalRequestedPct = toBudgetPct(totalRequestedAmount);
  const remainingPct = toBudgetPct(remainingBudget);

  const paidBarPct = Math.min(100, Math.max(0, toBudgetPct(totalPaidAmount)));
  const approvedPendingBarPct = Math.min(
    Math.max(0, 100 - paidBarPct),
    Math.max(0, toBudgetPct(approvedPendingAmount))
  );
  const underReviewBarPct = Math.min(
    Math.max(0, 100 - paidBarPct - approvedPendingBarPct),
    Math.max(0, toBudgetPct(underReviewAmount))
  );

  const rewardPlusPageTotal = totalRewardsOnly + totalPageChargesOnly;
  const rewardRatioPct =
    rewardPlusPageTotal > 0 ? (totalRewardsOnly / rewardPlusPageTotal) * 100 : 0;
  const pageChargeRatioPct =
    rewardPlusPageTotal > 0 ? (totalPageChargesOnly / rewardPlusPageTotal) * 100 : 0;

  const remainingRatio = budgetCeiling > 0 ? remainingBudget / budgetCeiling : 0;
  const remainingTone =
    remainingBudget < 0 || remainingRatio < 0.1
      ? {
          valueText: 'text-rose-700',
          iconBox: 'bg-rose-50 text-rose-600',
          badge: 'bg-rose-100 text-rose-800 border-rose-200',
          statusLabel: remainingBudget < 0 ? 'เกินกรอบงบประมาณ' : 'งบใกล้เต็ม (<10%)',
        }
      : remainingRatio < 0.3
      ? {
          valueText: 'text-amber-700',
          iconBox: 'bg-amber-50 text-amber-600',
          badge: 'bg-amber-100 text-amber-800 border-amber-200',
          statusLabel: 'เฝ้าระวังงบประมาณ',
        }
      : {
          valueText: 'text-emerald-700',
          iconBox: 'bg-emerald-50 text-emerald-600',
          badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
          statusLabel: 'งบประมาณเพียงพอ',
        };

  const periodBadgeLabel =
    selectedFiscalYear === 'all'
      ? `สะสมทุกปี (${activeYearsWithData.length} ปีงบ)`
      : `ปีงบประมาณ ${selectedFiscalYear}`;
  const periodSubtitleText =
    selectedFiscalYear === 'all'
      ? 'สะสมทุกปีงบประมาณ'
      : `ประจำปีงบประมาณ ${selectedFiscalYear}`;

  // Quartile distribution (scoped to selectedFiscalYear)
  const guestQuartiles = activeGuestBucket?.quartileCounts;
  const q1Tier1Count = isGuest
    ? guestQuartiles?.Q1_Tier1 ?? 0
    : submittedAppsOnly.filter(
        (application) => application.quartile === 'Q1_Tier1' || application.isTier1Top10
      ).length;
  const q1Count = isGuest
    ? guestQuartiles?.Q1 ?? 0
    : submittedAppsOnly.filter(
        (application) => application.quartile === 'Q1' && !application.isTier1Top10
      ).length;
  const q2Count = isGuest
    ? guestQuartiles?.Q2 ?? 0
    : submittedAppsOnly.filter((application) => application.quartile === 'Q2').length;
  const q3Count = isGuest
    ? guestQuartiles?.Q3 ?? 0
    : submittedAppsOnly.filter((application) => application.quartile === 'Q3').length;
  const q4Count = isGuest
    ? guestQuartiles?.Q4 ?? 0
    : submittedAppsOnly.filter((application) => application.quartile === 'Q4').length;
  const tciCount = isGuest
    ? (guestQuartiles?.TCI_1 ?? 0) + (guestQuartiles?.TCI_2 ?? 0)
    : submittedAppsOnly.filter(
        (application) => application.quartile === 'TCI_1' || application.quartile === 'TCI_2'
      ).length;

  const displayedApplications = React.useMemo(() => {
    if (isGuest) return [];
    return applications.filter((application) => {
      if (application.status === 'draft' || application.status === 'trash') return false;
      if (isResearcher) return isMyApplication(application);
      if (isDeptSecretary) {
        return isSameDepartment(currentUser?.department, application.department) || isMyApplication(application);
      }
      return true;
    });
  }, [applications, isGuest, isResearcher, isDeptSecretary, currentUser?.department, userEmail]);

  return (
    <div className="space-y-6">
      {isGuest && !hasStatistics && (
        <p className="text-xs text-slate-500" role="status">
          {isLoadingPublicSummary ? 'กำลังโหลดข้อมูลสรุป...' : 'ยังไม่มีข้อมูลสรุปที่เปิดเผยได้'}
        </p>
      )}

      {/* Executive Budget Header & Fiscal Year Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white rounded-xl px-4 py-3 border border-slate-200/80 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="p-1.5 rounded-lg bg-slate-900 text-amber-400">
            <Building className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 font-prompt">
                {isResearcher
                  ? 'สรุปกรอบวงเงินสิทธิ์และคำขอรับเงินรางวัลรายบุคคล'
                  : isDeptSecretary
                  ? `สรุปคำขอเงินรางวัลและค่าตีพิมพ์ (${currentUser?.department || 'ระดับภาควิชา'})`
                  : 'สรุปงบประมาณเงินรางวัลและค่าตีพิมพ์ คณะแพทยศาสตร์'}
              </h2>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                {periodBadgeLabel}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              {isResearcher
                ? 'เพดานสิทธิ์ไม่เกิน 150,000 บาท/คน/ปีงบประมาณ ตามประกาศคณะแพทยศาสตร์ ข้อ 12'
                : 'เรียงตามลำดับผู้บริหาร: งบประมาณจัดสรร → ยอดคำขอรวม → อนุมัติและเบิกจ่ายแล้ว → งบประมาณคงเหลือ'}
            </p>
          </div>
        </div>

        {/* Fiscal Year Filter Pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-medium text-slate-500 mr-1">ปีงบ:</span>
          {availableFiscalYears.map((fy) => {
            const fyKey = String(fy);
            const isActive = selectedFiscalYear === fyKey;
            return (
              <button
                key={fyKey}
                type="button"
                onClick={() => setSelectedFiscalYear(fyKey)}
                aria-pressed={isActive}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all border ${
                  isActive
                    ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                ปี {fy}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSelectedFiscalYear('all')}
            aria-pressed={selectedFiscalYear === 'all'}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all border ${
              selectedFiscalYear === 'all'
                ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            ทุกปี
          </button>
        </div>
      </div>

      {/* 4 Executive & Role-Aware Budget KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Allocated Budget / Personal Quota Ceiling */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm hover:shadow transition-shadow flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">
                {isResearcher
                  ? '1. กรอบวงเงินสิทธิ์รายบุคคล'
                  : isDeptSecretary
                  ? '1. งบคณะฯ & สัดส่วนภาควิชา'
                  : '1. งบประมาณที่คณะจัดสรร'}
              </span>
              <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600 shrink-0">
                <Layers className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-2xl font-bold text-slate-900 tracking-tight font-prompt">
                {hasStatistics ? formatBaht(budgetCeiling) : '—'}
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                <span>
                  {hasStatistics
                    ? isDeptSecretary
                      ? `ภาควิชาอนุมัติแล้ว ${formatPctLabel(committedPct, committedAmount)}`
                      : `อนุมัติใช้แล้ว ${formatPctLabel(committedPct, committedAmount)}`
                    : 'ไม่มีข้อมูล'}
                </span>
                {hasStatistics && (
                  <span className="text-[11px] font-medium text-indigo-700">
                    รวมคำขอ {formatPctLabel(totalRequestedPct, totalRequestedAmount)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100">
            <div
              className="w-full bg-slate-100 rounded-full h-2.5 flex overflow-hidden"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.min(100, Math.round(committedPct))}
              aria-label="สัดส่วนการใช้งบประมาณ"
            >
              <div
                className="bg-emerald-500 h-full transition-all duration-500"
                style={{ width: `${hasStatistics ? paidBarPct : 0}%` }}
                title={`โอนเงินสำเร็จแล้ว: ${formatBaht(totalPaidAmount)} (${countPaid} เรื่อง)`}
              />
              <div
                className="bg-blue-500 h-full transition-all duration-500"
                style={{ width: `${hasStatistics ? approvedPendingBarPct : 0}%` }}
                title={`อนุมัติหลักการ/รอโอน: ${formatBaht(approvedPendingAmount)} (${approvedPendingCount} เรื่อง)`}
              />
              <div
                className="bg-amber-400 h-full transition-all duration-500"
                style={{ width: `${hasStatistics ? underReviewBarPct : 0}%` }}
                title={`อยู่ระหว่างตรวจ/รออนุมัติ: ${formatBaht(underReviewAmount)} (${underReviewCount} เรื่อง)`}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                โอนแล้ว
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                อนุมัติรอโอน
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                รอพิจารณา
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Total Requested (with Reward vs Page Charge breakdown) */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm hover:shadow transition-shadow flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">
                {isResearcher
                  ? '2. ยอดคำขอของฉัน'
                  : isDeptSecretary
                  ? '2. ยอดคำขอรวมในภาควิชา'
                  : '2. ยอดคำขอรวมทั้งหมด'}
              </span>
              <div className="p-2 bg-purple-50 rounded-lg text-purple-600 shrink-0">
                <Award className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-2xl font-bold text-slate-900 tracking-tight font-prompt">
                {hasStatistics ? formatBaht(totalRequestedAmount) : '—'}
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                <span>
                  {hasStatistics ? `ยื่นขอทั้งหมด ${totalApplications} เรื่อง` : 'ไม่มีข้อมูล'}
                </span>
                {hasStatistics && (
                  <span className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">
                    {formatPctLabel(totalRequestedPct, totalRequestedAmount)} ของงบ
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5">
            <div className="w-full bg-slate-100 rounded-full h-1.5 flex overflow-hidden">
              <div
                className="bg-purple-600 h-full transition-all duration-500"
                style={{ width: `${hasStatistics ? rewardRatioPct : 0}%` }}
                title={`เงินรางวัล: ${formatBaht(totalRewardsOnly)}`}
              />
              <div
                className="bg-indigo-500 h-full transition-all duration-500"
                style={{ width: `${hasStatistics ? pageChargeRatioPct : 0}%` }}
                title={`ค่าตีพิมพ์: ${formatBaht(totalPageChargesOnly)}`}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px]">
              <span className="text-purple-700 font-semibold">
                รางวัล: {hasStatistics ? formatBaht(totalRewardsOnly) : '—'}
              </span>
              <span className="text-indigo-700 font-semibold">
                ค่าตีพิมพ์: {hasStatistics ? formatBaht(totalPageChargesOnly) : '—'}
              </span>
            </div>
            <div className="text-[10px] text-amber-700 font-medium">
              {hasStatistics
                ? `รอตรวจ/รออนุมัติ ${underReviewCount} เรื่อง (${formatBaht(underReviewAmount)})`
                : '—'}
            </div>
          </div>
        </div>

        {/* Card 3: Approved & Disbursed (Committed = Transferred + Approved Pending Transfer) */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm hover:shadow transition-shadow flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600">
                {isResearcher
                  ? '3. อนุมัติและรับโอนแล้ว'
                  : isDeptSecretary
                  ? '3. อนุมัติและเบิกจ่ายแล้ว (ภาควิชา)'
                  : '3. อนุมัติและเบิกจ่ายแล้ว'}
              </span>
              <div className="p-2 bg-emerald-50 rounded-lg text-emerald-600 shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-2.5">
              <div className="text-2xl font-bold text-emerald-700 tracking-tight font-prompt">
                {hasStatistics ? formatBaht(committedAmount) : '—'}
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                <span>
                  {hasStatistics ? `อนุมัติสะสม ${committedCount} เรื่อง` : 'ไม่มีข้อมูล'}
                </span>
                {hasStatistics && (
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                    {formatPctLabel(committedPct, committedAmount)} ของงบ
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1 text-[11px]">
            <div className="flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                <span>โอนเงินแล้ว ({hasStatistics ? countPaid : 0} เรื่อง)</span>
              </span>
              <span className="font-bold text-emerald-700">
                {hasStatistics ? formatBaht(totalPaidAmount) : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                <span>อนุมัติรอโอน/ฎีกา ({hasStatistics ? approvedPendingCount : 0} เรื่อง)</span>
              </span>
              <span className="font-bold text-blue-700">
                {hasStatistics ? formatBaht(approvedPendingAmount) : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Card 4: Remaining Budget (or Dept Under-Review for Dept Secretary) */}
        {isDeptSecretary ? (
          <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm hover:shadow transition-shadow flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">
                  4. รอตรวจ/รออนุมัติ (ภาควิชา)
                </span>
                <div className="p-2 bg-amber-50 rounded-lg text-amber-600 shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-2.5">
                <div className="text-2xl font-bold text-amber-700 tracking-tight font-prompt">
                  {hasStatistics ? formatBaht(underReviewAmount) : '—'}
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-amber-700 font-medium">
                  <span>รอตรวจ/รออนุมัติหลักการ {underReviewCount} เรื่อง</span>
                </div>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-100 text-[10px] text-slate-500 leading-relaxed">
              หมายเหตุ: งบประมาณคงเหลือระดับคณะฯ คำนวณรวมทุกภาควิชาจากกรอบ{' '}
              <strong className="text-slate-700">{formatBaht(budgetCeiling)}</strong>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm hover:shadow transition-shadow flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600">
                  {isResearcher ? '4. วงเงินสิทธิ์คงเหลือ' : '4. งบประมาณคงเหลือ'}
                </span>
                <div className={`p-2 rounded-lg shrink-0 ${remainingTone.iconBox}`}>
                  {remainingBudget < 0 ? (
                    <AlertCircle className="w-5 h-5" />
                  ) : (
                    <Banknote className="w-5 h-5" />
                  )}
                </div>
              </div>
              <div className="mt-2.5">
                <div
                  className={`text-2xl font-bold tracking-tight font-prompt ${
                    hasStatistics ? remainingTone.valueText : 'text-slate-900'
                  }`}
                >
                  {hasStatistics ? formatBaht(remainingBudget) : '—'}
                </div>
                <div className="mt-1 flex items-center justify-between gap-1 text-xs">
                  <span className="text-slate-500">
                    {hasStatistics
                      ? `คงเหลือ ${
                          remainingBudget === 0
                            ? '0%'
                            : `${remainingPct.toFixed(1)}%`
                        }`
                      : 'ไม่มีข้อมูล'}
                  </span>
                  {hasStatistics && (
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${remainingTone.badge}`}
                    >
                      {remainingTone.statusLabel}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] space-y-0.5">
              <div className="text-slate-500">
                คาดการณ์หลังหักรอพิจารณา ({hasStatistics ? underReviewCount : 0} เรื่อง):
              </div>
              <div
                className={`font-bold ${
                  projectedRemainingBudget < 0 ? 'text-rose-700' : 'text-slate-800'
                }`}
              >
                {hasStatistics ? `คงเหลือสุทธิ ${formatBaht(projectedRemainingBudget)}` : '—'}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Quartile Breakdown & Process Milestones */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Distribution by Journal Quartile & Regulations */}
        <div className="lg:col-span-2 bg-white rounded-xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 font-prompt">
                การกระจายตัวบทความตามฐานข้อมูลและ Quartile
              </h3>
              <p className="text-xs text-slate-500">
                {isResearcher
                  ? `บทความวิจัยที่ยื่นขอรับการสนับสนุนของท่าน ${periodSubtitleText}`
                  : isDeptSecretary
                  ? `วารสารวิชาการที่ได้รับการตีพิมพ์ (${currentUser?.department || 'ระดับภาควิชา'}) ${periodSubtitleText}`
                  : `วารสารวิชาการที่ได้รับการตีพิมพ์ คณะแพทยศาสตร์ ${periodSubtitleText}`}
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg font-medium">
              Web of Science / Scopus / PubMed / TCI
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-lg border border-blue-200 bg-blue-50/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-blue-900">Q1 Tier 1 (Top 10%)</span>
                <span className="text-[11px] font-bold px-1.5 py-0.5 bg-blue-600 text-white rounded">
                  35,000 บ.
                </span>
              </div>
              <div className="text-2xl font-bold text-blue-950 mt-2 font-prompt">{hasStatistics ? q1Tier1Count : '—'}</div>
              <div className="text-[11px] text-blue-700/80 mt-1">บทความชั้นนำระดับโลก</div>
            </div>

            <div className="p-3.5 rounded-lg border border-teal-200 bg-teal-50/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-teal-900">Quartile 1 (Q1)</span>
                <span className="text-[11px] font-bold px-1.5 py-0.5 bg-teal-600 text-white rounded">
                  25,000 บ.
                </span>
              </div>
              <div className="text-2xl font-bold text-teal-950 mt-2 font-prompt">{hasStatistics ? q1Count : '—'}</div>
              <div className="text-[11px] text-teal-700/80 mt-1">วารสารนานาชาติ Q1</div>
            </div>

            <div className="p-3.5 rounded-lg border border-amber-200 bg-amber-50/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-900">Quartile 2 (Q2)</span>
                <span className="text-[11px] font-bold px-1.5 py-0.5 bg-amber-600 text-white rounded">
                  15,000 บ.
                </span>
              </div>
              <div className="text-2xl font-bold text-amber-950 mt-2 font-prompt">{hasStatistics ? q2Count : '—'}</div>
              <div className="text-[11px] text-amber-700/80 mt-1">วารสารนานาชาติ Q2</div>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">Quartile 3 & 4</span>
                <span className="text-[11px] font-bold px-1.5 py-0.5 bg-slate-600 text-white rounded">
                  5,000 บ.
                </span>
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2 font-prompt">{hasStatistics ? q3Count + q4Count : '—'}</div>
              <div className="text-[11px] text-slate-500 mt-1">นานาชาติ Q3 และ Q4</div>
            </div>

            <div className="p-3.5 rounded-lg border border-emerald-200 bg-emerald-50/50 sm:col-span-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-900">ระดับชาติ TCI (กลุ่ม 1 และ 2)</span>
                <span className="text-[11px] font-bold px-1.5 py-0.5 bg-emerald-600 text-white rounded">
                  1,000 - 2,000 บ.
                </span>
              </div>
              <div className="text-2xl font-bold text-emerald-950 mt-2 font-prompt">{hasStatistics ? tciCount : '—'}</div>
              <div className="text-[11px] text-emerald-700/80 mt-1">วารสารวิชาการระดับชาติผ่านเกณฑ์ TCI</div>
            </div>
          </div>

          {/* Core Regulations Reference Card */}
          <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-lg text-xs space-y-1.5">
            <div className="font-semibold text-slate-800 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-amber-600" />
              <span>สรุปเกณฑ์สำคัญตามประกาศฯ คณะแพทยศาสตร์ (27 พ.ค. 2567)</span>
            </div>
            <ul className="list-disc list-inside text-slate-600 space-y-0.5 text-[11px]">
              <li><strong>คุณสมบัติ:</strong> ต้องเป็น First Author หรือ Corresponding Author ระบุสังกัดคณะแพทยศาสตร์ ม.นเรศวร ชัดเจน</li>
              <li><strong>Co-author:</strong> ขอรับได้เฉพาะวารสารนานาชาติ Q1-Q2 (ได้รับเงินรางวัล 50% และขอได้ 1 คน/บทความ)</li>
              <li><strong>อายุบทความ:</strong> เผยแพร่มาแล้วไม่เกิน 24 เดือนนับถึงวันที่คณะฯ ได้รับเอกสาร</li>
              <li><strong>กรอบวงเงิน:</strong> รวมค่าตีพิมพ์และเงินรางวัลไม่เกิน 150,000 บาท ต่อคนต่อปีงบประมาณ</li>
            </ul>
          </div>
        </div>

        {/* Right 1 Col: Process Pipeline & SLA Monitor */}
        <div className="bg-white rounded-xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900 font-prompt">
              ไทม์ไลน์และระยะเวลา SLA
            </h3>
            <p className="text-xs text-slate-500">
              12 ขั้นตอนปฏิบัติงาน (อ้างอิงมาตรฐาน 19 ขั้นตอนตามประกาศฯ)
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-lg bg-blue-50 border border-blue-100 flex items-start gap-3">
              <div className="w-10 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                1–2/12
              </div>
              <div>
                <span className="font-semibold text-blue-900 block">ยื่นคำขอและตรวจสอบออนไลน์ (อ้างอิง 1–4)</span>
                <span className="text-slate-600 text-[11px]">SLA 1–4 วันทำการ • ยื่นคำขอ &rarr; จนท. ตรวจคุณสมบัติ</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-100 flex items-start gap-3">
              <div className="w-10 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                3–7/12
              </div>
              <div>
                <span className="font-semibold text-indigo-900 block">ขออนุมัติหลักการและกรอบวงเงิน (อ้างอิง 5–12)</span>
                <span className="text-slate-600 text-[11px]">SLA 6–10 วันทำการ • แผน &rarr; การเงิน &rarr; ผู้บริหารอนุมัติ</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-100 flex items-start gap-3">
              <div className="w-10 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                8–12/12
              </div>
              <div>
                <span className="font-semibold text-emerald-900 block">เบิกจ่าย จัดทำฎีกา &amp; โอนเงิน (อ้างอิง 13–19)</span>
                <span className="text-slate-600 text-[11px]">โอนเงินเข้าบัญชีธนาคารภายใน 4 สัปดาห์</span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500">อัตราโอนเงินสำเร็จ:</span>
              <span className="font-bold text-emerald-600">
                {hasStatistics ? `${totalApplications > 0 ? Math.round((countPaid / totalApplications) * 100) : 0}%` : '—'}
              </span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full mt-1.5 overflow-hidden">
              <div 
                className="bg-emerald-600 h-full rounded-full transition-all duration-500" 
                style={{ width: `${hasStatistics && totalApplications > 0 ? (countPaid / totalApplications) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>
      </div>
      {/* GUEST MODE: Show Overview Call-to-Action only (table completely hidden) */}
      {isGuest ? (
        <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-200/80 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold shadow-md shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm sm:text-base font-bold text-slate-900 font-prompt">
                สำหรับคณาจารย์และนักวิจัย คณะแพทยศาสตร์ มหาวิทยาลัยนเรศวร
              </h4>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                เข้าสู่ระบบด้วยบัญชี @nu.ac.th เพื่อยื่นคำขอรับรางวัล, ตรวจสอบเพดานวงเงิน 150,000 บาท/ปีงบประมาณ, และดาวน์โหลดเอกสาร
              </p>
            </div>
          </div>
          <button
            onClick={onOpenLoginModal}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl text-xs shadow-md transition-all flex items-center gap-2 whitespace-nowrap active:scale-95 shrink-0"
          >
            <LogIn className="w-4 h-4 text-amber-400" />
            <span>เข้าสู่ระบบด้วย NU Account</span>
          </button>
        </div>
      ) : (
        /* AUTHENTICATED MODE: Role-Specific Applications Table */
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 font-prompt">
                {isResearcher
                  ? 'รายการคำขอรับเงินรางวัลและค่าตีพิมพ์ของฉัน'
                  : isDeptSecretary
                  ? `รายการคำขอรับเงินรางวัลและค่าตีพิมพ์ใน${currentUser?.department || 'ภาควิชา'}`
                  : 'รายการคำขอรับเงินรางวัลและค่าตีพิมพ์ล่าสุด'}
              </h3>
              <p className="text-xs text-slate-500">
                {isResearcher 
                  ? 'คลิกเพื่อดูไทม์ไลน์ 19 ขั้นตอน และพิมพ์แบบฟอร์มขอรับรางวัลของท่าน' 
                  : 'คลิกเพื่อดูไทม์ไลน์ 19 ขั้นตอน, พิมพ์เอกสารราชการ, หรือตรวจสอบสถานะเงินโอน'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {(currentRole === 'researcher' || currentRole === 'dept_secretary' || currentRole === 'coordinator' || currentRole === 'admin' || currentUser?.role === 'researcher' || currentUser?.role === 'dept_secretary' || currentUser?.role === 'coordinator' || currentUser?.role === 'admin') && (
                <button
                  onClick={onOpenNewSubmission}
                  className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-semibold rounded-xl text-xs sm:text-sm shadow-md transition-all flex items-center gap-2 active:scale-95 font-prompt"
                >
                  <TrendingUp className="w-4 h-4 text-slate-950" />
                  <span>{isDeptSecretary ? 'ยื่นคำขอแทนอาจารย์ / ของตนเอง' : 'ยื่นคำขอรับทุนใหม่'}</span>
                </button>
              )}
              <span className="text-xs text-slate-500 font-medium bg-slate-100 px-3 py-1.5 rounded-full whitespace-nowrap">
                แสดง {displayedApplications.length} รายการ
              </span>
            </div>
          </div>

          {displayedApplications.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <CheckCircle2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium">ยังไม่มีรายการคำขอของท่านในระบบ</p>
              <p className="text-xs text-slate-400 mt-1">กดปุ่ม "ยื่นคำขอรับทุนใหม่" เพื่อเริ่มต้นกรอกข้อมูล</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 text-left">เลขที่ติดตาม (AWP)</th>
                    <th className="px-4 py-3 text-left">นักวิจัย / ภาควิชา</th>
                    <th className="px-4 py-3 text-left">บทความ / วารสาร</th>
                    <th className="px-4 py-3 text-left">Quartile / ฐาน</th>
                    <th className="px-4 py-3 text-right">ยอดเงินรวม</th>
                    <th className="px-4 py-3 text-center">สถานะโครงการ</th>
                    <th className="px-4 py-3 text-center">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {displayedApplications.map((app, idx) => {
                    const stepInfo = get19StepDisplayInfo(app);
                    const isPaid = stepInfo.isActuallyPaid;
                    const rowKey = app.id || `dash-app-${app.trackingNo || 'row'}-${idx}`;
                    return (
                      <tr key={rowKey} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-bold text-slate-900 bg-slate-100 px-2 py-1 rounded border border-slate-200">
                            {app.trackingNo}
                          </span>
                          <span className="block text-[10px] text-slate-500 mt-1">
                            <span className="font-medium text-amber-800 bg-amber-50 px-1 rounded mr-1">ปี {app.fiscalYear}</span>
                            <span>{app.createdAt}</span>
                          </span>
                        </td>

                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{app.applicantName}</div>
                          <div className="text-slate-500 text-[11px]">{app.department}</div>
                        </td>

                        <td className="px-4 py-3 max-w-xs">
                          <div className="font-medium text-slate-800 line-clamp-1" title={app.articleTitle}>
                            {app.articleTitle}
                          </div>
                          <div className="text-[11px] text-slate-500 line-clamp-1 italic">
                            {app.journalName}
                          </div>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
                            {app.quartile === 'Q1_Tier1' ? 'Q1 Tier 1' : app.quartile}
                          </span>
                          <span className="block text-[10px] text-slate-500 mt-0.5">
                            {app.quartile === 'TCI_2' && app.database !== 'TCI Tier 2'
                              ? 'TCI Tier 2'
                              : app.quartile === 'TCI_1' && app.database !== 'TCI Tier 1'
                              ? 'TCI Tier 1'
                              : app.database}
                          </span>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap text-right">
                          <div className="font-bold text-slate-900 font-prompt">
                            {formatBaht(app.totalClaimedAmount)}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            รางวัล: {formatBaht(app.claimedRewardAmount)}
                          </div>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${stepInfo.badgeClass}`}
                            title={`ขั้นตอนที่ ${stepInfo.step}/12 (อ้างอิง 19 ขั้นตอน: ${stepInfo.refSteps}): ${stepInfo.stepTitle}`}
                          >
                            {isPaid && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                            <span>{stepInfo.label}</span>
                          </span>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              onClick={() => onViewApplication(app)}
                              className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="ดูไทม์ไลน์ 19 ขั้นตอน"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => onPrintApplication(app)}
                              className="p-1.5 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                              title="ปริ้นแบบฟอร์มราชการ (AWP69 / บันทึกข้อความ)"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                            {isPaid && (
                              <button
                                onClick={() => onVerifyPayment(app)}
                                className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors"
                                title="ตรวจสอบสลิปโอนเงิน / เลขฎีกา"
                              >
                                <Banknote className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 4. ติดตามการเบิกจ่ายเงินรางวัล & ค่าตีพิมพ์ส่วนของ มหาวิทยาลัยนเรศวร (DRI NU Tracker) */}
      {!isGuest && (
        <NuDisbursementTable
          records={nuDisbursements}
          facultyApps={applications}
          currentUser={currentUser || null}
          currentRole={currentRole}
          onUpdateRecord={onUpdateNuRecord || (() => {})}
          onDeleteRecord={onDeleteNuRecord}
          onImportRecords={onImportNuRecords || (() => {})}
          onOpenFacultyDoc={onPrintApplication}
        />
      )}
    </div>
  );
};
