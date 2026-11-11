import { useRef, useState, type ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { PageHeader } from "@/components/common/PageHeader";
import { DatePicker } from "@/components/common/DatePicker";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/config/routes";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

const editProfileSchema = z.object({
  fullName: z.string().min(2, "Họ và tên phải có ít nhất 2 ký tự."),
  phone: z.string().optional(),
  address: z.string().optional(),
  dateOfBirth: z.string().optional(),
  gender: z.string().optional(),
});

type EditProfileValues = z.infer<typeof editProfileSchema>;

function getInitials(name: string) {
  return name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();
}

export default function EditProfile() {
  const { user, updateProfile, uploadAvatar, removeAvatar } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [isAvatarBusy, setIsAvatarBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<EditProfileValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: {
      fullName: user?.name ?? "",
      phone: user?.phone ?? "",
      address: user?.address ?? "",
      dateOfBirth: user?.dateOfBirth ?? "",
      gender: user?.gender ?? "",
    },
  });

  if (!user) return null;

  async function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError("Hình ảnh phải nhỏ hơn 2MB.");
      return;
    }
    setAvatarError(null);
    setIsAvatarBusy(true);
    try {
      await uploadAvatar(file);
    } catch {
      setAvatarError("Tải ảnh đại diện lên không thành công. Vui lòng thử lại.");
    } finally {
      setIsAvatarBusy(false);
    }
  }

  async function handleRemoveAvatar() {
    setAvatarError(null);
    setIsAvatarBusy(true);
    try {
      await removeAvatar();
    } catch {
      setAvatarError("Xóa ảnh đại diện không thành công. Vui lòng thử lại.");
    } finally {
      setIsAvatarBusy(false);
    }
  }

  async function onSubmit(values: EditProfileValues) {
    setFormError(null);
    try {
      await updateProfile(values);
      navigate(ROUTES.profile);
    } catch {
      setFormError("Lưu thay đổi không thành công. Vui lòng thử lại.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Chỉnh sửa hồ sơ" description="Cập nhật thông tin hồ sơ công khai của bạn." />
      <Card>
        <CardContent className="space-y-6 pt-6">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback className="text-lg">{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-1">
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isAvatarBusy}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {user.avatar ? "Đổi ảnh đại diện" : "Tải ảnh đại diện"}
                </Button>
                {user.avatar && (
                  <Button type="button" variant="ghost" size="sm" disabled={isAvatarBusy} onClick={handleRemoveAvatar}>
                    Xóa
                  </Button>
                )}
              </div>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
              {avatarError && <p className="text-xs text-destructive">{avatarError}</p>}
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="fullName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Họ và tên</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" defaultValue={user.email} disabled />
                </div>
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Số điện thoại</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dateOfBirth"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ngày sinh</FormLabel>
                      <FormControl>
                        <DatePicker value={field.value ?? ""} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="gender"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Giới tính</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Địa chỉ</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="bio">Giới thiệu</Label>
                  <Textarea id="bio" defaultValue={user.bio} rows={4} disabled placeholder="Chưa được hệ thống hỗ trợ." />
                </div>
              </div>

              {formError && <p className="mt-4 text-sm text-destructive">{formError}</p>}

              <CardFooter className="justify-end gap-2 px-0 pb-0 pt-6">
                <Button type="button" variant="outline" onClick={() => navigate(ROUTES.profile)}>
                  Hủy
                </Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Đang lưu…" : "Lưu thay đổi"}
                </Button>
              </CardFooter>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
