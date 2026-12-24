import { Link } from "react-router-dom";
import {
  ChefHat,
  Sparkles,
  Search,
  Users,
  Store,
  ClipboardList,
  LineChart,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { FeaturedRecipes } from "@/components/recipes/FeaturedRecipes";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES, dashboardPathForRole } from "@/config/routes";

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
  {
    icon: Store,
    title: "Kết nối nhà cung cấp",
    description: "Đặt đúng nguyên liệu cần thiết từ các nhà cung cấp đã được xác minh, không cần tìm kiếm thủ công.",
  },
  {
    icon: ClipboardList,
    title: "Quản lý vận hành tại chỗ",
    description: "Theo dõi tồn kho, lô hàng và đơn đặt nguyên liệu trong một hệ thống duy nhất cho toàn team.",
  },
  {
    icon: LineChart,
    title: "Báo cáo doanh thu rõ ràng",
    description: "Nắm được dòng tiền, chi phí và hiệu quả vận hành theo thời gian thực, không cần sổ sách rời rạc.",
  },
];

const steps = [
  {
    step: "01",
    title: "Nhận tài khoản nhân viên",
    description: "Quản trị viên tạo tài khoản và phân quyền theo vai trò quản lý / nhân viên / nhân viên làm bánh.",
  },
  {
    step: "02",
    title: "Nhập công thức & nguyên liệu",
    description: "Số hoá công thức sẵn có, gắn nguyên liệu và để AI gợi ý nguồn cung ứng phù hợp.",
  },
  {
    step: "03",
    title: "Vận hành & theo dõi",
    description: "Quản lý tồn kho, đơn hàng và dòng tiền mỗi ngày từ một bảng điều khiển duy nhất.",
  },
];

export default function Home() {
  const { isAuthenticated, user } = useAuth();
  const dashboardPath = user ? dashboardPathForRole(user.role) : ROUTES.dashboard;

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background"
        />
        <div className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6 sm:py-28">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ChefHat className="h-8 w-8" />
          </div>
          <h1 className="font-display mx-auto max-w-3xl text-4xl leading-tight tracking-tight sm:text-5xl md:text-6xl">
            Sàn công thức &amp; nguyên liệu làm bánh ứng dụng AI
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-balance text-base text-muted-foreground sm:text-lg">
            Khám phá những công thức phù hợp với nguyên liệu bạn có, nhận hướng dẫn hỗ trợ bởi AI trong lúc vào bếp, và
            đặt mua đúng nguyên liệu bạn cần cho lần làm bánh tiếp theo ngay trên ứng dụng.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" asChild>
              <Link to={isAuthenticated ? dashboardPath : ROUTES.register}>
                {isAuthenticated ? "Vào bảng điều khiển" : "Tạo tài khoản"}
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to={ROUTES.recipes}>Khám phá công thức</Link>
            </Button>
          </div>
        </div>
      </section>

      <FeaturedRecipes />

      {/* Feature grid */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-2xl tracking-tight sm:text-3xl">
            Mọi thứ cho một tiệm bánh vận hành trơn tru
          </h2>
          <p className="mt-3 text-muted-foreground">
            Từ công thức, nguyên liệu đến tồn kho và dòng tiền — tất cả nằm trong một nền tảng.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {highlights.map((item) => (
            <Card key={item.title} className="transition-colors hover:border-primary/40">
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

      {/* How it works */}
      <section className="bg-muted/50 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-2xl tracking-tight sm:text-3xl">Bắt đầu trong ba bước</h2>
            <p className="mt-3 text-muted-foreground">Không cần kỹ thuật, không cần đào tạo dài — sẵn sàng vận hành trong một buổi.</p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {steps.map((item) => (
              <div key={item.step} className="rounded-xl border bg-card p-6">
                <span className="font-display text-3xl text-primary/40">{item.step}</span>
                <h3 className="mt-3 text-base font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="flex flex-col items-center gap-3 rounded-xl border bg-card p-6 text-center sm:flex-row sm:justify-center sm:gap-4 sm:text-left">
          <ShieldCheck className="size-6 shrink-0 text-accent" />
          <p className="text-sm text-muted-foreground sm:text-base">
            Nguyên liệu bán trên nền tảng được nhập từ nhà cung cấp rõ nguồn gốc và quản lý theo từng lô, hạn dùng, giúp
            khách hàng yên tâm khi đặt hàng.
          </p>
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="rounded-2xl bg-primary px-6 py-12 text-center text-primary-foreground sm:px-12">
          <h2 className="font-display text-2xl tracking-tight sm:text-3xl">Sẵn sàng cùng BakeAI vào bếp?</h2>
          <p className="mx-auto mt-3 max-w-xl text-primary-foreground/80">
            Tạo tài khoản miễn phí để lưu công thức, đặt bánh và nguyên liệu trên ứng dụng di động. Nhân viên cửa hàng
            đăng nhập bằng tài khoản quản trị viên cấp.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" variant="secondary" asChild>
              <Link to={isAuthenticated ? dashboardPath : ROUTES.register}>Bắt đầu ngay</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
