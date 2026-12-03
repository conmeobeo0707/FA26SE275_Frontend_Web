import { LifeBuoy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/common/PageHeader";

export default function Support() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Hỗ trợ" description="Bạn cần giúp đỡ? Gửi tin nhắn cho chúng tôi, đội ngũ hỗ trợ sẽ phản hồi sớm nhất." />
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <LifeBuoy className="h-4 w-4" />
            Liên hệ hỗ trợ
            <Badge variant="secondary">Sắp ra mắt</Badge>
          </CardTitle>
          <CardDescription>
            Tính năng gửi tin nhắn hỗ trợ đang được hoàn thiện. Trợ lý chatbot AI cũng sẽ sớm có mặt tại đây.
          </CardDescription>
        </CardHeader>
        {/* No support API yet: the whole form is disabled so the button never looks like it sent something. */}
        <form onSubmit={(event) => event.preventDefault()}>
          <fieldset disabled className="contents">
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
          </fieldset>
        </form>
      </Card>
    </div>
  );
}
