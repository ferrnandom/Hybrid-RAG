import { useEffect, useState } from "react";

import * as api from "@/api";

export type HealthState =
  | { status: "loading" }
  | { status: "ok"; chunks: number }
  | { status: "error"; message: string };

/** One call on mount, for the chunk-count badge in the header. */
export function useHealth(): HealthState {
  const [state, setState] = useState<HealthState>({ status: "loading" });

  useEffect(() => {
    const ac = new AbortController();

    api
      .health(ac.signal)
      .then((res) => setState({ status: "ok", chunks: res.chunks }))
      .catch((error: unknown) => {
        if (ac.signal.aborted) return;
        setState({
          status: "error",
          message: error instanceof Error ? error.message : "unreachable",
        });
      });

    return () => ac.abort();
  }, []);

  return state;
}
