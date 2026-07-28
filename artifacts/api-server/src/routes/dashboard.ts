import { Router, type IRouter } from "express";
import { eq, sql, count } from "drizzle-orm";
import { db, invoicesTable, clientsTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";
import {
  GetDashboardSummaryResponse,
  GetRecentInvoicesResponse,
  GetRevenueByMonthResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/summary", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId;

  const [clientCount] = await db
    .select({ cnt: count() })
    .from(clientsTable)
    .where(eq(clientsTable.userId, userId));

  const invoiceCounts = await db
    .select({
      status: invoicesTable.status,
      cnt: count(),
      total: sql<string>`sum(${invoicesTable.total})`,
    })
    .from(invoicesTable)
    .where(eq(invoicesTable.userId, userId))
    .groupBy(invoicesTable.status);

  const byStatus: Record<string, { cnt: number; total: number }> = {};
  for (const row of invoiceCounts) {
    byStatus[row.status] = { cnt: Number(row.cnt), total: Number(row.total ?? 0) };
  }

  const totalInvoices = invoiceCounts.reduce((s, r) => s + Number(r.cnt), 0);
  const totalRevenue = byStatus["paid"]?.total ?? 0;
  const unpaidAmount = (byStatus["sent"]?.total ?? 0);
  const overdueAmount = byStatus["overdue"]?.total ?? 0;

  res.json(
    GetDashboardSummaryResponse.parse({
      totalRevenue,
      unpaidAmount,
      overdueAmount,
      totalClients: Number(clientCount?.cnt ?? 0),
      totalInvoices,
      draftCount: byStatus["draft"]?.cnt ?? 0,
      sentCount: byStatus["sent"]?.cnt ?? 0,
      paidCount: byStatus["paid"]?.cnt ?? 0,
      overdueCount: byStatus["overdue"]?.cnt ?? 0,
    }),
  );
});

router.get("/dashboard/recent-invoices", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId;

  const invoices = await db
    .select()
    .from(invoicesTable)
    .where(eq(invoicesTable.userId, userId))
    .orderBy(sql`${invoicesTable.updatedAt} DESC`)
    .limit(5);

  res.json(
    GetRecentInvoicesResponse.parse(
      invoices.map((inv) => ({ ...inv, total: Number(inv.total) })),
    ),
  );
});

router.get("/dashboard/revenue-by-month", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId;

  // Last 6 months
  const rows = await db
    .select({
      month: sql<string>`to_char(date_trunc('month', ${invoicesTable.createdAt}), 'YYYY-MM')`,
      total: sql<string>`sum(${invoicesTable.total})`,
    })
    .from(invoicesTable)
    .where(
      sql`${invoicesTable.userId} = ${userId}
          AND ${invoicesTable.status} = 'paid'
          AND ${invoicesTable.createdAt} >= now() - interval '6 months'`,
    )
    .groupBy(sql`date_trunc('month', ${invoicesTable.createdAt})`)
    .orderBy(sql`date_trunc('month', ${invoicesTable.createdAt})`);

  res.json(
    GetRevenueByMonthResponse.parse(
      rows.map((r) => ({ month: r.month, total: Number(r.total ?? 0) })),
    ),
  );
});

export default router;
