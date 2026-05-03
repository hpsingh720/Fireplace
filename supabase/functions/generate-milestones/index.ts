// ============================================================
// Edge Function: Generate Milestones via OpenAI
// ============================================================
// Deploy: supabase functions deploy generate-milestones
// Secret: supabase secrets set OPENAI_API_KEY=sk-...

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { dream_id, dream_title } = await req.json();

    if (!dream_id || !dream_title) {
      return new Response(
        JSON.stringify({ error: 'dream_id and dream_title are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const openaiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiKey) {
      throw new Error('OPENAI_API_KEY not configured');
    }

    // Call OpenAI
    const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        max_tokens: 300,
        temperature: 0.7,
        messages: [
          {
            role: 'system',
            content: 'You are a productivity coach. Break goals into actionable milestones. Return ONLY a JSON array of strings. No explanations, no markdown.'
          },
          {
            role: 'user',
            content: `Break this goal into 5-7 actionable, sequential milestones: "${dream_title}"`
          }
        ],
      }),
    });

    const openaiData = await openaiRes.json();
    const content = openaiData.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('No response from OpenAI');
    }

    // Parse milestone titles
    const milestoneTitles: string[] = JSON.parse(content);

    // Insert into DB
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const milestones = milestoneTitles.map((title, index) => ({
      dream_id,
      title,
      order: index + 1,
      completed: false,
    }));

    const { data, error } = await supabase
      .from('milestones')
      .insert(milestones)
      .select();

    if (error) throw error;

    return new Response(
      JSON.stringify({ milestones: data }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
