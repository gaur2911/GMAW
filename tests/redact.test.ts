import { describe, expect, it } from "vitest";
import { redactCredentials, isAdminOnly } from "@/lib/ingest/redact";

describe("redactCredentials", () => {
  it("removes the administrator password from the troubleshooting sheet", () => {
    const src = "Click on 'Administrator' and enter the password (1111).\nClick on 'Configure your ATWeldsim'";
    const { text, count } = redactCredentials(src);
    expect(text).not.toContain("1111");
    expect(text).toContain("[REDACTED]");
    expect(text).toContain("Configure your ATWeldsim");
    expect(count).toBe(1);
  });

  it("handles 'password: value', PINs and quoted passwords", () => {
    expect(redactCredentials("Password: Admin@123 for service").text).not.toContain("Admin@123");
    expect(redactCredentials("The PIN is 4821.").text).not.toContain("4821");
    expect(redactCredentials('Use the password "welder" to log in').text).not.toContain("welder");
  });

  it("removes API keys, tokens and private keys", () => {
    const key = "sk-ant-api03-abcdefghijklmnopqrstuvwxyz0123456789";
    expect(redactCredentials(`key ${key} end`).text).not.toContain(key);
    expect(redactCredentials("api_key = abcdef1234567890xyz").text).not.toContain("abcdef1234567890xyz");
    const pem = "-----BEGIN PRIVATE KEY-----\nMIIabc\n-----END PRIVATE KEY-----";
    expect(redactCredentials(pem).text).not.toContain("MIIabc");
  });

  it("leaves ordinary sentences alone", () => {
    const s = "A password is required for some menus. Keep the contact tip clean and the pin of the torch tight.";
    const r = redactCredentials(s);
    expect(r.text).toBe(s);
    expect(r.count).toBe(0);
  });
});

describe("isAdminOnly", () => {
  it("flags administrator procedures", () => {
    expect(isAdminOnly("Click on 'Administrator' then Configure Camera Set")).toBe(true);
    expect(isAdminOnly("Hard reset procedure: unplug the input cable")).toBe(true);
    expect(isAdminOnly("Electrode calibration process: set the scale", "Calibrate electrode retraction")).toBe(true);
    expect(isAdminOnly("Select this option to check the helmet displays", "4.5.18 Check displays")).toBe(true);
    expect(isAdminOnly("Work angle is the angle of the torch to the joint")).toBe(false);
  });
  it("keeps the control panel available to students", () => {
    const panel = "2.1 Control panel 1. Voltage Adjustment. 8. OK: confirms a choice. 12. System settings (for administrator user only) and Video settings during exercise. 13. On/Off button.";
    expect(isAdminOnly(panel, "2.1 Control panel")).toBe(false);
  });
});
