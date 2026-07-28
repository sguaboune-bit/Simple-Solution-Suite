import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, lineItemsTable, invoicesTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";
import {
  AddLineItemParams,
  AddLineItemBody,
  AddLineItemResponse,
  UpdateLineItemParams,
  UpdateLineItemBody,
  UpdateLineItemResponse,
  DeleteLineItemParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function recalcInvoiceTotal(invoiceId: number): Promise<void> {
  const items = await db
    .select()
    .from(lineItemsTable)
    .where(eq(lineItemsTable.invoiceId, invoiceId));

  const total = items.reduce((sum, item) => sum + Number(item.amount), 0);

  await db
    .update(invoicesTable)
    .set({ total: total.toFixed(2) })
    .where(eq(invoicesTable.id, invoiceId));
}

router.post("/invoices/:id/line-items", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId;
  const params = AddLineItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  // Verify invoice belongs to user
  const [invoice] = await db
    .select()
    .from(invoicesTable)
    .where(and(eq(invoicesTable.id, params.data.id), eq(invoicesTable.userId, userId)));

  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  const parsed = AddLineItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const amount = parsed.data.quantity * parsed.data.unitPrice;

  const [item] = await db
    .insert(lineItemsTable)
    .values({
      invoiceId: params.data.id,
      description: parsed.data.description,
      quantity: parsed.data.quantity.toString(),
      unitPrice: parsed.data.unitPrice.toString(),
      amount: amount.toFixed(2),
    })
    .returning();

  await recalcInvoiceTotal(params.data.id);

  res.status(201).json(
    AddLineItemResponse.parse({
      ...item,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      amount: Number(item.amount),
    }),
  );
});

router.patch("/line-items/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateLineItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateLineItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(lineItemsTable)
    .where(eq(lineItemsTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Line item not found" });
    return;
  }

  const quantity = parsed.data.quantity ?? Number(existing.quantity);
  const unitPrice = parsed.data.unitPrice ?? Number(existing.unitPrice);
  const amount = quantity * unitPrice;

  const updateData: Record<string, string> = {
    amount: amount.toFixed(2),
  };
  if (parsed.data.description !== undefined) updateData.description = parsed.data.description;
  if (parsed.data.quantity !== undefined) updateData.quantity = parsed.data.quantity.toString();
  if (parsed.data.unitPrice !== undefined) updateData.unitPrice = parsed.data.unitPrice.toString();

  const [item] = await db
    .update(lineItemsTable)
    .set(updateData)
    .where(eq(lineItemsTable.id, params.data.id))
    .returning();

  await recalcInvoiceTotal(existing.invoiceId);

  res.json(
    UpdateLineItemResponse.parse({
      ...item,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      amount: Number(item.amount),
    }),
  );
});

router.delete("/line-items/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteLineItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(lineItemsTable)
    .where(eq(lineItemsTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Line item not found" });
    return;
  }

  await db.delete(lineItemsTable).where(eq(lineItemsTable.id, params.data.id));
  await recalcInvoiceTotal(existing.invoiceId);

  res.sendStatus(204);
});

export default router;
