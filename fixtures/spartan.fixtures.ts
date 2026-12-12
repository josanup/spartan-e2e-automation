import { test as base } from '@playwright/test';
import { AddSpartanPage } from '../pages/add-spartan.page';
import { EditSpartanPage } from '../pages/edit-spartan.page';
import { HomePage } from '../pages/home.page';
import { SpartansListPage } from '../pages/spartans-list.page';
import { ViewSpartanPage } from '../pages/view-spartan.page';
import { CreateSpartanPayload, Spartan } from '../types/spartan.types';
import { DataGenerator } from '../utilities/data-generator';
import { SpartanApiClient } from '../utilities/spartan-api-client';

export interface SpartanFixtures {
  homePage: HomePage;
  spartansListPage: SpartansListPage;
  addSpartanPage: AddSpartanPage;
  viewSpartanPage: ViewSpartanPage;
  editSpartanPage: EditSpartanPage;
  spartanApi: SpartanApiClient;
  trackSpartan: (id: number) => void;
  seedSpartan: (overrides?: Partial<CreateSpartanPayload>) => Promise<Spartan>;
}

/**
 * Custom Playwright fixtures wiring Page Objects, the API client, and
 * automatic post-test cleanup for all tracked Spartan IDs.
 */
export const test = base.extend<SpartanFixtures>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },

  spartansListPage: async ({ page }, use) => {
    await use(new SpartansListPage(page));
  },

  addSpartanPage: async ({ page }, use) => {
    await use(new AddSpartanPage(page));
  },

  viewSpartanPage: async ({ page }, use) => {
    await use(new ViewSpartanPage(page));
  },

  editSpartanPage: async ({ page }, use) => {
    await use(new EditSpartanPage(page));
  },

  spartanApi: async ({ request }, use) => {
    await use(new SpartanApiClient(request));
  },

  trackSpartan: async ({ spartanApi }, use) => {
    const trackedIds = new Set<number>();
    await use((id: number) => {
      trackedIds.add(id);
    });

    for (const id of trackedIds) {
      await spartanApi.deleteSpartanIfExists(id);
    }
  },

  seedSpartan: async ({ spartanApi, trackSpartan }, use) => {
    await use(async (overrides: Partial<CreateSpartanPayload> = {}) => {
      const payload = DataGenerator.generateSpartan(overrides);
      const created = await spartanApi.createSpartanAndGetData(payload);
      trackSpartan(created.id);
      return created;
    });
  },
});

export { expect } from '@playwright/test';
