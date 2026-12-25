import {
  Lead,
  LeadSource,
} from './types';
import {
  parseDate,
  DateRange,
  PeriodType,
  trendBuckets,
  inRange,
  periodRange,
} from './date';

// A lead is counted in a period if its appointment_date falls within the range.
// If a lead has no appointment_date, it's excluded from appointment-based metrics
// but still included in commission totals if disposition === 'closed'.

export interface LeadReport {
  totalLeads: number;
  appointments: number;
  appointmentsBySource: Record<LeadSource, number>;
  appointmentsBySourcePct: Record<LeadSource, number>;
  showRate: number;
  presentationRate: number;
  showRateBySource: Record<LeadSource, number>;
  presentationRateBySource: Record<LeadSource, number>;
  closeRate: number;
  overallCloseRate: number;
  closeRateBySource: Record<LeadSource, number>;
  closedBySource: Record<LeadSource, number>;
  installRate: number;
  installRateBySource: Record<LeadSource, number>;
  installedBySource: Record<LeadSource, number>;
  expectedGrossCommission: number;
  commissionBySource: Record<LeadSource, number>;
  avgCommissionBySource: Record<LeadSource, number>;
  expectedCommissionByDealType: Record<string, number>;
  closedCount: number;
  lostCount: number;
  followUpCount: number;
  installedCount: number;
  totalShowRate: { shows: number; appointments: number };
  totalPresentationRate: { presentations: number; appointments: number };
  totalCloseRate: { closed: number; presentations: number };
  totalInstallRate: { installed: number; closed: number };
}

