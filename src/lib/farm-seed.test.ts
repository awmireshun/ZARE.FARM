import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { validateFarm, emptyFarm, cattleSchema, penSchema, ingredientSchema, rationSchema, cowMilkTrend, dailyMilk, produceConcentrateBatch, consumePenRationForDay, isUntouchedFarm, supplierQuoteSchema, healthKinds, pushFarmHistory, transferCattle } from "./farm-model";
import { normalizeImportedDate, mapRows } from "./farm-import";
import { buildReminderCalendar } from "./farm-calendar";

const seed = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/farm-seed-v1.json"), "utf8"),
);

describe("legacy ZARE migration seed", () => {
  const farm = validateFarm(seed);

  it("preserves the expected migrated record counts", () => {
    expect(farm.cattle).toHaveLength(235);
    expect(farm.milk).toHaveLength(150);
    expect(farm.events).toHaveLength(468);
    expect(farm.ingredients).toHaveLength(24);
    expect(farm.rations).toHaveLength(6);
    expect(farm.pens.length).toBeGreaterThan(0);
  });

  it("keeps all references valid and cow tags unique", () => {
    expect(new Set(farm.cattle.map((cow) => cow.tag)).size).toBe(235);
    const cowIds = new Set(farm.cattle.map((cow) => cow.id));
    const penIds = new Set(farm.pens.map((pen) => pen.id));
    const ingredientIds = new Set(farm.ingredients.map((item) => item.id));
    expect(farm.milk.every((row) => cowIds.has(row.cowId))).toBe(true);
    expect(farm.events.every((row) => !row.cowId || cowIds.has(row.cowId))).toBe(true);
    expect(farm.cattle.every((cow) => penIds.has(cow.penId))).toBe(true);
    const rationReferencesValid = farm.rations.every((ration) => ration.items.every((item) => ingredientIds.has(item.ingredientId)));
    expect(rationReferencesValid).toBe(true);
  });

  it("restores legacy lifetime calving totals and last calving dates", () => { const cow = farm.cattle.find(c => c.tag === "10"); expect(cow?.priorCalvings).toBe(4); expect(cow?.lastCalvingDate).toBe("2026-07-25"); });

  it("preserves calving history for all imported cows with a known count", () => { const withCalving = farm.cattle.filter(c => c.priorCalvings > 0); expect(withCalving).toHaveLength(86); expect(withCalving.every(c => Boolean(c.lastCalvingDate))).toBe(true); expect(withCalving.every(c => Number.isInteger(c.priorCalvings) && c.priorCalvings > 0)).toBe(true); });

  it("adds safe empty exit fields to imported cattle without changing their status", () => { expect(farm.cattle.every(c => c.archived === false && c.exitDate === "" && c.exitReason === "" && c.exitDocumentData === "")).toBe(true); });

  it("preserves last-calving dates even when the source has no lifetime count", () => { const withDate = farm.cattle.filter(c => c.lastCalvingDate); expect(withDate).toHaveLength(143); expect(withDate.every(c => /^\d{4}-\d{2}-\d{2}$/.test(c.lastCalvingDate))).toBe(true); expect(withDate.filter(c => c.priorCalvings === 0)).toHaveLength(57); });

  it("marks unrecorded stock and the missing legacy ingredient instead of inventing values", () => {
    expect(farm.ingredients.every((item) => item.stock === 0 && item.stockKnown === false)).toBe(true);
    expect(farm.ingredients.some((item) => item.source && typeof item.source === "object" && "missingFromLegacyFeedTable" in item.source)).toBe(true);
  });
});


