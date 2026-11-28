import { useEffect } from "react";

const APP_NAME = "Kambi Care";

/** Sets the document title. Never pass patient details: titles show in history and tab lists. */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · ${APP_NAME}`;
  }, [title]);
}
