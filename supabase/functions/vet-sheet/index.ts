// PetPanic — ficha para el veterinario, traducida (Viajes)
//
// Recibe una mascota, el idioma del veterinario y, si hay, lo que le pasa ahora
// contado por el dueño. Devuelve los campos de texto libre del historial
// (alergias, enfermedades, medicación…) y los síntomas traducidos, más una
// retrotraducción de los síntomas al idioma del dueño para que pueda comprobar
// que dice lo que quería decir.
//
// Las etiquetas de la ficha («Alergias», «Peso»…) NO pasan por aquí: van fijas
// en la app (src/lib/vetSheetLabels.ts), así funcionan sin conexión.
//
// El modelo solo traduce. No diagnostica ni añade nada: si el dueño no ha
// escrito un campo, vuelve vacío.
//
// Variables de entorno:
//   GEMINI_API_KEY                        clave de la API de Gemini
//   SUPABASE_URL, SUPABASE_ANON_KEY       para leer con el JWT del usuario (RLS)
//   VET_SHEET_REQUIRES_SOCIAL             "true" para dejarlo solo a Social (por defecto, abierto a todos: decisión de Nico, 09-12-2026)

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

const LANGUAGE_NAMES: Record<string, string> = {
  es: "Spanish (Spain)", ca: "Catalan", eu: "Basque", gl: "Galician", en: "English", fr: "French",
  it: "Italian", pt: "Portuguese (Portugal)", de: "German", nl: "Dutch",
};

const TEXT_FIELDS = [
  "breed", "color", "traits", "other_vaccines", "allergies", "conditions",
  "medications", "surgeries", "diet", "notes",
] as const;

const MODEL = "gemini-2.5-flash";
const MAX_SYMPTOMS = 2000;

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "method" });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
    const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) return json(500, { error: "not_configured" });

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json(401, { error: "unauthorized" });

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
    if (!user) return json(401, { error: "unauthorized" });

    const { pet_id, target_lang, source_lang, symptoms } = await req.json().catch(() => ({}));
    if (typeof pet_id !== "string" || !LANGUAGE_NAMES[target_lang]) return json(400, { error: "bad_request" });
    // Decisión de Nico (09-12-2026): solo se traduce al inglés, para no llenar esto de traducciones.
    if (target_lang !== "en") return json(400, { error: "language_not_allowed" });
    const sourceLang = LANGUAGE_NAMES[source_lang] ? source_lang : "es";
    const symptomsText = typeof symptoms === "string" ? symptoms.trim().slice(0, MAX_SYMPTOMS) : "";

    if (Deno.env.get("VET_SHEET_REQUIRES_SOCIAL") === "true") {
      const { data: active } = await supabase.rpc("is_social_active", { p_user: user.id });
      if (!active) return json(402, { error: "social_required" });
    }

    // Con el JWT del usuario: la RLS de pet_health solo deja leer lo propio.
    const [{ data: pet }, { data: health }] = await Promise.all([
      supabase.from("pets").select("id, owner_id, breed, color, traits").eq("id", pet_id).maybeSingle(),
      supabase.from("pet_health").select("*").eq("pet_id", pet_id).maybeSingle(),
    ]);
    if (!pet || pet.owner_id !== user.id) return json(404, { error: "not_found" });

    const source: Record<string, string> = {};
    for (const field of TEXT_FIELDS) {
      const value = (health?.[field] ?? pet[field as keyof typeof pet] ?? "") as string;
      source[field] = String(value).trim();
    }

    const prompt = [
      `You translate a pet's medical record so that a veterinarian who speaks ${LANGUAGE_NAMES[target_lang]} can read it.`,
      `The owner's app is set to ${LANGUAGE_NAMES[sourceLang]}, but the text may be written in any language (often Spanish or Catalan): translate from whatever language each field is in.`,
      "Rules:",
      "- Translate faithfully. Use the standard veterinary term when there is one (drug names stay as written; keep doses and units exactly).",
      "- Do NOT add, infer, diagnose, summarise or give advice. Do not fix what the owner wrote.",
      "- An empty input field stays an empty string.",
      `- Every non-empty field in your answer MUST be written in ${LANGUAGE_NAMES[target_lang]}. Never copy the original wording unless it is already ${LANGUAGE_NAMES[target_lang]}, a proper name or a drug name (e.g. \"negro\" -> \"black\" in English).`,
      `- \"symptoms\" is what is happening to the animal now. Translate it into ${LANGUAGE_NAMES[target_lang]} in plain first person from the owner (\"Since yesterday he...\").`,
      `- \"symptoms_back\" is your ${LANGUAGE_NAMES[target_lang]} symptoms translated back into ${LANGUAGE_NAMES[sourceLang]}, so the owner can check the meaning.`,
      "",
      "Record (JSON):",
      JSON.stringify(source),
      "",
      "Symptoms now:",
      symptomsText || "(none)",
    ].join("\n");

    const properties: Record<string, { type: string }> = { symptoms: { type: "STRING" }, symptoms_back: { type: "STRING" } };
    for (const field of TEXT_FIELDS) properties[field] = { type: "STRING" };

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: "application/json",
            responseSchema: { type: "OBJECT", properties, required: Object.keys(properties) },
          },
        }),
      },
    );
    if (!res.ok) {
      console.error("gemini", res.status, await res.text());
      return json(502, { error: "translation_failed" });
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const out = JSON.parse(text ?? "{}");

    // Si el dueño dejó un campo vacío, vacío se queda aunque el modelo invente.
    const fields: Record<string, string> = {};
    for (const field of TEXT_FIELDS) fields[field] = source[field] ? String(out[field] ?? "") : "";

    return json(200, {
      target_lang,
      fields,
      symptoms: symptomsText ? String(out.symptoms ?? "") : "",
      symptoms_back: symptomsText ? String(out.symptoms_back ?? "") : "",
    });
  } catch (err) {
    console.error("vet-sheet", err);
    return json(500, { error: "internal" });
  }
});