describe("per-cow milk trend", () => {
  it("uses detailed milkings instead of adding a daily total twice", () => {
    const farm = emptyFarm();
    farm.cattle.push({ id: "cow-1", tag: "1", name: "", breed: "هلشتاین", sex: "ماده", birthDate: "", lastCalvingDate: "", priorCalvings: 0, exitDate:"", exitReason:"", exitDestination:"", exitPrice:0, exitDocumentName:"", exitDocumentType:"", exitDocumentData:"", group: "پرتولید", penId: "", pregnancy: "نامشخص", notes: "", archived: false });
    farm.milk.push(
      { id: "m1", cowId: "cow-1", date: "2026-12-01", session: "کل روز", liters: 30, notes: "" },
      { id: "m2", cowId: "cow-1", date: "2026-12-01", session: "صبح", liters: 12, notes: "" },
      { id: "m3", cowId: "cow-1", date: "2026-12-01", session: "عصر", liters: 13, notes: "" },
      { id: "m4", cowId: "cow-1", date: "2026-12-02", session: "کل روز", liters: 28, notes: "" },
    );
    expect(cowMilkTrend(farm, "cow-1")).toEqual([
      { date: "2026-12-01", liters: 25 },
      { date: "2026-12-02", liters: 28 },
    ]);
  });

  it("returns dates in chronological order and isolates each cow", () => {
    const farm = emptyFarm();
    farm.milk.push(
      { id: "m1", cowId: "cow-1", date: "2026-12-03", session: "کل روز", liters: 20, notes: "" },
      { id: "m2", cowId: "cow-1", date: "2026-12-01", session: "کل روز", liters: 22, notes: "" },
      { id: "m3", cowId: "cow-2", date: "2026-12-02", session: "کل روز", liters: 99, notes: "" },
    );
    expect(cowMilkTrend(farm, "cow-1")).toEqual([
      { date: "2026-12-01", liters: 22 },
      { date: "2026-12-03", liters: 20 },
    ]);
  });
});


describe("whole-farm daily milk aggregation", () => {
  it("uses each cow's daily total only when detailed milkings are absent and ignores farm totals alongside cow records", () => {
    const farm = emptyFarm();
    farm.milk.push(
      { id: "farm-total", cowId: "", date: "2026-12-05", session: "کل روز", liters: 100, notes: "" },
      { id: "cow-1-day", cowId: "cow-1", date: "2026-12-05", session: "کل روز", liters: 30, notes: "" },
      { id: "cow-1-am", cowId: "cow-1", date: "2026-12-05", session: "صبح", liters: 12, notes: "" },
      { id: "cow-1-pm", cowId: "cow-1", date: "2026-12-05", session: "عصر", liters: 13, notes: "" },
      { id: "cow-2-day", cowId: "cow-2", date: "2026-12-05", session: "کل روز", liters: 20, notes: "" },
    );
    expect(dailyMilk(farm, "2026-12-05")).toBe(45);
  });

  it("uses the farm-wide daily total when no individual cow records exist", () => {
    const farm = emptyFarm();
    farm.milk.push({ id: "farm-day", cowId: "", date: "2026-12-06", session: "کل روز", liters: 240, notes: "" });
    expect(dailyMilk(farm, "2026-12-06")).toBe(240);
  });
});

describe("supplier quote comparison", () => {
 it("validates quotes against real feed ingredients and preserves payment terms", () => {
  const farm = emptyFarm();
  farm.ingredients.push({ id: "barley", name: "جو", stock: 0, stockKnown: true, price: 50000, category: "اقلام اولیه" });
  const quote = supplierQuoteSchema.parse({ id: "quote-1", ingredientId: "barley", supplier: "تأمین‌کننده الف", date: "2026-12-20", unitPrice: 48000, freightPerKg: 1500, paymentTerm: "۲ ماهه" });
  farm.supplierQuotes.push(quote);
  expect(validateFarm(farm).supplierQuotes[0]?.unitPrice).toBe(48000);
  expect(quote.unitPrice + quote.freightPerKg).toBe(49500);
  expect(() => validateFarm({ ...farm, supplierQuotes: [{ ...quote, ingredientId: "missing" }] })).toThrow("ماده خوراک پیشنهاد قیمت پیدا نشد");
 });
});

