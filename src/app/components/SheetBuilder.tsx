import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  Compass,
  Download,
  FileJson,
  FileText,
  Leaf,
  Lock,
  LogOut,
  Palette,
  Pipette,
  Plus,
  Printer,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  SEASON_FAMILIES,
  getColorTypeBySlug,
  getColorTypesByFamily,
} from '@/data/colorTypes';
import {
  CLOSET_PRESET_OPTIONS,
  CONTRAST_DESCRIPTIONS,
  CONTRAST_OPTIONS,
  NEUTRAL_DNA_PLACEHOLDER_HEX,
  SAMPLE_CLIENT_SHEET,
  buildWheelCopy,
  createDefaultSheetForSeason,
  createUntypedSheet,
  type ClientPhotoSlot,
  type LeanMode,
  type PersonalizedSheetData,
} from '@/data/sheetDefaults';
import {
  MAKEUP_TRACKS,
  getDefaultMakeupProducts,
  type MakeupBrandTier,
  type MakeupProductRec,
} from '@/data/makeupProducts';
import {
  PersonalizedDossier,
  PhoneSwatchCardPreview,
} from '@/app/components/PersonalizedDossierView';
import { VirtualDrapingRoom } from '@/app/components/VirtualDrapingRoom';
import { ColorWheelDemo } from '@/app/components/ColorWheelDemo';
import { ColorDnaPhotoSampler } from '@/app/components/ColorDnaPhotoSampler';
import { StudioSchedule } from '@/app/components/StudioSchedule';
import { downloadPhoneSwatchCardPng } from '@/app/utils/exportPhoneCard';
import { WakerobinLogo } from '@/app/components/WakerobinLogo';
import { formatDisplayDate, type BookingRecord } from '@/data/booking';

const DRAFTS_STORAGE_KEY = 'wakerobin:studio-drafts:v1';
const AUTH_SESSION_KEY = 'wakerobin:studio-unlocked';
const STUDIO_PASSCODE =
  (import.meta.env.VITE_STUDIO_PASSCODE as string | undefined)?.trim() || 'wakerobin2026';

type EditorTab = 'schedule' | 'wheel' | 'drape' | 'build' | 'dossier' | 'phone';

