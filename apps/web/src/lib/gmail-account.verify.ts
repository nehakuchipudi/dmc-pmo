import assert from "node:assert/strict";
import { isGmailAddress } from "./gmail-account";

assert.equal(isGmailAddress("Ada@gmail.com"), true);
assert.equal(isGmailAddress("ada@googlemail.com"), true);
assert.equal(isGmailAddress("ada@dillonmorgan.com"), false);
assert.equal(isGmailAddress("ada@gmail.com.example"), false);
assert.equal(isGmailAddress("gmail.com"), false);

console.log("gmail account ok");
