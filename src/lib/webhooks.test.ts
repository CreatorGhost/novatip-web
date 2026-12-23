import { describe, it, expect } from "vitest";
import { isPublicWebhookUrl } from "./webhooks";

describe("isPublicWebhookUrl", () => {
  it("accepts a public host", () => {
    expect(isPublicWebhookUrl("https://example.com/hook")).toBe(true);
    expect(isPublicWebhookUrl("https://8.8.8.8/hook")).toBe(true);
  });

  it("rejects localhost and .local names", () => {
    expect(isPublicWebhookUrl("https://localhost/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://LOCALHOST:3000/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://printer.local/hook")).toBe(false);
  });

  it("rejects the 127.0.0.0/8 loopback range", () => {
    expect(isPublicWebhookUrl("https://127.0.0.1/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://127.255.255.255/hook")).toBe(false);
  });

  it("rejects the 10.0.0.0/8 range", () => {
    expect(isPublicWebhookUrl("https://10.0.0.1/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://10.255.255.255/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://9.255.255.255/hook")).toBe(true);
    expect(isPublicWebhookUrl("https://11.0.0.1/hook")).toBe(true);
  });

  it("rejects the 192.168.0.0/16 range", () => {
    expect(isPublicWebhookUrl("https://192.168.0.1/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://192.168.255.255/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://192.167.0.1/hook")).toBe(true);
    expect(isPublicWebhookUrl("https://192.169.0.1/hook")).toBe(true);
  });

  it("tests the edges of the 172.16.0.0/12 range", () => {
    expect(isPublicWebhookUrl("https://172.15.255.255/hook")).toBe(true);
    expect(isPublicWebhookUrl("https://172.16.0.0/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://172.20.1.1/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://172.31.255.255/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://172.32.0.0/hook")).toBe(true);
  });

  it("rejects invalid input", () => {
    expect(isPublicWebhookUrl("")).toBe(false);
    expect(isPublicWebhookUrl("   ")).toBe(false);
    expect(isPublicWebhookUrl("not a url")).toBe(false);
  });
  it("rejects the unspecified and 169.254.0.0/16 link-local ranges", () => {
    expect(isPublicWebhookUrl("https://0.0.0.0/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://169.254.169.254/latest/meta-data")).toBe(false);
    expect(isPublicWebhookUrl("https://169.254.0.1/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://169.253.0.1/hook")).toBe(true);
    expect(isPublicWebhookUrl("https://169.255.0.1/hook")).toBe(true);
  });

  it("rejects .localhost names and a trailing dot", () => {
    expect(isPublicWebhookUrl("https://api.localhost/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://localhost./hook")).toBe(false);
    expect(isPublicWebhookUrl("https://printer.local./hook")).toBe(false);
  });

  it("rejects shorthand IPv4 forms the URL parser normalizes", () => {
    expect(isPublicWebhookUrl("https://127.1/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://2130706433/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://0x7f.0.0.1/hook")).toBe(false);
  });

  it("rejects IPv6 loopback, unspecified, unique local and link-local addresses", () => {
    expect(isPublicWebhookUrl("https://[::1]/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://[0:0:0:0:0:0:0:1]/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://[::]/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://[fc00::1]/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://[fd12:3456::1]/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://[fe80::1]/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://[febf::1]/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://[2606:4700:4700::1111]/hook")).toBe(true);
    expect(isPublicWebhookUrl("https://[fec0::1]/hook")).toBe(true);
  });

  it("rejects IPv4-mapped IPv6 addresses of blocked IPv4 ranges", () => {
    expect(isPublicWebhookUrl("https://[::ffff:127.0.0.1]/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://[::ffff:169.254.169.254]/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://[::ffff:10.0.0.1]/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://[::ffff:192.168.1.1]/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://[::ffff:0.0.0.0]/hook")).toBe(false);
    expect(isPublicWebhookUrl("https://[::ffff:8.8.8.8]/hook")).toBe(true);
  });

  it("does not treat domain names that start like IPv6 prefixes as private", () => {
    expect(isPublicWebhookUrl("https://fcbarcelona.com/hook")).toBe(true);
    expect(isPublicWebhookUrl("https://fd.example.com/hook")).toBe(true);
    expect(isPublicWebhookUrl("https://fe80.example.com/hook")).toBe(true);
  });

  it("rejects non-HTTP(S) schemes", () => {
    expect(isPublicWebhookUrl("ftp://example.com/hook")).toBe(false);
    expect(isPublicWebhookUrl("javascript:alert(1)")).toBe(false);
    expect(isPublicWebhookUrl("http://example.com/hook")).toBe(true);
  });

  it("trims surrounding whitespace", () => {
    expect(isPublicWebhookUrl("  https://example.com/hook  ")).toBe(true);
    expect(isPublicWebhookUrl("  https://localhost/hook  ")).toBe(false);
  });
});
