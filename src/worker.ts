import { getAssetFromKV, mapRequestToAsset } from '@cloudflare/kv-asset-handler';

// Estas variáveis são implicitamente definidas pelo Wrangler quando [site] é configurado
declare const __STATIC_CONTENT: KVNamespace;
declare const __STATIC_CONTENT_MANIFEST: string;

addEventListener('fetch', event => {
  event.respondWith(handleEvent(event));
});

async function handleEvent(event: FetchEvent) {
  try {
    return await getAssetFromKV(event, {
      ASSET_NAMESPACE: __STATIC_CONTENT,
      ASSET_MANIFEST: JSON.parse(__STATIC_CONTENT_MANIFEST),
      mapRequestToAsset: (request) => {
        const url = new URL(request.url);
        // Para o React Router, serve index.html para caminhos sem extensões de arquivo
        if (!url.pathname.includes('.')) {
          return new Request(`${url.origin}/index.html`, request);
        }
        return mapRequestToAsset(request);
      },
    });
  } catch (e) {
    // Fallback para index.html para quaisquer outros erros (por exemplo, ativo não encontrado)
    return getAssetFromKV(event, {
      ASSET_NAMESPACE: __STATIC_CONTENT,
      ASSET_MANIFEST: JSON.parse(__STATIC_CONTENT_MANIFEST),
      mapRequestToAsset: (request) => new Request(`${new URL(request.url).origin}/index.html`, request),
    });
  }
}