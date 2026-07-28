import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, invoicesTable, lineItemsTable, clientsTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";
import {
  ListInvoicesResponse,
  ListInvoicesQueryParams,
  CreateInvoiceBody,
  CreateInvoiceResponse,
  GetInvoiceParams,
  GetInvoiceResponse,
  UpdateInvoiceParams,
  UpdateInvoiceBody,
  UpdateInvoiceResponse,
  DeleteInvoiceParams,
  UpdateInvoiceStatusParams,
  UpdateInvoiceStatusBody,
  UpdateInvoiceStatusResponse,
} from "@workspace/api-zod";

const FREE_INVOICE_LIMIT = 5;

const router: IRouter = Router();

// Get current month invoice count for free plan check
async function getCurrentMonthInvoiceCount(userId: number): Promise<number> {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const result = await db
    .select({ cnt: sql<number>`count(*)` })
    .from(invoicesTable)
    .where(
      and(
        eq(invoicesTable.userId, userId),
        sql`${invoicesTable.createdAt} >= ${startOfMonth}`,
      ),
    );
  return Number(result[0]?.cnt ?? 0);
}

function formatInvoice(inv: any) {
  return {
    ...inv,
    total: Number(inv.total),
  };
}

router.get("/invoices", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId;
  const queryParams = ListInvoicesQueryParams.safeParse(req.query);
  if (!queryParams.success) {
    res.status(400).json({ error: queryParams.error.message });
    return;
  }

  const { clientId, status } = queryParams.data;
  const conditions = [eq(invoicesTable.userId, userId)];
  if (clientId !== undefined) conditions.push(eq(invoicesTable.clientId, clientId));
  if (status !== undefined) conditions.push(eq(invoicesTable.status, status));

  const invoices = await db
    .select()
    .from(invoicesTable)
    .where(and(...conditions))
    .orderBy(sql`${invoicesTable.updatedAt} DESC`);

  res.json(ListInvoicesResponse.parse(invoices.map(formatInvoice)));
});

router.post("/invoices", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId;
  const user = (req as any).dbUser;

  if (user.plan === "free") {
    const monthCount = await getCurrentMonthInvoiceCount(userId);
    if (monthCount >= FREE_INVOICE_LIMIT) {
      res.status(403).json({ error: "Free plan limit reached. Upgrade to premium for unlimited invoices." });
      return;
    }
  }

  const parsed = CreateInvoiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Snapshot client name if clientId provided
  let clientName: string | null = null;
  if (parsed.data.clientId) {
    const [client] = await db
      .select()
      .from(clientsTable)
      .where(and(eq(clientsTable.id, parsed.data.clientId), eq(clientsTable.userId, userId)));
    if (client) clientName = client.name;
  }

  const [invoice] = await db
    .insert(invoicesTable)
    .values({
      ...parsed.data,
      userId,
      clientName,
      dueDate: parsed.data.dueDate
        ? (parsed.data.dueDate instanceof Date
            ? parsed.data.dueDate.toISOString().split("T")[0]
            : String(parsed.data.dueDate))
        : null,
    })
    .returning();

  res.status(201).json(CreateInvoiceResponse.parse(formatInvoice(invoice)));
});

router.get("/invoices/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId;
  const params = GetInvoiceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [invoice] = await db
    .select()
    .from(invoicesTable)
    .where(and(eq(invoicesTable.id, params.data.id), eq(invoicesTable.userId, userId)));

  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  const items = await db
    .select()
    .from(lineItemsTable)
    .where(eq(lineItemsTable.invoiceId, invoice.id))
    .orderBy(lineItemsTable.createdAt);

  const lineItems = items.map((item) => ({
    ...item,
    quantity: Number(item.quantity),
    unitPrice: Number(item.unitPrice),
    amount: Number(item.amount),
  }));

  res.json(GetInvoiceResponse.parse({ ...formatInvoice(invoice), lineItems }));
});

router.patch("/invoices/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId;
  const params = UpdateInvoiceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateInvoiceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Update client name snapshot if clientId changed
  let clientName: string | undefined;
  if (parsed.data.clientId) {
    const [client] = await db
      .select()
      .from(clientsTable)
      .where(and(eq(clientsTable.id, parsed.data.clientId), eq(clientsTable.userId, userId)));
    if (client) clientName = client.name;
  }

  const dueDateStr = parsed.data.dueDate
    ? (parsed.data.dueDate instanceof Date
        ? parsed.data.dueDate.toISOString().split("T")[0]
        : String(parsed.data.dueDate))
    : undefined;

  const updateData = clientName !== undefined
    ? { ...parsed.data, clientName, dueDate: dueDateStr }
    : { ...parsed.data, dueDate: dueDateStr };

  const [invoice] = await db
    .update(invoicesTable)
    .set(updateData)
    .where(and(eq(invoicesTable.id, params.data.id), eq(invoicesTable.userId, userId)))
    .returning();

  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  res.json(UpdateInvoiceResponse.parse(formatInvoice(invoice)));
});

router.delete("/invoices/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId;
  const params = DeleteInvoiceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(invoicesTable)
    .where(and(eq(invoicesTable.id, params.data.id), eq(invoicesTable.userId, userId)))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  res.sendStatus(204);
});

router.patch("/invoices/:id/status", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId;
  const params = UpdateInvoiceStatusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateInvoiceStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [invoice] = await db
    .update(invoicesTable)
    .set({ status: parsed.data.status })
    .where(and(eq(invoicesTable.id, params.data.id), eq(invoicesTable.userId, userId)))
    .returning();

  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  res.json(UpdateInvoiceStatusResponse.parse(formatInvoice(invoice)));
});

export default router;
