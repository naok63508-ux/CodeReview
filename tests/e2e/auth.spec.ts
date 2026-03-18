import { test, expect } from '@playwright/test';

test.describe("Authentication Flows", () => {
  test("Redirects unauthenticated users from layout guards", async ({ page }) => {
    await page.goto('/feed');
    // Expect to be bounded to login page
    await expect(page).toHaveURL(/.*login/);
  });

  // Mocking GitHub OAuth realistically via Session overrides or verifying landing elements
  test("Login page exposes GitHub login", async ({ page }) => {
    await page.goto('/login');
    const button = page.locator('button:has-text("Entrar com GitHub")');
    await expect(button).toBeVisible();
  });
});
