import Button from "@mui/material/Button";

import { SearchEventsForm, defaultFilters } from "@/features/search-events";
import styles from "./HomePage.module.scss";

export function HomePage() {
  return (
    <div className={styles.page}>
      <h1>Тикетхом</h1>
      <SearchEventsForm initialValues={defaultFilters()} />
      <div className={styles.block}>Блок на SCSS Modules с цветами из MUI-темы</div>
      <Button variant="contained">Подобрать место</Button>
    </div>
  );
}
