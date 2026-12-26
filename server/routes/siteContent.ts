import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import {
  getServerSupabaseClient,
  isServerSupabaseConfigured,
  authenticateAdminRequest,
} from '../supabaseServer';
import { initialSiteData } from '../../src/data/initialData';

export const siteContentRouter = Router();

const DATA_DIR = path.join(process.cwd(), 'server', 'data');
const DATA_FILE = path.join(DATA_DIR, 'site_content.json');

function loadLocalStoredContent(): Record<string, unknown> | null {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('[Server Content] Aviso ao ler arquivo local de conteúdo:', e);
  }
  return null;
}

function persistLocalStoredContent(content: Record<string, unknown>): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(content, null, 2), 'utf-8');
  } catch (e) {
    console.warn('[Server Content] Aviso ao persistir arquivo local de conteúdo:', e);
  }
}

let cachedSiteContentId: string | null = null;
// 2026-12-21: Glúteos retirado como modalidade separada (GAP já indica).
// Filtra da fonte servida mesmo se o registro no Supabase ainda o contiver;
// o próximo salvamento do admin persiste a lista sem ele.
function withoutGluteosModality(content: Record<string, unknown>): Record<string, unknown> {
  const modalities = content.modalities;
  if (!Array.isArray(modalities)) return content;
  return {
    ...content,
    modalities: modalities.filter(
      (m: any) => m && m.id !== 'gluteos' && m.name !== 'Glúteos'
    ),
  };
}
let cachedContent: Record<string, unknown> = withoutGluteosModality(
  loadLocalStoredContent() || (initialSiteData as unknown as Record<string, unknown>)
);
let lastFetchedAt = 0;
const CACHE_TTL_MS = 20000;

/**
 * GET /api/site-content
 * Endpoint público: busca o conteúdo institucional do site.
 * Prioriza dados do Supabase quando disponíveis; se offline ou se ocorrer timeout/abort,
 * serve o estado persistido localmente sem interrupção para os visitantes do site.
 */
siteContentRouter.get('/', async (_req, res) => {
  try {
    // Se o cache em memória está recente, responde imediatamente
    if (cachedContent && Date.now() - lastFetchedAt < CACHE_TTL_MS) {
      return res.json({
        success: true,
        id: cachedSiteContentId || 'cached',
        content: cachedContent,
        cached: true,
      });
    }

    if (!isServerSupabaseConfigured()) {
      return res.json({
        success: true,
        source: 'local_storage',
        content: cachedContent,
      });
    }

    const supabase = getServerSupabaseClient();
    if (!supabase) {
      return res.json({
        success: true,
        source: 'local_storage',
        content: cachedContent,
      });
    }

    try {
      const { data, error } = await supabase
        .from('site_content')
        .select('*')
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (error) {
        // Se for erro de permissão ou abort, usa o conteúdo local já carregado
        lastFetchedAt = Date.now();
        return res.json({
          success: true,
          source: 'local_resilience',
          content: cachedContent,
        });
      }

      if (!data) {
        // Registro ainda não existe no Supabase.
        lastFetchedAt = Date.now();
        return res.json({
          success: true,
          id: 'initial',
          content: cachedContent,
        });
      }

      cachedSiteContentId = data.id;
      let rawContent = (data.content as Record<string, unknown> | null) || {};

      // Mescla colunas explícitas que possam existir na tabela public.site_content
      const existingHero = (rawContent.hero as Record<string, unknown>) || {};
      const mergedHero: Record<string, unknown> = {
        ...((initialSiteData as any).hero || {}),
        ...existingHero,
      };

      if (data.botao_secundario !== undefined && data.botao_secundario !== null) {
        mergedHero.secondaryButtonText = data.botao_secundario;
      } else if (data.secondary_button_text !== undefined && data.secondary_button_text !== null) {
        mergedHero.secondaryButtonText = data.secondary_button_text;
      }

      if (data.botao_primario !== undefined && data.botao_primario !== null) {
        mergedHero.primaryButtonText = data.botao_primario;
      } else if (data.primary_button_text !== undefined && data.primary_button_text !== null) {
        mergedHero.primaryButtonText = data.primary_button_text;
      }

      if (data.titulo !== undefined && data.titulo !== null) {
        mergedHero.headline = data.titulo;
      } else if (data.headline !== undefined && data.headline !== null) {
        mergedHero.headline = data.headline;
      }

      if (data.subtitulo !== undefined && data.subtitulo !== null) {
        mergedHero.subtitle = data.subtitulo;
      } else if (data.subtitle !== undefined && data.subtitle !== null) {
        mergedHero.subtitle = data.subtitle;
      }

      if (data.imagem_url !== undefined && data.imagem_url !== null) {
        mergedHero.imageUrl = data.imagem_url;
      } else if (data.image_url !== undefined && data.image_url !== null) {
        mergedHero.imageUrl = data.image_url;
      }

      rawContent = withoutGluteosModality({
        ...initialSiteData,
        ...rawContent,
        hero: mergedHero,
      });

      cachedContent = rawContent;
      persistLocalStoredContent(rawContent);

      lastFetchedAt = Date.now();

      return res.json({
        success: true,
        id: data.id,
        content: cachedContent,
      });
    } catch (queryErr: any) {
      // Tolera AbortError ou falhas de rede sem quebrar a API
      lastFetchedAt = Date.now();
      return res.json({
        success: true,
        source: 'local_resilience',
        content: cachedContent,
      });
    }
  } catch (err: any) {
    return res.json({
      success: true,
      source: 'local_fallback',
      content: cachedContent,
    });
  }
});