describe("inventory movement integrity", () => {
  it("keeps stock movements linked to existing ingredients", () => {
    const farm = emptyFarm();
    farm.ingredients.push({ id: "feed-1", name: "جو", stock: 120, stockKnown: true, price: 50000, category: "اقلام اولیه" });
    farm.stockMovements.push({ id: "move-1", ingredientId: "feed-1", date: "2026-12-20", kind: "ورود", quantity: 120, unitPrice: 50000, supplier: "", paymentTerm: "نقدی", paymentStatus: "تسویه‌شده", settledDate: "", notes: "خرید انبار" });
    expect(validateFarm(farm).stockMovements).toHaveLength(1);
    expect(() => validateFarm({ ...farm, stockMovements: [{ ...farm.stockMovements[0]!, ingredientId: "missing" }] })).toThrow("ماده خوراک گردش انبار پیدا نشد");
  });
});


describe("concentrate batch production", () => {
  it("scales a recipe, consumes raw stock and creates a priced concentrate item", () => {
    const farm = emptyFarm();
    farm.ingredients.push(
      { id: "corn", name: "ذرت", category: "اقلام اولیه", stock: 100, stockKnown: true, price: 50 },
      { id: "soy", name: "سویا", category: "مکمل", stock: 50, stockKnown: true, price: 100 },
    );
    const recipe = { id: "recipe-1", name: "کنسانتره شیری", penId: "", date: "2026-12-20", items: [{ ingredientId: "corn", kg: 3 }, { ingredientId: "soy", kg: 1 }], stockDeducted: false };
    const next = produceConcentrateBatch(farm, recipe, 20, "2026-12-20");
    expect(next.ingredients.find(x => x.id === "corn")?.stock).toBe(85);
    expect(next.ingredients.find(x => x.id === "soy")?.stock).toBe(45);
    expect(next.ingredients.find(x => x.id === "concentrate-recipe-1")?.stock).toBe(20);
    expect(next.ingredients.find(x => x.id === "concentrate-recipe-1")?.price).toBe(62.5);
    expect(next.stockMovements).toHaveLength(3);
  });

  it("refuses production when raw ingredient stock is insufficient", () => {
    const farm = emptyFarm();
    farm.ingredients.push({ id: "corn", name: "ذرت", category: "اقلام اولیه", stock: 1, stockKnown: true, price: 50 });
    const recipe = { id: "recipe-2", name: "کنسانتره", penId: "", date: "2026-12-20", items: [{ ingredientId: "corn", kg: 2 }], stockDeducted: false };
    expect(() => produceConcentrateBatch(farm, recipe, 10, "2026-12-20")).toThrow("موجودی ذرت کافی نیست");
  });
});


describe("Jalali date import", () => {
  it("converts Persian digits and dates to stable Gregorian ISO dates", () => {
    expect(normalizeImportedDate("۱۴۰۱/۰۱/۰۱")).toBe("2022-03-21");
    expect(normalizeImportedDate("1399-01-01")).toBe("2020-03-20");
    expect(normalizeImportedDate("2022/1/6")).toBe("2022-01-06");
  });
});


describe("safe first-install migration", () => {
 it("recognizes only a completely empty installation as untouched", () => {
  const farm = emptyFarm();
  expect(isUntouchedFarm(farm)).toBe(true);
  expect(isUntouchedFarm({...farm, staff:[{id:"staff-1",name:"کارمند",role:"کارمند",phone:"",active:true,notes:""}]})).toBe(false);
  expect(isUntouchedFarm({...farm, sales:[{id:"sale-1",date:"2026-12-20",liters:10,pricePerLiter:100,buyer:"",notes:""}]})).toBe(false);
  expect(isUntouchedFarm({...farm, stockMovements:[{id:"move-1",ingredientId:"feed",date:"2026-12-20",kind:"ورود",quantity:5,unitPrice:10,supplier:"",paymentTerm:"نقدی",paymentStatus:"تسویه‌شده",settledDate:"",notes:""}]})).toBe(false);
  expect(isUntouchedFarm({...farm, activity:[{id:"activity-1",text:"ثبت",date:"2026-12-20"}]})).toBe(false);
 });
});


