import { useState } from "react";
import { useParams, Link, useLocation } from "wouter";
import { 
  useGetInvoice, 
  getGetInvoiceQueryKey,
  useDeleteInvoice,
  useUpdateInvoiceStatus,
  useAddLineItem,
  useDeleteLineItem,
  useGetMe
} from "@workspace/api-client-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ArrowLeft, Trash2, Plus, Download, Send, CheckCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@/components/ui/input";

const lineItemSchema = z.object({
  description: z.string().min(1, "Required"),
  quantity: z.coerce.number().min(1),
  unitPrice: z.coerce.number().min(0),
});

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const invoiceId = Number(id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [isAddingItem, setIsAddingItem] = useState(false);

  const { data: user } = useGetMe();
  
  const { data: invoice, isLoading, refetch } = useGetInvoice(invoiceId, {
    query: { enabled: !!invoiceId, queryKey: getGetInvoiceQueryKey(invoiceId) }
  });

  const deleteInvoice = useDeleteInvoice();
  const updateStatus = useUpdateInvoiceStatus();
  const addLineItem = useAddLineItem();
  const deleteLineItem = useDeleteLineItem();

  const form = useForm<z.infer<typeof lineItemSchema>>({
    resolver: zodResolver(lineItemSchema),
    defaultValues: { description: "", quantity: 1, unitPrice: 0 }
  });

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this invoice?")) {
      deleteInvoice.mutate({ id: invoiceId }, {
        onSuccess: () => {
          toast({ title: "Invoice deleted" });
          setLocation("/invoices");
        }
      });
    }
  };

  const handleStatusUpdate = (status: 'draft'|'sent'|'paid'|'overdue') => {
    updateStatus.mutate({ id: invoiceId, data: { status } }, {
      onSuccess: () => {
        toast({ title: `Marked as ${status}` });
        refetch();
      }
    });
  };

  const onAddLineItem = (values: z.infer<typeof lineItemSchema>) => {
    addLineItem.mutate({ id: invoiceId, data: values }, {
      onSuccess: () => {
        toast({ title: "Item added" });
        setIsAddingItem(false);
        form.reset();
        refetch();
      }
    });
  };

  const onRemoveLineItem = (itemId: number) => {
    deleteLineItem.mutate({ id: itemId }, {
      onSuccess: () => refetch()
    });
  };

  if (isLoading) return <div className="p-8 text-center">Loading invoice...</div>;
  if (!invoice) return <div className="p-8 text-center text-red-500">Invoice not found</div>;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <Link href="/invoices" className="inline-flex items-center text-sm text-gray-500 hover:text-gray-900 mb-4 transition-colors">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Invoices
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">{invoice.invoiceNumber}</h1>
            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-sm font-medium
              ${invoice.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/50' : ''}
              ${invoice.status === 'overdue' ? 'bg-red-50 text-red-700 border border-red-200/50' : ''}
              ${invoice.status === 'sent' ? 'bg-blue-50 text-blue-700 border border-blue-200/50' : ''}
              ${invoice.status === 'draft' ? 'bg-gray-100 text-gray-700 border border-gray-200' : ''}
            `}>
              {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
            </span>
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" className="text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" />
            </Button>
            
            {invoice.status === 'draft' && (
              <Button onClick={() => handleStatusUpdate('sent')} className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white">
                <Send className="h-4 w-4" /> Send Invoice
              </Button>
            )}
            
            {invoice.status === 'sent' && (
              <>
                <Button onClick={() => handleStatusUpdate('paid')} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white">
                  <CheckCircle className="h-4 w-4" /> Mark Paid
                </Button>
                <Button onClick={() => handleStatusUpdate('overdue')} variant="outline" className="text-amber-600 border-amber-200">
                  <Clock className="h-4 w-4 mr-2" /> Mark Overdue
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* The Invoice Document */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-xl overflow-hidden p-8 sm:p-12">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between border-b border-gray-200 pb-8 mb-8 gap-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 tracking-tight">INVOICE</h2>
            <p className="text-sm font-mono text-gray-500 mt-1">{invoice.invoiceNumber}</p>
            {invoice.title && <p className="text-lg font-medium text-gray-700 mt-2">{invoice.title}</p>}
          </div>
          
          <div className="text-left sm:text-right">
            <h3 className="font-bold text-gray-900 text-lg">{user?.businessName || 'Your Business'}</h3>
            <p className="text-gray-500 text-sm mt-1">{user?.email}</p>
          </div>
        </div>

        {/* Client & Dates */}
        <div className="flex flex-col sm:flex-row justify-between mb-12 gap-8">
          <div>
            <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Billed To</p>
            <p className="font-semibold text-gray-900 text-lg">{invoice.clientName || 'Unknown Client'}</p>
          </div>
          
          <div className="grid grid-cols-2 gap-8 text-left sm:text-right">
            <div>
              <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Date</p>
              <p className="font-medium text-gray-900">{formatDate(invoice.createdAt)}</p>
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Due Date</p>
              <p className="font-medium text-gray-900">{invoice.dueDate ? formatDate(invoice.dueDate) : 'On Receipt'}</p>
            </div>
          </div>
        </div>

        {/* Line Items */}
        <div className="mb-8">
          <table className="w-full text-left">
            <thead className="border-b-2 border-gray-900">
              <tr>
                <th className="py-3 text-sm font-semibold text-gray-900 uppercase tracking-wider">Description</th>
                <th className="py-3 text-sm font-semibold text-gray-900 uppercase tracking-wider text-right">Qty</th>
                <th className="py-3 text-sm font-semibold text-gray-900 uppercase tracking-wider text-right">Price</th>
                <th className="py-3 text-sm font-semibold text-gray-900 uppercase tracking-wider text-right">Total</th>
                <th className="py-3 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {invoice.lineItems?.map((item) => (
                <tr key={item.id}>
                  <td className="py-4 text-gray-900">{item.description}</td>
                  <td className="py-4 text-right text-gray-600 font-mono">{item.quantity}</td>
                  <td className="py-4 text-right text-gray-600 font-mono">{formatCurrency(item.unitPrice)}</td>
                  <td className="py-4 text-right text-gray-900 font-medium font-mono">{formatCurrency(item.amount)}</td>
                  <td className="py-4 text-right">
                    {invoice.status === 'draft' && (
                      <button onClick={() => onRemoveLineItem(item.id)} className="text-gray-400 hover:text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              
              {/* Add Item Form */}
              {invoice.status === 'draft' && isAddingItem && (
                <tr>
                  <td colSpan={5} className="py-4">
                    <form onSubmit={form.handleSubmit(onAddLineItem)} className="flex gap-2 items-start bg-gray-50 p-3 rounded-lg">
                      <div className="flex-1">
                        <Input placeholder="Description" className="bg-white h-9" {...form.register("description")} />
                      </div>
                      <div className="w-20">
                        <Input type="number" placeholder="Qty" className="bg-white h-9" {...form.register("quantity")} />
                      </div>
                      <div className="w-32">
                        <Input type="number" step="0.01" placeholder="Price" className="bg-white h-9" {...form.register("unitPrice")} />
                      </div>
                      <div className="flex gap-2">
                        <Button type="submit" size="sm" className="h-9">Add</Button>
                        <Button type="button" variant="ghost" size="sm" className="h-9" onClick={() => setIsAddingItem(false)}>Cancel</Button>
                      </div>
                    </form>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          
          {invoice.status === 'draft' && !isAddingItem && (
            <div className="mt-4">
              <Button variant="outline" size="sm" className="text-indigo-600 border-indigo-200 hover:bg-indigo-50" onClick={() => setIsAddingItem(true)}>
                <Plus className="h-4 w-4 mr-2" /> Add Line Item
              </Button>
            </div>
          )}
        </div>

        {/* Totals */}
        <div className="flex justify-end border-t-2 border-gray-900 pt-6">
          <div className="w-full max-w-xs space-y-3 text-right">
            <div className="flex justify-between text-xl font-bold text-gray-900">
              <span>Total</span>
              <span className="font-mono tracking-tight">{formatCurrency(invoice.total)}</span>
            </div>
          </div>
        </div>

        {/* Notes */}
        {invoice.notes && (
          <div className="mt-16 pt-8 border-t border-gray-200">
            <p className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Notes & Terms</p>
            <p className="text-sm text-gray-600 whitespace-pre-wrap">{invoice.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
}