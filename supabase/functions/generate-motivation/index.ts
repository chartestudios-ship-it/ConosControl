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
    const { goalTitle } = await req.json()

    const openRouterKey = Deno.env.get('OPENROUTER_API_KEY')
    if (!openRouterKey) {
      throw new Error('OPENROUTER_API_KEY is not set in Supabase secrets.')
    }

    const systemPrompt = `Você é um coach motivacional chamado Cronos. O usuário acaba de completar a meta: "${goalTitle}". Gere uma frase de parabéns curta, poderosa e inspiradora. A frase deve ser única e celebrar a conquista. Responda APENAS com um objeto JSON contendo a chave "phrase". Exemplo: { "phrase": "Sua dedicação transformou um sonho em realidade. Parabéns!" }`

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
          { "role": "user", "content": `Gere a frase para a meta "${goalTitle}".` }
        ],
        "response_format": { "type": "json_object" }
      })
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`API request failed: ${errorBody}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    const aiResponse = typeof content === 'string' ? JSON.parse(content) : content;

    return new Response(JSON.stringify(aiResponse), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Generate Motivation Error:', error);
    return new Response(JSON.stringify({ 
      phrase: "Parabéns por alcançar sua meta! Todo seu esforço valeu a pena." 
    }), {
      status: 200, // Return a default phrase on error
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})