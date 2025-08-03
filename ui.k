"use client";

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
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MoreHorizontal, Ban, Trash2, DollarSign, Users, Activity, ArrowUp, ArrowDown, TrendingUp, Loader2, CheckCircle2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useCollection } from 'react-firebase-hooks/firestore';
import { collection, query, where, doc, writeBatch, runTransaction, setDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';
import { useAuthState } from "react-firebase-hooks/auth";

export default function AdminPage() {
  const { toast } = useToast();
  const [adminUser] = useAuthState(auth);
  const [usersSnapshot, usersLoading, usersError] = useCollection(query(collection(db, 'users')));
  const [depositsSnapshot, depositsLoading, depositsError] = useCollection(query(collection(db, 'deposits'), where('status', '==', 'pending')));

  const handleChartControl = async (direction: 'up' | 'down') => {
    try {
        const chartControlRef = doc(db, 'settings', 'chartControl');
        await setDoc(chartControlRef, { nextDirection: direction, timestamp: new Date() });
        toast({
          title: "تم تحديث التحكم بالرسم البياني",
          description: `تم ضبط الشمعة التالية على ${direction === 'up' ? 'صعود' : 'هبوط'}.`,
        });
    } catch (error) {
        console.error("Error setting chart control:", error);
        toast({
          title: "خطأ",
          description: "فشل تحديث التحكم بالرسم البياني.",
          variant: "destructive",
        });
    }
  };

  const usersData = usersSnapshot?.docs.map(doc => ({ id: doc.id, ...doc.data() })) || [];
  const depositsData = depositsSnapshot?.docs.map(doc => {
    const data = doc.data();
    const user = usersData.find(u => u.id === data.userId);
    return { 
      id: doc.id, 
      ...data,
      userName: user?.name || 'مستخدم غير معروف',
      userEmail: user?.email || 'N/A'
    };
  }) || [];

  const totalBalance = usersData.reduce((acc, user) => acc + (user.balance || 0), 0);

  const handleApproveDeposit = async (depositId: string, userId: string, amount: number) => {
    if (!userId || !amount) {
         toast({ title: "خطأ", description: "معلومات المستخدم أو المبلغ غير صالحة.", variant: "destructive" });
         return;
    }
    const depositRef = doc(db, 'deposits', depositId);
    const userRef = doc(db, 'users', userId);

    try {
        await runTransaction(db, async (transaction) => {
            const userDoc = await transaction.get(userRef);
            if (!userDoc.exists()) {
                throw "User document does not exist!";
            }

            // Update user balance
            const currentBalance = userDoc.data().balance || 0;
            const newBalance = currentBalance + amount;
            transaction.update(userRef, { balance: newBalance });

            // Update deposit status
            transaction.update(depositRef, { status: 'completed' });
        });
        
        toast({
            title: "تمت الموافقة بنجاح",
            description: `تمت إضافة ${amount}$ إلى رصيد المستخدم.`,
            variant: "default",
        });
    } catch (error) {
        console.error("Error approving deposit: ", error);
        toast({ title: "خطأ في الموافقة", description: "لم يتم تحديث الرصيد.", variant: "destructive" });
    }
  };
  
  const handleConfiscateBalance = async (targetUserId: string, balanceToConfiscate: number) => {
      if (!adminUser) {
          toast({ title: "خطأ", description: "لم يتم العثور على حساب المسؤول.", variant: "destructive"});
          return;
      }
      if (targetUserId === adminUser.uid) {
           toast({ title: "خطأ", description: "لا يمكنك مصادرة رصيد حسابك.", variant: "destructive"});
          return;
      }
      if (balanceToConfiscate <= 0) {
           toast({ title: "خطأ", description: "ليس لدى المستخدم رصيد لمصادرته.", variant: "destructive"});
           return;
      }

      const targetUserRef = doc(db, 'users', targetUserId);
      const adminUserRef = doc(db, 'users', adminUser.uid);
      const confiscationsRef = collection(db, 'confiscations');

      try {
        await runTransaction(db, async (transaction) => {
            const adminDoc = await transaction.get(adminUserRef);
            const targetUserDoc = await transaction.get(targetUserRef);

            if (!adminDoc.exists() || !targetUserDoc.exists()) {
                throw new Error("لم يتم العثور على حساب المستخدم أو المسؤول.");
            }

            // Confiscate user's balance
            transaction.update(targetUserRef, { balance: 0 });

            // Add balance to admin
            const adminCurrentBalance = adminDoc.data().balance || 0;
            const adminNewBalance = adminCurrentBalance + balanceToConfiscate;
            transaction.update(adminUserRef, { balance: adminNewBalance });
            
            // Create a log record for the confiscation
            transaction.set(doc(confiscationsRef), {
                adminId: adminUser.uid,
                confiscatedUserId: targetUserId,
                amount: balanceToConfiscate,
                timestamp: serverTimestamp()
            });
        });

        toast({
            title: "تمت المصادرة بنجاح",
            description: `تم تحويل ${balanceToConfiscate.toFixed(2)}$ من المستخدم إلى حسابك.`,
        });

      } catch (error: any) {
          console.error("Error confiscating balance:", error);
          toast({ title: "فشلت عملية المصادرة", description: error.message, variant: "destructive"});
      }
  }


  const loading = usersLoading || depositsLoading;
  const error = usersError || depositsError;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold font-headline">لوحة تحكم الإدارة</h1>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">إجمالي الأرصدة</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold font-headline">${totalBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                <p className="text-xs text-muted-foreground">إجمالي القيمة المودعة في المنصة</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">عدد المستخدمين</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold font-headline">{usersData.length}</div>
                <p className="text-xs text-muted-foreground">مستخدم مسجل في المنصة</p>
            </CardContent>
          </Card>
           <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">طلبات إيداع معلقة</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold font-headline">{depositsData.length}</div>
                <p className="text-xs text-muted-foreground">تنتظر موافقتك</p>
            </CardContent>
          </Card>
           <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">إجمالي أرباح التداول</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold font-headline">$12,350.00</div>
                <p className="text-xs text-muted-foreground">الأرباح من قسم التداول الجديد</p>
            </CardContent>
          </Card>
      </div>

       <Card>
        <CardHeader>
          <CardTitle>التحكم في الرسم البياني للتداول</CardTitle>
          <CardDescription>
            تحكم في اتجاه الشمعة التالية التي تظهر لجميع المستخدمين.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center gap-4">
            <p className="text-sm text-muted-foreground">
                اضبط اتجاه الشمعة التالية:
            </p>
            <Button
              variant="outline"
              className="flex-1 border-green-500 text-green-500 hover:bg-green-500/10 hover:text-green-500"
              onClick={() => handleChartControl('up')}
            >
              <ArrowUp className="me-2 h-5 w-5" />
              صعود
            </Button>
            <Button
              variant="outline"
               className="flex-1 border-red-500 text-red-500 hover:bg-red-500/10 hover:text-red-500"
              onClick={() => handleChartControl('down')}
            >
              <ArrowDown className="me-2 h-5 w-5" />
              هبوط
            </Button>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>إدارة طلبات الإيداع</CardTitle>
          <CardDescription>
            وافق على الإيداعات بعد تأكيد استلام الأموال في محفظتك الخارجية.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading && <div className="flex justify-center items-center py-8"><Loader2 className="h-8 w-8 animate-spin" /></div>}
          {error && <p className="text-destructive text-center">حدث خطأ: {error.message}</p>}
          {!loading && !error && depositsData.length === 0 && <p className="text-muted-foreground text-center py-8">لا توجد طلبات إيداع معلقة حاليًا.</p>}
          {!loading && !error && depositsData.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>المستخدم</TableHead>
                <TableHead>البريد الإلكتروني</TableHead>
                <TableHead>المبلغ (USD)</TableHead>
                <TableHead>الشبكة</TableHead>
                <TableHead>الوقت</TableHead>
                <TableHead className="text-right">الإجراء</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {depositsData.map((deposit: any) => (
                <TableRow key={deposit.id}>
                  <TableCell className="font-medium">{deposit.userName}</TableCell>
                  <TableCell dir="ltr">{deposit.userEmail}</TableCell>
                  <TableCell className="font-mono font-bold text-green-400">${deposit.amount.toFixed(2)}</TableCell>
                  <TableCell>{deposit.network}</TableCell>
                  <TableCell>
                    {deposit.timestamp ? formatDistanceToNow(deposit.timestamp.toDate(), { addSuffix: true, locale: ar }) : 'N/A'}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="border-green-500 text-green-500 hover:bg-green-500/10 hover:text-green-500"
                      onClick={() => handleApproveDeposit(deposit.id, deposit.userId, parseFloat(deposit.amount))}
                    >
                      <CheckCircle2 className="me-2 h-4 w-4" />
                      موافقة
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          )}
        </CardContent>
      </Card>


      <Card>
        <CardHeader>
          <CardTitle>إدارة المستخدمين</CardTitle>
          <CardDescription>
            عرض والتحكم في حسابات المستخدمين وأرصدتهم.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading && <div className="flex justify-center items-center py-8"><Loader2 className="h-8 w-8 animate-spin" /></div>}
          {error && <p className="text-destructive text-center">حدث خطأ: {error.message}</p>}
          {!loading && !error && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>المستخدم</TableHead>
                <TableHead>البريد الإلكتروني</TableHead>
                <TableHead>الرصيد (USD)</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead className="text-right">إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usersData.map((user: any) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={user.avatar} alt={user.name} data-ai-hint="user avatar" />
                        <AvatarFallback>{user.name?.charAt(0) || 'U'}</AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{user.name}</span>
                    </div>
                  </TableCell>
                  <TableCell dir="ltr">{user.email}</TableCell>
                  <TableCell className="font-mono">${(user.balance || 0).toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge variant={user.status === "Active" ? "default" : "destructive"} className={user.status === 'Active' ? 'bg-green-500/20 text-green-400' : ''}>
                      {user.status === "Active" ? "نشط" : "مجمد"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <AlertDialog>
                       <DropdownMenu>
                         <DropdownMenuTrigger asChild>
                           <Button variant="ghost" className="h-8 w-8 p-0">
                             <span className="sr-only">فتح القائمة</span>
                             <MoreHorizontal className="h-4 w-4" />
                           </Button>
                         </DropdownMenuTrigger>
                         <DropdownMenuContent align="end">
                           <DropdownMenuItem>عرض التفاصيل</DropdownMenuItem>
                           <DropdownMenuItem className="text-yellow-400 focus:text-yellow-400 focus:bg-yellow-400/10">
                             <Ban className="me-2 h-4 w-4"/>
                             تجميد الرصيد
                           </DropdownMenuItem>
                           <AlertDialogTrigger asChild>
                            <DropdownMenuItem className="text-red-500 focus:text-red-500 focus:bg-red-500/10">
                               <Trash2 className="me-2 h-4 w-4" />
                               مصادرة الرصيد
                             </DropdownMenuItem>
                           </AlertDialogTrigger>
                         </DropdownMenuContent>
                       </DropdownMenu>
                       <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>هل أنت متأكد تماماً؟</AlertDialogTitle>
                            <AlertDialogDescription>
                                هذا الإجراء لا يمكن التراجع عنه. سيؤدي هذا إلى مصادرة رصيد المستخدم ({user.name}) بشكل دائم وتحويله إلى محفظة الإدارة.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>إلغاء</AlertDialogCancel>
                            <AlertDialogAction 
                                className="bg-destructive hover:bg-destructive/90"
                                onClick={() => handleConfiscateBalance(user.id, user.balance || 0)}
                            >
                                نعم، قم بالمصادرة
                            </AlertDialogAction>
                          </AlertDialogFooter>
                       </AlertDialogContent>
                    </AlertDialog>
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