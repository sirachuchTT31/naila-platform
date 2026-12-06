import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, HTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { cn } from "./lib/utils";
export * from "./feedback";

export function Button(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className={cn("ui-button", props.className)} />;
}
export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn("ui-input", props.className)} />;
}
export function InputOtp({ value, onChange, disabled, id = "otp" }: { value: string; onChange: (value: string) => void; disabled?: boolean; id?: string }) {
  return <div className="ui-otp" role="group" aria-label="รหัสยืนยัน 6 หลัก">
    <input id={id} className="ui-otp-input" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={6} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 6))} aria-label="รหัสยืนยัน 6 หลัก" />
    <div className="ui-otp-slots" aria-hidden="true">{Array.from({ length: 6 }, (_, index) => <span className="ui-otp-slot" key={index}>{value[index] ?? ""}</span>)}</div>
  </div>;
}
export function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="ui-field">
      <label className="ui-label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error ? (
        <span className="ui-error" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
export function Card({ children, className = "", ...props }: HTMLAttributes<HTMLElement> & { children: ReactNode; className?: string }) {
  return <section {...props} className={cn("ui-card", className)}>{children}</section>;
}
export function PasswordInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="ui-password">
      <Input {...props} type={visible ? "text" : "password"} />
      <button
        type="button"
        className="ui-icon-button"
        aria-label={visible ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
        onClick={() => setVisible(!visible)}
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export function SearchableCombobox({ id, label, value, inputValue, onInputChange, onChange, options, loading, disabled, placeholder = "ค้นหา…", emptyMessage = "ไม่พบข้อมูล" }: { id: string; label: string; value?: string; inputValue: string; onInputChange: (value: string) => void; onChange: (value: string) => void; options: Array<{ value: string; label: string; description?: string }>; loading?: boolean; disabled?: boolean; placeholder?: string; emptyMessage?: string }) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);
  const visibleOptions = options.filter((option) => `${option.label} ${option.description ?? ""}`.toLocaleLowerCase().includes(inputValue.trim().toLocaleLowerCase()));
  const clear = () => { onChange(""); onInputChange(""); setOpen(false); };
  return <div className="ui-combobox"><label className="ui-label" htmlFor={id}>{label}</label><div className="ui-combobox-control"><Input id={id} role="combobox" aria-expanded={open} aria-controls={`${id}-options`} value={selected && !open ? selected.label : inputValue} placeholder={placeholder} disabled={disabled} onFocus={() => setOpen(true)} onChange={(event) => { onInputChange(event.target.value); setOpen(true); }} onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); if (event.key === "Enter" && visibleOptions[0]) { event.preventDefault(); onChange(visibleOptions[0].value); setOpen(false); } }} /><button type="button" className="ui-combobox-clear" aria-label={`ล้าง${label}`} disabled={disabled || (!value && !inputValue)} onPointerDown={(event) => { event.preventDefault(); event.stopPropagation(); clear(); }} onClick={(event) => { event.preventDefault(); event.stopPropagation(); clear(); }}>×</button></div>{open && !disabled ? <div className="ui-combobox-menu" id={`${id}-options`} role="listbox">{loading ? <div className="ui-combobox-message" role="status">กำลังโหลด…</div> : visibleOptions.length ? visibleOptions.map((option) => <button type="button" role="option" aria-selected={option.value === value} className="ui-combobox-option" key={option.value} onClick={() => { onChange(option.value); onInputChange(option.label); setOpen(false); }}><span>{option.label}</span>{option.description ? <small>{option.description}</small> : null}</button>) : <div className="ui-combobox-message">{emptyMessage}</div>}</div> : null}</div>;
}
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="auth-layout">
      <aside className="auth-context">
        <div className="ui-brand">
          <span className="ui-brand-mark">N</span>
          <span>NaiLa</span>
        </div>
        <div className="auth-context-copy">
          <p className="ui-eyebrow">Workplace, made simpler</p>
          <h2>
            ดูแลวันลาของทีม
            <br />
            ได้อย่างมั่นใจ
          </h2>
          <p>รวมข้อมูลการทำงานขององค์กรไว้ในพื้นที่เดียว พร้อมมุมมองที่ชัดเจนสำหรับทุกวัน</p>
        </div>
        <div className="leave-preview" aria-label="ข้อมูลตัวอย่างภาพรวมคำขอลา">
          <span className="preview-label">ภาพตัวอย่างข้อมูล</span>
          <div>
            <span>คำขอลาล่าสุด</span>
            <strong>12 รายการ</strong>
          </div>
          <div className="preview-row">
            <span className="preview-avatar">MT</span>
            <span>
              <b>Mayumi Tan</b>
              <small>ลาพักร้อน · 4–6 ธ.ค.</small>
            </span>
            <em>รอตรวจสอบ</em>
          </div>
          <div className="preview-row">
            <span className="preview-avatar preview-green">NS</span>
            <span>
              <b>Niran S.</b>
              <small>ลาป่วย · 1 ธ.ค.</small>
            </span>
            <em className="approved">อนุมัติแล้ว</em>
          </div>
        </div>
      </aside>
      <section className="auth-panel">
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand ui-brand">
            <span className="ui-brand-mark">N</span>
            <span>NaiLa</span>
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
