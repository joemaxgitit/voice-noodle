/* The answer keys for lib/preflight.ts (from the Preflight Trainer build report). Server only. */
export type PreflightKey = {
  rows: Record<string, { push: "Yes" | "No"; bal: number }>;
  missing: { acct: string; bal: number; pay: number; cred: string };
  numbers: Record<string, number>;
};
export const PREFLIGHT_KEYS: Record<string, PreflightKey> = {
 "1": {
  "rows": {
   "3401188275": {
    "push": "No",
    "bal": 168400
   },
   "00271884A02": {
    "push": "No",
    "bal": 13260
   },
   "4310220877164409": {
    "push": "No",
    "bal": 1605
   },
   "7781203394": {
    "push": "Yes",
    "bal": 3695
   },
   "414720884410": {
    "push": "Yes",
    "bal": 2945
   },
   "542418669021": {
    "push": "Yes",
    "bal": 1455
   },
   "4128440019936620": {
    "push": "Yes",
    "bal": 1305
   },
   "603532017742": {
    "push": "Yes",
    "bal": 1035
   },
   "5280331147720085": {
    "push": "Yes",
    "bal": 730
   },
   "517805661183": {
    "push": "Yes",
    "bal": 655
   },
   "604411220367": {
    "push": "Yes",
    "bal": 410
   },
   "AF00398817": {
    "push": "Yes",
    "bal": 210
   },
   "639305118803": {
    "push": "No",
    "bal": 86
   },
   "601859774302": {
    "push": "No",
    "bal": 0
   },
   "702107744190": {
    "push": "Yes",
    "bal": 580
   },
   "88204417731": {
    "push": "No",
    "bal": 0
   },
   "349911204478": {
    "push": "No",
    "bal": 0
   },
   "604578330125": {
    "push": "No",
    "bal": 0
   },
   "CCS4418220": {
    "push": "Yes",
    "bal": 820
   },
   "MBB77104162": {
    "push": "No",
    "bal": 820
   },
   "MDS2210483": {
    "push": "Yes",
    "bal": 435
   },
   "OR5501877": {
    "push": "No",
    "bal": 88
   },
   "OR5501878": {
    "push": "No",
    "bal": 45
   },
   "SC00841177": {
    "push": "Yes",
    "bal": 245
   },
   "412065117094": {
    "push": "Yes",
    "bal": 730
   },
   "4447962210338851": {
    "push": "Yes",
    "bal": 625
   },
   "444796221033": {
    "push": "No",
    "bal": 0
   },
   "PR11873360": {
    "push": "No",
    "bal": 365
   }
  },
  "missing": {
   "acct": "MDS2210483",
   "bal": 435,
   "pay": 0,
   "cred": "MEDICAL DATA SYS"
  },
  "numbers": {
   "accts": 15,
   "balance": 15875,
   "minimum": 460,
   "true_total": 17845,
   "true_payment": 510,
   "program_cost": 9525,
   "ytp": 16,
   "dn": 63500,
   "savings_monthly": 142.5,
   "savings_total": 4275,
   "program_savings": 6350,
   "two_pct": 317.5
  }
 },
 "2": {
  "rows": {
   "0091877245A01": {
    "push": "No",
    "bal": 21300
   },
   "4417336028815547": {
    "push": "No",
    "bal": 1370
   },
   "UPG40177283": {
    "push": "Yes",
    "bal": 2835
   },
   "AV2108833619": {
    "push": "Yes",
    "bal": 1715
   },
   "604419887245": {
    "push": "Yes",
    "bal": 1230
   },
   "4232770018493321": {
    "push": "Yes",
    "bal": 1060
   },
   "517805992071": {
    "push": "Yes",
    "bal": 985
   },
   "601100552218": {
    "push": "Yes",
    "bal": 705
   },
   "5249810077416620": {
    "push": "Yes",
    "bal": 535
   },
   "AF01177204": {
    "push": "Yes",
    "bal": 405
   },
   "AF01177239": {
    "push": "Yes",
    "bal": 250
   },
   "000264990184": {
    "push": "No",
    "bal": 2015
   },
   "SLF0098124": {
    "push": "No",
    "bal": 380
   },
   "CHM772016648": {
    "push": "No",
    "bal": 210
   },
   "517805110934": {
    "push": "Yes",
    "bal": 410
   },
   "603220551147": {
    "push": "No",
    "bal": 0
   },
   "444796447102": {
    "push": "No",
    "bal": 0
   },
   "604578002217": {
    "push": "No",
    "bal": 0
   },
   "91533410177E00110000": {
    "push": "No",
    "bal": 9840
   },
   "91533410177E00120000": {
    "push": "No",
    "bal": 6220
   },
   "PFC80044193": {
    "push": "No",
    "bal": 16060
   },
   "RRS0722140": {
    "push": "Yes",
    "bal": 1180
   },
   "4447960183372209": {
    "push": "Yes",
    "bal": 740
   },
   "CVG1188720": {
    "push": "Yes",
    "bal": 435
   },
   "321998104": {
    "push": "No",
    "bal": 74
   },
   "PR11550918": {
    "push": "No",
    "bal": 340
   }
  },
  "missing": {
   "acct": "RRS0722140",
   "bal": 1180,
   "pay": 0,
   "cred": "RENT RECOVERY SOL"
  },
  "numbers": {
   "accts": 13,
   "balance": 12485,
   "minimum": 425,
   "true_total": 14195,
   "true_payment": 465,
   "program_cost": 7490.88,
   "ytp": 12,
   "dn": 49940,
   "savings_monthly": 112.88,
   "savings_total": 2709.12,
   "program_savings": 4994.12,
   "two_pct": 249.7
  }
 },
 "3": {
  "rows": {
   "0077120944M01": {
    "push": "No",
    "bal": 186200
   },
   "4417880093120746": {
    "push": "No",
    "bal": 1535
   },
   "000264550882": {
    "push": "Yes",
    "bal": 2285
   },
   "601100338140": {
    "push": "Yes",
    "bal": 2095
   },
   "LMF2207718": {
    "push": "Yes",
    "bal": 1890
   },
   "542418774410": {
    "push": "Yes",
    "bal": 1265
   },
   "3308441902": {
    "push": "Yes",
    "bal": 1190
   },
   "604578661294": {
    "push": "Yes",
    "bal": 1160
   },
   "604411550439": {
    "push": "Yes",
    "bal": 340
   },
   "446542119305": {
    "push": "Yes",
    "bal": 875
   },
   "414720017723": {
    "push": "No",
    "bal": 0
   },
   "517805007718": {
    "push": "No",
    "bal": 0
   },
   "379877102244": {
    "push": "Yes",
    "bal": 4380
   },
   "552433019977": {
    "push": "Yes",
    "bal": 1315
   },
   "WLF88104471": {
    "push": "Yes",
    "bal": 2680
   },
   "3747331096": {
    "push": "Yes",
    "bal": 485
   },
   "ICS20118473": {
    "push": "Yes",
    "bal": 120
   },
   "ERC71100246": {
    "push": "No",
    "bal": 79
   },
   "322410983": {
    "push": "No",
    "bal": 700
   }
  },
  "missing": {
   "acct": "ICS20118473",
   "bal": 120,
   "pay": 0,
   "cred": "IC SYSTEM"
  },
  "numbers": {
   "accts": 13,
   "balance": 20080,
   "minimum": 395,
   "true_total": 22315,
   "true_payment": 440,
   "program_cost": 12048.12,
   "ytp": 20,
   "dn": 80320,
   "savings_monthly": 60.33,
   "savings_total": 2171.88,
   "program_savings": 8031.88,
   "two_pct": 401.6
  }
 },
 "4": {
  "rows": {
   "3747281190": {
    "push": "Yes",
    "bal": 2140
   },
   "798142201163": {
    "push": "No",
    "bal": 2140
   },
   "412065993318": {
    "push": "No",
    "bal": 1612
   },
   "PR10933827": {
    "push": "No",
    "bal": 1284
   },
   "321447720": {
    "push": "No",
    "bal": 846
   },
   "00418827331L01": {
    "push": "No",
    "bal": 16240
   },
   "4417220018839204": {
    "push": "No",
    "bal": 6180
   },
   "601100734418": {
    "push": "Yes",
    "bal": 6845
   },
   "UP7742910385": {
    "push": "Yes",
    "bal": 5960
   },
   "542418833107": {
    "push": "Yes",
    "bal": 5120
   },
   "3308812274": {
    "push": "No",
    "bal": 5140
   },
   "1150664820": {
    "push": "No",
    "bal": 4315
   },
   "4128660031527740": {
    "push": "Yes",
    "bal": 3710
   },
   "414720091168": {
    "push": "No",
    "bal": 3480
   },
   "517805774412": {
    "push": "Yes",
    "bal": 2940
   },
   "604578214496": {
    "push": "Yes",
    "bal": 2310
   },
   "5280442216093318": {
    "push": "Yes",
    "bal": 1865
   },
   "5235601447793": {
    "push": "Yes",
    "bal": 655
   },
   "604411897320": {
    "push": "No",
    "bal": 64
   },
   "349911820044": {
    "push": "No",
    "bal": 0
   },
   "90004417118320": {
    "push": "No",
    "bal": 18450
   },
   "000264418873": {
    "push": "Yes",
    "bal": 2385
   },
   "446542007731": {
    "push": "Yes",
    "bal": 1140
   },
   "4447961183327012": {
    "push": "Yes",
    "bal": 1268
   },
   "444796118332": {
    "push": "No",
    "bal": 0
   },
   "MC20044718": {
    "push": "Yes",
    "bal": 615
   },
   "6369920441782209": {
    "push": "Yes",
    "bal": 380
   },
   "585637210098": {
    "push": "No",
    "bal": 0
   },
   "517805330917": {
    "push": "No",
    "bal": 0
   },
   "0619347718": {
    "push": "No",
    "bal": 0
   },
   "70441822900": {
    "push": "No",
    "bal": 0
   },
   "LC88201377": {
    "push": "Yes",
    "bal": 7925
   }
  },
  "missing": {
   "acct": "LC88201377",
   "bal": 7925,
   "pay": 0,
   "cred": "LENDINGCLUB BANK"
  },
  "numbers": {
   "accts": 15,
   "balance": 45258,
   "minimum": 1135,
   "true_total": 59495,
   "true_payment": 1535,
   "program_cost": 27168,
   "ytp": 45,
   "dn": 181032,
   "savings_monthly": 569,
   "savings_total": 27312,
   "program_savings": 18090,
   "two_pct": 905.16
  }
 },
 "5": {
  "rows": {
   "7100448821": {
    "push": "No",
    "bal": 142600
   },
   "00184420S11": {
    "push": "No",
    "bal": 3200
   },
   "639305774411": {
    "push": "Yes",
    "bal": 170
   },
   "5178007712045536": {
    "push": "Yes",
    "bal": 205
   },
   "000264117735": {
    "push": "No",
    "bal": 0
   },
   "798142554108": {
    "push": "No",
    "bal": 0
   },
   "4402188177": {
    "push": "No",
    "bal": 0
   },
   "1100772093": {
    "push": "No",
    "bal": 0
   },
   "414720550913": {
    "push": "Yes",
    "bal": 4710
   },
   "542418302276": {
    "push": "Yes",
    "bal": 3910
   },
   "601100217466": {
    "push": "Yes",
    "bal": 2620
   },
   "349911773028": {
    "push": "Yes",
    "bal": 1390
   },
   "4310998217704431": {
    "push": "Yes",
    "bal": 1325
   },
   "5280117730261198": {
    "push": "Yes",
    "bal": 570
   },
   "4417660028193304": {
    "push": "No",
    "bal": 2440
   },
   "CRM4407713": {
    "push": "No",
    "bal": 62
   },
   "CAV30018824": {
    "push": "No",
    "bal": 1480
   },
   "322017764": {
    "push": "No",
    "bal": 705
   }
  },
  "missing": {
   "acct": "5178007712045536",
   "bal": 205,
   "pay": 25,
   "cred": "FIRST PREMIER"
  },
  "numbers": {
   "accts": 8,
   "balance": 14900,
   "minimum": 50,
   "true_total": 22725,
   "true_payment": 155,
   "program_cost": 8940,
   "ytp": 15,
   "dn": 59600,
   "savings_monthly": -322.5,
   "savings_total": -7740,
   "program_savings": 5960,
   "two_pct": 298
  }
 }
};
