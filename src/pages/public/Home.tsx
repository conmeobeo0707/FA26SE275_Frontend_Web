import { Link } from "react-router-dom";
import { ChefHat, Sparkles, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/config/routes";

const highlights = [
  {
    icon: Search,
    title: "Tìm kiếm theo nguyên liệu",
    description: "Tìm ngay những công thức bạn có thể làm với nguyên liệu đang có sẵn trong gian bếp.",
  },
  {
    icon: Sparkles,
    title: "Gợi ý thông minh từ AI",
    description: "Nhận gợi ý công thức và nguyên liệu phù hợp với bạn, càng vào bếp nhiều càng chính xác.",
  },
  {
    icon: Users,
    title: "Cộng đồng yêu làm bánh",
    description: "Chia sẻ công thức của riêng bạn, nhận góp ý và theo dõi những người làm bánh khác.",
  },
];

export default function Home() {
  const { isAuthenticated } = useAuth();

  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <ChefHat className="h-8 w-8" />
        </div>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Sàn công thức & nguyên liệu làm bánh ứng dụng AI
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-balance text-muted-foreground sm:text-lg">
          Khám phá những công thức phù hợp với nguyên liệu bạn có, nhận hướng dẫn hỗ trợ bởi AI trong lúc vào bếp, và
          kết nối với các cửa hàng cung cấp đúng thứ bạn cần cho lần làm bánh tiếp theo.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" asChild>
            <Link to={isAuthenticated ? ROUTES.dashboard : ROUTES.register}>Tạo tài khoản quản lý</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link to={ROUTES.recipes}>Khám phá công thức</Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {highlights.map((item) => (
            <Card key={item.title}>
              <CardHeader>
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <item.icon className="h-5 w-5" />
                </span>
                <CardTitle className="mt-3 text-base">{item.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{item.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
