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
      <PageHeader title="Support" description="Need help? Send us a message and our team will get back to you." />
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <LifeBuoy className="h-4.5 w-4.5" />
            Contact support
          </CardTitle>
          <CardDescription>An AI chatbot assistant will also be available here soon.</CardDescription>
        </CardHeader>
        <form onSubmit={(event) => event.preventDefault()}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input id="subject" placeholder="What do you need help with?" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">Message</Label>
              <Textarea id="message" rows={5} placeholder="Describe your issue…" />
            </div>
          </CardContent>
          <CardFooter className="justify-end">
            <Button type="submit">Send message</Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
