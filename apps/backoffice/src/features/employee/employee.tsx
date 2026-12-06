"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Card,
  ConfirmationDialog,
  Field,
  InlineAlert,
  Input,
  SearchableCombobox,
  toast,
} from "@naila/ui";
import { departmentApi, employeeApi } from "@/features/auth/api";
import { ApiRequestError } from "@/features/auth/errors";
import { InvitationActions } from "./invitation-actions";
type Employee = {
  id: string;
  employeeCode: string;
  firstName: string | null;
  lastName: string | null;
  displayName: string | null;
  email: string | null;
  jobTitle: string | null;
  departmentId: string | null;
  membershipId?: string | null;
  invitationStatus?: string | null;
  invitationId?: string | null;
  invitationExpiresAt?: string | null;
  status: "active" | "inactive" | "terminated";
};
type EmployeePage = {
  items: Employee[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};
type Department = { id: string; code: string; name: string; status: "active" | "inactive" };
const defaults = {
  employeeCode: "",
  firstName: "",
  lastName: "",
  displayName: "",
  email: "",
  jobTitle: "",
  departmentId: "",
};
const schema = z.object({
  employeeCode: z
    .string()
    .trim()
    .min(1, "กรุณากรอกรหัสพนักงาน")
    .max(64)
    .regex(/^[A-Za-z0-9_-]+$/, "ใช้ A-Z, 0-9, ขีดกลาง หรือขีดล่างเท่านั้น"),
  firstName: z.string().trim().min(1, "กรุณากรอกชื่อ").max(100),
  lastName: z.string().trim().min(1, "กรุณากรอกนามสกุล").max(100),
  displayName: z.string().max(160).optional(),
  email: z.string().email("รูปแบบอีเมลไม่ถูกต้อง").optional().or(z.literal("")),
  jobTitle: z.string().max(160).optional(),
  departmentId: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;
export function EmployeePage({ organizationId }: { organizationId: string }) {
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"active" | "inactive" | "terminated" | "">("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [deleting, setDeleting] = useState<Employee | null>(null);
  const [departmentInput, setDepartmentInput] = useState("");
  const query = useQuery({
    queryKey: ["employees", organizationId, { search, status, page }],
    queryFn: () =>
      employeeApi.list(organizationId, {
        search: search || undefined,
        status: status || undefined,
        page,
        pageSize: 20,
      }) as Promise<EmployeePage>,
  });
  const departments = useQuery({
    queryKey: ["departments", organizationId, "combobox"],
    queryFn: () =>
      departmentApi.list(organizationId, { pageSize: 100 }) as Promise<{ items: Department[] }>,
    enabled: open,
  });
  const existingDepartment = editing?.departmentId
    ? (departments.data?.items.find((d) => d.id === editing.departmentId) ?? null)
    : null;
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: defaults });
  const openCreate = () => {
    setEditing(null);
    form.reset(defaults);
    setDepartmentInput("");
    setOpen(true);
  };
  const openEdit = (employee: Employee) => {
    setEditing(employee);
    form.reset({
      employeeCode: employee.employeeCode,
      firstName: employee.firstName ?? "",
      lastName: employee.lastName ?? "",
      displayName: employee.displayName ?? "",
      email: employee.email ?? "",
      jobTitle: employee.jobTitle ?? "",
      departmentId: employee.departmentId ?? "",
    });
    setDepartmentInput("");
    setOpen(true);
  };
  const closeDialog = () => {
    setOpen(false);
    setEditing(null);
    form.reset(defaults);
    setDepartmentInput("");
  };
  const mutation = useMutation({
    mutationFn: (value: FormValues) => {
      const editable: Partial<FormValues> = { ...value };
      delete editable.employeeCode;
      return editing
        ? employeeApi.update(organizationId, editing.id, editable)
        : employeeApi.create(organizationId, value);
    },
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["employees", organizationId] });
      closeDialog();
      toast.success(editing ? "แก้ไขพนักงานสำเร็จ" : "เพิ่มพนักงานสำเร็จ");
    },
  });
  const toggle = useMutation({
    mutationFn: (employee: Employee) =>
      employeeApi.update(organizationId, employee.id, {
        status: employee.status === "active" ? "inactive" : "active",
      }),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["employees", organizationId] });
      toast.success("อัปเดตสถานะพนักงานสำเร็จ");
    },
  });
  const removal = useMutation({
    mutationFn: (employee: Employee) => employeeApi.remove(organizationId, employee.id),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["employees", organizationId] });
      client.invalidateQueries({ queryKey: ["organizations"] });
      setDeleting(null);
      toast.success("ลบพนักงานสำเร็จ");
    },
    onError: (error) =>
      toast.error(error instanceof ApiRequestError ? error.message : "ลบพนักงานไม่สำเร็จ กรุณาลองใหม่"),
  });
  return (
    <section className="management-page">
      <div className="page-header">
        <div>
          <p className="eyebrow">การจัดการองค์กร</p>
          <h1>พนักงาน</h1>
          <p className="muted">จัดการข้อมูลพนักงานภายในองค์กรของคุณ</p>
        </div>
        <Button className="button-primary" onClick={openCreate}>
          เพิ่มพนักงาน
        </Button>
      </div>
      <Card className="management-toolbar">
        <Input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="ค้นหารหัส ชื่อ หรืออีเมล"
          aria-label="ค้นหาพนักงาน"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as typeof status);
            setPage(1);
          }}
          aria-label="กรองสถานะ"
        >
          <option value="">ทุกสถานะ</option>
          <option value="active">ใช้งาน</option>
          <option value="inactive">ปิดใช้งาน</option>
          <option value="terminated">สิ้นสุดการจ้าง</option>
        </select>
      </Card>
      {query.isPending ? (
        <Card className="management-loading" role="status">
          กำลังโหลดพนักงาน…
        </Card>
      ) : query.isError ? (
        <InlineAlert title="โหลดพนักงานไม่สำเร็จ" description="กรุณาลองใหม่อีกครั้ง" />
      ) : !query.data.items.length ? (
        <Card className="management-empty">
          <div>
            <h2>{search || status ? "ไม่พบพนักงานที่ตรงกัน" : "ยังไม่มีพนักงาน"}</h2>
            <p className="muted">
              {search || status ? "ลองเปลี่ยนคำค้นหาหรือตัวกรอง" : "เพิ่มพนักงานคนแรกขององค์กรเพื่อเริ่มต้นใช้งาน"}
            </p>
          </div>
        </Card>
      ) : (
        <Card className="management-table-card">
          <div className="management-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>รหัส</th>
                  <th>ชื่อ</th>
                  <th>ตำแหน่ง</th>
                  <th>แผนก</th>
                  <th>สถานะ</th>
                  <th>บัญชี</th>
                  <th>
                    <span className="sr-only">การดำเนินการ</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {query.data.items.map((employee) => (
                  <tr key={employee.id}>
                    <td>{employee.employeeCode}</td>
                    <td>
                      {employee.displayName ||
                        [employee.firstName, employee.lastName].filter(Boolean).join(" ") ||
                        employee.employeeCode}
                    </td>
                    <td>{employee.jobTitle || "—"}</td>
                    <td>{employee.departmentId || "—"}</td>
                    <td>
                      <span
                        className={`badge ${employee.status === "active" ? "badge-approved" : "badge-rejected"}`}
                      >
                        {employee.status === "active"
                          ? "ใช้งาน"
                          : employee.status === "inactive"
                            ? "ปิดใช้งาน"
                            : "สิ้นสุดการจ้าง"}
                      </span>
                    </td>
                    <td>
                      <InvitationActions organizationId={organizationId} employee={employee} />
                    </td>
                    <td>
                      <div className="department-actions">
                        <Button className="button-secondary" onClick={() => openEdit(employee)}>
                          แก้ไข
                        </Button>
                        {employee.status !== "terminated" ? (
                          <Button
                            className="button-secondary"
                            onClick={() => toggle.mutate(employee)}
                            disabled={toggle.isPending}
                          >
                            {employee.status === "active" ? "ปิดใช้งาน" : "เปิดใช้งาน"}
                          </Button>
                        ) : null}
                        <Button
                          className="ui-button-destructive-outline"
                          onClick={() => setDeleting(employee)}
                          disabled={removal.isPending}
                        >
                          ลบพนักงาน
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="management-pagination">
            <span>ทั้งหมด {query.data.total} คน</span>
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
      <ConfirmationDialog
        open={Boolean(deleting)}
        title="ยืนยันการลบพนักงาน"
        description={
          deleting
            ? `${deleting.displayName || [deleting.firstName, deleting.lastName].filter(Boolean).join(" ") || deleting.employeeCode} (${deleting.employeeCode}) จะถูกนำออกจากองค์กรนี้ บัญชีผู้ใช้และประวัติจะยังอยู่`
            : undefined
        }
        confirmLabel="ลบพนักงาน"
        destructive
        pending={removal.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting && !removal.isPending) removal.mutate(deleting);
        }}
      />
      {open ? (
        <div className="ui-dialog-backdrop" role="presentation">
          <div
            className="ui-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="employee-dialog-title"
          >
            <h2 id="employee-dialog-title">{editing ? "แก้ไขพนักงาน" : "เพิ่มพนักงาน"}</h2>
            <form onSubmit={form.handleSubmit((value) => mutation.mutate(value))} noValidate>
              <Field
                label="รหัสพนักงาน"
                htmlFor="employee-code"
                error={form.formState.errors.employeeCode?.message}
              >
                <Input
                  id="employee-code"
                  placeholder="เช่น EMP-0001"
                  disabled={Boolean(editing)}
                  {...form.register("employeeCode")}
                />
              </Field>
              {editing ? <p className="form-hint">รหัสพนักงานไม่สามารถแก้ไขได้หลังสร้างพนักงาน</p> : null}
              <Field
                label="ชื่อ"
                htmlFor="employee-first-name"
                error={form.formState.errors.firstName?.message}
              >
                <Input id="employee-first-name" placeholder="ชื่อ" {...form.register("firstName")} />
              </Field>
              <Field
                label="นามสกุล"
                htmlFor="employee-last-name"
                error={form.formState.errors.lastName?.message}
              >
                <Input
                  id="employee-last-name"
                  placeholder="นามสกุล"
                  {...form.register("lastName")}
                />
              </Field>
              <Field
                label="ชื่อที่แสดง (ถ้ามี)"
                htmlFor="employee-display-name"
                error={form.formState.errors.displayName?.message}
              >
                <Input
                  id="employee-display-name"
                  placeholder="ชื่อที่แสดง"
                  {...form.register("displayName")}
                />
              </Field>
              <Field
                label="อีเมล (ถ้ามี)"
                htmlFor="employee-email"
                error={form.formState.errors.email?.message}
              >
                <Input
                  id="employee-email"
                  type="email"
                  placeholder="name@example.com"
                  {...form.register("email")}
                />
              </Field>
              <Field
                label="ตำแหน่ง (ถ้ามี)"
                htmlFor="employee-job-title"
                error={form.formState.errors.jobTitle?.message}
              >
                <Input
                  id="employee-job-title"
                  placeholder="ตำแหน่งงาน"
                  {...form.register("jobTitle")}
                />
              </Field>
              <SearchableCombobox
                id="employee-department"
                label="แผนก"
                value={form.watch("departmentId")}
                inputValue={departmentInput || existingDepartment?.code || ""}
                onInputChange={setDepartmentInput}
                onChange={(value) => {
                  form.setValue("departmentId", value);
                  if (!value) setDepartmentInput("");
                }}
                options={(departments.data?.items ?? [])
                  .filter((d) => d.status === "active" || d.id === editing?.departmentId)
                  .map((d) => ({
                    value: d.id,
                    label: `${d.code} — ${d.name}`,
                    description: d.status === "active" ? undefined : "แผนกเดิมไม่เปิดรับการมอบหมายใหม่",
                  }))}
                loading={departments.isFetching}
                placeholder="ค้นหารหัสหรือชื่อแผนก"
              />
              <p className="form-hint">แผนกที่ไม่ใช้งานจะแสดงได้เฉพาะรายการเดิม</p>
              {mutation.isError ? (
                <InlineAlert title="บันทึกไม่สำเร็จ" description="กรุณาตรวจสอบข้อมูลและสิทธิ์ของคุณ" />
              ) : null}
              <div className="ui-dialog-actions">
                <Button type="button" className="button-secondary" onClick={closeDialog}>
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
