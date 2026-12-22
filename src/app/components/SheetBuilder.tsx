import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  FileText,
  Leaf,
  Link2,
  Lock,
  LogOut,
  Palette,
  Pipette,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Video,
  Wallet,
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
  SKIN_UNDERTONE_OPTIONS,
  SURFACE_CAST_OPTIONS,
  buildUndertoneCastStatement,
  buildWheelCopy,
  createDefaultSheetForSeason,
  createManualClientId,
  createUntypedSheet,
  getDefaultSkinUndertoneForSeason,
  hasUnpublishedProfileChanges,
  resolveUndertoneCast,
  type ClientPhotoSlot,
  type LeanMode,
  type ManualClientRecord,
  type PersonalizedSheetData,
  type SkinUndertoneId,
  type SurfaceCastId,
} from '@/data/sheetDefaults';
import {
  MAKEUP_TRACKS,
  ensureFoundationInMakeupProducts,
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
import {
  StudioSchedule,
  type CreateManualClientFormInput,
} from '@/app/components/StudioSchedule';
import { StudioPayments } from '@/app/components/StudioPayments';
import {
  isHeicFile,
  isSupportedImageUpload,
  normalizePhotoFiles,
} from '@/app/utils/normalizePhotoFile';
import {
  buildClientProfileShareUrl,
  deleteAdminManualClient,
  fetchAdminManualClients,
  fetchAdminManualPhotoBlobUrl,
  publishClientProfile,
  revokePublishedClientProfile,
  saveAdminManualClient,
  verifyStudioPasscode,
} from '@/app/utils/bookingApi';
import { downloadPhoneSwatchCardPng } from '@/app/utils/exportPhoneCard';
import { WakerobinLogo } from '@/app/components/WakerobinLogo';
import {
  formatDisplayDate,
  type BookingRecord,
  type NaturalHairStatus,
} from '@/data/booking';

const DRAFTS_STORAGE_KEY = 'wakerobin:studio-drafts:v1';
const LEGACY_AUTH_SESSION_KEY = 'wakerobin:studio-unlocked';
const PASSCODE_SESSION_KEY = 'wakerobin:studio-passcode:v1';
const PASSCODE_LOCAL_KEY = 'wakerobin:studio-passcode-remember:v1';

function isLikelyPersonalMobileOrPwa(): boolean {
  if (typeof window === 'undefined') return false;
  const standaloneMatch = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const iosStandalone =
    typeof navigator !== 'undefined' &&
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  return standaloneMatch || iosStandalone || window.innerWidth < 768;
}

type EditorTab = 'schedule' | 'payments' | 'wheel' | 'drape' | 'build' | 'dossier' | 'phone';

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
  const [sessionPasscode, setSessionPasscode] = useState<string>(() => {
    try {
      sessionStorage.removeItem(LEGACY_AUTH_SESSION_KEY);
      const fromSession = sessionStorage.getItem(PASSCODE_SESSION_KEY)?.trim();
      if (fromSession) return fromSession;
      const remembered = localStorage.getItem(PASSCODE_LOCAL_KEY)?.trim();
      if (remembered) {
        sessionStorage.setItem(PASSCODE_SESSION_KEY, remembered);
        return remembered;
      }
      return '';
    } catch {
      return '';
    }
  });
  const unlocked = sessionPasscode.length > 0;
  const [passInput, setPassInput] = useState('');
  const [rememberDevice, setRememberDevice] = useState<boolean>(() => {
    try {
      if (localStorage.getItem(PASSCODE_LOCAL_KEY)?.trim()) return true;
    } catch {
      // Ignore storage restrictions
    }
    return isLikelyPersonalMobileOrPwa();
  });
  const [passError, setPassError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  const [drafts, setDrafts] = useState<PersonalizedSheetData[]>(() => loadSavedDrafts());
  const [manualClients, setManualClients] = useState<ManualClientRecord[]>([]);
  const [loadingManualClients, setLoadingManualClients] = useState(false);
  const [savingClient, setSavingClient] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [confirmDeleteActive, setConfirmDeleteActive] = useState(false);
  const [publishingLink, setPublishingLink] = useState(false);
  const [revokingLink, setRevokingLink] = useState(false);
  const [confirmRevokeLink, setConfirmRevokeLink] = useState(false);
  const [showShareBanner, setShowShareBanner] = useState(false);
  const [manualPhotoUrls, setManualPhotoUrls] = useState<Record<string, string>>({});
  const [sheet, setSheet] = useState<PersonalizedSheetData>(() => createUntypedSheet(''));

  // Natural Studio entry point: Clients & Schedule → Color Demos (untyped analysis) → Build Profile
  const [tab, setTab] = useState<EditorTab>('schedule');
  const [photoRequestBookingId, setPhotoRequestBookingId] = useState<string | null>(null);
  const [showFineTune, setShowFineTune] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [exportingPng, setExportingPng] = useState(false);

  // Multi-photo client workspace (up to 3 daylight headshots — persisted to R2 for manual clients)
  const [clientPhotos, setClientPhotos] = useState<ClientPhotoSlot[]>([]);
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);
  /** Which uploaded photo appears in the top-right of the Color Profile header (null = hide photo) */
  const [coverPhotoIndex, setCoverPhotoIndex] = useState<number | null>(0);
  const [activeDnaIndex, setActiveDnaIndex] = useState<number>(0);
  const ownedBlobUrlsRef = useRef<Set<string>>(new Set());
  const cachedR2UrlsRef = useRef<Map<string, string>>(new Map());
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const activePasscode = sessionPasscode;
  const activePhoto = clientPhotos[activePhotoIndex] ?? clientPhotos[0] ?? null;
  const photoUrl = activePhoto?.url ?? null;
  const coverPhotoUrl =
    coverPhotoIndex !== null ? clientPhotos[coverPhotoIndex]?.url ?? null : null;
  const isSamplePreview = sheet.id.startsWith('sample-');
  const isManualWorkspace = !sheet.bookingId && !isSamplePreview;
  const isSavedManualClient = manualClients.some((c) => c.id === sheet.id);
  const isSavedDraft = drafts.some((d) => d.id === sheet.id);
  const publishedProfileUrl = sheet.publishedToken
    ? buildClientProfileShareUrl(sheet.publishedToken)
    : null;
  const hasUnpublishedChanges = hasUnpublishedProfileChanges(sheet, hasUnsavedChanges);

  const season = sheet.seasonSlug ? getColorTypeBySlug(sheet.seasonSlug) ?? null : null;
  const sisterSeason = season ? getColorTypeBySlug(season.sisterSeason.slug) ?? null : null;
  const leanMode: LeanMode = sheet.leanMode ?? 'sister';
  const activePresetIds = sheet.selectedClosetPresets ?? [];
  const makeupBrandTier: MakeupBrandTier =
    sheet.makeupBrandTier ?? (sheet.makeupProducts?.length ? 'clean' : 'none');
  const activeMakeupProducts = ensureFoundationInMakeupProducts(
    sheet.seasonSlug,
    makeupBrandTier,
    sheet.makeupProducts,
  );
  const fineTuneMakeupRef = useRef<HTMLDivElement | null>(null);

  // Keep /studio out of search indexes & re-verify remembered passcode silently if stored on device
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  useEffect(() => {
    let remembered = '';
    try {
      remembered = localStorage.getItem(PASSCODE_LOCAL_KEY)?.trim() ?? '';
    } catch {
      return;
    }
    if (!remembered || remembered !== sessionPasscode) return;
    let cancelled = false;
    void verifyStudioPasscode(remembered).catch((err) => {
      if (cancelled) return;
      const msg = err instanceof Error ? err.message : '';
      // Only sign out if the server explicitly rejected the remembered passcode (not offline network hiccup)
      if (/incorrect|invalid|unauthorized|passcode/i.test(msg)) {
        try {
          sessionStorage.removeItem(PASSCODE_SESSION_KEY);
          localStorage.removeItem(PASSCODE_LOCAL_KEY);
        } catch {
          // Ignore
        }
        setSessionPasscode('');
        setPassError('Studio passcode changed — please sign in again.');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [sessionPasscode]);

  const showToast = useCallback((msg: string) => {
    setSaveToast(msg);
    window.setTimeout(() => setSaveToast((cur) => (cur === msg ? null : cur)), 2600);
  }, []);

  const updateSheet = (
    next: PersonalizedSheetData | ((prev: PersonalizedSheetData) => PersonalizedSheetData),
  ) => {
    setSheet(next);
    setHasUnsavedChanges(true);
    setConfirmDeleteActive(false);
  };

  const updateCoverPhotoIndex = (nextIdx: number | null) => {
    setCoverPhotoIndex(nextIdx);
    setSheet((prev) => ({ ...prev, coverPhotoIndex: nextIdx }));
    setHasUnsavedChanges(true);
  };

  const persistDrafts = (nextDrafts: PersonalizedSheetData[]) => {
    setDrafts(nextDrafts);
    try {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(nextDrafts));
    } catch {
      // Ignore storage quota errors
    }
  };

  const hydrateManualClientThumbnails = useCallback(
    async (clients: ManualClientRecord[]) => {
      const toFetch: Array<{ key: string; meta: ManualClientRecord['photos'][number] }> = [];
      const inlineUpdates: Record<string, string> = {};

      for (const client of clients) {
        for (const p of client.photos) {
          if (p.staticUrl) {
            if (p.key) inlineUpdates[p.key] = p.staticUrl;
          } else if (p.previewUrl) {
            if (p.key) inlineUpdates[p.key] = p.previewUrl;
          } else if (p.key && !cachedR2UrlsRef.current.has(p.key)) {
            toFetch.push({ key: p.key, meta: p });
          }
        }
      }

      if (Object.keys(inlineUpdates).length > 0) {
        setManualPhotoUrls((prev) => ({ ...prev, ...inlineUpdates }));
      }

      if (toFetch.length === 0) return;

      const resolvedEntries = await Promise.all(
        toFetch.map(async ({ key, meta }) => {
          const url = await fetchAdminManualPhotoBlobUrl(meta, activePasscode).catch(() => null);
          return url ? ([key, url] as const) : null;
        }),
      );

      const updates: Record<string, string> = {};
      for (const entry of resolvedEntries) {
        if (!entry) continue;
        const [key, url] = entry;
        cachedR2UrlsRef.current.set(key, url);
        if (url.startsWith('blob:')) ownedBlobUrlsRef.current.add(url);
        updates[key] = url;
      }

      if (Object.keys(updates).length > 0) {
        setManualPhotoUrls((prev) => ({ ...prev, ...updates }));
      }
    },
    [activePasscode],
  );

  const refreshManualClients = useCallback(async () => {
    setLoadingManualClients(true);
    try {
      const res = await fetchAdminManualClients(activePasscode);
      setManualClients(res.clients);
      void hydrateManualClientThumbnails(res.clients);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load saved manual clients');
    } finally {
      setLoadingManualClients(false);
    }
  }, [activePasscode, hydrateManualClientThumbnails, showToast]);

  useEffect(() => {
    if (!unlocked) return;
    void refreshManualClients();
  }, [unlocked, refreshManualClients]);

  const persistManualClient = async (opts?: {
    silentToast?: boolean;
    syncActive?: boolean;
    syncPublishedTimestamp?: boolean;
    targetSheet?: PersonalizedSheetData;
    targetPhotos?: ClientPhotoSlot[];
    targetCoverIdx?: number | null;
  }): Promise<ManualClientRecord | null> => {
    const rawSheet = opts?.targetSheet ?? sheet;
    const targetPhotos = opts?.targetPhotos ?? clientPhotos;
    const targetCoverIdx = opts?.targetCoverIdx !== undefined ? opts.targetCoverIdx : coverPhotoIndex;

    const clientId =
      rawSheet.id && !rawSheet.id.startsWith('sample-') && /^[a-zA-Z0-9_-]{4,80}$/.test(rawSheet.id)
        ? rawSheet.id
        : createManualClientId();

    const sheetToSave: PersonalizedSheetData = {
      ...rawSheet,
      id: clientId,
      bookingId: undefined,
      coverPhotoIndex: targetCoverIdx,
      updatedAt: new Date().toISOString(),
    };

    setSavingClient(true);
    try {
      const { client: saved } = await saveAdminManualClient(
        {
          id: clientId,
          sheet: sheetToSave,
          coverPhotoIndex: targetCoverIdx,
          photos: targetPhotos,
          syncPublishedTimestamp: opts?.syncPublishedTimestamp,
        },
        activePasscode,
      );

      // Reconcile active photo slots with persisted R2 keys without re-fetching images
      const urlCacheUpdates: Record<string, string> = {};
      const reconciledPhotos: ClientPhotoSlot[] = saved.photos.map((meta, idx) => {
        const existingSlot = targetPhotos[idx];
        const existingUrl =
          existingSlot?.url ||
          meta.staticUrl ||
          meta.previewUrl ||
          (meta.key ? cachedR2UrlsRef.current.get(meta.key) : undefined) ||
          '';
        if (meta.key && existingUrl) {
          cachedR2UrlsRef.current.set(meta.key, existingUrl);
          urlCacheUpdates[meta.key] = existingUrl;
        }
        return {
          id: meta.id,
          label: meta.label,
          shortLabel: meta.shortLabel,
          url: existingUrl,
          r2Key: meta.key || undefined,
          filename: meta.filename,
          contentType: meta.contentType,
          staticUrl: meta.staticUrl,
        };
      });

      if (Object.keys(urlCacheUpdates).length > 0) {
        setManualPhotoUrls((prev) => ({ ...prev, ...urlCacheUpdates }));
      }

      setManualClients((prev) => [saved, ...prev.filter((c) => c.id !== saved.id)]);
      if (!opts?.targetSheet || opts.syncActive) {
        setSheet(saved.sheet);
        setClientPhotos(reconciledPhotos);
        setCoverPhotoIndex(saved.coverPhotoIndex);
        setHasUnsavedChanges(false);
      }

      if (!opts?.silentToast) {
        const nameLabel = saved.sheet.clientName.trim() || 'Untitled Client';
        const photoLabel =
          saved.photos.length > 0
            ? ` (${saved.photos.length} ${saved.photos.length === 1 ? 'photo' : 'photos'})`
            : '';
        showToast(`Saved "${nameLabel}"${photoLabel}`);
      }
      return saved;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save manual client');
      return null;
    } finally {
      setSavingClient(false);
    }
  };

  /** Protect Chiara's active work automatically before switching to another client. */
  const maybeAutoSaveActiveClient = async (): Promise<string | null> => {
    if (!hasUnsavedChanges) return null;

    if (sheet.bookingId) {
      const updated: PersonalizedSheetData = {
        ...sheet,
        coverPhotoIndex,
        updatedAt: new Date().toISOString(),
      };
      const exists = drafts.some((d) => d.id === updated.id);
      persistDrafts(
        exists ? drafts.map((d) => (d.id === updated.id ? updated : d)) : [updated, ...drafts],
      );
      setHasUnsavedChanges(false);
      return updated.clientName.trim() || 'Booking Draft';
    }

    if (isSamplePreview) return null;

    const hasMeaningfulContent =
      isSavedManualClient ||
      Boolean(sheet.clientName.trim()) ||
      clientPhotos.length > 0 ||
      Boolean(sheet.seasonSlug) ||
      Boolean(sheet.chiaraNote.trim());
    if (!hasMeaningfulContent) return null;

    const saved = await persistManualClient({ silentToast: true });
    return saved ? saved.sheet.clientName.trim() || 'Untitled Client' : null;
  };

  const handleSaveActiveClient = async () => {
    if (sheet.bookingId) {
      const updated: PersonalizedSheetData = {
        ...sheet,
        coverPhotoIndex,
        updatedAt: new Date().toISOString(),
      };
      setSheet(updated);
      const exists = drafts.some((d) => d.id === updated.id);
      const next = exists
        ? drafts.map((d) => (d.id === updated.id ? updated : d))
        : [updated, ...drafts];
      persistDrafts(next);
      setHasUnsavedChanges(false);
      showToast(`Saved booking draft for "${updated.clientName.trim() || 'Client'}"`);
      return;
    }

    await persistManualClient();
  };

  const handlePublishOrUpdateShareLink = async () => {
    if (!season) {
      showToast('Assign a Color Type first to publish a client link');
      return;
    }

    setPublishingLink(true);
    try {
      const coverSlot =
        coverPhotoIndex !== null ? clientPhotos[coverPhotoIndex] ?? null : null;
      const res = await publishClientProfile(
        {
          existingToken: sheet.publishedToken,
          sheet: {
            ...sheet,
            coverPhotoIndex,
            makeupProducts: activeMakeupProducts,
          },
          coverSlot,
        },
        activePasscode,
      );

      const nextSheet: PersonalizedSheetData = {
        ...sheet,
        coverPhotoIndex,
        makeupProducts: activeMakeupProducts,
        publishedToken: res.token,
        publishedAt: res.publishedAt,
        publishedUpdatedAt: res.updatedAt,
        updatedAt: res.updatedAt,
      };
      setSheet(nextSheet);
      setShowShareBanner(true);
      setConfirmRevokeLink(false);

      // Persist the live link token back onto the client's saved record automatically
      if (nextSheet.bookingId) {
        const exists = drafts.some((d) => d.id === nextSheet.id);
        persistDrafts(
          exists
            ? drafts.map((d) => (d.id === nextSheet.id ? nextSheet : d))
            : [nextSheet, ...drafts],
        );
        setHasUnsavedChanges(false);
      } else if (!nextSheet.id.startsWith('sample-')) {
        await persistManualClient({
          silentToast: true,
          syncActive: true,
          syncPublishedTimestamp: true,
          targetSheet: nextSheet,
          targetPhotos: clientPhotos,
          targetCoverIdx: coverPhotoIndex,
        });
      }

      void navigator.clipboard?.writeText(res.url).catch(() => undefined);
      showToast(
        res.updated
          ? 'Updated client link & copied URL to clipboard'
          : 'Published private client link & copied URL',
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not publish client link');
    } finally {
      setPublishingLink(false);
    }
  };

  const handleRevokeShareLink = async () => {
    if (!sheet.publishedToken) return;
    setRevokingLink(true);
    try {
      await revokePublishedClientProfile(sheet.publishedToken, activePasscode);
      const nextSheet: PersonalizedSheetData = {
        ...sheet,
        publishedToken: undefined,
        publishedAt: undefined,
        publishedUpdatedAt: undefined,
        updatedAt: new Date().toISOString(),
      };
      setSheet(nextSheet);
      setConfirmRevokeLink(false);
      setShowShareBanner(false);

      if (nextSheet.bookingId) {
        const exists = drafts.some((d) => d.id === nextSheet.id);
        if (exists) {
          persistDrafts(drafts.map((d) => (d.id === nextSheet.id ? nextSheet : d)));
        }
      } else if (isSavedManualClient) {
        await persistManualClient({
          silentToast: true,
          syncActive: true,
          targetSheet: nextSheet,
          targetPhotos: clientPhotos,
          targetCoverIdx: coverPhotoIndex,
        });
      }
      showToast('Unpublished client link — URL is no longer active');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not unpublish link');
    } finally {
      setRevokingLink(false);
    }
  };

  const handleCreateManualClientFromForm = async (input: CreateManualClientFormInput) => {
    await maybeAutoSaveActiveClient();

    const freshSheet = createUntypedSheet(input.clientName, {
      naturalHairStatus: input.naturalHairStatus,
      naturalHairDetail: input.naturalHairDetail,
      clientNotes: input.clientNotes,
    });

    const initialSlots: ClientPhotoSlot[] = input.files.slice(0, 3).map((file, idx) => {
      const url = URL.createObjectURL(file);
      ownedBlobUrlsRef.current.add(url);
      const meta = UPLOAD_PHOTO_LABELS[idx] ?? {
        label: `${idx + 1} · Photo ${idx + 1}`,
        shortLabel: `Photo ${idx + 1}`,
      };
      return {
        id: `upload-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        label: meta.label,
        shortLabel: meta.shortLabel,
        url,
        filename: file.name,
        contentType: file.type || 'image/jpeg',
        file,
      };
    });

    const saved = await persistManualClient({
      silentToast: true,
      targetSheet: freshSheet,
      targetPhotos: initialSlots,
      targetCoverIdx: 0,
    });

    if (!saved) {
      throw new Error('Could not save new manual client');
    }

    const hydratedSlots: ClientPhotoSlot[] = saved.photos.map((meta, idx) => {
      const url =
        initialSlots[idx]?.url ||
        meta.staticUrl ||
        meta.previewUrl ||
        (meta.key ? cachedR2UrlsRef.current.get(meta.key) : undefined) ||
        '';
      return {
        id: meta.id,
        label: meta.label,
        shortLabel: meta.shortLabel,
        url,
        r2Key: meta.key || undefined,
        filename: meta.filename,
        contentType: meta.contentType,
        staticUrl: meta.staticUrl,
      };
    });

    setSheet(saved.sheet);
    setClientPhotos(hydratedSlots);
    setActivePhotoIndex(0);
    setCoverPhotoIndex(saved.coverPhotoIndex);
    setHasUnsavedChanges(false);
    setConfirmDeleteActive(false);
    setConfirmRevokeLink(false);
    setShowShareBanner(false);
    setTab('drape');
    showToast(
      `Saved "${saved.sheet.clientName}" (${hydratedSlots.length} ${hydratedSlots.length === 1 ? 'photo' : 'photos'}) — ready to analyze`,
    );
  };

  const handleOpenManualClient = async (
    client: ManualClientRecord,
    targetTab: 'drape' | 'build' = 'drape',
  ) => {
    if (client.id === sheet.id && !sheet.bookingId) {
      setTab(targetTab);
      return;
    }

    const autoSavedName = await maybeAutoSaveActiveClient();

    const rawLoadedSlots = await Promise.all(
      client.photos.map(async (photo): Promise<ClientPhotoSlot | null> => {
        let url: string | null =
          photo.staticUrl ||
          photo.previewUrl ||
          (photo.key ? cachedR2UrlsRef.current.get(photo.key) ?? null : null);

        if (!url && photo.key) {
          url = await fetchAdminManualPhotoBlobUrl(photo, activePasscode);
          if (url) {
            cachedR2UrlsRef.current.set(photo.key, url);
            if (url.startsWith('blob:')) ownedBlobUrlsRef.current.add(url);
            setManualPhotoUrls((prev) => ({ ...prev, [photo.key]: url! }));
          }
        }
        if (!url) return null;
        return {
          id: photo.id,
          label: photo.label,
          shortLabel: photo.shortLabel,
          url,
          r2Key: photo.key || undefined,
          filename: photo.filename,
          contentType: photo.contentType,
          staticUrl: photo.staticUrl,
        };
      }),
    );
    const loadedSlots = rawLoadedSlots.filter((p): p is ClientPhotoSlot => p !== null);

    setSheet({
      ...client.sheet,
      id: client.id,
      bookingId: undefined,
      coverPhotoIndex: client.coverPhotoIndex,
    });
    setClientPhotos(loadedSlots);
    setActivePhotoIndex(0);
    setCoverPhotoIndex(client.coverPhotoIndex);
    setHasUnsavedChanges(false);
    setConfirmDeleteActive(false);
    setConfirmRevokeLink(false);
    setShowShareBanner(false);
    setTab(targetTab);

    const openName = client.sheet.clientName?.trim() || 'Untitled Client';
    showToast(
      autoSavedName
        ? `Saved "${autoSavedName}" · Opened "${openName}" (${loadedSlots.length} ${loadedSlots.length === 1 ? 'photo' : 'photos'})`
        : `Opened "${openName}" (${loadedSlots.length} ${loadedSlots.length === 1 ? 'photo' : 'photos'})`,
    );
  };

  const handleDeleteManualClient = async (clientId: string) => {
    const target = manualClients.find((c) => c.id === clientId);
    try {
      await deleteAdminManualClient(clientId, activePasscode);
      if (target) {
        for (const p of target.photos) {
          if (p.key) {
            const cachedUrl = cachedR2UrlsRef.current.get(p.key);
            if (cachedUrl && cachedUrl.startsWith('blob:')) {
              URL.revokeObjectURL(cachedUrl);
              ownedBlobUrlsRef.current.delete(cachedUrl);
            }
            cachedR2UrlsRef.current.delete(p.key);
          }
        }
      }
      setManualClients((prev) => prev.filter((c) => c.id !== clientId));
      setConfirmDeleteActive(false);

      if (sheet.id === clientId && !sheet.bookingId) {
        setSheet(createUntypedSheet(''));
        setClientPhotos([]);
        setActivePhotoIndex(0);
        setCoverPhotoIndex(0);
        setHasUnsavedChanges(false);
      }
      showToast(`Deleted "${target?.sheet.clientName?.trim() || 'manual client'}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete manual client');
    }
  };

  const handleStartFreshManualClient = async () => {
    const autoSavedName = await maybeAutoSaveActiveClient();
    setSheet(createUntypedSheet(''));
    setClientPhotos([]);
    setActivePhotoIndex(0);
    setCoverPhotoIndex(0);
    setHasUnsavedChanges(false);
    setConfirmDeleteActive(false);
    setConfirmRevokeLink(false);
    setShowShareBanner(false);
    setTab('drape');
    showToast(
      autoSavedName
        ? `Saved "${autoSavedName}" · Started fresh manual client`
        : 'Started fresh untyped manual client',
    );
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
    const nextUndertone = getDefaultSkinUndertoneForSeason(newSlug);
    const nextCast: SurfaceCastId = sheet.surfaceCast ?? 'even';

    updateSheet({
      ...fresh,
      id: sheet.id,
      bookingId: sheet.bookingId,
      coverPhotoIndex,
      sessionDate: sheet.sessionDate,
      naturalHairStatus: sheet.naturalHairStatus,
      naturalHairDetail: sheet.naturalHairDetail,
      clientNotes: sheet.clientNotes,
      chiaraNote: sheet.chiaraNote || fresh.chiaraNote,
      leanMode,
      skinUndertone: nextUndertone,
      surfaceCast: nextCast,
      undertoneCastNote: buildUndertoneCastStatement(nextUndertone, nextCast),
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
    updateSheet((prev) => ({
      ...prev,
      makeupBrandTier: tier,
      makeupProducts: getDefaultMakeupProducts(season.slug, tier),
    }));
    showToast(`Makeup picks: ${MAKEUP_TRACKS[tier].label}`);
  };

  const handleUpdateMakeupProduct = (idx: number, patch: Partial<MakeupProductRec>) => {
    updateSheet((prev) => {
      const prevTier: MakeupBrandTier =
        prev.makeupBrandTier ?? (prev.makeupProducts?.length ? 'clean' : 'none');
      const currentList = ensureFoundationInMakeupProducts(
        prev.seasonSlug,
        prevTier,
        prev.makeupProducts,
      );
      return {
        ...prev,
        makeupProducts: currentList.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
      };
    });
  };

  const handleResetMakeupProducts = () => {
    if (!season) return;
    updateSheet((prev) => ({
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
    updateSheet({
      ...reset,
      id: sheet.id,
      coverPhotoIndex,
      colorDna: sheet.colorDna,
      powerFive: [],
      chiaraNote: sheet.chiaraNote,
    });
    showToast('Cleared Color Type (back to untyped analysis)');
  };

  const handleSelectLean = (mode: LeanMode) => {
    if (!season || !sisterSeason) return;
    const copy = buildWheelCopy(season.slug, mode);
    updateSheet((prev) => ({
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
    updateSheet((prev) => ({
      ...prev,
      contrastLevel: level,
      contrastNote: CONTRAST_DESCRIPTIONS[level],
    }));
  };

  const handleSelectSkinUndertone = (undertone: SkinUndertoneId) => {
    updateSheet((prev) => {
      const cast: SurfaceCastId = prev.surfaceCast ?? 'even';
      return {
        ...prev,
        skinUndertone: undertone,
        surfaceCast: cast,
        undertoneCastNote: buildUndertoneCastStatement(undertone, cast),
      };
    });
  };

  const handleSelectSurfaceCast = (cast: SurfaceCastId) => {
    updateSheet((prev) => {
      const undertone: SkinUndertoneId =
        prev.skinUndertone ?? getDefaultSkinUndertoneForSeason(prev.seasonSlug);
      return {
        ...prev,
        skinUndertone: undertone,
        surfaceCast: cast,
        undertoneCastNote: buildUndertoneCastStatement(undertone, cast),
      };
    });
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

    updateSheet((prev) => ({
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

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFiles = Array.from(e.target.files ?? []).filter(isSupportedImageUpload);
    e.target.value = '';
    if (rawFiles.length === 0) return;

    if (rawFiles.some((f) => isHeicFile(f, f.name))) {
      showToast('Converting iPhone HEIC photo to JPEG…');
    }

    const files = await normalizePhotoFiles(rawFiles, {
      maxSide: 2048,
      quality: 0.92,
      onError: (err) => showToast(err.message),
    });
    if (files.length === 0) return;

    setClientPhotos((prev) => {
      const next = [...prev];
      const replaceAll = files.length >= 3 || prev.length >= 3;
      const baseList = replaceAll ? [] : next;

      if (replaceAll) {
        prev.forEach((p) => {
          if (!p.r2Key && ownedBlobUrlsRef.current.has(p.url)) {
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
          filename: file.name,
          contentType: file.type || 'image/jpeg',
          file,
        });
      });

      return baseList;
    });

    if (clientPhotos.length === 0 || files.length >= 3 || clientPhotos.length >= 3) {
      setActivePhotoIndex(0);
      setCoverPhotoIndex(0);
    }
    setHasUnsavedChanges(true);
  };

  const handleRemovePhoto = (idxToRemove: number) => {
    setClientPhotos((prev) => {
      const target = prev[idxToRemove];
      if (target && !target.r2Key && ownedBlobUrlsRef.current.has(target.url)) {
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
    setHasUnsavedChanges(true);
  };

  const handleSampleDnaHex = (hex: string) => {
    const sampledFeature = sheet.colorDna[activeDnaIndex]?.feature ?? 'DNA';

    updateSheet((prev) => ({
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
    updateSheet((prev) => {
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
    updateSheet((prev) => {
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
    updateSheet((prev) => {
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
          updateSheet(parsed);
          if (parsed.coverPhotoIndex !== undefined) {
            setCoverPhotoIndex(parsed.coverPhotoIndex);
          }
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

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const candidate = passInput.trim();
    if (!candidate) {
      setPassError('Please enter your studio passcode.');
      return;
    }
    setUnlocking(true);
    setPassError(null);
    try {
      await verifyStudioPasscode(candidate);
      try {
        sessionStorage.setItem(PASSCODE_SESSION_KEY, candidate);
        if (rememberDevice) {
          localStorage.setItem(PASSCODE_LOCAL_KEY, candidate);
        } else {
          localStorage.removeItem(PASSCODE_LOCAL_KEY);
        }
      } catch {
        // Ignore private browsing storage restrictions
      }
      setSessionPasscode(candidate);
      setPassInput('');
    } catch (err) {
      setPassError(
        err instanceof Error ? err.message : 'Incorrect passcode. Please try again.',
      );
    } finally {
      setUnlocking(false);
    }
  };

  // =========================================================================
  // PASSCODE LOCK SCREEN
  // =========================================================================
  if (!unlocked) {
    return (
      <div className="min-h-[100dvh] bg-[#FFFBF5] flex items-center justify-center px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
        <div className="w-full max-w-md rounded-3xl bg-white border border-foreground/12 shadow-xl p-6 sm:p-10 text-center">
          <div className="w-36 sm:w-40 mx-auto mb-5 sm:mb-6 text-[#2E1A1F]">
            <WakerobinLogo aria-hidden="true" className="w-full h-auto" />
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.2em] uppercase text-[#C83E4D] mb-2">
            <Lock aria-hidden="true" className="w-3.5 h-3.5" />
            Private Workspace
          </div>
          <h1 className="text-3xl text-foreground mb-2" style={{ fontWeight: 500 }}>
            Wakerobin Studio
          </h1>
          <p className="text-sm text-foreground/70 mb-6 sm:mb-7">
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
              autoComplete="current-password"
              autoFocus
              required
              disabled={unlocking}
              value={passInput}
              onChange={(e) => {
                setPassInput(e.target.value);
                setPassError(null);
              }}
              placeholder="Enter studio passcode"
              className="w-full px-5 py-3.5 rounded-xl bg-[#FFFBF5] border-2 border-foreground/15 text-base text-foreground placeholder:text-foreground/50 focus:border-[#8B1538] outline-none disabled:opacity-60"
            />
            <label className="flex items-start gap-2.5 text-left px-1 py-0.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberDevice}
                onChange={(e) => setRememberDevice(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-foreground/25 accent-[#8B1538] shrink-0"
              />
              <span className="text-xs text-foreground/75 leading-snug">
                <strong className="font-semibold text-foreground">
                  Keep me signed in on this device
                </strong>
                <span className="block text-[11px] text-foreground/55 mt-0.5">
                  Ideal on your personal phone or Home Screen app. Tap Lock anytime to sign out.
                </span>
              </span>
            </label>
            {passError && (
              <p role="alert" className="text-xs text-[#C83E4D]">
                {passError}
              </p>
            )}
            <button
              type="submit"
              disabled={unlocking || !passInput.trim()}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] hover:brightness-110 disabled:opacity-60 text-white text-sm font-semibold tracking-wider uppercase shadow-lg transition-all"
            >
              {unlocking ? 'Verifying…' : 'Unlock Studio'}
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
    <div className="min-h-[100dvh] bg-[#F5EFE6] pt-[max(1rem,env(safe-area-inset-top))] sm:pt-8 pb-[calc(6rem+env(safe-area-inset-bottom))] px-3 sm:px-4 print:bg-white print:p-0">
      {saveToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-3 right-3 sm:left-auto sm:right-6 z-50 inline-flex items-center justify-center sm:justify-start gap-2 px-4 py-3 rounded-xl bg-[#2E1A1F] text-[#FFFBF5] text-xs font-medium shadow-2xl border border-white/15 print:hidden"
        >
          <Check aria-hidden="true" className="w-4 h-4 text-[#2EC4B6] shrink-0" />
          <span className="truncate">{saveToast}</span>
        </div>
      )}

      <div className="max-w-5xl mx-auto print:hidden">
        {/* Compact Studio Header & Action Bar (backend chrome hidden on client-facing Color Theory & Color Demos tabs) */}
        {(() => {
          const isClientFacingTab = tab === 'wheel' || tab === 'drape';
          return (
            <div
              className={`rounded-2xl bg-white border border-foreground/12 shadow-sm mb-5 sm:mb-6 ${
                isClientFacingTab
                  ? 'px-3.5 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3'
                  : 'p-3.5 sm:p-5 space-y-3.5 sm:space-y-4'
              }`}
            >
              {!isClientFacingTab && (
                <>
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
                        disabled={savingClient}
                        onClick={() => void handleSaveActiveClient()}
                        className="relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2E1A1F] text-[#FFFBF5] text-xs font-medium tracking-wider uppercase hover:bg-[#42252C] disabled:opacity-60"
                      >
                        <Save aria-hidden="true" className="w-3.5 h-3.5" />
                        {savingClient ? 'Saving…' : 'Save'}
                        {hasUnsavedChanges && !savingClient && (
                          <span
                            aria-label="Unsaved changes"
                            className="w-2 h-2 rounded-full bg-[#FFB84D] shrink-0"
                          />
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={publishingLink || !season}
                        title={
                          !season
                            ? 'Assign a Color Type first'
                            : publishedProfileUrl
                              ? 'View, copy, or update client’s live Color Profile link'
                              : 'Publish a permanent private web link for this client'
                        }
                        onClick={() => {
                          if (publishedProfileUrl) {
                            setShowShareBanner((v) => !v);
                          } else {
                            void handlePublishOrUpdateShareLink();
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold tracking-wider uppercase transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                          publishedProfileUrl
                            ? 'bg-[#006D77] text-white hover:bg-[#005860] shadow-sm'
                            : 'bg-gradient-to-r from-[#8B1538] via-[#B8286B] to-[#C83E4D] text-white hover:brightness-110 shadow-sm'
                        }`}
                      >
                        <Link2 aria-hidden="true" className="w-3.5 h-3.5" />
                        {publishingLink
                          ? 'Publishing…'
                          : publishedProfileUrl
                            ? 'Client Link'
                            : 'Share Link'}
                        {publishedProfileUrl && (
                          <span
                            aria-hidden="true"
                            className={`w-2 h-2 rounded-full ${
                              hasUnpublishedChanges ? 'bg-[#FFB84D]' : 'bg-[#6EE7B7]'
                            }`}
                          />
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={!season}
                        title={season ? 'Save printable PDF booklet' : 'Assign a Color Type first'}
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-foreground/20 bg-white text-foreground text-xs font-semibold tracking-wider uppercase hover:border-[#8B1538] hover:text-[#8B1538] transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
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
                          try {
                            sessionStorage.removeItem(PASSCODE_SESSION_KEY);
                            sessionStorage.removeItem(LEGACY_AUTH_SESSION_KEY);
                            localStorage.removeItem(PASSCODE_LOCAL_KEY);
                          } catch {
                            // Ignore
                          }
                          setSessionPasscode('');
                          setPassInput('');
                          setPassError(null);
                        }}
                        title="Lock Studio"
                        className="p-2 rounded-xl border border-foreground/15 text-foreground/65 hover:text-foreground"
                      >
                        <LogOut aria-hidden="true" className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Live Shareable Client Link Panel (when client profile is published & toggled open) */}
                  {publishedProfileUrl && showShareBanner && (
                    <div className="rounded-xl border border-[#006D77]/25 bg-[#F2F9F9] px-4 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#006D77]">
                            <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                            Persistent Client Link Live
                          </span>
                          {hasUnpublishedChanges && (
                            <span className="px-2 py-0.5 rounded-full bg-[#B45309]/12 text-[#B45309] text-[10px] font-semibold">
                              Edited since last publish — click Update Link
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono text-foreground/80 truncate">
                          {publishedProfileUrl}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(publishedProfileUrl).then(() => {
                              showToast('Copied client Color Profile link');
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2E1A1F] text-[#FFFBF5] text-[11px] font-semibold uppercase tracking-wider hover:bg-[#42252C]"
                        >
                          <Copy aria-hidden="true" className="w-3 h-3" />
                          Copy Link
                        </button>

                        <a
                          href={publishedProfileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-foreground/15 bg-white text-[11px] font-medium text-foreground/80 hover:border-[#006D77] hover:text-[#006D77]"
                        >
                          Open
                          <ExternalLink aria-hidden="true" className="w-3 h-3" />
                        </a>

                        <button
                          type="button"
                          disabled={publishingLink}
                          onClick={() => void handlePublishOrUpdateShareLink()}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold uppercase tracking-wider transition-colors disabled:opacity-55 ${
                            hasUnpublishedChanges
                              ? 'bg-[#B45309] text-white hover:bg-[#92400E]'
                              : 'border border-[#006D77]/35 bg-white text-[#006D77] hover:bg-[#006D77] hover:text-white'
                          }`}
                        >
                          <RefreshCw
                            aria-hidden="true"
                            className={`w-3 h-3 ${publishingLink ? 'animate-spin' : ''}`}
                          />
                          {publishingLink ? 'Updating…' : 'Update Link'}
                        </button>

                        {confirmRevokeLink ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={revokingLink}
                              onClick={() => setConfirmRevokeLink(false)}
                              className="px-2 py-1 rounded-lg border border-foreground/15 bg-white text-[11px] text-foreground/70"
                            >
                              Keep
                            </button>
                            <button
                              type="button"
                              disabled={revokingLink}
                              onClick={() => void handleRevokeShareLink()}
                              className="px-2.5 py-1 rounded-lg bg-[#C83E4D] text-white text-[11px] font-semibold hover:bg-[#A82E3C]"
                            >
                              {revokingLink ? 'Removing…' : 'Confirm Unpublish'}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRevokeLink(true)}
                            className="px-2.5 py-1.5 rounded-lg border border-foreground/15 bg-white text-[11px] font-medium text-foreground/65 hover:border-[#C83E4D] hover:text-[#C83E4D]"
                          >
                            Unpublish
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Active Client Switcher & Actions Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 pt-3 border-t border-foreground/10">
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                      <div className="relative inline-flex items-center w-full sm:w-auto">
                        <Users
                          aria-hidden="true"
                          className="pointer-events-none absolute left-2.5 w-3.5 h-3.5 text-[#8B1538]"
                        />
                        <select
                          aria-label="Switch saved client"
                          value={
                            isSavedManualClient
                              ? `manual:${sheet.id}`
                              : isSavedDraft
                                ? `draft:${sheet.id}`
                                : ''
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val.startsWith('manual:')) {
                              const id = val.slice('manual:'.length);
                              const found = manualClients.find((c) => c.id === id);
                              if (found) {
                                void handleOpenManualClient(
                                  found,
                                  tab === 'schedule' ? 'drape' : tab === 'build' ? 'build' : 'drape',
                                );
                              }
                            } else if (val.startsWith('draft:')) {
                              const id = val.slice('draft:'.length);
                              const found = drafts.find((d) => d.id === id);
                              if (found) {
                                setSheet(found);
                                setCoverPhotoIndex(found.coverPhotoIndex ?? 0);
                                setHasUnsavedChanges(false);
                                showToast(`Loaded "${found.clientName || 'Untitled'}"`);
                              }
                            }
                          }}
                          className="appearance-none pl-8 pr-8 py-2 sm:py-1.5 rounded-lg bg-[#FFFBF5] border border-foreground/15 text-xs font-medium text-foreground focus:border-[#8B1538] outline-none w-full sm:w-auto sm:max-w-[320px]"
                        >
                          <option value="">
                            {sheet.clientName.trim()
                              ? `Active: ${sheet.clientName.trim()} (Unsaved)`
                              : `Saved Clients (${manualClients.length + drafts.length})`}
                          </option>
                          {manualClients.length > 0 && (
                            <optgroup label={`Manual Clients (${manualClients.length})`}>
                              {manualClients.map((c) => {
                                const typeLabel = c.sheet.seasonSlug
                                  ? getColorTypeBySlug(c.sheet.seasonSlug)?.name
                                  : 'Typing';
                                const photoTag =
                                  c.photos.length > 0 ? ` · ${c.photos.length}p` : '';
                                return (
                                  <option key={c.id} value={`manual:${c.id}`}>
                                    {c.sheet.clientName?.trim() || 'Untitled'} — {typeLabel}
                                    {photoTag}
                                  </option>
                                );
                              })}
                            </optgroup>
                          )}
                          {drafts.length > 0 && (
                            <optgroup label={`Booking Drafts (${drafts.length})`}>
                              {drafts.map((d) => (
                                <option key={d.id} value={`draft:${d.id}`}>
                                  {d.clientName || 'Untitled'} —{' '}
                                  {d.seasonSlug ? getColorTypeBySlug(d.seasonSlug)?.name : 'Not Yet Typed'}
                                </option>
                              ))}
                            </optgroup>
                          )}
                        </select>
                        <ChevronDown
                          aria-hidden="true"
                          className="pointer-events-none absolute right-2.5 w-3.5 h-3.5 text-foreground/60"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={savingClient}
                        onClick={() => void handleStartFreshManualClient()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-foreground/15 bg-white text-xs font-medium text-foreground/80 hover:border-[#8B1538] hover:text-[#8B1538] transition-colors"
                      >
                        <Plus aria-hidden="true" className="w-3.5 h-3.5" />
                        New Client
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
                          setClientPhotos([
                            {
                              id: 'sample-photo-1',
                              label: '1 · Natural Daylight',
                              shortLabel: 'Daylight',
                              url: '/models/true-summer-1.webp',
                              staticUrl: '/models/true-summer-1.webp',
                            },
                            {
                              id: 'sample-photo-2',
                              label: '2 · Hair Pulled Back',
                              shortLabel: 'Hair Back',
                              url: '/models/true-summer-2.webp',
                              staticUrl: '/models/true-summer-2.webp',
                            },
                            {
                              id: 'sample-photo-3',
                              label: '3 · Close-Up Features',
                              shortLabel: 'Close-Up',
                              url: '/models/true-summer-3.webp',
                              staticUrl: '/models/true-summer-3.webp',
                            },
                          ]);
                          setActivePhotoIndex(0);
                          setCoverPhotoIndex(0);
                          setHasUnsavedChanges(false);
                          setConfirmDeleteActive(false);
                          showToast('Loaded sample preview');
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-foreground/15 text-xs text-foreground/80 hover:border-[#8B1538]"
                      >
                        Sample
                      </button>

                      {(isSavedManualClient || isSavedDraft) &&
                        (confirmDeleteActive ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteActive(false)}
                              className="px-2 py-1 rounded-lg border border-foreground/15 text-[11px] text-foreground/70 hover:text-foreground"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (isSavedManualClient) {
                                  void handleDeleteManualClient(sheet.id);
                                } else {
                                  const next = drafts.filter((d) => d.id !== sheet.id);
                                  persistDrafts(next);
                                  setSheet(next[0] ?? createUntypedSheet(''));
                                  setHasUnsavedChanges(false);
                                  setConfirmDeleteActive(false);
                                  showToast('Deleted booking draft');
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#C83E4D] text-white text-[11px] font-semibold hover:bg-[#A82E3C]"
                            >
                              Confirm Delete
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteActive(true)}
                            title={isSavedManualClient ? 'Delete saved manual client' : 'Delete booking draft'}
                            className="p-1.5 rounded-lg border border-foreground/15 text-[#C83E4D] hover:bg-[#C83E4D]/10"
                          >
                            <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                          </button>
                        ))}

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

                    {/* Active Workspace Context Pill */}
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      {isSamplePreview ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-foreground/8 text-foreground/70 font-medium">
                          Sample Preview
                        </span>
                      ) : sheet.bookingId ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#006D77]/12 text-[#006D77] font-semibold">
                          Booked Client: {sheet.clientName.trim() || 'Client'}
                        </span>
                      ) : isSavedManualClient ? (
                        <>
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#8B1538]/10 text-[#8B1538] font-semibold">
                            Manual: {sheet.clientName.trim() || 'Untitled'}
                            {hasUnsavedChanges && (
                              <span className="text-[#B45309] font-normal">· Unsaved edits</span>
                            )}
                          </span>
                          {(() => {
                            const activeManual = manualClients.find((c) => c.id === sheet.id);
                            const callUrl =
                              activeManual?.scheduledCall?.videoHostUrl ||
                              activeManual?.scheduledCall?.videoRoomUrl;
                            if (!callUrl) return null;
                            return (
                              <a
                                href={callUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#006D77] text-white font-semibold hover:bg-[#005860] transition-colors"
                              >
                                <Video aria-hidden="true" className="w-3 h-3" />
                                Join Call
                                <ExternalLink aria-hidden="true" className="w-2.5 h-2.5 opacity-80" />
                              </a>
                            );
                          })()}
                        </>
                      ) : sheet.clientName.trim() || clientPhotos.length > 0 ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#B45309]/12 text-[#B45309] font-semibold">
                          Unsaved Manual Client — click Save to keep photos
                        </span>
                      ) : null}
                    </div>
                  </div>
                </>
              )}

              {isClientFacingTab && (
                <div className="text-lg sm:text-xl text-foreground display-text" style={{ fontWeight: 500 }}>
                  Wakerobin Studio
                </div>
              )}

              {/* Workspace Mode Tabs — horizontal swipe strip on mobile, pill bar on desktop (Payments hidden during client-facing tabs) */}
              <div
                className={
                  isClientFacingTab
                    ? 'w-full sm:w-auto overflow-x-auto no-scrollbar'
                    : 'pt-3 border-t border-foreground/10 overflow-x-auto no-scrollbar'
                }
              >
                <div
                  role="tablist"
                  aria-label="Studio workspace view"
                  className="inline-flex flex-nowrap sm:flex-wrap gap-1 p-1 rounded-xl bg-[#F5EFE6] border border-foreground/10 min-w-max sm:min-w-0"
                >
                  {[
                    { id: 'schedule', label: 'Clients & Schedule', icon: Calendar },
                    ...(!isClientFacingTab
                      ? [{ id: 'payments', label: 'Payments', icon: Wallet }]
                      : []),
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
                        className={`inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2.5 sm:py-2 rounded-lg text-[11px] sm:text-xs font-medium tracking-wider uppercase whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? 'bg-[#2E1A1F] text-[#FFFBF5]'
                            : 'text-foreground/75 hover:text-foreground'
                        }`}
                      >
                        <Icon aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ==================================================================
            TAB: CLIENTS (MANUAL + BOOKINGS) & STUDIO AVAILABILITY
            ================================================================== */}
        {tab === 'schedule' && (
          <StudioSchedule
            studioPasscode={activePasscode}
            onToast={showToast}
            initialPhotoRequestBookingId={photoRequestBookingId}
            onClearInitialPhotoRequest={() => setPhotoRequestBookingId(null)}
            manualClients={manualClients}
            loadingManualClients={loadingManualClients}
            activeClientId={sheet.bookingId ? '' : sheet.id}
            manualPhotoUrls={manualPhotoUrls}
            onOpenManualClient={handleOpenManualClient}
            onCreateManualClient={handleCreateManualClientFromForm}
            onDeleteManualClient={handleDeleteManualClient}
            onManualClientUpdated={(updated) => {
              setManualClients((prev) =>
                prev.map((c) => (c.id === updated.id ? updated : c)),
              );
            }}
            onRefreshManualClients={refreshManualClients}
            onLoadBookingIntoStudio={(booking: BookingRecord, loadedPhotos: ClientPhotoSlot[]) => {
              void (async () => {
                await maybeAutoSaveActiveClient();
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
                  setCoverPhotoIndex(existingDraft.coverPhotoIndex ?? 0);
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
                  setCoverPhotoIndex(0);
                }

                setClientPhotos(loadedPhotos);
                setActivePhotoIndex(0);
                setHasUnsavedChanges(false);
                setConfirmDeleteActive(false);
                setTab('drape');
                showToast(
                  existingDraft
                    ? `Resumed ${booking.clientName} (${loadedPhotos.length} photos)`
                    : `Loaded ${booking.clientName} (${loadedPhotos.length} photos) — ready to analyze`,
                );
              })();
            }}
          />
        )}

        {/* ==================================================================
            TAB: PAYMENTS & REVENUE (PRIVATE STUDIO BACK-OFFICE)
            ================================================================== */}
        {tab === 'payments' && (
          <StudioPayments
            studioPasscode={activePasscode}
            onToast={showToast}
            onGoToSchedule={() => setTab('schedule')}
          />
        )}

        {/* ==================================================================
            TAB: INTERACTIVE COLOR THEORY & 12-SEASON TEACHING DEMO (CLIENT-FACING)
            Strictly hides all backend data and any preselected season.
            ================================================================== */}
        {tab === 'wheel' && <ColorWheelDemo />}

        {/* ==================================================================
            TAB: COLOR DEMOS — LIVE CLIENT DRAPING STAGE (CLIENT-FACING)
            Strictly hides all backend info and any preselected season until reveal.
            Kept mounted while hidden so framing & active drapes persist across tabs.
            ================================================================== */}
        <div className={tab === 'drape' ? 'block' : 'hidden'}>
          <VirtualDrapingRoom
            isActive={tab === 'drape'}
            clientSessionKey={sheet.id}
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
                  staticUrl: '/models/true-summer-1.webp',
                },
              ]);
              setActivePhotoIndex(0);
              setCoverPhotoIndex(0);
              showToast('Loaded demo daylight portrait');
            }}
            onGoToSchedule={() => setTab('schedule')}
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
                    onChange={(e) => updateSheet({ ...sheet, clientName: e.target.value })}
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
                    onChange={(e) => updateSheet({ ...sheet, sessionDate: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-[#FFFBF5] border border-foreground/15 text-sm text-foreground focus:border-[#8B1538] outline-none"
                  />
                </div>
              </div>

              {/* Natural Hair & Client Notes (editable for manual clients & intake reference) */}
              <div className="grid md:grid-cols-12 gap-4 pt-3 border-t border-foreground/10">
                <div className="md:col-span-6 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/65">
                    Natural Hair in Photos
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'natural', label: 'Natural' },
                        { id: 'colored', label: 'Dyed / Highlighted' },
                        { id: 'grey', label: 'Grey / Silver' },
                      ] as Array<{ id: NaturalHairStatus; label: string }>
                    ).map((opt) => {
                      const active = sheet.naturalHairStatus === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            updateSheet((prev) => ({
                              ...prev,
                              naturalHairStatus: active ? undefined : opt.id,
                              naturalHairDetail: active ? undefined : prev.naturalHairDetail,
                            }))
                          }
                          className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                            active
                              ? 'border-[#2E1A1F] bg-[#2E1A1F] text-[#FFFBF5]'
                              : 'border-foreground/12 bg-[#FFFBF5] text-foreground/75 hover:border-[#8B1538]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {(sheet.naturalHairStatus === 'colored' || sheet.naturalHairStatus === 'grey') && (
                    <input
                      type="text"
                      value={sheet.naturalHairDetail ?? ''}
                      onChange={(e) =>
                        updateSheet((prev) => ({ ...prev, naturalHairDetail: e.target.value }))
                      }
                      placeholder="Natural root / childhood hair color (optional)"
                      className={inputClass}
                    />
                  )}
                </div>

                <div className="md:col-span-6 space-y-1.5">
                  <label
                    htmlFor="client-intake-notes"
                    className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/65"
                  >
                    Private Analysis Notes (Optional)
                  </label>
                  <input
                    id="client-intake-notes"
                    type="text"
                    value={sheet.clientNotes ?? ''}
                    onChange={(e) =>
                      updateSheet((prev) => ({ ...prev, clientNotes: e.target.value }))
                    }
                    placeholder="e.g. Olive overtone, test Soft vs True Autumn drapes"
                    className={inputClass}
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
                        accept="image/*,.heic,.heif"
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
                          onClick={() => updateCoverPhotoIndex(idx)}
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
                      onClick={() => updateCoverPhotoIndex(null)}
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
                    Open a client from <strong>Clients &amp; Schedule</strong> or upload photos to
                    pick their cover headshot.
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

              {season && (() => {
                const resolvedUc = resolveUndertoneCast(sheet);
                return (
                  <div className="pt-4 border-t border-foreground/10 space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/70 mb-2">
                          Client Skin Undertone
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {SKIN_UNDERTONE_OPTIONS.map((opt) => {
                            const active = resolvedUc.undertoneId === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => handleSelectSkinUndertone(opt.id)}
                                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                                  active
                                    ? 'border-[#8B1538] bg-[#8B1538] text-white shadow-xs'
                                    : 'border-foreground/15 bg-[#FFFBF5] text-foreground/80 hover:border-foreground/35'
                                }`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`w-2.5 h-2.5 rounded-full shrink-0 border ${
                                    active ? 'border-white/50' : 'border-black/15'
                                  }`}
                                  style={{ backgroundColor: opt.dotHex }}
                                />
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground/70 mb-2">
                          Surface Cast (Overtone)
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {SURFACE_CAST_OPTIONS.map((opt) => {
                            const active = resolvedUc.castId === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => handleSelectSurfaceCast(opt.id)}
                                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                                  active
                                    ? 'border-[#2E1A1F] bg-[#2E1A1F] text-[#FFFBF5] shadow-xs'
                                    : 'border-foreground/15 bg-[#FFFBF5] text-foreground/80 hover:border-foreground/35'
                                }`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`w-2.5 h-2.5 rounded-full shrink-0 border ${
                                    active ? 'border-white/50' : 'border-black/15'
                                  }`}
                                  style={{ backgroundColor: opt.dotHex }}
                                />
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <label
                          htmlFor="undertone-cast-statement"
                          className="text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground/70"
                        >
                          Undertone &amp; Surface Cast Statement
                        </label>
                        <div className="flex items-center gap-2.5">
                          <span className="text-[11px] text-foreground/55">
                            Shown in Personal Contrast · click pills above or edit freely
                          </span>
                          {sheet.undertoneCastNote !== undefined &&
                            sheet.undertoneCastNote.trim() !==
                              buildUndertoneCastStatement(
                                resolvedUc.undertoneId,
                                resolvedUc.castId,
                              ) && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateSheet((prev) => ({
                                    ...prev,
                                    skinUndertone: resolvedUc.undertoneId,
                                    surfaceCast: resolvedUc.castId,
                                    undertoneCastNote: buildUndertoneCastStatement(
                                      resolvedUc.undertoneId,
                                      resolvedUc.castId,
                                    ),
                                  }))
                                }
                                className="text-[11px] font-medium text-[#8B1538] hover:underline"
                              >
                                Reset default
                              </button>
                            )}
                        </div>
                      </div>
                      <textarea
                        id="undertone-cast-statement"
                        rows={2}
                        value={
                          sheet.undertoneCastNote !== undefined
                            ? sheet.undertoneCastNote
                            : resolvedUc.statement
                        }
                        onChange={(e) =>
                          updateSheet((prev) => ({
                            ...prev,
                            skinUndertone: resolvedUc.undertoneId,
                            surfaceCast: resolvedUc.castId,
                            undertoneCastNote: e.target.value,
                          }))
                        }
                        placeholder={buildUndertoneCastStatement(
                          resolvedUc.undertoneId,
                          resolvedUc.castId,
                        )}
                        className={inputClass}
                      />
                    </div>
                  </div>
                );
              })()}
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
                    accept="image/*,.heic,.heif"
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
                            updateSheet((prev) => ({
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
                    const isMultiSwatch = Boolean(rec.paletteSwatches?.length);
                    const isFoundation = rec.category.toLowerCase().includes('foundation');
                    const badgePrefix =
                      rec.shadeLabel ??
                      (isFoundation ? 'Undertone' : isMultiSwatch ? 'Palette' : 'Shade');
                    return (
                      <div
                        key={`${rec.category}-${idx}`}
                        className={`rounded-xl bg-[#FFFBF5] border border-foreground/10 px-3.5 py-2.5 flex items-center gap-3 ${
                          isMultiSwatch ? 'sm:col-span-2' : ''
                        }`}
                      >
                        {isMultiSwatch && rec.paletteSwatches ? (
                          <span
                            className={`inline-flex items-center gap-1 p-1.5 rounded-lg shrink-0 border ${
                              isFoundation
                                ? 'bg-[#F5ECE2] border-foreground/12'
                                : 'bg-[#2E1A1F] border-black/15'
                            }`}
                            aria-hidden="true"
                          >
                            {rec.paletteSwatches.map((panHex, panIdx) => (
                              <span
                                key={`${panHex}-${panIdx}`}
                                className={`w-5 h-5 ${
                                  isFoundation
                                    ? 'rounded-full border border-black/10'
                                    : 'rounded-sm border border-white/25'
                                }`}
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
                            {badgePrefix}: {rec.shade}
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
                  onChange={(e) => updateSheet({ ...sheet, chiaraNote: e.target.value })}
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
                        onChange={(e) => updateSheet({ ...sheet, wheelNote: e.target.value })}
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
                        onChange={(e) => updateSheet({ ...sheet, contrastNote: e.target.value })}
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
                        onChange={(e) => updateSheet({ ...sheet, hairUndertone: e.target.value })}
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
                        onChange={(e) => updateSheet({ ...sheet, metals: e.target.value })}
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
                          onChange={(e) => updateSheet({ ...sheet, pocketMetals: e.target.value })}
                          placeholder="Metals"
                          className={inputClass}
                        />
                        <input
                          type="text"
                          value={sheet.pocketLips}
                          onChange={(e) => updateSheet({ ...sheet, pocketLips: e.target.value })}
                          placeholder="Best Lips"
                          className={inputClass}
                        />
                        <input
                          type="text"
                          value={sheet.pocketSkip}
                          onChange={(e) => updateSheet({ ...sheet, pocketSkip: e.target.value })}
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
                          const isMultiSwatch = Boolean(rec.paletteSwatches?.length);
                          const isFoundation = rec.category.toLowerCase().includes('foundation');
                          return (
                            <div
                              key={`edit-rec-${rec.category}-${idx}`}
                              className={`rounded-xl bg-[#FFFBF5] border border-foreground/12 p-3.5 space-y-2.5 ${
                                isMultiSwatch ? 'md:col-span-2' : ''
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8B1538]">
                                  {rec.category}
                                </span>
                                {isMultiSwatch && rec.paletteSwatches ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <span className="text-[9px] uppercase tracking-wider text-foreground/50 mr-0.5">
                                      {rec.swatchLabel ??
                                        (isFoundation ? 'Light · Med · Deep' : 'Lid · Crease · Depth')}
                                    </span>
                                    {rec.paletteSwatches.map((panHex, panIdx) => (
                                      <input
                                        key={`pan-${idx}-${panIdx}`}
                                        type="color"
                                        aria-label={`${rec.category} swatch ${panIdx + 1}`}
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
                                        className={`w-6 h-6 border border-black/15 cursor-pointer bg-transparent ${
                                          isFoundation ? 'rounded-full' : 'rounded-md'
                                        }`}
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
                                  placeholder={
                                    isFoundation
                                      ? 'Undertone guide or exact matched shade'
                                      : isMultiSwatch
                                        ? 'Palette / colorway'
                                        : 'Shade name'
                                  }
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
