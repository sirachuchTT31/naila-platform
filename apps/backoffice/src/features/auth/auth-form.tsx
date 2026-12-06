"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { authApi, organizationApi } from "./api";
import {
  AuthLayout,
  Button,
  Card,
  Field,
  InlineAlert,
  Input,
  PasswordInput,
  toast,
} from "@naila/ui";
import { ApiRequestError } from "./errors";

const credentials = z.object({
  email: z.string().email("กรุณากรอกอีเมลที่ถูกต้อง"),
  password: z.string().min(10, "รหัสผ่านต้องมีความยาวอย่างน้อย 10 ตัวอักษร").max(128),
});
type Credentials = z.infer<typeof credentials>;

export function LoginForm() {
  const router = useRouter();
  const form = useForm<Credentials>({ resolver: zodResolver(credentials) });
  const mutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: async () => {
      toast.success("เข้าสู่ระบบสำเร็จ");
      let continuation;
      try {
        continuation = await authApi.invitationContinuation();
      } catch {
        router.replace("/invitations/accept");
        return;
      }
      if (continuation.active) {
        router.replace("/invitations/accept");
        return;
      }
      try {
        const organizations = await organizationApi.list();
        if (organizations.length === 0) router.replace("/onboarding/organization");
        else if (organizations.length === 1)
          router.replace(`/organizations/${organizations[0].id}`);
        else router.replace("/organizations");
      } catch {
        router.replace("/organizations");
      }
    },
  });
  return (
    <AuthForm
      title="เข้าสู่ระบบ"
      description="เข้าสู่ระบบ NaiLa Backoffice ด้วยอีเมลและรหัสผ่าน"
      form={form}
      mutation={mutation}
      submit="เข้าสู่ระบบ"
    >
      <div className="links">
        <Link href="/forgot-password">ลืมรหัสผ่าน?</Link>
        <Link href="/register">สร้างบัญชี</Link>
      </div>
    </AuthForm>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const form = useForm<Credentials>({ resolver: zodResolver(credentials) });
  const mutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: () => {
      toast.info("ตรวจสอบอีเมลของคุณ", {
        description: "หากบัญชียังไม่ยืนยันและส่งรหัสได้ คุณจะได้รับรหัสทางอีเมล",
      });
      router.push(`/verify-email?email=${encodeURIComponent(form.getValues("email"))}`);
    },
  });
  return (
    <AuthForm
      title="สร้างบัญชี"
      description="เริ่มต้นใช้งาน NaiLa ด้วยอีเมลของคุณ"
      form={form}
      mutation={mutation}
      submit="สร้างบัญชี"
    >
      <div className="links">
        <Link href="/login">กลับไปเข้าสู่ระบบ</Link>
        <Link href="/forgot-password">ลืมรหัสผ่าน?</Link>
      </div>
    </AuthForm>
  );
}

function AuthForm({
  title,
  description,
  form,
  mutation,
  submit,
  children,
}: {
  title: string;
  description: string;
  form: ReturnType<typeof useForm<Credentials>>;
  mutation: { mutate: (value: Credentials) => void; isPending: boolean; error: Error | null };
  submit: string;
  children: React.ReactNode;
}) {
  return (
    <AuthLayout>
      <Card>
        <h1 className="auth-title" id="auth-title">
          {title}
        </h1>
        <p className="auth-copy">{description}</p>
        {mutation.error ? (
          <InlineAlert
            title={(mutation.error as ApiRequestError).message ?? "ไม่สามารถดำเนินการได้"}
          />
        ) : null}
        <form onSubmit={form.handleSubmit((value) => mutation.mutate(value))} noValidate>
          <Field htmlFor="email" label="อีเมล" error={form.formState.errors.email?.message}>
            <Input
              id="email"
              type="email"
              placeholder="อีเมลของคุณ"
              autoComplete="email"
              {...form.register("email")}
              aria-invalid={Boolean(form.formState.errors.email)}
            />
          </Field>
          <Field htmlFor="password" label="รหัสผ่าน" error={form.formState.errors.password?.message}>
            <PasswordInput
              id="password"
              type="password"
              placeholder={title === "เข้าสู่ระบบ" ? "รหัสผ่านของคุณ" : "อย่างน้อย 10 ตัวอักษร"}
              autoComplete={title === "เข้าสู่ระบบ" ? "current-password" : "new-password"}
              {...form.register("password")}
              aria-invalid={Boolean(form.formState.errors.password)}
            />
          </Field>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "กำลังดำเนินการ…" : submit}
          </Button>
        </form>
        {children}
      </Card>
    </AuthLayout>
  );
}
