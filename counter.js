// Visitor statistics by country, with GoatCounter (https://www.goatcounter.com).
// 1. Create a free account there and choose a code, for example "jubaer".
// 2. Write that code between the quotes below and commit.
const GOATCOUNTER_CODE = "";

if (GOATCOUNTER_CODE) {
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  s.dataset.goatcounter = "https://" + GOATCOUNTER_CODE + ".goatcounter.com/count";
  document.head.append(s);
}
