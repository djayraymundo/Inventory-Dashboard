import { expect, test, type Page } from "@playwright/test";
import { USERS } from "./users.mjs";

const API = "http://127.0.0.1:55480";

async function signIn(page: Page, user = USERS.staff) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/");
}

async function openItem(page: Page, itemNumber: string) {
  await page.goto("/inventory");
  await page.getByLabel("Filter inventory table").fill(itemNumber);
  await page.getByRole("row", { name: itemNumber }).click();
  return page.getByRole("complementary", { name: "Item details" });
}

async function addToEntry(page: Page, itemNumber: string, units: string) {
  await page.getByPlaceholder("Search name, item #, SKU, batch…").fill(itemNumber);
  await page.getByRole("option", { name: itemNumber }).click();
  await page.getByRole("spinbutton").fill(units);
}

const movement = (page: Page, itemNumber: string) =>
  page.getByRole("region", { name: "Recent movements" }).getByRole("row", { name: itemNumber }).first();

test("login goes to the page that was asked for, and sign out ends the session", async ({ page }) => {
  await page.goto("/inventory?view=all");
  await expect(page).toHaveURL("/login?from=%2Finventory%3Fview%3Dall");
  await page.getByLabel("Email").fill(USERS.admin.email);
  await page.getByLabel("Password", { exact: true }).fill(USERS.admin.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/inventory?view=all");
  await expect(page.getByRole("heading", { name: "Inventory", level: 1 })).toBeVisible();

  await page.goto("/login");
  await expect(page).toHaveURL("/");

  await page.getByRole("button", { name: /Account menu/ }).click();
  await page.getByRole("button", { name: "Sign out" }).last().click();
  await expect(page).toHaveURL("/login");
  await page.goto("/inventory");
  await expect(page).toHaveURL("/login?from=%2Finventory");
});

test("wrong password is refused and the email stays filled in", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(USERS.staff.email);
  await page.getByLabel("Password", { exact: true }).fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("form").getByRole("alert")).toHaveText("Invalid email or password.");
  await expect(page.getByLabel("Email")).toHaveValue(USERS.staff.email);
  await expect(page).toHaveURL("/login");
});

for (const from of ["//example.com", "/\\example.com", "/\t/example.com"]) {
  test(`login never redirects to another site: ${JSON.stringify(from)}`, async ({ page }) => {
    await page.goto(`/login?from=${encodeURIComponent(from)}`);
    await page.getByLabel("Email").fill(USERS.staff.email);
    await page.getByLabel("Password", { exact: true }).fill(USERS.staff.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("heading", { name: "Dashboard", level: 1 })).toBeVisible();
  });
}

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the page behind the open menu cannot be focused until the menu closes", async ({ page }) => {
    await signIn(page);
    await page.goto("/inventory");
    const menuButton = page.getByLabel("Open navigation");
    const search = page.getByPlaceholder("Search name, SKU, batch, location…");
    const canFocus = () =>
      search.evaluate((input: HTMLElement) => {
        input.focus();
        return document.activeElement === input;
      });
    expect(await canFocus()).toBe(true);

    await menuButton.click();
    const menu = page.getByRole("dialog", { name: "Navigation" });
    await expect(menu).toBeVisible();
    expect(await canFocus()).toBe(false);
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => !!document.activeElement?.closest("main, header"))).toBe(false);
    }

    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(menuButton).toBeFocused();
    expect(await canFocus()).toBe(true);

    await menuButton.click();
    await menu.getByRole("link", { name: "Reports" }).click();
    await expect(page).toHaveURL("/reports");
    await page.getByLabel("Search inventory").fill("tape");
    await expect(page.getByLabel("Search inventory")).toHaveValue("tape");
  });
});

test.describe("in another time zone", () => {
  test.use({ timezoneId: "Asia/Tokyo" });

  test("account dates use California time", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await signIn(page, USERS.admin);
    await page.goto("/settings");
    await expect(page.getByText("Member since December 31, 2025")).toBeVisible();
    await page.goto("/users");
    await expect(page.getByRole("row", { name: USERS.staff.email })).toContainText("Dec 31, 2025");
    expect(errors).toEqual([]);
  });
});

