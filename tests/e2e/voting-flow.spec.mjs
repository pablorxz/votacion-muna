import { expect, test } from "@playwright/test";

test.beforeEach(async ({ request }) => {
  await request.post("/__e2e/reset");
});

test("complete mobile voting flow including carousel, Turnstile, ranking and sharing", async ({ page }) => {
  await page.addInitScript(() => {
    window.__shareCalls = [];
    navigator.canShare = () => false;
    navigator.share = async (payload) => {
      window.__shareCalls.push(payload);
    };
  });

  await page.goto("/");

  await expect(page.getByTestId("countdown")).toBeVisible();
  await expect(page.getByTestId("live-ticker")).toContainText(/Maria votó hace \d+ segundo/);
  await expect(page.getByTestId("total-votes")).toContainText("3.094 personas ya votaron");
  await expect(page.getByTestId("locked-top3")).toBeVisible();
  await expect(page.locator('[data-testid="project-card"]')).toHaveCount(20);
  await expect
    .poll(async () =>
      page.locator('[data-testid="project-card"]').evaluateAll((cards) => cards.map((card) => card.dataset.hasImages)),
    )
    .toEqual(expect.arrayContaining(["true", "false"]));
  const imageGroups = await page
    .locator('[data-testid="project-card"]')
    .evaluateAll((cards) => cards.map((card) => card.dataset.hasImages));
  const firstWithoutImage = imageGroups.indexOf("false");
  expect(firstWithoutImage).toBeGreaterThan(0);
  expect(imageGroups.slice(0, firstWithoutImage).every((value) => value === "true")).toBe(true);
  expect(imageGroups.slice(firstWithoutImage).every((value) => value === "false")).toBe(true);

  await page.getByTestId("already-voted").click();
  await expect(page.getByTestId("check-modal")).toBeVisible();
  await page.getByTestId("check-email").fill("nadie@example.com");
  await page.getByTestId("submit-check").click();
  await expect(page.getByTestId("check-notice")).toContainText("No encontramos un voto");
  await page.getByTestId("check-modal").getByLabel("Cerrar").click();

  await page.getByTestId("scroll-to-projects").click();
  await expect(page.locator('[data-testid="project-card"]').first()).toBeVisible();

  const firstCardWithCarousel = page
    .locator('[data-testid="project-card"]')
    .filter({ has: page.getByLabel("Imagen siguiente") })
    .first();
  const carouselProjectId = await firstCardWithCarousel.getAttribute("data-project-id");
  const cardWithCarousel = page.locator(`[data-testid="project-card"][data-project-id="${carouselProjectId}"]`);
  await expect(cardWithCarousel).toBeVisible();
  await cardWithCarousel.scrollIntoViewIfNeeded();
  const carousel = cardWithCarousel.locator('[data-testid^="carousel-"]').first();
  const startScroll = await carousel.evaluate((element) => element.scrollLeft);
  await cardWithCarousel.getByLabel("Imagen siguiente").click();
  await expect
    .poll(async () => carousel.evaluate((element) => element.scrollLeft), { message: "carousel should scroll horizontally" })
    .toBeGreaterThan(startScroll);

  const selectButtons = page.locator('[data-testid^="select-"]');
  const selectedProjectIds = [
    await page.locator('[data-testid="project-card"]').nth(0).getAttribute("data-project-id"),
    await page.locator('[data-testid="project-card"]').nth(1).getAttribute("data-project-id"),
  ];
  await selectButtons.nth(0).click();
  await selectButtons.nth(1).click();
  await expect(page.getByTestId("selection-bar")).toContainText("Votar");

  await page.getByTestId("open-vote").click();
  await expect(page.getByTestId("vote-modal")).toBeVisible();
  await page.getByTestId("vote-name").fill("Ana Maria");
  await page.getByTestId("vote-email").fill("ana-flow@example.com");
  await expect(page.getByTestId("turnstile-dev")).toHaveCount(0);
  await expect(page.getByTestId("submit-vote")).toBeEnabled();
  await page.getByTestId("submit-vote").click();

  await expect(page.getByTestId("results-panel")).toContainText("Ranking desbloqueado");
  await expect(page.locator('[data-testid="result-row"]')).toHaveCount(5);
  await expect(page.locator('[data-testid="result-row"]').first()).toBeVisible();
  for (const projectId of selectedProjectIds) {
    await expect(page.locator(`[data-testid="result-row"][data-proposal-id="${projectId}"]`)).toBeVisible();
  }
  await expect(page.getByTestId("live-ticker")).toContainText(/Ana votó hace \d+ segundo/);
  await expect(page.getByTestId("total-votes")).toContainText("3.095 personas ya votaron");

  await page.getByTestId("open-share").click();
  await expect(page.getByTestId("share-modal")).toBeVisible();
  const storyImage = page.getByTestId("share-preview").locator("img");
  await expect(storyImage).toHaveAttribute("src", /^data:image\/jpeg/);
  await page.getByTestId("native-share").click();
  await expect.poll(() => page.evaluate(() => window.__shareCalls.length)).toBe(1);
  await page.getByTestId("copy-share").click();
  await expect(page.getByTestId("copy-share")).toContainText("Enlace copiado");

  const downloadPromise = page.waitForEvent("download");
  await page.getByTestId("download-share").click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("nuestro-muna.jpg");
  await page.getByTestId("share-modal").getByLabel("Cerrar").click();

  await page.reload();
  await expect(page.getByTestId("results-panel")).toContainText("Ranking desbloqueado");
  await page.getByTestId("view-start").click();
  await expect(page.getByTestId("locked-top3")).toBeVisible();
  await expect(page.getByTestId("already-voted")).toBeVisible();

  await page.reload();
  await expect(page.locator('[data-testid="project-card"]')).toHaveCount(20);
  await page.locator('[data-testid^="select-"]').nth(0).click();
  await page.locator('[data-testid^="select-"]').nth(1).click();
  await page.getByTestId("open-vote").click();
  await page.getByTestId("vote-name").fill("Ana Maria");
  await page.getByTestId("vote-email").fill("ana-flow@example.com");
  await expect(page.getByTestId("turnstile-dev")).toHaveCount(0);
  await expect(page.getByTestId("submit-vote")).toBeEnabled();
  await page.getByTestId("submit-vote").click();
  await expect(page.getByTestId("vote-error")).toContainText("Este correo ya fue usado");
  await page.getByTestId("vote-modal").getByLabel("Cerrar").click();

  await page.getByTestId("already-voted").click();
  await page.getByTestId("check-email").fill("ana-flow@example.com");
  await page.getByTestId("submit-check").click();
  await expect(page.getByTestId("results-panel")).toContainText("Ranking desbloqueado");
});
