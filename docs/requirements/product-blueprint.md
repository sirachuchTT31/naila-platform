# NaiLa — Product Blueprint & Requirements v1.0

วันที่: 28 พฤศจิกายน 2026 | สถานะ: Approved Product Baseline

## 1. Product vision
นายลา คือ B2B SaaS สำหรับจัดการวันลาและสื่อสารสถานะทีมผ่าน LINE โดยมี Web Backoffice สำหรับผู้ดูแลบริษัท ไม่ใช่ HR ERP หรือระบบลงเวลา

## 2. Target customer
- Primary: SME ไทย 5–50 คน ใช้ LINE และยังจัดการวันลาด้วยแชทหรือ Excel เช่น Software House, Agency, Startup และบริษัททั่วไป
- Secondary: SME 51–150 คน ที่ต้องการระบบลาแบบ standalone
- Buyer/Payer: บริษัท โดย Owner หรือผู้ได้รับมอบหมาย; ผู้ใช้ประจำคือพนักงาน ผู้อนุมัติ HR และ IT/Admin
- Pain points: ข้อความลาหาย ไม่รู้ว่าใครลา ติดตามอนุมัติยาก ยอดวันลาไม่ชัดเจน และบันทึกซ้ำ
- Value: ลาง่าย อนุมัติไว รู้ว่าใครลาทุกเช้า

## 3. Product channels and roles
LINE OA กลางสำหรับแจ้งเตือนและสรุปในกลุ่ม; LIFF สำหรับฟอร์มและข้อมูลส่วนตัว; Web Backoffice สำหรับลูกค้า; Platform Admin Portal สำหรับผู้ให้บริการนายลา

| Role | Responsibility |
|---|---|
| Organization Owner | สร้างองค์กร จัดการ subscription แต่งตั้งผู้ดูแลและผู้อนุมัติ |
| Organization Admin | HR, IT หรือบุคคลที่ได้รับมอบหมาย จัดการพนักงาน นโยบาย และการตั้งค่า ตามสิทธิ์ |
| Approver | อนุมัติหรือปฏิเสธเฉพาะคำขอที่รับผิดชอบ |
| Employee | แจ้งลา ดูยอด ประวัติ และปฏิทินตามสิทธิ์ |
| Platform Admin | ทีมผู้ให้บริการนายลา ดูแล tenant, billing, usage และระบบ |

หนึ่งคนมีหลาย role ได้; ตำแหน่งงานไม่ใช่สิทธิ์โดยอัตโนมัติ

