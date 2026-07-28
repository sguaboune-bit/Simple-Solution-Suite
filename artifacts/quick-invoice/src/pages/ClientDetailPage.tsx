import { useParams, Link, useLocation } from "wouter";
import { 
  useGetClient,
  getGetClientQueryKey,
  useListInvoices, 
  getListInvoicesQueryKey,
  useDeleteClient,
  useUpdateClient
} from "@workspace/api-client-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { ArrowLeft, Mail, Phone, MapPin, Edit, Trash2, Plus, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

export default function ClientDetailPage() {
  const { id } = useParams();
  const clientId = Number(id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: client, isLoading: isClientLoading } = useGetClient(clientId, {
    query: { enabled: !!clientId, queryKey: getGetClientQueryKey(clientId) }
  });
  
  const { data: invoices, isLoading: isInvoicesLoading } = useListInvoices(
    { clientId },
    { query: { enabled: !!clientId, queryKey: getListInvoicesQueryKey({ clientId }) } }
  );

  const deleteClient = useDeleteClient();

  const handleDelete = () => {
    deleteClient.mutate({ id: clientId }, {
      onSuccess: () => {
        toast({ title: "Client deleted" });
        setLocation("/clients");
      },
      onError: () => {
        toast({ title: "Failed to delete", variant: "destructive" });
      }
    });
  };

  if (isClientLoading) return <div className="p-8 text-center">Loading...</div>;
  if (!client) return <div className="p-8 text-center text-red-500">Client not found</div>;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/clients" className="inline-flex items-center text-sm text-gray-500 hover:text-gray-900 mb-4 transition-colors">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Clients
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">{client.name}</h1>
          <div className="flex gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Delete Client</DialogTitle>
                  <DialogDescription>
                    Are you sure you want to delete {client.name}? This action cannot be undone.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="outline">Cancel</Button>
                  <Button variant="destructive" onClick={handleDelete} disabled={deleteClient.isPending}>
                    {deleteClient.isPending ? "Deleting..." : "Delete"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Client Info Card */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h2>
          <div className="space-y-4">
            {client.email ? (
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-gray-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Email</p>
                  <p className="text-sm text-gray-600">{client.email}</p>
                </div>
              </div>
            ) : null}
            {client.phone ? (
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-gray-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Phone</p>
                  <p className="text-sm text-gray-600">{client.phone}</p>
                </div>
              </div>
            ) : null}
            {client.address ? (
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-gray-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-900">Address</p>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap">{client.address}</p>
                </div>
              </div>
            ) : null}
            {!client.email && !client.phone && !client.address && (
              <p className="text-sm text-gray-500 italic">No contact details provided.</p>
            )}
          </div>
        </div>

        {/* Client Invoices */}
        <div className="lg:col-span-2 rounded-xl border border-gray-200 bg-white shadow-sm flex flex-col">
          <div className="p-6 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Invoices</h2>
            <Link 
              href="/invoices/new" 
              className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              <Plus className="h-4 w-4 mr-1" />
              New Invoice
            </Link>
          </div>
          
          <div className="flex-1">
            {isInvoicesLoading ? (
              <div className="p-8 text-center text-gray-500">Loading...</div>
            ) : invoices && invoices.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-gray-50 text-gray-600 font-medium border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-3">Number</th>
                      <th className="px-6 py-3">Date</th>
                      <th className="px-6 py-3">Amount</th>
                      <th className="px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {invoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-gray-50 group">
                        <td className="px-6 py-3">
                          <Link href={`/invoices/${inv.id}`} className="font-semibold text-gray-900 group-hover:text-indigo-600">
                            {inv.invoiceNumber}
                          </Link>
                        </td>
                        <td className="px-6 py-3 text-gray-600">{formatDate(inv.createdAt)}</td>
                        <td className="px-6 py-3 font-medium text-gray-900">{formatCurrency(inv.total)}</td>
                        <td className="px-6 py-3">
                          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium
                            ${inv.status === 'paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/50' : ''}
                            ${inv.status === 'overdue' ? 'bg-red-50 text-red-700 border border-red-200/50' : ''}
                            ${inv.status === 'sent' ? 'bg-blue-50 text-blue-700 border border-blue-200/50' : ''}
                            ${inv.status === 'draft' ? 'bg-gray-100 text-gray-700 border border-gray-200' : ''}
                          `}>
                            {inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center p-12 text-center">
                <FileText className="h-10 w-10 text-gray-300 mb-3" />
                <p className="text-sm text-gray-500 max-w-xs">
                  This client doesn't have any invoices yet.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}