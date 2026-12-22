"use client";

import { useEffect } from "react";
import { useDispatch } from "react-redux";

import { sessionEnded, sessionStarted, useGetCurrentUserQuery } from "@/entities/user";

/** При загрузке страницы узнаёт у сервера, кто вошёл (cookie читает только сервер). */
export function SessionBootstrap() {
  const dispatch = useDispatch();
  const { data, error } = useGetCurrentUserQuery();

  useEffect(() => {
    if (data) dispatch(sessionStarted({ role: data.role }));
  }, [data, dispatch]);

  useEffect(() => {
    if (error && "kind" in error && error.kind === "unauthorized") dispatch(sessionEnded());
  }, [error, dispatch]);

  return null;
}
