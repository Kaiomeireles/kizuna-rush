// Endereço e chave pública do ranking global (Supabase).
//
// Enquanto estiver vazio, o jogo funciona normalmente só com o ranking
// local. Para ligar o ranking global, siga docs/RANKING_ONLINE.md e cole
// aqui a "Project URL" e a chave "publishable" (ou "anon") do projeto.
//
// Essa chave é pública de propósito: ela só consegue ler o ranking e
// chamar as funções de envio. Quem protege os dados são as regras do
// banco em supabase/schema.sql. NUNCA cole aqui a chave "secret" ou
// "service_role".

export const ONLINE_CONFIG = {
  url: 'https://eakguytyrrfsddbmksgf.supabase.co',
  key: 'sb_publishable_M13Mbh3sTG0rv-ei7zO66w_Vs5Cyyyr', // chave publishable: pública de propósito
};
