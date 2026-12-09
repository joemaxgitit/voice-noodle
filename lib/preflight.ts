/*
  Preflight trainer (sales): five fictional practice clients, worked entirely
  here (the real CRM can't hold a mock client's minimum payments): the Main and
  Budget tabs, the Bolton quote, the credit report, a practice Debt / Creditors
  tab, then the Special Notes and preflight numbers. Answers are checked on the
  server against lib/preflightKey.ts, which never reaches the browser.
  Rows: [debt name, type, whose, account #, push, balance, payment, credit limit],
  as the CRM starts them -- mistakes planted on purpose.
*/
export type CrmRow = [string, string, string, string, "Yes" | "No", number, number, number];
export type PreflightProfile = {
  address: string; dob: string; phone: string; email: string; ssn_last4: string; fico: number;
  employer: string; title: string; status: string; tenure: string; income: string; other_income: string; housing: string; housing_pay: string; residency: string;
};
/** profile = the CRM's Main and Budget tabs; bolton = the real quote from the Bolton tab. */
export type PreflightClient = { no: number; name: string; city: string; age: number; crm_id: string; profile: PreflightProfile; bolton: { payment: number; term: number }; rows: CrmRow[] };

/** The numbers a rep fills in, in Special Notes order. */
export const NUMBER_FIELDS: { key: string; label: string; money?: boolean }[] = [
  { key: "true_total", label: "True unsecured total", money: true },
  { key: "true_payment", label: "True unsecured payment", money: true },
  { key: "program_cost", label: "Bolton program cost", money: true },
  { key: "accts", label: "Accts" },
  { key: "balance", label: "Balance", money: true },
  { key: "minimum", label: "Minimum", money: true },
  { key: "ytp", label: "YTP (years)" },
  { key: "dn", label: "DN", money: true },
  { key: "savings_monthly", label: "Monthly savings (per month)", money: true },
  { key: "savings_total", label: "Monthly savings (x term)", money: true },
  { key: "program_savings", label: "Program savings", money: true },
  { key: "two_pct", label: "2%", money: true },
];

