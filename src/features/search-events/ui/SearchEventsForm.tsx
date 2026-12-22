"use client";

import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Button from "@mui/material/Button";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";

import { todayIsoDate } from "@/shared/lib/date";

import { filtersToSearch } from "../model/search-params";
import {
  CATEGORY_LABELS,
  CATEGORY_VALUES,
  CITY_OPTIONS,
  searchEventsSchema,
} from "../model/schema";
import type { SearchFilters } from "../model/schema";
import styles from "./SearchEventsForm.module.scss";

interface SearchEventsFormProps {
  /** Начальные значения — их передаёт серверная страница, прочитав searchParams (T2.3). */
  initialValues: SearchFilters;
}

export function SearchEventsForm({ initialValues }: SearchEventsFormProps) {
  const router = useRouter();
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<SearchFilters>({
    resolver: zodResolver(searchEventsSchema),
    defaultValues: initialValues,
  });

  const onSubmit = (values: SearchFilters) => {
    router.push(`/?${filtersToSearch(values)}`);
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <Controller
        name="city"
        control={control}
        render={({ field }) => (
          <TextField
            {...field}
            select
            fullWidth
            className={styles.field}
            label="Город"
            error={!!errors.city}
            helperText={errors.city?.message}
          >
            {CITY_OPTIONS.map((city) => (
              <MenuItem key={city} value={city}>
                {city}
              </MenuItem>
            ))}
          </TextField>
        )}
      />

      <div className={styles.dateGroup}>
        <TextField
          className={styles.dateInput}
          label="Дата"
          type="date"
          slotProps={{ inputLabel: { shrink: true } }}
          error={!!errors.date}
          helperText={errors.date?.message}
          {...register("date")}
        />
        <Button
          type="button"
          className={styles.todayButton}
          onClick={() => setValue("date", todayIsoDate(), { shouldValidate: true })}
        >
          Сегодня
        </Button>
      </div>

      <Controller
        name="category"
        control={control}
        render={({ field }) => (
          <TextField
            {...field}
            select
            fullWidth
            className={styles.field}
            label="Категория"
            error={!!errors.category}
            helperText={errors.category?.message}
          >
            {CATEGORY_VALUES.map((value) => (
              <MenuItem key={value} value={value}>
                {CATEGORY_LABELS[value]}
              </MenuItem>
            ))}
          </TextField>
        )}
      />

      <TextField
        fullWidth
        className={styles.field}
        label="Бюджет на билет, ₽"
        type="number"
        slotProps={{ inputLabel: { shrink: true } }}
        error={!!errors.budgetRubles}
        helperText={errors.budgetRubles?.message}
        {...register("budgetRubles", { valueAsNumber: true })}
      />

      <Button type="submit" variant="contained" className={styles.todayButton}>
        Найти
      </Button>
    </form>
  );
}
