import { Link } from "wouter";
import { useListClients, getListClientsQueryKey } from "@workspace/api-client-react";
import { Plus, Search, Mail, Phone, MapPin, Users } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function ClientsPage() {
  const { data: clients, isLoading } = useListClients({ query: { queryKey: getListClientsQueryKey() } });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Clients</h1>
        <Link 
          href="/clients/new" 
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Add Client
        </Link>
      </div>

      <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search clients..." 
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-48 rounded-xl border border-gray-200 bg-white animate-pulse"></div>
          ))}
        </div>
      ) : clients && clients.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {clients.map(client => (
            <Link key={client.id} href={`/clients/${client.id}`} className="group block h-full">
              <div className="h-full rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:shadow-md hover:border-indigo-200 flex flex-col">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors truncate pr-4">{client.name}</h3>
                </div>
                
                <div className="space-y-3 flex-1">
                  {client.email && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Mail className="h-4 w-4 text-gray-400 shrink-0" />
                      <span className="truncate">{client.email}</span>
                    </div>
                  )}
                  {client.phone && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Phone className="h-4 w-4 text-gray-400 shrink-0" />
                      <span className="truncate">{client.phone}</span>
                    </div>
                  )}
                  {client.address && (
                    <div className="flex items-start gap-2 text-sm text-gray-600">
                      <MapPin className="h-4 w-4 text-gray-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{client.address}</span>
                    </div>
                  )}
                </div>
                
                <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                  <span>Added {formatDate(client.createdAt)}</span>
                  <span className="text-indigo-600 font-medium group-hover:underline">View Details &rarr;</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col items-center justify-center p-16 text-center">
          <div className="h-16 w-16 rounded-full bg-indigo-50 flex items-center justify-center mb-6">
            <Users className="h-8 w-8 text-indigo-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">No clients yet</h3>
          <p className="text-gray-500 max-w-sm mx-auto mb-8 leading-relaxed">
            Add your first client to start creating invoices and tracking payments.
          </p>
          <Link 
            href="/clients/new" 
            className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-6 py-3 text-sm font-medium text-white hover:bg-indigo-700 shadow-sm transition-colors"
          >
            Add your first client
          </Link>
        </div>
      )}
    </div>
  );
}