// SIGIE - MATOVELLE
// CONFIGURACION DE SUPABASE

const SUPABASE_URL =
    "https://hgybcbcljfktrljppxdc.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_btpZM8bp0UXV0tXqJ_mvmQ_-AwDU3Oq";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
