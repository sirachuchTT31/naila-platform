"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Card, Field, InlineAlert, Input, toast } from "@naila/ui";
import { departmentApi } from "@/features/auth/api";

type Department = {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  description: string | null;
  status: "active" | "inactive";
};
type DepartmentPage = {
  items: Department[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};
const schema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "กรุณากรอกรหัสแผนก")
    .max(64)
    .regex(/^[A-Za-z0-9_-]+$/, "ใช้ A-Z, 0-9, ขีดกลาง หรือขีดล่างเท่านั้น"),
  name: z.string().trim().min(1, "กรุณากรอกชื่อแผนก").max(160),
  description: z.string().max(500).optional(),
});
type FormValues = z.infer<typeof schema>;

export function DepartmentPage({ organizationId }: { organizationId: string }) {
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "inactive" | "">("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Department | null>(null);
  const [open, setOpen] = useState(false);
  const query = useQuery({
    queryKey: ["departments", organizationId, { search, status, page }],
    queryFn: () =>
      departmentApi.list(organizationId, {
        search: search || undefined,
        status: status || undefined,
        page,
        pageSize: 20,
      }) as Promise<DepartmentPage>,
  });
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { code: "", name: "", description: "" },
  });
  useEffect(() => {
    if (!open) {
      setEditing(null);
      form.reset({ code: "", name: "", description: "" });
    }
  }, [open, form]);
  const mutation = useMutation({
    mutationFn: (value: FormValues) =>
      editing
        ? departmentApi.update(organizationId, editing.id, { ...value, status: editing.status })
        : departmentApi.create(organizationId, value),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["departments", organizationId] });
      setOpen(false);
      setEditing(null);
      form.reset();
      toast.success(editing ? "แก้ไขแผนกสำเร็จ" : "สร้างแผนกสำเร็จ");
    },
  });
  const toggle = useMutation({
    mutationFn: (department: Department) =>
      departmentApi.update(organizationId, department.id, {
        status: department.status === "active" ? "inactive" : "active",
      }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["departments", organizationId] });
      toast.success("อัปเดตสถานะแผนกสำเร็จ");
    },
  });
  const startEdit = (department: Department) => {
    setEditing(department);
    form.reset({
      code: department.code,
      name: department.name,
      description: department.description ?? "",
    });
    setOpen(true);
  };
  return (
    <section>
      <div className="page-header">
        <div>
          <p className="eyebrow">การจัดการองค์กร</p>
          <h1>แผนก</h1>
          <p className="muted">จัดการแผนกภายในองค์กรของคุณ</p>
        </div>
        <Button
          className="button-primary"
          onClick={() => {
            setEditing(null);
            form.reset();
            setOpen(true);
          }}
        >
          สร้างแผนก
        </Button>
      </div>
      <Card className="department-toolbar">
        <Input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="ค้นหาด้วยรหัสหรือชื่อแผนก"
          aria-label="ค้นหาแผนก"
        />
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as typeof status);
            setPage(1);
          }}
          aria-label="กรองสถานะแผนก"
        >
          <option value="">ทุกสถานะ</option>
          <option value="active">ใช้งาน</option>
          <option value="inactive">ปิดใช้งาน</option>
        </select>
      </Card>
      {query.isPending ? (
        <p role="status">กำลังโหลดแผนก…</p>
      ) : query.isError ? (
        <InlineAlert title="โหลดแผนกไม่สำเร็จ" description="กรุณาลองใหม่อีกครั้ง" />
      ) : !query.data.items.length ? (
        <Card className="empty-state">
          <h2>ยังไม่มีแผนก</h2>
          <p className="muted">สร้างแผนกแรกขององค์กรเพื่อเริ่มต้นใช้งาน</p>
        </Card>
      ) : (
        <Card className="department-table-card">
          <div className="department-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>รหัส</th>
                  <th>ชื่อแผนก</th>
                  <th>คำอธิบาย</th>
                  <th>สถานะ</th>
                  <th>
                    <span className="sr-only">การดำเนินการ</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {query.data.items.map((department) => (
                  <tr key={department.id}>
                    <td>{department.code}</td>
                    <td>{department.name}</td>
                    <td>{department.description || "—"}</td>
                    <td>
                      <span
                        className={`badge ${department.status === "active" ? "badge-approved" : "badge-rejected"}`}
                      >
                        {department.status === "active" ? "ใช้งาน" : "ปิดใช้งาน"}
                      </span>
                    </td>
                    <td>
                      <div className="department-actions">
                        <Button className="button-secondary" onClick={() => startEdit(department)}>
                          แก้ไข
                        </Button>
                        <Button
                          className="button-secondary"
                          onClick={() => toggle.mutate(department)}
                          disabled={toggle.isPending}
                        >
                          {department.status === "active" ? "ปิดใช้งาน" : "เปิดใช้งาน"}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="department-pagination">
            <span>ทั้งหมด {query.data.total} แผนก</span>
            <div>
              <Button
                className="button-secondary"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                ก่อนหน้า
              </Button>
              <span>
                หน้า {page} / {Math.max(1, query.data.totalPages)}
              </span>
              <Button
                className="button-secondary"
                disabled={page >= query.data.totalPages}
                onClick={() => setPage(page + 1)}
              >
                ถัดไป
              </Button>
            </div>
          </div>
        </Card>
      )}
      {open ? (
        <div className="ui-dialog-backdrop" role="presentation">
          <div
            className="ui-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="department-dialog-title"
          >
            <h2 id="department-dialog-title">{editing ? "แก้ไขแผนก" : "สร้างแผนก"}</h2>
            <form onSubmit={form.handleSubmit((value) => mutation.mutate(value))} noValidate>
              <Field
                label="รหัสแผนก"
                htmlFor="department-code"
                error={form.formState.errors.code?.message}
              >
                <Input id="department-code" placeholder="เช่น HR" {...form.register("code")} />
              </Field>
              <Field
                label="ชื่อแผนก"
                htmlFor="department-name"
                error={form.formState.errors.name?.message}
              >
                <Input
                  id="department-name"
                  placeholder="เช่น ฝ่ายทรัพยากรบุคคล"
                  {...form.register("name")}
                />
              </Field>
              <Field
                label="คำอธิบาย"
                htmlFor="department-description"
                error={form.formState.errors.description?.message}
              >
                <Input
                  id="department-description"
                  placeholder="คำอธิบายเพิ่มเติม (ถ้ามี)"
                  {...form.register("description")}
                />
              </Field>
              {mutation.isError ? (
                <InlineAlert title="บันทึกไม่สำเร็จ" description="รหัสหรือชื่อแผนกอาจซ้ำ กรุณาตรวจสอบอีกครั้ง" />
              ) : null}
              <div className="ui-dialog-actions">
                <Button type="button" className="button-secondary" onClick={() => setOpen(false)}>
                  ยกเลิก
                </Button>
                <Button type="submit" className="button-primary" disabled={mutation.isPending}>
                  {mutation.isPending ? "กำลังบันทึก…" : "บันทึก"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
}
