import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  Download,
  ExternalLink,
  Gift,
  Landmark,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  TrendingUp,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  formatDisplayDate,
  formatTime24To12,
  type AdminPaymentTransaction,
  type AdminPaymentsResponse,
  type AdminStripePayout,
} from '@/data/booking';
import {
  deleteAdminBooking,
  fetchAdminPayments,
  refundAdminGift,
  refundAdminPayment,
} from '@/app/utils/bookingApi';

interface StudioPaymentsProps {
  studioPasscode: string;
  onToast: (msg: string) => void;
  onGoToSchedule?: () => void;
}

type DateRangeKey = '30d' | '90d' | 'ytd' | 'all';
type CategoryFilter = 'all' | 'consultation' | 'gift' | 'refunded' | 'failed';

function formatMoney(cents: number, opts: { showSign?: boolean; compact?: boolean } = {}): string {
  const negative = cents < 0;
  const abs = Math.abs(cents) / 100;
  const formatted = opts.compact && abs >= 1000
    ? `$${(abs / 1000).toFixed(abs % 1000 === 0 ? 0 : 1)}k`
    : abs.toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: opts.compact && Number.isInteger(abs) ? 0 : 2,
        maximumFractionDigits: 2,
      });
  if (negative) return `-${formatted}`;
  if (opts.showSign && cents > 0) return `+${formatted}`;
  return formatted;
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatShortDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function getRangeCutoffDate(range: DateRangeKey): Date | null {
  const now = new Date();
  if (range === '30d') {
    const d = new Date(now);
    d.setDate(d.getDate() - 30);
    return d;
  }
  if (range === '90d') {
    const d = new Date(now);
    d.setDate(d.getDate() - 90);
    return d;
  }
  if (range === 'ytd') {
    return new Date(now.getFullYear(), 0, 1);
  }
  return null;
}

interface ChartBucket {
  key: string;
  label: string;
  fullLabel: string;
  consultationsGross: number;
  giftsGross: number;
  otherGross: number;
  consultationsNet: number;
  giftsNet: number;
  otherNet: number;
  feeCents: number;
  refundedCents: number;
  consultationCount: number;
  giftCount: number;
  totalCount: number;
}

