import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useGetMe, getGetMeQueryKey, useUpdateMe, useUpgradePlan } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Building2, Mail, CreditCard, Sparkles, AlertCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useEffect } from "react";

const profileSchema = z.object({
  businessName: z.string().optional(),
  email: z.string().email("Invalid email").or(z.literal("")).optional(),
});

export default function SettingsPage() {
  const { toast } = useToast();
  const { data: user, refetch } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });
  const updateMe = useUpdateMe();
  const upgradePlan = useUpgradePlan();

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      businessName: "",
      email: "",
    },
  });

  useEffect(() => {
    if (user) {
      form.reset({
        businessName: user.businessName || "",
        email: user.email || "",
      });
    }
  }, [user, form]);

  const onUpdateProfile = (values: z.infer<typeof profileSchema>) => {
    updateMe.mutate({ data: values }, {
      onSuccess: () => {
        toast({ title: "Profile updated successfully" });
        refetch();
      },
      onError: () => {
        toast({ title: "Failed to update profile", variant: "destructive" });
      }
    });
  };

  const handleUpgrade = () => {
    upgradePlan.mutate(undefined, {
      onSuccess: () => {
        toast({ title: "Upgraded to Premium!", description: "You now have unlimited clients and invoices." });
        refetch();
      }
    });
  };

  if (!user) return <div className="p-8">Loading...</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">Settings</h1>
        <p className="text-gray-500 mt-1">Manage your business profile and subscription.</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Building2 className="h-5 w-5 text-gray-400" />
            Business Profile
          </h2>
          <p className="text-sm text-gray-500 mt-1">This information appears on your invoices.</p>
        </div>
        
        <div className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onUpdateProfile)} className="space-y-6">
              <FormField
                control={form.control}
                name="businessName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-700 font-semibold">Business Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Acme Consulting LLC" className="bg-gray-50 h-11" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-700 font-semibold">Business Email</FormLabel>
                    <FormControl>
                      <Input placeholder="billing@acme.com" type="email" className="bg-gray-50 h-11" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end">
                <Button type="submit" disabled={updateMe.isPending} className="bg-gray-900 hover:bg-gray-800 text-white">
                  {updateMe.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-gray-400" />
            Subscription Plan
          </h2>
        </div>
        
        <div className="p-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-xl font-bold text-gray-900">
                  {user.plan === 'premium' ? 'Premium Plan' : 'Free Plan'}
                </span>
                {user.plan === 'premium' && (
                  <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wide">
                    Active
                  </span>
                )}
              </div>
              
              {user.plan === 'free' ? (
                <div className="space-y-3">
                  <p className="text-sm text-gray-600">You are on the free plan. Limits apply:</p>
                  <ul className="text-sm text-gray-600 space-y-1">
                    <li className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${user.clientCount >= 3 ? 'bg-red-500' : 'bg-emerald-500'}`}></span>
                      {user.clientCount} / 3 Clients
                    </li>
                    <li className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${user.invoiceCount >= 5 ? 'bg-red-500' : 'bg-emerald-500'}`}></span>
                      {user.invoiceCount} / 5 Invoices per month
                    </li>
                  </ul>
                  {(user.clientCount >= 3 || user.invoiceCount >= 5) && (
                    <div className="flex items-start gap-2 bg-amber-50 text-amber-800 p-3 rounded-md text-sm mt-4">
                      <AlertCircle className="h-5 w-5 shrink-0" />
                      <p>You have reached the limits of the free plan. Upgrade to Premium to continue growing.</p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-600 mt-2">
                  You have unlimited access to all features. Thank you for supporting QuickInvoice!
                </p>
              )}
            </div>

            {user.plan === 'free' && (
              <div className="bg-gradient-to-br from-indigo-900 to-indigo-700 p-6 rounded-xl w-full md:w-auto shadow-lg text-white">
                <h3 className="font-bold text-lg mb-2 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-indigo-300" />
                  Upgrade to Premium
                </h3>
                <p className="text-indigo-100 text-sm mb-6">Unlimited clients & invoices.</p>
                <Button 
                  onClick={handleUpgrade} 
                  disabled={upgradePlan.isPending}
                  className="w-full bg-white text-indigo-900 hover:bg-gray-100 font-bold"
                >
                  {upgradePlan.isPending ? "Processing..." : "Upgrade Now"}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}