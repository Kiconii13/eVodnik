import { useState } from 'react';
import type {
  ActivityFormData,
  Attachment,
  Material,
  CategoryType,
  LocationType,
  PreparationLevel,
  ActivityVisibility,
} from '../../types';
import {
  CATEGORY_LABELS,
  LOCATION_LABELS,
  MATERIAL_GROUP_LABELS,
  PREP_LABELS,
  SCOUT_AGE_GROUPS,
} from '../../constants/scout';
import { AttachmentUploader } from '../../components/AttachmentUploader';
import { HiPlus, HiTrash, HiX } from 'react-icons/hi';

const defaultFormData: ActivityFormData = {
  title: '',
  shortDescription: '',
  description: '',
  instructions: '',
  ageMin: 11,
  ageMax: 14,
  recommendedParticipantsMin: 6,
  recommendedParticipantsMax: 24,
  durationMinutes: 20,
  locationType: 'outdoor_preferred',
  category: 'team_building',
  tags: [],
  outcomes: [],
  preparationLevel: 'minimal',
  estimatedCost: 0,
  safetyNotes: '',
  materials: [],
  visibility: 'PUBLIC',
};

interface Props {
  initialData?: ActivityFormData;
  onSubmit: (data: ActivityFormData, status: 'DRAFT' | 'PENDING_REVIEW') => Promise<void>;
  saving: boolean;
  existingAttachments?: Attachment[];
  pendingFiles?: File[];
  onAddPendingFiles?: (files: File[]) => void;
  onRemovePendingFile?: (index: number) => void;
  onUploadFile?: (file: File) => Promise<void>;
  onDeleteExistingAttachment?: (att: Attachment) => Promise<void>;
  uploadingAttachment?: boolean;
}