test("signed out, only /welcome and /login open", async ({ request }) => {
  for (const path of ["/welcome", "/login"]) {
    expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(200);
  }
  const locked = ["/inventory", "/low-stock", "/incoming-outgoing", "/reports", "/users", "/settings", "/welcome/x", "/nope"];
  for (const path of ["/", ...locked]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(307);
    const from = path === "/" ? "" : `?from=${encodeURIComponent(path)}`;
    expect(new URL(response.headers().location, "http://localhost:3100").href, path).toBe(`http://localhost:3100/login${from}`);
  }
  // The data Next.js loads for in-app navigation is just as private.
  for (const path of locked) {
    for (const url of [`${path}.rsc`, `${path}.segments/_tree.segment.rsc`]) {
      const response = await request.get(url, { headers: { rsc: "1" } });
      expect(await response.text(), url).not.toContain("ITM-1001");
    }
  }
});

test("an expired session is renewed instead of signing out", async ({ page, context }) => {
  await signIn(page);
  const cookie = (await context.cookies()).find(({ name }) => name === "sb-127-auth-token")!;
  const session = JSON.parse(Buffer.from(cookie.value.replace("base64-", ""), "base64url").toString());
  const [header, claims, signature] = session.access_token.split(".");
  const expired = { ...JSON.parse(Buffer.from(claims, "base64url").toString()), exp: 1 };
  session.access_token = [header, Buffer.from(JSON.stringify(expired)).toString("base64url"), signature].join(".");
  session.expires_at = 1;
  const value = `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`;
  await context.addCookies([{ ...cookie, value }]);

  await page.goto("/inventory");
  await expect(page).toHaveURL("/inventory");
  expect((await context.cookies()).find(({ name }) => name === cookie.name)!.value).not.toBe(value);
});

test("stock in adds units and records the movement", async ({ page }) => {
  await signIn(page);
  await page.goto("/incoming-outgoing");
  await addToEntry(page, "ITM-1001", "1016");
  await expect(page.getByText("84 → 1,100 pcs")).toBeVisible();
  await page.getByRole("button", { name: "Receive 1 item" }).click();
  await expect(page.getByText("1 item received.")).toBeVisible();
  await expect(movement(page, "ITM-1001")).toContainText("+1,016 pcs");
  await expect(movement(page, "ITM-1001")).toContainText(USERS.staff.name);
  await expect((await openItem(page, "ITM-1001")).locator("dl")).toContainText("Quantity1,100pcs");
});

test("stock out takes units away and needs a reason", async ({ page }) => {
  await signIn(page);
  await page.goto("/incoming-outgoing");
  await page.getByText("Stock out", { exact: true }).click();
  await addToEntry(page, "ITM-1005", "2.5");
  await page.getByRole("button", { name: "Stock out 1 item" }).click();
  await expect(page.getByText("Choose a reason.")).toBeVisible();
  await page.getByLabel("Reason").selectOption("Used internally");
  await page.getByRole("button", { name: "Stock out 1 item" }).click();
  await expect(page.getByText("1 item taken out of stock.")).toBeVisible();
  await expect(movement(page, "ITM-1005")).toContainText("-2.5 kg");
  await expect((await openItem(page, "ITM-1005")).locator("dl")).toContainText("Quantity15.5kg");
});

test("too many units are refused by the form and by the database", async ({ page, request }) => {
  await signIn(page);
  await page.goto("/incoming-outgoing");
  await page.getByText("Stock out", { exact: true }).click();
  await page.getByLabel("Reason").selectOption("Sold or shipped");
  await addToEntry(page, "ITM-1006", "57");
  await expect(page.getByText("Only 56 cases on hand.")).toBeVisible();
  await page.getByRole("button", { name: "Stock out 1 item" }).click();
  await expect(page.getByText("taken out of stock")).toHaveCount(0);

  // Someone else takes stock after this page loaded, so only the database can refuse.
  const login = await request.post(`${API}/auth/v1/token?grant_type=password`, { data: USERS.admin });
  const headers = { authorization: `Bearer ${(await login.json()).access_token}` };
  const items: { id: string; item_number: string }[] = await (await request.get(`${API}/rest/v1/inventory_items`, { headers })).json();
  const taken = await request.post(`${API}/rest/v1/rpc/set_item_quantity`, {
    headers,
    data: { p_item_id: items.find((item) => item.item_number === "ITM-1006")!.id, p_quantity: 5, p_expected: 56 },
  });
  expect(taken.ok()).toBe(true);

  await page.getByRole("spinbutton").fill("50");
  await page.getByRole("button", { name: "Stock out 1 item" }).click();
  await expect(page.getByText("Only 5 cases of Bottled Water 500ml (Case) on hand.")).toBeVisible();
  await expect((await openItem(page, "ITM-1006")).locator("dl")).toContainText("Quantity5cases");
});

