import React, { useState, useMemo, useEffect } from 'react';
import { 
  Scale, 
  Calendar, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Award, 
  Banknote, 
  ArrowRight, 
  PlusCircle, 
  Edit3, 
  Send, 
  Trash2, 
  Sparkles, 
  CalendarDays, 
  HelpCircle, 
  TrendingUp, 
  FileText, 
  Check, 
  ChevronRight,
  ShieldCheck,
  Building,
  RotateCcw
} from 'lucide-react';
import { ResearchApplication, UserProfile, NuDisbursementRecord, UserRole } from '../types';
import { 
  formatBaht, 
  checkPublication24MonthExpiry, 
  getTrackingPrefix,
  checkArticlePriorClaim,
  resolveApplicationFiscalYear,
  resolveNuFiscalYear
} from '../data/regulations';
import {
  DraftComplianceCheckResult,
  validateDraftReadinessForSubmission,
} from '../utils/draftComplianceUtils';

interface QuotaPlannerViewProps {
  applications: ResearchApplication[];
  nuDisbursements: NuDisbursementRecord[];
  currentUser?: UserProfile | null;
  currentRole?: UserRole;
  onOpenNewSubmission: () => void;
  onEditDraft: (draftApp: ResearchApplication) => void;
  onEditDraftForCompliance?: (draftApp: ResearchApplication) => void;
  onSubmitDraft: (draftApp: ResearchApplication) => void;
  onSubmitSelectedDrafts: (draftApps: ResearchApplication[]) => void;
  onDeleteDraft: (id: string) => void;
  onRestoreDraft?: (id: string) => void;
  onPermanentDeleteDraft?: (id: string) => void;
  onCarryOverDraft: (id: string, targetFiscalYear: number) => void;
  onUndoCarryOver: (id: string, currentFiscalYear: number) => void;
}

