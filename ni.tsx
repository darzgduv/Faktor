"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

// Dummy icon for Tron
const TronIcon = () => (
    <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 me-2">
        <title>TRON</title>
        <path d="M22.566 14.238l-8.09 4.673-3.692-2.133V7.22l3.692-2.133 8.09 4.673zm-8.816 5.089l8.816-5.09-3.418-1.973-5.398 3.117zm0-14.763v4.266l-5.399-3.117L6.77 3.58l5.398 3.118zM1.433 11.08l3.693 2.133v4.266L1.433 12.8v-1.72zm13.117 3.843l-4.46-2.574-4.458 2.574V8.526l4.458 2.574 4.46-2.574z" fill="currentColor"/>
    </svg>
);

export default function DepositPage() {
    const [amount, setAmount] = useState('50');
    const [network, setNetwork] = useState('USDT-TRC20');
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();
    const [user] = useAuthState(auth);
    const { toast } = useToast();

    const handleDeposit = async () => {
        if (!user) {
            toast({ title: "خطأ", description: "يجب عليك تسجيل الدخول أولاً.", variant: "destructive" });
            return;
        }
        if (!amount || parseFloat(amount) <= 0) {
            toast({ title: "خطأ", description: "الرجاء إدخال مبلغ صحيح.", variant: "destructive" });
            return;
        }

        setIsLoading(true);

        try {
            // Generate a simulated unique address
            const depositAddress = `T${user.uid.slice(0, 10)}${Date.now()}`;
            
            // Create a pending deposit record in Firestore
            await addDoc(collection(db, 'deposits'), {
                userId: user.uid,
                amount: parseFloat(amount),
                network: network,
                address: depositAddress,
                status: 'pending',
                timestamp: serverTimestamp(),
            });

            // Navigate to the payment page
            router.push(`/deposit/payment?address=${depositAddress}&amount=${amount}&network=${network}`);

        } catch (error) {
            console.error("Error creating deposit request: ", error);
            toast({ title: "خطأ", description: "فشل إنشاء طلب الإيداع.", variant: "destructive" });
            setIsLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto">
            <div className="flex items-center gap-4 mb-6">
                <Button variant="ghost" size="icon" asChild>
                    <Link href="/wallet">
                        <ArrowLeft />
                    </Link>
                </Button>
                <h1 className="text-xl font-bold font-headline">شحن</h1>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>إنشاء طلب إيداع</CardTitle>
                    <CardDescription>اختر الشبكة وأدخل المبلغ للمتابعة.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="network">الشبكة</Label>
                        <Select value={network} onValueChange={setNetwork}>
                            <SelectTrigger id="network">
                                <SelectValue>
                                    <div className="flex items-center">
                                       <TronIcon />
                                       USDT-TRC20
                                    </div>
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="USDT-TRC20">
                                    <div className="flex items-center">
                                        <TronIcon />
                                        USDT-TRC20
                                    </div>
                                </SelectItem>
                                {/* Add other networks here if needed */}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="amount">الكمية</Label>
                        <Input 
                            id="amount" 
                            type="number" 
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="50"
                            disabled={isLoading}
                        />
                    </div>
                    
                    <Button onClick={handleDeposit} className="w-full" size="lg" disabled={isLoading || !amount || parseFloat(amount) <= 0}>
                        {isLoading && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
                        شحن
                    </Button>
                    
                    <p className="text-center text-xs text-muted-foreground px-4">
                        تحويل باستخدام محفظتك أو الصرف. بعد اكتمال عملية إعادة الشحن، سيتم إيداع المبلغ تلقائيا في حسابك بعد موافقة الإدارة.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}