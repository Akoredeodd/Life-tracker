// Motion settings.
// 1) Cloud sync (Supabase). The publishable key is meant to be public.
window.MOTION_CLOUD = {
  url: "https://oyiqtdlrjaomolivpifj.supabase.co",
  key: "sb_publishable_nKQuRrsgO_j-jQlstF-PQw_HEDHmgyR"
};
// 2) Paywall (Paystack). Leave key empty to keep the app open to everyone.
//    key: your Paystack PUBLIC key (starts with pk_test_ or pk_live_). Never put the secret key here.
//    amount: price in the smallest unit (kobo for NGN, cents for USD). 300000 = 3,000.00
//    label: the price text people see, e.g. "NGN 3,000 / month"
//    plan: optional Paystack plan code (PLN_...) if you want automatic monthly renewal.
window.MOTION_PAY = { key: "", amount: 0, currency: "NGN", label: "", plan: "" };