export function ActivityForm({
  initialData,
  onSubmit,
  saving,
  existingAttachments,
  pendingFiles,
  onAddPendingFiles,
  onRemovePendingFile,
  onUploadFile,
  onDeleteExistingAttachment,
  uploadingAttachment,
}: Props) {
  const [form, setForm] = useState<ActivityFormData>(initialData || defaultFormData);
  const [tagInput, setTagInput] = useState('');
  const [outcomeInput, setOutcomeInput] = useState('');
  const [newMaterial, setNewMaterial] = useState<Material>({
    name: '',
    quantity: undefined,
    unit: '',
    group: 'oprema',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  function update<K extends keyof ActivityFormData>(key: K, value: ActivityFormData[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  }

  function addTag() {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !form.tags.includes(tag)) {
      update('tags', [...form.tags, tag]);
      setTagInput('');
    }
  }

  function addOutcome() {
    const o = outcomeInput.trim();
    if (o && !form.outcomes.includes(o)) {
      update('outcomes', [...form.outcomes, o]);
      setOutcomeInput('');
    }
  }

  function addMaterial() {
    if (!newMaterial.name.trim()) return;
    update('materials', [
      ...form.materials,
      {
        name: newMaterial.name.trim(),
        quantity: newMaterial.quantity || undefined,
        unit: newMaterial.unit?.trim() || undefined,
        group: newMaterial.group || 'ostalo',
      },
    ]);
    setNewMaterial({ name: '', quantity: undefined, unit: '', group: newMaterial.group || 'oprema' });
  }

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = 'Naziv je obavezan.';
    if (!form.shortDescription.trim()) e.shortDescription = 'Kratak opis je obavezan.';
    if (!form.description.trim()) e.description = 'Detaljan opis je obavezan.';
    if (form.ageMin > form.ageMax) e.ageMax = 'Max uzrast mora biti veći ili jednak min.';
    if (form.recommendedParticipantsMin > form.recommendedParticipantsMax) {
      e.participantsMax = 'Max broj učesnika mora biti veći od min.';
    }
    if (form.durationMinutes <= 0) e.durationMinutes = 'Trajanje mora biti veće od 0.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSave(status: 'DRAFT' | 'PENDING_REVIEW') {
    if (!validate()) return;
    await onSubmit(form, status);
  }

  const inputClass = (key: string) =>
    `input-field ${errors[key] ? 'border-[#B43E32] focus:border-[#B43E32]' : ''}`;

  return (
    <div className="space-y-6">
      {/* Section 1: Basic Info */}
      <div className="card card-wood-top p-6 sm:p-8 space-y-5">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
          1. Osnovne informacije
        </h2>

        <div>
          <label className="label">Naziv aktivnosti *</label>
          <input
            type="text"
            className={inputClass('title')}
            value={form.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder="npr. Lov na šifru u šumi"
            maxLength={200}
          />
          {errors.title && <p className="text-xs text-[#B43E32] mt-1">{errors.title}</p>}
        </div>

        <div>
          <label className="label">Kratak opis *</label>
          <input
            type="text"
            className={inputClass('shortDescription')}
            value={form.shortDescription}
            onChange={(e) => update('shortDescription', e.target.value)}
            placeholder="Jedna rečenica koja se prikazuje na kartici..."
            maxLength={500}
          />
          {errors.shortDescription && (
            <p className="text-xs text-[#B43E32] mt-1">{errors.shortDescription}</p>
          )}
        </div>

        <div>
          <label className="label">Detaljan opis *</label>
          <textarea
            className={inputClass('description')}
            rows={4}
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            placeholder="Opiši tok, pravila, poentu i atmosferu aktivnosti..."
          />
          {errors.description && <p className="text-xs text-[#B43E32] mt-1">{errors.description}</p>}
        </div>

        <div>
          <label className="label">Korak po korak uputstva</label>
          <textarea
            className="input-field"
            rows={5}
            value={form.instructions}
            onChange={(e) => update('instructions', e.target.value)}
            placeholder={'1. Podelite vod u patrole...\n2. Sakrijte šifre...\n3. Proglasite pobednike...'}
          />
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Svaki novi red biće prikazan kao numerisan korak.
          </p>
        </div>
      </div>

      {/* Section 2: Field Parameters */}
      <div className="card p-6 sm:p-8 space-y-5">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
          2. Parametri za teren
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="label">Kategorija</label>
            <select
              className="input-field"
              value={form.category}
              onChange={(e) => update('category', e.target.value as CategoryType)}
            >
              {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Lokacija</label>
            <select
              className="input-field"
              value={form.locationType}
              onChange={(e) => update('locationType', e.target.value as LocationType)}
            >
              {Object.entries(LOCATION_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Nivo pripreme</label>
            <select
              className="input-field"
              value={form.preparationLevel}
              onChange={(e) => update('preparationLevel', e.target.value as PreparationLevel)}
            >
              {Object.entries(PREP_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Scout Age Group Quick Presets */}
        <div>
          <label className="label">Brzi izbor izviđačkog uzrasta</label>
          <div className="flex flex-wrap gap-2">
            {SCOUT_AGE_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  update('ageMin', g.ageMin);
                  update('ageMax', g.ageMax);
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
              className={inputClass('ageMin')}
              value={form.ageMin}
              onChange={(e) => update('ageMin', Number(e.target.value))}
              min={0}
            />
          </div>
          <div>
            <label className="label">Uzrast (do)</label>
            <input
              type="number"
              className={inputClass('ageMax')}
              value={form.ageMax}
              onChange={(e) => update('ageMax', Number(e.target.value))}
              min={0}
            />
            {errors.ageMax && <p className="text-xs text-[#B43E32] mt-1">{errors.ageMax}</p>}
          </div>
          <div>
            <label className="label">Učesnici (od)</label>
            <input
              type="number"
              className="input-field"
              value={form.recommendedParticipantsMin}
              onChange={(e) => update('recommendedParticipantsMin', Number(e.target.value))}
              min={1}
            />
          </div>
          <div>
            <label className="label">Učesnici (do)</label>
            <input
              type="number"
              className={inputClass('participantsMax')}
              value={form.recommendedParticipantsMax}
              onChange={(e) => update('recommendedParticipantsMax', Number(e.target.value))}
              min={1}
            />
            {errors.participantsMax && (
              <p className="text-xs text-[#B43E32] mt-1">{errors.participantsMax}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Trajanje (min) *</label>
            <input
              type="number"
              className={inputClass('durationMinutes')}
              value={form.durationMinutes}
              onChange={(e) => update('durationMinutes', Number(e.target.value))}
              min={1}
            />
            {errors.durationMinutes && (
              <p className="text-xs text-[#B43E32] mt-1">{errors.durationMinutes}</p>
            )}
          </div>
          <div>
            <label className="label">Procena troškova (RSD)</label>
            <input
              type="number"
              className="input-field"
              value={form.estimatedCost}
              onChange={(e) => update('estimatedCost', Number(e.target.value))}
              min={0}
            />
          </div>
        </div>
      </div>

      {/* Section 3: Tags, Outcomes, Materials */}
      <div className="card p-6 sm:p-8 space-y-5">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
          3. Ishodi, tagovi i materijali
        </h2>

        {/* Materials */}
        <div>
          <label className="label">Potrebni materijali</label>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 mb-3">
            <input
              type="text"
              className="input-field sm:col-span-4"
              placeholder="Naziv (npr. Konopac)"
              value={newMaterial.name}
              onChange={(e) => setNewMaterial({ ...newMaterial, name: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addMaterial();
                }
              }}
            />
            <input
              type="number"
              className="input-field sm:col-span-2"
              placeholder="Kol."
              min={0}
              value={newMaterial.quantity ?? ''}
              onChange={(e) =>
                setNewMaterial({
                  ...newMaterial,
                  quantity: e.target.value ? Number(e.target.value) : undefined,
                })
              }
            />
            <input
              type="text"
              className="input-field sm:col-span-2"
              placeholder="Jed. (kom)"
              value={newMaterial.unit || ''}
              onChange={(e) => setNewMaterial({ ...newMaterial, unit: e.target.value })}
            />
            <select
              className="input-field sm:col-span-2"
              value={newMaterial.group || 'ostalo'}
              onChange={(e) =>
                setNewMaterial({
                  ...newMaterial,
                  group: e.target.value as Material['group'],
                })
              }
            >
              {Object.entries(MATERIAL_GROUP_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <button type="button" onClick={addMaterial} className="btn btn-secondary sm:col-span-2">
              <HiPlus className="w-4 h-4" /> Dodaj
            </button>
          </div>
          {form.materials.length > 0 && (
            <ul className="space-y-2">
              {form.materials.map((m, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-xl px-3.5 py-2.5"
                >
                  <span>
                    <span className="badge badge-wood mr-2">
                      {MATERIAL_GROUP_LABELS[m.group || 'ostalo']}
                    </span>
                    {m.quantity !== undefined && <span className="font-semibold">{m.quantity} </span>}
                    {m.unit && <span className="text-[var(--text-muted)]">{m.unit} </span>}
                    <span>{m.name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => update('materials', form.materials.filter((_, idx) => idx !== i))}
                    className="p-1 text-[#B43E32] hover:bg-[#FCECEB] dark:hover:bg-[#3A1D1B] rounded-lg"
                    aria-label="Ukloni materijal"
                  >
                    <HiTrash className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Outcomes */}
        <div>
          <label className="label">Ishodi učenja</label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              className="input-field flex-1"
              value={outcomeInput}
              onChange={(e) => setOutcomeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addOutcome();
                }
              }}
              placeholder="npr. Vezivanje mrtvog čvora"
            />
            <button type="button" onClick={addOutcome} className="btn btn-secondary">
              Dodaj
            </button>
          </div>
          {form.outcomes.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {form.outcomes.map((o) => (
                <span key={o} className="badge badge-forest">
                  {o}
                  <button
                    type="button"
                    onClick={() => update('outcomes', form.outcomes.filter((x) => x !== o))}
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
              placeholder="npr. noćna-igra, čvorovi..."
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
                    onClick={() => update('tags', form.tags.filter((x) => x !== t))}
                    className="ml-1 hover:text-[#B43E32]"
                  >
                    <HiX className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Section 4: Safety, Attachments & Visibility */}
      <div className="card p-6 sm:p-8 space-y-5">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
          4. Bezbednost, prilozi i vidljivost
        </h2>

        <div>
          <label className="label">Sigurnosne napomene</label>
          <textarea
            className="input-field"
            rows={2}
            value={form.safetyNotes}
            onChange={(e) => update('safetyNotes', e.target.value)}
            placeholder="Granice terena, vremenski uslovi, potrebna oprema za prvu pomoć..."
          />
        </div>

        <div>
          <label className="label">Prilozi (slike, šeme, PDF)</label>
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
            onChange={(e) => update('visibility', e.target.value as ActivityVisibility)}
          >
            <option value="PUBLIC">Javno — dostupno svim izviđačima nakon objave</option>
            <option value="PRIVATE">Privatno — vidljivo samo meni</option>
          </select>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <button
          type="button"
          onClick={() => handleSave('DRAFT')}
          disabled={saving}
          className="btn btn-secondary flex-1 py-3"
        >
          {saving ? 'Čuvanje...' : 'Sačuvaj kao nacrt'}
        </button>
        <button
          type="button"
          onClick={() => handleSave('PENDING_REVIEW')}
          disabled={saving}
          className="btn btn-primary flex-1 py-3"
        >
          {saving ? 'Slanje...' : 'Pošalji na objavljivanje'}
        </button>
      </div>
    </div>
  );
}
