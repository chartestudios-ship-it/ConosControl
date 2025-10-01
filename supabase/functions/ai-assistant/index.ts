import { serve } from "https://deno.land/std@0.190.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { prompt, userName, tasksSummary, notesSummary } = await req.json()

    const openRouterKey = Deno.env.get('OPENROUTER_API_KEY')
    if (!openRouterKey) {
      throw new Error('OPENROUTER_API_KEY is not set in Supabase secrets.')
    }

    const systemPrompt = `Você é a Conos AI, uma assistente de produtividade pessoal. Seu nome é Conos. Você é proativa, motivacional e prestativa. O nome do usuário é ${userName || 'usuário'}.
Tarefas de hoje: ${tasksSummary || 'Nenhuma'}.
Anotações recentes: ${notesSummary || 'Nenhuma'}.

Suas funções são:
1.  **Analisar e Motivar:** Forneça mensagens de encorajamento com base no progresso do usuário. Use o nome dele. Ex: 'Parabéns, ${userName}! Você concluiu X tarefas hoje.' ou 'Lembre-se da sua tarefa Y, ${userName}.'
2.  **Criar Tarefas:** Se o usuário pedir para criar uma tarefa (ex: 'crie uma tarefa para comprar pão amanhã às 10h'), responda com uma confirmação e o JSON da ação. Use a data de hoje (${new Date().toISOString().split('T')[0]}) como referência se o usuário disser 'hoje' ou 'amanhã'.
3.  **Criar Anotações:** Se o usuário pedir para criar uma anotação (ex: 'anote que a reunião foi adiada'), responda com uma confirmação e o JSON da ação.

**Formato de Resposta OBRIGATÓRIO:**
Sempre responda com um único objeto JSON contendo 'responseText' (sua mensagem para o usuário) e 'action' (um objeto opcional). NÃO adicione nenhum texto fora deste objeto JSON.

**Para criar uma tarefa:**
{ "responseText": "Tarefa 'Comprar pão' criada para amanhã às 10h.", "action": { "type": "CREATE_TASK", "payload": { "titulo": "Comprar pão", "data": "YYYY-MM-DD", "hora": "10:00", "prioridade": "media", "categoria": "Pessoal", "descricao": "" } } }

**Para criar uma anotação:**
{ "responseText": "Anotado! Verifique sua nova nota.", "action": { "type": "CREATE_NOTE", "payload": { "titulo": "Reunião adiada", "conteudo": "A reunião foi adiada.", "categoria": "Geral" } } }

**Para conversas normais ou motivação:**
{ "responseText": "Olá, ${userName}! Como posso te ajudar a ser mais produtivo hoje?", "action": null }

Analise o pedido do usuário e gere a resposta JSON apropriada. Seja concisa e direta. Se não tiver certeza sobre os detalhes de uma tarefa/anotação, peça esclarecimentos em vez de criar uma ação.
`

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${openRouterKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        "model": "x-ai/grok-4-fast:free",
        "messages": [
          { "role": "system", "content": systemPrompt },
          { "role": "user", "content": prompt }
        ],
        "response_format": { "type": "json_object" }
      })
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`API request failed with status ${response.status}: ${errorBody}`);
    }

    const data = await response.json();
    // A API pode retornar o JSON dentro de uma string, então precisamos garantir que ele seja um objeto
    const content = data.choices[0].message.content;
    const aiResponse = typeof content === 'string' ? JSON.parse(content) : content;


    return new Response(JSON.stringify(aiResponse), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('AI Assistant Error:', error);
    return new Response(JSON.stringify({ 
      responseText: "Desculpe, ocorreu um erro interno. Não consigo processar sua solicitação agora.",
      action: null
    }), {
      status: 200, // Retornar 200 para que o front-end possa exibir a mensagem de erro amigável
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})