## 4. Functional requirements
| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-01 | Organization | Owner สร้างองค์กรและกำหนดข้อมูลบริษัท เขตเวลา วันทำงานได้ |
| FR-02 | LINE integration | ผู้ดูแลที่ยืนยันตัวตนเชื่อม groupId กับ tenant ผ่านรหัสครั้งเดียวมีวันหมดอายุ; กลุ่มหนึ่งผูกได้องค์กรเดียว; ยกเลิกและเชื่อมใหม่ได้ |
| FR-03 | Employee onboarding | เพิ่มรายบุคคลหรือคำเชิญที่ตรวจสอบได้; เชื่อม LINE user ID กับ employee ภายใน tenant; Import CSV/Excel ใน Phase 2; สมาชิกกลุ่มไม่ใช่พนักงานอัตโนมัติ |
| FR-04 | Working schedule | ตั้งวันทำงาน วันหยุด เวลาเริ่ม/เลิก พักกลางวัน และ timezone (Asia/Bangkok เป็นค่าเริ่มต้น) |
| FR-05 | Leave policy | กำหนดประเภท สิทธิ์ต่อปี หน่วยลา เงื่อนไขล่วงหน้า/ย้อนหลัง เอกสาร และการอนุมัติ โดยไม่ขัดกฎหมาย |
| FR-06 | Optional approval | เปิด/ปิดทั้งองค์กรหรือรายประเภท; Owner เลือก Owner, หัวหน้าโดยตรง หรือบุคคลที่มอบหมาย; MVP อนุมัติหนึ่งขั้น; หากไม่มีผู้อนุมัติให้แจ้ง Admin ไม่อนุมัติเอง |
| FR-07 | Leave request | LIFF จาก Rich Menu แสดงประเภท วันที่ ช่วงเวลา เหตุผล เอกสารตามนโยบาย ยอดสิทธิ์และผู้อนุมัติ |
| FR-08 | Duration | เต็มวัน หลายวัน ครึ่งวัน รายชั่วโมง; คำนวณตามเวลาทำงานจริง ไม่รวมวันหยุดและพัก |
| FR-09 | Lifecycle | Pending, Approved, Auto Confirmed, Rejected, Cancelled; ตรวจซ้ำซ้อน สิทธิ์ และป้องกัน submit ซ้ำ; ยกเลิกหรือแก้ไขต้องปรับยอดและแจ้งผู้เกี่ยวข้อง |
| FR-10 | Balance | ดูสิทธิ์ทั้งหมด ใช้แล้ว รออนุมัติ และใช้ได้; HR นำยอดเดิมเข้าและปรับยอดพร้อม audit |
| FR-11 | Daily summary settings | เปิด/ปิด กำหนดเวลา (default เวลาเริ่มงาน) กลุ่มปลายทาง ข้อมูลที่แสดง และการส่งเมื่อไม่มีรายการ |
| FR-12 | Daily summary | ส่งทุกวันทำงานตามเวลาท้องถิ่น เฉพาะรายการ Approved/Auto Confirmed ที่มีผลวันนั้น; แสดงชื่อ แผนก/ตำแหน่งตาม setting ประเภทและช่วงลา; ไม่ส่งซ้ำ; มี delivery log |
| FR-13 | Real-time update | เปิด/ปิดการแจ้งรายการลาที่มีผลเพิ่ม เปลี่ยน หรือยกเลิกหลังสรุป |
| FR-14 | Empty summary | หากเปิดใช้งาน ให้แจ้งว่าไม่มีรายการลาที่มีผล ไม่อ้างว่าพนักงานมาครบ |
| FR-15 | Rich menu | แจ้งลา ยอดลา ปฏิทิน ประวัติ อนุมัติ และบัญชี โดยตรวจสิทธิ์ทุกครั้ง |
| FR-16 | Notifications | แจ้งส่วนตัวเมื่อส่งคำขอ มีคำขอใหม่ อนุมัติ/ปฏิเสธ เตือนค้าง และเปลี่ยนแปลง; กลุ่มรับเฉพาะข้อมูลที่อนุญาต |
| FR-17 | Dashboard | จำนวนพนักงาน ลาวันนี้ รายการค้าง และภาพรวมการลา |
| FR-18 | Backoffice | จัดการข้อมูลและนโยบายตามรายการโมดูลด้านล่าง |
| FR-19 | Calendar | ดูรายการลาตามวันและขอบเขตสิทธิ์ |

### ตัวอย่าง Daily Summary
09:00 น. — 15/11/2026 (สมมุติเป็นวันทำงาน)
- เต้ย ศิระชัช — IT / Software Engineer — ลาพักร้อนเต็มวัน — กลับบ้านต่างจังหวัด (เมื่ออนุญาตให้เผยแพร่)
- บุ๊ค ศิลาจารี — การตลาด — ลาป่วย 2 ชั่วโมง — 09:00–11:00

เหตุผลทางการแพทย์ เช่น ปวดหัว เป็นข้อมูลอ่อนไหว ไม่แสดงในกลุ่มโดย default; ต้องประเมินฐานกฎหมายและความจำเป็นก่อนเปิดเผย ไม่ส่งเอกสารหรือยอดส่วนตัวในกลุ่ม

