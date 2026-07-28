import { 
  useGetDashboardSummary, 
  getGetDashboardSummaryQueryKey,
  useGetRecentInvoices, 
  getGetRecentInvoicesQueryKey,
  useGetRevenueByMonth,
  getGetRevenueByMonthQueryKey
} from "@workspace/api-client-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Link } from "wouter";
import { 
  ArrowUpRight, 
  Clock, 
  FileText, 
  Users,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from "recharts";

function StatCard({ title, value, subtitle, icon: Icon, colorClass }: any) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-4">
        <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${colorClass}`}>
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="text-2xl font-bold tracking-tight text-gray-900">{value}</p>
        </div>
      </div>
      {subtitle && (
        <p className="mt-4 text-sm text-gray-500">{subtitle}</p>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });
  const { data: recentInvoices, isLoading: isLoadingRecent } = useGetRecentInvoices({ query: { queryKey: getGetRecentInvoicesQueryKey() } });
  const { data: revenue, isLoading: isLoadingRevenue } = useGetRevenueByMonth({ query: { queryKey: getGetRevenueByMonthQueryKey() } });

  if (isLoadingSummary || isLoadingRecent || isLoadingRevenue) {
    return (
      <div className="animate-pulse space-y-8">
        <div className="h-8 w-48 bg-gray-200 rounded-md"></div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 h-96 bg-gray-200 rounded-xl"></div>
          <div className="h-96 bg-gray-200 rounded-xl"></div>
        </div>
      </div>
    );
  }

  const chartData = revenue?.map(r => ({
    name: r.month,
    total: r.total
  })) || [];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Overview</h1>
        <Link 
          href="/invoices/new" 
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 shadow-sm"
        >
          Create Invoice
        </Link>
      </div>

      {summary && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard 
            title="Total Revenue" 
            value={formatCurrency(summary.totalRevenue)} 
            icon={ArrowUpRight}
            colorClass="bg-indigo-50 text-indigo-600"
          />
          <StatCard 
            title="Unpaid Amount" 
            value={formatCurrency(summary.unpaidAmount)} 
            icon={Clock}
            colorClass="bg-amber-50 text-amber-600"
          />
          <StatCard 
            title="Overdue Amount" 
            value={formatCurrency(summary.overdueAmount)} 
            icon={AlertCircle}
            colorClass="bg-red-50 text-red-600"
          />
          <StatCard 
            title="Total Clients" 
            value={summary.totalClients.toString()} 
            icon={Users}
            colorClass="bg-emerald-50 text-emerald-600"
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Chart */}
        <div className="lg:col-span-2 rounded-xl border border-gray-200 bg-white shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Revenue by Month</h2>
          <div className="h-72 w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#6B7280', fontSize: 12 }} 
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#6B7280', fontSize: 12 }}
                    tickFormatter={(value) => `$${value}`}
                    width={80}
                  />
                  <Tooltip 
                    cursor={{ fill: '#F3F4F6' }}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                    formatter={(value: number) => [formatCurrency(value), 'Revenue']}
                  />
                  <Bar dataKey="total" fill="#4F46E5" radius={[4, 4, 0, 0]} maxBarSize={50} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-gray-500">
                No revenue data available yet.
              </div>
            )}
          </div>
        </div>

        {/* Recent Invoices */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm flex flex-col">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Recent Invoices</h2>
            <Link href="/invoices" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
              View all
            </Link>
          </div>
          <div className="flex-1 overflow-y-auto p-0">
            {recentInvoices && recentInvoices.length > 0 ? (
              <ul className="divide-y divide-gray-100">
                {recentInvoices.map((invoice) => (
                  <li key={invoice.id}>
                    <Link href={`/invoices/${invoice.id}`} className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 text-gray-500">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{invoice.clientName || 'Unknown Client'}</p>
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <span>{invoice.invoiceNumber}</span>
                            <span>&bull;</span>
                            <span>{formatDate(invoice.dueDate)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-gray-900">{formatCurrency(invoice.total)}</p>
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium mt-1
                          ${invoice.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : ''}
                          ${invoice.status === 'overdue' ? 'bg-red-50 text-red-700' : ''}
                          ${invoice.status === 'sent' ? 'bg-blue-50 text-blue-700' : ''}
                          ${invoice.status === 'draft' ? 'bg-gray-100 text-gray-700' : ''}
                        `}>
                          {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                <FileText className="h-8 w-8 text-gray-300 mb-3" />
                <p className="text-sm text-gray-500">No invoices yet</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}