"use client";

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Area,
  Bar,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowUp, ArrowDown, ChevronDown, Loader2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuthState } from 'react-firebase-hooks/auth';
import { useCollection, useDocumentData } from 'react-firebase-hooks/firestore';
import { auth, db } from '@/lib/firebase';
import { doc, runTransaction, collection, addDoc, serverTimestamp, query, where, orderBy, limit, onSnapshot, setDoc } from 'firebase/firestore';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'next/navigation';

// Generate more realistic candlestick data
const generateInitialData = (numPoints = 50) => {
  let lastClose = 100;
  const data = [];
  for (let i = 0; i < numPoints; i++) {
    const open = lastClose + (Math.random() - 0.5) * 2;
    const close = open + (Math.random() - 0.48) * 5; // Tend to go up slightly
    const high = Math.max(open, close) + Math.random() * 2;
    const low = Math.min(open, close) - Math.random() * 2;
    data.push({
      time: new Date(Date.now() - (numPoints - i) * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      value: [open, high, low, close],
    });
    lastClose = close;
  }
  return data;
};

const Candlestick = (props: any) => {
  const { x, y, width, height, value } = props;
  const [open, high, low, close] = value;
  const isRising = close > open;
  const color = isRising ? '#22c55e' : '#ef4444'; // Green for rising, Red for falling
  const ratio = Math.abs(height / (high - low));

  return (
    <g stroke={color} fill={color} strokeWidth="1">
      <path
        d={`M ${x + width / 2},${y + (high - Math.max(open, close)) * ratio} L ${x + width / 2},${y + (high - Math.min(open, close)) * ratio}`}
      />
      <rect
        x={x}
        y={y + (high - Math.max(open, close)) * ratio}
        width={width}
        height={Math.max(1, (Math.max(open, close) - Math.min(open, close)) * ratio)}
      />
    </g>
  );
};


export default function TradingPage() {
    const { toast } = useToast();
    const router = useRouter();
    const [user, authLoading] = useAuthState(auth);
    const [userData, userDataLoading] = useDocumentData(user ? doc(db, 'users', user.uid) : null);
    
    const [data, setData] = useState(() => generateInitialData());
    const [amount, setAmount] = useState("10");
    const [timeLeft, setTimeLeft] = useState(60);
    const [isBetting, setIsBetting] = useState(false);
    const [adminControl, setAdminControl] = useState<{ direction: 'up' | 'down' | null, timestamp: Date | null }>({ direction: null, timestamp: null });

    const tradesQuery = user ? query(
        collection(db, 'trades'), 
        where('userId', '==', user.uid), 
        orderBy('timestamp', 'desc'),
        limit(10)
    ) : null;
    const [tradesSnapshot] = useCollection(tradesQuery);
    const activeTrade = tradesSnapshot?.docs.find(doc => doc.data().status === 'pending');

    // Listen for admin control
    useEffect(() => {
        const chartControlRef = doc(db, 'settings', 'chartControl');
        const unsubscribe = onSnapshot(chartControlRef, (doc) => {
            const data = doc.data();
            if (data?.nextDirection && data.timestamp) {
                setAdminControl({ direction: data.nextDirection, timestamp: data.timestamp.toDate() });
            } else {
                 setAdminControl({ direction: null, timestamp: null });
            }
        });
        return () => unsubscribe();
    }, []);

    const domain = useMemo(() => {
        if (!data || data.length === 0) return [0, 0];
        const values = data.flatMap(d => Array.isArray(d.value) ? d.value : []);
        if (values.length === 0) return [0, 0];
        const buffer = (Math.max(...values) - Math.min(...values)) * 0.1;
        return [Math.min(...values) - buffer, Math.max(...values) + buffer];
    }, [data]);

    const currentPrice = data.length > 0 ? data[data.length - 1].value[3] : 0;
    
    const processTradeResult = useCallback(async (trade: any, finalPrice: number) => {
        if (!trade) return;
    
        const tradeData = trade.data();
        const tradeRef = doc(db, 'trades', trade.id);
        const userRef = doc(db, 'users', tradeData.userId);
    
        const didWin = (tradeData.direction === 'up' && finalPrice > tradeData.entryPrice) || 
                       (tradeData.direction === 'down' && finalPrice < tradeData.entryPrice);
    
        try {
            await runTransaction(db, async (transaction) => {
                 const userDoc = await transaction.get(userRef);
                 if (!userDoc.exists()) throw new Error("User not found");
                 
                 if (didWin) {
                    const profit = tradeData.amount * 0.92;
                    const amountToReturn = tradeData.amount + profit;
                    const newBalance = (userDoc.data().balance || 0) + amountToReturn;
                    transaction.update(userRef, { balance: newBalance });
                    transaction.update(tradeRef, { status: 'win', exitPrice: finalPrice });
                    toast({ title: "🎉 ربحت!", description: `لقد ربحت ${profit.toFixed(2)}$ وتمت إضافتها إلى رصيدك.`, variant: 'default' });
                } else {
                    transaction.update(tradeRef, { status: 'loss', exitPrice: finalPrice });
                    toast({ title: " خسرت 😕", description: `حظ أوفر في المرة القادمة.`, variant: "destructive" });
                }
            });
        } catch (error) {
            console.error("Error processing trade result: ", error);
            if (didWin) {
                 toast({ title: "خطأ في معالجة الربح", description: "حدث خطأ أثناء إضافة الأرباح لرصيدك.", variant: "destructive" });
            }
        }
    }, [toast]);
    
    // Main timer for countdown and chart updates
    useEffect(() => {
        const timer = setInterval(() => {
            setTimeLeft(prev => {
                const newTimeLeft = prev - 1;
                
                if (newTimeLeft <= 0) { // Time's up, process result and reset
                    setData(currentData => {
                        if (activeTrade) {
                           const finalPrice = currentData[currentData.length - 1].value[3];
                           // Pass the latest price to the processing function
                           processTradeResult(activeTrade, finalPrice); 
                        }
                        return currentData; 
                    });
                    return 60; // Reset timer
                }
                
                if (newTimeLeft % 5 === 0) { // Every 5 seconds, generate a new candle
                    setData(prevData => {
                        const newData = [...prevData];
                        const lastPoint = newData[newData.length - 1];
                        let lastClose = lastPoint.value[3];

                        const isAdminActive = adminControl.timestamp && (new Date().getTime() - adminControl.timestamp.getTime()) < 120000;

                        let direction: 'up' | 'down' | 'random' = 'random';
                        if (isAdminActive && adminControl.direction) {
                            direction = adminControl.direction;
                        } else if (activeTrade && newTimeLeft < 10) { 
                            const tradeDirection = activeTrade.data().direction;
                            direction = tradeDirection === 'up' ? 'down' : 'up';
                        }
                        
                        const open = lastClose;
                        const randomFactor = Math.random() * 2.5;
                        let close;

                        if (direction === 'up') {
                            close = open + randomFactor;
                        } else if (direction === 'down') {
                            close = open - randomFactor;
                        } else {
                            close = open + (Math.random() - 0.5) * 5;
                        }
                        
                        const high = Math.max(open, close) + Math.random();
                        const low = Math.min(open, close) - Math.random();
                        const newPoint = {
                            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                            value: [open, high, low, close],
                        };
                        
                        if (isAdminActive) {
                            setDoc(doc(db, 'settings', 'chartControl'), { nextDirection: null }, { merge: true });
                        }
                        
                        return [...newData.slice(1), newPoint];
                    });
                } else { // Live movement within the same candle
                     setData(prevData => {
                        const newData = [...prevData];
                        const currentPoint = newData[newData.length - 1];
                        const [open, high, low, close] = currentPoint.value;
                        
                        const newClose = close + (Math.random() - 0.5) * 1.5;
                        const newHigh = Math.max(high, newClose);
                        const newLow = Math.min(low, newClose);

                        currentPoint.value = [open, newHigh, newLow, newClose];
                        return newData;
                     });
                }

                return newTimeLeft;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [activeTrade, adminControl, processTradeResult]);


    const handlePlaceBet = async (direction: 'up' | 'down') => {
        if (!user || !userData) {
            toast({ title: "خطأ", description: "يجب تسجيل الدخول لوضع صفقة.", variant: "destructive" });
            return;
        }
        if (activeTrade) {
             toast({ title: "خطأ", description: "لديك صفقة نشطة بالفعل.", variant: "destructive" });
            return;
        }

        const betAmount = parseFloat(amount);
        if (isNaN(betAmount) || betAmount <= 0) {
            toast({ title: "خطأ", description: "الرجاء إدخال مبلغ صحيح.", variant: "destructive" });
            return;
        }
        if (userData.balance < betAmount) {
            toast({ 
                title: "رصيد غير كافٍ", 
                description: "رصيدك الحالي لا يكفي لإتمام هذه الصفقة. انقر هنا للإيداع.",
                variant: "destructive",
                onClick: () => router.push('/deposit'),
                duration: 5000,
            });
            return;
        }

        setIsBetting(true);
        const userRef = doc(db, 'users', user.uid);
        const tradesCollectionRef = collection(db, 'trades');
        
        try {
            await runTransaction(db, async (transaction) => {
                const userDoc = await transaction.get(userRef);
                if (!userDoc.exists()) {
                    throw new Error("User document does not exist!");
                }

                const currentBalance = userDoc.data().balance || 0;
                if (currentBalance < betAmount) {
                    throw new Error("رصيد غير كافٍ!");
                }
                const newBalance = currentBalance - betAmount;
                
                transaction.update(userRef, { balance: newBalance });
                transaction.set(doc(tradesCollectionRef), {
                    userId: user.uid,
                    amount: betAmount,
                    direction,
                    entryPrice: currentPrice,
                    status: 'pending',
                    timestamp: serverTimestamp(),
                });
            });

            toast({
                title: "تم وضع الصفقة بنجاح",
                description: `تم خصم ${betAmount.toFixed(2)}$ من رصيدك. انتظر انتهاء الجولة.`,
                variant: "default",
            });

        } catch (error: any) {
            console.error("Error placing bet: ", error);
            toast({ title: "فشل وضع الصفقة", description: error.message, variant: "destructive" });
        } finally {
            setIsBetting(false);
        }
    }
    
    const loading = authLoading || userDataLoading || isBetting;
    const recentTrades = tradesSnapshot?.docs.map(doc => ({ id: doc.id, ...doc.data() })) || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[calc(100vh-10rem)]">
        <div className="lg:col-span-3 flex flex-col h-full">
            <Card className="flex-1 flex flex-col">
                 <CardHeader className="flex flex-row items-center justify-between">
                    <div className="flex items-center gap-4">
                         <CardTitle>AED/CNY OTC</CardTitle>
                         <Select defaultValue="1m">
                            <SelectTrigger className="w-[100px]">
                                <SelectValue placeholder="Timeframe" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="1m">1m</SelectItem>
                                <SelectItem value="5m">5m</SelectItem>
                                <SelectItem value="15m">15m</SelectItem>
                                <SelectItem value="1h">1H</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="text-right">
                        <p className="text-sm text-muted-foreground">الوقت المتبقي</p>
                        <p className="text-lg font-mono font-bold">00:{timeLeft.toString().padStart(2, '0')}</p>
                    </div>
                </CardHeader>
                <CardContent className="flex-1 relative">
                    <ResponsiveContainer width="100%" height="100%">
                         <ComposedChart data={data} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
                            <defs>
                                <linearGradient id="gradient-area" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#82ca9d" stopOpacity={0.1}/>
                                <stop offset="95%" stopColor="#82ca9d" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <XAxis dataKey="time" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                            <YAxis domain={domain} orientation="right" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} tickLine={false} axisLine={false} />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: 'hsl(var(--background))',
                                    borderColor: 'hsl(var(--border))',
                                }}
                            />
                            {activeTrade && (
                                <ReferenceLine y={activeTrade.data().entryPrice} label={{ value: 'سعر الدخول', position: 'insideTopLeft', fill: 'hsl(var(--foreground))' }} stroke="hsl(var(--accent))" strokeDasharray="3 3" />
                            )}
                            <Area type="monotone" dataKey={d => d.value[3]} stroke="#82ca9d" fill="url(#gradient-area)" strokeWidth={2} />
                            <Bar dataKey="value" shape={<Candlestick />} barSize={8} />
                        </ComposedChart>
                    </ResponsiveContainer>
                    <div className="absolute top-1/2 -translate-y-1/2 right-4 p-2 bg-background/80 border rounded-md">
                        <span className="font-mono text-lg text-primary">{currentPrice.toFixed(5)}</span>
                    </div>
                </CardContent>
            </Card>
        </div>
        <div className="lg:col-span-1 flex flex-col gap-4">
            <Card>
                <CardHeader>
                    <CardTitle>وضع صفقة</CardTitle>
                    <CardDescription>اختر المبلغ واتجاه السعر.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                     <div className="text-sm">
                        <span className="text-muted-foreground">الرصيد المتاح: </span> 
                        {loading ? <Loader2 className="h-4 w-4 animate-spin inline-block" /> : <span className="font-mono font-bold">${(userData?.balance || 0).toFixed(2)}</span>}
                     </div>
                    <div className="space-y-2">
                        <Label htmlFor="amount">المبلغ (USD)</Label>
                        <Input id="amount" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="10" disabled={loading || !!activeTrade} />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <Button
                            className="bg-green-500 hover:bg-green-500/90 text-white h-16 text-lg"
                            onClick={() => handlePlaceBet('up')}
                            disabled={loading || !!activeTrade}
                        >
                            {loading && <Loader2 className="animate-spin" />}
                            <ArrowUp className="me-2 h-6 w-6" />
                            صعود
                        </Button>
                        <Button
                            className="bg-red-500 hover:bg-red-500/90 text-white h-16 text-lg"
                            onClick={() => handlePlaceBet('down')}
                            disabled={loading || !!activeTrade}
                        >
                            {loading && <Loader2 className="animate-spin" />}
                            <ArrowDown className="me-2 h-6 w-6" />
                            هبوط
                        </Button>
                    </div>
                    <div className="text-center text-sm text-muted-foreground pt-4">
                        <p>الربح المتوقع: <span className="text-primary font-bold">+92%</span></p>
                         <p>العائد: <span className="text-foreground font-mono">${(parseFloat(amount) * 1.92 || 0).toFixed(2)}</span></p>
                    </div>
                </CardContent>
            </Card>
             <Card className="flex-1">
                <CardHeader>
                    <CardTitle>سجل الصفقات</CardTitle>
                </CardHeader>
                <CardContent>
                     {recentTrades.length === 0 && <p className="text-muted-foreground text-sm text-center">لا يوجد صفقات سابقة.</p>}
                     <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>المبلغ</TableHead>
                                <TableHead>الاتجاه</TableHead>
                                <TableHead>الحالة</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {recentTrades.map((trade: any) => (
                                <TableRow key={trade.id}>
                                    <TableCell className="font-mono">${trade.amount.toFixed(2)}</TableCell>
                                    <TableCell>
                                        {trade.direction === 'up' ? 
                                            <ArrowUp className="h-4 w-4 text-green-500" /> : 
                                            <ArrowDown className="h-4 w-4 text-red-500" />
                                        }
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={
                                            trade.status === 'pending' ? 'secondary' : 
                                            trade.status === 'win' ? 'default' : 'destructive'
                                        } className={
                                            trade.status === 'win' ? 'bg-green-500/20 text-green-400' :
                                            trade.status === 'loss' ? 'bg-red-500/20 text-red-400' : ''
                                        }>
                                            {trade.status === 'pending' ? 'قيد المعالجة' : trade.status === 'win' ? 'ربح' : 'خسارة'}
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                     </Table>
                </CardContent>
             </Card>
        </div>
    </div>
  );
}