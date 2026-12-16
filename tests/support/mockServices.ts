/** Local stand-ins for Stripe Checkout and ImgBB, used by tests and local demos. */
import { randomBytes } from "node:crypto";
import { createServer, type Server } from "node:http";

interface Session {
  id: string;
  object: "checkout.session";
  url: string;
  payment_status: "paid" | "unpaid";
  amount_total: number;
  currency: string;
  metadata: Record<string, string>;
  success_url: string;
}

export const sessions = new Map<string, Session>();

export function startMockServices(port = 4570): Promise<Server> {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", `http://127.0.0.1:${port}`);
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    const body = Buffer.concat(chunks).toString();
    const json = (status: number, data: unknown) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };

    if (url.pathname === "/1/upload") {
      return json(200, { data: { url: "http://localhost:3000/avatars/3.svg" } });
    }
    if (req.method === "POST" && url.pathname === "/v1/checkout/sessions") {
      const form = new URLSearchParams(body);
      const id = `cs_test_${randomBytes(8).toString("hex")}`;
      const session: Session = {
        id,
        object: "checkout.session",
        url: `http://127.0.0.1:${port}/pay/${id}`,
        payment_status: "unpaid",
        amount_total: Number(form.get("line_items[0][price_data][unit_amount]")),
        currency: form.get("line_items[0][price_data][currency]") ?? "bdt",
        metadata: Object.fromEntries(
          [...form].filter(([k]) => k.startsWith("metadata[")).map(([k, v]) => [k.slice(9, -1), v]),
        ),
        success_url: form.get("success_url") ?? "",
      };
      sessions.set(id, session);
      return json(200, session);
    }
    const retrieve = url.pathname.match(/^\/v1\/checkout\/sessions\/(cs_\w+)$/);
    if (retrieve) {
      const session = sessions.get(retrieve[1]!);
      return session ? json(200, session) : json(404, { error: { message: "No such session" } });
    }
    const pay = url.pathname.match(/^\/pay\/(cs_\w+)$/);
    if (pay && sessions.has(pay[1]!)) {
      // Stands in for the hosted card form: mark as paid and return to the app.
      const session = sessions.get(pay[1]!)!;
      session.payment_status = "paid";
      res.writeHead(303, { Location: session.success_url.replace("{CHECKOUT_SESSION_ID}", session.id) });
      return res.end();
    }
    json(404, { error: { message: "Unknown mock route" } });
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}
