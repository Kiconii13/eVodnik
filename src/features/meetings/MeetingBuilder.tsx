import { useEffect, useMemo, useState } from 'react';
import {
  HiPlus,
  HiTrash,
  HiArrowUp,
  HiArrowDown,
  HiX,
  HiSearch,
  HiClock,
  HiPencil,
  HiDuplicate,
  HiPaperAirplane,
} from 'react-icons/hi';
import type {
  Activity,
  Attachment,
  CategoryType,
  LocationType,
  LocalActivityData,
  Material,
  MeetingFormData,
  MeetingItem,
  MeetingItemType,
  MeetingVisibility,
} from '../../types';
import {
  CATEGORY_ICONS,
  CATEGORY_LABELS,
  LOCATION_LABELS,
  MATERIAL_GROUP_LABELS,
  MEETING_ITEM_META,
  SCOUT_AGE_GROUPS,
  formatClockOffset,
  formatDuration,
} from '../../constants/scout';
import { createActivity, getAllPublishedActivitiesCached, updateActivity } from '../../services/activityService';
import { aggregateMeetingMaterials } from '../../services/meetingService';
import { AttachmentUploader } from '../../components/AttachmentUploader';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

const ITEM_TYPE_ORDER: MeetingItemType[] = ['OPENING', 'ACTIVITY', 'BREAK', 'CLOSING', 'CUSTOM'];

export const DEFAULT_MEETING_FORM: MeetingFormData = {
  title: '',
  shortDescription: '',
  description: '',
  ageMin: 11,
  ageMax: 14,
  recommendedParticipantsMin: 6,
  recommendedParticipantsMax: 24,
  locationType: 'both',
  category: 'educational',
  tags: [],
  goals: [],
  preparationNotes: '',
  materials: [],
  visibility: 'PUBLIC',
};

interface MeetingBuilderProps {
  mode: 'create' | 'edit';
  initialForm?: MeetingFormData;
  initialItems?: MeetingItem[];
  onSave: (payload: {
    form: MeetingFormData;
    items: MeetingItem[];
    deletedItemIds: string[];
    status: 'DRAFT' | 'PENDING_REVIEW';
  }) => Promise<void>;
  saving: boolean;
  existingAttachments?: Attachment[];
  pendingFiles?: File[];
  onAddPendingFiles?: (files: File[]) => void;
  onRemovePendingFile?: (index: number) => void;
  onUploadFile?: (file: File) => Promise<void>;
  onDeleteExistingAttachment?: (att: Attachment) => Promise<void>;
  uploadingAttachment?: boolean;
}