### Approval and balance rules
หากไม่ต้องอนุมัติและผ่านเงื่อนไข ให้ Auto Confirmed; หากต้องอนุมัติให้ Pending จนผู้มีสิทธิ์ดำเนินการ; ไม่อนุมัติตนเองโดย default; ป้องกันยอดติดลบโดยไม่ละเมิดสิทธิตามกฎหมาย; รายการค้างต้องไม่ทำให้ใช้สิทธิ์ซ้ำ; คืนยอดเมื่อยกเลิกตามนโยบาย ตัวอย่าง 8 ชั่วโมงทำงาน: ลา 2 ชั่วโมง = 0.25 วัน

## 5. Web Backoffice
สำหรับ HR, IT, Owner หรือผู้ได้รับมอบหมาย: Dashboard, Employees, Departments, Leave Requests, Leave Calendar, Leave Policies, Leave Balances, Approval Settings, Working Schedule, LINE Integration, Notification Settings, Reports/Export, Subscription, Organization Settings และการจัดการสิทธิ์ผู้ดูแล

## 6. Platform Admin Portal
สำหรับทีมผู้ให้บริการ: Tenant Management, Subscription Management, Usage Monitoring, Notification Logs, System Health, Customer Support, Audit Logs. จำกัดการเข้าถึงข้อมูลส่วนบุคคลตามหน้าที่และบันทึกการเข้าถึง ไม่ใช่สิทธิ์อ่านข้อมูลลูกค้าทั้งหมดโดย default

## 7. Subscription model
| Plan | Active employees | Target monthly price |
|---|---:|---:|
| DEMO | ข้อมูลจำลอง | ทดลองฟรี |
| Free | 0–10 | 0 THB |
| Plus | 11–50 | 199 THB |
| Pro | 51–150 | 399 THB |

DEMO เป็น sandbox ไม่ต้องผูกบัตร ใช้ข้อมูลจำลอง สลับ Owner/Approver/Employee ทดลองลา อนุมัติ ตั้งค่า Preview Daily Summary และ reset ได้ ไม่ส่ง LINE จริง

ทุกแผนจริงมี core leave, balance, calendar, optional approval, custom approver, daily summary และ real-time notification. ข้อเสนอ feature differentiation: Free หนึ่งกลุ่มและรายงานพื้นฐาน; Plus เพิ่มหลายกลุ่ม Import และ Export; Pro เพิ่มขีดจำกัดและรายงานขั้นสูง/priority support เมื่อพร้อม

SUB rules: หนึ่ง subscription ต่อองค์กร; นับ active employees รวม Owner ที่เป็นพนักงาน; inactive ไม่นับ; ห้าม activate เกิน quota; upgrade/downgrade ไม่ทำข้อมูลเดิมหาย; downgrade ต้องจัดการ quota ก่อน; DEMO แยกจาก production. ราคาเป็นเป้าหมาย ยังต้องตรวจสอบต้นทุนและภาษี/เงื่อนไข billing ก่อนเปิดขาย

