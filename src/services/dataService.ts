import { initialSiteData } from '../data/initialData';
import { getAuthHeaders, getAuthToken, setLocalAdminSession } from './authService';
import {
  SiteData,
  HeroContent,
  AboutContent,
  Modality,
  GalleryPhoto,
  VideoItem,
  Testimonial,
  OperatingHours,
  ContactInfo,
} from '../types';

const LOCAL_STORAGE_KEY = 'evolution_fitness_site_data_v2';
const LEGACY_V1_KEY = 'evolution_fitness_site_data_v1';
const LEGACY_BASE_KEY = 'evolution_fitness_site_data';
const PHOTOS_BACKUP_KEY = 'evolution_fitness_photos_backup';

let memoryCache: SiteData | null = null;
let cachedSiteContentId: string | null = null;

// Native IndexedDB Helper for resilient client storage
function getIndexedDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open('evolution_fitness_storage', 1);
      request.onupgradeneeded = (e) => {
        const idb = (e.target as IDBOpenDBRequest).result;
        if (!idb.objectStoreNames.contains('keyval')) {
          idb.createObjectStore('keyval');
        }
      };
      request.onsuccess = (e) => {
        resolve((e.target as IDBOpenDBRequest).result);
      };
      request.onerror = () => {
        resolve(null);
      };
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const idb = await getIndexedDB();
  if (!idb) return null;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction('keyval', 'readonly');
      const store = tx.objectStore('keyval');
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const idb = await getIndexedDB();
  if (!idb) return;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction('keyval', 'readwrite');
      const store = tx.objectStore('keyval');
      store.put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

// Deep recovery function: checks legacy and backup storage locations for existing photos
function extractPhotosFromAnywhere(): GalleryPhoto[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }

  const candidateKeys = [
    PHOTOS_BACKUP_KEY,
    'evolution_fitness_photos',
    'evolution_photos',
    'photos',
    'gallery',
    LOCAL_STORAGE_KEY,
    LEGACY_V1_KEY,
    LEGACY_BASE_KEY,
    'evolution_site_data',
  ];

  for (const key of candidateKeys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.imageUrl) {
          return parsed;
        }
        if (Array.isArray(parsed?.gallery) && parsed.gallery.length > 0) {
          return parsed.gallery;
        }
        if (Array.isArray(parsed?.photos) && parsed.photos.length > 0) {
          return parsed.photos;
        }
      }
    } catch {}
  }

  return [];
}

function safeSetLocalStorage(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    console.warn(`[storage] localStorage quota exceeded when saving key "${key}". Keeping updates in memory and IndexedDB.`, err);
    return false;
  }
}

// Helper for local storage retrieval
export function getLocalData(): SiteData {
  if (memoryCache) {
    return memoryCache;
  }

  try {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (!raw) {
        raw = localStorage.getItem(LEGACY_V1_KEY) || localStorage.getItem(LEGACY_BASE_KEY);
      }
    } catch (readErr) {
      console.warn('Unable to read localStorage:', readErr);
    }

    if (!raw) {
      const recoveredPhotos = extractPhotosFromAnywhere();
      const initialWithRecovered: SiteData = {
        ...initialSiteData,
        gallery: recoveredPhotos.length > 0 ? recoveredPhotos : initialSiteData.gallery,
      };
      memoryCache = initialWithRecovered;
      safeSetLocalStorage(LOCAL_STORAGE_KEY, JSON.stringify(initialWithRecovered));
      return initialWithRecovered;
    }

    const parsed = JSON.parse(raw);

    // Auto-normalize legacy references to Academia Evolution Fitness
    if (parsed.contact && parsed.contact.studioName === 'Evolution Fitness Studio') {
      parsed.contact.studioName = 'Academia Evolution Fitness';
    }
    if (parsed.about && typeof parsed.about.story === 'string' && parsed.about.story.includes('Evolution Fitness Studio')) {
      parsed.about.story = parsed.about.story.replace(/Evolution Fitness Studio/g, 'Academia Evolution Fitness');
    }

    let resolvedGallery: GalleryPhoto[] = [];
    if (Array.isArray(parsed.gallery) && parsed.gallery.length > 0) {
      resolvedGallery = parsed.gallery;
    } else if (Array.isArray(parsed.photos) && parsed.photos.length > 0) {
      resolvedGallery = parsed.photos;
    } else {
      const recovered = extractPhotosFromAnywhere();
      resolvedGallery = recovered.length > 0 ? recovered : initialSiteData.gallery;
    }

    const merged: SiteData = {
      hero: { ...initialSiteData.hero, ...(parsed.hero || {}) },
      about: { ...initialSiteData.about, ...(parsed.about || {}) },
      modalities: parsed.modalities || initialSiteData.modalities,
      gallery: resolvedGallery,
      videos: parsed.videos || initialSiteData.videos,
      testimonials: parsed.testimonials || initialSiteData.testimonials,
      hours: parsed.hours || initialSiteData.hours,
      contact: { ...initialSiteData.contact, ...(parsed.contact || {}) },
    };

    memoryCache = merged;
    return merged;
  } catch (e) {
    console.warn('Notice reading localStorage, checking fallback for photos:', e);
    const recoveredPhotos = extractPhotosFromAnywhere();
    const fallback: SiteData = {
      ...initialSiteData,
      gallery: recoveredPhotos.length > 0 ? recoveredPhotos : initialSiteData.gallery,
    };
    memoryCache = fallback;
    return fallback;
  }
}
export const getInitialOrStoredData = getLocalData;