describe("supplier quote integrity", () => {
  it("preserves supplier offers and rejects offers linked to missing feed items", () => {
    const farm = emptyFarm();
    farm.ingredients.push({ id: "corn", name: "ذرت", category: "اقلام اولیه", stock: 10, stockKnown: true, price: 500 });
    farm.supplierQuotes.push({ id: "quote-1", ingredientId: "corn", supplier: "تأمین‌کننده الف", date: "2026-12-20", unitPrice: 600, freightPerKg: 20, paymentTerm: "۲ ماهه", validUntil: "2026-12-30", region: "تهران", notes: "" });
    expect(validateFarm(farm).supplierQuotes).toHaveLength(1);
    expect(() => validateFarm({ ...farm, supplierQuotes: [{ ...farm.supplierQuotes[0]!, ingredientId: "missing" }] })).toThrow("ماده خوراک پیشنهاد قیمت پیدا نشد");
    expect(isUntouchedFarm({ ...emptyFarm(), supplierQuotes: [...farm.supplierQuotes] })).toBe(false);
  });
});


describe("veterinary protocol event types", () => { it("supports configurable PGF and follow-up protocol entries", () => { expect(healthKinds).toContain("PGF / پروستاگلاندین"); expect(healthKinds).toContain("پروتکل درمانی"); expect(healthKinds).toContain("پیگیری دامپزشکی"); }); });

describe("daily pen ration consumption", () => {
  it("deducts each ration once per day and preserves the movement reference", () => {
    const farm = emptyFarm();
    farm.pens.push(penSchema.parse({ id: "p1", name: "پرشیر" }));
    farm.ingredients.push(ingredientSchema.parse({ id: "corn", name: "ذرت", category: "اقلام اولیه", stock: 100, stockKnown: true, price: 500 }));
    farm.rations.push(rationSchema.parse({ id: "ration1", name: "جیره پرشیر", penId: "p1", date: "2026-12-20", items: [{ ingredientId: "corn", kg: 30 }] }));
    const next = consumePenRationForDay(farm, "ration1", "2026-12-20");
    expect(next.ingredients[0]?.stock).toBe(70);
    expect(next.stockMovements).toHaveLength(1);
    expect(next.stockMovements[0]?.kind).toBe("مصرف");
    expect(next.stockMovements[0]?.notes).toContain("شناسه جیره: ration1");
    expect(() => consumePenRationForDay(next, "ration1", "2026-12-20")).toThrow("مصرف این جیره برای این تاریخ قبلاً ثبت شده است");
  });
  it("rejects a superseded or future ration", () => {
    const farm = emptyFarm();
    farm.pens.push(penSchema.parse({ id: "p1", name: "پرشیر" }));
    farm.ingredients.push(ingredientSchema.parse({ id: "corn", name: "ذرت", category: "اقلام اولیه", stock: 100, stockKnown: true, price: 500 }));
    farm.rations.push(
      rationSchema.parse({ id: "old", name: "جیره قبلی", penId: "p1", date: "2026-12-19", items: [{ ingredientId: "corn", kg: 20 }] }),
      rationSchema.parse({ id: "current", name: "جیره جدید", penId: "p1", date: "2026-12-20", items: [{ ingredientId: "corn", kg: 30 }] }),
      rationSchema.parse({ id: "future", name: "جیره آینده", penId: "p1", date: "2026-12-22", items: [{ ingredientId: "corn", kg: 40 }] }),
    );
    expect(() => consumePenRationForDay(farm, "old", "2026-12-20")).toThrow("جیره جدیدتری");
    expect(() => consumePenRationForDay(farm, "future", "2026-12-20")).toThrow("تاریخ شروع");
  });
  it("does not partially consume a ration when stock is insufficient", () => {
    const farm = emptyFarm();
    farm.pens.push(penSchema.parse({ id: "p1", name: "پرشیر" }));
    farm.ingredients.push(ingredientSchema.parse({ id: "corn", name: "ذرت", category: "اقلام اولیه", stock: 10, stockKnown: true, price: 500 }));
    farm.rations.push(rationSchema.parse({ id: "ration1", name: "جیره پرشیر", penId: "p1", date: "2026-12-20", items: [{ ingredientId: "corn", kg: 30 }] }));
    expect(() => consumePenRationForDay(farm, "ration1", "2026-12-20")).toThrow("موجودی ذرت کافی نیست");
    expect(farm.ingredients[0]?.stock).toBe(10);
    expect(farm.stockMovements).toHaveLength(0);
  });
});