function buildChartBuckets(
  transactions: AdminPaymentTransaction[],
  range: DateRangeKey,
): ChartBucket[] {
  const now = new Date();
  const buckets: ChartBucket[] = [];
  const bucketMap = new Map<string, ChartBucket>();

  const makeEmpty = (key: string, label: string, fullLabel: string): ChartBucket => ({
    key,
    label,
    fullLabel,
    consultationsGross: 0,
    giftsGross: 0,
    otherGross: 0,
    consultationsNet: 0,
    giftsNet: 0,
    otherNet: 0,
    feeCents: 0,
    refundedCents: 0,
    consultationCount: 0,
    giftCount: 0,
    totalCount: 0,
  });

  if (range === '30d') {
    // 5 weekly buckets ending today
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    const endDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
    const starts: number[] = [];
    for (let i = 4; i >= 0; i--) {
      const startMs = endDay - (i + 1) * weekMs;
      const startDate = new Date(startMs);
      const endDate = new Date(startMs + weekMs - 1);
      const key = `w${i}`;
      const label = startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const fullLabel = `${label} – ${endDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      })}`;
      const bucket = makeEmpty(key, label, fullLabel);
      buckets.push(bucket);
      bucketMap.set(key, bucket);
      starts.push(startMs);
    }

    for (const tx of transactions) {
      if (tx.status === 'failed' || tx.status === 'pending') continue;
      const t = new Date(tx.createdAt).getTime();
      if (Number.isNaN(t)) continue;
      let matchedIndex = -1;
      for (let i = 0; i < starts.length; i++) {
        if (t >= starts[i] && t < starts[i] + weekMs) {
          matchedIndex = i;
          break;
        }
      }
      if (matchedIndex === -1) continue;
      const b = buckets[matchedIndex];
      addTxToBucket(b, tx);
    }
    return buckets;
  }

  // Monthly buckets for 90d, YTD, All Time
  let startMonth = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  if (range === '90d') {
    startMonth = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  } else if (range === 'ytd') {
    startMonth = new Date(now.getFullYear(), 0, 1);
  } else if (range === 'all') {
    const validDates = transactions
      .filter((t) => t.status !== 'failed')
      .map((t) => new Date(t.createdAt))
      .filter((d) => !Number.isNaN(d.getTime()));
    if (validDates.length > 0) {
      const earliest = new Date(Math.min(...validDates.map((d) => d.getTime())));
      const earliestMonth = new Date(earliest.getFullYear(), earliest.getMonth(), 1);
      if (earliestMonth < startMonth) startMonth = earliestMonth;
    }
  }

  // Cap at 12 most recent months so bars stay crisp and readable
  const endMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const cursor = new Date(startMonth);
  const monthKeys: Date[] = [];
  while (cursor <= endMonth) {
    monthKeys.push(new Date(cursor));
    cursor.setMonth(cursor.getMonth() + 1);
  }
  const visibleMonths = monthKeys.slice(-12);

  for (const m of visibleMonths) {
    const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`;
    const label = m.toLocaleDateString('en-US', { month: 'short' });
    const fullLabel = m.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const bucket = makeEmpty(key, label, fullLabel);
    buckets.push(bucket);
    bucketMap.set(key, bucket);
  }

  for (const tx of transactions) {
    if (tx.status === 'failed' || tx.status === 'pending') continue;
    const d = new Date(tx.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const b = bucketMap.get(key);
    if (!b) continue;
    addTxToBucket(b, tx);
  }

  return buckets;
}

function addTxToBucket(b: ChartBucket, tx: AdminPaymentTransaction) {
  const grossAfterRefund = Math.max(0, tx.amountCents - tx.refundedCents);
  const netFloor = Math.max(0, tx.netCents);
  b.feeCents += tx.feeCents;
  b.refundedCents += tx.refundedCents;
  b.totalCount += 1;
  if (tx.category === 'consultation') {
    b.consultationsGross += grossAfterRefund;
    b.consultationsNet += netFloor;
    b.consultationCount += 1;
  } else if (tx.category === 'gift') {
    b.giftsGross += grossAfterRefund;
    b.giftsNet += netFloor;
    b.giftCount += 1;
  } else {
    b.otherGross += grossAfterRefund;
    b.otherNet += netFloor;
  }
}

function getStatusBadge(status: AdminPaymentTransaction['status']) {
  switch (status) {
    case 'succeeded':
      return {
        label: 'Paid',
        className: 'bg-[#15803D]/12 text-[#15803D] border-[#15803D]/20',
      };
    case 'partially_refunded':
      return {
        label: 'Partial Refund',
        className: 'bg-[#B45309]/12 text-[#B45309] border-[#B45309]/20',
      };
    case 'refunded':
      return {
        label: 'Refunded',
        className: 'bg-[#C83E4D]/12 text-[#9F1239] border-[#C83E4D]/25',
      };
    case 'pending':
      return {
        label: 'Pending',
        className: 'bg-[#B45309]/12 text-[#B45309] border-[#B45309]/20',
      };
    case 'disputed':
      return {
        label: 'Disputed',
        className: 'bg-[#991B1B]/12 text-[#991B1B] border-[#991B1B]/25',
      };
    case 'failed':
      return {
        label: 'Declined',
        className: 'bg-foreground/10 text-foreground/65 border-foreground/15',
      };
  }
}

function getPayoutBadge(status: AdminStripePayout['status']) {
  switch (status) {
    case 'paid':
      return { label: 'Deposited', className: 'bg-[#15803D]/12 text-[#15803D]' };
    case 'in_transit':
      return { label: 'In Transit', className: 'bg-[#006D77]/12 text-[#006D77]' };
    case 'pending':
      return { label: 'Scheduled', className: 'bg-[#B45309]/12 text-[#B45309]' };
    case 'failed':
      return { label: 'Failed', className: 'bg-[#C83E4D]/12 text-[#9F1239]' };
    case 'canceled':
      return { label: 'Cancelled', className: 'bg-foreground/10 text-foreground/60' };
  }
}

export function StudioPayments({
  studioPasscode,
  onToast,
  onGoToSchedule,
}: StudioPaymentsProps) {
  const [data, setData] = useState<AdminPaymentsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [range, setRange] = useState<DateRangeKey>('all');
  const [chartMetric, setChartMetric] = useState<'net' | 'gross'>('net');
  const [selectedBucketKey, setSelectedBucketKey] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Refund modal state
  const [refundTarget, setRefundTarget] = useState<AdminPaymentTransaction | null>(null);
  const [refundActionMode, setRefundActionMode] = useState<
    'cancel_booking' | 'void_gift' | 'stripe_full' | 'stripe_partial'
  >('stripe_full');
  const [partialDollars, setPartialDollars] = useState('');
  const [notifyClientOnCancel, setNotifyClientOnCancel] = useState(true);
  const [cancelReason, setCancelReason] = useState('');
  const [stripeReason, setStripeReason] = useState<
    'requested_by_customer' | 'duplicate' | 'fraudulent'
  >('requested_by_customer');
  const [refundIdemKey, setRefundIdemKey] = useState('');
  const [submittingRefund, setSubmittingRefund] = useState(false);

  const loadPayments = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = await fetchAdminPayments(studioPasscode);
        setData(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load payment data.');
      } finally {
        setLoading(false);
      }
    },
    [studioPasscode],
  );

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const rangedTransactions = useMemo(() => {
    const all = data?.transactions ?? [];
    const cutoff = getRangeCutoffDate(range);
    if (!cutoff) return all;
    const cutoffMs = cutoff.getTime();
    return all.filter((tx) => {
      const t = new Date(tx.createdAt).getTime();
      return !Number.isNaN(t) && t >= cutoffMs;
    });
  }, [data, range]);

  const metrics = useMemo(() => {
    let grossCents = 0;
    let feeCents = 0;
    let refundedCents = 0;
    let netCents = 0;
    let paidCount = 0;
    let refundedCount = 0;
    let failedCount = 0;
    let consultationCount = 0;
    let consultationNetCents = 0;
    let giftCount = 0;
    let giftNetCents = 0;
    let discountCents = 0;

    for (const tx of rangedTransactions) {
      if (tx.status === 'failed') {
        failedCount += 1;
        continue;
      }
      if (tx.status === 'pending') {
        continue;
      }
      grossCents += tx.amountCents;
      feeCents += tx.feeCents;
      refundedCents += tx.refundedCents;
      netCents += tx.netCents;
      discountCents += tx.discountCents;

      if (tx.status === 'refunded' || tx.status === 'partially_refunded') {
        refundedCount += 1;
      }
      if (tx.status === 'succeeded' || tx.status === 'partially_refunded') {
        paidCount += 1;
        if (tx.category === 'consultation') {
          consultationCount += 1;
          consultationNetCents += Math.max(0, tx.netCents);
        } else if (tx.category === 'gift') {
          giftCount += 1;
          giftNetCents += Math.max(0, tx.netCents);
        }
      }
    }

    const avgNetCents = paidCount > 0 ? Math.round(netCents / paidCount) : 0;
    const grossMinusRefunds = Math.max(0, grossCents - refundedCents);
    const keepRatePct =
      grossMinusRefunds > 0
        ? Math.max(0, Math.min(100, (netCents / grossMinusRefunds) * 100))
        : 0;
    const feeRatePct = grossCents > 0 ? (feeCents / grossCents) * 100 : 0;

    return {
      grossCents,
      feeCents,
      refundedCents,
      netCents,
      paidCount,
      refundedCount,
      failedCount,
      consultationCount,
      consultationNetCents,
      giftCount,
      giftNetCents,
      discountCents,
      avgNetCents,
      keepRatePct,
      feeRatePct,
    };
  }, [rangedTransactions]);

  const chartBuckets = useMemo(
    () => buildChartBuckets(rangedTransactions, range),
    [rangedTransactions, range],
  );

  const activeBucket = useMemo(() => {
    if (selectedBucketKey) {
      const found = chartBuckets.find((b) => b.key === selectedBucketKey);
      if (found) return found;
    }
    // Default to latest non-zero bucket if any
    for (let i = chartBuckets.length - 1; i >= 0; i--) {
      if (chartBuckets[i].totalCount > 0) return chartBuckets[i];
    }
    return chartBuckets[chartBuckets.length - 1] ?? null;
  }, [chartBuckets, selectedBucketKey]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rangedTransactions.filter((tx) => {
      if (categoryFilter === 'consultation' && tx.category !== 'consultation') return false;
      if (categoryFilter === 'gift' && tx.category !== 'gift') return false;
      if (
        categoryFilter === 'refunded' &&
        tx.status !== 'refunded' &&
        tx.status !== 'partially_refunded'
      ) {
        return false;
      }
      if (categoryFilter === 'failed' && tx.status !== 'failed') return false;

      if (!q) return true;
      const haystack = [
        tx.customerName,
        tx.customerEmail,
        tx.recipientName,
        tx.giftCode,
        tx.description,
        tx.paymentMethodLabel,
        tx.id,
        tx.paymentIntentId,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rangedTransactions, categoryFilter, searchQuery]);

  const nextUpcomingPayout = useMemo(() => {
    const list = data?.payouts ?? [];
    return list.find((p) => p.status === 'in_transit' || p.status === 'pending') ?? null;
  }, [data]);

  const handleExportCsv = () => {
    if (filteredTransactions.length === 0) {
      onToast('No transactions in the current view to export');
      return;
    }
    const headers = [
      'Date',
      'Type',
      'Status',
      'Client / Buyer',
      'Email',
      'Details',
      'Gross (USD)',
      'Refunded (USD)',
      'Stripe Fee (USD)',
      'Net (USD)',
      'Payment Method',
      'Gift Code',
      'Stripe ID',
      'Receipt URL',
    ];
    const rows = filteredTransactions.map((tx) => {
      const details =
        tx.category === 'gift' && tx.recipientName
          ? `Gift for ${tx.recipientName}`
          : tx.sessionDate
            ? `Session ${tx.sessionDate}${tx.sessionTime ? ` ${formatTime24To12(tx.sessionTime)}` : ''}`
            : tx.description;
      return [
        new Date(tx.createdAt).toISOString().slice(0, 10),
        tx.category === 'gift'
          ? 'Gift Certificate'
          : tx.category === 'consultation'
            ? 'Consultation'
            : 'Other',
        getStatusBadge(tx.status).label,
        tx.customerName,
        tx.customerEmail,
        details,
        (tx.amountCents / 100).toFixed(2),
        (tx.refundedCents / 100).toFixed(2),
        (tx.feeCents / 100).toFixed(2),
        (tx.netCents / 100).toFixed(2),
        tx.paymentMethodLabel,
        tx.giftCode || '',
        tx.paymentIntentId || tx.id,
        tx.receiptUrl || '',
      ]
        .map((c) => escapeCsvCell(String(c)))
        .join(',');
    });
    const csv = `${headers.join(',')}\n${rows.join('\n')}\n`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wakerobin-payments-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onToast(`Exported ${filteredTransactions.length} payment${filteredTransactions.length === 1 ? '' : 's'} to CSV`);
  };

  const openRefundModal = (tx: AdminPaymentTransaction) => {
    setRefundTarget(tx);
    setPartialDollars((tx.refundableCents / 100).toFixed(2));
    setNotifyClientOnCancel(true);
    setCancelReason('');
    setStripeReason('requested_by_customer');
    setRefundIdemKey(
      `wr-refund-${tx.paymentIntentId || tx.id}-${Date.now().toString(36)}`,
    );

    if (tx.bookingActive && tx.bookingId) {
      setRefundActionMode('cancel_booking');
    } else if (tx.giftId && tx.giftStatus === 'active') {
      setRefundActionMode('void_gift');
    } else {
      setRefundActionMode('stripe_full');
    }
  };

  const handleConfirmRefund = async () => {
    if (!refundTarget) return;
    setSubmittingRefund(true);
    try {
      if (refundActionMode === 'cancel_booking' && refundTarget.bookingId) {
        const res = await deleteAdminBooking(refundTarget.bookingId, studioPasscode, {
          refund: true,
          notifyClient: notifyClientOnCancel,
          reason: cancelReason,
        });
        onToast(
          res.refunded
            ? `Session cancelled & ${formatMoney(res.refundAmountCents ?? refundTarget.refundableCents)} refunded${res.emailSent ? ' — email sent' : ''}`
            : 'Session cancelled and slot released',
        );
      } else if (refundActionMode === 'void_gift' && refundTarget.giftId) {
        await refundAdminGift(refundTarget.giftId, true, studioPasscode);
        onToast(
          `Gift ${refundTarget.giftCode || ''} voided & ${formatMoney(refundTarget.refundableCents)} refunded`,
        );
      } else {
        let amountCents: number | undefined;
        if (refundActionMode === 'stripe_partial') {
          const parsed = Math.round(parseFloat(partialDollars) * 100);
          if (!Number.isFinite(parsed) || parsed < 50 || parsed > refundTarget.refundableCents) {
            onToast(
              `Enter an amount between $0.50 and ${formatMoney(refundTarget.refundableCents)}`,
            );
            setSubmittingRefund(false);
            return;
          }
          amountCents = parsed;
        }
        const res = await refundAdminPayment(
          {
            paymentIntentId: refundTarget.paymentIntentId,
            chargeId: refundTarget.id,
            amountCents,
            reason: stripeReason,
            idempotencyKey: refundIdemKey,
            giftId: refundActionMode === 'stripe_full' ? refundTarget.giftId : undefined,
          },
          studioPasscode,
        );
        onToast(
          `Issued ${formatMoney(res.amountCents ?? amountCents ?? refundTarget.refundableCents)} refund in Stripe`,
        );
      }

      setRefundTarget(null);
      await loadPayments(true);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Refund failed — please try again');
    } finally {
      setSubmittingRefund(false);
    }
  };

  const maxBucketCents = useMemo(() => {
    let max = 0;
    for (const b of chartBuckets) {
      const total =
        chartMetric === 'net'
          ? b.consultationsNet + b.giftsNet + b.otherNet
          : b.consultationsGross + b.giftsGross + b.otherGross;
      if (total > max) max = total;
    }
    return Math.max(max, 10000); // At least $100 Y-axis scale
  }, [chartBuckets, chartMetric]);

  const yAxisMax = useMemo(() => {
    const dollars = maxBucketCents / 100;
    const step = dollars <= 200 ? 50 : dollars <= 600 ? 100 : dollars <= 1500 ? 250 : 500;
    return Math.ceil(dollars / step) * step * 100;
  }, [maxBucketCents]);

  const rangeOptions: Array<{ key: DateRangeKey; label: string }> = [
    { key: '30d', label: '30 Days' },
    { key: '90d', label: '90 Days' },
    { key: 'ytd', label: 'YTD' },
    { key: 'all', label: 'All Time' },
  ];

  const categoryCounts = useMemo(() => {
    return {
      all: rangedTransactions.length,
      consultation: rangedTransactions.filter((t) => t.category === 'consultation').length,
      gift: rangedTransactions.filter((t) => t.category === 'gift').length,
      refunded: rangedTransactions.filter(
        (t) => t.status === 'refunded' || t.status === 'partially_refunded',
      ).length,
      failed: rangedTransactions.filter((t) => t.status === 'failed').length,
    };
  }, [rangedTransactions]);

  // Proportion bar percentages for Money Flow card
  const grossBarBase = Math.max(1, metrics.grossCents);
  const netPctBar = Math.max(0, Math.min(100, (Math.max(0, metrics.netCents) / grossBarBase) * 100));
  const feePctBar = Math.max(0, Math.min(100 - netPctBar, (metrics.feeCents / grossBarBase) * 100));
  const refundPctBar = Math.max(
    0,
    Math.min(100 - netPctBar - feePctBar, (metrics.refundedCents / grossBarBase) * 100),
  );

  // Sales Mix split
  const totalSalesCount = metrics.consultationCount + metrics.giftCount;
  const consultationMixPct =
    totalSalesCount > 0 ? Math.round((metrics.consultationCount / totalSalesCount) * 100) : 0;

  return (
    <div className="space-y-5 sm:space-y-6 pb-8">
      {/* Header & Controls Bar */}
      <div className="rounded-2xl bg-white border border-foreground/12 shadow-sm p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                className="text-xl sm:text-2xl text-foreground display-text"
                style={{ fontWeight: 500 }}
              >
                Payments &amp; Revenue
              </h2>
              {data && (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase border ${
                    data.mode === 'preview'
                      ? 'bg-foreground/5 text-foreground/65 border-foreground/15'
                      : data.livemode
                        ? 'bg-[#15803D]/10 text-[#15803D] border-[#15803D]/20'
                        : 'bg-[#B45309]/10 text-[#B45309] border-[#B45309]/25'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      data.mode === 'preview'
                        ? 'bg-foreground/45'
                        : data.livemode
                          ? 'bg-[#15803D]'
                          : 'bg-[#B45309]'
                    }`}
                  />
                  {data.mode === 'preview'
                    ? 'Local Preview'
                    : data.livemode
                      ? 'Stripe Live'
                      : 'Stripe Test Mode'}
                </span>
              )}
            </div>
            <p className="text-xs text-foreground/65">
              Live Stripe earnings, processing fees, bank deposits, and refunds synced with your studio bookings &amp; gifts.
              {data?.syncedAt && (
                <span className="text-foreground/45">
                  {' '}
                  · Synced {formatShortDateTime(data.syncedAt)}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Time Range Pills */}
            <div
              role="group"
              aria-label="Date range"
              className="inline-flex p-1 rounded-xl bg-[#F5EFE6] border border-foreground/10"
            >
              {rangeOptions.map((opt) => {
                const active = range === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setRange(opt.key);
                      setSelectedBucketKey(null);
                    }}
                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] font-medium tracking-wide transition-colors ${
                      active
                        ? 'bg-[#2E1A1F] text-[#FFFBF5]'
                        : 'text-foreground/70 hover:text-foreground'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => void loadPayments()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-foreground/15 bg-white text-xs font-medium text-foreground/80 hover:bg-[#FAF4EA] disabled:opacity-50"
            >
              <RefreshCw
                aria-hidden="true"
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={loading || filteredTransactions.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-foreground/15 bg-white text-xs font-medium text-foreground/80 hover:bg-[#FAF4EA] disabled:opacity-45"
            >
              <Download aria-hidden="true" className="w-3.5 h-3.5" />
              Export CSV
            </button>

            <a
              href={`${data?.stripeDashboardBaseUrl || 'https://dashboard.stripe.com'}/dashboard`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#8B1538] text-[#FFFBF5] text-xs font-medium tracking-wide hover:bg-[#74112E] transition-colors"
            >
              Stripe
              <ExternalLink aria-hidden="true" className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {(error || data?.stripeError) && (
          <div className="mt-4 flex items-start gap-2.5 p-3.5 rounded-xl bg-[#C83E4D]/10 border border-[#C83E4D]/25 text-xs text-[#7F1D1D]">
            <AlertTriangle aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">Stripe sync issue</p>
              <p className="mt-0.5 opacity-90">{error || data?.stripeError}</p>
            </div>
          </div>
        )}
      </div>

      {/* Loading Skeleton */}
      {loading && !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-white border border-foreground/10 p-4 sm:p-5 animate-pulse space-y-3"
            >
              <div className="h-3 w-20 bg-foreground/10 rounded" />
              <div className="h-7 w-28 bg-foreground/10 rounded" />
              <div className="h-3 w-32 bg-foreground/8 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* 4 Executive KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {/* Card 1: Net Earnings */}
            <div className="rounded-2xl bg-[#2E1A1F] text-[#FFFBF5] p-4 sm:p-5 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#FFFBF5]/70">
                  Net Earnings
                </span>
                <span className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center">
                  <TrendingUp aria-hidden="true" className="w-4 h-4 text-[#F3D5C1]" />
                </span>
              </div>
              <div className="mt-3">
                <div className="text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight">
                  {formatMoney(metrics.netCents)}
                </div>
                <p className="mt-1.5 text-[11px] text-[#FFFBF5]/75 tabular-nums">
                  Gross {formatMoney(metrics.grossCents)} · Fees {formatMoney(-metrics.feeCents)}
                  {metrics.refundedCents > 0 && ` · Refunds ${formatMoney(-metrics.refundedCents)}`}
                </p>
              </div>
            </div>

            {/* Card 2: Stripe Balance & Payouts */}
            <div className="rounded-2xl bg-white border border-foreground/12 p-4 sm:p-5 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-[0.16em] uppercase text-foreground/60">
                  Stripe Balance
                </span>
                <span className="w-8 h-8 rounded-xl bg-[#006D77]/10 flex items-center justify-center">
                  <Wallet aria-hidden="true" className="w-4 h-4 text-[#006D77]" />
                </span>
              </div>
              <div className="mt-3">
                <div className="text-2xl sm:text-3xl font-semibold text-foreground tabular-nums tracking-tight">
                  {formatMoney(
                    (data?.balance.availableCents ?? 0) + (data?.balance.pendingCents ?? 0),
                  )}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-foreground/65 tabular-nums">
                  <span className="text-[#15803D] font-medium">
                    {formatMoney(data?.balance.availableCents ?? 0)} available
                  </span>
                  <span>·</span>
                  <span>{formatMoney(data?.balance.pendingCents ?? 0)} pending</span>
                </div>
                {nextUpcomingPayout && (
                  <p className="mt-1 text-[11px] text-[#006D77] font-medium">
                    Next deposit: {formatMoney(nextUpcomingPayout.amountCents)} on{' '}
                    {formatShortDate(nextUpcomingPayout.arrivalDate)}
                  </p>
                )}
              </div>
            </div>

            {/* Card 3: Sessions vs. Gifts Mix */}
            <div className="rounded-2xl bg-white border border-foreground/12 p-4 sm:p-5 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-[0.16em] uppercase text-foreground/60">
                  Paid Sales Mix
                </span>
                <span className="w-8 h-8 rounded-xl bg-[#8B1538]/10 flex items-center justify-center">
                  <Gift aria-hidden="true" className="w-4 h-4 text-[#8B1538]" />
                </span>
              </div>
              <div className="mt-3 space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-2xl sm:text-3xl font-semibold text-foreground tabular-nums tracking-tight">
                    {metrics.paidCount}
                  </span>
                  <span className="text-[11px] text-foreground/65 tabular-nums">
                    {metrics.consultationCount} session{metrics.consultationCount === 1 ? '' : 's'} ·{' '}
                    {metrics.giftCount} gift{metrics.giftCount === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-foreground/8 overflow-hidden flex">
                  {totalSalesCount > 0 && (
                    <>
                      <div
                        className="h-full bg-[#8B1538] transition-all"
                        style={{ width: `${consultationMixPct}%` }}
                      />
                      <div
                        className="h-full bg-[#006D77] transition-all"
                        style={{ width: `${100 - consultationMixPct}%` }}
                      />
                    </>
                  )}
                </div>
                {(data?.studioCounts.unredeemedGiftsCount ?? 0) > 0 ? (
                  <p className="text-[11px] text-[#006D77] font-medium">
                    {data?.studioCounts.unredeemedGiftsCount} unredeemed gift
                    {data?.studioCounts.unredeemedGiftsCount === 1 ? '' : 's'} (
                    {formatMoney(data?.studioCounts.unredeemedGiftsValueCents ?? 0)} prepaid)
                  </p>
                ) : (
                  <p className="text-[11px] text-foreground/55">
                    {data?.studioCounts.redeemedGiftsCount ?? 0} redeemed · 0 unredeemed gifts
                  </p>
                )}
              </div>
            </div>

            {/* Card 4: Avg Net / Sale & Keep Rate */}
            <div className="rounded-2xl bg-white border border-foreground/12 p-4 sm:p-5 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold tracking-[0.16em] uppercase text-foreground/60">
                  Avg Net / Sale
                </span>
                <span className="w-8 h-8 rounded-xl bg-[#FAF4EA] border border-foreground/10 flex items-center justify-center">
                  <DollarSign aria-hidden="true" className="w-4 h-4 text-[#2E1A1F]" />
                </span>
              </div>
              <div className="mt-3">
                <div className="text-2xl sm:text-3xl font-semibold text-foreground tabular-nums tracking-tight">
                  {formatMoney(metrics.avgNetCents)}
                </div>
                <p className="mt-1.5 text-[11px] text-foreground/65 tabular-nums">
                  {metrics.grossCents > 0
                    ? `${metrics.keepRatePct.toFixed(1)}% take-home · ${metrics.feeRatePct.toFixed(1)}% Stripe fee`
                    : 'No completed sales in range'}
                </p>
                {metrics.refundedCount > 0 && (
                  <p className="mt-0.5 text-[11px] text-[#9F1239] font-medium tabular-nums">
                    {metrics.refundedCount} refund{metrics.refundedCount === 1 ? '' : 's'} (
                    {formatMoney(metrics.refundedCents)})
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Charts & Payouts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            {/* Revenue Over Time Chart */}
            <div className="lg:col-span-8 rounded-2xl bg-white border border-foreground/12 shadow-sm p-4 sm:p-5 flex flex-col">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-base sm:text-lg font-medium text-foreground">
                    Revenue Timeline
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 mt-1 text-[11px] text-foreground/65">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#8B1538]" />
                      Consultations
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#006D77]" />
                      Gift Certificates
                    </span>
                  </div>
                </div>

                {/* Net vs Gross toggle */}
                <div className="inline-flex p-0.5 rounded-lg bg-[#F5EFE6] border border-foreground/10">
                  {(['net', 'gross'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setChartMetric(m)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium uppercase tracking-wider transition-colors ${
                        chartMetric === m
                          ? 'bg-white text-foreground shadow-xs'
                          : 'text-foreground/60 hover:text-foreground'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Active Bucket Detail Banner */}
              {activeBucket && (
                <div className="mb-3 px-3 py-2 rounded-xl bg-[#FAF4EA] border border-foreground/8 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-foreground">{activeBucket.fullLabel}</span>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-foreground/75 tabular-nums">
                    <span>
                      <strong className="text-foreground">
                        {formatMoney(
                          chartMetric === 'net'
                            ? activeBucket.consultationsNet +
                                activeBucket.giftsNet +
                                activeBucket.otherNet
                            : activeBucket.consultationsGross +
                                activeBucket.giftsGross +
                                activeBucket.otherGross,
                        )}
                      </strong>{' '}
                      {chartMetric}
                    </span>
                    <span className="text-foreground/45">·</span>
                    <span>
                      {activeBucket.consultationCount} session
                      {activeBucket.consultationCount === 1 ? '' : 's'}, {activeBucket.giftCount}{' '}
                      gift{activeBucket.giftCount === 1 ? '' : 's'}
                    </span>
                    {activeBucket.feeCents > 0 && (
                      <>
                        <span className="text-foreground/45">·</span>
                        <span>Fees {formatMoney(-activeBucket.feeCents)}</span>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Responsive SVG Stacked Bar Chart */}
              <div className="flex-1 min-h-[215px] flex items-end">
                <svg
                  viewBox="0 0 640 220"
                  className="w-full h-[215px] overflow-visible select-none"
                  role="img"
                  aria-label="Revenue timeline bar chart"
                >
                  {/* Horizontal Gridlines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = 182 - ratio * 152;
                    const labelCents = Math.round(yAxisMax * ratio);
                    return (
                      <g key={ratio}>
                        <line
                          x1={52}
                          x2={628}
                          y1={y}
                          y2={y}
                          stroke="#2E1A1F"
                          strokeOpacity={ratio === 0 ? 0.16 : 0.07}
                          strokeDasharray={ratio === 0 ? undefined : '3 4'}
                        />
                        <text
                          x={44}
                          y={y + 4}
                          textAnchor="end"
                          fontSize="10"
                          fill="#2E1A1F"
                          fillOpacity={0.5}
                          className="tabular-nums"
                        >
                          {formatMoney(labelCents, { compact: true })}
                        </text>
                      </g>
                    );
                  })}

                  {/* Bars */}
                  {chartBuckets.map((b, idx) => {
                    const count = Math.max(1, chartBuckets.length);
                    const plotWidth = 576;
                    const slotWidth = plotWidth / count;
                    const barWidth = Math.min(46, Math.max(16, slotWidth * 0.54));
                    const cx = 52 + slotWidth * idx + slotWidth / 2;
                    const x = cx - barWidth / 2;

                    const cVal = chartMetric === 'net' ? b.consultationsNet : b.consultationsGross;
                    const gVal = chartMetric === 'net' ? b.giftsNet : b.giftsGross;
                    const oVal = chartMetric === 'net' ? b.otherNet : b.otherGross;
                    const total = cVal + gVal + oVal;

                    const scale = 152 / Math.max(1, yAxisMax);
                    const cH = cVal * scale;
                    const gH = gVal * scale;
                    const oH = oVal * scale;
                    const totalH = cH + gH + oH;

                    const isSelected = activeBucket?.key === b.key;

                    return (
                      <g
                        key={b.key}
                        className="cursor-pointer"
                        onMouseEnter={() => setSelectedBucketKey(b.key)}
                        onClick={() => setSelectedBucketKey(b.key)}
                      >
                        {/* Subtle hover highlight column */}
                        <rect
                          x={52 + slotWidth * idx + 3}
                          y={22}
                          width={Math.max(4, slotWidth - 6)}
                          height={160}
                          rx={8}
                          fill="#8B1538"
                          fillOpacity={isSelected ? 0.05 : 0}
                        />

                        {/* Empty placeholder bar for $0 periods */}
                        {total === 0 ? (
                          <rect
                            x={x}
                            y={178}
                            width={barWidth}
                            height={4}
                            rx={2}
                            fill="#2E1A1F"
                            fillOpacity={0.1}
                          />
                        ) : (
                          <>
                            {/* Consultations segment (bottom) */}
                            {cH > 0 && (
                              <rect
                                x={x}
                                y={182 - cH}
                                width={barWidth}
                                height={cH}
                                rx={gH === 0 && oH === 0 ? 5 : 2}
                                fill="#8B1538"
                                fillOpacity={isSelected ? 1 : 0.88}
                              />
                            )}
                            {/* Gifts segment (middle) */}
                            {gH > 0 && (
                              <rect
                                x={x}
                                y={182 - cH - gH}
                                width={barWidth}
                                height={gH}
                                rx={oH === 0 ? 5 : 2}
                                fill="#006D77"
                                fillOpacity={isSelected ? 1 : 0.88}
                              />
                            )}
                            {/* Other segment (top) */}
                            {oH > 0 && (
                              <rect
                                x={x}
                                y={182 - totalH}
                                width={barWidth}
                                height={oH}
                                rx={5}
                                fill="#8E7F79"
                              />
                            )}
                            {/* Value label above bar */}
                            <text
                              x={cx}
                              y={Math.max(18, 182 - totalH - 6)}
                              textAnchor="middle"
                              fontSize="10"
                              fontWeight={isSelected ? '600' : '500'}
                              fill="#2E1A1F"
                              fillOpacity={isSelected ? 0.95 : 0.68}
                            >
                              {formatMoney(total, { compact: true })}
                            </text>
                          </>
                        )}

                        {/* X-axis label */}
                        <text
                          x={cx}
                          y={202}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontWeight={isSelected ? '600' : '400'}
                          fill="#2E1A1F"
                          fillOpacity={isSelected ? 0.95 : 0.58}
                        >
                          {b.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            {/* Right Column: Money Flow Breakdown + Bank Payouts */}
            <div className="lg:col-span-4 flex flex-col gap-4">
              {/* Money Flow / Bookkeeping Breakdown */}
              <div className="rounded-2xl bg-white border border-foreground/12 shadow-sm p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/75">
                    Earnings Breakdown
                  </h3>
                  <span className="text-[11px] text-foreground/50">
                    {rangeOptions.find((o) => o.key === range)?.label}
                  </span>
                </div>

                {/* Stacked ratio bar */}
                <div className="h-2.5 rounded-full bg-foreground/8 overflow-hidden flex">
                  {metrics.grossCents > 0 && (
                    <>
                      <div
                        className="h-full bg-[#8B1538]"
                        style={{ width: `${netPctBar}%` }}
                        title="Net Earnings"
                      />
                      <div
                        className="h-full bg-[#C7B8A8]"
                        style={{ width: `${feePctBar}%` }}
                        title="Stripe Fees"
                      />
                      <div
                        className="h-full bg-[#C83E4D]/75"
                        style={{ width: `${refundPctBar}%` }}
                        title="Refunds"
                      />
                    </>
                  )}
                </div>

                <dl className="space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <dt className="text-foreground/70">Gross Sales</dt>
                    <dd className="font-medium text-foreground tabular-nums">
                      {formatMoney(metrics.grossCents)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-foreground/70 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#C7B8A8]" />
                      Stripe Processing Fees
                    </dt>
                    <dd className="text-foreground/75 tabular-nums">
                      {metrics.feeCents > 0 ? formatMoney(-metrics.feeCents) : '$0.00'}
                    </dd>
                  </div>
                  {metrics.refundedCents > 0 && (
                    <div className="flex items-center justify-between">
                      <dt className="text-foreground/70 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#C83E4D]/75" />
                        Refunds Issued
                      </dt>
                      <dd className="text-[#9F1239] tabular-nums">
                        {formatMoney(-metrics.refundedCents)}
                      </dd>
                    </div>
                  )}
                  {metrics.discountCents > 0 && (
                    <div className="flex items-center justify-between">
                      <dt className="text-foreground/60">Promo Discounts Applied</dt>
                      <dd className="text-foreground/60 tabular-nums">
                        {formatMoney(metrics.discountCents)}
                      </dd>
                    </div>
                  )}
                  <div className="pt-2 border-t border-foreground/10 flex items-center justify-between">
                    <dt className="font-semibold text-foreground flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#8B1538]" />
                      Net Take-Home
                    </dt>
                    <dd className="text-sm font-semibold text-foreground tabular-nums">
                      {formatMoney(metrics.netCents)}
                    </dd>
                  </div>
                </dl>

                {((data?.studioCounts.complimentaryGiftsCount ?? 0) > 0 ||
                  (data?.studioCounts.promoFreeBookingsCount ?? 0) > 0) && (
                  <p className="text-[11px] text-foreground/55 pt-1 border-t border-foreground/8">
                    Also tracked in Studio:{' '}
                    {[
                      (data?.studioCounts.complimentaryGiftsCount ?? 0) > 0
                        ? `${data?.studioCounts.complimentaryGiftsCount} complimentary gift${data?.studioCounts.complimentaryGiftsCount === 1 ? '' : 's'}`
                        : null,
                      (data?.studioCounts.promoFreeBookingsCount ?? 0) > 0
                        ? `${data?.studioCounts.promoFreeBookingsCount} $0 promo booking${data?.studioCounts.promoFreeBookingsCount === 1 ? '' : 's'}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>

              {/* Bank Payouts */}
              <div className="rounded-2xl bg-white border border-foreground/12 shadow-sm p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Landmark aria-hidden="true" className="w-4 h-4 text-[#006D77]" />
                    <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/75">
                      Bank Payouts
                    </h3>
                  </div>
                  <a
                    href={`${data?.stripeDashboardBaseUrl || 'https://dashboard.stripe.com'}/payouts`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8B1538] hover:underline"
                  >
                    All payouts
                    <ExternalLink aria-hidden="true" className="w-3 h-3" />
                  </a>
                </div>

                {(data?.payouts.length ?? 0) === 0 ? (
                  <p className="text-xs text-foreground/60 leading-relaxed py-2">
                    No bank transfers yet. Once payments clear in Stripe, automatic deposits to your
                    connected bank account appear here.
                  </p>
                ) : (
                  <ul className="divide-y divide-foreground/8">
                    {data!.payouts.slice(0, 4).map((p) => {
                      const badge = getPayoutBadge(p.status);
                      return (
                        <li
                          key={p.id}
                          className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-foreground tabular-nums">
                              {formatMoney(p.amountCents)}
                            </p>
                            <p className="text-[11px] text-foreground/55 truncate">
                              {p.status === 'paid' ? 'Arrived' : 'Est.'}{' '}
                              {formatShortDate(p.arrivalDate)}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase shrink-0 ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>

          {/* Transactions Ledger */}
          <div className="rounded-2xl bg-white border border-foreground/12 shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-foreground/10 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h3 className="text-base sm:text-lg font-medium text-foreground">
                    Transactions
                  </h3>
                  <p className="text-xs text-foreground/60">
                    {filteredTransactions.length} payment
                    {filteredTransactions.length === 1 ? '' : 's'} shown · click Receipt, Stripe, or
                    Refund on any charge
                  </p>
                </div>

                {/* Search Box */}
                <div className="relative w-full sm:w-64">
                  <Search
                    aria-hidden="true"
                    className="w-3.5 h-3.5 text-foreground/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, email, gift code…"
                    className="w-full pl-8 pr-8 py-2 rounded-xl border border-foreground/15 bg-[#FFFBF5] text-xs text-foreground placeholder:text-foreground/45 focus:outline-none focus:border-[#8B1538]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-foreground/45 hover:text-foreground"
                    >
                      <X aria-hidden="true" className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { key: 'all', label: 'All', count: categoryCounts.all },
                    {
                      key: 'consultation',
                      label: 'Consultations',
                      count: categoryCounts.consultation,
                    },
                    { key: 'gift', label: 'Gift Certificates', count: categoryCounts.gift },
                    { key: 'refunded', label: 'Refunded', count: categoryCounts.refunded },
                    ...(categoryCounts.failed > 0
                      ? [{ key: 'failed' as const, label: 'Declined', count: categoryCounts.failed }]
                      : []),
                  ] as Array<{ key: CategoryFilter; label: string; count: number }>
                ).map((pill) => {
                  const active = categoryFilter === pill.key;
                  return (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => setCategoryFilter(pill.key)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-[#2E1A1F] text-[#FFFBF5]'
                          : 'bg-[#F5EFE6] text-foreground/75 hover:bg-[#EDE3D5]'
                      }`}
                    >
                      {pill.label}
                      <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums ${
                          active ? 'bg-white/20 text-[#FFFBF5]' : 'bg-foreground/8 text-foreground/65'
                        }`}
                      >
                        {pill.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Empty State */}
            {filteredTransactions.length === 0 ? (
              <div className="p-8 sm:p-10 text-center space-y-2">
                <CreditCard aria-hidden="true" className="w-8 h-8 mx-auto text-foreground/30" />
                <p className="text-sm font-medium text-foreground/80">
                  No payments match this filter
                </p>
                <p className="text-xs text-foreground/55 max-w-sm mx-auto">
                  {searchQuery || categoryFilter !== 'all' || range !== 'all'
                    ? 'Try clearing your search or switching to All Time.'
                    : 'Paid bookings and gift certificate checkouts will appear here automatically.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-foreground/10">
                {filteredTransactions.map((tx) => {
                  const badge = getStatusBadge(tx.status);
                  const canRefund = tx.refundableCents > 0 && tx.status !== 'failed';
                  return (
                    <div
                      key={tx.id}
                      className="p-4 sm:px-5 sm:py-4 hover:bg-[#FFFBF5]/80 transition-colors"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        {/* Left: Type Icon + Client / Gift Info */}
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <div
                            className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center mt-0.5 ${
                              tx.category === 'gift'
                                ? 'bg-[#006D77]/12 text-[#006D77]'
                                : tx.category === 'consultation'
                                  ? 'bg-[#8B1538]/12 text-[#8B1538]'
                                  : 'bg-foreground/8 text-foreground/65'
                            }`}
                          >
                            {tx.category === 'gift' ? (
                              <Gift aria-hidden="true" className="w-4 h-4" />
                            ) : tx.category === 'consultation' ? (
                              <Calendar aria-hidden="true" className="w-4 h-4" />
                            ) : (
                              <CreditCard aria-hidden="true" className="w-4 h-4" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-sm text-foreground truncate">
                                {tx.customerName}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide border ${badge.className}`}
                              >
                                {badge.label}
                              </span>
                              <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#F5EFE6] text-foreground/70">
                                {tx.category === 'gift'
                                  ? 'Gift Certificate'
                                  : tx.category === 'consultation'
                                    ? 'Consultation'
                                    : 'Payment'}
                              </span>
                              {tx.giftCode && (
                                <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#006D77]/10 text-[#006D77] font-semibold">
                                  {tx.giftCode}
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-foreground/65">
                              <span>{formatShortDateTime(tx.createdAt)}</span>
                              {tx.customerEmail && (
                                <>
                                  <span className="text-foreground/30">·</span>
                                  <span className="truncate max-w-[220px]">{tx.customerEmail}</span>
                                </>
                              )}
                              <span className="text-foreground/30">·</span>
                              <span>{tx.paymentMethodLabel}</span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-foreground/60">
                              {tx.category === 'gift' && tx.recipientName && (
                                <span>
                                  For <strong className="text-foreground/80">{tx.recipientName}</strong>
                                  {tx.giftStatus && (
                                    <span className="ml-1.5 uppercase text-[10px] tracking-wider text-foreground/50">
                                      ({tx.giftStatus})
                                    </span>
                                  )}
                                </span>
                              )}
                              {tx.category === 'consultation' && tx.sessionDate && (
                                <span>
                                  Session: {formatDisplayDate(tx.sessionDate)}
                                  {tx.sessionTime ? ` · ${formatTime24To12(tx.sessionTime)}` : ''}
                                  {tx.bookingActive === false && tx.status === 'succeeded' && (
                                    <span className="ml-1.5 text-foreground/45">(archived)</span>
                                  )}
                                </span>
                              )}
                              {tx.balanceStatus === 'pending' && tx.availableOn && (
                                <span className="inline-flex items-center gap-1 text-[#B45309]">
                                  <Clock aria-hidden="true" className="w-3 h-3" />
                                  Clears {formatShortDate(tx.availableOn)}
                                </span>
                              )}
                              {tx.failureMessage && (
                                <span className="inline-flex items-center gap-1 text-[#9F1239]">
                                  <XCircle aria-hidden="true" className="w-3 h-3" />
                                  {tx.failureMessage}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Right: Amounts + Actions */}
                        <div className="flex flex-wrap md:flex-nowrap items-center justify-between md:justify-end gap-3 sm:gap-4 pl-12 md:pl-0">
                          <div className="text-left md:text-right tabular-nums">
                            <div
                              className={`text-sm sm:text-base font-semibold ${
                                tx.status === 'failed'
                                  ? 'text-foreground/45 line-through'
                                  : tx.netCents < 0
                                    ? 'text-[#9F1239]'
                                    : 'text-foreground'
                              }`}
                            >
                              {tx.status === 'failed'
                                ? formatMoney(tx.amountCents)
                                : formatMoney(tx.netCents)}
                              <span className="ml-1 text-[10px] font-normal uppercase tracking-wider text-foreground/50">
                                {tx.status === 'failed' ? '' : 'net'}
                              </span>
                            </div>
                            {tx.status !== 'failed' && (
                              <div className="text-[11px] text-foreground/55">
                                {formatMoney(tx.amountCents)} gross
                                {tx.feeCents > 0 && ` · ${formatMoney(-tx.feeCents)} fee`}
                                {tx.refundedCents > 0 &&
                                  ` · ${formatMoney(-tx.refundedCents)} refunded`}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {tx.receiptUrl && (
                              <a
                                href={tx.receiptUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Open Stripe Receipt"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-foreground/15 bg-white text-[11px] font-medium text-foreground/80 hover:bg-[#FAF4EA]"
                              >
                                <Receipt aria-hidden="true" className="w-3 h-3" />
                                Receipt
                              </a>
                            )}
                            <a
                              href={tx.stripeDashboardUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="View in Stripe Dashboard"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-foreground/15 bg-white text-[11px] font-medium text-foreground/80 hover:bg-[#FAF4EA]"
                            >
                              Stripe
                              <ExternalLink aria-hidden="true" className="w-3 h-3" />
                            </a>
                            {canRefund && (
                              <button
                                type="button"
                                onClick={() => openRefundModal(tx)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#C83E4D]/30 bg-[#C83E4D]/8 text-[11px] font-medium text-[#9F1239] hover:bg-[#C83E4D]/15 transition-colors"
                              >
                                <RotateCcw aria-hidden="true" className="w-3 h-3" />
                                Refund
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {onGoToSchedule && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-[#FAF4EA] border border-foreground/10 text-xs text-foreground/70">
              <span>
                Need to issue a complimentary gift certificate or reschedule a paid session?
              </span>
              <button
                type="button"
                onClick={onGoToSchedule}
                className="font-semibold text-[#8B1538] hover:underline whitespace-nowrap self-start sm:self-auto"
              >
                Open Clients &amp; Schedule →
              </button>
            </div>
          )}
        </>
      )}

      {/* Refund Confirmation Modal */}
      {refundTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="refund-modal-title"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#FFFBF5] border border-foreground/15 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-white border-b border-foreground/10 flex items-center justify-between gap-3">
              <div>
                <h3 id="refund-modal-title" className="text-base font-semibold text-foreground">
                  Issue Refund
                </h3>
                <p className="text-xs text-foreground/60">
                  {refundTarget.customerName} · {formatMoney(refundTarget.refundableCents)} refundable
                </p>
              </div>
              <button
                type="button"
                onClick={() => !submittingRefund && setRefundTarget(null)}
                aria-label="Close refund dialog"
                className="p-1.5 rounded-lg text-foreground/55 hover:text-foreground hover:bg-foreground/5"
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Smart linked-record options */}
              <div className="space-y-2">
                {refundTarget.bookingActive && refundTarget.bookingId && (
                  <label
                    className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                      refundActionMode === 'cancel_booking'
                        ? 'bg-[#8B1538]/8 border-[#8B1538]/40'
                        : 'bg-white border-foreground/12'
                    }`}
                  >
                    <input
                      type="radio"
                      name="refundMode"
                      checked={refundActionMode === 'cancel_booking'}
                      onChange={() => setRefundActionMode('cancel_booking')}
                      className="mt-0.5 accent-[#8B1538]"
                    />
                    <div className="text-xs">
                      <p className="font-semibold text-foreground">
                        Cancel Session &amp; Full Refund ({formatMoney(refundTarget.refundableCents)})
                      </p>
                      <p className="text-foreground/65 mt-0.5">
                        Reopens the calendar slot, closes the video room, and emails the client.
                      </p>
                    </div>
                  </label>
                )}

                {refundTarget.giftId && refundTarget.giftStatus === 'active' && (
                  <label
                    className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                      refundActionMode === 'void_gift'
                        ? 'bg-[#8B1538]/8 border-[#8B1538]/40'
                        : 'bg-white border-foreground/12'
                    }`}
                  >
                    <input
                      type="radio"
                      name="refundMode"
                      checked={refundActionMode === 'void_gift'}
                      onChange={() => setRefundActionMode('void_gift')}
                      className="mt-0.5 accent-[#8B1538]"
                    />
                    <div className="text-xs">
                      <p className="font-semibold text-foreground">
                        Refund &amp; Void Gift {refundTarget.giftCode} (
                        {formatMoney(refundTarget.refundableCents)})
                      </p>
                      <p className="text-foreground/65 mt-0.5">
                        Refunds Stripe, disables the gift code immediately, and emails the buyer.
                      </p>
                    </div>
                  </label>
                )}

                {!(refundTarget.giftId && refundTarget.giftStatus === 'active') && (
                  <label
                    className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                      refundActionMode === 'stripe_full'
                        ? 'bg-[#8B1538]/8 border-[#8B1538]/40'
                        : 'bg-white border-foreground/12'
                    }`}
                  >
                    <input
                      type="radio"
                      name="refundMode"
                      checked={refundActionMode === 'stripe_full'}
                      onChange={() => setRefundActionMode('stripe_full')}
                      className="mt-0.5 accent-[#8B1538]"
                    />
                    <div className="text-xs">
                      <p className="font-semibold text-foreground">
                        Full Stripe Refund Only ({formatMoney(refundTarget.refundableCents)})
                      </p>
                      <p className="text-foreground/65 mt-0.5">
                        {refundTarget.bookingActive
                          ? 'Refunds the payment in Stripe while keeping the booking record in Studio.'
                          : 'Refunds the remaining balance directly to the original payment method.'}
                      </p>
                    </div>
                  </label>
                )}

                <label
                  className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
                    refundActionMode === 'stripe_partial'
                      ? 'bg-[#8B1538]/8 border-[#8B1538]/40'
                      : 'bg-white border-foreground/12'
                  }`}
                >
                  <input
                    type="radio"
                    name="refundMode"
                    checked={refundActionMode === 'stripe_partial'}
                    onChange={() => setRefundActionMode('stripe_partial')}
                    className="mt-0.5 accent-[#8B1538]"
                  />
                  <div className="text-xs flex-1">
                    <p className="font-semibold text-foreground">Partial Refund</p>
                    <p className="text-foreground/65 mt-0.5">
                      Issue a custom dollar refund while keeping any linked booking or gift active.
                    </p>
                  </div>
                </label>
              </div>

              {refundActionMode === 'stripe_partial' && (
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-foreground/65">
                    Refund Amount (USD)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-foreground/50">
                      $
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.50"
                      max={(refundTarget.refundableCents / 100).toFixed(2)}
                      value={partialDollars}
                      onChange={(e) => setPartialDollars(e.target.value)}
                      className="w-full pl-7 pr-3 py-2 rounded-xl border border-foreground/15 bg-white text-sm text-foreground tabular-nums focus:outline-none focus:border-[#8B1538]"
                    />
                  </div>
                </div>
              )}

              {refundActionMode === 'cancel_booking' ? (
                <div className="space-y-3">
                  <label className="flex items-center gap-2 text-xs text-foreground/80 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifyClientOnCancel}
                      onChange={(e) => setNotifyClientOnCancel(e.target.checked)}
                      className="accent-[#8B1538]"
                    />
                    Email cancellation &amp; refund receipt to {refundTarget.customerEmail || 'client'}
                  </label>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold uppercase tracking-wider text-foreground/65">
                      Optional Note to Client
                    </label>
                    <input
                      type="text"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="e.g., Refunded per our message"
                      className="w-full px-3 py-2 rounded-xl border border-foreground/15 bg-white text-xs text-foreground focus:outline-none focus:border-[#8B1538]"
                    />
                  </div>
                </div>
              ) : refundActionMode !== 'void_gift' ? (
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-foreground/65">
                    Stripe Refund Reason
                  </label>
                  <select
                    value={stripeReason}
                    onChange={(e) =>
                      setStripeReason(
                        e.target.value as 'requested_by_customer' | 'duplicate' | 'fraudulent',
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-foreground/15 bg-white text-xs text-foreground focus:outline-none focus:border-[#8B1538]"
                  >
                    <option value="requested_by_customer">Requested by customer</option>
                    <option value="duplicate">Duplicate charge</option>
                    <option value="fraudulent">Fraudulent</option>
                  </select>
                </div>
              ) : null}

              <div className="p-3 rounded-xl bg-[#FAF4EA] border border-foreground/10 text-[11px] text-foreground/70 flex items-start gap-2">
                <CheckCircle2 aria-hidden="true" className="w-3.5 h-3.5 text-[#8B1538] shrink-0 mt-0.5" />
                <span>
                  Refunds go directly to the original payment method and typically appear within
                  5–10 business days. Note that Stripe does not return the original processing fee.
                </span>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-white border-t border-foreground/10 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={submittingRefund}
                onClick={() => setRefundTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-foreground/15 text-xs font-medium text-foreground/75 hover:bg-foreground/5 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingRefund}
                onClick={() => void handleConfirmRefund()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9F1239] text-[#FFFBF5] text-xs font-medium tracking-wide hover:bg-[#881337] disabled:opacity-60"
              >
                <RotateCcw aria-hidden="true" className="w-3.5 h-3.5" />
                {submittingRefund ? 'Processing…' : 'Confirm Refund'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
