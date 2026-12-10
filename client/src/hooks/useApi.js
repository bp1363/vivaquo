import { useCallback, useEffect, useState } from "react";
import api, { errorMessage } from "../api";

// GET a URL with loading, error and reload. Ignores out-of-date responses.
export default function useApi(url) {
  const [state, setState] = useState({ url: null, data: null, error: "" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get(url, { signal: controller.signal })
      .then(({ data }) => setState({ url, data, error: "" }))
      .catch((err) => {
        if (!controller.signal.aborted) setState({ url, data: null, error: errorMessage(err) });
      });
    return () => controller.abort();
  }, [url, version]);

  const reload = useCallback(() => {
    setState({ url: null, data: null, error: "" });
    setVersion((v) => v + 1);
  }, []);
  const setData = useCallback((data) => setState({ url, data, error: "" }), [url]);
  const current = state.url === url;

  return {
    data: current ? state.data : null,
    error: current ? state.error : "",
    loading: !current,
    reload,
    setData,
  };
}
