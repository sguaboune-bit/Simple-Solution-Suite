import { Link, useLocation } from "wouter";
import { useUser, useClerk } from "@clerk/react";
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  Settings, 
  LogOut, 
  Plus,
  CreditCard
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";

export default function Shell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { signOut } = useClerk();
  const { user } = useUser();
  const { data: dbUser } = useGetMe({
    query: { queryKey: getGetMeQueryKey() }
  });

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Invoices", href: "/invoices", icon: FileText },
    { name: "Clients", href: "/clients", icon: Users },
  ];

  return (
    <div className="flex min-h-screen bg-gray-50/50">
      {/* Sidebar */}
      <div className="hidden w-64 flex-col border-r border-gray-200 bg-sidebar sm:flex">
        <div className="flex h-16 shrink-0 items-center px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
              <CreditCard className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">QuickInvoice</span>
          </div>
        </div>
        
        <div className="flex flex-1 flex-col overflow-y-auto px-3 py-4">
          <div className="space-y-1 mb-8">
            <Link href="/invoices/new" className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 active:bg-indigo-800 shadow-sm transition-colors mb-6">
              <Plus className="h-4 w-4" />
              New Invoice
            </Link>
            
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-3">
              Navigation
            </div>
            {navigation.map((item) => {
              const isActive = location === item.href || (item.href !== "/dashboard" && location.startsWith(item.href));
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive 
                      ? "bg-gray-800 text-white" 
                      : "text-gray-400 hover:bg-gray-800 hover:text-white"
                  )}
                >
                  <item.icon className={cn("h-5 w-5", isActive ? "text-indigo-400" : "text-gray-500")} />
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="border-t border-gray-800 p-4">
          <Link
            href="/settings"
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors mb-1",
              location === "/settings"
                ? "bg-gray-800 text-white"
                : "text-gray-400 hover:bg-gray-800 hover:text-white"
            )}
          >
            <Settings className="h-5 w-5 text-gray-500" />
            Settings
          </Link>
          <button
            onClick={() => signOut()}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
          >
            <LogOut className="h-5 w-5 text-gray-500" />
            Sign out
          </button>
          
          <div className="mt-4 flex items-center gap-3 px-3">
            <img src={user?.imageUrl} alt="" className="h-8 w-8 rounded-full border border-gray-700 bg-gray-800" />
            <div className="flex flex-col truncate">
              <span className="text-sm font-medium text-white truncate">
                {dbUser?.businessName || user?.fullName || user?.emailAddresses[0].emailAddress}
              </span>
              <span className="text-xs text-gray-500 truncate">
                {dbUser?.plan === 'premium' ? (
                  <span className="text-indigo-400 font-semibold">Premium Plan</span>
                ) : (
                  <span>Free Plan</span>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-6xl p-6 lg:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}