export const QuotaPlannerView: React.FC<QuotaPlannerViewProps> = ({
  applications,
  nuDisbursements,
  currentUser,
  currentRole = 'researcher',
  onOpenNewSubmission,
  onEditDraft,
  onEditDraftForCompliance,
  onSubmitDraft,
  onSubmitSelectedDrafts,
  onDeleteDraft,
  onRestoreDraft,
  onPermanentDeleteDraft,
  onCarryOverDraft,
  onUndoCarryOver,
}) => {
  // Selected fiscal year for quota planning (Default: 2570)
  const [selectedFiscalYear, setSelectedFiscalYear] = useState<number>(2570);
  const [selectedDraftIds, setSelectedDraftIds] = useState<Set<string>>(new Set());
  const [draftYearFilter, setDraftYearFilter] = useState<'year_only' | 'all_years'>('year_only');
  const [plannerTab, setPlannerTab] = useState<'drafts' | 'trash'>('drafts');
  const [draftToDelete, setDraftToDelete] = useState<ResearchApplication | null>(null);
  const [draftToPermanentDelete, setDraftToPermanentDelete] = useState<ResearchApplication | null>(null);
  const [incompleteComplianceAlert, setIncompleteComplianceAlert] = useState<{
    mode: 'single' | 'bulk';
    items: Array<{ draft: ResearchApplication; check: DraftComplianceCheckResult }>;
  } | null>(null);

  const openFormForComplianceCheck = (draft: ResearchApplication) => {
    setIncompleteComplianceAlert(null);
    if (onEditDraftForCompliance) {
      onEditDraftForCompliance(draft);
    } else {
      onEditDraft(draft);
    }
  };

  const handleAttemptSubmitSingle = (draft: ResearchApplication) => {
    const check = validateDraftReadinessForSubmission(draft);
    if (!check.isReady) {
      setIncompleteComplianceAlert({
        mode: 'single',
        items: [{ draft, check }],
      });
      return;
    }
    onSubmitDraft(draft);
  };

  const handleAttemptSubmitSelected = (draftList: ResearchApplication[]) => {
    const incompleteItems = draftList
      .map((draft) => ({ draft, check: validateDraftReadinessForSubmission(draft) }))
      .filter((item) => !item.check.isReady);

    if (incompleteItems.length > 0) {
      setIncompleteComplianceAlert({
        mode: 'bulk',
        items: incompleteItems,
      });
      return;
    }
    onSubmitSelectedDrafts(draftList);
    setSelectedDraftIds(new Set());
  };

  // Discover available fiscal years across applications and DRI NU records
  const availableFiscalYears = useMemo(() => {
    const years = new Set<number>([2568, 2569, 2570, 2571]);
    applications.forEach((a) => {
      const fy = resolveApplicationFiscalYear(a);
      if (fy) years.add(fy);
    });
    nuDisbursements.forEach((r) => {
      const fy = resolveNuFiscalYear(r);
      if (fy) years.add(fy);
    });
    return Array.from(years).sort((a, b) => a - b);
  }, [applications, nuDisbursements]);

  // Researcher identification
  const userLastName = currentUser?.name.trim().split(' ').pop()?.toLowerCase() || '';
  const userEmail = currentUser?.email?.toLowerCase() || '';

  const isMyApplication = (a: ResearchApplication) => {
    if (userEmail && a.email && a.email.toLowerCase() === userEmail) return true;
    if (currentUser?.id && (a as any).userId && (a as any).userId === currentUser.id) return true;
    if (currentUser?.name && a.applicantName) {
      const cleanCurrent = String(currentUser.name).replace(/^(นพ\.|พญ\.|ผศ\.|รศ\.|ศ\.|ดร\.|นาย|นาง|นางสาว|\s)+/g, '').trim().toLowerCase();
      const cleanApplicant = String(a.applicantName).replace(/^(นพ\.|พญ\.|ผศ\.|รศ\.|ศ\.|ดร\.|นาย|นาง|นางสาว|\s)+/g, '').trim().toLowerCase();
      if (cleanCurrent && cleanApplicant && (cleanApplicant.includes(cleanCurrent) || cleanCurrent.includes(cleanApplicant))) {
        return true;
      }
    }
    if (userLastName && a.applicantName && a.applicantName.toLowerCase().includes(userLastName)) {
      return true;
    }
    return false;
  };

  const isMyNuRecord = (r: NuDisbursementRecord) => {
    if (!r.researcherName) return false;
    const cleanR = String(r.researcherName).replace(/^(นพ\.|พญ\.|ผศ\.|รศ\.|ศ\.|ดร\.|นาย|นาง|นางสาว|\s)+/g, '').trim().toLowerCase();
    if (currentUser?.name) {
      const cleanCurrent = String(currentUser.name).replace(/^(นพ\.|พญ\.|ผศ\.|รศ\.|ศ\.|ดร\.|นาย|นาง|นางสาว|\s)+/g, '').trim().toLowerCase();
      if (cleanCurrent && cleanR && (cleanR.includes(cleanCurrent) || cleanCurrent.includes(cleanR))) {
        return true;
      }
    }
    if (userLastName && r.researcherName.toLowerCase().includes(userLastName)) {
      return true;
    }
    return false;
  };

  // =========================================================================
  // 1. วงเงิน คณะแพทยศาสตร์ (Faculty Quota: Max 150,000 THB)
  // =========================================================================
  const MAX_FACULTY_QUOTA = 150000;

  const mySubmittedApps = useMemo(() => {
    return applications.filter((a) => isMyApplication(a) && a.status !== 'draft');
  }, [applications, userEmail, userLastName, currentUser?.name, currentUser?.id]);

  // Submitted apps strictly for the selected fiscal year
  const mySubmittedInYear = useMemo(() => {
    return mySubmittedApps.filter((a) => resolveApplicationFiscalYear(a) === selectedFiscalYear);
  }, [mySubmittedApps, selectedFiscalYear]);

  const facultyPaidRecords = useMemo(() => {
    return mySubmittedInYear.filter((a) => a.status === 'paid');
  }, [mySubmittedInYear]);

  const facultyPendingRecords = useMemo(() => {
    return mySubmittedInYear.filter((a) => a.status !== 'paid' && a.status !== 'rejected');
  }, [mySubmittedInYear]);

  const facultyPaid = facultyPaidRecords.reduce(
    (sum, a) => sum + (a.actualPaidAmount || a.totalClaimedAmount || 0),
    0
  );

  const facultyPending = facultyPendingRecords.reduce(
    (sum, a) => sum + (a.totalClaimedAmount || 0),
    0
  );

  const facultyUsed = facultyPaid + facultyPending;
  const facultyRemaining = Math.max(0, MAX_FACULTY_QUOTA - facultyUsed);

  // =========================================================================
  // 2. วงเงิน DRI NU มหาวิทยาลัยนเรศวร (Max 100,000 THB)
  // =========================================================================
  const MAX_NU_QUOTA = 100000;

  const allMyNuRecords = useMemo(() => {
    return nuDisbursements.filter((r) => isMyNuRecord(r));
  }, [nuDisbursements, userLastName, currentUser?.name]);

  const nuInYearRecords = useMemo(() => {
    return allMyNuRecords.filter((r) => resolveNuFiscalYear(r) === selectedFiscalYear);
  }, [allMyNuRecords, selectedFiscalYear]);

  const nuPaidRecords = useMemo(() => {
    return nuInYearRecords.filter((r) => r.status === 'จ่ายเงินแล้ว');
  }, [nuInYearRecords]);

  const nuPendingRecords = useMemo(() => {
    return nuInYearRecords.filter((r) => r.status !== 'จ่ายเงินแล้ว' && r.status !== 'ไม่อนุมัติ' && r.status !== 'ไม่เข้าเกณฑ์ มน.');
  }, [nuInYearRecords]);

  const nuPaid = nuPaidRecords.reduce((sum, r) => sum + (r.totalAmount || 0), 0);
  const nuPending = nuPendingRecords.reduce((sum, r) => sum + (r.totalAmount || 0), 0);
  const nuUsed = nuPaid + nuPending;
  const nuRemaining = Math.max(0, MAX_NU_QUOTA - nuUsed);

  // =========================================================================
  // 3. รายการบทความที่บันทึกไว้ก่อนส่งเบิก (Draft / Prepared Articles)
  // =========================================================================
  const isStaffOrAdmin = currentRole === 'admin' || currentRole === 'coordinator';
  const isDeptSecretary = currentRole === 'dept_secretary';
  const userDeptNorm = (currentUser?.department || '').trim().toLowerCase();
  const [draftScopeFilter, setDraftScopeFilter] = useState<'all' | 'mine'>(isStaffOrAdmin || isDeptSecretary ? 'all' : 'mine');

  useEffect(() => {
    setSelectedDraftIds(new Set());
  }, [selectedFiscalYear, draftYearFilter]);

  // Draft counts for current fiscal year vs all years
  const allDraftsInYearCount = useMemo(() => {
    return applications.filter((a) => a.status === 'draft' && resolveApplicationFiscalYear(a) === selectedFiscalYear).length;
  }, [applications, selectedFiscalYear]);

  const allDraftsTotalCount = useMemo(() => {
    return applications.filter((a) => a.status === 'draft').length;
  }, [applications]);

  const myDraftsInYearCount = useMemo(() => {
    return applications.filter((a) => {
      if (a.status !== 'draft') return false;
      if (resolveApplicationFiscalYear(a) !== selectedFiscalYear) return false;
      return isMyApplication(a);
    }).length;
  }, [applications, selectedFiscalYear, userEmail, userLastName, currentUser?.name, currentUser?.id]);

  const myDraftsTotalCount = useMemo(() => {
    return applications.filter((a) => a.status === 'draft' && isMyApplication(a)).length;
  }, [applications, userEmail, userLastName, currentUser?.name, currentUser?.id]);

  // Draft/Prepared applications (status === 'draft')
  // Researcher can ONLY see their own applications: "นักวิจัย แก้ไขได้เฉพาะคำขอของตัวเอง"
  const myDraftApps = useMemo(() => {
    const drafts = applications.filter((a) => {
      if (a.status !== 'draft') return false;
      
      // Fiscal year filter
      if (draftYearFilter === 'year_only') {
        if (resolveApplicationFiscalYear(a) !== selectedFiscalYear) return false;
      }

      // Role & Scope filtering
      if (currentRole === 'researcher') {
        return isMyApplication(a);
      }
      if (isDeptSecretary) {
        if (draftScopeFilter === 'all') {
          const appDeptNorm = (a.department || '').trim().toLowerCase();
          return Boolean(userDeptNorm && (appDeptNorm === userDeptNorm || appDeptNorm.includes(userDeptNorm) || userDeptNorm.includes(appDeptNorm)));
        }
        return isMyApplication(a);
      }
      if (isStaffOrAdmin && draftScopeFilter === 'all') {
        return true;
      }
      return isMyApplication(a);
    });

    // SORTING: Oldest publishedDate first (highest 24-month urgency!)
    return drafts.sort((a, b) => {
      const dateA = a.publishedDate ? new Date(a.publishedDate).getTime() : 0;
      const dateB = b.publishedDate ? new Date(b.publishedDate).getTime() : 0;
      return dateA - dateB;
    });
  }, [applications, userEmail, userLastName, currentUser?.name, currentUser?.id, currentUser?.department, currentRole, draftScopeFilter, isStaffOrAdmin, isDeptSecretary, userDeptNorm, selectedFiscalYear, draftYearFilter]);

  // Trash Bin drafts (status === 'trash')
  const trashDraftApps = useMemo(() => {
    const trashed = applications.filter((a) => {
      if (a.status !== 'trash') return false;
      if (currentRole === 'researcher') {
        return isMyApplication(a);
      }
      if (isDeptSecretary) {
        if (draftScopeFilter === 'all') {
          const appDeptNorm = (a.department || '').trim().toLowerCase();
          return Boolean(userDeptNorm && (appDeptNorm === userDeptNorm || appDeptNorm.includes(userDeptNorm) || userDeptNorm.includes(appDeptNorm)));
        }
        return isMyApplication(a);
      }
      if (isStaffOrAdmin && draftScopeFilter === 'all') {
        return true;
      }
      return isMyApplication(a);
    });

    return trashed.sort((a, b) => {
      const dateA = a.deletedAt ? new Date(a.deletedAt).getTime() : 0;
      const dateB = b.deletedAt ? new Date(b.deletedAt).getTime() : 0;
      return dateB - dateA;
    });
  }, [applications, userEmail, userLastName, currentUser?.name, currentUser?.id, currentUser?.department, currentRole, draftScopeFilter, isStaffOrAdmin, isDeptSecretary, userDeptNorm]);

  // Selected drafts for simulation
  const selectedDraftsList = useMemo(() => {
    return myDraftApps.filter((d) => selectedDraftIds.has(d.id));
  }, [myDraftApps, selectedDraftIds]);

  const simulatedSelectedTotal = useMemo(() => {
    return selectedDraftsList.reduce((sum, d) => sum + (d.totalClaimedAmount || 0), 0);
  }, [selectedDraftsList]);

  const netRemainingAfterSelected = facultyRemaining - simulatedSelectedTotal;
  const isSelectedExceedingQuota = simulatedSelectedTotal > facultyRemaining;

  // Toggle selection for simulation
  const handleToggleSelectDraft = (id: string) => {
    setSelectedDraftIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAllDrafts = () => {
    if (selectedDraftIds.size === myDraftApps.length) {
      setSelectedDraftIds(new Set());
    } else {
      setSelectedDraftIds(new Set(myDraftApps.map((d) => d.id)));
    }
  };

  // Auto-Select by 24-Month Urgency within remaining quota
  const handleAutoRecommendSelection = () => {
    let currentSum = 0;
    const recommended = new Set<string>();

    for (const draft of myDraftApps) {
      const draftAmount = draft.totalClaimedAmount || 0;
      if (currentSum + draftAmount <= facultyRemaining) {
        recommended.add(draft.id);
        currentSum += draftAmount;
      }
    }

    setSelectedDraftIds(recommended);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: Context & Goals */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl border border-indigo-900/40 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-8 -translate-y-8 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>เครื่องมือวางแผนและจัดสรรวงเงิน (Strategy & Quota Planner)</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-prompt text-white tracking-tight">
              เตรียมบทความและตรวจสอบวงเงินประจำปีงบประมาณ
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              ช่วยอาจารย์ตรวจสอบและตรวจเลือกบทความวิจัยที่จะส่งเบิกรางวัลในแต่ละปีงบประมาณ เพื่อให้ได้ประโยชน์สูงสุดตามกรอบวงเงิน 
              <strong className="text-amber-300"> 150,000 บาท (คณะฯ)</strong> และ 
              <strong className="text-blue-300"> 100,000 บาท (ม.นเรศวร)</strong> 
              พร้อมจัดลำดับความเร่งด่วนตามกฎการขอรับรางวัลภายใน 
              <strong className="text-emerald-300"> 24 เดือนหลังตีพิมพ์</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Fiscal Year Selector */}
            <div className="flex items-center bg-slate-800/90 border border-slate-700 rounded-xl p-1 text-xs">
              {availableFiscalYears.map((fy) => (
                <button
                  key={fy}
                  onClick={() => setSelectedFiscalYear(fy)}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                    selectedFiscalYear === fy
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                  }`}
                >
                  ปีงบ {fy}
                </button>
              ))}
            </div>

            <button
              onClick={onOpenNewSubmission}
              className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-xs shadow-lg shadow-amber-500/20 transition-all transform active:scale-95 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-slate-950" />
              <span>บันทึกเตรียมเบิกบทความใหม่</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards: Dual Quota Tracking (Faculty 150k + DRI NU 100k) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card 1: Faculty of Medicine Quota (150,000 THB) */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
                <Building className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 font-prompt">
                  วงเงินคณะแพทยศาสตร์ (ประจำปีงบ {selectedFiscalYear})
                </h3>
                <span className="text-[11px] text-slate-500">
                  ตามประกาศคณะฯ ข้อ 12: ไม่เกิน 150,000 บาท/คน/ปีงบประมาณ
                </span>
              </div>
            </div>
            <span className="px-2.5 py-1 bg-purple-50 text-purple-700 border border-purple-200 rounded-lg text-xs font-bold font-prompt">
              เพดาน 150,000 บ.
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[11px] text-slate-500 block">โอนจ่ายแล้ว</span>
              <span className="text-base font-bold text-emerald-700 font-prompt">
                {formatBaht(facultyPaid)}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                ({facultyPaidRecords.length} คำขอ)
              </span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[11px] text-slate-500 block">อยู่ระหว่างเบิก</span>
              <span className="text-base font-bold text-amber-700 font-prompt">
                {formatBaht(facultyPending)}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                ({facultyPendingRecords.length} คำขอ)
              </span>
            </div>
            <div className="p-3 bg-purple-50/70 rounded-xl border border-purple-100">
              <span className="text-[11px] text-purple-900 font-semibold block">วงเงินคงเหลือ</span>
              <span className="text-base font-bold text-purple-700 font-prompt">
                {formatBaht(facultyRemaining)}
              </span>
              <span className="text-[10px] text-purple-600/70 block mt-0.5">
                {facultyRemaining <= 0 ? 'เต็มเพดานแล้ว' : 'สามารถเบิกได้อีก'}
              </span>
            </div>
          </div>

          {/* Faculty Quota Progress Bar */}
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">
                ใช้ไปแล้ว {formatBaht(facultyUsed)} จาก {formatBaht(MAX_FACULTY_QUOTA)}
              </span>
              <span className="font-bold text-slate-700">
                {Math.round((facultyUsed / MAX_FACULTY_QUOTA) * 100)}%
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden flex">
              <div 
                className="bg-emerald-500 h-full transition-all duration-300" 
                style={{ width: `${(facultyPaid / MAX_FACULTY_QUOTA) * 100}%` }}
                title="จ่ายแล้ว"
              />
              <div 
                className="bg-amber-400 h-full transition-all duration-300" 
                style={{ width: `${(facultyPending / MAX_FACULTY_QUOTA) * 100}%` }}
                title="อยู่ระหว่างเบิก"
              />
            </div>
          </div>

          {/* Simulation Result if drafts are selected */}
          {selectedDraftIds.size > 0 && (
            <div className={`p-3.5 rounded-xl border transition-all text-xs flex items-center justify-between ${
              isSelectedExceedingQuota 
                ? 'bg-rose-50 border-rose-200 text-rose-900' 
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}>
              <div className="flex items-center gap-2">
                {isSelectedExceedingQuota ? (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                )}
                <div>
                  <span className="font-semibold block">
                    {isSelectedExceedingQuota 
                      ? `⚠️ ยอดที่เลือกเกินวงเงินคงเหลือ ${formatBaht(Math.abs(netRemainingAfterSelected))}`
                      : `✅ ยอดที่เลือก (${formatBaht(simulatedSelectedTotal)}) สามารถเบิกได้ครบถ้วน`}
                  </span>
                  <span className="text-[11px] opacity-80">
                    คงเหลือสุทธิหลังส่งเบิก: {formatBaht(Math.max(0, netRemainingAfterSelected))}
                  </span>
                </div>
              </div>
              <span className="font-bold font-prompt text-sm">
                {selectedDraftIds.size} เรื่อง
              </span>
            </div>
          )}

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-purple-600" />
              <span>สรุปคำขอคณะฯ ปีงบ {selectedFiscalYear}:</span>
            </div>
            <span className="font-semibold text-slate-800 font-prompt">
              รวม {facultyPaidRecords.length + facultyPendingRecords.length} คำขอ ({formatBaht(facultyUsed)})
            </span>
          </div>
        </div>

        {/* Card 2: DRI NU Quota (100,000 THB) */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 font-prompt">
                  กองการวิจัยและนวัตกรรม ม.นเรศวร (DRI NU)
                </h3>
                <span className="text-[11px] text-slate-500">
                  ตามประกาศ มน.: สนับสนุนไม่เกิน 100,000 บาท/คน/ปีงบประมาณ
                </span>
              </div>
            </div>
            <span className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold font-prompt">
              เพดาน 100,000 บ.
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[11px] text-slate-500 block">จ่ายเงิน มน. แล้ว</span>
              <span className="text-base font-bold text-emerald-700 font-prompt">
                {formatBaht(nuPaid)}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                ({nuPaidRecords.length} รายการ)
              </span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-[11px] text-slate-500 block">ยื่นคำร้อง มน. แล้ว</span>
              <span className="text-base font-bold text-amber-700 font-prompt">
                {formatBaht(nuPending)}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                ({nuPendingRecords.length} รายการ)
              </span>
            </div>
            <div className="p-3 bg-blue-50/70 rounded-xl border border-blue-100">
              <span className="text-[11px] text-blue-900 font-semibold block">วงเงินคงเหลือ มน.</span>
              <span className="text-base font-bold text-blue-700 font-prompt">
                {formatBaht(nuRemaining)}
              </span>
              <span className="text-[10px] text-blue-600/70 block mt-0.5">
                {nuRemaining <= 0 ? 'เต็มเพดานแล้ว' : 'สามารถเบิกได้อีก'}
              </span>
            </div>
          </div>

          {/* NU Quota Progress Bar */}
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">
                เบิก มน. แล้ว {formatBaht(nuUsed)} จาก {formatBaht(MAX_NU_QUOTA)}
              </span>
              <span className="font-bold text-slate-700">
                {Math.round((nuUsed / MAX_NU_QUOTA) * 100)}%
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden flex">
              <div 
                className="bg-emerald-500 h-full transition-all duration-300" 
                style={{ width: `${(nuPaid / MAX_NU_QUOTA) * 100}%` }}
                title="มน. จ่ายแล้ว"
              />
              <div 
                className="bg-amber-400 h-full transition-all duration-300" 
                style={{ width: `${(nuPending / MAX_NU_QUOTA) * 100}%` }}
                title="มน. อยู่ระหว่างเบิก"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>ประวัติเบิกจ่าย มน. ปีงบ {selectedFiscalYear}:</span>
            </div>
            <span className="font-semibold text-slate-800 font-prompt">
              พบ {nuInYearRecords.length} รายการ (จากทั้งหมด {allMyNuRecords.length} รายการ)
            </span>
          </div>
        </div>
      </div>

      {/* Drafts & Prepared Articles Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Planner Navigation Tabs */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 pt-3 bg-white">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlannerTab('drafts')}
              className={`pb-3 px-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
                plannerTab === 'drafts'
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>รายการเตรียมเบิก</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                plannerTab === 'drafts' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'
              }`}>
                {myDraftApps.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPlannerTab('trash')}
              className={`pb-3 px-3 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
                plannerTab === 'trash'
                  ? 'border-rose-600 text-rose-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Trash2 className="w-4 h-4" />
              <span>ถังขยะ</span>
              {trashDraftApps.length > 0 && (
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                  plannerTab === 'trash' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-600'
                }`}>
                  {trashDraftApps.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {plannerTab === 'drafts' ? (
          <>
        {/* Section Header & Strategy Bar */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/70 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 font-prompt flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <span>รายการบทความที่บันทึกไว้ก่อนส่งเบิก (Prepared Articles)</span>
              </h3>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800 font-prompt">
                {myDraftApps.length} เรื่อง {draftYearFilter === 'year_only' ? `(ปีงบ ${selectedFiscalYear})` : '(ทุกปี)'}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              เรียงลำดับตาม <strong className="text-slate-700">วันที่ตีพิมพ์เผยแพร่ (เก่าสุดขึ้นก่อน)</strong> เพื่อให้ท่านเลือกลำดับบทความที่ใกล้ครบ 24 เดือนก่อน โดยรายการที่ส่งเบิกแล้วจะไม่แสดงในหน้านี้
            </p>
          </div>

          {/* Action Tools */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Draft Year Toggle Filter */}
            <div className="bg-slate-200/90 p-0.5 rounded-lg flex items-center text-xs mr-1">
              <button
                onClick={() => setDraftYearFilter('year_only')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  draftYearFilter === 'year_only'
                    ? 'bg-white text-indigo-900 shadow-2xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title={`แสดงเฉพาะบทความที่วางแผนเบิกในปีงบ ${selectedFiscalYear}`}
              >
                ปีงบ {selectedFiscalYear} ({isStaffOrAdmin && draftScopeFilter === 'all' ? allDraftsInYearCount : myDraftsInYearCount})
              </button>
              <button
                onClick={() => setDraftYearFilter('all_years')}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  draftYearFilter === 'all_years'
                    ? 'bg-white text-indigo-900 shadow-2xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="แสดงบทความที่เตรียมไว้ทุกปีงบประมาณ"
              >
                ทุกปี ({isStaffOrAdmin && draftScopeFilter === 'all' ? allDraftsTotalCount : myDraftsTotalCount})
              </button>
            </div>
                        {/* Scope Toggle for Coordinator / Admin / Department Secretary */}
            {(isStaffOrAdmin || isDeptSecretary) && (
              <div className="bg-slate-200/90 p-0.5 rounded-lg flex items-center text-xs mr-1">
                <button
                  onClick={() => setDraftScopeFilter('all')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    draftScopeFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {isDeptSecretary ? `ร่างใน${currentUser?.department || 'ภาควิชา'}` : `ร่างทั้งหมด (${draftYearFilter === 'year_only' ? allDraftsInYearCount : allDraftsTotalCount})`}
                </button>
                <button
                  onClick={() => setDraftScopeFilter('mine')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    draftScopeFilter === 'mine'
                      ? 'bg-white text-blue-700 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  เฉพาะของฉัน ({draftYearFilter === 'year_only' ? myDraftsInYearCount : myDraftsTotalCount})
                </button>
              </div>
            )}

            {myDraftApps.length > 0 && (
              <>
                <button
                  onClick={handleAutoRecommendSelection}
                  title="ระบบคำนวณและเลือกบทความที่ใกล้หมดอายุ 24 เดือนให้อัตโนมัติภายใต้วงเงินคงเหลือ"
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>แนะนำบทความที่ควรเบิกก่อน</span>
                </button>

                <button
                  onClick={handleSelectAllDrafts}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                >
                  {selectedDraftIds.size === myDraftApps.length ? 'ยกเลิกเลือกทั้งหมด' : 'เลือกทั้งหมด'}
                </button>
              </>
            )}

            {selectedDraftIds.size > 0 && (
              <button
                onClick={() => handleAttemptSubmitSelected(selectedDraftsList)}
                disabled={isSelectedExceedingQuota}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-md ${
                  isSelectedExceedingQuota
                    ? 'bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed shadow-none'
                    : 'bg-blue-700 hover:bg-blue-800 text-white cursor-pointer active:scale-95'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>ส่งเบิกที่เลือก ({selectedDraftIds.size} เรื่อง - {formatBaht(simulatedSelectedTotal)})</span>
              </button>
            )}
          </div>
        </div>

        {/* Prepared Articles Table */}
        {myDraftApps.length === 0 ? (
          <div className="p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-500 mx-auto flex items-center justify-center">
              <FileText className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-slate-800 font-prompt">
                ยังไม่มีบทความที่บันทึกเตรียมเบิกไว้
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                อาจารย์สามารถกรอกข้อมูลบทความที่ตีพิมพ์ในปี 2026 แล้วกดปุ่ม <strong>"บันทึกร่างเตรียมเบิก"</strong> เพื่อนำมาวางแผนจัดสรรวงเงินและตรวจสอบอายุ 24 เดือนได้ล่วงหน้า
              </p>
            </div>
            <button
              onClick={onOpenNewSubmission}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>บันทึกเตรียมเบิกบทความแรก</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/80 text-slate-700 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={selectedDraftIds.size === myDraftApps.length && myDraftApps.length > 0}
                      onChange={handleSelectAllDrafts}
                      className="rounded text-indigo-600 focus:ring-indigo-500"
                    />
                  </th>
                  <th className="py-3 px-3">ลำดับ</th>
                  <th className="py-3 px-4 min-w-[140px]">วันที่ตีพิมพ์ & อายุ 24 เดือน</th>
                  <th className="py-3 px-4 min-w-[280px]">ชื่อบทความวิจัย / วารสาร</th>
                  <th className="py-3 px-3">Quartile</th>
                  <th className="py-3 px-3 text-right">เงินรางวัล</th>
                  <th className="py-3 px-3 text-right">ค่าเพจชาร์จ</th>
                  <th className="py-3 px-3 text-right">รวมที่จะได้รับ</th>
                  <th className="py-3 px-3 text-center">ปีงบที่วางแผน</th>
                  <th className="py-3 px-4 text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myDraftApps.map((draft, idx) => {
                  const isSelected = selectedDraftIds.has(draft.id);
                  const expiryInfo = checkPublication24MonthExpiry(draft.publishedDate);

                  return (
                    <tr 
                      key={draft.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isSelected ? 'bg-indigo-50/40' : ''
                      }`}
                    >
                      {/* Checkbox for simulation */}
                      <td className="py-3 px-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectDraft(draft.id)}
                          className="rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>

                      <td className="py-3 px-3 text-slate-500 font-mono text-center">
                        {idx + 1}
                      </td>

                      {/* Publication Date & 24-Month Urgency Badge */}
                      <td className="py-3 px-4 space-y-1">
                        <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{draft.publishedDate || '-'}</span>
                        </div>
                        <div>
                          {expiryInfo.urgency === 'urgent' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300 animate-pulse">
                              <AlertTriangle className="w-3 h-3 text-rose-600" />
                              {expiryInfo.label}
                            </span>
                          )}
                          {expiryInfo.urgency === 'warning' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-300">
                              <Clock className="w-3 h-3 text-amber-600" />
                              {expiryInfo.label}
                            </span>
                          )}
                          {expiryInfo.urgency === 'safe' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              {expiryInfo.label}
                            </span>
                          )}
                          {expiryInfo.urgency === 'expired' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-700 border border-slate-300">
                              {expiryInfo.label}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 block">
                          หมดสิทธิ์: {expiryInfo.expiryDateStr}
                        </span>
                      </td>

                      {/* Article Title, Journal & Prior Claim Status */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 line-clamp-2 leading-snug">
                          {draft.articleTitle}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                          <span className="italic">{draft.journalName}</span>
                          {draft.doi && (
                            <span className="font-mono text-slate-400 text-[10px]">DOI: {draft.doi}</span>
                          )}
                        </div>

                        {/* If draft has a returned tracking number, show badge */}
                        {draft.trackingNo && draft.trackingNo !== 'DRAFT' && !draft.trackingNo.startsWith('DRAFT-') && (
                          <div className="mt-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 font-mono shadow-2xs" title="รายการนี้ถูกส่งคืนจากตารางคำขอเพื่อแก้ไข โดยจะคงรหัสเดิมเมื่อส่งเบิกใหม่">
                              <RotateCcw className="w-2.5 h-2.5 text-amber-700" />
                              <span>ส่งคืนแก้ไข (รหัสคำขอเดิม: {draft.trackingNo})</span>
                            </span>
                          </div>
                        )}

                        {/* Researcher info if staff/admin viewing all */}
                        {(isStaffOrAdmin || draftScopeFilter === 'all') && (
                          <div className="text-[10px] text-slate-600 mt-1 flex items-center gap-1.5 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 w-fit">
                            <span className="text-slate-400">ผู้ขอรับทุน:</span>
                            <span className="font-semibold text-slate-800">{draft.applicantName || 'ไม่ระบุชื่อ'}</span>
                            <span className="text-slate-400">•</span>
                            <span>{draft.department || 'คณะแพทยศาสตร์'}</span>
                          </div>
                        )}

                        {/* Status Check (มน. & คณะ ทั้งปีเก่า 2568, 2569 และปีปัจจุบัน 2570) */}
                        {(() => {
                          const priorClaim = checkArticlePriorClaim(draft.articleTitle, draft.doi, nuDisbursements);
                          if (priorClaim.summaryBadge.status === 'unclaimed') {
                            return (
                              <div className="mt-1.5 flex items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>ยังไม่มีประวัติเบิกจ่าย (สิทธิ์สมบูรณ์ ทั้ง มน. และ คณะฯ)</span>
                                </span>
                              </div>
                            );
                          }
                          return (
                            <div className="mt-1.5 flex flex-col gap-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${
                                  priorClaim.summaryBadge.status === 'paid_both'
                                    ? 'bg-rose-100 text-rose-800 border-rose-300'
                                    : priorClaim.summaryBadge.status === 'paid_nu_only'
                                    ? 'bg-blue-100 text-blue-800 border-blue-300'
                                    : priorClaim.summaryBadge.status === 'paid_faculty_only'
                                    ? 'bg-purple-100 text-purple-800 border-purple-300'
                                    : 'bg-amber-100 text-amber-800 border-amber-300'
                                }`}>
                                  {priorClaim.summaryBadge.status === 'paid_both' && <AlertTriangle className="w-3 h-3 text-rose-600" />}
                                  {priorClaim.summaryBadge.status === 'paid_nu_only' && <ShieldCheck className="w-3 h-3 text-blue-600" />}
                                  {priorClaim.summaryBadge.status === 'paid_faculty_only' && <Building className="w-3 h-3 text-purple-600" />}
                                  {priorClaim.summaryBadge.status === 'in_progress' && <Clock className="w-3 h-3 text-amber-600" />}
                                  <span>{priorClaim.summaryBadge.label}</span>
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-500 leading-tight">
                                {priorClaim.summaryBadge.details}
                              </span>
                            </div>
                          );
                        })()}
                        {/* Qualification (4 items) & PDPA Consent Readiness Badge */}
                        {(() => {
                          const readiness = validateDraftReadinessForSubmission(draft);
                          if (readiness.isReady) {
                            return (
                              <div className="mt-1.5 flex items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-teal-50 text-teal-800 border border-teal-200">
                                  <ShieldCheck className="w-3 h-3 text-teal-600" />
                                  <span>รับรองคุณสมบัติครบ 4/4 & ยินยอม PDPA พร้อมส่งเบิก</span>
                                </span>
                              </div>
                            );
                          }
                          return (
                            <div className="mt-1.5">
                              <button
                                type="button"
                                onClick={() => openFormForComplianceCheck(draft)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-300 transition-colors cursor-pointer"
                                title="คลิกเพื่อเปิดแบบฟอร์มไปยืนยันการรับรองคุณสมบัติผู้ขอรับทุนและการยินยอม PDPA ให้ครบถ้วน"
                              >
                                <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
                                <span>
                                  ยังไม่ครบ: คุณสมบัติ {readiness.complianceCount}/4
                                  {readiness.missingPdpa ? ' • ยังไม่ยินยอม PDPA' : ''}
                                  {readiness.missingBasicFields.length > 0 ? ` • ขาด${readiness.missingBasicFields[0]}` : ''}
                                  {' '}(คลิกตรวจเช็ค)
                                </span>
                              </button>
                            </div>
                          );
                        })()}
                      </td>

                      {/* Quartile Badge */}
                      <td className="py-3 px-3">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                          draft.quartile === 'Q1' || draft.quartile === 'Q1_Tier1'
                            ? 'bg-blue-100 text-blue-800 border border-blue-200'
                            : draft.quartile === 'Q2'
                            ? 'bg-teal-100 text-teal-800 border border-teal-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}>
                          {draft.quartile}
                        </span>
                      </td>

                      {/* Financial Amounts */}
                      <td className="py-3 px-3 text-right font-medium text-slate-700">
                        {formatBaht(draft.claimedRewardAmount || 0)}
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-slate-700">
                        {formatBaht(draft.approvedPageChargeAmount || 0)}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-slate-900 font-prompt">
                        {formatBaht(draft.totalClaimedAmount || 0)}
                      </td>

                      {/* Planned Fiscal Year with Carry-over button */}
                      <td className="py-3 px-3 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                            resolveApplicationFiscalYear(draft) === selectedFiscalYear
                              ? 'bg-indigo-100 text-indigo-800 font-bold border border-indigo-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}>
                            ปี {resolveApplicationFiscalYear(draft)}
                          </span>
                          {draft.isCarryOverToNextYear && (
                            <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[9px] font-semibold border border-amber-300">
                              เลื่อนปีงบ
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Action buttons */}
                      <td className="py-3 px-4 text-center">
                        {(() => {
                          const appDeptNorm = (draft.department || '').trim().toLowerCase();
                          const isSameDept = Boolean(isDeptSecretary && userDeptNorm && (appDeptNorm === userDeptNorm || appDeptNorm.includes(userDeptNorm) || userDeptNorm.includes(appDeptNorm)));
                          const canEditThisDraft = isStaffOrAdmin || isSameDept || isMyApplication(draft);
                          const currentDraftFy = resolveApplicationFiscalYear(draft);

                          return (
                            <div className="flex items-center justify-center gap-1.5">
                              {/* Submit Now */}
                              <button
                                onClick={() => canEditThisDraft && handleAttemptSubmitSingle(draft)}
                                disabled={!canEditThisDraft}
                                title={
                                  !canEditThisDraft
                                    ? "นักวิจัยสามารถส่งคำขอได้เฉพาะของตนเองเท่านั้น"
                                    : validateDraftReadinessForSubmission(draft).isReady
                                    ? "ส่งคำขอออนไลน์เข้าระบบตรวจเอกสารทันที"
                                    : "ต้องรับรองคุณสมบัติผู้ขอรับทุนและให้ความยินยอม PDPA ให้ครบถ้วนก่อนส่งเบิก (คลิกเพื่อตรวจสอบ)"
                                }
                                className={`p-1.5 rounded-lg border transition-colors ${
                                  !canEditThisDraft
                                    ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-50'
                                    : validateDraftReadinessForSubmission(draft).isReady
                                    ? 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200 cursor-pointer'
                                    : 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-300 cursor-pointer'
                                }`}
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>

                              {/* Edit Draft */}
                              <button
                                onClick={() => canEditThisDraft && onEditDraft(draft)}
                                disabled={!canEditThisDraft}
                                title={canEditThisDraft ? "แก้ไขข้อมูลบทความนี้" : "นักวิจัยสามารถแก้ไขได้เฉพาะคำขอของตนเองเท่านั้น"}
                                className={`p-1.5 rounded-lg transition-colors ${
                                  canEditThisDraft
                                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer'
                                    : 'bg-slate-50 text-slate-400 cursor-not-allowed opacity-50'
                                }`}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>

                              {/* Carry-over to Next Fiscal Year / Undo Carry-Over */}
                              {draft.isCarryOverToNextYear ? (
                                // ปุ่ม Undo: ส่งคืนกลับมาปีก่อนหน้า
                                <button
                                  onClick={() => canEditThisDraft && onUndoCarryOver(draft.id, currentDraftFy - 1)}
                                  disabled={!canEditThisDraft}
                                  title={canEditThisDraft
                                    ? `↩️ ส่งคืนกลับมาปีงบประมาณ ${currentDraftFy - 1} (ยกเลิกการเลื่อนปี)`
                                    : 'นักวิจัยสามารถจัดการได้เฉพาะคำขอของตนเอง'}
                                  className={`p-1.5 rounded-lg border transition-colors ${
                                    canEditThisDraft
                                      ? 'bg-orange-50 hover:bg-orange-100 text-orange-700 border-orange-300 cursor-pointer'
                                      : 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed opacity-50'
                                  }`}
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                // ปุ่ม Carry-Over: เลื่อนไปปีถัดไป
                                <button
                                  onClick={() => canEditThisDraft && onCarryOverDraft(draft.id, currentDraftFy + 1)}
                                  disabled={!canEditThisDraft}
                                  title={canEditThisDraft
                                    ? `เลื่อนไปเบิกปีงบประมาณถัดไป (${currentDraftFy + 1})`
                                    : 'นักวิจัยสามารถจัดการได้เฉพาะคำขอของตนเอง'}
                                  className={`p-1.5 rounded-lg border transition-colors ${
                                    canEditThisDraft
                                      ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200 cursor-pointer'
                                      : 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed opacity-50'
                                  }`}
                                >
                                  <CalendarDays className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Delete Draft (Level 1 Confirm) */}
                              <button
                                onClick={() => canEditThisDraft && setDraftToDelete(draft)}
                                disabled={!canEditThisDraft}
                                title={canEditThisDraft ? "ลบร่างบทความนี้ (ย้ายไปถังขยะ)" : "นักวิจัยสามารถจัดการได้เฉพาะคำขอของตนเอง"}
                                className={`p-1.5 rounded-lg transition-colors ${
                                  canEditThisDraft
                                    ? 'hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer'
                                    : 'text-slate-300 cursor-not-allowed opacity-40'
                                }`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
          </>
        ) : (
          /* =========================================================================
           * Trash Bin View (Soft-deleted drafts)
           * ========================================================================= */
          <div className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h4 className="font-bold text-slate-900 font-prompt flex items-center gap-2">
                  <Trash2 className="w-4 h-4 text-rose-600" />
                  <span>ถังขยะร่างคำขอ (Trash Bin)</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 font-prompt">
                    {trashDraftApps.length} รายการ
                  </span>
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  ร่างคำขอที่ถูกลบจะถูกเก็บไว้ที่นี่ สามารถกดกู้คืนกลับสู่รายการเตรียมเบิกได้ตลอดเวลา หรือเลือกลบถาวร
                </p>
              </div>
            </div>

            {trashDraftApps.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <Trash2 className="w-10 h-10 mx-auto mb-2 text-slate-300 stroke-[1.5]" />
                <span className="font-medium text-sm text-slate-600">ไม่มีรายการในถังขยะ</span>
                <p className="text-xs text-slate-400 mt-1">รายการร่างคำขอที่ถูกลบจะปรากฏที่นี่และสามารถกู้คืนได้</p>
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold font-prompt">
                      <th className="py-3 px-3 text-center w-12">ลำดับ</th>
                      <th className="py-3 px-4 min-w-[280px]">ชื่อบทความวิจัย</th>
                      <th className="py-3 px-3 w-40">ผู้ขอรับทุน</th>
                      <th className="py-3 px-3 text-right w-28">ยอดเงินรวม</th>
                      <th className="py-3 px-3 w-40">วันที่ลบ / ผู้ลบ</th>
                      <th className="py-3 px-3 text-center w-36">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {trashDraftApps.map((item, idx) => {
                      const canManage = isStaffOrAdmin || isMyApplication(item) || (isDeptSecretary && draftScopeFilter === 'all');
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-3 text-center text-slate-400 font-mono">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800 line-clamp-2">
                              {item.articleTitle}
                            </div>
                            <div className="text-[11px] text-slate-400 italic mt-0.5">
                              {item.journalName || 'ไม่ระบุชื่อวารสาร'}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-medium text-slate-800">
                              {item.applicantName || 'ไม่ระบุชื่อ'}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {item.department || 'คณะแพทยศาสตร์'}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-bold text-slate-900 font-prompt">
                            {formatBaht(item.totalClaimedAmount || 0)}
                          </td>
                          <td className="py-3 px-3 text-[11px] text-slate-500">
                            <div>{item.deletedAt ? item.deletedAt.split('T')[0] : '-'}</div>
                            <div className="text-[10px] text-slate-400">โดย {item.deletedBy || 'ผู้ใช้งาน'}</div>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              {/* Restore Button */}
                              <button
                                type="button"
                                onClick={() => canManage && onRestoreDraft && onRestoreDraft(item.id)}
                                disabled={!canManage}
                                title={canManage ? "กู้คืนรายการนี้กลับสู่รายการเตรียมเบิก" : "ไม่มีสิทธิ์จัดการรายการนี้"}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                                  canManage
                                    ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer'
                                    : 'opacity-40 cursor-not-allowed bg-slate-50 text-slate-400'
                                }`}
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>กู้คืน</span>
                              </button>

                              {/* Permanent Delete Button */}
                              <button
                                type="button"
                                onClick={() => canManage && setDraftToPermanentDelete(item)}
                                disabled={!canManage}
                                title={canManage ? "ลบออกจากระบบอย่างถาวร" : "ไม่มีสิทธิ์จัดการรายการนี้"}
                                className={`p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors ${
                                  canManage ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed'
                                }`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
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
      </div>

      {/* Level 1 Confirm Modal: Soft Delete to Trash */}
      {draftToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-600 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 font-prompt text-base">ยืนยันการย้ายไปถังขยะ?</h3>
                <p className="text-xs text-slate-500">ท่านสามารถกู้คืนรายการนี้กลับมาได้ตลอดเวลาในแท็บ "ถังขยะ"</p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
              <div className="font-semibold text-slate-800 line-clamp-2">
                {draftToDelete.articleTitle}
              </div>
              <div className="flex items-center justify-between text-slate-500 text-[11px] pt-1 border-t border-slate-200/80">
                <span>ผู้ขอรับทุน: <strong className="text-slate-700">{draftToDelete.applicantName}</strong></span>
                <span className="font-bold text-slate-900 font-prompt">
                  {formatBaht(draftToDelete.totalClaimedAmount || 0)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDraftToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  if (draftToDelete) {
                    onDeleteDraft(draftToDelete.id);
                    setDraftToDelete(null);
                  }
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>ย้ายไปถังขยะ</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Permanent Delete Modal */}
      {draftToPermanentDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-rose-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center text-rose-700 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-rose-900 font-prompt text-base">ยืนยันการลบถาวร?</h3>
                <p className="text-xs text-rose-600 font-medium">การกระทำนี้ไม่สามารถย้อนกลับหรือกู้คืนได้อีก</p>
              </div>
            </div>

            <div className="p-3 bg-rose-50/50 rounded-xl border border-rose-200 text-xs space-y-1.5">
              <div className="font-semibold text-slate-800 line-clamp-2">
                {draftToPermanentDelete.articleTitle}
              </div>
              <div className="text-[11px] text-slate-500">
                ผู้ขอรับทุน: <strong className="text-slate-700">{draftToPermanentDelete.applicantName}</strong>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDraftToPermanentDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  if (draftToPermanentDelete && onPermanentDeleteDraft) {
                    onPermanentDeleteDraft(draftToPermanentDelete.id);
                    setDraftToPermanentDelete(null);
                  }
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-700 hover:bg-rose-800 text-white transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>ลบออกจากระบบถาวร</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Incomplete Qualification & PDPA Consent Warning Modal */}
      {incompleteComplianceAlert && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[88vh] flex flex-col shadow-2xl border border-rose-200 overflow-hidden">
            <div className="bg-gradient-to-r from-rose-700 to-amber-700 px-6 py-4 text-white flex items-center gap-3 shrink-0">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-amber-200" />
              </div>
              <div>
                <h3 className="font-bold font-prompt text-base">
                  ไม่สามารถส่งคำขอได้ — ข้อมูลการรับรองคุณสมบัติ / PDPA ยังไม่ครบถ้วน
                </h3>
                <p className="text-xs text-rose-100 mt-0.5">
                  กรุณาย้อนกลับไปหน้าแบบฟอร์มเพื่อตรวจสอบและติ๊กยืนยันให้ครบทุกข้อก่อนส่งบันทึกคำขอ
                </p>
              </div>
            </div>

            <div className="overflow-y-auto p-5 space-y-4 text-xs text-slate-800">
              {incompleteComplianceAlert.mode === 'bulk' && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 font-medium">
                  ตรวจพบรายการที่ยังยืนยันคุณสมบัติหรือให้ความยินยอม PDPA ไม่ครบถ้วน จำนวน{' '}
                  <strong>{incompleteComplianceAlert.items.length} เรื่อง</strong> จากรายการที่เลือกส่งเบิก
                </div>
              )}

              <div className="space-y-3">
                {incompleteComplianceAlert.items.map(({ draft, check }) => (
                  <div
                    key={draft.id}
                    className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-bold text-slate-900 font-prompt leading-snug">
                        {draft.articleTitle || 'ไม่ระบุชื่อบทความ'}
                      </div>
                      {incompleteComplianceAlert.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => openFormForComplianceCheck(draft)}
                          className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-semibold shrink-0 flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>เปิดแบบฟอร์มนี้</span>
                        </button>
                      )}
                    </div>

                    {check.missingQualifications.length > 0 && (
                      <div className="space-y-1">
                        <div className="font-semibold text-rose-800 flex items-center gap-1.5">
                          <span>• ยังไม่ได้รับรองคุณสมบัติผู้ขอรับทุน (ยืนยันแล้ว {check.complianceCount}/4 ข้อ):</span>
                        </div>
                        <ul className="list-disc list-inside pl-2 space-y-0.5 text-[11px] text-slate-700">
                          {check.missingQualifications.map((q, i) => (
                            <li key={i}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {check.missingPdpa && (
                      <div className="font-semibold text-rose-800 flex items-center gap-1.5">
                        <span>• ยังไม่ได้ติ๊กให้ความยินยอมคุ้มครองข้อมูลส่วนบุคคล (PDPA Consent ในหัวข้อที่ 5)</span>
                      </div>
                    )}

                    {check.missingBasicFields.length > 0 && (
                      <div className="font-semibold text-amber-800">
                        • ข้อมูลบังคับที่ยังว่าง: {check.missingBasicFields.join(', ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIncompleteComplianceAlert(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/70 transition-colors cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
              <button
                type="button"
                onClick={() => openFormForComplianceCheck(incompleteComplianceAlert.items[0].draft)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white shadow-md transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>
                  {incompleteComplianceAlert.items.length > 1
                    ? 'ย้อนกลับไปหน้าแบบฟอร์ม (ตรวจเช็ครายการแรก)'
                    : 'ย้อนกลับไปหน้าแบบฟอร์มเพื่อตรวจเช็คให้ครบถ้วน'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Regulation Guidance Box */}
      <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-950 space-y-2">
        <div className="font-bold flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-amber-700" />
          <span>คำแนะนำในการบริหารวงเงินและรักษาสิทธิ์ขอรับรางวัล (กฎ 24 เดือน)</span>
        </div>
        <ul className="list-disc list-inside space-y-1 text-slate-700 pl-1">
          <li>
            <strong>สิทธิ์ขอรับรางวัลภายใน 24 เดือน:</strong> บทความสามารถยื่นขอรับเงินรางวัลได้ภายใน 2 ปี นับจากวันที่ได้รับการเผยแพร่ (Published Date)
          </li>
          <li>
            <strong>กรณีมีบทความหลายเรื่องในปี 2026:</strong> หากยอดรวมเกิน 150,000 บาท แนะนำให้เลือกส่งเบิกบทความที่ได้รับการเผยแพร่ก่อน (ใกล้ครบ 24 เดือนก่อน) ส่วนบทความที่เพิ่งตีพิมพ์สามารถกดปุ่ม <strong className="text-amber-800">เลื่อนไปเบิกปีงบประมาณถัดไป (Carry-over)</strong> ได้โดยไม่เสียสิทธิ์
          </li>
          <li>
            <strong>1 บทความขอได้ทั้ง 2 แหล่งทุน:</strong> สามารถขอรับการสนับสนุนได้ทั้งจาก ม.นเรศวร (100,000 บาท) และคณะแพทยศาสตร์ (150,000 บาท) ควบคู่กัน
          </li>
        </ul>
      </div>
    </div>
  );
};