describe("unknown pen normalization", () => {
  it("creates or reuses the unknown pen for every unassigned cow", () => {
    const farm = emptyFarm();
    farm.cattle.push(cattleSchema.parse({ id: "cow1", tag: "101" }), cattleSchema.parse({ id: "cow2", tag: "102" }));
    const normalized = validateFarm(farm);
    const unknown = normalized.pens.find(p => p.name === "نامشخص");
    expect(unknown).toBeDefined();
    expect(normalized.cattle.every(c => c.penId === unknown?.id)).toBe(true);
    const again = validateFarm(normalized);
    expect(again.pens.filter(p => p.name === "نامشخص")).toHaveLength(1);
  });
});

describe("validated pen transfers", () => {
  it("moves only cows whose pen changes and records each reason", () => {
    const farm = emptyFarm();
    farm.pens.push(penSchema.parse({ id: "p1", name: "بهاربند یک" }), penSchema.parse({ id: "p2", name: "بهاربند دو" }));
    farm.cattle.push(cattleSchema.parse({ id: "cow1", tag: "101", penId: "p1" }), cattleSchema.parse({ id: "cow2", tag: "102", penId: "p2" }));
    const next = transferCattle(farm, ["cow1", "cow2", "cow1"], "p2", "2026-12-20", "تفکیک گروه");
    expect(next.cattle.find(c => c.id === "cow1")?.penId).toBe("p2");
    expect(next.cattle.find(c => c.id === "cow2")?.penId).toBe("p2");
    expect(next.events).toHaveLength(1);
    expect(next.events[0]?.detail).toContain("تفکیک گروه");
  });
  it("sends an empty destination to the named unknown pen instead of creating an unassigned group", () => {
    const farm = emptyFarm();
    farm.pens.push(penSchema.parse({ id: "p1", name: "بهاربند یک" }), penSchema.parse({ id: "unknown", name: "نامشخص" }));
    farm.cattle.push(cattleSchema.parse({ id: "cow1", tag: "101", penId: "p1" }));
    const next = transferCattle(farm, ["cow1"], "", "2026-12-20", "ثبت در گروه نامشخص");
    expect(next.cattle[0]?.penId).toBe("unknown");
    expect(next.events[0]?.detail).toContain("نامشخص");
  });
  it("rejects a no-op move and an unknown destination pen", () => {
    const farm = emptyFarm();
    farm.pens.push(penSchema.parse({ id: "p1", name: "بهاربند یک" }));
    farm.cattle.push(cattleSchema.parse({ id: "cow1", tag: "101", penId: "p1" }));
    expect(() => transferCattle(farm, ["cow1"], "p1", "2026-12-20", "تست")).toThrow("همه دام‌های انتخابی از قبل در همین بهاربند هستند");
    expect(() => transferCattle(farm, ["cow1"], "missing", "2026-12-20", "تست")).toThrow("ابتدا یک بهاربند مقصد بسازید");
  });
});

