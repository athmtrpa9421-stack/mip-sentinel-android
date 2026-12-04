import type { LawCompendiumItem, LegalSourceEntry } from '../types.ts';

export const CITIZENSHIP_GUIDE_AI_NOTE = {
	title: "နိုင်ငံသား စိစစ်ရေးနှင့် ဥပဒေ အကိုးအကား AI လမ်းညွှန်",
	titleEn: "Citizenship Scrutiny & Legal Compendium AI Guide",
	subtitle: "၁၈၆၄ ခုနှစ်မှ ၂၀၂၆ ခုနှစ်အထိ မြန်မာနိုင်ငံ ဝင်ရောက်နေထိုင်မှု၊ နိုင်ငံသားနှင့် ကူးလက်မှတ် ဥပဒေများကို စနစ်တကျ မေးမြန်းစစ်ဆေးနိုင်ပါသည်။",
	subtitleEn: "Query immigration, citizenship, and passport laws from 1864 to 2026 with verified public compendium records.",
	disclaimer: "သတိပြုရန် — ဤအချက်အလက်များသည် လူဝင်မှုကြီးကြပ်ရေးနှင့် ပြည်သူ့အင်အားဝန်ကြီးဌာန၏ တရားဝင် ထုတ်ပြန်ချက်များနှင့် ရုံးချုပ်လမ်းညွှန်ချက်များကို အခြေခံထားပြီး အမှုစစ်ဆေးရာတွင် အကိုးအကားအဖြစ် အသုံးပြုရန် ဖြစ်ပါသည်။",
	disclaimerEn: "Notice: Based on public Ministry compendiums and statutory statutes to assist staff in case verification."
};
export const COMPENDIUM_SOURCES = [
	["MIP Portal", "https://www.mip.gov.mm"],
	["DOP Census", "https://www.dop.gov.mm"],
	["MOI Notices", "https://www.moi.gov.mm"],
	["NDSC Announcements", "https://presoffministry.gov.mm"],
	["eVisa Portal", "https://evisa.moip.gov.mm/"],
	["eStay Portal", "https://estay.moip.gov.mm/"]
];
export const LEGAL_TERMS_GLOSSARY: [string, string][] = [
	["နိုင်ငံသား (Citizen)", "၁၉၈၂ နိုင်ငံသားဥပဒေ ပုဒ်မ ၃ အရ အများပြည်သူတို့နှင့်အညီ နိုင်ငံသားဖြစ်ခွင့်ရှိသူ။"],
	["ဧည့်နိုင်ငံသား (Associate Citizen)", "၁၉၈၂ ဥပဒေအရ နိုင်ငံသားပြုခွင့် လျှောက်ထားရရှိသူ သို့မဟုတ် ဥပဒေပြဋ္ဌာန်းချက်အရ သတ်မှတ်ခံရသူ။"],
	["နိုင်ငံသားပြုခွင့် (Naturalized Citizen)", "နိုင်ငံတော်တွင် တရားဝင် နေထိုင်ကာ သတ်မှတ်ချက်များနှင့်အညီ နိုင်ငံသားအဖြစ် ခံယူခွင့်ပြုခံရသူ။"],
	["ပုံစံ ၆၆/၆ (Form 66/6)", "အိမ်ထောင်စုလူဦးရေစာရင်း မူရင်းမှတ်တမ်းစာအုပ်ဖြစ်ပြီး နေထိုင်သူများ မှတ်ပုံတင်ရေး အက်ဥပဒေအရ ထိန်းသိမ်းသည်။"],
	["ပုံစံ ၁၀ (Form 10)", "အိမ်ထောင်စုစာရင်း ပြောင်းဝင်/ပြောင်းထွက် တရားဝင် အကြောင်းကြားစာလွှာ။"],
	["UID (Unique ID)", "နိုင်ငံတစ်ဝန်း ကိုယ်ရေးအချက်အလက်နှင့် ဇီဝအချက်အလက် (Biometric) ကို တစ်မူထူးခြားစွာ မှတ်ပုံတင်သည့် စနစ်။"],
	["ပုဒ်မ ၃၂ (Section 32)", "၂၀၂၆ နိုင်ငံကူးလက်မှတ်ဥပဒေအရ နိုင်ငံကူးလက်မှတ် ထုတ်ပေးရန် ကန့်သတ်တားမြစ်ထားသော အခြေအနေများ။"]
];
export const OFFICIAL_SOURCES: LegalSourceEntry[] = [
	{
		title: "Myanmar Citizenship Law (1982)",
		titleMy: "၁၉၈၂ ခုနှစ် မြန်မာနိုင်ငံသား ဥပဒေ",
		kind: "Statute / ပြည်ထောင်စုဥပဒေ",
		kindMy: "ပြည်သူ့လွှတ်တော် ဥပဒေအမှတ် ၄/၁၉၈၂",
		date: "1982-10-15",
		dateMy: "၁၅ အောက်တိုဘာ ၁၉၈၂",
		url: "https://www.mlis.gov.mm",
		note: "Primary legal basis for citizenship scrutiny in Myanmar.",
		noteMy: "နိုင်ငံသား၊ ဧည့်နိုင်ငံသားနှင့် နိုင်ငံသားပြုခွင့် သတ်မှတ်ချက်များ၏ မူလဥပဒေ။"
	},
	{
		title: "Myanmar Passport Law (Law No. 19/2026)",
		titleMy: "၂၀၂၆ ခုနှစ် မြန်မာနိုင်ငံကူးလက်မှတ် ဥပဒေ (ဥပဒေအမှတ် ၁၉/၂၀၂၆)",
		kind: "New Statute / ဥပဒေသစ်",
		kindMy: "ကာကွယ်ရေးနှင့် လုံခြုံရေးကောင်စီ ဥပဒေအမှတ် ၁၉/၂၀၂၆",
		date: "2026-01-20",
		dateMy: "၂၀ ဇန်နဝါရီ ၂၀၂၆",
		url: "https://www.moi.gov.mm",
		note: "Governs issuance, inspection, renewal, and Section 32 restrictions on passports.",
		noteMy: "နိုင်ငံကူးလက်မှတ် ထုတ်ပေးခြင်း၊ ပုဒ်မ ၇ စစ်ဆေးခြင်းနှင့် ပုဒ်မ ၃၂ ကန့်သတ်ချက်များ။"
	},
	{
		title: "Registration of Residents of Burma Act (1949)",
		titleMy: "နေထိုင်သူများ မှတ်ပုံတင်ရေး အက်ဥပဒေ (၁၉၄၉)",
		kind: "Act / အက်ဥပဒေ",
		kindMy: "၁၉၄၉ ခုနှစ် အက်ဥပဒေ အမှတ် ၂၆",
		date: "1949-05-02",
		dateMy: "၂ မေ ၁၉၄၉",
		url: "https://www.mlis.gov.mm",
		note: "Governs Form 66/6 household registration and identity registry ledgers.",
		noteMy: "ပုံစံ ၆၆/၆ အိမ်ထောင်စုစာရင်းနှင့် မြို့နယ်မော်ကွန်းစာအုပ် ထိန်းသိမ်းခြင်း မူလဥပဒေ။"
	},
	{
		title: "Burma Immigration (Emergency Provisions) Act (1947)",
		titleMy: "မြန်မာနိုင်ငံအတွင်းသို့ ဝင်ရောက်နေထိုင်သူများ (အရေးပေါ်ပြဋ္ဌာန်းချက်များ) အက်ဥပဒေ (၁၉၄၇)",
		kind: "Act / အက်ဥပဒေ",
		kindMy: "၁၉၄၇ ခုနှစ် အက်ဥပဒေ အမှတ် ၃၁",
		date: "1947-06-14",
		dateMy: "၁၄ ဇွန် ၁၉၄၇",
		url: "https://www.mlis.gov.mm",
		note: "Entry-exit inspection and border scrutiny foundation.",
		noteMy: "နယ်စပ်နှင့် လေဆိပ် ဝင်ထွက်စစ်ဆေးရေး မူလအက်ဥပဒေ။"
	},
	{
		title: "Foreigners Act (1940)",
		titleMy: "နိုင်ငံခြားသားများ အက်ဥပဒေ (၁၉၄၀)",
		kind: "Act / အက်ဥပဒေ",
		kindMy: "၁၉၄၀ ခုနှစ် အက်ဥပဒေ",
		date: "1940-08-01",
		dateMy: "၁ ဩဂုတ် ၁၉၄၀",
		url: "https://www.mlis.gov.mm",
		note: "Governs foreign national registration, lodging notices, and stay permits.",
		noteMy: "နိုင်ငံခြားသား မှတ်ပုံတင်ခြင်း၊ ပုံစံ C တည်းခိုမှုအကြောင်းကြားခြင်းနှင့် နေထိုင်ခွင့်။"
	},
	{
		title: "2024 Population and Housing Census Final Union Report",
		titleMy: "၂၀၂၄ ခုနှစ် ပြည်လုံးကျွတ် သန်းခေါင်စာရင်း ပင်မအစီရင်ခံစာ",
		kind: "Census Report / သန်းခေါင်စာရင်း",
		kindMy: "ပြည်သူ့အင်အားဦးစီးဌာန ထုတ်ပြန်ချက်",
		date: "2025-12-15",
		dateMy: "ဒီဇင်ဘာ ၂၀၂၅",
		url: "https://www.dop.gov.mm",
		note: "Official population statistics (51,375,327 total count).",
		noteMy: "တရားဝင် စုစုပေါင်း လူဦးရေ ၅၁.၃ သန်းကျော် အတည်ပြုစာရင်းဇယား။"
	}
];
export const LAWS_COMPENDIUM: LawCompendiumItem[] = [
	{
		index: 0,
		category: "cit",
		year: 1982,
		title: "Myanmar Citizenship Law (Pyithu Hluttaw Law No. 4/1982)",
		titleMy: "မြန်မာနိုင်ငံသား ဥပဒေ (၁၉၈၂)",
		status: "chk",
		summaryMy: "၁၉၈၂ ခုနှစ် အောက်တိုဘာ ၁၅ ရက်တွင် ပြဋ္ဌာန်းခဲ့ပြီး နိုင်ငံသား၊ ဧည့်နိုင်ငံသားနှင့် နိုင်ငံသားပြုခွင့်ဟူ၍ ၃ မျိုး ခွဲခြားသတ်မှတ်ထားသည်။ ပုဒ်မ ၃ တွင် တိုင်းရင်းသားမျိုးနွယ်စုများ၏ မွေးရာပါနိုင်ငံသားဖြစ်မှုကို ဖော်ပြထားသည်။",
		sourceIndices: [0]
	},
	{
		index: 1,
		category: "cit",
		year: 1983,
		title: "Myanmar Citizenship Rules (1983)",
		titleMy: "မြန်မာနိုင်ငံသား နည်းဥပဒေများ (၁၉၈၃)",
		status: "chk",
		summaryMy: "၁၉၈၂ နိုင်ငံသားဥပဒေကို အကောင်အထည်ဖော်ရန် ပြဋ္ဌာန်းခဲ့ပြီး နိုင်ငံသားစိစစ်ရေးကတ် လျှောက်ထားမှု၊ စုံစမ်းစစ်ဆေးမှုနှင့် လျှောက်လွှာပုံစံများကို အသေးစိတ် သတ်မှတ်ထားသည်။",
		sourceIndices: [0]
	},
	{
		index: 2,
		category: "pas",
		year: 2026,
		title: "Myanmar Passport Law (NDSC Law No. 19/2026)",
		titleMy: "မြန်မာနိုင်ငံကူးလက်မှတ် ဥပဒေ (၂၀၂၆)",
		status: "new",
		summaryMy: "၂၀၂၆ ခုနှစ် ဇန်နဝါရီ ၂၀ ရက်တွင် ပြဋ္ဌာန်းခဲ့သော နိုင်ငံကူးလက်မှတ်ဥပဒေသစ်။ ပုဒ်မ ၇ တွင် အထောက်အထားစိစစ်ခြင်းနှင့် ပုဒ်မ ၃၂ တွင် နိုင်ငံကူးလက်မှတ် ထုတ်ပေးရန် ကန့်သတ်ခြင်း၊ သိမ်းယူခြင်း အခြေအနေများကို ပြဋ္ဌာန်းထားသည်။",
		sourceIndices: [1]
	},
	{
		index: 3,
		category: "res",
		year: 1949,
		title: "Registration of Residents of Burma Act (1949)",
		titleMy: "နေထိုင်သူများ မှတ်ပုံတင်ရေး အက်ဥပဒေ (၁၉၄၉)",
		status: "chk",
		summaryMy: "ပြည်ထောင်စုအတွင်း နေထိုင်သူများအား မှတ်ပုံတင်ခြင်းနှင့် အိမ်ထောင်စုလူဦးရေစာရင်း (Form 66/6) စနစ်၏ မူလဥပဒေခံယူချက်။",
		sourceIndices: [2]
	},
	{
		index: 4,
		category: "res",
		year: 1951,
		title: "Registration of Residents of Burma Rules (1951)",
		titleMy: "နေထိုင်သူများ မှတ်ပုံတင်ရေး နည်းဥပဒေများ (၁၉၅၁)",
		status: "chk",
		summaryMy: "ပုံစံ ၆၆/၆ အိမ်ထောင်စုစာရင်း ရေးသွင်းခြင်း၊ ပုံစံ ၁၀ ဖြင့် ပြောင်းရွှေ့ခြင်းဆိုင်ရာ စည်းမျဉ်းများ။",
		sourceIndices: [2]
	},
	{
		index: 5,
		category: "frn",
		year: 1940,
		title: "Foreigners Act (1940)",
		titleMy: "နိုင်ငံခြားသားများ အက်ဥပဒေ (၁၉၄၀)",
		status: "chk",
		summaryMy: "နိုင်ငံခြားသားများ မှတ်ပုံတင်ခြင်း (FRC)၊ ပြည်တွင်းနေထိုင်ခွင့်နှင့် တည်းခိုမှုအကြောင်းကြားစာ (Form C) စနစ်၏ အခြေခံဥပဒေ။",
		sourceIndices: [4]
	},
	{
		index: 6,
		category: "frn",
		year: 1947,
		title: "Burma Immigration (Emergency Provisions) Act (1947)",
		titleMy: "မြန်မာနိုင်ငံအတွင်းသို့ ဝင်ရောက်နေထိုင်သူများ အက်ဥပဒေ (၁၉၄၇)",
		status: "chk",
		summaryMy: "ပြည်ပမှ တရားဝင်/တရားမဝင် ဝင်ရောက်လာသူများကို စစ်ဆေးထိန်းချုပ်ခြင်းနှင့် နယ်စပ်/လေဆိပ် စစ်ဆေးရေးဂိတ်များ၏ လုပ်ပိုင်ခွင့်။",
		sourceIndices: [3]
	},
	{
		index: 7,
		category: "rel",
		year: 2024,
		title: "Population and Housing Census Law & 2024 Census Directives",
		titleMy: "လူဦးရေနှင့် အိမ်အကြောင်းအရာ သန်းခေါင်စာရင်း ဥပဒေ (၂၀၁၃) နှင့် ၂၀၂၄ စာရင်းကောက်ယူမှု",
		status: "chk",
		summaryMy: "သန်းခေါင်စာရင်း ကောက်ယူခြင်းဆိုင်ရာ ဥပဒေပြဋ္ဌာန်းချက်များနှင့် ၂၀၂၄ ခုနှစ် အောက်တိုဘာလတွင် ကောက်ယူခဲ့သော ပြည်လုံးကျွတ်သန်းခေါင်စာရင်း။",
		sourceIndices: [5]
	}
];