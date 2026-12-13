# ทำความรู้จัก @intech-software/chronera v0.3.3 — ไลบรารี Date, Multi-Calendar, TC39 Temporal และ Thai Enterprise Suite ที่รองรับทั้ง ESM + CommonJS (`NestJS / Next.js Ready`)

นักพัฒนาไทยทุกคนน่าจะเคยปวดหัวกับเรื่องเหล่านี้ในระบบ ERP, HR/Payroll, FinTech หรือจองคิว:

1. **JavaScript `Date` ทำวันเกิด / วันนัดชำระหนี้คลาดเคลื่อน 1 วัน** เพราะ `UTC` กับ `Asia/Bangkok (+07:00)` หรือแอบ rollover วันที่ `2026-02-30` กลายเป็นเดือนมีนาคมแบบเงียบๆ
2. **วันหยุดราชการ (`TH`) ไม่ตรงกับวันหยุดธนาคาร (`TH-BOT`)**: เช่น วันพืชมงคล และวันเข้าพรรษา **ธนาคารเปิดทำการ** ในขณะที่ 1 พ.ค. วันแรงงาน **ธนาคารปิด** — ถ้าระบบ T+2 Settlement หรือ Due Date ใช้ปฏิทินชุดเดียวกัน เงินจะโอนผิดวันทันที
3. **วันหยุดชดเชยชนกันหลายวันติด**: เช่น สงกรานต์ที่ตรงวันเสาร์-อาทิตย์ติดกัน (เช่น ปี 2029) หรือวันอาสาฬหบูชาวันอาทิตย์ที่ชนวันเข้าพรรษาวันจันทร์ ต้อง cascade วันหยุดชดเชยไปวันถัดไปอย่างถูกต้องตามประกาศ ธปท.
4. **โค้ดเก่าเป็น NestJS / Jest (CommonJS `require()`) แต่หน้าบ้านเป็น Next.js (ESM `import`)**

---

## จุดเด่นของ `@intech-software/chronera` v0.3.3

- **Zero Dependencies (`"dependencies": {}`)**: เบา ปลอดภัย รันได้ทั้ง Node 22/24, NestJS, Next.js, Bun, Cloudflare Workers และเบราว์เซอร์
- **Dual ESM + CommonJS เต็มรูปแบบ**: ติดตั้งครั้งเดียวใช้ได้ทั้ง `import { thai } from "@intech-software/chronera/thai"` และ `const { thai } = require("@intech-software/chronera/thai")`
- **Clean Architecture 2.0 + 17 Subpaths**: แยก Adapter ออกจาก Domain (`check-architecture.ts` บังคับ 7 กฎเหล็ก) มี subpath พร้อมใช้ทั้ง `/thai`, `/temporal`, `/drizzle`, `/zod`, `/valibot`, `/arktype`, `/standard`, `/superjson`, `/react`, `/scheduling`, `/compat`, `/testing`

---

## ตัวอย่างใช้งานจริงสำหรับระบบองค์กรไทย (`/thai`)

```ts
import { thai } from "@intech-software/chronera/thai";
import { chronera } from "@intech-software/chronera";

// 1. วันเงินเดือนออกองค์กร (ถอยหลังอัตโนมัติเมื่อชนเสาร์-อาทิตย์หรือวันหยุด ธปท.)
const payday = thai.payday(2026, 10, { payDay: 25 });
// 25 ต.ค. เป็นอาทิตย์ และ 23 ต.ค. เป็นวันปิยมหาราช -> จ่ายจริง 2026-10-22 (พฤหัสบดี)

// 2. กำหนดยื่นภาษีกรมสรรพากร (+8 วัน e-Filing + เลื่อนวันทำการอัตโนมัติ)
const tax = thai.taxDeadline("PND53", 2026, 11, { eFiling: true });
const pit = thai.taxDeadline("PND91", 2568, 1, { eFiling: true }); // รับปี พ.ศ. ได้เลย

// 3. ประกันสังคม สปส. 1-10 ตามเพดานค่าจ้างใหม่ พ.ศ. 2569 (17,500 บาท -> หัก 875 บาท)
const sso = thai.ssoContribution({ salary: 35_000, yearOrDate: "2026-10-29" });
const ssoDue = thai.ssoDeadline(2026, 10, { ePayment: true });

// 4. กฎหมายแรงงาน มาตรา 118 (ทดลองงาน 119 วัน, ค่าชดเชยเลิกจ้าง 30–400 วัน, ยกเว้นภาษี 600,000 บาท)
const prob = chronera("2026-01-01").getProbationEndDate();
const sev = thai.severancePay({
  hireDate: "2006-01-01",
  terminationDate: "2025-12-31",
  monthlySalary: 60_000,
});

// 5. คัมภีร์สุริยยาตร์ (ข้างขึ้น/ข้างแรม, อธิกมาส เดือน 8 สองหน, วันพระ แม่นยำทุกปี)
const lunar = thai.lunar("2026-07-29");
console.log(thai.formatLunar(lunar, { thaiDigits: true }));
```

---

## ลองเล่นแบบ Live Playground (รันด้วยโค้ดจริงในเบราว์เซอร์)

- **Live Workbench**: https://intech-software-house.github.io/chronera-js/
- **GitHub**: https://github.com/INTECH-Software-House/chronera-js
- **npm**: https://www.npmjs.com/package/@intech-software/chronera (`Apache-2.0`)
