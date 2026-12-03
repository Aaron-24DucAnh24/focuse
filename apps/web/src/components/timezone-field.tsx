"use client";

import { useEffect, useState } from "react";

/** Hidden field carrying the browser's timezone, used to set up a new account. */
export function TimezoneField() {
  const [tz, setTz] = useState("");
  useEffect(() => {
    setTz(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, []);
  return <input type="hidden" name="timezone" value={tz} />;
}
