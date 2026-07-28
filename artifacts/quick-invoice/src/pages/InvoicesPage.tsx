import { useState } from "react";
import { Link } from "wouter";
import { useListInvoices, getListInvoicesQueryKey, ListInvoicesStatus } from "@workspace/api-client-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Plus, Search, Filter } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function InvoicesPage() {
  const [statusFilter, setStatusFilter] = useState<ListInvoicesStatus | "all">("all");
  
  const { data: invoices, isLoading } = useListInvoices(
    statusFilter === "all" ? undefined : { status: statusFilter },
    { query: { queryKey: getListInvoicesQueryKey(statusFilter === "all" ? undefined : { status: statusFilter }) } }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Invoices</h1>
        <Link 
          href="/invoices/new" 
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Create Invoice
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search invoices..." 
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="h-4 w-4 text-gray-400" />
          <Select 
            value={statusFilter} 
            onValueChange={(v) => setStatusFilter(v as ListInvoicesStatus | "all")}
          >
            <SelectTrigger className="w-[140px] border-gray-200">
              <SelectValue placeholder="Filter Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
              <SelectItem value="sent">Sent</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-500">Loading invoices...</div>
        ) : invoices && invoices.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4">Invoice</th>
                  <th className="px-6 py-4">Client</th>
                  <th className="px-6 py-4">Date / Due</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-6 py-4">
                      <Link href={`/invoices/${invoice.id}`} className="font-semibold text-gray-900 group-hover:text-indigo-600">
                        {invoice.invoiceNumber}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {invoice.clientName || '—'}
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      <div>{formatDate(invoice.createdAt)}</div>
                      <div className="text-xs text-gray-400 mt-0.5">Due: {formatDate(invoice.dueDate) || '—'}</div>
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-900">
                      {formatCurrency(invoice.total)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium
                        ${invoice.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/50' : ''}
                        ${invoice.status === 'overdue' ? 'bg-red-50 text-red-700 border border-red-200/50' : ''}
                        ${invoice.status === 'sent' ? 'bg-blue-50 text-blue-700 border border-blue-200/50' : ''}
                        ${invoice.status === 'draft' ? 'bg-gray-100 text-gray-700 border border-gray-200' : ''}
                      `}>
                        {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <div className="h-12 w-12 rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <Plus className="h-6 w-6 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">No invoices found</h3>
            <p className="mt-1 text-sm text-gray-500 max-w-sm">
              Get started by creating a new invoice or change your filters.
            </p>
            <div className="mt-6">
              <Link 
                href="/invoices/new" 
                className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 shadow-sm"
              >
                Create your first invoice
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}