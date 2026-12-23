import { SearchEventsForm, filtersToSearch, searchParamsToFilters } from "@/features/search-events";
import { EventsCatalog } from "@/widgets/events-catalog";

import styles from "./HomePage.module.scss";

export interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function HomePage({ searchParams }: HomePageProps) {
  const filters = searchParamsToFilters(await searchParams);

  return (
    <div className={styles.page}>
      <h1>Куда пойти?</h1>
      {/* key: при смене URL (кнопка «назад») форма пересоздаётся с актуальными значениями. */}
      <SearchEventsForm key={filtersToSearch(filters)} initialValues={filters} />
      <EventsCatalog budgetRubles={filters.budgetRubles} />
    </div>
  );
}
