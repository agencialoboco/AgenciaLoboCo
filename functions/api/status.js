/* /api/status: confere se as APIs estao no ar e o que esta configurado, sem expor segredo. */
import { json } from "../../lib/comum.js";

export const onRequestGet = ({ env }) =>
  json({
    ok: true,
    apis: ["ia", "ferramenta", "analise", "central", "lead"],
    ia: Boolean(env.AI),
    leadsKV: Boolean(env.LOBO_LEADS),
    emailLeads: Boolean(env.RESEND_API_KEY && env.LEAD_EMAIL_TO && env.LEAD_EMAIL_FROM),
    pagespeedKey: Boolean(env.PAGESPEED_API_KEY)
  });
