import test from "node:test";
import assert from "node:assert/strict";
import catalog from "../data.json" with {type:"json"};
import {readOffer,visibleText} from "../app/offers.ts";

const plan=catalog.plans.find(p=>p.id==="hutch-285");
const line="4GB Reload - Rs. 299 28 Days Rs. 299 Recharge Now";
test("matched offers update prices and validity but keep identity",()=>{
 const offer=readOffer(plan,line);
 assert.equal(offer.id,plan.id);
 assert.equal(offer.price,299);
 assert.equal(offer.days,28);
 assert.equal(offer.verified,plan.verified);
});
test("ignore hidden, ambiguous or inconsistent offers",()=>{
 assert.equal(readOffer(plan,visibleText("<!--"+line+"--><script>"+line+"</script>")),null);
 for(const s of [line+" "+line,line.replace("299","400"),line.replace("4GB","14GB"),""])assert.equal(readOffer(plan,s),null);
});
