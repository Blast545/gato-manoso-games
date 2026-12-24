/** The server wants the site's password (again): a reload shows where to type it. */
export function signInIfAsked(response: Response): void {
  if (response.status === 401) window.location.reload();
}
