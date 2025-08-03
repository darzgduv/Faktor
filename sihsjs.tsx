import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { LifeBuoy, Mail, Send } from "lucide-react";

export default function SupportPage() {
  const supportEmail = "ssd200620062006mm@gmail.com";
  return (
    <div>
      <h1 className="text-3xl font-bold font-headline mb-6">الدعم الفني</h1>
      <div className="grid md:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle>تواصل معنا</CardTitle>
            <CardDescription>
              فريقنا جاهز لمساعدتك. املأ النموذج أدناه وسنعاود الاتصال بك.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="subject">الموضوع</Label>
              <Input id="subject" placeholder="مشكلة في السحب، استفسار..." />
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">رسالتك</Label>
              <Textarea id="message" placeholder="اشرح مشكلتك بالتفصيل..." rows={6} />
            </div>
            <Button className="w-full">
              <Send className="me-2 h-4 w-4" />
              إرسال الرسالة
            </Button>
          </CardContent>
        </Card>
        <Card className="flex flex-col">
            <CardHeader>
                <div className="flex items-center gap-3">
                    <LifeBuoy className="h-8 w-8 text-primary"/>
                    <div>
                        <CardTitle>معلومات التواصل</CardTitle>
                        <CardDescription>طرق أخرى للتواصل معنا.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-center items-center text-center space-y-4">
                <Mail className="h-12 w-12 text-muted-foreground"/>
                <h3 className="text-lg font-semibold">عبر البريد الإلكتروني</h3>
                <p className="text-muted-foreground">
                    للحصول على أسرع رد، يرجى التواصل معنا عبر البريد الإلكتروني.
                </p>
                <a href={`mailto:${supportEmail}`} className="text-lg font-mono text-primary hover:underline" dir="ltr">
                    {supportEmail}
                </a>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}