describe("iPhone reminder calendar export", () => {
  it("exports only upcoming open reminders with valid timestamps, escaped text and CRLF lines", () => {
    const farm = emptyFarm();
    farm.events.push(
      { id: "future", cowId: "", kind: "یادآوری: تست آبستنی", date: "2026-12-20", dueDate: "2026-12-21", detail: "پیگیری, خط اول\nخط دوم; تست", medicine: "", cost: 0, done: false, penId: "", attemptNo: 0, result: "", calfCount: 0, calfStatus: "", amount: 0 },
      { id: "done", cowId: "", kind: "یادآوری: تکمیل‌شده", date: "2026-12-20", dueDate: "2026-12-22", detail: "", medicine: "", cost: 0, done: true, penId: "", attemptNo: 0, result: "", calfCount: 0, calfStatus: "", amount: 0 },
      { id: "past", cowId: "", kind: "یادآوری: گذشته", date: "2026-12-18", dueDate: "2026-12-19", detail: "", medicine: "", cost: 0, done: false, penId: "", attemptNo: 0, result: "", calfCount: 0, calfStatus: "", amount: 0 },
    );
    const calendar = buildReminderCalendar(farm, new Date("2026-12-20T12:30:45.123Z"));
    expect(calendar).toContain("DTSTAMP:20261220T123045Z");
    expect(calendar).toContain("DTSTART:20261221T090000");
    expect(calendar).toContain("DESCRIPTION:پیگیری\\, خط اول\\nخط دوم\\; تست");
    expect(calendar).toContain("\r\n");
    expect(calendar).not.toContain("UID:done@zarefarm");
    expect(calendar).not.toContain("UID:past@zarefarm");
  });
});


describe("undo history limit", () => {
  it("keeps the most recent 30 snapshots", () => {
    const snapshots = Array.from({ length: 35 }, (_, revision) => ({ ...emptyFarm(), revision }));
    const history = snapshots.reduce((stack, snapshot) => pushFarmHistory(stack, snapshot), [] as ReturnType<typeof emptyFarm>[]);
    expect(history).toHaveLength(30);
    expect(history[0]?.revision).toBe(5);
    expect(history.at(-1)?.revision).toBe(34);
  });
});


describe("validated cattle import mapping", () => {
  it("maps selected spreadsheet columns and converts Jalali dates", () => {
    const farm = emptyFarm();
    farm.pens.push(penSchema.parse({ id: "unknown", name: "نامشخص" }));
    const result = mapRows(
      [{ "پلاک دام": " ۲۴۱ ", "جنس": "ماده", "تولد": "۱۴۰۱/۰۱/۰۱", "گروه دام": "پرتولید" }],
      "import-hash",
      { tag: "پلاک دام", sex: "جنس", birthDate: "تولد", group: "گروه دام" },
      farm,
    );
    expect(result.errors).toEqual([]);
    expect(result.cattle).toHaveLength(1);
    expect(result.cattle[0]?.tag).toBe("۲۴۱");
    expect(result.cattle[0]?.sex).toBe("ماده");
    expect(result.cattle[0]?.birthDate).toBe("2022-03-21");
    expect(result.cattle[0]?.group).toBe("پرتولید");
  });

  it("creates the unknown pen during validation when importing into a brand-new empty farm", () => {
    const farm = emptyFarm();
    const result = mapRows([{ tag: "243" }], "first-import", {}, farm);
    expect(result.errors).toEqual([]);
    const normalized = validateFarm({ ...farm, cattle: result.cattle });
    expect(normalized.cattle[0]?.penId).toBe(normalized.pens.find(p => p.name === "نامشخص")?.id);
  });

  it("assigns imported cattle without a pen to the named unknown pen", () => {
    const farm = emptyFarm();
    farm.pens.push(penSchema.parse({ id: "unknown", name: "نامشخص" }));
    const result = mapRows([{ tag: "241" }], "import-without-pen", {}, farm);
    expect(result.errors).toEqual([]);
    expect(result.cattle[0]?.penId).toBe("unknown");
  });

  it("resolves imported pen names as well as pen IDs", () => {
    const farm = emptyFarm();
    farm.pens.push(penSchema.parse({ id: "pen-high", name: "پرشیر" }), penSchema.parse({ id: "unknown", name: "نامشخص" }));
    const result = mapRows([{ tag: "242", penName: "پرشیر" }], "import-pen-name", {}, farm);
    expect(result.errors).toEqual([]);
    expect(result.cattle[0]?.penId).toBe("pen-high");
  });

  it("rejects duplicate tags and unknown pen references without importing rows", () => {
    const farm = emptyFarm();
    farm.pens.push(penSchema.parse({ id: "pen-a", name: "بهاربند الف" }));
    farm.cattle.push(cattleSchema.parse({ id: "existing-cow", tag: "100", penId: "pen-a" }));
    const result = mapRows(
      [
        { tag: "100", penId: "pen-a" },
        { tag: "101", penId: "missing-pen" },
      ],
      "another-hash",
      {},
      farm,
    );
    expect(result.cattle).toHaveLength(0);
    expect(result.errors).toHaveLength(2);
    expect(result.errors[0]).toContain("پلاک یا شناسه تکراری");
    expect(result.errors[1]).toContain("بهاربند missing-pen موجود نیست");
  });
});


