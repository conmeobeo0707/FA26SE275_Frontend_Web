import { LifeBuoy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";

export default function Support() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Hỗ trợ" description="Bạn cần giúp đỡ? Gửi tin nhắn cho chúng tôi, đội ngũ hỗ trợ sẽ phản hồi sớm nhất." />
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <LifeBuoy className="h-4.5 w-4.5" />
            Liên hệ hỗ trợ
          </CardTitle>
          <CardDescription>Trợ lý chatbot AI cũng sẽ sớm có mặt tại đây.</CardDescription>
        </CardHeader>
        <form onSubmit={(event) => event.preventDefault()}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="subject">Chủ đề</Label>
              <Input id="subject" placeholder="Bạn cần hỗ trợ về vấn đề gì?" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">Nội dung</Label>
              <Textarea id="message" rows={5} placeholder="Mô tả vấn đề bạn gặp phải…" />
            </div>
          </CardContent>
          <CardFooter className="justify-end">
            <Button type="submit">Gửi tin nhắn</Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
