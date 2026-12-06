"use client";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { authApi } from "./api";
import { AuthLayout, Button, Card, Field, InlineAlert, Input, toast } from "@naila/ui";

const emailSchema = z.object({ email: z.string().email("กรุณากรอกอีเมลที่ถูกต้อง") });
export function ForgotPasswordForm() {
  const form = useForm<{ email: string }>({ resolver: zodResolver(emailSchema) });
  const mutation = useMutation({
    mutationFn: (value: { email: string }) => authApi.forgot(value.email),
    onSuccess: () => toast.success("ส่งคำขอแล้ว", { description: "หากมีบัญชีนี้อยู่ เราจะส่งอีเมลให้คุณ" }),
  });
  return (
    <AuthLayout>
      <Card>
        <h1 className="auth-title">ลืมรหัสผ่าน</h1>
        <p className="auth-copy">กรอกอีเมลเพื่อรับคำแนะนำในการตั้งรหัสผ่านใหม่</p>
        {mutation.isSuccess ? (
          <p role="status">หากมีบัญชีนี้อยู่ เราจะส่งอีเมลให้คุณ</p>
        ) : (
          <>
            {mutation.error ? (
              <InlineAlert title="ไม่สามารถส่งคำขอได้" description="กรุณาตรวจสอบข้อมูลแล้วลองใหม่" />
            ) : null}
            <form onSubmit={form.handleSubmit((value) => mutation.mutate(value))} noValidate>
              <Field htmlFor="email" label="อีเมล">
                <Input
                  id="email"
                  type="email"
                  placeholder="อีเมลของคุณ"
                  {...form.register("email")}
                />
              </Field>
              <Button type="submit" disabled={mutation.isPending}>
                ส่งคำขอ
              </Button>
            </form>
          </>
        )}
        <div className="links">
          <Link href="/login">กลับไปเข้าสู่ระบบ</Link>
        </div>
      </Card>
    </AuthLayout>
  );
}