function loadSavedDrafts(): PersonalizedSheetData[] {
  try {
    const raw = localStorage.getItem(DRAFTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function shortSwatchName(name: string): string {
  const parts = name.split(' ');
  const prefixes = new Set([
    'Cool', 'Warm', 'Soft', 'Deep', 'Dark', 'Light', 'Bright', 'True', 'Muted', 'Clear', 'Electric', 'Vivid', 'Icy', 'Dusty',
  ]);
  return parts.length > 1 && prefixes.has(parts[0]) ? parts.slice(1).join(' ') : name;
}

const UPLOAD_PHOTO_LABELS: Array<{ label: string; shortLabel: string }> = [
  { label: '1 · Natural Daylight', shortLabel: 'Daylight' },
  { label: '2 · Hair Pulled Back', shortLabel: 'Hair Back' },
  { label: '3 · Close-Up Features', shortLabel: 'Close-Up' },
];

function initQuickSheet(
  seasonSlug: string,
  clientName = '',
  makeupBrandTier: MakeupBrandTier = 'clean',
): PersonalizedSheetData {
  const base = createDefaultSheetForSeason(seasonSlug, clientName, makeupBrandTier);
  const presetIds = ['black-closet', 'wrong-metal'];
  return {
    ...base,
    leanMode: 'sister',
    selectedClosetPresets: presetIds,
    powerFive: base.powerFive.map((p) => ({ ...p, why: '' })),
    closetNotes: presetIds.map(
      (id) => CLOSET_PRESET_OPTIONS.find((o) => o.id === id)!.buildNote(seasonSlug),
    ),
  };
}

interface SheetBuilderProps {
  navigate: (path: string) => void;
}

export function SheetBuilder({ navigate }: SheetBuilderProps) {
  const [unlocked, setUnlocked] = useState<boolean>(
    () => sessionStorage.getItem(AUTH_SESSION_KEY) === '1',
  );
  const [passInput, setPassInput] = useState('');
  const [passError, setPassError] = useState(false);

  const [drafts, setDrafts] = useState<PersonalizedSheetData[]>(() => loadSavedDrafts());
  const [sheet, setSheet] = useState<PersonalizedSheetData>(() => createUntypedSheet(''));

  // Natural Studio entry point: Schedule inbox → Color Demos (untyped analysis) → Build Profile
  const [tab, setTab] = useState<EditorTab>('schedule');
  const [photoRequestBookingId, setPhotoRequestBookingId] = useState<string | null>(null);
  const [showFineTune, setShowFineTune] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [exportingPng, setExportingPng] = useState(false);

  // Multi-photo client workspace (up to 3 daylight headshots — strictly in browser memory)
  const [clientPhotos, setClientPhotos] = useState<ClientPhotoSlot[]>([]);
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);
  /** Which uploaded photo appears in the top-right of the Color Profile header (null = hide photo) */
  const [coverPhotoIndex, setCoverPhotoIndex] = useState<number | null>(0);
  const [activeDnaIndex, setActiveDnaIndex] = useState<number>(0);
  const ownedBlobUrlsRef = useRef<Set<string>>(new Set());
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const activePhoto = clientPhotos[activePhotoIndex] ?? clientPhotos[0] ?? null;
  const photoUrl = activePhoto?.url ?? null;
  const coverPhotoUrl =
    coverPhotoIndex !== null ? clientPhotos[coverPhotoIndex]?.url ?? null : null;

  const season = sheet.seasonSlug ? getColorTypeBySlug(sheet.seasonSlug) ?? null : null;
  const sisterSeason = season ? getColorTypeBySlug(season.sisterSeason.slug) ?? null : null;
  const leanMode: LeanMode = sheet.leanMode ?? 'sister';
  const activePresetIds = sheet.selectedClosetPresets ?? [];
  const makeupBrandTier: MakeupBrandTier =
    sheet.makeupBrandTier ?? (sheet.makeupProducts?.length ? 'clean' : 'none');
  const activeMakeupProducts = sheet.makeupProducts ?? [];
  const fineTuneMakeupRef = useRef<HTMLDivElement | null>(null);

  // Keep /studio out of search indexes
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  const showToast = (msg: string) => {
    setSaveToast(msg);
    window.setTimeout(() => setSaveToast((cur) => (cur === msg ? null : cur)), 2200);
  };

  const persistDrafts = (nextDrafts: PersonalizedSheetData[]) => {
    setDrafts(nextDrafts);
    try {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(nextDrafts));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleSaveDraft = () => {
    const updated: PersonalizedSheetData = {
      ...sheet,
      updatedAt: new Date().toISOString(),
    };
    setSheet(updated);
    const exists = drafts.some((d) => d.id === updated.id);
    const next = exists
      ? drafts.map((d) => (d.id === updated.id ? updated : d))
      : [updated, ...drafts];
    persistDrafts(next);
    showToast(`Saved "${updated.clientName.trim() || 'Untitled Client'}"`);
  };

  const handleSelectSeason = (newSlug: string) => {
    const targetTier: MakeupBrandTier = sheet.makeupBrandTier ?? 'clean';
    const fresh = initQuickSheet(newSlug, sheet.clientName, targetTier);
    const nextPresetIds = activePresetIds.length > 0 ? activePresetIds : ['black-closet', 'wrong-metal'];
    const wheelCopy = buildWheelCopy(newSlug, leanMode);

    // Keep any already-sampled Color DNA hexes; fill unsampled placeholders from season defaults
    const mergedDna = fresh.colorDna.map((defItem, idx) => {
      const existing = sheet.colorDna[idx];
      if (
        existing &&
        existing.hex &&
        existing.hex.toUpperCase() !== NEUTRAL_DNA_PLACEHOLDER_HEX
      ) {
        return existing;
      }
      return defItem;
    });

    // If Chiara already starred Power 5 drapes during untyped analysis, preserve those picks
    const preservedPowerFive =
      !sheet.seasonSlug && sheet.powerFive.length > 0 ? sheet.powerFive : fresh.powerFive;

    setSheet({
      ...fresh,
      id: sheet.id,
      bookingId: sheet.bookingId,
      sessionDate: sheet.sessionDate,
      naturalHairStatus: sheet.naturalHairStatus,
      naturalHairDetail: sheet.naturalHairDetail,
      clientNotes: sheet.clientNotes,
      chiaraNote: sheet.chiaraNote || fresh.chiaraNote,
      leanMode,
      makeupBrandTier: targetTier,
      makeupProducts: getDefaultMakeupProducts(newSlug, targetTier),
      subPlacement: wheelCopy.subPlacement,
      wheelNote: wheelCopy.wheelNote,
      colorDna: mergedDna,
      powerFive: preservedPowerFive,
      selectedClosetPresets: nextPresetIds,
      closetNotes: nextPresetIds
        .map((id) => CLOSET_PRESET_OPTIONS.find((o) => o.id === id)?.buildNote(newSlug))
        .filter((n): n is { topic: string; guidance: string } => Boolean(n)),
    });
    showToast(`Assigned ${getColorTypeBySlug(newSlug)?.name}`);
  };

  const handleSelectMakeupTier = (tier: MakeupBrandTier) => {
    if (!season) return;
    setSheet((prev) => ({
      ...prev,
      makeupBrandTier: tier,
      makeupProducts: getDefaultMakeupProducts(season.slug, tier),
    }));
    showToast(`Makeup picks: ${MAKEUP_TRACKS[tier].label}`);
  };

  const handleUpdateMakeupProduct = (idx: number, patch: Partial<MakeupProductRec>) => {
    setSheet((prev) => ({
      ...prev,
      makeupProducts: (prev.makeupProducts ?? []).map((item, i) =>
        i === idx ? { ...item, ...patch } : item,
      ),
    }));
  };

  const handleResetMakeupProducts = () => {
    if (!season) return;
    setSheet((prev) => ({
      ...prev,
      makeupProducts: getDefaultMakeupProducts(season.slug, makeupBrandTier),
    }));
    showToast(`Reset makeup picks to ${season.name} defaults`);
  };

  const handleClearSeason = () => {
    const reset = createUntypedSheet(sheet.clientName, {
      bookingId: sheet.bookingId,
      sessionDate: sheet.sessionDate,
      naturalHairStatus: sheet.naturalHairStatus,
      naturalHairDetail: sheet.naturalHairDetail,
      clientNotes: sheet.clientNotes,
    });
    setSheet({
      ...reset,
      id: sheet.id,
      colorDna: sheet.colorDna,
      powerFive: [],
      chiaraNote: sheet.chiaraNote,
    });
    showToast('Cleared Color Type (back to untyped analysis)');
  };

  const handleSelectLean = (mode: LeanMode) => {
    if (!season || !sisterSeason) return;
    const copy = buildWheelCopy(season.slug, mode);
    setSheet((prev) => ({
      ...prev,
      leanMode: mode,
      subPlacement: copy.subPlacement,
      wheelNote: copy.wheelNote,
      borrowFromSister:
        mode === 'pure'
          ? []
          : prev.borrowFromSister.length > 0
            ? prev.borrowFromSister
            : sisterSeason.palette.signatureColors.slice(0, 3).map((s) => ({
                name: s.name,
                hex: s.hex,
                source: sisterSeason.name,
              })),
    }));
  };

  const handleSelectContrast = (level: (typeof CONTRAST_OPTIONS)[number]) => {
    setSheet((prev) => ({
      ...prev,
      contrastLevel: level,
      contrastNote: CONTRAST_DESCRIPTIONS[level],
    }));
  };

  const handleToggleClosetPreset = (presetId: string) => {
    if (!season) return;
    const exists = activePresetIds.includes(presetId);
    const nextIds = exists
      ? activePresetIds.filter((id) => id !== presetId)
      : [...activePresetIds, presetId];

    const presetNotes = nextIds
      .map((id) => CLOSET_PRESET_OPTIONS.find((o) => o.id === id)?.buildNote(season.slug))
      .filter((n): n is { topic: string; guidance: string } => Boolean(n));

    setSheet((prev) => ({
      ...prev,
      selectedClosetPresets: nextIds,
      closetNotes: presetNotes,
    }));
  };

  // Revoke any locally uploaded blob URLs on unmount to avoid leaking browser memory
  useEffect(() => {
    const owned = ownedBlobUrlsRef.current;
    return () => {
      owned.forEach((url) => URL.revokeObjectURL(url));
      owned.clear();
    };
  }, []);

  const handleUploadPhotos = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) return;

    setClientPhotos((prev) => {
      const next = [...prev];
      const replaceAll = files.length >= 3 || prev.length >= 3;
      const baseList = replaceAll ? [] : next;

      if (replaceAll) {
        prev.forEach((p) => {
          if (ownedBlobUrlsRef.current.has(p.url)) {
            URL.revokeObjectURL(p.url);
            ownedBlobUrlsRef.current.delete(p.url);
          }
        });
      }

      const incoming = files.slice(0, 3 - baseList.length);
      incoming.forEach((file) => {
        const idx = baseList.length;
        const url = URL.createObjectURL(file);
        ownedBlobUrlsRef.current.add(url);
        const meta = UPLOAD_PHOTO_LABELS[idx] ?? {
          label: `${idx + 1} · Photo ${idx + 1}`,
          shortLabel: `Photo ${idx + 1}`,
        };
        baseList.push({
          id: `upload-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
          label: meta.label,
          shortLabel: meta.shortLabel,
          url,
        });
      });

      return baseList;
    });

    if (clientPhotos.length === 0 || files.length >= 3 || clientPhotos.length >= 3) {
      setActivePhotoIndex(0);
      setCoverPhotoIndex(0);
    }
    e.target.value = '';
  };

  const handleRemovePhoto = (idxToRemove: number) => {
    setClientPhotos((prev) => {
      const target = prev[idxToRemove];
      if (target && ownedBlobUrlsRef.current.has(target.url)) {
        URL.revokeObjectURL(target.url);
        ownedBlobUrlsRef.current.delete(target.url);
      }
      const next = prev.filter((_, i) => i !== idxToRemove);
      setActivePhotoIndex((cur) => Math.max(0, Math.min(cur, next.length - 1)));
      setCoverPhotoIndex((cur) => {
        if (cur === null || next.length === 0) return next.length === 0 ? 0 : null;
        if (cur === idxToRemove) return 0;
        return cur > idxToRemove ? cur - 1 : cur;
      });
      return next;
    });
  };

  const handleSampleDnaHex = (hex: string) => {
    const sampledFeature = sheet.colorDna[activeDnaIndex]?.feature ?? 'DNA';

    setSheet((prev) => ({
      ...prev,
      colorDna: prev.colorDna.map((item, idx) =>
        idx === activeDnaIndex ? { ...item, hex, label: item.feature } : item,
      ),
    }));
    // Auto-advance to the next DNA slot for effortless 5-tap sampling!
    setActiveDnaIndex((cur) => (cur + 1) % sheet.colorDna.length);
    showToast(`Sampled ${sampledFeature} (${hex})`);
  };

  const togglePowerColor = (swatch: { name: string; hex: string }) => {
    setSheet((prev) => {
      const exists = prev.powerFive.some((p) => p.hex.toLowerCase() === swatch.hex.toLowerCase());
      if (exists) {
        return {
          ...prev,
          powerFive: prev.powerFive.filter((p) => p.hex.toLowerCase() !== swatch.hex.toLowerCase()),
        };
      }
      if (prev.powerFive.length >= 5) {
        showToast('5 selected — click any chosen swatch to swap it');
        return prev;
      }
      return {
        ...prev,
        powerFive: [
          ...prev.powerFive,
          { name: swatch.name, shortName: shortSwatchName(swatch.name), hex: swatch.hex, why: '' },
        ],
      };
    });
  };

  const toggleAnchorNeutral = (swatch: { name: string; hex: string }) => {
    setSheet((prev) => {
      const exists = prev.anchorNeutrals.some(
        (n) => n.hex.toLowerCase() === swatch.hex.toLowerCase(),
      );
      if (exists) {
        return {
          ...prev,
          anchorNeutrals: prev.anchorNeutrals.filter(
            (n) => n.hex.toLowerCase() !== swatch.hex.toLowerCase(),
          ),
        };
      }
      if (prev.anchorNeutrals.length >= 3) {
        showToast('3 selected — click a chosen neutral to swap it');
        return prev;
      }
      const roles = ['Primary Dark Anchor', 'Secondary Neutral', 'Everyday Light Base'];
      return {
        ...prev,
        anchorNeutrals: [
          ...prev.anchorNeutrals,
          {
            name: swatch.name,
            hex: swatch.hex,
            role: roles[prev.anchorNeutrals.length] ?? 'Wardrobe Neutral',
          },
        ],
      };
    });
  };

  const toggleSisterBorrow = (swatch: { name: string; hex: string }) => {
    if (!sisterSeason) return;
    setSheet((prev) => {
      const exists = prev.borrowFromSister.some(
        (b) => b.hex.toLowerCase() === swatch.hex.toLowerCase(),
      );
      if (exists) {
        return {
          ...prev,
          borrowFromSister: prev.borrowFromSister.filter(
            (b) => b.hex.toLowerCase() !== swatch.hex.toLowerCase(),
          ),
        };
      }
      if (prev.borrowFromSister.length >= 4) {
        showToast('Up to 4 sister borrows');
        return prev;
      }
      return {
        ...prev,
        borrowFromSister: [
          ...prev.borrowFromSister,
          { name: swatch.name, hex: swatch.hex, source: sisterSeason.name },
        ],
      };
    });
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(sheet, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (sheet.clientName.trim() || sheet.seasonSlug || 'untyped-client')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = `${safeName}-color-sheet.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PersonalizedSheetData;
        if (parsed && typeof parsed.seasonSlug === 'string' && Array.isArray(parsed.powerFive)) {
          setSheet(parsed);
          showToast(`Imported "${parsed.clientName || 'Client Profile'}"`);
        }
      } catch {
        showToast('Could not read JSON file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadPhoneCard = async () => {
    if (!season) {
      showToast('Assign a Color Type first to export a Phone Card');
      return;
    }
    setExportingPng(true);
    try {
      await downloadPhoneSwatchCardPng(sheet);
      showToast('Downloaded 1080×1920 Phone Card PNG');
    } finally {
      setExportingPng(false);
    }
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passInput.trim() === STUDIO_PASSCODE) {
      sessionStorage.setItem(AUTH_SESSION_KEY, '1');
      setUnlocked(true);
      setPassError(false);
    } else {
      setPassError(true);
    }
  };

  // =========================================================================
  // PASSCODE LOCK SCREEN
  // =========================================================================
  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#FFFBF5] flex items-center justify-center px-4 py-24">
        <div className="w-full max-w-md rounded-3xl bg-white border border-foreground/12 shadow-xl p-8 sm:p-10 text-center">
          <div className="w-40 mx-auto mb-6 text-[#2E1A1F]">
            <WakerobinLogo aria-hidden="true" className="w-full h-auto" />
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.2em] uppercase text-[#C83E4D] mb-2">
            <Lock aria-hidden="true" className="w-3.5 h-3.5" />
            Private Workspace
          </div>
          <h1 className="text-3xl text-foreground mb-2" style={{ fontWeight: 500 }}>
            Wakerobin Studio
          </h1>
          <p className="text-sm text-foreground/70 mb-7">
            Enter your passcode to manage bookings, run color demos, and build Personal Color
            Profiles and Phone Swatch Cards.
          </p>

          <form onSubmit={handleUnlock} className="space-y-4">
            <label htmlFor="studio-passcode" className="sr-only">
              Studio Passcode
            </label>
            <input
              id="studio-passcode"
              type="password"
              autoFocus
              required
              value={passInput}
              onChange={(e) => {
                setPassInput(e.target.value);
                setPassError(false);
              }}
              placeholder="Enter studio passcode"
              className="w-full px-5 py-3.5 rounded-xl bg-[#FFFBF5] border-2 border-foreground/15 text-foreground placeholder:text-foreground/50 focus:border-[#8B1538] outline-none"
            />
            {passError && (
              <p className="text-xs text-[#C83E4D]">Incorrect passcode. Please try again.</p>
            )}
            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-sm font-semibold tracking-wider uppercase shadow-lg transition-all"
            >
              Unlock Studio
            </button>
          </form>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-6 inline-flex items-center gap-1.5 text-xs text-foreground/60 hover:text-foreground transition-colors"
          >
            <ArrowLeft aria-hidden="true" className="w-3.5 h-3.5" />
            Return to Wakerobin Beauty
          </button>
        </div>
      </div>
    );
  }

  const allSeasonColors = season
    ? [...season.palette.signatureColors, ...season.palette.accents]
    : [];
  const allSeasonNeutrals = season
    ? [...season.palette.lightNeutrals, ...season.palette.darkNeutrals]
    : [];

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-[#FFFBF5] border border-foreground/15 text-sm text-foreground placeholder:text-foreground/45 focus:border-[#8B1538] outline-none';

  return (
    <div className="min-h-screen bg-[#F5EFE6] pt-6 sm:pt-8 pb-24 px-4 print:bg-white print:p-0">
      {saveToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#2E1A1F] text-[#FFFBF5] text-xs font-medium shadow-2xl border border-white/15 print:hidden"
        >
          <Check aria-hidden="true" className="w-4 h-4 text-[#2EC4B6]" />
          {saveToast}
        </div>
      )}

      <div className="max-w-5xl mx-auto print:hidden">
        {/* Compact Studio Header & Action Bar */}
        <div className="rounded-2xl bg-white border border-foreground/12 shadow-sm p-4 sm:p-5 mb-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-3 mb-0.5">
                <span className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#C83E4D]">
                  Private Workspace
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-[11px] text-foreground/60 hover:text-[#8B1538] transition-colors"
                >
                  <ArrowLeft aria-hidden="true" className="w-3 h-3" />
                  Public Site
                </button>
              </div>
              <h1 className="text-2xl sm:text-3xl text-foreground" style={{ fontWeight: 500 }}>
                Wakerobin Studio
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E1A1F] text-[#FFFBF5] text-xs font-medium tracking-wider uppercase hover:bg-[#42252C]"
              >
                <Save aria-hidden="true" className="w-3.5 h-3.5" />
                Save
              </button>

              <button
                type="button"
                disabled={!season}
                title={season ? 'Save printable PDF' : 'Assign a Color Type first'}
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] text-white text-xs font-semibold tracking-wider uppercase hover:brightness-110 shadow-sm disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Printer aria-hidden="true" className="w-3.5 h-3.5" />
                Save PDF
              </button>

              <button
                type="button"
                disabled={exportingPng || !season}
                title={season ? 'Download 1080×1920 Phone Card PNG' : 'Assign a Color Type first'}
                onClick={handleDownloadPhoneCard}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#8B1538] text-[#8B1538] bg-[#FFFBF5] text-xs font-semibold tracking-wider uppercase hover:bg-[#8B1538] hover:text-white transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Download aria-hidden="true" className="w-3.5 h-3.5" />
                {exportingPng ? 'Rendering...' : 'Phone PNG'}
              </button>

              <button
                type="button"
                onClick={() => {
                  sessionStorage.removeItem(AUTH_SESSION_KEY);
                  setUnlocked(false);
                  setPassInput('');
                }}
                title="Lock Studio"
                className="p-2 rounded-xl border border-foreground/15 text-foreground/65 hover:text-foreground"
              >
                <LogOut aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-foreground/10">
            {/* Saved Drafts & Backup */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative inline-flex items-center">
                <select
                  aria-label="Saved client drafts"
                  value={drafts.some((d) => d.id === sheet.id) ? sheet.id : ''}
                  onChange={(e) => {
                    const found = drafts.find((d) => d.id === e.target.value);
                    if (found) {
                      setSheet(found);
                      showToast(`Loaded "${found.clientName || 'Untitled'}"`);
                    }
                  }}
                  className="appearance-none pl-3 pr-8 py-1.5 rounded-lg bg-[#FFFBF5] border border-foreground/15 text-xs text-foreground focus:border-[#8B1538] outline-none"
                >
                  <option value="">Drafts ({drafts.length})</option>
                  {drafts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.clientName || 'Untitled'} —{' '}
                      {d.seasonSlug ? getColorTypeBySlug(d.seasonSlug)?.name : 'Not Yet Typed'}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 w-3.5 h-3.5 text-foreground/60"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setSheet(createUntypedSheet(''));
                  setClientPhotos([]);
                  setActivePhotoIndex(0);
                  setCoverPhotoIndex(0);
                  setTab('drape');
                  showToast('Started fresh untyped client');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-foreground/15 text-xs text-foreground/80 hover:border-[#8B1538]"
              >
                <Plus aria-hidden="true" className="w-3.5 h-3.5" />
                New
              </button>

              <button
                type="button"
                onClick={() => {
                  setSheet({
                    ...SAMPLE_CLIENT_SHEET,
                    id: `sample-${Date.now()}`,
                    leanMode: 'balanced',
                    selectedClosetPresets: ['black-closet', 'wrong-metal', 'prints-scale'],
                  });
                  if (clientPhotos.length === 0) {
                    setClientPhotos([
                      {
                        id: 'sample-photo-1',
                        label: '1 · Natural Daylight',
                        shortLabel: 'Daylight',
                        url: '/models/true-summer-1.webp',
                      },
                      {
                        id: 'sample-photo-2',
                        label: '2 · Hair Pulled Back',
                        shortLabel: 'Hair Back',
                        url: '/models/true-summer-2.webp',
                      },
                      {
                        id: 'sample-photo-3',
                        label: '3 · Close-Up Features',
                        shortLabel: 'Close-Up',
                        url: '/models/true-summer-3.webp',
                      },
                    ]);
                    setActivePhotoIndex(0);
                    setCoverPhotoIndex(0);
                  }
                  showToast('Loaded sample');
                }}
                className="px-2.5 py-1.5 rounded-lg border border-foreground/15 text-xs text-foreground/80 hover:border-[#8B1538]"
              >
                Sample
              </button>

              {drafts.some((d) => d.id === sheet.id) && (
                <button
                  type="button"
                  onClick={() => {
                    const next = drafts.filter((d) => d.id !== sheet.id);
                    persistDrafts(next);
                    setSheet(next[0] ?? createUntypedSheet(''));
                    showToast('Deleted draft');
                  }}
                  title="Delete draft"
                  className="p-1.5 rounded-lg border border-foreground/15 text-[#C83E4D] hover:bg-[#C83E4D]/10"
                >
                  <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={handleExportJson}
                title="Export JSON backup"
                className="p-1.5 rounded-lg border border-foreground/15 text-foreground/70 hover:text-foreground"
              >
                <FileJson aria-hidden="true" className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                title="Import JSON backup"
                className="p-1.5 rounded-lg border border-foreground/15 text-foreground/70 hover:text-foreground"
              >
                <Upload aria-hidden="true" className="w-3.5 h-3.5" />
              </button>
              <input
                ref={jsonInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportJson}
                className="hidden"
              />
            </div>

            {/* 4 Clean Mode Tabs */}
            <div
              role="tablist"
              aria-label="Studio workspace view"
              className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-[#F5EFE6] border border-foreground/10"
            >
              {[
                { id: 'schedule', label: 'Schedule', icon: Calendar },
                { id: 'wheel', label: 'Color Theory', icon: Compass },
                { id: 'drape', label: 'Color Demos', icon: Sparkles },
                { id: 'build', label: 'Build Profile', icon: SlidersHorizontal },
                { id: 'dossier', label: 'Color Profile', icon: FileText },
                { id: 'phone', label: 'Phone Card', icon: Smartphone },
              ].map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(t.id as EditorTab)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-lg text-xs font-medium tracking-wider uppercase transition-colors ${
                      active
                        ? 'bg-[#2E1A1F] text-[#FFFBF5]'
                        : 'text-foreground/75 hover:text-foreground'
                    }`}
                  >
                    <Icon aria-hidden="true" className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ==================================================================
            TAB: STUDIO SCHEDULE & PAID BOOKINGS INBOX
            ================================================================== */}
        {tab === 'schedule' && (
          <StudioSchedule
            studioPasscode={passInput.trim() || STUDIO_PASSCODE}
            onToast={showToast}
            initialPhotoRequestBookingId={photoRequestBookingId}
            onClearInitialPhotoRequest={() => setPhotoRequestBookingId(null)}
            onLoadBookingIntoStudio={(booking: BookingRecord, loadedPhotos: ClientPhotoSlot[]) => {
              // Resume an existing draft for this booking if Chiara already started one;
              // otherwise always start completely UNTYPED (zero default season!)
              const existingDraft = drafts.find((d) => d.bookingId === booking.id);
              if (existingDraft) {
                setSheet({
                  ...existingDraft,
                  clientName: booking.clientName,
                  naturalHairStatus: booking.naturalHairStatus ?? existingDraft.naturalHairStatus,
                  naturalHairDetail: booking.naturalHairDetail ?? existingDraft.naturalHairDetail,
                  clientNotes: booking.notes || existingDraft.clientNotes,
                });
              } else {
                setSheet(
                  createUntypedSheet(booking.clientName, {
                    bookingId: booking.id,
                    sessionDate: formatDisplayDate(booking.date),
                    naturalHairStatus: booking.naturalHairStatus,
                    naturalHairDetail: booking.naturalHairDetail,
                    clientNotes: booking.notes,
                  }),
                );
              }

              setClientPhotos(loadedPhotos);
              setActivePhotoIndex(0);
              setCoverPhotoIndex(0);
              setTab('drape');
              showToast(
                existingDraft
                  ? `Resumed ${booking.clientName} (${loadedPhotos.length} photos)`
                  : `Loaded ${booking.clientName} (${loadedPhotos.length} photos) — ready to analyze`,
              );
            }}
          />
        )}

        {/* ==================================================================
            TAB: INTERACTIVE COLOR WHEEL & 12-SEASON TEACHING DEMO
            ================================================================== */}
        {tab === 'wheel' && (
          <ColorWheelDemo
            clientName={sheet.clientName}
            assignedSeasonSlug={sheet.seasonSlug}
          />
        )}

        {/* ==================================================================
            TAB 0: COLOR DEMOS — PRIVATE 3-PHOTO ANALYSIS & LIVE SCREEN-SHARE
            Kept mounted while hidden so framing & active drapes persist across tabs.
            ================================================================== */}
        <div className={tab === 'drape' ? 'block' : 'hidden'}>
          <VirtualDrapingRoom
            isActive={tab === 'drape'}
            clientSessionKey={sheet.id}
            clientName={sheet.clientName}
            naturalHairStatus={sheet.naturalHairStatus}
            naturalHairDetail={sheet.naturalHairDetail}
            clientNotes={sheet.clientNotes}
            photos={clientPhotos}
            activePhotoIndex={activePhotoIndex}
            onSelectPhotoIndex={setActivePhotoIndex}
            onUploadPhotos={handleUploadPhotos}
            onRemovePhoto={handleRemovePhoto}
            onUseDemoPhoto={() => {
              setClientPhotos([
                {
                  id: 'demo-1',
                  label: '1 · Natural Daylight',
                  shortLabel: 'Daylight',
                  url: '/models/true-summer-1.webp',
                },
              ]);
              setActivePhotoIndex(0);
              setCoverPhotoIndex(0);
              showToast('Loaded demo daylight portrait (untyped)');
            }}
            onGoToSchedule={() => setTab('schedule')}
            onRequestBetterPhotos={
              sheet.bookingId
                ? () => {
                    setPhotoRequestBookingId(sheet.bookingId!);
                    setTab('schedule');
                  }
                : undefined
            }
            seasonSlug={sheet.seasonSlug}
            onAssignSeason={handleSelectSeason}
            onClearSeason={handleClearSeason}
            onGoToBuildProfile={() => setTab('build')}
            powerFive={sheet.powerFive}
            onTogglePowerColor={togglePowerColor}
          />
        </div>

        {/* ==================================================================
            TAB 1: STREAMLINED CLICK-FIRST BUILDER (ONLY 2 TEXT INPUTS!)
            ================================================================== */}
        {tab === 'build' && (
          <div className="space-y-5">
            {/* CARD 1: Client Name + 12-Season Visual Picker + Lean + Contrast */}
            <section className="rounded-2xl bg-white border border-foreground/10 p-6 space-y-6">
              <div className="grid sm:grid-cols-12 gap-4 items-end">
                <div className="sm:col-span-8">
                  <label
                    htmlFor="client-name-input"
                    className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C83E4D] mb-1.5"
                  >
                    1 · Client Name
                  </label>
                  <input
                    id="client-name-input"
                    type="text"
                    value={sheet.clientName}
                    onChange={(e) => setSheet({ ...sheet, clientName: e.target.value })}
                    placeholder="Enter client name (e.g. Sarah Mitchell)"
                    className="w-full px-4 py-3 rounded-xl bg-[#FFFBF5] border-2 border-foreground/12 text-base font-medium text-foreground placeholder:text-foreground/45 focus:border-[#8B1538] outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label
                    htmlFor="session-date-input"
                    className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/60 mb-1.5"
                  >
                    Session Date
                  </label>
                  <input
                    id="session-date-input"
                    type="text"
                    value={sheet.sessionDate}
                    onChange={(e) => setSheet({ ...sheet, sessionDate: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-[#FFFBF5] border border-foreground/15 text-sm text-foreground focus:border-[#8B1538] outline-none"
                  />
                </div>
              </div>

              {/* Cover Profile Headshot Picker (top-right of Color Profile header) */}
              <div className="pt-4 border-t border-foreground/10">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/70">
                      Color Profile Cover Photo
                    </div>
                    <p className="text-xs text-foreground/60 mt-0.5">
                      Choose which headshot appears in the top-right corner of the client&apos;s
                      Color Profile.
                    </p>
                  </div>
                  {clientPhotos.length < 3 && (
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-foreground/15 bg-[#FFFBF5] text-[11px] font-semibold text-foreground/80 hover:border-[#8B1538] hover:text-[#8B1538] cursor-pointer transition-colors">
                      <Upload aria-hidden="true" className="w-3 h-3" />
                      {clientPhotos.length === 0 ? 'Upload Headshot' : 'Add Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleUploadPhotos}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {clientPhotos.length > 0 ? (
                  <div className="flex flex-wrap items-stretch gap-2.5">
                    {clientPhotos.map((p, idx) => {
                      const isCover = coverPhotoIndex === idx;
                      return (
                        <button
                          key={`cover-${p.id}`}
                          type="button"
                          aria-pressed={isCover}
                          onClick={() => setCoverPhotoIndex(idx)}
                          className={`group flex items-center gap-2.5 pl-2 pr-3.5 py-2 rounded-xl border text-left transition-all ${
                            isCover
                              ? 'border-[#8B1538] bg-[#FFF5F0] ring-2 ring-[#8B1538]/20'
                              : 'border-foreground/12 bg-[#FFFBF5] hover:border-foreground/35'
                          }`}
                        >
                          <div className="relative w-11 h-14 rounded-lg overflow-hidden shrink-0 border border-black/10">
                            <img
                              src={p.url}
                              alt={p.label}
                              className="w-full h-full object-cover object-top"
                            />
                            {isCover && (
                              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#8B1538] text-white inline-flex items-center justify-center shadow">
                                <Check aria-hidden="true" className="w-2.5 h-2.5" />
                              </span>
                            )}
                          </div>
                          <div>
                            <div
                              className={`text-xs font-semibold ${
                                isCover ? 'text-[#8B1538]' : 'text-foreground'
                              }`}
                            >
                              {p.shortLabel}
                            </div>
                            <div className="text-[10px] text-foreground/55">
                              {isCover ? 'Selected for Cover' : 'Use on Cover'}
                            </div>
                          </div>
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      aria-pressed={coverPhotoIndex === null}
                      onClick={() => setCoverPhotoIndex(null)}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition-all ${
                        coverPhotoIndex === null
                          ? 'border-[#2E1A1F] bg-[#2E1A1F] text-[#FFFBF5] font-semibold'
                          : 'border-foreground/12 bg-[#FFFBF5] text-foreground/65 hover:border-foreground/35 hover:text-foreground'
                      }`}
                    >
                      No Photo
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-foreground/15 bg-[#FFFBF5]/70 px-4 py-3 text-xs text-foreground/60">
                    Open a client from <strong>Schedule</strong> or upload photos to pick their
                    cover headshot.
                  </div>
                )}
              </div>

              {/* 12 Visual Season Buttons */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C83E4D]">
                    2 · Assign Color Type
                  </div>
                  {season ? (
                    <button
                      type="button"
                      onClick={handleClearSeason}
                      className="text-[11px] text-foreground/55 hover:text-[#C83E4D] transition-colors"
                    >
                      Clear Type (Back to Untyped)
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#B45309]">
                      Not yet typed — run Color Demos first or choose below
                    </span>
                  )}
                </div>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {SEASON_FAMILIES.map((fam) => (
                    <div
                      key={fam.family}
                      className="rounded-xl border border-foreground/10 bg-[#FFFBF5]/70 p-2.5 space-y-1.5"
                    >
                      <div
                        className="text-[10px] font-semibold tracking-[0.2em] uppercase px-1"
                        style={{ color: fam.accent }}
                      >
                        {fam.family}
                      </div>
                      {getColorTypesByFamily(fam.family).map((t) => {
                        const active = t.slug === sheet.seasonSlug;
                        return (
                          <button
                            key={t.slug}
                            type="button"
                            onClick={() => handleSelectSeason(t.slug)}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left text-xs transition-all ${
                              active
                                ? 'bg-[#2E1A1F] text-[#FFFBF5] font-semibold shadow-sm'
                                : 'bg-white text-foreground/80 hover:bg-foreground/5'
                            }`}
                          >
                            <span>{t.name}</span>
                            <span className="flex -space-x-1" aria-hidden="true">
                              {t.previewHexes.slice(0, 3).map((hex) => (
                                <span
                                  key={hex}
                                  className="w-3 h-3 rounded-full ring-1 ring-white/80"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* Wheel Lean + Contrast Level Chips (shown once client is typed) */}
              {season && sisterSeason && (
                <div className="grid md:grid-cols-2 gap-5 pt-2 border-t border-foreground/10">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/70 mb-2">
                      Wheel Placement
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { id: 'pure', label: `Pure ${season.name}` },
                        { id: 'sister', label: `Leaning ${sisterSeason.name}` },
                        { id: 'balanced', label: `Balanced Blend` },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectLean(opt.id as LeanMode)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all ${
                            leanMode === opt.id
                              ? 'border-[#8B1538] bg-[#8B1538] text-white shadow-xs'
                              : 'border-foreground/15 bg-[#FFFBF5] text-foreground/80 hover:border-foreground/35'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/70 mb-2">
                      Personal Contrast Level
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {CONTRAST_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleSelectContrast(opt)}
                          className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                            sheet.contrastLevel === opt
                              ? 'border-[#2E1A1F] bg-[#2E1A1F] text-[#FFFBF5] shadow-xs'
                              : 'border-foreground/15 bg-[#FFFBF5] text-foreground/80 hover:border-foreground/35'
                          }`}
                        >
                          {opt.replace(' Contrast', '')}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* CARD 2: Tap-to-Sample Personal Color DNA (works across all 3 photos, even before typing!) */}
            <section className="rounded-2xl bg-white border border-foreground/10 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C83E4D]">
                    3 · Personal Color DNA
                  </div>
                  <p className="text-xs text-foreground/70 mt-0.5">
                    Click any of the client&apos;s 3 photos to sample skin, hair, eyes (use Close-Up
                    for iris!), and lip flush.
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#8B1538] text-[#8B1538] text-xs font-semibold tracking-wider uppercase cursor-pointer hover:bg-[#8B1538] hover:text-white transition-colors">
                  <Pipette aria-hidden="true" className="w-3.5 h-3.5" />
                  {clientPhotos.length > 0 ? 'Add / Upload Photos' : 'Upload 1–3 Photos'}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleUploadPhotos}
                    className="hidden"
                  />
                </label>
              </div>

              {clientPhotos.length > 1 && (
                <div className="flex flex-wrap items-center gap-2">
                  {clientPhotos.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setActivePhotoIndex(idx)}
                      className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl border text-xs transition-all ${
                        idx === activePhotoIndex
                          ? 'border-[#8B1538] bg-[#FFF5F0] text-[#8B1538] font-semibold'
                          : 'border-foreground/12 bg-[#FFFBF5] text-foreground/75 hover:border-foreground/30'
                      }`}
                    >
                      <img
                        src={p.url}
                        alt={p.label}
                        className="w-6 h-6 rounded-lg object-cover object-top"
                      />
                      <span>{p.label}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className={photoUrl ? 'grid lg:grid-cols-12 gap-5 items-start' : ''}>
                {photoUrl && (
                  <div className="lg:col-span-5">
                    <ColorDnaPhotoSampler
                      photoUrl={photoUrl}
                      activeFeature={sheet.colorDna[activeDnaIndex]?.feature ?? 'Color DNA'}
                      onSampleHex={handleSampleDnaHex}
                    />
                  </div>
                )}

                <div
                  className={
                    photoUrl
                      ? 'lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3'
                      : 'grid grid-cols-2 sm:grid-cols-5 gap-3'
                  }
                >
                  {sheet.colorDna.map((dna, idx) => {
                    const isSampling = Boolean(photoUrl) && activeDnaIndex === idx;
                    return (
                      <div
                        key={dna.feature}
                        onClick={() => setActiveDnaIndex(idx)}
                        className={`rounded-xl border p-3 flex flex-col items-center text-center gap-2 transition-all ${
                          isSampling
                            ? 'border-[#8B1538] bg-[#FFF5F0] ring-2 ring-[#8B1538]/25'
                            : 'border-foreground/12 bg-[#FFFBF5]'
                        }`}
                      >
                        <input
                          type="color"
                          aria-label={`${dna.feature} color`}
                          value={dna.hex}
                          onChange={(e) =>
                            setSheet((prev) => ({
                              ...prev,
                              colorDna: prev.colorDna.map((item, i) =>
                                i === idx
                                  ? { ...item, hex: e.target.value.toUpperCase() }
                                  : item,
                              ),
                            }))
                          }
                          className="w-12 h-12 rounded-full border-2 border-white shadow-sm cursor-pointer bg-transparent"
                        />
                        <div>
                          <div className="text-xs font-semibold text-foreground">{dna.feature}</div>
                          <div className="text-[10px] font-mono text-foreground/55 uppercase">
                            {isSampling ? 'Click photo →' : dna.hex}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* CARD 3–5: Season-Specific Palette Picks & Guidance (unlocked only after typing!) */}
            {!season || !sisterSeason ? (
              <section className="rounded-2xl bg-white/80 border border-dashed border-foreground/20 p-8 text-center space-y-3">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B45309]">
                  Awaiting Color Type Assignment
                </div>
                <p className="text-sm text-foreground/75 max-w-md mx-auto">
                  Select a Color Type above — or analyze all 3 headshots privately in{' '}
                  <strong>Color Demos</strong> first — to unlock Power 5 picks, Anchor Neutrals,
                  Closet Guidance, and Color Profile export.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('drape')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2E1A1F] text-[#FFFBF5] text-xs font-semibold uppercase tracking-wider hover:bg-[#42252C] transition-colors"
                >
                  <Sparkles aria-hidden="true" className="w-3.5 h-3.5 text-[#FFB84D]" />
                  Open Color Demos
                </button>
              </section>
            ) : (
              <>
            {/* CARD 3: Click-to-Select Swatches (Power 5, Anchor Neutrals, Sister Borrows) */}
            <section className="rounded-2xl bg-white border border-foreground/10 p-6 space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C83E4D]">
                    4 · Pick Your Power 5 ({sheet.powerFive.length}/5)
                  </div>
                  <span className="text-xs text-foreground/60">Click any {season.name} swatch</span>
                </div>

                {/* Active Power 5 tray — ensures cross-season picks saved from Color Demos are always visible & removable */}
                {sheet.powerFive.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 mb-3 pb-3 border-b border-foreground/8">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-foreground/55 mr-1">
                      Selected:
                    </span>
                    {sheet.powerFive.map((p) => (
                      <button
                        key={`selected-p5-${p.hex}`}
                        type="button"
                        onClick={() => togglePowerColor(p)}
                        title={`Remove ${p.name} from Power 5`}
                        className="inline-flex items-center gap-1.5 pl-2 pr-2.5 py-1 rounded-full bg-[#8B1538]/10 border border-[#8B1538]/30 text-[11px] font-medium text-[#8B1538] hover:bg-[#8B1538] hover:text-white transition-colors"
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: p.hex }}
                        />
                        {p.name}
                        <X aria-hidden="true" className="w-3 h-3 opacity-75" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {allSeasonColors.map((s) => {
                    const selected = sheet.powerFive.some(
                      (p) => p.hex.toLowerCase() === s.hex.toLowerCase(),
                    );
                    return (
                      <button
                        key={`p5-${s.hex}`}
                        type="button"
                        onClick={() => togglePowerColor(s)}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs transition-all ${
                          selected
                            ? 'border-[#8B1538] bg-[#8B1538] text-white font-semibold shadow-xs'
                            : 'border-foreground/12 bg-[#FFFBF5] text-foreground/85 hover:border-foreground/35'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-white/60 shrink-0"
                          style={{ backgroundColor: s.hex }}
                        />
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-foreground/10">
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/70 mb-2.5">
                  5 · Pick 3 Everyday Anchor Neutrals ({sheet.anchorNeutrals.length}/3)
                </div>
                <div className="flex flex-wrap gap-2">
                  {allSeasonNeutrals.map((s) => {
                    const selected = sheet.anchorNeutrals.some(
                      (n) => n.hex.toLowerCase() === s.hex.toLowerCase(),
                    );
                    return (
                      <button
                        key={`anc-${s.hex}`}
                        type="button"
                        onClick={() => toggleAnchorNeutral(s)}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs transition-all ${
                          selected
                            ? 'border-[#2E1A1F] bg-[#2E1A1F] text-[#FFFBF5] font-semibold shadow-xs'
                            : 'border-foreground/12 bg-[#FFFBF5] text-foreground/85 hover:border-foreground/35'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-white/60 shrink-0"
                          style={{ backgroundColor: s.hex }}
                        />
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {leanMode !== 'pure' && (
                <div className="pt-4 border-t border-foreground/10">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#006D77] mb-2.5">
                    Safe Sister Borrows from {sisterSeason.name} ({sheet.borrowFromSister.length}/4)
                  </div>
                  {sheet.borrowFromSister.some(
                    (b) =>
                      !sisterSeason.palette.signatureColors.some(
                        (s) => s.hex.toLowerCase() === b.hex.toLowerCase(),
                      ),
                  ) && (
                    <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-foreground/55 mr-1">
                        Custom Borrows:
                      </span>
                      {sheet.borrowFromSister
                        .filter(
                          (b) =>
                            !sisterSeason.palette.signatureColors.some(
                              (s) => s.hex.toLowerCase() === b.hex.toLowerCase(),
                            ),
                        )
                        .map((b) => (
                          <button
                            key={`custom-sis-${b.hex}`}
                            type="button"
                            onClick={() => toggleSisterBorrow(b)}
                            className="inline-flex items-center gap-1.5 pl-2 pr-2.5 py-1 rounded-full bg-[#006D77]/10 border border-[#006D77]/30 text-[11px] font-medium text-[#006D77] hover:bg-[#006D77] hover:text-white transition-colors"
                          >
                            <span
                              className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: b.hex }}
                            />
                            {b.name} ({b.source})
                            <X aria-hidden="true" className="w-3 h-3 opacity-75" />
                          </button>
                        ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {sisterSeason.palette.signatureColors.map((s) => {
                      const selected = sheet.borrowFromSister.some(
                        (b) => b.hex.toLowerCase() === s.hex.toLowerCase(),
                      );
                      return (
                        <button
                          key={`sis-${s.hex}`}
                          type="button"
                          onClick={() => toggleSisterBorrow(s)}
                          className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs transition-all ${
                            selected
                              ? 'border-[#006D77] bg-[#006D77] text-white font-semibold shadow-xs'
                              : 'border-foreground/12 bg-[#FFFBF5] text-foreground/85 hover:border-foreground/35'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-white/60 shrink-0"
                            style={{ backgroundColor: s.hex }}
                          />
                          {s.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* CARD 4: Makeup Product Recommendations Track (Clean vs Standard vs Off) */}
            <section className="rounded-2xl bg-white border border-foreground/10 p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C83E4D] mb-1">
                    6 · Makeup Product Recommendations
                  </div>
                  <p className="text-xs text-foreground/65">
                    Select a curated {season.name} brand collection to include on{' '}
                    {sheet.clientName.trim() || 'the client’s'} Color Profile.
                  </p>
                </div>
                {makeupBrandTier !== 'none' && activeMakeupProducts.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowFineTune(true);
                      window.setTimeout(() => {
                        fineTuneMakeupRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'nearest',
                        });
                      }, 80);
                    }}
                    className="text-[11px] font-semibold uppercase tracking-wider text-[#8B1538] hover:underline underline-offset-4"
                  >
                    Customize Shades ↓
                  </button>
                )}
              </div>

              <div className="grid md:grid-cols-3 gap-3">
                {(['clean', 'standard', 'none'] as MakeupBrandTier[]).map((tierId) => {
                  const meta = MAKEUP_TRACKS[tierId];
                  const active = makeupBrandTier === tierId;
                  const activeStyle =
                    tierId === 'clean'
                      ? 'border-[#006D77] bg-[#006D77]/8 ring-1 ring-[#006D77]/25'
                      : tierId === 'standard'
                        ? 'border-[#8B1538] bg-[#8B1538]/8 ring-1 ring-[#8B1538]/25'
                        : 'border-[#2E1A1F] bg-[#2E1A1F]/6 ring-1 ring-[#2E1A1F]/20';
                  const iconColor =
                    tierId === 'clean'
                      ? 'text-[#006D77]'
                      : tierId === 'standard'
                        ? 'text-[#8B1538]'
                        : 'text-foreground/70';
                  return (
                    <button
                      key={tierId}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectMakeupTier(tierId)}
                      className={`text-left rounded-xl border p-4 transition-all ${
                        active
                          ? activeStyle
                          : 'border-foreground/12 bg-[#FFFBF5] hover:border-foreground/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${iconColor}`}>
                          {tierId === 'clean' && <Leaf aria-hidden="true" className="w-3.5 h-3.5" />}
                          {tierId === 'standard' && (
                            <Sparkles aria-hidden="true" className="w-3.5 h-3.5" />
                          )}
                          {tierId === 'none' && (
                            <Palette aria-hidden="true" className="w-3.5 h-3.5" />
                          )}
                          {meta.label}
                        </span>
                        {active && (
                          <span className="w-4 h-4 rounded-full bg-[#2E1A1F] text-[#FFFBF5] inline-flex items-center justify-center shrink-0">
                            <Check aria-hidden="true" className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-foreground/75 leading-relaxed">
                        {meta.brandsLine}
                      </p>
                    </button>
                  );
                })}
              </div>

              {makeupBrandTier !== 'none' && activeMakeupProducts.length > 0 && (
                <div className="pt-3 border-t border-foreground/8 grid sm:grid-cols-2 gap-2.5">
                  {activeMakeupProducts.map((rec, idx) => {
                    const isCompact = Boolean(rec.paletteSwatches?.length);
                    return (
                      <div
                        key={`${rec.category}-${idx}`}
                        className={`rounded-xl bg-[#FFFBF5] border border-foreground/10 px-3.5 py-2.5 flex items-center gap-3 ${
                          isCompact ? 'sm:col-span-2' : ''
                        }`}
                      >
                        {isCompact && rec.paletteSwatches ? (
                          <span
                            className="inline-flex items-center gap-1 p-1.5 rounded-lg bg-[#2E1A1F] shrink-0 border border-black/15"
                            aria-hidden="true"
                          >
                            {rec.paletteSwatches.map((panHex, panIdx) => (
                              <span
                                key={`${panHex}-${panIdx}`}
                                className="w-5 h-5 rounded-sm border border-white/25"
                                style={{ backgroundColor: panHex }}
                              />
                            ))}
                          </span>
                        ) : (
                          <span
                            className="w-8 h-8 rounded-full shrink-0 border border-black/10 shadow-inner"
                            style={{ backgroundColor: rec.hex }}
                          />
                        )}
                        <div className="min-w-0">
                          <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground/55">
                            {rec.category}
                          </div>
                          <div className="text-xs font-semibold text-foreground truncate">
                            {rec.brand}{' '}
                            <span className="font-normal text-foreground/75">· {rec.product}</span>
                          </div>
                          <div className="text-[11px] font-medium text-[#8B1538] truncate">
                            {isCompact ? 'Palette' : 'Shade'}: {rec.shade}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* CARD 5: Clickable Closet Topics + Optional Closing Note */}
            <section className="rounded-2xl bg-white border border-foreground/10 p-6 space-y-5">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#C83E4D] mb-1">
                  7 · Topics Discussed in Their Session (Click to Include)
                </div>
                <p className="text-xs text-foreground/65 mb-3">
                  Each selected topic automatically adds tailored {season.name} guidance to their
                  Color Profile.
                </p>
                <div className="flex flex-wrap gap-2">
                  {CLOSET_PRESET_OPTIONS.map((preset) => {
                    const active = activePresetIds.includes(preset.id);
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleToggleClosetPreset(preset.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium transition-all ${
                          active
                            ? 'border-[#8B1538] bg-[#8B1538]/10 text-[#8B1538]'
                            : 'border-foreground/15 bg-[#FFFBF5] text-foreground/75 hover:border-foreground/35'
                        }`}
                      >
                        {active && <Check aria-hidden="true" className="w-3.5 h-3.5" />}
                        {preset.chipLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-foreground/10">
                <label
                  htmlFor="chiara-note-input"
                  className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/70 mb-1.5"
                >
                  8 · Personal Closing Note From Chiara (Optional)
                </label>
                <textarea
                  id="chiara-note-input"
                  rows={3}
                  value={sheet.chiaraNote}
                  onChange={(e) => setSheet({ ...sheet, chiaraNote: e.target.value })}
                  placeholder="Optional 1–2 sentences from your live color demo..."
                  className={inputClass}
                />
              </div>
            </section>

            {/* COLLAPSIBLE OPTIONAL FINE-TUNE DRAWER (Hidden by Default!) */}
            <div className="rounded-2xl bg-white/80 border border-foreground/10 overflow-hidden">
              <button
                type="button"
                aria-expanded={showFineTune}
                onClick={() => setShowFineTune((v) => !v)}
                className="w-full px-6 py-4 flex items-center justify-between text-left text-xs font-semibold uppercase tracking-[0.18em] text-foreground/70 hover:text-foreground transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <SlidersHorizontal aria-hidden="true" className="w-4 h-4" />
                  Fine-Tune Auto-Generated Text (Optional)
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`w-4 h-4 transition-transform ${showFineTune ? 'rotate-180' : ''}`}
                />
              </button>

              {showFineTune && (
                <div className="px-6 pb-6 pt-2 border-t border-foreground/10 space-y-5">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-foreground/65 mb-1">
                        Wheel Placement Note
                      </label>
                      <textarea
                        rows={2}
                        value={sheet.wheelNote}
                        onChange={(e) => setSheet({ ...sheet, wheelNote: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-foreground/65 mb-1">
                        Contrast Guidance
                      </label>
                      <textarea
                        rows={2}
                        value={sheet.contrastNote}
                        onChange={(e) => setSheet({ ...sheet, contrastNote: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-foreground/65 mb-1">
                        Hair Undertone
                      </label>
                      <textarea
                        rows={2}
                        value={sheet.hairUndertone}
                        onChange={(e) => setSheet({ ...sheet, hairUndertone: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-foreground/65 mb-1">
                        Metals &amp; Finishes
                      </label>
                      <textarea
                        rows={2}
                        value={sheet.metals}
                        onChange={(e) => setSheet({ ...sheet, metals: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-foreground/65 mb-1">
                        Phone Card Cheat-Sheet (Metals / Lips / Skip)
                      </label>
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          value={sheet.pocketMetals}
                          onChange={(e) => setSheet({ ...sheet, pocketMetals: e.target.value })}
                          placeholder="Metals"
                          className={inputClass}
                        />
                        <input
                          type="text"
                          value={sheet.pocketLips}
                          onChange={(e) => setSheet({ ...sheet, pocketLips: e.target.value })}
                          placeholder="Best Lips"
                          className={inputClass}
                        />
                        <input
                          type="text"
                          value={sheet.pocketSkip}
                          onChange={(e) => setSheet({ ...sheet, pocketSkip: e.target.value })}
                          placeholder="Skip"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>
                  {makeupBrandTier !== 'none' && activeMakeupProducts.length > 0 && (
                    <div
                      ref={fineTuneMakeupRef}
                      className="pt-4 border-t border-foreground/10 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-foreground/75">
                            Curated Makeup Product Picks ({MAKEUP_TRACKS[makeupBrandTier].label})
                          </div>
                          <p className="text-[11px] text-foreground/55">
                            Swap any brand, product, or shade name for this specific client.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleResetMakeupProducts}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-foreground/15 text-[11px] font-medium text-foreground/75 hover:border-[#8B1538] hover:text-[#8B1538] transition-colors"
                        >
                          <RotateCcw aria-hidden="true" className="w-3 h-3" />
                          Reset to {season.name} Defaults
                        </button>
                      </div>

                      <div className="grid md:grid-cols-2 gap-3">
                        {activeMakeupProducts.map((rec, idx) => {
                          const isCompact = Boolean(rec.paletteSwatches?.length);
                          return (
                            <div
                              key={`edit-rec-${rec.category}-${idx}`}
                              className={`rounded-xl bg-[#FFFBF5] border border-foreground/12 p-3.5 space-y-2.5 ${
                                isCompact ? 'md:col-span-2' : ''
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8B1538]">
                                  {rec.category}
                                </span>
                                {isCompact && rec.paletteSwatches ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    {rec.paletteSwatches.map((panHex, panIdx) => (
                                      <input
                                        key={`pan-${idx}-${panIdx}`}
                                        type="color"
                                        aria-label={`${rec.category} pan ${panIdx + 1} swatch`}
                                        value={panHex}
                                        onChange={(e) => {
                                          const nextPans = [...rec.paletteSwatches!] as [
                                            string,
                                            string,
                                            string,
                                          ];
                                          nextPans[panIdx] = e.target.value.toUpperCase();
                                          handleUpdateMakeupProduct(idx, {
                                            paletteSwatches: nextPans,
                                            hex: nextPans[1],
                                          });
                                        }}
                                        className="w-6 h-6 rounded-md border border-black/15 cursor-pointer bg-transparent"
                                      />
                                    ))}
                                  </div>
                                ) : (
                                  <input
                                    type="color"
                                    aria-label={`${rec.category} shade swatch`}
                                    value={rec.hex}
                                    onChange={(e) =>
                                      handleUpdateMakeupProduct(idx, {
                                        hex: e.target.value.toUpperCase(),
                                      })
                                    }
                                    className="w-6 h-6 rounded-full border border-black/15 cursor-pointer bg-transparent"
                                  />
                                )}
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  value={rec.brand}
                                  onChange={(e) =>
                                    handleUpdateMakeupProduct(idx, { brand: e.target.value })
                                  }
                                  placeholder="Brand (e.g. ILIA Beauty)"
                                  className={inputClass}
                                />
                                <input
                                  type="text"
                                  value={rec.shade}
                                  onChange={(e) =>
                                    handleUpdateMakeupProduct(idx, { shade: e.target.value })
                                  }
                                  placeholder={isCompact ? 'Palette / colorway' : 'Shade name'}
                                  className={inputClass}
                                />
                              </div>
                              <input
                                type="text"
                                value={rec.product}
                                onChange={(e) =>
                                  handleUpdateMakeupProduct(idx, { product: e.target.value })
                                }
                                placeholder="Product name"
                                className={inputClass}
                              />
                              <input
                                type="text"
                                value={rec.note}
                                onChange={(e) =>
                                  handleUpdateMakeupProduct(idx, { note: e.target.value })
                                }
                                placeholder="Short wearing note"
                                className={inputClass}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
              </>
            )}
          </div>
        )}

        {/* TAB 2: LIVE COLOR PROFILE PREVIEW */}
        {tab === 'dossier' &&
          (season ? (
            <PersonalizedDossier data={sheet} coverPhotoUrl={coverPhotoUrl} />
          ) : (
            <div className="rounded-3xl bg-white border border-foreground/12 p-12 text-center max-w-xl mx-auto space-y-4">
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B45309]">
                Not Yet Typed
              </div>
              <h2 className="text-3xl text-foreground" style={{ fontWeight: 500 }}>
                Assign a Color Type First
              </h2>
              <p className="text-sm text-foreground/75">
                Once you finish your private color demos and assign a season, the client&apos;s
                printable Personal Color Profile will generate here automatically.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setTab('drape')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2E1A1F] text-[#FFFBF5] text-xs font-semibold uppercase tracking-wider hover:bg-[#42252C]"
                >
                  <Sparkles aria-hidden="true" className="w-3.5 h-3.5 text-[#FFB84D]" />
                  Go to Color Demos
                </button>
                <button
                  type="button"
                  onClick={() => setTab('build')}
                  className="px-5 py-2.5 rounded-xl border border-foreground/20 text-xs font-semibold uppercase tracking-wider text-foreground hover:border-[#8B1538]"
                >
                  Choose in Build Profile
                </button>
              </div>
            </div>
          ))}

        {/* TAB 3: LIVE PHONE CARD PREVIEW */}
        {tab === 'phone' &&
          (season ? (
            <div className="flex flex-col items-center gap-6 py-4">
              <PhoneSwatchCardPreview data={sheet} />
              <button
                type="button"
                disabled={exportingPng}
                onClick={handleDownloadPhoneCard}
                className="inline-flex items-center gap-2 px-7 py-4 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 text-white text-sm font-semibold tracking-wider uppercase shadow-xl transition-all disabled:opacity-50"
              >
                <Download aria-hidden="true" className="w-4 h-4" />
                {exportingPng
                  ? 'Rendering 1080×1920 PNG...'
                  : 'Download 1080×1920 Pocket Swatch Card PNG'}
              </button>
            </div>
          ) : (
            <div className="rounded-3xl bg-white border border-foreground/12 p-12 text-center max-w-xl mx-auto space-y-4">
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B45309]">
                Not Yet Typed
              </div>
              <h2 className="text-3xl text-foreground" style={{ fontWeight: 500 }}>
                Assign a Color Type First
              </h2>
              <p className="text-sm text-foreground/75">
                Assign a season in Color Demos or Build Profile to preview and export this
                client&apos;s 9:16 Phone Swatch Card.
              </p>
              <button
                type="button"
                onClick={() => setTab('drape')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2E1A1F] text-[#FFFBF5] text-xs font-semibold uppercase tracking-wider hover:bg-[#42252C]"
              >
                <Sparkles aria-hidden="true" className="w-3.5 h-3.5 text-[#FFB84D]" />
                Go to Color Demos
              </button>
            </div>
          ))}
      </div>

      {/* PRINT-ONLY COLOR PROFILE */}
      {season && (
        <div className="hidden print:block max-w-5xl mx-auto">
          <PersonalizedDossier data={sheet} coverPhotoUrl={coverPhotoUrl} />
        </div>
      )}
    </div>
  );
}
