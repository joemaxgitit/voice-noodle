set lock_timeout = '5s';

-- 1. Remove the inactive clients for good (the hardship drill's hidden voice rows stay).
delete from public.roleplay_personas where active = false and slug not like 'hardship-drill%';

-- 2. Link each client to their training credit report, and give them everything else on it.
update public.roleplay_personas set updated_at = now(), lead = lead || $j${"report_no":1,"other_debts":[
  {"creditor":"Rocket Mortgage","type":"Mortgage, joint with Tanya","balance":168400,"status":"Current"},
  {"creditor":"Scioto Valley CU","type":"Auto loan you co-signed for your daughter","balance":13260,"status":"Current"},
  {"creditor":"Scioto Valley CU","type":"Credit card","balance":1605,"status":"30 days late"},
  {"creditor":"Citi","type":"Credit card, joint with Tanya","balance":1455,"status":"Current"},
  {"creditor":"Med Business Bureau (OhioHealth Riverside)","type":"Medical collection -- the same ER bill as Credit Collection Services","balance":820,"status":"In collections"},
  {"creditor":"Portfolio Recovery (old Walmart card)","type":"Collection from 2020","balance":365,"status":"In collections"},
  {"creditor":"Ohio Receivables (OhioHealth)","type":"Two small medical bills","balance":133,"status":"In collections"},
  {"creditor":"Kohl's","type":"Store card","balance":86,"status":"Current"}]}$j$::jsonb
where slug = 'ray-dunham';

update public.roleplay_personas set updated_at = now(), lead = lead || $j${"report_no":2,"other_debts":[
  {"creditor":"Desert Vista CU","type":"Auto loan","balance":21300,"status":"Current"},
  {"creditor":"Dept of Education (Performant is collecting)","type":"Two federal student loans","balance":16060,"status":"In collections"},
  {"creditor":"Barclays","type":"Your mom's card -- you're an authorized user","balance":2015,"status":"Current"},
  {"creditor":"Desert Vista CU","type":"Credit card","balance":1370,"status":"Current"},
  {"creditor":"Self","type":"Credit-builder loan","balance":380,"status":"Current"},
  {"creditor":"Portfolio Recovery (old Victoria's Secret card)","type":"Collection from 2020","balance":340,"status":"In collections"},
  {"creditor":"Chime","type":"Secured card","balance":210,"status":"Current"},
  {"creditor":"Midland (old Express card)","type":"Collection","balance":74,"status":"In collections"}]}$j$::jsonb
where slug = 'loan-expecter';

update public.roleplay_personas set updated_at = now(), lead = lead || $j${"report_no":3,"other_debts":[
  {"creditor":"Suncoast CU","type":"Mortgage","balance":186200,"status":"Current"},
  {"creditor":"Suncoast CU","type":"Credit card","balance":1535,"status":"Current"},
  {"creditor":"Midland (old JCPenney card)","type":"Collection from 2021","balance":700,"status":"In collections"},
  {"creditor":"Enhanced Recovery (Xfinity)","type":"Collection","balance":79,"status":"In collections"}]}$j$::jsonb
where slug = 'talk-to-husband';

update public.roleplay_personas set updated_at = now(), lead = lead || $j${"report_no":4,"other_debts":[
  {"creditor":"Dept of Education (Nelnet)","type":"Federal student loan","balance":18450,"status":"Deferred"},
  {"creditor":"Longhorn FCU","type":"Auto loan","balance":16240,"status":"Current"},
  {"creditor":"Longhorn FCU","type":"Credit card","balance":6180,"status":"Current"},
  {"creditor":"OneMain","type":"Secured personal loan","balance":5140,"status":"Current"},
  {"creditor":"Citi","type":"Credit card, joint with your ex, Greg","balance":5120,"status":"Current"},
  {"creditor":"Mariner Finance","type":"Personal loan","balance":4315,"status":"Current"},
  {"creditor":"Chase","type":"Kendra's card -- you're an authorized user","balance":3480,"status":"Current"},
  {"creditor":"Merrick Bank","type":"Credit card from years ago","balance":1612,"status":"Charged off in 2020"},
  {"creditor":"Portfolio Recovery (old Victoria's Secret card)","type":"Collection from 2020","balance":1284,"status":"In collections"},
  {"creditor":"Lowe's (Synchrony)","type":"Store card -- the same debt Jefferson Capital is collecting","balance":1140,"status":"Charged off"},
  {"creditor":"Midland (old Old Navy card)","type":"Collection from 2021","balance":846,"status":"In collections"},
  {"creditor":"PayPal Credit","type":"Credit card","balance":64,"status":"Current"}]}$j$::jsonb
where slug = 'overwhelmed';

update public.roleplay_personas set updated_at = now(), lead = lead || $j${"report_no":5,"other_debts":[
  {"creditor":"PHH Mortgage","type":"Reverse mortgage -- no payment","balance":142600,"status":"Current"},
  {"creditor":"Longleaf CU","type":"Signature loan","balance":3200,"status":"Current"},
  {"creditor":"Longleaf CU","type":"Credit card","balance":2440,"status":"Charged off"},
  {"creditor":"Cavalry (old Sam's Club card)","type":"Collection from 2022","balance":1480,"status":"In collections"},
  {"creditor":"Midland (old Belk card)","type":"Collection from 2021","balance":705,"status":"In collections"},
  {"creditor":"Credence (Cape Fear Valley Medical)","type":"Medical collection","balance":62,"status":"In collections"},
  {"creditor":"Barclays and Lowe's","type":"Settled by the last company","balance":0,"status":"Settled in 2026"}]}$j$::jsonb
where slug = 'burned-skeptic';

select name, active, lead->>'report_no' as report, jsonb_array_length(lead->'other_debts') as other_debts
from public.roleplay_personas where slug not like 'hardship-drill%' order by sort_order;
