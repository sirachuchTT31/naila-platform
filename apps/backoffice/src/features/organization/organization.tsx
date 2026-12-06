"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Card, Field, InlineAlert, Input, toast } from "@naila/ui";
import { organizationApi } from "@/features/auth/api";
import { ApiRequestError } from "@/features/auth/errors";

const schema = z.object({
  name: z.string().trim().min(1, "กรุณากรอกชื่อองค์กร").max(160),
});

export function OrganizationCreateForm() {
  const router = useRouter();
  const client = useQueryClient();
  const form = useForm<{ name: string }>({
    resolver: zodResolver(schema),
    defaultValues: { name: "" },
  });
  const mutation = useMutation({
    mutationFn: (value: { name: string }) =>
      organizationApi.create({ ...value, timezone: "Asia/Bangkok" }),
    onSuccess: (organization) => {
      client.invalidateQueries({ queryKey: ["organizations"] });
      toast.success("สร้างองค์กรสำเร็จ");
      router.push(`/organizations/${organization.id}`);
    },
  });
  const error =
    mutation.error instanceof ApiRequestError
      ? mutation.error.details.message
      : mutation.error
        ? "ไม่สามารถสร้างองค์กรได้ กรุณาลองใหม่"
        : undefined;
  return (
    <Card className="onboarding-card">
      <p className="eyebrow">เริ่มต้นใช้งาน</p>
      <h1>สร้างองค์กรของคุณ</h1>
      <p className="auth-copy">ตั้งค่าพื้นที่ทำงานเพื่อเริ่มจัดการข้อมูลทีม</p>
      {error ? <InlineAlert title="สร้างองค์กรไม่สำเร็จ" description={error} /> : null}
      <form onSubmit={form.handleSubmit((value) => mutation.mutate(value))} noValidate>
        <Field
          label="ชื่อองค์กร"
          htmlFor="organization-name"
          error={form.formState.errors.name?.message}
        >
          <Input
            id="organization-name"
            placeholder="เช่น บริษัท ไนลา จำกัด"
            {...form.register("name")}
          />
        </Field>
        <p className="muted form-hint">ระบบจะสร้างที่อยู่สำหรับองค์กรให้อัตโนมัติ</p>
        <p className="muted form-hint">เขตเวลาพื้นฐาน: Asia/Bangkok</p>
        <Button className="button-primary full-width" type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "กำลังสร้าง…" : "สร้างองค์กร"}
        </Button>
      </form>
    </Card>
  );
}

export function OrganizationSelection() {
  const query = useQuery({ queryKey: ["organizations"], queryFn: organizationApi.list });
  if (query.isPending) return <p role="status">กำลังโหลดองค์กร…</p>;
  if (query.isError) return <InlineAlert title="โหลดองค์กรไม่สำเร็จ" description="กรุณาลองใหม่อีกครั้ง" />;
  if (!query.data.length)
    return (
      <Card>
        <h1>ยังไม่มีองค์กร</h1>
        <p className="auth-copy">สร้างองค์กรแรกของคุณเพื่อเริ่มต้นใช้งาน</p>
        <Link className="button button-primary" href="/onboarding/organization">
          สร้างองค์กร
        </Link>
      </Card>
    );
  return (
    <section className="organization-grid">
      <div className="page-header">
        <div>
          <p className="eyebrow">พื้นที่ทำงาน</p>
          <h1>เลือกองค์กร</h1>
          <p className="muted">เลือกองค์กรที่คุณมีสิทธิ์เข้าถึง</p>
        </div>
        <Link className="button button-primary" href="/onboarding/organization">
          สร้างองค์กร
        </Link>
      </div>
      {query.data.map((organization) => (
        <Link
          className="card organization-card"
          href={`/organizations/${organization.id}`}
          key={organization.id}
        >
          <strong>{organization.name}</strong>
          <span>{organization.slug}</span>
          <small>เปิดพื้นที่ทำงาน →</small>
        </Link>
      ))}
    </section>
  );
}

export function OrganizationDashboard({ organizationId }: { organizationId: string }) {
  const query = useQuery({
    queryKey: ["organization", organizationId],
    queryFn: () => organizationApi.detail(organizationId),
  });
  if (query.isPending) return <p role="status">กำลังโหลดพื้นที่ทำงาน…</p>;
  if (query.isError)
    return (
      <InlineAlert
        title="ไม่สามารถเข้าถึงองค์กรนี้ได้"
        description="คุณอาจไม่มีสิทธิ์เข้าถึง หรือองค์กรไม่พร้อมใช้งาน"
      />
    );
  return (
    <section>
      <div className="page-header">
        <div>
          <p className="eyebrow">พื้นที่ทำงาน</p>
          <h1>{query.data.name}</h1>
          <p className="muted">จัดการข้อมูลทีมของคุณได้จากพื้นที่นี้</p>
        </div>
        <Link className="button button-secondary" href="/organizations">
          เปลี่ยนองค์กร
        </Link>
      </div>
      <Card className="empty-state">
        <h2>ยินดีต้อนรับ</h2>
        <p className="muted">หน้านี้พร้อมสำหรับฟีเจอร์การจัดการองค์กรในลำดับถัดไป</p>
      </Card>
    </section>
  );
}
