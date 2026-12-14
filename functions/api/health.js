export async function onRequest() {
  return Response.json({
    ok: true,
    service: "home-care-asiyah-api",
    message: "Website dan Pages Functions berjalan. Database belum dikonfigurasi."
  }, {
    headers: { "Cache-Control": "no-store" }
  });
}