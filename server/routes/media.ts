import { randomUUID } from 'crypto';
import { Router } from 'express';
import {
  getServerSupabaseClient,
  isServerSupabaseConfigured,
  authenticateAdminRequest,
} from '../supabaseServer';

export const mediaRouter = Router();

const ALLOWED_FOLDERS = ['gallery', 'videos', 'covers', 'testimonials'] as const;
type AllowedFolder = typeof ALLOWED_FOLDERS[number];
const MAX_MEDIA_FILE_SIZE = 50 * 1024 * 1024; // 50MB

/**
 * POST /api/media/sign-upload
 * Endpoint administrativo que apenas autoriza um upload e devolve uma URL
 * assinada do Supabase Storage. O arquivo vai do navegador direto para o
 * Supabase, sem atravessar a função serverless da Vercel (que limita o
 * payload da requisição a cerca de 4,5MB).
 *
 * A URL é gerada com o token do administrador logado, portanto continua
 * sujeita às policies do bucket 'midia'. Nenhuma service_role ou chave nova
 * é exposta ao cliente.
 */
mediaRouter.post('/sign-upload', async (req, res) => {
  try {
    const auth = await authenticateAdminRequest(req);
    if (!auth) {
      return res.status(401).json({
        success: false,
        error: 'Acesso não autorizado. Por favor, faça login como administrador.',
      });
    }

    const { folder: folderParam, fileName, fileSize, contentType } = req.body || {};
    const folder = ALLOWED_FOLDERS.includes(folderParam as AllowedFolder)
      ? (folderParam as AllowedFolder)
      : null;

    if (!folder) {
      return res.status(400).json({
        success: false,
        error: 'Pasta de mídia inválida.',
      });
    }

    if (typeof fileName !== 'string' || !fileName.trim() || fileName.length > 180) {
      return res.status(400).json({
        success: false,
        error: 'Nome de arquivo inválido.',
      });
    }

    if (
      typeof fileSize !== 'number' ||
      !Number.isInteger(fileSize) ||
      fileSize <= 0 ||
      fileSize > MAX_MEDIA_FILE_SIZE
    ) {
      return res.status(400).json({
        success: false,
        error: 'O arquivo deve ter no máximo 50MB.',
      });
    }

    const normalizedContentType =
      typeof contentType === 'string' ? contentType.trim().toLowerCase() : '';
    const expectedTypePrefix = folder === 'videos' ? 'video/' : 'image/';
    if (!normalizedContentType.startsWith(expectedTypePrefix)) {
      return res.status(400).json({
        success: false,
        error:
          folder === 'videos'
            ? 'Selecione um arquivo de vídeo válido.'
            : 'Selecione um arquivo de imagem válido.',
      });
    }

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

    const safeName =
      fileName
        .split(/[\\/]/)
        .pop()
        ?.replace(/[^a-zA-Z0-9.-]/g, '_')
        .replace(/^\.+/, '') || 'arquivo';
    const storagePath = `${folder}/${Date.now()}_${randomUUID()}_${safeName}`;

    const { data, error } = await supabase.storage
      .from('midia')
      .createSignedUploadUrl(storagePath, { upsert: false });

    if (error || !data?.signedUrl) {
      console.error('[Server Media] Erro ao assinar upload para bucket midia:', error);
      return res.status(500).json({
        success: false,
        error: error?.message || 'Erro ao autorizar upload para o Supabase Storage.',
      });
    }

    const { data: publicUrlData } = supabase.storage
      .from('midia')
      .getPublicUrl(storagePath);

    return res.json({
      success: true,
      signedUrl: data.signedUrl,
      publicUrl: publicUrlData.publicUrl,
      path: storagePath,
    });
  } catch (err: any) {
    console.error('[Server Media] Exceção ao assinar upload de arquivo:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Erro interno ao autorizar upload de arquivo.',
    });
  }
});

/**
 * O upload antigo passava o arquivo inteiro pela função da Vercel e foi
 * desativado. Mantemos a rota apenas para recusar clientes desatualizados
 * sem aceitar nem processar o corpo da requisição.
 */
mediaRouter.post('/upload', async (req, res) => {
  const auth = await authenticateAdminRequest(req);
  if (!auth) {
    return res.status(401).json({
      success: false,
      error: 'Acesso não autorizado. Por favor, faça login como administrador.',
    });
  }

  return res.status(410).json({
    success: false,
    error: 'Upload desatualizado. Atualize a página e tente novamente.',
  });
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
