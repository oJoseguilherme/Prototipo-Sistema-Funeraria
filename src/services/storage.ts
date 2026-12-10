import type { AppData } from '../types';

const STORAGE_KEY = 'gestao_funeraria_app_data_v1';
const IDB_NAME = 'gestao_funeraria_files_db';
const IDB_STORE = 'attachments';
const IDB_VERSION = 1;

export function loadAppData(): AppData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AppData;
  } catch {
    return null;
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Erro ao salvar dados no LocalStorage:', err);
  }
}

export function clearAppData(): void {
  localStorage.removeItem(STORAGE_KEY);
}

function openAttachmentsDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(IDB_NAME, IDB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveAttachmentDataUrl(id: string, dataUrl: string): Promise<void> {
  try {
    const db = await openAttachmentsDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(dataUrl, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (err) {
    console.warn('IndexedDB indisponível ao salvar anexo:', err);
  }
}

export async function getAttachmentDataUrl(id: string): Promise<string | null> {
  try {
    const db = await openAttachmentsDB();
    const result = await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => resolve((req.result as string) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function deleteAttachmentDataUrl(id: string): Promise<void> {
  try {
    const db = await openAttachmentsDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * Cria uma imagem SVG estilizada de um documento físico digitalizado
 * para ilustrar anexos de contratos e declarações nos registros de exemplo.
 */
export function createSampleDocumentPreview(options: {
  title: string;
  subtitle: string;
  code: string;
  holderName: string;
  dateLabel: string;
  lines: string[];
  accent?: string;
}): string {
  const accent = options.accent ?? '#16324A';
  const escapeXml = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const detailLines = options.lines
    .slice(0, 6)
    .map(
      (line, idx) =>
        `<text x="64" y="${250 + idx * 34}" font-family="Georgia, serif" font-size="14" fill="#334155">${escapeXml(
          line
        )}</text>
         <line x1="64" y1="${260 + idx * 34}" x2="536" y2="${260 + idx * 34}" stroke="#E2E8F0" stroke-width="1"/>`
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="820" viewBox="0 0 600 820">
    <rect width="600" height="820" fill="#E9ECEF"/>
    <g transform="translate(24,20)">
      <rect width="552" height="780" rx="4" fill="#FCFBF7" stroke="#CBD5E1" stroke-width="1.5"/>
      <rect x="0" y="0" width="552" height="10" rx="2" fill="${accent}"/>
      <text x="40" y="54" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="700" letter-spacing="1.6" fill="#64748B">GESTÃO FUNERÁRIA — DOCUMENTO FÍSICO DIGITALIZADO</text>
      <text x="40" y="88" font-family="Georgia, serif" font-size="22" font-weight="700" fill="#0F172A">${escapeXml(options.title)}</text>
      <text x="40" y="112" font-family="Inter, Arial, sans-serif" font-size="13" fill="#475569">${escapeXml(options.subtitle)}</text>
      <line x1="40" y1="132" x2="512" y2="132" stroke="#CBD5E1" stroke-width="1.2"/>
      <rect x="40" y="150" width="472" height="62" rx="4" fill="#F1F5F9" stroke="#E2E8F0"/>
      <text x="56" y="175" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="600" fill="#64748B">REFERÊNCIA / IDENTIFICAÇÃO</text>
      <text x="56" y="198" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="700" fill="#0F172A">${escapeXml(options.code)} — ${escapeXml(options.holderName)}</text>
      <text x="496" y="198" text-anchor="end" font-family="Inter, Arial, sans-serif" font-size="12" fill="#475569">${escapeXml(options.dateLabel)}</text>
      ${detailLines}
      <text x="40" y="510" font-family="Georgia, serif" font-size="12" fill="#64748B">As partes declaram estar cientes das condições descritas neste documento físico,</text>
      <text x="40" y="530" font-family="Georgia, serif" font-size="12" fill="#64748B">assinado presencialmente e arquivado na administração da funerária.</text>
      <line x1="56" y1="640" x2="256" y2="640" stroke="#64748B" stroke-width="1.2"/>
      <path d="M 85 628 Q 112 605, 134 624 T 192 618 T 232 626" fill="none" stroke="#1E3A5F" stroke-width="2" stroke-linecap="round"/>
      <text x="156" y="660" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="11" fill="#475569">Contratante / Associado</text>
      <line x1="296" y1="640" x2="496" y2="640" stroke="#64748B" stroke-width="1.2"/>
      <path d="M 326 626 Q 355 608, 385 625 T 448 616" fill="none" stroke="#1E3A5F" stroke-width="2" stroke-linecap="round"/>
      <text x="396" y="660" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="11" fill="#475569">Administração — Gestão Funerária</text>
      <rect x="372" y="698" width="136" height="40" rx="3" fill="none" stroke="#166534" stroke-width="1.5" stroke-dasharray="4 2" transform="rotate(-4 440 718)"/>
      <text x="440" y="716" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="10" font-weight="700" fill="#166534" transform="rotate(-4 440 718)">ORIGINAL ASSINADO</text>
      <text x="440" y="730" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="9" fill="#166534" transform="rotate(-4 440 718)">ARQUIVO DIGITALIZADO</text>
    </g>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
