export async function onRequest({ env }) {
  const response = {
    ok: true,
    service: "home-care-asiyah-api",
    d1_binding: Boolean(env.DB),
    api_secret_configured: Boolean(env.APP_API_TOKEN),
    schema_ready: false
  };

  if (env.DB) {
    try {
      const result = await env.DB.prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('patients','medical_records','lab_results','inventory','cash_transactions','audit_log') ORDER BY name"
      ).all();
      const tables = (result.results || []).map(row => row.name);
      response.tables_found = tables;
      response.schema_ready = [
        "patients", "medical_records", "lab_results",
        "inventory", "cash_transactions", "audit_log"
      ].every(name => tables.includes(name));
    } catch {
      response.database_query_ok = false;
    }
  }

  return Response.json(response, {
    headers: { "Cache-Control": "no-store" }
  });
}