export const PREFLIGHT_CLIENTS: PreflightClient[] = [
 {
  "no": 1,
  "name": "Marcus Webb",
  "city": "Columbus, OH",
  "age": 44,
  "crm_id": "000001",
  "rows": [
   [
    "ROCKET MORTGAGE",
    "Mortgage",
    "Joint",
    "3401188275",
    "No",
    168400,
    1412,
    0
   ],
   [
    "SCIOTO VALLEY FCU",
    "AutoLoan",
    "Co-Signer",
    "00271884A02",
    "No",
    13260,
    371,
    0
   ],
   [
    "SCIOTO VALLEY FCU",
    "CreditCard",
    "Individual",
    "4310220877164409",
    "Yes",
    1605,
    50,
    1700
   ],
   [
    "DISCOVER PERSONAL LN",
    "InstallmentLoan",
    "Individual",
    "7781203394",
    "Yes",
    3695,
    130,
    0
   ],
   [
    "JPMCB CARD",
    "CreditCard",
    "Individual",
    "414720884410",
    "Yes",
    2495,
    90,
    3000
   ],
   [
    "CITI CARDS",
    "CreditCard",
    "Individual",
    "542418669021",
    "Yes",
    1455,
    45,
    2000
   ],
   [
    "BUCKEYE STATE CU",
    "CreditCard",
    "Individual",
    "4128440019936620",
    "Yes",
    1305,
    40,
    1400
   ],
   [
    "CBNA/HOME DEPOT",
    "CreditCard",
    "Individual",
    "603532017742",
    "Yes",
    1035,
    30,
    1200
   ],
   [
    "BUCKEYE STATE CU",
    "CreditCard",
    "Individual",
    "5280331147720085",
    "Yes",
    730,
    25,
    800
   ],
   [
    "CAPITAL ONE",
    "CreditCard",
    "Individual",
    "517805661183",
    "Yes",
    655,
    25,
    700
   ],
   [
    "SYNCB/PPC",
    "CreditCard",
    "Individual",
    "604411220367",
    "Yes",
    410,
    25,
    500
   ],
   [
    "AFFIRM INC",
    "InstallmentLoan",
    "Individual",
    "AF00398817",
    "Yes",
    210,
    25,
    0
   ],
   [
    "KOHLS/CAPONE",
    "CreditCard",
    "Individual",
    "639305118803",
    "Yes",
    86,
    25,
    800
   ],
   [
    "SYNCB/OLD NAVY",
    "CreditCard",
    "Individual",
    "601859774302",
    "No",
    0,
    0,
    1000
   ],
   [
    "CBNA/BEST BUY",
    "CreditCard",
    "Individual",
    "702107744190",
    "Yes",
    580,
    25,
    800
   ],
   [
    "AMERICAN HONDA FIN",
    "AutoLoan",
    "Joint",
    "88204417731",
    "No",
    0,
    0,
    0
   ],
   [
    "AMEX",
    "CreditCard",
    "Individual",
    "349911204478",
    "No",
    0,
    0,
    3000
   ],
   [
    "SYNCB/AMAZON",
    "CreditCard",
    "Individual",
    "604578330125",
    "No",
    0,
    0,
    1500
   ],
   [
    "CREDIT COLL SVCS",
    "Collection",
    "Individual",
    "CCS4418220",
    "Yes",
    820,
    0,
    0
   ],
   [
    "MED BUSINESS BUREAU",
    "Collection",
    "Individual",
    "MBB77104162",
    "Yes",
    820,
    0,
    0
   ],
   [
    "OHIO RECEIVABLES",
    "Collection",
    "Individual",
    "OR5501877",
    "No",
    88,
    0,
    0
   ],
   [
    "OHIO RECEIVABLES",
    "Collection",
    "Individual",
    "OR5501878",
    "No",
    45,
    0,
    0
   ],
   [
    "SPEEDY CASH",
    "InstallmentLoan",
    "Individual",
    "SC00841177",
    "No",
    245,
    0,
    0
   ],
   [
    "MERRICK BANK",
    "CreditCard",
    "Individual",
    "412065117094",
    "Yes",
    730,
    0,
    800
   ],
   [
    "LVNVFUNDG",
    "Collection",
    "Individual",
    "4447962210338851",
    "Yes",
    625,
    0,
    0
   ],
   [
    "CREDIT ONE BANK",
    "CreditCard",
    "Individual",
    "444796221033",
    "No",
    0,
    0,
    1500
   ],
   [
    "PORTFOLIO RECOV",
    "Collection",
    "Individual",
    "PR11873360",
    "Yes",
    365,
    0,
    0
   ]
  ],
  "profile": {
   "address": "6127 Stone Haven Dr, Columbus, OH 43229",
   "dob": "03-22-1982",
   "phone": "614-555-0142",
   "email": "mwebb82@example.com",
   "ssn_last4": "2286",
   "fico": 541,
   "employer": "DoorDash",
   "title": "Driver",
   "status": "Self-employed / gig",
   "tenure": "1 yr 5 mo",
   "income": "$2,900",
   "other_income": "$1,800 (spouse)",
   "housing": "Own",
   "housing_pay": "$1,240",
   "residency": "U.S. Citizen"
  },
  "bolton": {
   "payment": 314.39,
   "term": 24
  }
 },
 {
  "no": 2,
  "name": "Guadalupe Martinez",
  "city": "Phoenix, AZ",
  "age": 33,
  "crm_id": "000002",
  "rows": [
   [
    "DESERT VISTA CU",
    "AutoLoan",
    "Individual",
    "0091877245A01",
    "No",
    21300,
    512,
    0
   ],
   [
    "DESERT VISTA CU",
    "CreditCard",
    "Individual",
    "4417336028815547",
    "Yes",
    1370,
    40,
    1400
   ],
   [
    "UPGRADE INC",
    "InstallmentLoan",
    "Individual",
    "UPG40177283",
    "Yes",
    2385,
    105,
    0
   ],
   [
    "AVANT/WEBBANK",
    "InstallmentLoan",
    "Individual",
    "AV2108833619",
    "Yes",
    1715,
    85,
    0
   ],
   [
    "SYNCB/CARE CREDIT",
    "CreditCard",
    "Individual",
    "604419887245",
    "Yes",
    1230,
    35,
    1300
   ],
   [
    "MISSION LANE",
    "CreditCard",
    "Individual",
    "4232770018493321",
    "Yes",
    1060,
    35,
    1100
   ],
   [
    "CAPITAL ONE",
    "CreditCard",
    "Individual",
    "517805992071",
    "Yes",
    985,
    30,
    1100
   ],
   [
    "DISCOVER BANK",
    "CreditCard",
    "Individual",
    "601100552218",
    "Yes",
    705,
    25,
    800
   ],
   [
    "MERCURY/FB&T",
    "CreditCard",
    "Individual",
    "5249810077416620",
    "Yes",
    535,
    25,
    600
   ],
   [
    "AFFIRM INC",
    "InstallmentLoan",
    "Individual",
    "AF01177204",
    "Yes",
    405,
    35,
    0
   ],
   [
    "AFFIRM INC",
    "InstallmentLoan",
    "Individual",
    "AF01177239",
    "Yes",
    250,
    25,
    0
   ],
   [
    "BARCLAYS BANK DE",
    "CreditCard",
    "Individual",
    "000264990184",
    "Yes",
    2015,
    60,
    3600
   ],
   [
    "SELF/LEAD BANK",
    "InstallmentLoan",
    "Individual",
    "SLF0098124",
    "Yes",
    380,
    25,
    0
   ],
   [
    "STRIDE/CHIME",
    "CreditCard",
    "Individual",
    "CHM772016648",
    "Yes",
    210,
    0,
    0
   ],
   [
    "CAPITAL ONE",
    "CreditCard",
    "Individual",
    "517805110934",
    "No",
    410,
    25,
    500
   ],
   [
    "SYNCB/WALMART",
    "CreditCard",
    "Individual",
    "603220551147",
    "No",
    0,
    0,
    1200
   ],
   [
    "CREDIT ONE BANK",
    "CreditCard",
    "Individual",
    "444796447102",
    "No",
    0,
    0,
    500
   ],
   [
    "SYNCB/AMAZON",
    "CreditCard",
    "Individual",
    "604578002217",
    "No",
    0,
    0,
    2000
   ],
   [
    "DEPT OF ED/AIDV",
    "Educational",
    "Individual",
    "91533410177E00110000",
    "No",
    9840,
    0,
    0
   ],
   [
    "DEPT OF ED/AIDV",
    "Educational",
    "Individual",
    "91533410177E00120000",
    "No",
    6220,
    0,
    0
   ],
   [
    "PERFORMANT FIN",
    "Collection",
    "Individual",
    "PFC80044193",
    "Yes",
    16060,
    0,
    0
   ],
   [
    "LVNVFUNDG",
    "Collection",
    "Individual",
    "4447960183372209",
    "Yes",
    740,
    0,
    0
   ],
   [
    "CONVERGENT OUTSRC",
    "Collection",
    "Individual",
    "CVG1188720",
    "Yes",
    435,
    0,
    0
   ],
   [
    "MIDLANDCRE",
    "Collection",
    "Individual",
    "321998104",
    "Yes",
    74,
    0,
    0
   ],
   [
    "PORTFOLIO RECOV",
    "Collection",
    "Individual",
    "PR11550918",
    "No",
    340,
    0,
    0
   ]
  ],
  "profile": {
   "address": "8820 W Campbell Ave Apt 2104, Phoenix, AZ 85037",
   "dob": "11-03-1993",
   "phone": "602-555-0163",
   "email": "lupe.ortiz93@example.com",
   "ssn_last4": "7731",
   "fico": 588,
   "employer": "Banner Health",
   "title": "Patient Access Rep",
   "status": "Full-time",
   "tenure": "1 yr 4 mo",
   "income": "$3,150",
   "other_income": "$0",
   "housing": "Rent",
   "housing_pay": "$1,395",
   "residency": "U.S. Citizen"
  },
  "bolton": {
   "payment": 276.5,
   "term": 24
  }
 },
 {
  "no": 3,
  "name": "Kimberly Osei",
  "city": "Tampa, FL",
  "age": 52,
  "crm_id": "000003",
  "rows": [
   [
    "SUNCOAST CU",
    "Mortgage",
    "Individual",
    "0077120944M01",
    "No",
    186200,
    1520,
    0
   ],
   [
    "SUNCOAST CU",
    "CreditCard",
    "Individual",
    "4417880093120746",
    "Yes",
    1535,
    45,
    1600
   ],
   [
    "BARCLAYS BANK DE",
    "CreditCard",
    "Individual",
    "000264550882",
    "Yes",
    2285,
    70,
    2400
   ],
   [
    "DISCOVER BANK",
    "CreditCard",
    "Individual",
    "601100338140",
    "Yes",
    2095,
    65,
    2100
   ],
   [
    "LENDMARK FIN",
    "InstallmentLoan",
    "Individual",
    "LMF2207718",
    "Yes",
    1890,
    85,
    0
   ],
   [
    "CITI CARDS",
    "CreditCard",
    "Individual",
    "542418774410",
    "Yes",
    1265,
    40,
    1400
   ],
   [
    "ONEMAIN",
    "InstallmentLoan",
    "Individual",
    "3308441902",
    "Yes",
    1190,
    50,
    0
   ],
   [
    "SYNCB/AMAZON",
    "CreditCard",
    "Individual",
    "604578661294",
    "Yes",
    1160,
    35,
    1200
   ],
   [
    "SYNCB/PPC",
    "CreditCard",
    "Individual",
    "604411550439",
    "Yes",
    340,
    25,
    400
   ],
   [
    "WELLS FARGO CARD",
    "CreditCard",
    "Individual",
    "446542119305",
    "No",
    875,
    25,
    900
   ],
   [
    "JPMCB CARD",
    "CreditCard",
    "Individual",
    "414720017723",
    "No",
    0,
    0,
    6000
   ],
   [
    "CAPITAL ONE",
    "CreditCard",
    "Individual",
    "517805007718",
    "No",
    0,
    0,
    2500
   ],
   [
    "AMEX",
    "CreditCard",
    "Individual",
    "379877102244",
    "Yes",
    4830,
    0,
    4500
   ],
   [
    "CAPITAL ONE SPARK",
    "CreditCard",
    "Individual",
    "552433019977",
    "No",
    1315,
    0,
    1500
   ],
   [
    "WESTLAKE FINANCIAL",
    "AutoLoan",
    "Individual",
    "WLF88104471",
    "No",
    2680,
    0,
    0
   ],
   [
    "JEFFERSONCAPITAL",
    "Collection",
    "Individual",
    "3747331096",
    "Yes",
    485,
    0,
    0
   ],
   [
    "ENHANCED RECOVERY",
    "Collection",
    "Individual",
    "ERC71100246",
    "Yes",
    79,
    0,
    0
   ],
   [
    "MIDLANDCRE",
    "Collection",
    "Individual",
    "322410983",
    "Yes",
    700,
    0,
    0
   ]
  ],
  "profile": {
   "address": "9014 N Highland Ave, Tampa, FL 33604",
   "dob": "09-14-1974",
   "phone": "813-555-0129",
   "email": "kim@oseicleaning.example.com",
   "ssn_last4": "8162",
   "fico": 512,
   "employer": "Hillsborough Co Schools",
   "title": "Custodian",
   "status": "Full-time",
   "tenure": "0 yr 5 mo",
   "income": "$2,450",
   "other_income": "$0",
   "housing": "Own",
   "housing_pay": "$1,520",
   "residency": "U.S. Citizen"
  },
  "bolton": {
   "payment": 425.23,
   "term": 24
  }
 },
 {
  "no": 4,
  "name": "Denise Pratt",
  "city": "Round Rock, TX",
  "age": 55,
  "crm_id": "000004",
  "rows": [
   [
    "JEFFERSNCP",
    "Collection",
    "Individual",
    "3747281190",
    "Yes",
    1140,
    0,
    0
   ],
   [
    "SYNCB/LOWES",
    "CreditCard",
    "Individual",
    "798142201163",
    "Yes",
    1140,
    0,
    2500
   ],
   [
    "MERRICK BNK",
    "CreditCard",
    "Individual",
    "412065993318",
    "Yes",
    1612,
    0,
    1350
   ],
   [
    "PORTFOLIO",
    "Collection",
    "Individual",
    "PR10933827",
    "No",
    1284,
    0,
    0
   ],
   [
    "MIDLANDCRE",
    "Collection",
    "Individual",
    "321447720",
    "No",
    846,
    0,
    0
   ],
   [
    "LONGHORN FCU",
    "InstallmentLoan",
    "Individual",
    "00418827331L01",
    "No",
    16240,
    438,
    0
   ],
   [
    "LONGHORN FCU1",
    "CreditCard",
    "Individual",
    "4417220018839204",
    "Yes",
    6180,
    186,
    6500
   ],
   [
    "DISCOVER",
    "CreditCard",
    "Individual",
    "601100734418",
    "Yes",
    2245,
    85,
    3000
   ],
   [
    "UPSTART",
    "InstallmentLoan",
    "Individual",
    "UP7742910385",
    "Yes",
    2960,
    118,
    0
   ],
   [
    "CITI",
    "CreditCard",
    "Joint",
    "542418833107",
    "Yes",
    5120,
    154,
    5500
   ],
   [
    "ONEMAIN",
    "InstallmentLoan",
    "Individual",
    "3308812274",
    "No",
    5140,
    205,
    0
   ],
   [
    "MARINER FIN",
    "InstallmentLoan",
    "Individual",
    "1150664820",
    "Yes",
    4315,
    214,
    0
   ],
   [
    "BLUEBONNET",
    "CreditCard",
    "Individual",
    "4128660031527740",
    "Yes",
    1710,
    52,
    2000
   ],
   [
    "JPMCB CARD",
    "CreditCard",
    "Individual",
    "414720091168",
    "Yes",
    3480,
    90,
    12000
   ],
   [
    "CAP ONE",
    "CreditCard",
    "Individual",
    "517805774412",
    "Yes",
    1940,
    65,
    2000
   ],
   [
    "SYNCB/AMAZON",
    "CreditCard",
    "Individual",
    "604578214496",
    "Yes",
    1310,
    45,
    1500
   ],
   [
    "BLUEBONNET1",
    "CreditCard",
    "Individual",
    "5280442216093318",
    "No",
    1865,
    60,
    2000
   ],
   [
    "TBOM/MILESTN",
    "CreditCard",
    "Individual",
    "5235601447793",
    "Yes",
    655,
    40,
    700
   ],
   [
    "SYNCB/PPC",
    "CreditCard",
    "Individual",
    "604411897320",
    "Yes",
    64,
    25,
    1000
   ],
   [
    "AMEX",
    "CreditCard",
    "Individual",
    "349911820044",
    "No",
    0,
    0,
    2000
   ],
   [
    "NELNET",
    "Educational",
    "Individual",
    "90004417118320",
    "No",
    18450,
    0,
    0
   ],
   [
    "BARCLAYS",
    "CreditCard",
    "Individual",
    "000264418873",
    "No",
    1385,
    45,
    1500
   ],
   [
    "WELLS FARGO",
    "CreditCard",
    "Individual",
    "446542007731",
    "No",
    1140,
    40,
    2000
   ],
   [
    "LVNVFUNDG",
    "Collection",
    "Individual",
    "4447961183327012",
    "Yes",
    768,
    0,
    0
   ],
   [
    "CREDIT ONE",
    "CreditCard",
    "Individual",
    "444796118332",
    "No",
    0,
    0,
    1000
   ],
   [
    "MEDCOLL",
    "Collection",
    "Individual",
    "MC20044718",
    "Yes",
    615,
    0,
    0
   ],
   [
    "FHUT/WEBBK",
    "ChargeAccount",
    "Individual",
    "6369920441782209",
    "No",
    380,
    35,
    600
   ],
   [
    "COMENITY/VS",
    "CreditCard",
    "Individual",
    "585637210098",
    "No",
    0,
    0,
    1500
   ],
   [
    "CAP ONE1",
    "CreditCard",
    "Individual",
    "517805330917",
    "No",
    0,
    0,
    1100
   ],
   [
    "MR COOPER",
    "Mortgage",
    "Joint",
    "0619347718",
    "No",
    0,
    0,
    0
   ],
   [
    "TOYOTA",
    "InstallmentLoan",
    "Joint",
    "70441822900",
    "No",
    0,
    0,
    0
   ]
  ],
  "profile": {
   "address": "2207 Brushy Creek Loop Apt 14B, Round Rock, TX 78664",
   "dob": "07-19-1971",
   "phone": "512-555-0186",
   "email": "dholloway71@example.com",
   "ssn_last4": "4417",
   "fico": 528,
   "employer": "St Davids Healthcare",
   "title": "Billing Specialist",
   "status": "Full-time",
   "tenure": "8 yr",
   "income": "$3,850",
   "other_income": "$0",
   "housing": "Rent",
   "housing_pay": "$1,325",
   "residency": "U.S. Citizen"
  },
  "bolton": {
   "payment": 455.74,
   "term": 24
  }
 },
 {
  "no": 5,
  "name": "Raymond Tolliver",
  "city": "Fayetteville, NC",
  "age": 67,
  "crm_id": "000005",
  "rows": [
   [
    "PHH MORTGAGE",
    "Mortgage",
    "Individual",
    "7100448821",
    "No",
    142600,
    0,
    0
   ],
   [
    "LONGLEAF CU",
    "InstallmentLoan",
    "Individual",
    "00184420S11",
    "Yes",
    3200,
    105,
    0
   ],
   [
    "KOHLS/CAPONE",
    "CreditCard",
    "Individual",
    "639305774411",
    "Yes",
    170,
    25,
    500
   ],
   [
    "BARCLAYS BANK DE",
    "CreditCard",
    "Individual",
    "000264117735",
    "No",
    0,
    0,
    3500
   ],
   [
    "SYNCB/LOWES",
    "CreditCard",
    "Individual",
    "798142554108",
    "No",
    0,
    0,
    2500
   ],
   [
    "FORD MOTOR CREDIT",
    "AutoLoan",
    "Individual",
    "4402188177",
    "No",
    0,
    0,
    0
   ],
   [
    "BB&T/TRUIST",
    "Mortgage",
    "Individual",
    "1100772093",
    "No",
    0,
    0,
    0
   ],
   [
    "JPMCB CARD",
    "CreditCard",
    "Individual",
    "414720550913",
    "Yes",
    4710,
    0,
    5000
   ],
   [
    "CITI CARDS",
    "CreditCard",
    "Individual",
    "542418302276",
    "Yes",
    3190,
    0,
    4200
   ],
   [
    "DISCOVER BANK",
    "CreditCard",
    "Individual",
    "601100217466",
    "Yes",
    2620,
    0,
    3000
   ],
   [
    "AMEX",
    "CreditCard",
    "Individual",
    "349911773028",
    "Yes",
    1390,
    0,
    1500
   ],
   [
    "CAPE FEAR FCU",
    "CreditCard",
    "Individual",
    "4310998217704431",
    "Yes",
    1325,
    0,
    1500
   ],
   [
    "CAPE FEAR FCU",
    "CreditCard",
    "Individual",
    "5280117730261198",
    "No",
    570,
    0,
    800
   ],
   [
    "LONGLEAF CU",
    "CreditCard",
    "Individual",
    "4417660028193304",
    "Yes",
    2440,
    0,
    2500
   ],
   [
    "CREDENCE RM",
    "Collection",
    "Individual",
    "CRM4407713",
    "Yes",
    62,
    0,
    0
   ],
   [
    "CAVALRY SPV I",
    "Collection",
    "Individual",
    "CAV30018824",
    "Yes",
    1480,
    0,
    0
   ],
   [
    "MIDLANDCRE",
    "Collection",
    "Individual",
    "322017764",
    "Yes",
    705,
    0,
    0
   ]
  ],
  "profile": {
   "address": "514 Bragg Ridge Rd, Fayetteville, NC 28303",
   "dob": "05-30-1959",
   "phone": "910-555-0177",
   "email": "ray.tolliver59@example.com",
   "ssn_last4": "5049",
   "fico": 498,
   "employer": "Retired (Cumberland Co Schools)",
   "title": "Retired bus mechanic",
   "status": "Retired",
   "tenure": "-",
   "income": "$1,850 (pension)",
   "other_income": "$1,920 (Social Security)",
   "housing": "Own (reverse mortgage)",
   "housing_pay": "$0",
   "residency": "U.S. Citizen"
  },
  "bolton": {
   "payment": 323.79,
   "term": 24
  }
 }
];
