import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLocation } from 'wouter';
import { useCreateUser } from '@workspace/api-client-react';
import { useAppContext } from '@/context/AppContext';

import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

const joinSchema = z.object({
  whatsappName: z.string().min(1, 'Nome é obrigatório'),
  whatsappNumber: z.string().min(5, 'Número inválido'),
});

type JoinFormValues = z.infer<typeof joinSchema>;

export default function Join() {
  const [, setLocation] = useLocation();
  const { setCurrentUser } = useAppContext();
  const createUser = useCreateUser();

  const form = useForm<JoinFormValues>({
    resolver: zodResolver(joinSchema),
    defaultValues: { whatsappName: '', whatsappNumber: '' },
  });

  const onSubmit = (data: JoinFormValues) => {
    createUser.mutate({
      data: {
        whatsappName: data.whatsappName,
        whatsappNumber: data.whatsappNumber,
        groupId: null,
      }
    }, {
      onSuccess: (user) => {
        setCurrentUser(user);
        setLocation('/avatar');
      }
    });
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden bg-[#0a0a0f]">
      {/* Animated background blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-[#00c851]/10 blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] rounded-full bg-[#00c851]/8 blur-[100px] animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] rounded-full bg-[#1eff7a]/5 blur-[80px]" />
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: 'linear-gradient(#00c851 1px, transparent 1px), linear-gradient(90deg, #00c851 1px, transparent 1px)',
          backgroundSize: '50px 50px'
        }} />
      </div>

      <div className="relative z-10 w-full max-w-sm px-6">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="w-20 h-20 rounded-3xl bg-[#00c851]/15 border border-[#00c851]/40 flex items-center justify-center mx-auto mb-5 shadow-[0_0_40px_#00c85140]">
            <span className="text-4xl">🗺️</span>
          </div>
          <h1 className="text-4xl font-black text-white mb-2" style={{ textShadow: '0 0 30px #00c85180' }}>
            WebWhatsMap
          </h1>
          <p className="text-[#00c851]/70 text-sm font-medium">O bairro virtual do seu grupo</p>
        </div>

        {/* Form card */}
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-7 shadow-2xl">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FormField
                control={form.control}
                name="whatsappName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/80 text-sm font-semibold">Seu nome no WhatsApp</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="João Silva"
                        className="bg-white/8 border-white/15 text-white placeholder:text-white/30 rounded-2xl h-12 focus:border-[#00c851]/60 focus:shadow-[0_0_0_3px_#00c85120] transition-all"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-400 text-xs" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="whatsappNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/80 text-sm font-semibold">Número do WhatsApp</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="+55 11 99999-9999"
                        className="bg-white/8 border-white/15 text-white placeholder:text-white/30 rounded-2xl h-12 focus:border-[#00c851]/60 focus:shadow-[0_0_0_3px_#00c85120] transition-all"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-red-400 text-xs" />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                disabled={createUser.isPending}
                className="w-full h-13 rounded-2xl font-bold text-base mt-2 text-white transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                style={{
                  background: 'linear-gradient(135deg, #00c851, #00a844)',
                  boxShadow: '0 0 30px #00c85150, 0 4px 20px #00c85130',
                  height: '52px'
                }}
              >
                {createUser.isPending ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Entrando...
                  </span>
                ) : (
                  '🏘️ Entrar no Bairro'
                )}
              </Button>
            </form>
          </Form>
        </div>

        <p className="text-center text-white/20 text-xs mt-6">
          Bairro virtual • Tempo real • Diversão garantida
        </p>
      </div>
    </div>
  );
}
