"use client";

import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Icons } from "@/components/icons";
import { Loader2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import Link from 'next/link';

interface CryptoAsset {
    id: string;
    rank: string;
    symbol: string;
    name: string;
    priceUsd: string;
    changePercent24Hr: string;
    marketCapUsd: string;
}

const CryptoIcon = ({ symbol }: { symbol: string }) => {
    const IconComponent = (Icons as any)[symbol.toLowerCase()];
    const imageUrl = `https://assets.coincap.io/assets/icons/${symbol.toLowerCase()}@2x.png`;

    if (IconComponent) {
        return <IconComponent className="h-6 w-6" />;
    }

    return (
        <Avatar className="h-6 w-6">
            <AvatarImage src={imageUrl} alt={symbol} />
            <AvatarFallback>{symbol.charAt(0)}</AvatarFallback>
        </Avatar>
    );
};


export default function MarketsPage() {
    const [marketData, setMarketData] = useState<CryptoAsset[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchMarketData = async () => {
            try {
                setLoading(true);
                const response = await fetch('https://api.coincap.io/v2/assets?limit=20');
                if (!response.ok) {
                    throw new Error('Failed to fetch market data');
                }
                const data = await response.json();
                setMarketData(data.data);
                setError(null);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchMarketData();
    }, []);


  return (
    <div>
        <h1 className="text-3xl font-bold font-headline mb-6">الأسواق</h1>
        <Card>
            <CardHeader>
                <CardTitle>أسعار العملات الرقمية</CardTitle>
                <CardDescription>الأسعار محدثة بشكل مباشر من الأسواق العالمية.</CardDescription>
            </CardHeader>
            <CardContent>
                {loading && (
                    <div className="flex justify-center items-center py-16">
                        <Loader2 className="h-12 w-12 animate-spin text-primary" />
                    </div>
                )}
                {error && (
                    <div className="text-center py-16 text-destructive">
                        <p>حدث خطأ أثناء جلب البيانات: {error}</p>
                    </div>
                )}
                {!loading && !error && (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>#</TableHead>
                            <TableHead>الأصل</TableHead>
                            <TableHead className="text-right">السعر (USD)</TableHead>
                            <TableHead className="text-right">تغير (24 ساعة)</TableHead>
                            <TableHead className="text-right">القيمة السوقية</TableHead>
                            <TableHead className="text-right">تداول</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {marketData.map((asset) => (
                            <TableRow key={asset.id}>
                                <TableCell>{asset.rank}</TableCell>
                                <TableCell>
                                <div className="flex items-center gap-3">
                                    <CryptoIcon symbol={asset.symbol} />
                                    <div>
                                    <div className="font-medium">{asset.name}</div>
                                    <div className="text-xs text-muted-foreground">{asset.symbol}</div>
                                    </div>
                                </div>
                                </TableCell>
                                <TableCell className="text-right font-mono">${parseFloat(asset.priceUsd).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
                                <TableCell className={`text-right font-mono ${parseFloat(asset.changePercent24Hr) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                    {parseFloat(asset.changePercent24Hr).toFixed(2)}%
                                </TableCell>
                                <TableCell className="text-right font-mono">${(parseFloat(asset.marketCapUsd) / 1_000_000_000).toFixed(2)}B</TableCell>
                                <TableCell className="text-right">
                                    <Button variant="outline" size="sm" asChild>
                                        <Link href="/trading">تداول</Link>
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
                )}
            </CardContent>
        </Card>
    </div>
  );
}