export function MeetingBuilder({
  mode,
  initialForm,
  initialItems,
  onSave,
  saving,
  existingAttachments,
  pendingFiles,
  onAddPendingFiles,
  onRemovePendingFile,
  onUploadFile,
  onDeleteExistingAttachment,
  uploadingAttachment,
}: MeetingBuilderProps) {
  const { appUser } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState<'info' | 'timeline'>(mode === 'edit' ? 'timeline' : 'info');
  const [form, setForm] = useState<MeetingFormData>(initialForm || DEFAULT_MEETING_FORM);
  const [items, setItems] = useState<MeetingItem[]>(initialItems || []);
  const [deletedItemIds, setDeletedItemIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Input helpers
  const [goalInput, setGoalInput] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [newMeetingMat, setNewMeetingMat] = useState<Material>({
    name: '',
    quantity: undefined,
    unit: '',
    group: 'oprema',
  });

  // Builder modals / editors
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [showNewActivityModal, setShowNewActivityModal] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemMatInput, setItemMatInput] = useState<Material>({
    name: '',
    quantity: undefined,
    unit: '',
    group: 'pribor',
  });

  // Cached Activity Library
  const [libActivities, setLibActivities] = useState<Activity[]>([]);
  const [libLoading, setLibLoading] = useState(false);
  const [libSearch, setLibSearch] = useState('');
  const [libCategory, setLibCategory] = useState<CategoryType | ''>('');

  // Inline New Activity state
  const [newAct, setNewAct] = useState<{
    title: string;
    shortDescription: string;
    description: string;
    instructions: string;
    durationMinutes: number;
    category: CategoryType | '';
    materials: Material[];
    libraryMode: 'submit_for_review' | 'draft' | 'local';
  }>({
    title: '',
    shortDescription: '',
    description: '',
    instructions: '',
    durationMinutes: 20,
    category: '',
    materials: [],
    libraryMode: 'submit_for_review',
  });
  const [newActMat, setNewActMat] = useState<Material>({ name: '', quantity: undefined, unit: '', group: 'oprema' });
  const [creatingAct, setCreatingAct] = useState(false);
  const [promotingItemId, setPromotingItemId] = useState<string | null>(null);

  const activityMap = useMemo(() => {
    const map: Record<string, Activity> = {};
    for (const a of libActivities) map[a.id] = a;
    return map;
  }, [libActivities]);

  // Učitaj biblioteku jednom kad korisnik otvori builder sa aktivnostima iz biblioteke ili picker
  useEffect(() => {
    const hasLinked = items.some((i) => Boolean(i.activityId));
    if (showLibrary || hasLinked) {
      if (libActivities.length === 0 && !libLoading) {
        setLibLoading(true);
        getAllPublishedActivitiesCached()
          .then(setLibActivities)
          .catch(() => {})
          .finally(() => setLibLoading(false));
      }
    }
  }, [showLibrary, items.length]);

  const filteredLib = useMemo(() => {
    const s = libSearch.trim().toLowerCase();
    return libActivities.filter((a) => {
      if (libCategory && a.category !== libCategory) return false;
      if (!s) return true;
      return (
        a.title.toLowerCase().includes(s) ||
        a.shortDescription.toLowerCase().includes(s) ||
        (a.tags || []).some((t) => t.toLowerCase().includes(s))
      );
    });
  }, [libActivities, libSearch, libCategory]);

  const totalDuration = items.reduce((sum, i) => sum + (Number(i.durationMinutes) || 0), 0);

  const aggregatedMaterials = useMemo(
    () => aggregateMeetingMaterials(form.materials, items, activityMap),
    [form.materials, items, activityMap]
  );

  function updateForm<K extends keyof MeetingFormData>(key: K, val: MeetingFormData[K]) {
    setForm((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  }

  function addGoal() {
    const v = goalInput.trim();
    if (v && !form.goals.includes(v)) {
      updateForm('goals', [...form.goals, v]);
      setGoalInput('');
    }
  }

  function addTag() {
    const v = tagInput.trim().toLowerCase();
    if (v && !form.tags.includes(v)) {
      updateForm('tags', [...form.tags, v]);
      setTagInput('');
    }
  }

  function addMeetingMaterial() {
    if (!newMeetingMat.name.trim()) return;
    updateForm('materials', [
      ...form.materials,
      {
        name: newMeetingMat.name.trim(),
        quantity: newMeetingMat.quantity || undefined,
        unit: newMeetingMat.unit?.trim() || undefined,
        group: newMeetingMat.group || 'ostalo',
      },
    ]);
    setNewMeetingMat({ name: '', quantity: undefined, unit: '', group: newMeetingMat.group || 'oprema' });
  }

  function addSimpleItem(type: MeetingItemType) {
    const meta = MEETING_ITEM_META[type];
    const newItem: MeetingItem = {
      id: `temp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      meetingId: '',
      type,
      order: items.length,
      title: meta.defaultTitle,
      description: '',
      durationMinutes: meta.defaultDuration,
      activityId: null,
      localActivityData: null,
      materials: [],
      notes: '',
    };
    setItems((prev) => [...prev, newItem]);
    setShowAddPanel(false);
    setEditingItemId(newItem.id);
  }

  function addFromLibrary(activity: Activity) {
    const newItem: MeetingItem = {
      id: `temp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      meetingId: '',
      type: 'ACTIVITY',
      order: items.length,
      title: activity.title,
      description: activity.shortDescription,
      durationMinutes: activity.durationMinutes,
      activityId: activity.id,
      localActivityData: null,
      materials: [],
      notes: '',
    };
    setItems((prev) => [...prev, newItem]);
    setShowLibrary(false);
    setShowAddPanel(false);
    toast.success(`Dodata aktivnost „${activity.title}”.`);
  }

  async function handleCreateInlineActivity() {
    if (!newAct.title.trim()) {
      toast.warning('Unesi naziv aktivnosti.');
      return;
    }
    setCreatingAct(true);
    try {
      let activityId: string | null = null;
      let localActivityData: LocalActivityData | null = null;
      const chosenCategory = newAct.category || form.category;

      if (newAct.libraryMode !== 'local' && appUser) {
        const title = newAct.title.trim();
        const shortDescription = newAct.shortDescription.trim() || title;
        const description = newAct.description.trim() || shortDescription;
        const instructions = newAct.instructions.trim();
        const durationMinutes = Math.max(1, newAct.durationMinutes);

        activityId = await createActivity(
          {
            title,
            shortDescription,
            description,
            instructions,
            ageMin: form.ageMin,
            ageMax: form.ageMax,
            recommendedParticipantsMin: form.recommendedParticipantsMin,
            recommendedParticipantsMax: form.recommendedParticipantsMax,
            durationMinutes,
            locationType: form.locationType,
            category: chosenCategory,
            tags: [...form.tags],
            outcomes: [],
            preparationLevel: 'minimal',
            estimatedCost: 0,
            safetyNotes: '',
            materials: newAct.materials,
            visibility: 'PUBLIC',
          },
          appUser.uid,
          appUser.displayName
        );

        const targetStatus =
          newAct.libraryMode === 'submit_for_review' ? 'PENDING_REVIEW' : 'DRAFT';

        if (targetStatus === 'PENDING_REVIEW') {
          await updateActivity(activityId, { status: 'PENDING_REVIEW' });
        }

        // Ubaci lokalno u mapu radi pregleda materijala i status bedža
        setLibActivities((prev) => [
          ...prev,
          {
            id: activityId!,
            title,
            shortDescription,
            description,
            instructions,
            authorIds: [appUser.uid],
            primaryAuthorId: appUser.uid,
            primaryAuthorName: appUser.displayName,
            ageMin: form.ageMin,
            ageMax: form.ageMax,
            recommendedParticipantsMin: form.recommendedParticipantsMin,
            recommendedParticipantsMax: form.recommendedParticipantsMax,
            durationMinutes,
            locationType: form.locationType,
            category: chosenCategory,
            tags: [...form.tags],
            outcomes: [],
            preparationLevel: 'minimal',
            estimatedCost: 0,
            safetyNotes: '',
            materials: newAct.materials,
            attachmentIds: [],
            imageIds: [],
            visibility: 'PUBLIC',
            status: targetStatus,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ]);

        toast.success(
          targetStatus === 'PENDING_REVIEW'
            ? 'Aktivnost je dodata u sastanak i odmah poslata na pregled adminu!'
            : 'Aktivnost je sačuvana kao nacrt u biblioteci i dodata u sastanak.'
        );
      } else {
        localActivityData = {
          title: newAct.title.trim(),
          shortDescription: newAct.shortDescription.trim(),
          description: newAct.description.trim(),
          instructions: newAct.instructions.trim(),
          durationMinutes: Math.max(1, newAct.durationMinutes),
          materials: newAct.materials,
          category: chosenCategory,
        };
        toast.success('Lokalna aktivnost je dodata samo u ovaj sastanak.');
      }

      const newItem: MeetingItem = {
        id: `temp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        meetingId: '',
        type: 'ACTIVITY',
        order: items.length,
        title: newAct.title.trim(),
        description: newAct.shortDescription.trim(),
        durationMinutes: Math.max(1, newAct.durationMinutes),
        activityId,
        localActivityData,
        materials: [],
        notes: '',
      };
      setItems((prev) => [...prev, newItem]);
      setNewAct({
        title: '',
        shortDescription: '',
        description: '',
        instructions: '',
        durationMinutes: 20,
        category: '',
        materials: [],
        libraryMode: 'submit_for_review',
      });
      setShowNewActivityModal(false);
      setShowLibrary(false);
      setShowAddPanel(false);
    } catch {
      toast.error('Greška pri kreiranju aktivnosti.');
    } finally {
      setCreatingAct(false);
    }
  }

  /**
   * Jednim klikom šalje postojeću lokalnu aktivnost iz sastanka u biblioteku na review admina.
   */
  async function handlePromoteLocalActivity(item: MeetingItem) {
    if (!appUser || !item.localActivityData) return;
    setPromotingItemId(item.id);
    try {
      const data = item.localActivityData;
      const title = (data.title || item.title).trim();
      const shortDescription = (data.shortDescription || item.description || title).trim();
      const description = (data.description || shortDescription).trim();
      const durationMinutes = Math.max(1, data.durationMinutes || item.durationMinutes || 15);
      const chosenCategory = data.category || form.category;

      const activityId = await createActivity(
        {
          title,
          shortDescription,
          description,
          instructions: data.instructions || '',
          ageMin: data.ageMin ?? form.ageMin,
          ageMax: data.ageMax ?? form.ageMax,
          recommendedParticipantsMin: form.recommendedParticipantsMin,
          recommendedParticipantsMax: form.recommendedParticipantsMax,
          durationMinutes,
          locationType: data.locationType || form.locationType,
          category: chosenCategory,
          tags: data.tags || [...form.tags],
          outcomes: data.outcomes || [],
          preparationLevel: 'minimal',
          estimatedCost: 0,
          safetyNotes: '',
          materials: [...(data.materials || []), ...(item.materials || [])],
          visibility: 'PUBLIC',
        },
        appUser.uid,
        appUser.displayName
      );

      await updateActivity(activityId, { status: 'PENDING_REVIEW' });

      setLibActivities((prev) => [
        ...prev,
        {
          id: activityId,
          title,
          shortDescription,
          description,
          instructions: data.instructions || '',
          authorIds: [appUser.uid],
          primaryAuthorId: appUser.uid,
          primaryAuthorName: appUser.displayName,
          ageMin: data.ageMin ?? form.ageMin,
          ageMax: data.ageMax ?? form.ageMax,
          recommendedParticipantsMin: form.recommendedParticipantsMin,
          recommendedParticipantsMax: form.recommendedParticipantsMax,
          durationMinutes,
          locationType: data.locationType || form.locationType,
          category: chosenCategory,
          tags: data.tags || [...form.tags],
          outcomes: data.outcomes || [],
          preparationLevel: 'minimal',
          estimatedCost: 0,
          safetyNotes: '',
          materials: [...(data.materials || []), ...(item.materials || [])],
          attachmentIds: [],
          imageIds: [],
          visibility: 'PUBLIC',
          status: 'PENDING_REVIEW',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ]);

      updateItem(item.id, {
        activityId,
        localActivityData: null,
        materials: [],
      });

      toast.success(`„${title}” je poslata na pregled adminu za javnu biblioteku!`);
    } catch {
      toast.error('Greška pri slanju aktivnosti na pregled.');
    } finally {
      setPromotingItemId(null);
    }
  }

  function updateItem(id: string, patch: Partial<MeetingItem>) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  function moveItem(index: number, direction: 'up' | 'down') {
    const swapIdx = direction === 'up' ? index - 1 : index + 1;
    if (swapIdx < 0 || swapIdx >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      [next[index], next[swapIdx]] = [next[swapIdx], next[index]];
      return next.map((it, i) => ({ ...it, order: i }));
    });
  }

  function duplicateItem(item: MeetingItem) {
    const clone: MeetingItem = {
      ...item,
      id: `temp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      order: items.length,
      materials: (item.materials || []).map((m) => ({ ...m })),
      localActivityData: item.localActivityData
        ? { ...item.localActivityData, materials: (item.localActivityData.materials || []).map((m) => ({ ...m })) }
        : null,
    };
    setItems((prev) => [...prev, clone]);
  }

  function removeItem(item: MeetingItem) {
    if (item.id && !item.id.startsWith('temp_')) {
      setDeletedItemIds((prev) => [...prev, item.id]);
    }
    setItems((prev) => prev.filter((i) => i.id !== item.id).map((it, idx) => ({ ...it, order: idx })));
    if (editingItemId === item.id) setEditingItemId(null);
  }

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = 'Naziv sastanka je obavezan.';
    if (form.ageMin > form.ageMax) e.ageMax = 'Max uzrast mora biti veći ili jednak min.';
    setErrors(e);
    if (Object.keys(e).length > 0) {
      setTab('info');
      return false;
    }
    return true;
  }

  async function handleSubmit(status: 'DRAFT' | 'PENDING_REVIEW') {
    if (!validate()) return;
    await onSave({
      form,
      items: items.map((it, idx) => ({ ...it, order: idx })),
      deletedItemIds,
      status,
    });
  }

  let cumulativeMinutes = 0;

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setTab('info')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              tab === 'info'
                ? 'bg-[var(--bg-surface)] text-[var(--forest-700)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            1. Osnovni podaci
          </button>
          <button
            type="button"
            onClick={() => setTab('timeline')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              tab === 'timeline'
                ? 'bg-[var(--bg-surface)] text-[var(--forest-700)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            2. Tok sastanka ({items.length})
          </button>
        </div>

        <div className="flex items-center gap-2 text-sm font-bold text-[var(--forest-700)] bg-[var(--forest-100)] px-3.5 py-2 rounded-xl border border-[var(--forest-200)]">
          <HiClock className="w-4 h-4" />
          <span>Ukupno: {formatDuration(totalDuration)}</span>
        </div>
      </div>

      {/* TAB 1: Basic Info */}
      {tab === 'info' && (
        <div className="space-y-6 animate-fade-up">
          <div className="card card-wood-top p-6 sm:p-8 space-y-5">
            <div>
              <label className="label">Naziv sastanka *</label>
              <input
                type="text"
                className={`input-field ${errors.title ? 'border-[#B43E32]' : ''}`}
                value={form.title}
                onChange={(e) => updateForm('title', e.target.value)}
                placeholder="npr. Tajna kriptografije i noćne orijentacije"
                maxLength={200}
              />
              {errors.title && <p className="text-xs text-[#B43E32] mt-1">{errors.title}</p>}
            </div>

            <div>
              <label className="label">Kratak opis</label>
              <input
                type="text"
                className="input-field"
                value={form.shortDescription}
                onChange={(e) => updateForm('shortDescription', e.target.value)}
                placeholder="Jedna rečenica za pregled na listi..."
                maxLength={500}
              />
            </div>

            <div>
              <label className="label">Detaljan opis</label>
              <textarea
                className="input-field"
                rows={3}
                value={form.description}
                onChange={(e) => updateForm('description', e.target.value)}
                placeholder="Tema, atmosfera i širi kontekst sastanka..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Kategorija</label>
                <select
                  className="input-field"
                  value={form.category}
                  onChange={(e) => updateForm('category', e.target.value as CategoryType)}
                >
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Lokacija</label>
                <select
                  className="input-field"
                  value={form.locationType}
                  onChange={(e) => updateForm('locationType', e.target.value as LocationType)}
                >
                  {Object.entries(LOCATION_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Scout Age Presets */}
            <div>
              <label className="label">Brzi izbor izviđačkog uzrasta</label>
              <div className="flex flex-wrap gap-2">
                {SCOUT_AGE_GROUPS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      updateForm('ageMin', g.ageMin);
                      updateForm('ageMax', g.ageMax);
                    }}
                    className={`badge py-1.5 px-3 text-xs cursor-pointer transition-all ${
                      form.ageMin === g.ageMin && form.ageMax === g.ageMax
                        ? 'bg-[var(--forest-700)] text-white border border-transparent'
                        : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:border-[var(--forest-500)]'
                    }`}
                  >
                    {g.icon} {g.shortLabel} ({g.range})
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="label">Uzrast (od)</label>
                <input
                  type="number"
                  className="input-field"
                  min={0}
                  value={form.ageMin}
                  onChange={(e) => updateForm('ageMin', Number(e.target.value))}
                />
              </div>
              <div>
                <label className="label">Uzrast (do)</label>
                <input
                  type="number"
                  className={`input-field ${errors.ageMax ? 'border-[#B43E32]' : ''}`}
                  min={0}
                  value={form.ageMax}
                  onChange={(e) => updateForm('ageMax', Number(e.target.value))}
                />
                {errors.ageMax && <p className="text-xs text-[#B43E32] mt-1">{errors.ageMax}</p>}
              </div>
              <div>
                <label className="label">Učesnici (min)</label>
                <input
                  type="number"
                  className="input-field"
                  min={1}
                  value={form.recommendedParticipantsMin}
                  onChange={(e) => updateForm('recommendedParticipantsMin', Number(e.target.value))}
                />
              </div>
              <div>
                <label className="label">Učesnici (max)</label>
                <input
                  type="number"
                  className="input-field"
                  min={1}
                  value={form.recommendedParticipantsMax}
                  onChange={(e) => updateForm('recommendedParticipantsMax', Number(e.target.value))}
                />
              </div>
            </div>

            {/* Goals */}
            <div>
              <label className="label">Ciljevi sastanka</label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  className="input-field flex-1"
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addGoal();
                    }
                  }}
                  placeholder="npr. Jačanje saradnje u patroli..."
                />
                <button type="button" onClick={addGoal} className="btn btn-secondary">
                  Dodaj
                </button>
              </div>
              {form.goals.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {form.goals.map((g) => (
                    <span key={g} className="badge badge-river">
                      {g}
                      <button
                        type="button"
                        onClick={() => updateForm('goals', form.goals.filter((x) => x !== g))}
                        className="ml-1 hover:text-[#B43E32]"
                      >
                        <HiX className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Tags */}
            <div>
              <label className="label">Tagovi</label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  className="input-field flex-1"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                  placeholder="npr. zima, klub, šifre..."
                />
                <button type="button" onClick={addTag} className="btn btn-secondary">
                  Dodaj
                </button>
              </div>
              {form.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {form.tags.map((t) => (
                    <span key={t} className="badge badge-wood">
                      #{t}
                      <button
                        type="button"
                        onClick={() => updateForm('tags', form.tags.filter((x) => x !== t))}
                        className="ml-1 hover:text-[#B43E32]"
                      >
                        <HiX className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="label">Napomene za pripremu</label>
              <textarea
                className="input-field"
                rows={2}
                value={form.preparationNotes}
                onChange={(e) => updateForm('preparationNotes', e.target.value)}
                placeholder="Šta je potrebno pripremiti pre dolaska članova..."
              />
            </div>

            {/* Meeting-level materials */}
            <div>
              <label className="label">Dodatni materijali za ceo sastanak</label>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-2">
                <input
                  type="text"
                  className="input-field sm:col-span-4"
                  placeholder="Naziv materijala"
                  value={newMeetingMat.name}
                  onChange={(e) => setNewMeetingMat({ ...newMeetingMat, name: e.target.value })}
                />
                <input
                  type="number"
                  className="input-field sm:col-span-2"
                  placeholder="Kol."
                  min={0}
                  value={newMeetingMat.quantity ?? ''}
                  onChange={(e) =>
                    setNewMeetingMat({
                      ...newMeetingMat,
                      quantity: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                />
                <input
                  type="text"
                  className="input-field sm:col-span-2"
                  placeholder="Jed."
                  value={newMeetingMat.unit || ''}
                  onChange={(e) => setNewMeetingMat({ ...newMeetingMat, unit: e.target.value })}
                />
                <select
                  className="input-field sm:col-span-2"
                  value={newMeetingMat.group || 'ostalo'}
                  onChange={(e) =>
                    setNewMeetingMat({ ...newMeetingMat, group: e.target.value as Material['group'] })
                  }
                >
                  {Object.entries(MATERIAL_GROUP_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <button type="button" onClick={addMeetingMaterial} className="btn btn-secondary sm:col-span-2">
                  <HiPlus className="w-4 h-4" /> Dodaj
                </button>
              </div>
              {form.materials.length > 0 && (
                <ul className="space-y-1.5">
                  {form.materials.map((m, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-xl px-3 py-2"
                    >
                      <span>
                        <span className="badge badge-wood mr-2">
                          {MATERIAL_GROUP_LABELS[m.group || 'ostalo']}
                        </span>
                        {m.quantity !== undefined && <strong>{m.quantity} </strong>}
                        {m.unit && <span className="text-[var(--text-muted)]">{m.unit} </span>}
                        {m.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateForm('materials', form.materials.filter((_, idx) => idx !== i))}
                        className="p-1 text-[#B43E32]"
                      >
                        <HiTrash className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Attachments */}
            <div>
              <label className="label">Prilozi sastanka (mape, šeme, PDF)</label>
              <AttachmentUploader
                existingAttachments={existingAttachments}
                pendingFiles={pendingFiles}
                onAddPendingFiles={onAddPendingFiles}
                onRemovePendingFile={onRemovePendingFile}
                onUploadFile={onUploadFile}
                onDeleteExisting={onDeleteExistingAttachment}
                uploading={uploadingAttachment}
              />
            </div>

            <div>
              <label className="label">Vidljivost</label>
              <select
                className="input-field sm:w-auto"
                value={form.visibility}
                onChange={(e) => updateForm('visibility', e.target.value as MeetingVisibility)}
              >
                <option value="PUBLIC">Javno — dostupno svim vođama nakon objave</option>
                <option value="PRIVATE">Privatno — vidljivo samo meni</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setTab('timeline')}
            className="btn btn-primary w-full py-3"
          >
            Nastavi na tok sastanka →
          </button>
        </div>
      )}

      {/* TAB 2: Timeline Builder */}
      {tab === 'timeline' && (
        <div className="space-y-5 animate-fade-up">
          {items.length === 0 && (
            <div className="card p-8 text-center border-dashed border-[var(--border-strong)]">
              <span className="text-4xl inline-block mb-2">🪵</span>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Tok sastanka je trenutno prazan
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Dodaj otvaranje, aktivnosti iz biblioteke, pauzu ili završnu reč.
              </p>
            </div>
          )}

          {/* Items list */}
          <div className="space-y-3">
            {items.map((item, idx) => {
              const meta = MEETING_ITEM_META[item.type] || MEETING_ITEM_META.CUSTOM;
              const startOffset = cumulativeMinutes;
              cumulativeMinutes += Number(item.durationMinutes) || 0;
              const isEditing = editingItemId === item.id;
              const linked = item.activityId ? activityMap[item.activityId] : null;

              return (
                <div
                  key={item.id}
                  className={`card border-l-4 ${meta.borderClass} ${meta.bgClass} p-4 transition-all`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 text-center min-w-[54px]">
                      <div className="w-8 h-8 mx-auto rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] flex items-center justify-center text-xs font-bold text-[var(--text-primary)]">
                        {idx + 1}
                      </div>
                      <span className="text-[10px] font-mono text-[var(--text-muted)] block mt-1">
                        {formatClockOffset(startOffset)}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          {meta.icon} {meta.label}
                        </span>
                        {linked && linked.status === 'PUBLISHED' && (
                          <span className="badge badge-forest text-[10px]">Iz biblioteke</span>
                        )}
                        {linked && linked.status === 'PENDING_REVIEW' && (
                          <span className="badge badge-amber text-[10px]">⏳ Poslato na pregled adminu</span>
                        )}
                        {linked && linked.status === 'DRAFT' && (
                          <span className="badge badge-gray text-[10px]">Nacrt u biblioteci</span>
                        )}
                        {item.localActivityData && !item.activityId && (
                          <>
                            <span className="badge badge-wood text-[10px]">Lokalna</span>
                            <button
                              type="button"
                              disabled={promotingItemId === item.id}
                              onClick={() => handlePromoteLocalActivity(item)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--forest-700)] hover:underline cursor-pointer"
                              title="Kreiraj u biblioteci i pošalji na pregled adminu"
                            >
                              <HiPaperAirplane className="w-3 h-3 rotate-90" />
                              {promotingItemId === item.id
                                ? 'Šaljem...'
                                : 'Pošalji na pregled adminu'}
                            </button>
                          </>
                        )}
                      </div>

                      {!isEditing ? (
                        <>
                          <h4 className="font-display text-base font-bold text-[var(--text-primary)]">
                            {item.title}
                          </h4>
                          {item.description && (
                            <p className="text-xs text-[var(--text-secondary)] mt-0.5 line-clamp-2">
                              {item.description}
                            </p>
                          )}
                          {item.notes && (
                            <p className="text-xs italic text-[var(--wood-700)] mt-1">
                              📝 {item.notes}
                            </p>
                          )}
                        </>
                      ) : (
                        <div className="space-y-3 mt-2 bg-[var(--bg-surface)] p-4 rounded-xl border border-[var(--border-subtle)]">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="sm:col-span-2">
                              <label className="label text-xs">Naziv stavke</label>
                              <input
                                type="text"
                                className="input-field py-2 text-sm"
                                value={item.title}
                                onChange={(e) => updateItem(item.id, { title: e.target.value })}
                              />
                            </div>
                            <div>
                              <label className="label text-xs">Trajanje (min)</label>
                              <input
                                type="number"
                                className="input-field py-2 text-sm"
                                min={1}
                                max={1440}
                                value={item.durationMinutes}
                                onChange={(e) =>
                                  updateItem(item.id, {
                                    durationMinutes: Math.max(1, Number(e.target.value)),
                                  })
                                }
                              />
                            </div>
                          </div>
                          <div>
                            <label className="label text-xs">Napomena za vođu (opciono)</label>
                            <input
                              type="text"
                              className="input-field py-2 text-sm"
                              placeholder="npr. Podeliti ih u 2 patrole pre starta"
                              value={item.notes || ''}
                              onChange={(e) => updateItem(item.id, { notes: e.target.value })}
                            />
                          </div>
                          {/* Item-specific extra material */}
                          <div>
                            <label className="label text-xs">Dodatni materijal za ovu stavku</label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                className="input-field py-1.5 text-xs flex-1"
                                placeholder="Naziv materijala"
                                value={itemMatInput.name}
                                onChange={(e) =>
                                  setItemMatInput({ ...itemMatInput, name: e.target.value })
                                }
                              />
                              <button
                                type="button"
                                className="btn btn-secondary py-1.5 px-3 text-xs"
                                onClick={() => {
                                  if (!itemMatInput.name.trim()) return;
                                  updateItem(item.id, {
                                    materials: [
                                      ...(item.materials || []),
                                      { name: itemMatInput.name.trim(), group: 'pribor' },
                                    ],
                                  });
                                  setItemMatInput({ name: '', quantity: undefined, unit: '', group: 'pribor' });
                                }}
                              >
                                + Dodaj
                              </button>
                            </div>
                            {item.materials && item.materials.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {item.materials.map((m, mi) => (
                                  <span key={mi} className="badge badge-wood">
                                    {m.name}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateItem(item.id, {
                                          materials: item.materials.filter((_, k) => k !== mi),
                                        })
                                      }
                                      className="ml-1 hover:text-[#B43E32]"
                                    >
                                      <HiX className="w-3 h-3" />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => setEditingItemId(null)}
                              className="btn btn-primary py-1.5 px-4 text-xs"
                            >
                              Završi izmenu
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 flex-shrink-0">
                      <span className="text-xs font-bold text-[var(--text-secondary)] sm:mr-2 whitespace-nowrap">
                        {item.durationMinutes} min
                      </span>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => moveItem(idx, 'up')}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg hover:bg-[var(--bg-surface)] disabled:opacity-30"
                          title="Pomeri gore"
                        >
                          <HiArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(idx, 'down')}
                          disabled={idx === items.length - 1}
                          className="p-1.5 rounded-lg hover:bg-[var(--bg-surface)] disabled:opacity-30"
                          title="Pomeri dole"
                        >
                          <HiArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingItemId(isEditing ? null : item.id)}
                          className="p-1.5 rounded-lg hover:bg-[var(--bg-surface)]"
                          title="Izmeni stavku"
                        >
                          <HiPencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateItem(item)}
                          className="p-1.5 rounded-lg hover:bg-[var(--bg-surface)]"
                          title="Dupliraj stavku"
                        >
                          <HiDuplicate className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item)}
                          className="p-1.5 rounded-lg text-[#B43E32] hover:bg-[#FCECEB] dark:hover:bg-[#3A1D1B]"
                          title="Ukloni stavku"
                        >
                          <HiTrash className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add Item Bar */}
          {!showAddPanel ? (
            <button
              type="button"
              onClick={() => setShowAddPanel(true)}
              className="w-full py-4 rounded-2xl border-2 border-dashed border-[var(--border-strong)] text-sm font-semibold text-[var(--text-secondary)] hover:border-[var(--forest-500)] hover:text-[var(--forest-700)] hover:bg-[var(--forest-100)]/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <HiPlus className="w-5 h-5" /> Dodaj stavku u sastanak
            </button>
          ) : (
            <div className="card border-2 border-[var(--forest-500)] p-5 space-y-4 animate-fade-up">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Dodaj stavku
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddPanel(false);
                    setShowLibrary(false);
                    setShowNewActivityModal(false);
                  }}
                  className="p-1 rounded-lg hover:bg-[var(--bg-surface-muted)]"
                >
                  <HiX className="w-5 h-5" />
                </button>
              </div>

              {!showLibrary && !showNewActivityModal && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {ITEM_TYPE_ORDER.map((type) => {
                    const meta = MEETING_ITEM_META[type];
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          if (type === 'ACTIVITY') setShowLibrary(true);
                          else addSimpleItem(type);
                        }}
                        className="flex flex-col items-center gap-1.5 p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--forest-500)] hover:bg-[var(--forest-100)]/50 transition-all cursor-pointer"
                      >
                        <span className="text-2xl">{meta.icon}</span>
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          {meta.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Activity Library Picker */}
              {showLibrary && !showNewActivityModal && (
                <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-[var(--text-primary)]">
                      Izaberi aktivnost iz biblioteke
                    </h4>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowNewActivityModal(true)}
                        className="btn btn-amber py-1.5 px-3 text-xs"
                      >
                        <HiPlus className="w-3.5 h-3.5" /> Kreiraj novu
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowLibrary(false)}
                        className="btn btn-ghost py-1.5 px-2.5 text-xs"
                      >
                        Nazad
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                      <input
                        type="text"
                        className="input-field pl-9 py-2 text-sm"
                        placeholder="Pretraži aktivnosti..."
                        value={libSearch}
                        onChange={(e) => setLibSearch(e.target.value)}
                      />
                    </div>
                    <select
                      className="input-field py-2 text-sm sm:w-44"
                      value={libCategory}
                      onChange={(e) => setLibCategory(e.target.value as CategoryType | '')}
                    >
                      <option value="">Sve kategorije</option>
                      {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                  </div>

                  {libLoading ? (
                    <p className="text-sm text-[var(--text-muted)] text-center py-6">
                      Učitavam biblioteku...
                    </p>
                  ) : filteredLib.length === 0 ? (
                    <p className="text-sm text-[var(--text-muted)] text-center py-6">
                      Nema aktivnosti za ovu pretragu. Možeš odmah kreirati novu!
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {filteredLib.map((act) => (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => addFromLibrary(act)}
                          className="w-full text-left p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 hover:border-[var(--forest-500)] hover:bg-[var(--forest-100)]/45 transition-all cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-[var(--text-primary)]">
                              {CATEGORY_ICONS[act.category]} {act.title}
                            </span>
                            <span className="badge badge-gray">{act.durationMinutes} min</span>
                          </div>
                          <p className="text-xs text-[var(--text-muted)] mt-0.5 line-clamp-1">
                            {act.shortDescription}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Inline New Activity Creator */}
              {showNewActivityModal && (
                <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-[var(--text-primary)]">
                      Nova aktivnost u sastanku
                    </h4>
                    <button
                      type="button"
                      onClick={() => setShowNewActivityModal(false)}
                      className="btn btn-ghost py-1 px-2 text-xs"
                    >
                      Nazad na biblioteku
                    </button>
                  </div>
                  <input
                    type="text"
                    className="input-field text-sm"
                    placeholder="Naziv aktivnosti *"
                    value={newAct.title}
                    onChange={(e) => setNewAct({ ...newAct, title: e.target.value })}
                  />
                  <input
                    type="text"
                    className="input-field text-sm"
                    placeholder="Kratak opis"
                    value={newAct.shortDescription}
                    onChange={(e) => setNewAct({ ...newAct, shortDescription: e.target.value })}
                  />
                  <textarea
                    className="input-field text-sm"
                    rows={2}
                    placeholder="Opis i pravila"
                    value={newAct.description}
                    onChange={(e) => setNewAct({ ...newAct, description: e.target.value })}
                  />
                  <textarea
                    className="input-field text-sm"
                    rows={2}
                    placeholder="Uputstva korak po korak"
                    value={newAct.instructions}
                    onChange={(e) => setNewAct({ ...newAct, instructions: e.target.value })}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="label text-xs">Trajanje (min)</label>
                      <input
                        type="number"
                        className="input-field text-sm"
                        min={1}
                        value={newAct.durationMinutes}
                        onChange={(e) =>
                          setNewAct({ ...newAct, durationMinutes: Number(e.target.value) })
                        }
                      />
                    </div>
                    <div>
                      <label className="label text-xs">Kategorija</label>
                      <select
                        className="input-field text-sm"
                        value={newAct.category || form.category}
                        onChange={(e) =>
                          setNewAct({ ...newAct, category: e.target.value as CategoryType })
                        }
                      >
                        {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>{v}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label text-xs">Dodaj materijal</label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          className="input-field text-sm flex-1"
                          placeholder="npr. Kanap"
                          value={newActMat.name}
                          onChange={(e) => setNewActMat({ ...newActMat, name: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (!newActMat.name.trim()) return;
                              setNewAct({
                                ...newAct,
                                materials: [
                                  ...newAct.materials,
                                  { name: newActMat.name.trim(), group: 'oprema' },
                                ],
                              });
                              setNewActMat({ name: '', quantity: undefined, unit: '', group: 'oprema' });
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!newActMat.name.trim()) return;
                            setNewAct({
                              ...newAct,
                              materials: [...newAct.materials, { name: newActMat.name.trim(), group: 'oprema' }],
                            });
                            setNewActMat({ name: '', quantity: undefined, unit: '', group: 'oprema' });
                          }}
                          className="btn btn-secondary px-3 text-xs"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                  {newAct.materials.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {newAct.materials.map((m, i) => (
                        <span key={i} className="badge badge-wood">
                          {m.name}
                          <button
                            type="button"
                            onClick={() =>
                              setNewAct({
                                ...newAct,
                                materials: newAct.materials.filter((_, k) => k !== i),
                              })
                            }
                            className="ml-1"
                          >
                            <HiX className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* 3-way publication choice to eliminate duplicate bureaucracy */}
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-bold text-[var(--text-secondary)]">
                      Gde sačuvati ovu aktivnost? (automatski nasleđuje uzrast {form.ageMin}–{form.ageMax} god i lokaciju iz sastanka)
                    </p>
                    <label
                      className={`flex items-start gap-3 cursor-pointer rounded-xl p-3 border transition-all ${
                        newAct.libraryMode === 'submit_for_review'
                          ? 'bg-[var(--forest-100)]/80 border-[var(--forest-500)]'
                          : 'bg-[var(--bg-canvas)]/60 border-[var(--border-subtle)] hover:border-[var(--forest-400)]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="inline-activity-mode"
                        className="mt-1 accent-[var(--forest-700)]"
                        checked={newAct.libraryMode === 'submit_for_review'}
                        onChange={() => setNewAct({ ...newAct, libraryMode: 'submit_for_review' })}
                      />
                      <div className="text-xs">
                        <span className="font-bold text-[var(--forest-700)] block">
                          Dodaj u biblioteku i odmah pošalji na pregled adminu (preporučeno)
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          Bez duplog unosa — aktivnost se odmah ubacuje u sastanak i prosleđuje adminu za objavu u javnoj biblioteci.
                        </span>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-3 cursor-pointer rounded-xl p-3 border transition-all ${
                        newAct.libraryMode === 'draft'
                          ? 'bg-[var(--amber-100)]/60 border-[var(--amber-500)]'
                          : 'bg-[var(--bg-canvas)]/60 border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="inline-activity-mode"
                        className="mt-1 accent-[var(--amber-600)]"
                        checked={newAct.libraryMode === 'draft'}
                        onChange={() => setNewAct({ ...newAct, libraryMode: 'draft' })}
                      />
                      <div className="text-xs">
                        <span className="font-bold text-[var(--text-primary)] block">
                          Sačuvaj u biblioteku kao nacrt
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          Biće u tvom dnevniku za kasniju doradu pre slanja adminu.
                        </span>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-3 cursor-pointer rounded-xl p-3 border transition-all ${
                        newAct.libraryMode === 'local'
                          ? 'bg-[var(--wood-100)]/70 border-[var(--wood-500)]'
                          : 'bg-[var(--bg-canvas)]/60 border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="inline-activity-mode"
                        className="mt-1 accent-[var(--wood-600)]"
                        checked={newAct.libraryMode === 'local'}
                        onChange={() => setNewAct({ ...newAct, libraryMode: 'local' })}
                      />
                      <div className="text-xs">
                        <span className="font-bold text-[var(--text-primary)] block">
                          Zadrži samo lokalno u ovom sastanku
                        </span>
                        <span className="text-[var(--text-secondary)]">
                          Ne dodaje se u biblioteku (kasnije je i dalje možeš jednim klikom poslati na pregled).
                        </span>
                      </div>
                    </label>
                  </div>

                  <button
                    type="button"
                    disabled={creatingAct}
                    onClick={handleCreateInlineActivity}
                    className="btn btn-primary w-full"
                  >
                    {creatingAct
                      ? 'Čuvanje...'
                      : newAct.libraryMode === 'submit_for_review'
                      ? 'Ubaci u sastanak i pošalji na pregled adminu'
                      : 'Ubaci aktivnost u tok sastanka'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Live Aggregated Materials Preview */}
          {aggregatedMaterials.length > 0 && (
            <div className="card p-5 bg-[var(--wood-100)]/45 border-[var(--wood-200)]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--wood-700)] mb-2">
                📦 Automatski objedinjeni materijali ({aggregatedMaterials.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {aggregatedMaterials.map((m, i) => (
                  <span key={i} className="badge bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]">
                    {m.quantity !== undefined ? `${m.quantity} ` : ''}
                    {m.unit ? `${m.unit} ` : ''}
                    {m.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Save Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => handleSubmit('DRAFT')}
          disabled={saving}
          className="btn btn-secondary flex-1 py-3"
        >
          {saving ? 'Čuvanje...' : 'Sačuvaj kao nacrt'}
        </button>
        <button
          type="button"
          onClick={() => handleSubmit('PENDING_REVIEW')}
          disabled={saving}
          className="btn btn-primary flex-1 py-3"
        >
          {saving ? 'Slanje...' : 'Pošalji na objavljivanje'}
        </button>
      </div>
    </div>
  );
}
