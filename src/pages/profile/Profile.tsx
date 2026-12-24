import { Link } from "react-router-dom";
import { Pencil } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/config/routes";
import { USER_ROLE_LABEL } from "@/types/user";

function getInitials(name: string) {
  return name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();
}

export default function Profile() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Hồ sơ của tôi"
        actions={
          <Button asChild variant="outline">
            <Link to={ROUTES.editProfile}>
              <Pencil className="h-4 w-4" />
              Chỉnh sửa hồ sơ
            </Link>
          </Button>
        }
      />
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-8 text-center sm:flex-row sm:text-left">
          <Avatar className="h-20 w-20">
            <AvatarImage src={user.avatar} alt={user.name} />
            <AvatarFallback className="text-lg">{getInitials(user.name)}</AvatarFallback>
          </Avatar>
          <div>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h2 className="text-xl font-semibold">{user.name}</h2>
              <Badge variant="outline">
                {USER_ROLE_LABEL[user.role]}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">{user.email}</p>
            {user.phone && <p className="text-sm text-muted-foreground">{user.phone}</p>}
            {user.address && <p className="text-sm text-muted-foreground">{user.address}</p>}
            {user.bio && <p className="mt-2 max-w-md text-sm">{user.bio}</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
