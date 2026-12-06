"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { authApi } from "./api";
import { AuthLayout, Button, Card, Field, InlineAlert, PasswordInput, toast } from "@naila/ui";

export function ResetPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const form = useForm<{ password: string }>({});
  const mutation = useMutation({
    mutationFn: (value: { password: string }) => authApi.reset({ token, password: value.password }),
    onSuccess: () => toast.success("ตั้งรหัสผ่านสำเร็จ"),
  });
  return (
    <AuthLayout>
      <Card>
        <h1 className="auth-title">ตั้งรหัสผ่านใหม่</h1>
        <p className="auth-copy">รหัสผ่านใหม่ต้องมีความยาว 10–128 ตัวอักษร</p>
        {mutation.isSuccess ? (
          <>
            <p role="status">ตั้งรหัสผ่านสำเร็จ</p>
            <div className="links">
              <Link href="/login">เข้าสู่ระบบ</Link>
            </div>
          </>
        ) : (
          <>
            {mutation.error ? (
              <InlineAlert title="ไม่สามารถตั้งรหัสผ่านได้" description="ลิงก์อาจหมดอายุหรือข้อมูลไม่ถูกต้อง" />
            ) : null}
            <form onSubmit={form.handleSubmit((value) => mutation.mutate(value))}>
              <Field htmlFor="password" label="รหัสผ่านใหม่">
                <PasswordInput
                  id="password"
                  placeholder="อย่างน้อย 10 ตัวอักษร"
                  minLength={10}
                  maxLength={128}
                  {...form.register("password", { required: true, minLength: 10 })}
                />
              </Field>
              <Button type="submit">บันทึกรหัสผ่าน</Button>
            </form>
          </>
        )}
      </Card>
    </AuthLayout>
  );
}