/**
 * PUT /api/site-content
 * Endpoint administrativo: atualiza o conteúdo do site na tabela public.site_content do Supabase.
 * Requer autenticação do administrador.
 * 
 * Regras estritas de persistência:
 * 1. Autentica o administrador via JWT.
 * 2. Conecta ao Supabase com o token de acesso do administrador para respeitar a RLS.
 * 3. Executa a persistência (UPDATE ou INSERT) no Supabase mapeando colunas relacionais e JSONB.
 * 4. Verifica explicitamente a resposta e confirmação do Supabase.
 * 5. Se o Supabase falhar (42501, timeout, erro de rede, etc.), retorna erro HTTP 4xx/5xx. NUNCA retorna 200.
 * 6. Somente após confirmação positiva do Supabase:
 *    - Atualiza o cache em memória;
 *    - Atualiza a persistência local (fallback);
 *    - Retorna HTTP 200 com os dados confirmados.
 */
siteContentRouter.put('/', async (req, res) => {
  try {
    const auth = await authenticateAdminRequest(req);
    if (!auth) {
      return res.status(401).json({
        success: false,
        error: 'Acesso não autorizado. Por favor, faça login como administrador.',
      });
    }

    const { content: rawPutContent } = req.body || {};
    const content = rawPutContent && typeof rawPutContent === 'object'
      ? withoutGluteosModality(rawPutContent)
      : rawPutContent;
    if (!content || typeof content !== 'object' || Object.keys(content).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Objeto de conteúdo inválido ou não fornecido.',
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
        error: 'Falha ao inicializar o cliente Supabase autenticado.',
      });
    }

    let targetId = cachedSiteContentId;
    let existingRecord: Record<string, unknown> | null = null;

    // Se ainda não temos o ID do registro em cache, busca o ID e colunas do registro existente
    if (!targetId) {
      const { data: existing, error: selectError } = await supabase
        .from('site_content')
        .select('*')
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (selectError) {
        console.error('[Server Content] Erro ao consultar site_content no Supabase:', selectError);
        const statusCode = selectError.code === '42501' ? 403 : 500;
        return res.status(statusCode).json({
          success: false,
          error: selectError.message || 'Erro ao consultar registro no Supabase.',
          code: selectError.code,
        });
      }

      if (existing?.id) {
        targetId = existing.id;
        cachedSiteContentId = existing.id;
        existingRecord = existing;
      }
    } else if (!existingRecord) {
      // Se temos o targetId em cache mas não o registro de colunas
      const { data: existing } = await supabase
        .from('site_content')
        .select('*')
        .eq('id', targetId)
        .maybeSingle();
      if (existing) {
        existingRecord = existing;
      }
    }

    const nowIso = new Date().toISOString();
    const heroData = (content as any)?.hero || {};

    // Constrói payload dinâmico respeitando as colunas existentes na tabela
    const payloadToSave: Record<string, unknown> = {
      updated_at: nowIso,
    };

    // 1. Salva objeto JSON completo se a tabela possuir coluna 'content' ou for novo registro
    if (!existingRecord || 'content' in existingRecord) {
      payloadToSave.content = content;
    }

    // 2. Mapeamento para colunas explícitas do Hero (preservando o banco relacional)
    if (existingRecord) {
      if ('botao_secundario' in existingRecord && heroData.secondaryButtonText !== undefined) {
        payloadToSave.botao_secundario = heroData.secondaryButtonText;
      }
      if ('secondary_button_text' in existingRecord && heroData.secondaryButtonText !== undefined) {
        payloadToSave.secondary_button_text = heroData.secondaryButtonText;
      }
      if ('botao_primario' in existingRecord && heroData.primaryButtonText !== undefined) {
        payloadToSave.botao_primario = heroData.primaryButtonText;
      }
      if ('primary_button_text' in existingRecord && heroData.primaryButtonText !== undefined) {
        payloadToSave.primary_button_text = heroData.primaryButtonText;
      }
      if ('titulo' in existingRecord && heroData.headline !== undefined) {
        payloadToSave.titulo = heroData.headline;
      }
      if ('headline' in existingRecord && heroData.headline !== undefined) {
        payloadToSave.headline = heroData.headline;
      }
      if ('subtitulo' in existingRecord && heroData.subtitle !== undefined) {
        payloadToSave.subtitulo = heroData.subtitle;
      }
      if ('subtitle' in existingRecord && heroData.subtitle !== undefined) {
        payloadToSave.subtitle = heroData.subtitle;
      }
      if ('imagem_url' in existingRecord && heroData.imageUrl !== undefined) {
        payloadToSave.imagem_url = heroData.imageUrl;
      }
      if ('image_url' in existingRecord && heroData.imageUrl !== undefined) {
        payloadToSave.image_url = heroData.imageUrl;
      }
    } else {
      // Se não havia registro anterior no banco
      if (heroData.secondaryButtonText !== undefined) {
        payloadToSave.botao_secundario = heroData.secondaryButtonText;
      }
      if (heroData.primaryButtonText !== undefined) {
        payloadToSave.botao_primario = heroData.primaryButtonText;
      }
      if (heroData.headline !== undefined) {
        payloadToSave.titulo = heroData.headline;
      }
      if (heroData.subtitle !== undefined) {
        payloadToSave.subtitulo = heroData.subtitle;
      }
    }

    let savedRecord: Record<string, any> | null = null;

    if (targetId) {
      // Executa o UPDATE no registro existente exigindo retorno explícito dos dados atualizados
      const { data: updated, error: updateError } = await supabase
        .from('site_content')
        .update(payloadToSave)
        .eq('id', targetId)
        .select('*')
        .maybeSingle();

      if (updateError) {
        console.error('[Server Content] Erro do Supabase no UPDATE de site_content:', updateError);
        const statusCode = updateError.code === '42501' ? 403 : 500;
        return res.status(statusCode).json({
          success: false,
          error: updateError.message || 'Erro ao atualizar dados no Supabase.',
          code: updateError.code,
        });
      }

      if (updated) {
        savedRecord = updated;
        cachedSiteContentId = updated.id;
      }
    }

    // Se o registro não existia ainda ou se o UPDATE não encontrou a linha
    if (!savedRecord) {
      const { data: inserted, error: insertError } = await supabase
        .from('site_content')
        .insert(payloadToSave)
        .select('*')
        .maybeSingle();

      if (insertError) {
        console.error('[Server Content] Erro do Supabase no INSERT de site_content:', insertError);
        const statusCode = insertError.code === '42501' ? 403 : 500;
        return res.status(statusCode).json({
          success: false,
          error: insertError.message || 'Erro ao inserir dados no Supabase.',
          code: insertError.code,
        });
      }

      if (!inserted) {
        return res.status(500).json({
          success: false,
          error: 'O Supabase não confirmou a persistência do registro.',
        });
      }

      savedRecord = inserted;
      cachedSiteContentId = inserted.id;
    }

    // SUPABASE CONFIRMOU A GRAVAÇÃO COM SUCESSO:
    // Monta o objeto de conteúdo atualizado confirmado pelo Supabase
    let confirmedContent = (savedRecord.content as Record<string, unknown>) || (content as Record<string, unknown>);
    
    // Assegura que campos do Hero retornados pelas colunas explícitas sejam refletidos no cache
    const mergedHero = {
      ...(((confirmedContent as any)?.hero) || {}),
    };
    if (savedRecord.botao_secundario !== undefined && savedRecord.botao_secundario !== null) {
      mergedHero.secondaryButtonText = savedRecord.botao_secundario;
    }
    if (savedRecord.botao_primario !== undefined && savedRecord.botao_primario !== null) {
      mergedHero.primaryButtonText = savedRecord.botao_primario;
    }
    if (savedRecord.titulo !== undefined && savedRecord.titulo !== null) {
      mergedHero.headline = savedRecord.titulo;
    }
    if (savedRecord.subtitulo !== undefined && savedRecord.subtitulo !== null) {
      mergedHero.subtitle = savedRecord.subtitulo;
    }
    if (savedRecord.imagem_url !== undefined && savedRecord.imagem_url !== null) {
      mergedHero.imageUrl = savedRecord.imagem_url;
    }

    confirmedContent = {
      ...confirmedContent,
      hero: {
        ...((confirmedContent as any)?.hero || {}),
        ...mergedHero,
      },
    };

    cachedContent = confirmedContent;
    lastFetchedAt = Date.now();
    persistLocalStoredContent(cachedContent);

    return res.json({
      success: true,
      id: savedRecord.id,
      updated_at: savedRecord.updated_at,
      content: cachedContent,
    });
  } catch (err: any) {
    console.error('[Server Content] Exceção na persistência de site_content:', err);
    const isTimeout = err?.name === 'AbortError' || err?.message?.includes('aborted');
    const isNetworkError =
      err?.message?.includes('fetch failed') ||
      err?.message?.includes('ENOTFOUND') ||
      err?.code === 'ENOTFOUND';

    let errorMsg = err?.message || 'Erro interno no servidor ao persistir no Supabase.';
    let statusCode = 500;

    if (isTimeout) {
      statusCode = 504;
      errorMsg = 'Tempo limite de comunicação com o Supabase esgotado.';
    } else if (isNetworkError) {
      statusCode = 503;
      errorMsg = 'Não foi possível conectar ao Supabase. Verifique se o projeto está ativo (não pausado) no painel do Supabase.';
    }

    return res.status(statusCode).json({
      success: false,
      error: errorMsg,
    });
  }
});
