"use client";

import React from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Copy, Check } from 'lucide-react';
import Image from 'next/image';
import { useToast } from '@/hooks/use-toast';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

export default function DepositPaymentPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { toast } = useToast();
    const [hasCopied, setHasCopied] = React.useState(false);

    const address = searchParams.get('address') || 'No Address Found';
    const amount = searchParams.get('amount') || '0';
    const network = searchParams.get('network') || 'Unknown Network';

    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${address}`;

    const handleCopy = () => {
        navigator.clipboard.writeText(address);
        setHasCopied(true);
        toast({
            title: "تم النسخ!",
            description: "تم نسخ عنوان المحفظة إلى الحافظة.",
        });
        setTimeout(() => setHasCopied(false), 2000);
    };

    return (
        <div className="max-w-md mx-auto">
             <div className="flex items-center gap-4 mb-6">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft />
                </Button>
                <h1 className="text-xl font-bold font-headline">إكمال الإيداع</h1>
            </div>
            <Card>
                <CardContent className="pt-6">
                    <div className="flex flex-col items-center text-center space-y-4">
                        <p className="text-muted-foreground">أرسل المبلغ المطلوب إلى العنوان أدناه</p>

                        <div className="p-4 bg-secondary rounded-lg">
                             <Image
                                src={qrCodeUrl}
                                alt="QR Code for deposit address"
                                width={200}
                                height={200}
                                data-ai-hint="qr code"
                             />
                        </div>

                        <div className="w-full space-y-1 text-sm">
                           <div className="flex justify-between">
                                <span className="text-muted-foreground">الكمية</span>
                                <span className="font-bold font-mono">{amount} USDT</span>
                           </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">الشبكة</span>
                                <span className="font-bold">{network}</span>
                           </div>
                        </div>

                        <div className="w-full space-y-2">
                             <Label htmlFor="deposit-address">عنوان الإيداع</Label>
                             <div className="relative">
                                <Input 
                                    id="deposit-address"
                                    readOnly 
                                    value={address}
                                    className="pr-12 text-center font-mono"
                                    dir="ltr"
                                />
                                <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Button 
                                            variant="ghost" 
                                            size="icon" 
                                            className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
                                            onClick={handleCopy}
                                        >
                                            {hasCopied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>نسخ العنوان</p>
                                    </TooltipContent>
                                </Tooltip>
                                </TooltipProvider>
                             </div>
                        </div>
                        
                        <p className="text-xs text-muted-foreground pt-4">
                            الرجاء عدم إغلاق هذه الصفحة. سيتم تحديث رصيدك تلقائيًا بعد تأكيد الإيداع على الشبكة.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}