test("Update Qty saves the new count", async ({ page }) => {
  await signIn(page);
  const panel = await openItem(page, "ITM-1016");
  await panel.getByRole("button", { name: "Update Qty" }).click();
  await panel.getByLabel("New Quantity").fill("1.5");
  await panel.getByRole("button", { name: "Save" }).click();
  await expect(panel.getByRole("alert")).toHaveText("Quantity must be a whole number of rolls.");
  await panel.getByLabel("New Quantity").fill("20");
  await panel.getByRole("button", { name: "Save" }).click();
  await expect(panel.locator("dl")).toContainText("Quantity20rolls");
  await expect(panel.getByText("In stock")).toBeVisible();
  await page.reload();
  await expect((await openItem(page, "ITM-1016")).locator("dl")).toContainText("Quantity20rolls");
});

test("a note is added to the item history", async ({ page }) => {
  await signIn(page);
  const panel = await openItem(page, "ITM-1013");
  await panel.getByRole("button", { name: "Add Note" }).click();
  await panel.getByLabel("Note").fill("Box is dented");
  await panel.getByRole("button", { name: "Save Note" }).click();
  await expect(panel.getByRole("listitem").first()).toContainText("Box is dented");
  await expect(panel.getByRole("listitem").first()).toContainText(USERS.staff.name);
  await page.reload();
  await expect((await openItem(page, "ITM-1013")).getByRole("listitem").first()).toContainText("Box is dented");
});

test("staff cannot open the Users page, administrators can", async ({ page, context }) => {
  await signIn(page);
  await expect(page.getByRole("link", { name: "Users" })).toHaveCount(0);
  const response = await page.goto("/users");
  await expect(page).toHaveURL("/");
  expect(await response!.text()).not.toContain(USERS.admin.email);

  await context.clearCookies();
  await signIn(page, USERS.admin);
  await page.getByRole("link", { name: "Users" }).click();
  await expect(page.getByText(USERS.staff.email)).toBeVisible();
});

test("forms keep what was typed after an error, and show what was saved", async ({ page }) => {
  await signIn(page, USERS.admin);
  await page.goto("/settings");
  await page.getByLabel("Full Name").fill("Ana Rivera");
  await page.getByLabel("Contact Number").fill("call me");
  await page.getByRole("button", { name: "Save Changes" }).click();
  await expect(page.getByText("Enter a valid contact number.")).toBeVisible();
  await expect(page.getByLabel("Full Name")).toHaveValue("Ana Rivera");
  await expect(page.getByLabel("Contact Number")).toHaveValue("call me");
  await page.getByLabel("Contact Number").fill("(555) 123-4567");
  await page.getByRole("button", { name: "Save Changes" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await expect(page.getByLabel("Full Name")).toHaveValue("Ana Rivera");
  await expect(page.getByRole("button", { name: "Account menu: Ana Rivera" })).toBeVisible();

  await page.goto("/users");
  await page.getByRole("button", { name: "Add User" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Full Name").fill("Lee New");
  await dialog.getByLabel("Email").fill(USERS.staff.email);
  await dialog.getByLabel("Temporary Password").fill("throwaway-new-1");
  await dialog.getByLabel("Role").selectOption("Administrator");
  await dialog.getByRole("button", { name: "Create Account" }).click();
  await expect(dialog.getByRole("alert")).toHaveText("An account with this email already exists.");
  await expect(dialog.getByLabel("Full Name")).toHaveValue("Lee New");
  await expect(dialog.getByLabel("Role")).toHaveValue("Administrator");
  await dialog.getByLabel("Email").fill("lee@example.test");
  await dialog.getByRole("button", { name: "Create Account" }).click();
  await expect(dialog.getByRole("status")).toContainText("Account created for Lee New.");
  await expect(dialog.getByLabel("Full Name")).toHaveValue("");
  await dialog.getByRole("button", { name: "Close" }).last().click();
  await expect(page.getByRole("row", { name: "lee@example.test" })).toContainText("Administrator");
});