function saveLocalData(data: SiteData) {
  memoryCache = data;
  safeSetLocalStorage(LOCAL_STORAGE_KEY, JSON.stringify(data));

  if (Array.isArray(data.gallery) && data.gallery.length > 0) {
    try {
      localStorage.setItem(PHOTOS_BACKUP_KEY, JSON.stringify(data.gallery));
    } catch {}
    idbSet('site_gallery', data.gallery).catch(() => {});
  }

  window.dispatchEvent(new CustomEvent('evolution_data_updated', { detail: data }));
}

// Normalize remote content payload to robust SiteData
function normalizeSiteContent(rawContent: Record<string, unknown> | null | undefined): SiteData {
  if (!rawContent || Object.keys(rawContent).length === 0) {
    return initialSiteData;
  }

  const galleryData =
    (Array.isArray(rawContent.gallery) && rawContent.gallery.length > 0)
      ? (rawContent.gallery as GalleryPhoto[])
      : (Array.isArray(rawContent.photos) && rawContent.photos.length > 0)
      ? (rawContent.photos as GalleryPhoto[])
      : (getLocalData().gallery.length > 0 ? getLocalData().gallery : initialSiteData.gallery);

  return {
    hero: { ...initialSiteData.hero, ...((rawContent.hero as object) || {}) },
    about: { ...initialSiteData.about, ...((rawContent.about as object) || {}) },
    modalities: (rawContent.modalities as Modality[]) || initialSiteData.modalities,
    gallery: galleryData,
    videos: (rawContent.videos as VideoItem[]) || initialSiteData.videos,
    testimonials: (rawContent.testimonials as Testimonial[]) || initialSiteData.testimonials,
    hours: (rawContent.hours as OperatingHours[]) || initialSiteData.hours,
    contact: { ...initialSiteData.contact, ...((rawContent.contact as object) || {}) },
  };
}

// Fetch site_content from internal API (/api/site-content)
async function fetchRemoteSiteData(): Promise<{ id: string; content: SiteData } | null> {
  try {
    const response = await fetch('/api/site-content', {
      credentials: 'include',
    });
    if (!response.ok) {
      console.warn('[Site Content] Falha HTTP ao consultar conteúdo:', response.status);
      return null;
    }

    const data = await response.json();
    if (!data.success || !data.content) {
      return null;
    }

    cachedSiteContentId = data.id || null;
    const normalized = normalizeSiteContent(data.content);
    return { id: data.id || 'remote', content: normalized };
  } catch (err) {
    console.warn('[Site Content] Erro ao carregar dados do servidor:', err);
    return null;
  }
}

// Subscribe to site data changes with local events and periodic background sync
export function subscribeToSiteData(callback: (data: SiteData) => void): () => void {
  // 1. Hidratação imediata com dados locais
  callback(getLocalData());

  // 2. Hidratação assíncrona do IndexedDB para fotos pesadas
  idbGet<GalleryPhoto[]>('site_gallery').then((idbPhotos) => {
    if (idbPhotos && Array.isArray(idbPhotos) && idbPhotos.length > 0) {
      const current = getLocalData();
      if (!current.gallery || current.gallery.length === 0) {
        const merged: SiteData = { ...current, gallery: idbPhotos };
        memoryCache = merged;
        try {
          localStorage.setItem(PHOTOS_BACKUP_KEY, JSON.stringify(idbPhotos));
        } catch {}
        callback(merged);
      }
    }
  }).catch(() => {});

  // 3. Consulta inicial à API interna do servidor
  fetchRemoteSiteData().then((result) => {
    if (result) {
      saveLocalData(result.content);
      callback(result.content);
    }
  });

  // 4. Polling periódico suave para sincronização entre abas/usuários
  const intervalId = setInterval(() => {
    fetchRemoteSiteData().then((result) => {
      if (result) {
        saveLocalData(result.content);
        callback(result.content);
      }
    });
  }, 25000);

  // 5. Escuta de eventos locais de atualização
  const handleUpdate = (e: Event) => {
    const customEvent = e as CustomEvent<SiteData>;
    callback(customEvent.detail || getLocalData());
  };

  const handleStorage = (e: StorageEvent) => {
    if (e.key === LOCAL_STORAGE_KEY) {
      callback(getLocalData());
    }
  };

  window.addEventListener('evolution_data_updated', handleUpdate);
  window.addEventListener('storage', handleStorage);

  return () => {
    clearInterval(intervalId);
    window.removeEventListener('evolution_data_updated', handleUpdate);
    window.removeEventListener('storage', handleStorage);
  };
}

