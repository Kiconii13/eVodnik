/**
 * Servis za upravljanje prilozima (fajlovi, slike).
 *
 * 100% BESPLATNO (Firebase Spark plan — bez plaćenog Firebase Storage-a).
 * - Slike se automatski kompresuju na klijentu (Canvas → WebP/JPEG, max 1200px)
 *   tako da i fotografije sa telefona (3–8 MB) stanu u ~120–250 KB.
 * - PDF/DOC/DOCX/TXT fajlovi su ograničeni na 700 KB (limit Firestore dokumenta od 1 MiB).
 */
import {
  collection,
  doc,
  getDocs,
  query,
  where,
  addDoc,
  deleteDoc,
  updateDoc,
  increment,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import type { Attachment } from '../types';

const ATTACHMENTS_COLLECTION = 'attachments';

const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const ALLOWED_DOC_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
];
const ALLOWED_TYPES = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_DOC_TYPES];

const MAX_FILE_SIZE = 700 * 1024; // 700KB (base64 + metadata < 1MiB Firestore limit)
const MAX_IMAGE_SOURCE_SIZE = 12 * 1024 * 1024; // 12MB pre kompresije

export interface PreparedFileResult {
  name: string;
  dataUrl: string;
  contentType: string;
  size: number;
  originalSize: number;
  compressed: boolean;
}

export function validateFile(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return `Nedozvoljen tip fajla (${file.type || 'nepoznat'}). Dozvoljeni: PDF, DOC, DOCX, TXT, PNG, JPG, WEBP.`;
  }
  if (ALLOWED_IMAGE_TYPES.includes(file.type)) {
    if (file.size > MAX_IMAGE_SOURCE_SIZE) {
      return `Slika je prevelika (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maksimum pre kompresije je 12 MB.`;
    }
    return null;
  }
  if (file.size > MAX_FILE_SIZE) {
    return `Dokument je prevelik (${(file.size / 1024).toFixed(0)} KB). Maksimalna veličina za besplatni plan je 700 KB.`;
  }
  return null;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Greška pri čitanju fajla.'));
    reader.readAsDataURL(file);
  });
}

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Math.floor((b64.length * 3) / 4);
}

async function compressImageToDataUrl(file: File): Promise<{ dataUrl: string; contentType: string; size: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Nije moguće učitati sliku za kompresiju.'));
      el.src = objectUrl;
    });

    const maxDim = 1200;
    let { width, height } = img;
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas nije dostupan u pregledaču.');
    ctx.drawImage(img, 0, 0, width, height);

    const qualities = [0.78, 0.62, 0.48, 0.36];
    let bestDataUrl = '';
    let contentType = 'image/webp';

    for (const q of qualities) {
      let dataUrl = canvas.toDataURL('image/webp', q);
      if (!dataUrl.startsWith('data:image/webp')) {
        dataUrl = canvas.toDataURL('image/jpeg', q);
        contentType = 'image/jpeg';
      }
      bestDataUrl = dataUrl;
      if (estimateBase64Bytes(dataUrl) <= MAX_FILE_SIZE - 40 * 1024) {
        break;
      }
    }

    const finalSize = estimateBase64Bytes(bestDataUrl);
    if (finalSize > MAX_FILE_SIZE) {
      throw new Error(
        `Slika i nakon kompresije ima ${(finalSize / 1024).toFixed(0)} KB (limit 700 KB). Pokušaj sa manjom slikom.`
      );
    }

    return { dataUrl: bestDataUrl, contentType, size: finalSize };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function prepareFileForFirestore(file: File): Promise<PreparedFileResult> {
  const err = validateFile(file);
  if (err) throw new Error(err);

  if (ALLOWED_IMAGE_TYPES.includes(file.type)) {
    // Ako je mala slika (< 200KB) možemo je sačuvati direktno, inače automatski kompresujemo
    if (file.size <= 200 * 1024) {
      const dataUrl = await fileToBase64(file);
      return {
        name: file.name,
        dataUrl,
        contentType: file.type,
        size: file.size,
        originalSize: file.size,
        compressed: false,
      };
    }
    const compressed = await compressImageToDataUrl(file);
    const baseName = file.name.replace(/\.[^.]+$/, '');
    const ext = compressed.contentType === 'image/webp' ? 'webp' : 'jpg';
    return {
      name: `${baseName}.${ext}`,
      dataUrl: compressed.dataUrl,
      contentType: compressed.contentType,
      size: compressed.size,
      originalSize: file.size,
      compressed: true,
    };
  }

  const dataUrl = await fileToBase64(file);
  return {
    name: file.name,
    dataUrl,
    contentType: file.type,
    size: file.size,
    originalSize: file.size,
    compressed: false,
  };
}

export async function uploadFile(
  file: File,
  parentType: 'activity' | 'meeting',
  parentId: string,
  userId: string
): Promise<Attachment> {
  const prepared = await prepareFileForFirestore(file);
  const createdAt = new Date().toISOString();

  const attachmentData: Omit<Attachment, 'id'> = {
    name: prepared.name,
    dataUrl: prepared.dataUrl,
    contentType: prepared.contentType,
    size: prepared.size,
    uploadedBy: userId,
    createdAt,
    parentType,
    parentId,
  };

  const ref = await addDoc(collection(db, ATTACHMENTS_COLLECTION), attachmentData);

  // Ažuriraj brojač priloga na roditelju radi uštede čitanja na detail stranicama
  try {
    const parentCollection = parentType === 'activity' ? 'activities' : 'meetings';
    await updateDoc(doc(db, parentCollection, parentId), {
      attachmentCount: increment(1),
    });
  } catch {
    // Nebitan fallback za starija pravila/dokumente
  }

  return { id: ref.id, ...attachmentData };
}

export async function getAttachments(
  parentType: 'activity' | 'meeting',
  parentId: string
): Promise<Attachment[]> {
  const q = query(
    collection(db, ATTACHMENTS_COLLECTION),
    where('parentType', '==', parentType),
    where('parentId', '==', parentId)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Attachment));
}

export async function deleteAttachment(attachment: Attachment): Promise<void> {
  await deleteDoc(doc(db, ATTACHMENTS_COLLECTION, attachment.id));
  try {
    const parentCollection = attachment.parentType === 'activity' ? 'activities' : 'meetings';
    await updateDoc(doc(db, parentCollection, attachment.parentId), {
      attachmentCount: increment(-1),
    });
  } catch {
    // Nebitan fallback
  }
}

export function getFileIcon(contentType: string): string {
  if (contentType.includes('pdf')) return '📄';
  if (contentType.includes('word') || contentType.includes('document')) return '📝';
  if (contentType.includes('text')) return '📃';
  if (contentType.includes('image')) return '🖼️';
  return '📎';
}
