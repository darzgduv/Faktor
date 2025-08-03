"use client";

import { Button } from "@/components/ui/button";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PlusCircle } from "lucide-react";


const buyOffers = [
    { user: "Ali Ahmed", avatar: "/avatars/02.png", price: "65,100.50", available: "0.2 BTC", limit: "1,000 - 10,000 USD", payment: "تحويل بنكي" },
    { user: "Fatima Khalil", avatar: "/avatars/03.png", price: "65,150.00", available: "0.5 BTC", limit: "5,000 - 50,000 USD", payment: "محفظة خارجية" },
    { user: "Yusuf Omar", avatar: "/avatars/04.png", price: "65,200.00", available: "1.0 BTC", limit: "10,000 - 100,000 USD", payment: "تحويل بنكي" },
];

const sellOffers = [
    { user: "Hassan Raza", avatar: "/avatars/05.png", price: "64,950.00", available: "0.8 BTC", limit: "500 - 25,000 USD", payment: "تحويل بنكي" },
    { user: "Zainab Juma", avatar: "/avatars/01.png", price: "64,900.75", available: "0.3 BTC", limit: "1,000 - 5,000 USD", payment: "محفظة خارجية" },
];

const OffersTable = ({ offers, action }: { offers: any[], action: 'شراء' | 'بيع' }) => (
    <Table>
        <TableHeader>
            <TableRow>
                <TableHead>المستخدم</TableHead>
                <TableHead>السعر لكل BTC (USD)</TableHead>
                <TableHead>الحدود / المتاح</TableHead>
                <TableHead>طرق الدفع</TableHead>
                <TableHead className="text-right">الإجراء</TableHead>
            </TableRow>
        </TableHeader>
        <TableBody>
            {offers.map((offer, index) => (
                <TableRow key={index}>
                    <TableCell>
                        <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                                <AvatarImage src={`https://placehold.co/32x32.png`} data-ai-hint="user avatar" alt={offer.user} />
                                <AvatarFallback>{offer.user.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <span className="font-medium">{offer.user}</span>
                        </div>
                    </TableCell>
                    <TableCell className="font-semibold font-mono text-lg">{offer.price}</TableCell>
                    <TableCell>
                        <div>
                            <span className="text-muted-foreground">المتاح: </span>
                            <span className="font-mono">{offer.available}</span>
                        </div>
                        <div>
                            <span className="text-muted-foreground">الحدود: </span>
                            <span className="font-mono">{offer.limit}</span>
                        </div>
                    </TableCell>
                    <TableCell>
                        <Badge variant="secondary">{offer.payment}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                        <Button className={action === 'شراء' ? 'bg-primary hover:bg-primary/90' : 'bg-destructive hover:bg-destructive/90'}>
                            {action} BTC
                        </Button>
                    </TableCell>
                </TableRow>
            ))}
        </TableBody>
    </Table>
);


export default function P2PPage() {
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold font-headline">تداول P2P</h1>
        <Dialog>
            <DialogTrigger asChild>
                <Button>
                    <PlusCircle className="me-2 h-4 w-4" />
                    إنشاء عرض بيع
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>إنشاء عرض بيع جديد</DialogTitle>
                    <DialogDescription>
                        قم بملء التفاصيل أدناه لإنشاء عرض بيع جديد ليراه المستخدمون الآخرون.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="asset-sell">العملة التي تريد بيعها</Label>
                        <Select>
                            <SelectTrigger id="asset-sell"><SelectValue placeholder="اختر العملة" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="btc">Bitcoin (BTC)</SelectItem>
                                <SelectItem value="eth">Ethereum (ETH)</SelectItem>
                                <SelectItem value="usdt">Tether (USDT)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                     <div className="space-y-2">
                         <Label htmlFor="amount-sell">الكمية</Label>
                         <Input id="amount-sell" placeholder="0.00" type="number"/>
                     </div>
                     <div className="space-y-2">
                        <Label htmlFor="price-sell">السعر لكل عملة (USD)</Label>
                        <Input id="price-sell" placeholder="e.g., 65000" type="number"/>
                     </div>
                     <div className="space-y-2">
                         <Label htmlFor="payment-method">طرق الدفع المقبولة</Label>
                         <Input id="payment-method" placeholder="تحويل بنكي، زين كاش..."/>
                     </div>
                </div>
                 <DialogFooter>
                    <Button type="submit" className="w-full">إنشاء العرض</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>سوق التداول المباشر</CardTitle>
          <CardDescription>
            تداول العملات الرقمية مباشرة مع المستخدمين الآخرين بشكل آمن.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="buy" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="buy">شراء</TabsTrigger>
              <TabsTrigger value="sell">بيع</TabsTrigger>
            </TabsList>
            <TabsContent value="buy">
              <OffersTable offers={buyOffers} action="شراء" />
            </TabsContent>
            <TabsContent value="sell">
              <OffersTable offers={sellOffers} action="بيع" />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}