export function computeLeadReport(leads: Lead[], range: DateRange): LeadReport {
  const inPeriodLeads = leads.filter((l) => {
    const d = parseDate(l.appointment_date);
    return d ? inRange(d, range) : false;
  });

  // All leads with closed disposition contribute to expected commission,
  // regardless of appointment date (commission is realized when closed).
  // But for reporting by period, we use appointment_date as the anchor.
  const appointments = inPeriodLeads.length;

  const appointmentsBySource: Record<LeadSource, number> = {
    company: 0,
    self: 0,
    referral: 0,
    paid: 0,
  };
  const closedBySource: Record<LeadSource, number> = {
    company: 0,
    self: 0,
    referral: 0,
    paid: 0,
  };
  const showsBySource: Record<LeadSource, number> = {
    company: 0,
    self: 0,
    referral: 0,
    paid: 0,
  };
  const presentationsBySource: Record<LeadSource, number> = {
    company: 0,
    self: 0,
    referral: 0,
    paid: 0,
  };
  const installedBySource: Record<LeadSource, number> = {
    company: 0,
    self: 0,
    referral: 0,
    paid: 0,
  };
  const commissionBySource: Record<LeadSource, number> = {
    company: 0,
    self: 0,
    referral: 0,
    paid: 0,
  };
  let shows = 0;
  let presentations = 0;
  const closedByDealType: Record<string, number> = {};
  const presentationsForClose: Record<string, number> = {};
  const commissionByDealType: Record<string, number> = {};
  let closedCount = 0;
  let lostCount = 0;
  let followUpCount = 0;
  let installedCount = 0;
  let expectedGrossCommission = 0;

  for (const l of inPeriodLeads) {
    appointmentsBySource[l.lead_source]++;

    const dealTypeKey = l.deal_type || 'unknown';

    if (l.show) {
      shows++;
      showsBySource[l.lead_source]++;
    }
    if (l.presentation) {
      presentations++;
      presentationsBySource[l.lead_source]++;
      presentationsForClose[dealTypeKey] = (presentationsForClose[dealTypeKey] || 0) + 1;
    }
    if (l.disposition === 'closed') {
      closedCount++;
      closedBySource[l.lead_source]++;
      closedByDealType[dealTypeKey] = (closedByDealType[dealTypeKey] || 0) + 1;
      const comm = Number(l.expected_commission) || 0;
      expectedGrossCommission += comm;
      commissionBySource[l.lead_source] += comm;
      commissionByDealType[dealTypeKey] =
        (commissionByDealType[dealTypeKey] || 0) + comm;
    } else if (l.disposition === 'lost') {
      lostCount++;
    } else {
      followUpCount++;
    }
    if (l.installed) {
      installedCount++;
      installedBySource[l.lead_source]++;
    }
  }

  const appointmentsBySourcePct: Record<LeadSource, number> = {
    company: appointments ? (appointmentsBySource.company / appointments) * 100 : 0,
    self: appointments ? (appointmentsBySource.self / appointments) * 100 : 0,
    referral: appointments ? (appointmentsBySource.referral / appointments) * 100 : 0,
    paid: appointments ? (appointmentsBySource.paid / appointments) * 100 : 0,
  };

  const closeRateBySource: Record<LeadSource, number> = {
    company: appointmentsBySource.company ? (closedBySource.company / appointmentsBySource.company) * 100 : 0,
    self: appointmentsBySource.self ? (closedBySource.self / appointmentsBySource.self) * 100 : 0,
    referral: appointmentsBySource.referral ? (closedBySource.referral / appointmentsBySource.referral) * 100 : 0,
    paid: appointmentsBySource.paid ? (closedBySource.paid / appointmentsBySource.paid) * 100 : 0,
  };

  const showRateBySource: Record<LeadSource, number> = {
    company: appointmentsBySource.company ? (showsBySource.company / appointmentsBySource.company) * 100 : 0,
    self: appointmentsBySource.self ? (showsBySource.self / appointmentsBySource.self) * 100 : 0,
    referral: appointmentsBySource.referral ? (showsBySource.referral / appointmentsBySource.referral) * 100 : 0,
    paid: appointmentsBySource.paid ? (showsBySource.paid / appointmentsBySource.paid) * 100 : 0,
  };

  const presentationRateBySource: Record<LeadSource, number> = {
    company: appointmentsBySource.company ? (presentationsBySource.company / appointmentsBySource.company) * 100 : 0,
    self: appointmentsBySource.self ? (presentationsBySource.self / appointmentsBySource.self) * 100 : 0,
    referral: appointmentsBySource.referral ? (presentationsBySource.referral / appointmentsBySource.referral) * 100 : 0,
    paid: appointmentsBySource.paid ? (presentationsBySource.paid / appointmentsBySource.paid) * 100 : 0,
  };

  const installRateBySource: Record<LeadSource, number> = {
    company: closedBySource.company ? (installedBySource.company / closedBySource.company) * 100 : 0,
    self: closedBySource.self ? (installedBySource.self / closedBySource.self) * 100 : 0,
    referral: closedBySource.referral ? (installedBySource.referral / closedBySource.referral) * 100 : 0,
    paid: closedBySource.paid ? (installedBySource.paid / closedBySource.paid) * 100 : 0,
  };

  const avgCommissionBySource: Record<LeadSource, number> = {
    company: closedBySource.company ? commissionBySource.company / closedBySource.company : 0,
    self: closedBySource.self ? commissionBySource.self / closedBySource.self : 0,
    referral: closedBySource.referral ? commissionBySource.referral / closedBySource.referral : 0,
    paid: closedBySource.paid ? commissionBySource.paid / closedBySource.paid : 0,
  };

  const showRate = appointments ? (shows / appointments) * 100 : 0;
  const presentationRate = appointments ? (presentations / appointments) * 100 : 0;
  const closeRate = presentations ? (closedCount / presentations) * 100 : 0;
  const overallCloseRate = appointments ? (closedCount / appointments) * 100 : 0;
  const installRate = closedCount ? (installedCount / closedCount) * 100 : 0;

  const closeRateByDealType: Record<string, number> = {};
  for (const key of Object.keys(presentationsForClose)) {
    closeRateByDealType[key] = presentationsForClose[key]
      ? ((closedByDealType[key] || 0) / presentationsForClose[key]) * 100
      : 0;
  }

  return {
    totalLeads: inPeriodLeads.length,
    appointments,
    appointmentsBySource,
    appointmentsBySourcePct,
    showRate,
    presentationRate,
    showRateBySource,
    presentationRateBySource,
    closeRate,
    overallCloseRate,
    closeRateByDealType,
    closeRateBySource,
    closedBySource,
    installRate,
    installRateBySource,
    installedBySource,
    expectedGrossCommission,
    commissionBySource,
    avgCommissionBySource,
    expectedCommissionByDealType: commissionByDealType,
    closedCount,
    lostCount,
    followUpCount,
    installedCount,
    totalShowRate: { shows, appointments },
    totalPresentationRate: { presentations, appointments },
    totalCloseRate: { closed: closedCount, presentations },
    totalInstallRate: { installed: installedCount, closed: closedCount },
  };
}

// Trend chart data point
export interface TrendPoint {
  label: string;
  appointments: number;
  shows: number;
  presentations: number;
  closed: number;
  commission: number;
}

