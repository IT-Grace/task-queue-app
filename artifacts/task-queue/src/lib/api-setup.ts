import { setAuthTokenGetter } from "@workspace/api-client-react";

// Set up the API client to read the auth token from localStorage
export function setupApi() {
  setAuthTokenGetter(() => {
    return localStorage.getItem("task_queue_token");
  });
}
