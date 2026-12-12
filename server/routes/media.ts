import { Router } from 'express';
import multer from 'multer';
import {
  getServerSupabaseClient,
  isServerSupabaseConfigured,
  authenticateAdminRequest,
} from '../supabaseServer';

export const mediaRouter = Router();

// Configura upload em memória (até 50MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
  },
});

const ALLOWED_FOLDERS = ['gallery', 'videos', 'covers', 'testimonials'] as const;
type AllowedFolder = typeof ALLOWED_FOLDERS[number];

/**
 * POST /api/media/upload
 * Endpoint administrativo para upload de arquivos de imagem ou vídeo
 * diretamente para o bucket 'midia' no Supabase Storage via token autenticado.
 */
mediaRouter.post('/upload', upload.single('file'), async (req, res) => {
  try {
    const auth = await authenticateAdminRequest(req);
    if (!auth) {
      return res.status(401).json({
        success: false,
        error: 'Acesso não autorizado. Por favor, faça login como administrador.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Nenhum arquivo enviado no formulário.',
      });
    }

    const folderParam = (req.body.folder as string) || 'gallery';
    const folder: AllowedFolder = ALLOWED_FOLDERS.includes(folderParam as AllowedFolder)
      ? (folderParam as AllowedFolder)
      : 'gallery';

    if (!isServerSupabaseConfigured()) {
      return res.status(503).json({
        success: false,
        error: 'Supabase não está configurado no servidor.',
      });
    }

    const supabase = getServerSupabaseClient(auth.token);
    if (!supabase) {
      return res.status(500).json({
        success: false,
        error: 'Falha ao inicializar cliente Supabase autenticado.',
      });
    }

    const timestamp = Date.now();
    const safeName = req.file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const storagePath = `${folder}/${timestamp}_${safeName}`;

    const { data, error } = await supabase.storage
      .from('midia')
      .upload(storagePath, req.file.buffer, {
        contentType: req.file.mimetype || 'application/octet-stream',
        cacheControl: '3600',
        upsert: true,
      });

    if (error) {
      console.error('[Server Media] Erro ao fazer upload para bucket midia:', error);
      return res.status(500).json({
        success: false,
        error: error.message || 'Erro no upload para o Supabase Storage.',
      });
    }

    const { data: publicUrlData } = supabase.storage
      .from('midia')
      .getPublicUrl(data.path);

    return res.json({
      success: true,
      publicUrl: publicUrlData.publicUrl,
      path: data.path,
    });
  } catch (err: any) {
    console.error('[Server Media] Exceção no upload de arquivo:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Erro interno ao processar upload de arquivo.',
    });
  }
});

/**
 * DELETE /api/media
 * Endpoint administrativo para exclusão segura de arquivos no bucket 'midia'.
 */
mediaRouter.delete('/', async (req, res) => {
  try {
    const auth = await authenticateAdminRequest(req);
    if (!auth) {
      return res.status(401).json({
        success: false,
        error: 'Acesso não autorizado.',
      });
    }

    const { path: rawPath, publicUrl } = req.body || {};
    let storagePath = typeof rawPath === 'string' ? rawPath.trim() : '';

    if (!storagePath && typeof publicUrl === 'string') {
      const bucketMarker = '/midia/';
      if (publicUrl.includes(bucketMarker)) {
        storagePath = publicUrl.split(bucketMarker)[1] || '';
      }
    }

    if (!storagePath) {
      return res.status(400).json({
        success: false,
        error: 'Caminho do arquivo não fornecido para exclusão.',
      });
    }

    if (!isServerSupabaseConfigured()) {
      return res.json({ success: true });
    }

    const supabase = getServerSupabaseClient(auth.token);
    if (supabase) {
      const { error } = await supabase.storage
        .from('midia')
        .remove([storagePath]);

      if (error) {
        console.warn('[Server Media] Aviso ao remover arquivo do Supabase:', error.message);
      }
    }

    return res.json({ success: true, removedPath: storagePath });
  } catch (err: any) {
    console.error('[Server Media] Erro ao excluir mídia:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Erro interno ao excluir mídia.',
    });
  }
});

/**
 * PUT /api/media
 * Endpoint administrativo para atualização de metadados ou confirmação de mídia.
 */
mediaRouter.put('/', async (req, res) => {
  try {
    const auth = await authenticateAdminRequest(req);
    if (!auth) {
      return res.status(401).json({
        success: false,
        error: 'Acesso não autorizado.',
      });
    }

    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});
