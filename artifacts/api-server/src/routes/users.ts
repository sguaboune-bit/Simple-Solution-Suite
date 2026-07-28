import { Router, type IRouter } from "express";
import { eq, count } from "drizzle-orm";
import { db, usersTable, clientsTable, invoicesTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";
import {
  GetMeResponse,
  UpdateMeBody,
  UpdateMeResponse,
  UpgradePlanResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/users/me", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).dbUser;

  const [clientResult] = await db
    .select({ cnt: count() })
    .from(clientsTable)
    .where(eq(clientsTable.userId, user.id));

  const [invoiceResult] = await db
    .select({ cnt: count() })
    .from(invoicesTable)
    .where(eq(invoicesTable.userId, user.id));

  res.json(
    GetMeResponse.parse({
      ...user,
      clientCount: Number(clientResult?.cnt ?? 0),
      invoiceCount: Number(invoiceResult?.cnt ?? 0),
    }),
  );
});

router.patch("/users/me", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).dbUser;
  const parsed = UpdateMeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [updated] = await db
    .update(usersTable)
    .set(parsed.data)
    .where(eq(usersTable.id, user.id))
    .returning();

  const [clientResult] = await db
    .select({ cnt: count() })
    .from(clientsTable)
    .where(eq(clientsTable.userId, user.id));

  const [invoiceResult] = await db
    .select({ cnt: count() })
    .from(invoicesTable)
    .where(eq(invoicesTable.userId, user.id));

  res.json(
    UpdateMeResponse.parse({
      ...updated,
      clientCount: Number(clientResult?.cnt ?? 0),
      invoiceCount: Number(invoiceResult?.cnt ?? 0),
    }),
  );
});

router.post("/users/me/upgrade", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).dbUser;

  const [updated] = await db
    .update(usersTable)
    .set({ plan: "premium" })
    .where(eq(usersTable.id, user.id))
    .returning();

  const [clientResult] = await db
    .select({ cnt: count() })
    .from(clientsTable)
    .where(eq(clientsTable.userId, user.id));

  const [invoiceResult] = await db
    .select({ cnt: count() })
    .from(invoicesTable)
    .where(eq(invoicesTable.userId, user.id));

  res.json(
    UpgradePlanResponse.parse({
      ...updated,
      clientCount: Number(clientResult?.cnt ?? 0),
      invoiceCount: Number(invoiceResult?.cnt ?? 0),
    }),
  );
});

export default router;