## 8. Non-functional requirements
- NFR-01 Tenant isolation ทุกการอ่านและเขียน
- NFR-02 Web/LINE authentication และตรวจ role/permission ฝั่ง server
- NFR-03 ตรวจ webhook signature และ idempotency ของ event/request/notification
- NFR-04 Audit trail การอนุมัติ ปรับยอด เปลี่ยน policy และ admin access
- NFR-05 PDPA, data minimization, retention/deletion และการคุ้มครองข้อมูลสุขภาพ
- NFR-06 Retry และ delivery logs; ป้องกัน daily summary ซ้ำ
- NFR-07 Backup/restore, monitoring, error tracking
- NFR-08 Responsive UI ภาษาไทยเป็นหลัก; อังกฤษในอนาคต
- NFR-09 เป้าหมาย UX แจ้งลา 15–30 วินาที; อนุมัติภายใน 10 วินาที
- NFR-10 Email delivery: ระบบต้องรองรับการยืนยันอีเมลด้วย OTP 6 หลัก อายุ 5 นาที การกู้คืนรหัสผ่าน และคำเชิญพนักงานผ่านผู้ให้บริการอีเมลฝั่ง backend โดยห้ามเปิดเผย token หรือ credential; Gmail SMTP เป็น provider ปัจจุบันและ provider อื่นเป็น planned extension
- NFR-10a Outbound links: ลิงก์คำเชิญพนักงานและรีเซ็ตรหัสผ่านต้องเป็น URL แบบ absolute ไปยัง Backoffice จาก `APP_URL` ที่เชื่อถือได้; production ต้องใช้ HTTPS และห้ามใช้ request Host หรือ API URL สร้างลิงก์
- NFR-11 Email security: SMTP ใช้ TLS/STARTTLS, Gmail ใช้ App Password, rate limit และ delivery failure ต้องถูกบันทึกแบบ sanitized; automated test ห้ามส่งอีเมลจริง

## 9. Delivery phases
### Phase 1 — Core Product
Organization, employee onboarding, LINE integration หนึ่งกลุ่ม, working schedule, leave policy/balance, LIFF request, optional approval/custom approver, daily summary, real-time notification, basic backoffice. ทดสอบ end-to-end และ tenant isolation ตั้งแต่ต้น
### Phase 2 — Commercial Ready
DEMO, Free/Plus/Pro billing, employee import, calendar, reports/export, multiple LINE groups, platform admin, usage monitoring และ security/audit hardening
### Phase 3 — Growth
Multi-level approval, advanced policy, accrual/carry forward, individual schedule, advanced analytics/reporting, calendar integration
### Phase 4 — Expansion
AI natural language request, external HR integration, public API, Teams/Slack

## 10. Out of scope
Payroll, attendance, GPS check-in, OT, recruitment, performance evaluation, complex shift scheduling, native mobile application. ไม่สร้าง HR ERP

Email provider implementation is not completed by this product baseline update; the SMTP implementation is planned under `implement-smtp-email-service`.

## 11. Risks and validation gates
- LINE OA group limitations, account linking, webhook, push delivery, message quota และต้นทุน: ทำ POC ก่อนกำหนด commercial limits
- ตัวอย่างสมมุติ 22 วันทำงานและนับตามผู้รับ: 10 คน = 220, 50 = 1,100, 150 = 3,300 ข้อความ/เดือน เฉพาะ daily summary; ยังไม่ยืนยัน tariff จริง
- ความเป็นส่วนตัวของกลุ่ม: ตรวจสมาชิกปลายทาง จำกัดข้อมูล ไม่เผยข้อมูลสุขภาพโดย default
- Setup friction: ทดสอบ invitation/import; เป้าหมาย setup พื้นฐาน 10 นาที
- ผู้อนุมัติลาออกหรือ bot ถูกนำออก: แจ้ง admin และรองรับเปลี่ยนผู้อนุมัติ/เชื่อมใหม่
- สิทธิ์ผิดพลาด: ทดสอบการคำนวณและกฎหมายแรงงานก่อนเปิดใช้งาน
- Business viability: pilot 5–10 บริษัท 30 วัน วัด conversion, retention, cost per tenant และ delivery success

## 12. Approval and open implementation decisions
ผู้ใช้อนุมัติ Product Blueprint ทั้ง 12 หัวข้อ รวม Web Backoffice, Platform Admin, Out of Scope และ Product Risks; ปรับราคา Plus 199 และ Pro 399 บาท/เดือน; Pro เริ่ม 51 คนเพื่อไม่ซ้ำ Plus. รายละเอียด feature gating, billing/tax, cancellation policy, legal review และ LINE economics ยังต้อง validate. ยังไม่กำหนด tech stack, architecture, schema, repositories หรือเริ่ม implementation. เอกสารนี้เป็น product baseline ไม่ใช่ technical specification.
