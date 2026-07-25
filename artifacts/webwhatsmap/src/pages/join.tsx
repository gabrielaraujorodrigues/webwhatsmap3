import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLocation } from 'wouter';
import { useCreateUser } from '@workspace/api-client-react';
import { useAppContext } from '@/context/AppContext';

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { MapPin } from 'lucide-react';

const joinSchema = z.object({
  whatsappName: z.string().min(1, 'Name is required'),
  whatsappNumber: z.string().min(5, 'Valid number required'),
  groupId: z.string().optional(),
});

type JoinFormValues = z.infer<typeof joinSchema>;

export default function Join() {
  const [, setLocation] = useLocation();
  const { setCurrentUser } = useAppContext();
  const createUser = useCreateUser();

  const form = useForm<JoinFormValues>({
    resolver: zodResolver(joinSchema),
    defaultValues: {
      whatsappName: '',
      whatsappNumber: '',
      groupId: '',
    },
  });

  const onSubmit = (data: JoinFormValues) => {
    createUser.mutate({
      data: {
        whatsappName: data.whatsappName,
        whatsappNumber: data.whatsappNumber,
        groupId: data.groupId || null,
      }
    }, {
      onSuccess: (user) => {
        setCurrentUser(user);
        setLocation('/avatar');
      }
    });
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden bg-background map-grid-pattern">
      {/* Neon background decorations */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/20 rounded-full blur-[120px] pointer-events-none" />

      <Card className="w-full max-w-md relative z-10 border-primary/20 bg-background/80 backdrop-blur-xl shadow-2xl neon-glow-primary">
        <CardHeader className="space-y-4 text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center neon-glow-primary">
            <MapPin className="w-8 h-8 text-primary" />
          </div>
          <div>
            <CardTitle className="text-3xl font-black tracking-tight neon-text-primary">WebWhatsMap</CardTitle>
            <CardDescription className="text-muted-foreground mt-2">
              The social map for your WhatsApp group
            </CardDescription>
          </div>
        </CardHeader>
        
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="whatsappName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>WhatsApp Name</FormLabel>
                    <FormControl>
                      <Input placeholder="John Doe" className="bg-card/50" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="whatsappNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>WhatsApp Number</FormLabel>
                    <FormControl>
                      <Input placeholder="+1234567890" className="bg-card/50" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="groupId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Group ID <span className="text-muted-foreground text-xs">(Optional)</span></FormLabel>
                    <FormControl>
                      <Input placeholder="party-weekend" className="bg-card/50" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                className="w-full h-12 text-lg font-bold bg-primary hover:bg-primary/90 text-primary-foreground transition-all hover:neon-glow-primary hover:scale-[1.02]"
                disabled={createUser.isPending}
              >
                {createUser.isPending ? 'Entering...' : 'Enter Neighborhood'}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
