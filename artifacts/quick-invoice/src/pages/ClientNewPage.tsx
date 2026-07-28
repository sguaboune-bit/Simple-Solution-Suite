import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation } from "wouter";
import { useCreateClient } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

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
import { Textarea } from "@/components/ui/textarea";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email").or(z.literal("")).optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
});

export default function ClientNewPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createClient = useCreateClient();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      address: "",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    createClient.mutate(
      { data: values },
      {
        onSuccess: (client) => {
          toast({
            title: "Client created",
            description: "The new client has been added to your roster.",
          });
          setLocation(`/clients/${client.id}`);
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to create client.",
            variant: "destructive",
          });
        },
      }
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <Link href="/clients" className="inline-flex items-center text-sm text-gray-500 hover:text-gray-900 mb-4 transition-colors">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Clients
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">New Client</h1>
        <p className="text-gray-500 mt-1">Add a new client to start sending invoices.</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 sm:p-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-700 font-semibold">Client Name / Business</FormLabel>
                  <FormControl>
                    <Input placeholder="Acme Corp" className="h-11 bg-gray-50" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-700 font-semibold">Email Address (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="billing@acme.com" type="email" className="h-11 bg-gray-50" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-gray-700 font-semibold">Phone Number (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="(555) 123-4567" className="h-11 bg-gray-50" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-gray-700 font-semibold">Billing Address (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="123 Business Rd&#10;Suite 100&#10;City, State 12345" 
                      className="resize-none min-h-[100px] bg-gray-50" 
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
              <Button type="button" variant="outline" onClick={() => setLocation("/clients")}>
                Cancel
              </Button>
              <Button type="submit" disabled={createClient.isPending} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                {createClient.isPending ? "Saving..." : "Save Client"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}