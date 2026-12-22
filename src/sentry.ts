import {
  browserApiErrorsIntegration,
  captureException,
  dedupeIntegration,
  eventFiltersIntegration,
  functionToStringIntegration,
  globalHandlersIntegration,
  init,
  linkedErrorsIntegration,
} from "@sentry/browser";
import { clean } from "./clean.ts";

/** One broken phone must not use up the free 5,000 a month. */
const MOST = 5;

export function open(dsn: string) {
  let sent = 0;
  init({
    dsn,
    release: __VERSION__,
    // The normal set also writes down clicks, visits and the address of the
    // page, and the address has the code of the flight in it.
    defaultIntegrations: false,
    integrations: [
      eventFiltersIntegration(),
      functionToStringIntegration(),
      browserApiErrorsIntegration(),
      globalHandlersIntegration(),
      linkedErrorsIntegration(),
      dedupeIntegration(),
    ],
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
    },
    maxBreadcrumbs: 0,
    ignoreErrors: [/ResizeObserver loop/],
    denyUrls: [/^(chrome|moz|safari-web)-extension:/],
    beforeSend(event) {
      if (++sent > MOST) return null;
      if (event.message) event.message = clean(event.message);
      for (const error of event.exception?.values ?? [])
        if (error.value) error.value = clean(error.value);
      delete event.user;
      delete event.extra;
      delete event.breadcrumbs;
      event.request = { headers: { "User-Agent": navigator.userAgent } };
      return event;
    },
  });
  return captureException;
}
