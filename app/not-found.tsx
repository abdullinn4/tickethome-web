import Button from "@mui/material/Button";

import { EmptyState } from "@/shared/ui";

export default function NotFound() {
  return (
    <EmptyState
      title="Страница не найдена"
      description="Возможно, ссылка устарела или введена с ошибкой."
      action={
        <Button href="/" variant="contained">
          На главную
        </Button>
      }
    />
  );
}
