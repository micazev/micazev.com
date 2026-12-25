const { test } = require("node:test");
const assert = require("node:assert/strict");
const { redirectUrl } = require("./link-redirects.cjs");

test("redirectUrl sends leilaonomapa.com, with or without www or a path, to Moradiah", () => {
  for (const url of [
    "https://leilaonomapa.com/",
    "http://leilaonomapa.com",
    "https://www.leilaonomapa.com/",
    "https://leilaonomapa.com/mapa?uf=SP#x",
  ]) {
    assert.equal(redirectUrl(url), "https://moradiah.com");
  }
});

test("redirectUrl leaves other links alone", () => {
  for (const url of [
    "https://www.linkedin.com/company/leilao-no-mapa/",
    "https://railway.com/",
    "/notes/x",
    "#section",
    "mailto:ola@leilaonomapa.com",
  ]) {
    assert.equal(redirectUrl(url), url);
  }
});