// Generic updater for site content via PUT /api/site-content
async function updateSiteDataField<K extends keyof SiteData>(field: K, value: SiteData[K]): Promise<void> {
  const current = getLocalData();
  const updated: SiteData = {
    ...current,
    [field]: value,
  };

  try {
    const response = await fetch('/api/site-content', {
      method: 'PUT',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({
        content: updated,
      }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.success) {
      if (response.status === 401) {
        setLocalAdminSession(null, null);
      }
      const errorMsg = data.error || 'Erro ao persistir dados no servidor.';
      throw new Error(errorMsg);
    }

    // A gravação local só é permitida após o Supabase confirmar a gravação remota com sucesso
    const confirmedContent = (data.content as SiteData) || updated;
    saveLocalData(confirmedContent);
  } catch (err: any) {
    console.error('[Site Content] Falha ao atualizar dados remotos:', err);
    throw err;
  }
}

// Specific update methods
export async function updateHero(hero: HeroContent): Promise<void> {
  await updateSiteDataField('hero', hero);
}

export async function updateAbout(about: AboutContent): Promise<void> {
  await updateSiteDataField('about', about);
}

export async function updateModalities(modalities: Modality[]): Promise<void> {
  await updateSiteDataField('modalities', modalities);
}

export async function updateGallery(gallery: GalleryPhoto[]): Promise<void> {
  await idbSet('site_gallery', gallery);

  try {
    localStorage.setItem(PHOTOS_BACKUP_KEY, JSON.stringify(gallery));
  } catch {}

  await updateSiteDataField('gallery', gallery);
}

export async function updateVideos(videos: VideoItem[]): Promise<void> {
  await updateSiteDataField('videos', videos);
}

export async function updateTestimonials(testimonials: Testimonial[]): Promise<void> {
  await updateSiteDataField('testimonials', testimonials);
}

export async function updateHours(hours: OperatingHours[]): Promise<void> {
  await updateSiteDataField('hours', hours);
}
export const updateOperatingHours = updateHours;

export async function updateContact(contact: ContactInfo): Promise<void> {
  await updateSiteDataField('contact', contact);
}
export const updateContactInfo = updateContact;

// Reset data to verified initial state
export async function resetToConfirmedData(): Promise<void> {
  try {
    const response = await fetch('/api/site-content', {
      method: 'PUT',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({
        content: initialSiteData,
      }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.success) {
      if (response.status === 401) {
        setLocalAdminSession(null, null);
      }
      throw new Error(data.error || 'Erro ao restaurar dados no servidor.');
    }

    saveLocalData(initialSiteData);
  } catch (err: any) {
    console.error('[Site Content] Falha ao restaurar dados padrão no servidor:', err);
    throw err;
  }
}

// Helper to downscale large photos for local fallback storage
function compressImageFile(file: File, maxDim = 1280, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    };
    img.src = url;
  });
}

// Upload helper for photos, cover images, or video files via internal API (/api/media/upload)
export async function uploadMediaFile(
  file: File,
  folder: 'gallery' | 'videos' | 'covers' | 'testimonials'
): Promise<string> {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);

    const token = getAuthToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch('/api/media/upload', {
      method: 'POST',
      headers,
      credentials: 'include',
      body: formData,
    });

    const data = await response.json().catch(() => ({}));

    if (response.ok && data.success && data.publicUrl) {
      return data.publicUrl;
    }

    throw new Error(data.error || 'Falha no upload para o servidor.');
  } catch (err: any) {
    console.warn('[Media Upload] Fallback local para arquivo:', err?.message);

    if (file.type.startsWith('image/')) {
      try {
        return await compressImageFile(file);
      } catch {}
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (e) => reject(e);
      reader.readAsDataURL(file);
    });
  }
}

// Helper to remove media file via internal API (/api/media)
export async function deleteMediaFile(publicUrlOrPath: string): Promise<void> {
  if (!publicUrlOrPath) return;

  try {
    await fetch('/api/media', {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include',
      body: JSON.stringify({
        publicUrl: publicUrlOrPath,
        path: publicUrlOrPath,
      }),
    });
  } catch (err) {
    console.warn('[Media Delete] Falha não impeditiva ao remover arquivo no servidor:', err);
  }
}