export function computeLeadTrend(
  leads: Lead[],
  anchor: Date,
  type: PeriodType
): TrendPoint[] {
  const buckets = trendBuckets(anchor, type);
  return buckets.map((bucket) => {
    let start: Date;
    let end: Date;
    if (type === 'daily' || type === 'weekly' || type === 'monthly') {
      start = new Date(bucket.date.getFullYear(), bucket.date.getMonth(), bucket.date.getDate());
      end = new Date(bucket.date.getFullYear(), bucket.date.getMonth(), bucket.date.getDate(), 23, 59, 59, 999);
    } else {
      // annually -> monthly buckets
      start = new Date(bucket.date.getFullYear(), bucket.date.getMonth(), 1);
      end = new Date(bucket.date.getFullYear(), bucket.date.getMonth() + 1, 0, 23, 59, 59, 999);
    }
    const range: DateRange = { start, end, label: '' };
    const r = computeLeadReport(leads, range);
    return {
      label: bucket.label,
      appointments: r.appointments,
      shows: r.totalShowRate.shows,
      presentations: r.totalPresentationRate.presentations,
      closed: r.closedCount,
      commission: r.expectedGrossCommission,
    };
  });
}

// Total count of leads that have been closed but not yet installed (pipeline).
export function computePipeline(leads: Lead[]): { closedNotInstalled: number; pendingCommission: number } {
  let closedNotInstalled = 0;
  let pendingCommission = 0;
  for (const l of leads) {
    if (l.disposition === 'closed') {
      if (!l.installed) {
        closedNotInstalled++;
        pendingCommission += Number(l.expected_commission) || 0;
      }
    }
  }
  return { closedNotInstalled, pendingCommission };
}

export interface ActivityReport {
  doorsKnocked: number;
  coldDms: number;
  emails: number;
  referralsAsked: number;
  reviewsAsked: number;
  total: number;
}

export function computeActivityReport(
  activities: { activity_date: string; doors_knocked: number; cold_dms: number; emails: number; referrals_asked: number; reviews_asked: number }[],
  range: DateRange
): ActivityReport {
  const inPeriod = activities.filter((a) => {
    const d = parseDate(a.activity_date);
    return d ? inRange(d, range) : false;
  });
  const report: ActivityReport = {
    doorsKnocked: 0,
    coldDms: 0,
    emails: 0,
    referralsAsked: 0,
    reviewsAsked: 0,
    total: 0,
  };
  for (const a of inPeriod) {
    report.doorsKnocked += a.doors_knocked || 0;
    report.coldDms += a.cold_dms || 0;
    report.emails += a.emails || 0;
    report.referralsAsked += a.referrals_asked || 0;
    report.reviewsAsked += a.reviews_asked || 0;
  }
  report.total =
    report.doorsKnocked +
    report.coldDms +
    report.emails +
    report.referralsAsked +
    report.reviewsAsked;
  return report;
}

export interface ActivityTrendPoint {
  label: string;
  doors: number;
  dms: number;
  emails: number;
  referrals: number;
  reviews: number;
  total: number;
}

export function computeActivityTrend(
  activities: { activity_date: string; doors_knocked: number; cold_dms: number; emails: number; referrals_asked: number; reviews_asked: number }[],
  anchor: Date,
  type: PeriodType
): ActivityTrendPoint[] {
  const buckets = trendBuckets(anchor, type);
  return buckets.map((bucket) => {
    let start: Date;
    let end: Date;
    if (type === 'annually') {
      start = new Date(bucket.date.getFullYear(), bucket.date.getMonth(), 1);
      end = new Date(bucket.date.getFullYear(), bucket.date.getMonth() + 1, 0, 23, 59, 59, 999);
    } else {
      start = new Date(bucket.date.getFullYear(), bucket.date.getMonth(), bucket.date.getDate());
      end = new Date(bucket.date.getFullYear(), bucket.date.getMonth(), bucket.date.getDate(), 23, 59, 59, 999);
    }
    const range: DateRange = { start, end, label: '' };
    const r = computeActivityReport(activities, range);
    return {
      label: bucket.label,
      doors: r.doorsKnocked,
      dms: r.coldDms,
      emails: r.emails,
      referrals: r.referralsAsked,
      reviews: r.reviewsAsked,
      total: r.total,
    };
  });
}

// Convenience: previous period report for comparison.
export function previousPeriodRange(anchor: Date, type: PeriodType): DateRange {
  const prev = (() => {
    switch (type) {
      case 'daily':
        return new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - 1);
      case 'weekly':
        return new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - 7);
      case 'monthly': {
        const d = new Date(anchor);
        d.setMonth(d.getMonth() - 1);
        return d;
      }
      case 'annually': {
        const d = new Date(anchor);
        d.setFullYear(d.getFullYear() - 1);
        return d;
      }
    }
  })();
  return periodRange(prev, type);
}
