// ============================================================
// Edge Function: Daily Feedback via OpenAI
// ============================================================
// Deploy: supabase functions deploy daily-feedback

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
    const authHeader = req.headers.get('Authorization');
    const { entry_text, dream_title } = await req.json();

    if (!entry_text || !dream_title) {
      return new Response(
        JSON.stringify({ error: 'entry_text and dream_title are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const openaiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiKey) throw new Error('OPENAI_API_KEY not configured');

    // Call OpenAI for motivational feedback
    const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        max_tokens: 100,
        temperature: 0.7,
        messages: [
          {
            role: 'system',
            content: 'You are a warm, encouraging coach. Respond with 1-2 sentences of genuine encouragement. Keep it brief and personal.'
          },
          {
            role: 'user',
            content: `I'm working toward: "${dream_title}". Today's progress: "${entry_text}"`
          }
        ],
      }),
    });

    const openaiData = await openaiRes.json();
    const aiResponse = openaiData.choices?.[0]?.message?.content || 'Keep going! You\'re doing great! 🔥';

    // Save to DB
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get user from auth header
    const userSupabase = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader! } },
    });
    const { data: { user } } = await userSupabase.auth.getUser();

    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('daily_entries')
      .insert({
        user_id: user.id,
        entry_text,
        ai_response: aiResponse,
      })
      .select()
      .single();

    if (error) throw error;

    return new Response(
      JSON.stringify({ entry: data, ai_response: aiResponse }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
