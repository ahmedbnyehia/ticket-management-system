# نظام إدارة التذاكر (Ticket Management System)

منصة Enterprise آمنة لاستقبال وإدارة **الطلبات (Requests)** و**الشكاوى (Complaints)** بين مستخدمي
**Agent** و **Help Desk**، مع نظام Ticket Code فريد مكوّن من 6 أرقام يُصدر فقط بعد موافقة Help Desk.

## Project Overview

- الـ Agent يرسل طلب/شكوى مع نموذج مطبوع ومرفقات — **بدون** الحصول على Ticket Code فورًا.
- الـ Help Desk يراجع المعاملة، وعند الضغط على **"Accept & Generate Ticket Code"** يتم توليد
  كود فريد (100000–999999) وإرساله فورًا للـ Agent عبر Notification.
- دعم كامل لطلب/رفع مستندات إضافية، رسائل داخل كل تذكرة، وربط برقم تذكرة نهائي من نظام خارجي،
  وصولًا لإغلاق المعاملة.
- كل حدث مهم (تسجيل دخول، رفع/تنزيل ملف، قبول معاملة، توليد كود...) يُسجَّل في **Audit Log**.

## Features

- Role-Based Access Control: `AGENT` و `HELP_DESK` بصلاحيات منفصلة تمامًا ومحمية على مستوى Middleware.
- Ticket Code توليد آمن، فريد (DB Unique Constraint)، داخل Transaction لمنع التكرار عند التزامن.
- تخزين ملفات آمن (S3-Compatible أو Local للتطوير) — **لا يوجد** أي ملف داخل `/public`.
- تحقق من نوع/امتداد/حجم الملف قبل الرفع، مع نقطة تكامل جاهزة لفحص الفيروسات مستقبلًا.
- تنزيل الملفات عبر Endpoint محمي فقط (`/api/files/[attachmentId]`) — Agent لا يقدر يفتح ملفات غيره.
- واجهة عربية RTL بالكامل، متجاوبة مع الموبايل والتابلت.
- Audit Log كامل لكل الأحداث الحساسة.

## Tech Stack

| الطبقة | التقنية |
|---|---|
| Framework | Next.js 14 (App Router) + TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Auth | Auth.js (NextAuth v5) — Credentials Provider + bcrypt |
| UI | Tailwind CSS + مكونات مخصّصة بأسلوب shadcn/ui |
| Icons | Lucide |
| Validation | Zod |
| Forms | React Hook Form (+ native forms للرفع) |
| File Storage | AWS S3 SDK (متوافق مع أي S3-Compatible Storage) أو تخزين محلي للتطوير |
| Deployment | Docker + Docker Compose |

## Installation

```bash
npm install
cp .env.example .env
# عدّل .env بالقيم المناسبة (خصوصًا DATABASE_URL و AUTH_SECRET)
```

لتوليد `AUTH_SECRET`:

```bash
npx auth secret
```

## Database Setup

شغّل PostgreSQL محليًا (أو عبر Docker Compose — راجع قسم Docker أدناه)، ثم:

```bash
npx prisma generate
npx prisma migrate dev --name init
```

## Seed Data

```bash
npm run prisma:seed
```

سينشئ هذا الأمر مستخدمين تجريبيين وبعض التذاكر بحالات مختلفة (راجع "Default Demo Users" أدناه).

## Development

```bash
npm run dev
```

التطبيق يعمل على: http://localhost:3000

## Production Build

```bash
npm run build
npm run start
```

## Docker

```bash
docker compose up --build
```

هذا يشغّل:
- `db`: PostgreSQL 16
- `app`: التطبيق نفسه (بعد بناء Multi-Stage Dockerfile)

بعد تشغيل الحاويات لأول مرة، نفّذ الـ Migration والـ Seed داخل الحاوية:

```bash
docker compose exec app npx prisma migrate deploy
docker compose exec app npm run prisma:seed
```

## File Storage

- **Development**: `STORAGE_DRIVER=local` يخزّن الملفات في `.private-uploads/` (خارج `/public` تمامًا).
- **Production**: `STORAGE_DRIVER=s3` يستخدم أي تخزين متوافق مع S3 API (AWS S3, MinIO, Cloudflare R2...).
  اضبط `STORAGE_ENDPOINT`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY`, `STORAGE_BUCKET` في `.env`.
- كل تنزيل يمر عبر `/api/files/[attachmentId]` بعد التحقق من الصلاحية وتسجيله في Audit Log.

## Security Notes

- كلمات المرور مخزنة كـ bcrypt hash فقط.
- كل الـ Routes محمية عبر `middleware.ts` بناءً على الـ Role.
- كل Server Action يتحقق من الصلاحية بنفسه أيضًا (Defense in Depth) عبر `lib/auth-guard.ts`.
- Ticket Code لا يمكن تعديله بعد إصداره (Immutable) ومحمي بـ Unique Constraint + Transaction.
- Headers أمنية أساسية مفعّلة (`X-Frame-Options`, `X-Content-Type-Options`, إلخ) في `next.config.mjs`.
- **قبل الإنتاج**: فعّل Rate Limiting فعلي على `/api/auth/*` (مثلاً عبر Upstash Ratelimit أو WAF)،
  وفعّل فحص الفيروسات الحقيقي في `lib/file-validation.ts` (`scanFileForMalware`)، واربط تخزين S3 حقيقي.

## Default Demo Users

كلمة المرور لجميع المستخدمين التجريبيين: `Passw0rd!2026`

| Username | الدور |
|---|---|
| `agent1` | AGENT |
| `agent2` | AGENT |
| `helpdesk1` | HELP_DESK |

⚠️ غيّر كل بيانات الدخول التجريبية فورًا قبل أي استخدام حقيقي أو نشر.

## Project Structure

```
app/
  agent/                 # صفحات ولوحة Agent
  helpdesk/               # صفحات ولوحة Help Desk
  api/
    auth/[...nextauth]/   # NextAuth handler
    files/[attachmentId]/ # تنزيل ملفات محمي
  login/
components/
  ui/                    # مكونات أساسية (Button, Card, Badge...)
  shared/                # مكونات مشتركة (Messages, Attachments, Notifications)
  agent/ helpdesk/        # مكونات خاصة بكل دور
lib/                     # Prisma client, auth-guard, storage, validation, utils
server/
  actions/               # كل Server Actions (Create, Accept, Messages, Documents...)
  queries.ts             # استعلامات القراءة مع RBAC scoping
prisma/
  schema.prisma
  seed.ts
middleware.ts
Dockerfile
docker-compose.yml
.env.example
```

## Known Limitations / Next Steps

هذا الـ Scaffold يغطي دورة العمل الأساسية بالكامل بكود حقيقي وقابل للتشغيل. قبل الإنتاج الفعلي يُنصح بـ:

1. تشغيل `npm install` و `npx prisma migrate dev` والتأكد من عدم وجود أخطاء TypeScript/Lint
   (تم إنشاء هذا المشروع في بيئة بدون اتصال إنترنت، لذا لم يتم تشغيل build فعلي).
2. ربط خدمة فحص فيروسات حقيقية بدل الـ Placeholder في `lib/file-validation.ts`.
3. إضافة Rate Limiting فعلي على صفحة تسجيل الدخول.
4. توسيع "Download All Attachments" ليُنشئ ملف ZIP فعلي بدل التنزيل المتتابع.
5. إضافة اختبارات (Unit/E2E) قبل الاعتماد الكامل في بيئة الإنتاج.
