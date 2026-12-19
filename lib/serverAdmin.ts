import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabaseAdmin";

export type ContexteAdministrateur = {
  supabaseAdmin: ReturnType<typeof createAdminClient>;
  userId: string;
};

export async function verifierAdministrateur(
  request: NextRequest
): Promise<ContexteAdministrateur | { response: NextResponse }> {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    return {
      response: NextResponse.json({ error: "Connecte-toi avec un compte administrateur." }, { status: 401 }),
    };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    return {
      response: NextResponse.json({ error: "La configuration serveur est incomplète." }, { status: 500 }),
    };
  }

  const authClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: userData, error: userError } = await authClient.auth.getUser(token);
  if (userError || !userData.user) {
    return {
      response: NextResponse.json({ error: "Ta session a expiré. Reconnecte-toi." }, { status: 401 }),
    };
  }

  const supabaseAdmin = createAdminClient();
  const { data: admin, error: adminError } = await supabaseAdmin
    .from("administrateurs")
    .select("id")
    .eq("user_id", userData.user.id)
    .limit(1);
  if (adminError) {
    console.error("Impossible de vérifier les droits administrateur :", adminError);
    return {
      response: NextResponse.json(
        { error: "Impossible de vérifier tes droits administrateur." },
        { status: 500 }
      ),
    };
  }
  if (!admin?.length) {
    return {
      response: NextResponse.json(
        { error: "Cette fonction est réservée aux administrateurs." },
        { status: 403 }
      ),
    };
  }

  return { supabaseAdmin, userId: userData.user.id };
}