describe("daily pen ration consumption", () => {
  it("deducts each ingredient once and records the actual daily movement", () => {
    const farm = emptyFarm();
    farm.pens.push(penSchema.parse({ id: "p1", name: "پرشیر" }));
    farm.ingredients.push({ id: "corn", name: "ذرت", category: "اقلام اولیه", stock: 10, stockKnown: true, price: 100 });
    farm.ingredients.push({ id: "soy", name: "سویا", category: "اقلام اولیه", stock: 8,stockKnown: true, price: 200 });
    farm.rations.push(rationSchema.parse({ id: "ration1", name: "جیره پرشیر", penId: "p1", date: "2026-12-20", items: [{ ingredientId: "corn", kg: 2 }, { ingredientId: "soy", kg: 1 }] }));
    const next = consumePenRationForDay(farm, "ration1", "2026-12-20");
    expect(next.ingredients.find(i => i.id === "corn")?.stock).toBe(8);
    expect(next.ingredients.find(i => i.id === "soy")?.stock).toBe(7);
    expect(next.stockMovements).toHaveLength(2);
    expect(next.stockMovements.every(m => m.kind === "مصرف" && m.notes.includes("شناسه جیره: ration1"))).toBe(true);
    expect(() => consumePenRationForDay(next, "ration1", "2026-12-20")).toThrow("قبلاً ثبت شده");
    const renamed = { ...next, rations: next.rations.map(r => ({ ...r, id: "ration2" })) };
    expect(() => consumePenRationForDay(renamed, "ration2", "2026-12-20")).toThrow("قبلاً ثبت شده");
  });
  it("does not partially deduct a ration when any ingredient stock is insufficient", () => {
    const farm = emptyFarm();
    farm.pens.push(penSchema.parse({ id: "p1", name: "پرشیر" }));
    farm.ingredients.push({ id: "corn", name: "ذرت", category: "اقلام اولیه", stock: 1, stockKnown: true, price: 100 });
    farm.rations.push(rationSchema.parse({ id: "ration1", name: "جیره پرشیر", penId: "p1", date: "2026-12-20", items: [{ ingredientId: "corn", kg: 2 }] }));
    expect(() => consumePenRationForDay(farm, "ration1", "2026-12-20")).toThrow("موجودی ذرت کافی نیست");
    expect(farm.ingredients[0]?.stock).toBe(1);
    expect(farm.stockMovements).toHaveLength(0);
  });
});
