import assert from "node:assert/strict";
import test from "node:test";
import { APP_LOCALE_LABELS, isAppLocale, MESSAGES, translate } from "../src/i18n/messages.ts";

test("all locales cover every English key with non-empty strings", () => {
  const keys = Object.keys(MESSAGES.en);
  assert.ok(keys.length >= 18);
  for (const locale of ["en", "fil", "bcl"]) {
    assert.equal(isAppLocale(locale), true);
    assert.ok(APP_LOCALE_LABELS[locale]);
    for (const key of keys) {
      const value = translate(locale, key);
      assert.equal(typeof value, "string");
      assert.ok(value.trim().length > 0, `Empty translation for ${locale}.${key}`);
    }
  }
  assert.equal(isAppLocale("xx"), false);
});
